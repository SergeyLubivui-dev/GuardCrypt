/**
 * GuardCrypt Envelope — Core Module
 *
 * Builds and extracts encrypted envelopes containing the full protection
 * pipeline: key derivation, multi-layer encryption, noise injection,
 * integrity verification, and optional plausible deniability (decoy).
 *
 * Binary envelope format:
 * ┌──────────────────────────────────────────────────────────────────────┐
 * │ Salt(s)                                                              │
 * │ Encrypted Header Length (4 bytes, uint32 BE)                        │
 * │ Encrypted Header (AES-256-GCM with metaKey)                        │
 * │   [header IV (12)] [header authTag (16)] [header ciphertext]       │
 * │ Body (noise blocks + encrypted payload + noise blocks)              │
 * │ Decoy Payload (Paranoid only, optional)                             │
 * │ HMAC-SHA256 (32 bytes)                                              │
 * └──────────────────────────────────────────────────────────────────────┘
 *
 * The header is encrypted with the metaKey sub-key and contains all metadata
 * required to decrypt the payload: IVs, nonces, auth tags, noise map,
 * content hash, content type, etc.
 */

import * as crypto from 'crypto';
import { Buffer } from 'buffer';
import {
  ProtectionLevel,
  FORMAT_VERSION,
  SALT_LENGTH,
  SALT_COUNTS,
  HEADER_LENGTH_BYTES,
  HMAC_LENGTH,
  HASH_LENGTH,
  KEY_LENGTH,
  IV_LENGTH_AES_GCM,
  AUTH_TAG_LENGTH,
  METADATA_PAD_BLOCK,
} from './constants';
import { deriveKey, deriveSubKeys, generateSalt, SubKeys } from './kdf';
import {
  encryptMultiLayer,
  decryptMultiLayer,
  encryptAES256GCM,
  decryptAES256GCM,
  EncryptedData,
} from './encryption';
import { generateNoise, injectNoise, extractPayload, NoiseMapEntry } from './noise';
import { computeHMAC, verifyHMAC, computeSHA256, computeBlake2b } from './hmac';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface EnvelopeHeader {
  version: number;
  level: ProtectionLevel;
  contentType: 'text' | 'file';
  originalFilename?: string;
  originalSize: number;
  contentHash: Buffer;
  /** Blake2b hash of original content (Hardened/Paranoid only) */
  contentBlake2b?: Buffer;
  /** Salt(s) used for KDF — recorded in header for verification but also stored in cleartext prefix */
  salts: Buffer[];
  /** IV/nonce for each encryption layer */
  ivs: Buffer[];
  /** Auth tags for layers that store them separately (AES-GCM) */
  authTags: Buffer[];
  /** Noise block locations */
  noiseMap: NoiseMapEntry[];
  /** Algorithms used (for forward compatibility) */
  algorithms: string[];
  /** Decoy section offset (Paranoid only) — -1 if no decoy */
  decoyOffset: number;
  /** Decoy section length (Paranoid only) — 0 if no decoy */
  decoyLength: number;
}

export interface BuildEnvelopeOptions {
  content: Buffer;
  contentType: 'text' | 'file';
  filename?: string;
  password: string;
  level: ProtectionLevel;
  decoyContent?: Buffer;
  decoyPassword?: string;
}

export interface ExtractedContent {
  content: Buffer;
  contentType: 'text' | 'file';
  filename?: string;
  originalSize: number;
  level: ProtectionLevel;
  verified: boolean;
}

// ---------------------------------------------------------------------------
// Header serialization
// ---------------------------------------------------------------------------

/**
 * Serializes the envelope header to a JSON buffer, with padding for
 * metadata obfuscation (Hardened/Paranoid).
 */
function serializeHeader(header: EnvelopeHeader): Buffer {
  // Convert Buffers to base64 for JSON serialization
  const serializable = {
    version: header.version,
    level: header.level,
    contentType: header.contentType,
    originalFilename: header.originalFilename,
    originalSize: header.originalSize,
    contentHash: header.contentHash.toString('base64'),
    contentBlake2b: header.contentBlake2b?.toString('base64'),
    salts: header.salts.map((s) => s.toString('base64')),
    ivs: header.ivs.map((iv) => iv.toString('base64')),
    authTags: header.authTags.map((t) => t.toString('base64')),
    noiseMap: header.noiseMap,
    algorithms: header.algorithms,
    decoyOffset: header.decoyOffset,
    decoyLength: header.decoyLength,
  };

  let json = JSON.stringify(serializable);

  // Pad to multiple of METADATA_PAD_BLOCK for obfuscation
  if (header.level === 'hardened' || header.level === 'paranoid') {
    const padTarget = Math.ceil(json.length / METADATA_PAD_BLOCK) * METADATA_PAD_BLOCK;
    if (json.length < padTarget) {
      // Pad with spaces before the closing brace
      const padding = padTarget - json.length;
      json = json.slice(0, -1) + ',' + '"_p":' + '"' + ' '.repeat(padding - 7) + '"' + '}';
      // Adjust if the padding string itself changes the length
      while (Buffer.byteLength(json, 'utf8') % METADATA_PAD_BLOCK !== 0) {
        json = json.slice(0, -2) + ' "}'  ;
      }
    }
  }

  return Buffer.from(json, 'utf8');
}

/**
 * Deserializes a header buffer back to an EnvelopeHeader.
 */
function deserializeHeader(data: Buffer): EnvelopeHeader {
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(data.toString('utf8'));
  } catch {
    throw new Error('Failed to parse envelope header: data may be corrupt or wrong password');
  }

  return {
    version: parsed.version as number,
    level: parsed.level as ProtectionLevel,
    contentType: parsed.contentType as 'text' | 'file',
    originalFilename: parsed.originalFilename as string | undefined,
    originalSize: parsed.originalSize as number,
    contentHash: Buffer.from(parsed.contentHash as string, 'base64'),
    contentBlake2b: parsed.contentBlake2b
      ? Buffer.from(parsed.contentBlake2b as string, 'base64')
      : undefined,
    salts: (parsed.salts as string[]).map((s) => Buffer.from(s, 'base64')),
    ivs: (parsed.ivs as string[]).map((iv) => Buffer.from(iv, 'base64')),
    authTags: (parsed.authTags as string[]).map((t) => Buffer.from(t, 'base64')),
    noiseMap: parsed.noiseMap as NoiseMapEntry[],
    algorithms: parsed.algorithms as string[],
    decoyOffset: parsed.decoyOffset as number,
    decoyLength: parsed.decoyLength as number,
  };
}

// ---------------------------------------------------------------------------
// Header encryption / decryption (AES-256-GCM with metaKey)
// ---------------------------------------------------------------------------

function encryptHeader(headerData: Buffer, metaKey: Buffer): Buffer {
  const { encrypted, iv, authTag } = encryptAES256GCM(headerData, metaKey);
  // Pack as: [IV (12)] [authTag (16)] [ciphertext]
  return Buffer.concat([iv, authTag, encrypted]);
}

function decryptHeader(encryptedHeader: Buffer, metaKey: Buffer): Buffer {
  if (encryptedHeader.length < IV_LENGTH_AES_GCM + AUTH_TAG_LENGTH) {
    throw new Error('Encrypted header too short');
  }
  const iv = encryptedHeader.subarray(0, IV_LENGTH_AES_GCM);
  const authTag = encryptedHeader.subarray(IV_LENGTH_AES_GCM, IV_LENGTH_AES_GCM + AUTH_TAG_LENGTH);
  const ciphertext = encryptedHeader.subarray(IV_LENGTH_AES_GCM + AUTH_TAG_LENGTH);
  return decryptAES256GCM(ciphertext, metaKey, iv, authTag);
}

// ---------------------------------------------------------------------------
// Build envelope
// ---------------------------------------------------------------------------

export async function buildEnvelope(options: BuildEnvelopeOptions): Promise<Buffer> {
  const { content, contentType, filename, password, level, decoyContent, decoyPassword } = options;

  // ── Step 1: Generate salts ──────────────────────────────────────────
  const saltCount = SALT_COUNTS[level];
  const salts: Buffer[] = [];
  for (let i = 0; i < saltCount; i++) {
    salts.push(generateSalt());
  }

  // ── Step 2: Derive master key and sub-keys ──────────────────────────
  // Use the first salt for master key derivation
  const masterKey = await deriveKey(password, salts[0], level);
  const subKeys = deriveSubKeys(masterKey, level);

  // ── Step 3: Compute content hash ────────────────────────────────────
  const contentHash = computeSHA256(content);
  const contentBlake2b =
    level === 'hardened' || level === 'paranoid' ? computeBlake2b(content) : undefined;

  // ── Step 4: Encrypt payload through layers ──────────────────────────
  const encryptedData = encryptMultiLayer(content, subKeys, level);

  // Collect IVs and auth tags from layers
  const ivs = encryptedData.layers.map((layer) => layer.iv);
  const authTags = encryptedData.layers.map((layer) => layer.authTag);
  const algorithms = encryptedData.layers.map((layer) => layer.algorithm);

  // ── Step 5: Generate noise blocks ───────────────────────────────────
  const noiseBlocks = generateNoise(level);

  // ── Step 6: Inject noise around payload ─────────────────────────────
  const { data: bodyWithNoise, noiseMap } = injectNoise(
    encryptedData.finalCiphertext,
    noiseBlocks,
    level,
  );

  // ── Step 7: Handle decoy (Paranoid only) ────────────────────────────
  let decoyPayload = Buffer.alloc(0);
  let decoyOffset = -1;
  let decoyLength = 0;

  if (level === 'paranoid' && decoyContent && decoyPassword) {
    // Derive a completely separate key tree from the decoy password
    // using the second salt
    const decoyMasterKey = await deriveKey(decoyPassword, salts[1], level);
    const decoySubKeys = deriveSubKeys(decoyMasterKey, level);
    const decoyEncrypted = encryptMultiLayer(decoyContent, decoySubKeys, level);
    decoyPayload = Buffer.from(decoyEncrypted.finalCiphertext);

    // Decoy offset is relative to the start of the body section
    decoyOffset = bodyWithNoise.length;
    decoyLength = decoyPayload.length;
  }

  // ── Step 8: Build and encrypt header ────────────────────────────────
  const header: EnvelopeHeader = {
    version: FORMAT_VERSION,
    level,
    contentType,
    originalFilename: filename,
    originalSize: content.length,
    contentHash,
    contentBlake2b,
    salts,
    ivs,
    authTags,
    noiseMap,
    algorithms,
    decoyOffset,
    decoyLength,
  };

  const headerData = serializeHeader(header);
  const encryptedHeaderData = encryptHeader(headerData, subKeys.metaKey);

  // Header length (4 bytes, uint32 BE)
  const headerLengthBuf = Buffer.alloc(HEADER_LENGTH_BYTES);
  headerLengthBuf.writeUInt32BE(encryptedHeaderData.length, 0);

  // ── Step 9: Assemble envelope ───────────────────────────────────────
  // Layout: [salts] [headerLen(4)] [encHeader] [body] [decoy?]
  const envelopeParts: Buffer[] = [
    ...salts,
    headerLengthBuf,
    encryptedHeaderData,
    bodyWithNoise,
  ];

  if (decoyPayload.length > 0) {
    envelopeParts.push(decoyPayload);
  }

  const envelopeBody = Buffer.concat(envelopeParts);

  // ── Step 10: Compute HMAC over everything ───────────────────────────
  const hmac = computeHMAC(envelopeBody, subKeys.hmacKey);

  // ── Step 11: Append HMAC and return ─────────────────────────────────
  return Buffer.concat([envelopeBody, hmac]);
}

// ---------------------------------------------------------------------------
// Extract envelope
// ---------------------------------------------------------------------------

export async function extractEnvelope(
  data: Buffer,
  password: string,
  isDecoy: boolean = false,
): Promise<ExtractedContent> {
  if (data.length < SALT_LENGTH + HEADER_LENGTH_BYTES + HMAC_LENGTH) {
    throw new Error('Envelope data too short to be valid');
  }

  // We need to try all three protection levels since the level is inside
  // the encrypted header. We start by reading the minimum salt (1x 32 bytes)
  // and attempt to derive keys. If decryption of the header fails, we try
  // the next level.
  //
  // Strategy: attempt all levels in order. For efficiency we also accept
  // an optional level hint but the spec says we should be able to extract
  // without one, so we iterate.

  const levels: ProtectionLevel[] = ['standard', 'hardened', 'paranoid'];
  const errors: string[] = [];

  for (const level of levels) {
    try {
      const result = await tryExtract(data, password, level, isDecoy);
      return result;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`${level}: ${msg}`);
      continue;
    }
  }

  throw new Error(
    'Failed to extract envelope. The password may be incorrect or the data may be corrupt. ' +
      'Details: ' +
      errors.join('; '),
  );
}

async function tryExtract(
  data: Buffer,
  password: string,
  level: ProtectionLevel,
  isDecoy: boolean,
): Promise<ExtractedContent> {
  const saltCount = SALT_COUNTS[level];
  let offset = 0;

  // ── Step 1: Read salts ──────────────────────────────────────────────
  const salts: Buffer[] = [];
  for (let i = 0; i < saltCount; i++) {
    if (offset + SALT_LENGTH > data.length) {
      throw new Error('Data too short: cannot read salts');
    }
    salts.push(data.subarray(offset, offset + SALT_LENGTH));
    offset += SALT_LENGTH;
  }

  // ── Step 2: Derive keys ─────────────────────────────────────────────
  let masterKey: Buffer;
  if (isDecoy && level === 'paranoid' && salts.length >= 2) {
    // Decoy uses the second salt
    masterKey = await deriveKey(password, salts[1], level);
  } else {
    masterKey = await deriveKey(password, salts[0], level);
  }
  const subKeys = deriveSubKeys(masterKey, level);

  // ── Step 3: Verify HMAC FIRST ───────────────────────────────────────
  // HMAC is the last 32 bytes
  if (data.length < HMAC_LENGTH) {
    throw new Error('Data too short: cannot read HMAC');
  }
  const storedHmac = data.subarray(data.length - HMAC_LENGTH);
  const envelopeBody = data.subarray(0, data.length - HMAC_LENGTH);

  if (!verifyHMAC(envelopeBody, subKeys.hmacKey, storedHmac)) {
    throw new Error('HMAC verification failed');
  }

  // ── Step 4: Read and decrypt header ─────────────────────────────────
  if (offset + HEADER_LENGTH_BYTES > envelopeBody.length) {
    throw new Error('Data too short: cannot read header length');
  }
  const headerLen = data.readUInt32BE(offset);
  offset += HEADER_LENGTH_BYTES;

  if (offset + headerLen > envelopeBody.length) {
    throw new Error('Data too short: cannot read encrypted header');
  }
  const encryptedHeaderBuf = data.subarray(offset, offset + headerLen);
  offset += headerLen;

  const headerData = decryptHeader(encryptedHeaderBuf, subKeys.metaKey);
  const header = deserializeHeader(headerData);

  // Verify version
  if (header.version !== FORMAT_VERSION) {
    throw new Error(`Unsupported envelope format version: ${header.version}`);
  }

  // Verify level matches our attempt
  if (header.level !== level) {
    throw new Error(`Level mismatch: header says ${header.level}, tried ${level}`);
  }

  // ── Step 5: Extract body region ─────────────────────────────────────
  // Body extends from current offset to (end - HMAC - decoy)
  let bodyEnd = envelopeBody.length;
  if (header.decoyOffset >= 0 && header.decoyLength > 0) {
    // Decoy is appended after the body
    bodyEnd = offset + header.decoyOffset;
  }

  const bodySection = data.subarray(offset, bodyEnd);

  // ── Step 6: Handle decoy extraction ─────────────────────────────────
  let payloadCiphertext: Buffer;

  if (isDecoy && level === 'paranoid' && header.decoyOffset >= 0 && header.decoyLength > 0) {
    // Extract decoy payload
    const decoyStart = offset + header.decoyOffset;
    const decoyEnd = decoyStart + header.decoyLength;
    if (decoyEnd > envelopeBody.length) {
      throw new Error('Decoy payload extends beyond envelope body');
    }
    payloadCiphertext = data.subarray(decoyStart, decoyEnd);

    // Decrypt with decoy keys (already derived above using decoy salt)
    const decoyEncData: EncryptedData = {
      layers: header.algorithms.map((alg, i) => ({
        algorithm: alg,
        ciphertext: Buffer.alloc(0), // not used during decryption
        iv: header.ivs[i],
        authTag: header.authTags[i],
      })),
      finalCiphertext: payloadCiphertext,
    };

    // For decoy, we re-derive with the decoy password and second salt
    const decryptedContent = decryptMultiLayer(decoyEncData, subKeys, level);

    return {
      content: decryptedContent,
      contentType: header.contentType,
      filename: header.originalFilename,
      originalSize: header.originalSize,
      level: header.level,
      verified: true, // decoy does not have its own content hash in the main header
    };
  }

  // ── Step 7: Strip noise ─────────────────────────────────────────────
  payloadCiphertext = extractPayload(bodySection, level, header.noiseMap);

  // ── Step 8: Decrypt payload through layers (reverse order) ──────────
  const encryptedPayloadData: EncryptedData = {
    layers: header.algorithms.map((alg, i) => ({
      algorithm: alg,
      ciphertext: Buffer.alloc(0), // not used directly during decryption
      iv: header.ivs[i],
      authTag: header.authTags[i],
    })),
    finalCiphertext: payloadCiphertext,
  };

  const decryptedContent = decryptMultiLayer(encryptedPayloadData, subKeys, level);

  // ── Step 9: Verify content hash ─────────────────────────────────────
  const computedHash = computeSHA256(decryptedContent);
  let verified: boolean;

  try {
    verified = crypto.timingSafeEqual(computedHash, header.contentHash);
  } catch {
    verified = false;
  }

  if (!verified) {
    throw new Error(
      'Content hash verification failed: decrypted data does not match original. ' +
        'The data may be corrupt or the wrong password was used.',
    );
  }

  // Also verify Blake2b for Hardened/Paranoid
  if ((level === 'hardened' || level === 'paranoid') && header.contentBlake2b) {
    const computedBlake = computeBlake2b(decryptedContent);
    let blake2bValid: boolean;
    try {
      blake2bValid = crypto.timingSafeEqual(computedBlake, header.contentBlake2b);
    } catch {
      blake2bValid = false;
    }
    if (!blake2bValid) {
      throw new Error('Blake2b content hash verification failed');
    }
  }

  // Verify original size
  if (decryptedContent.length !== header.originalSize) {
    throw new Error(
      `Size mismatch: expected ${header.originalSize} bytes, got ${decryptedContent.length}`,
    );
  }

  return {
    content: decryptedContent,
    contentType: header.contentType,
    filename: header.originalFilename,
    originalSize: header.originalSize,
    level: header.level,
    verified,
  };
}

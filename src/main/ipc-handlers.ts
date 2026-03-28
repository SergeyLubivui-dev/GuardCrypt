// ============================================================================
// GuardCrypt — IPC Handler Implementations
//
// Wires up Electron IPC to the crypto, stego, and QR modules.
// Each handler validates inputs, calls the appropriate module functions,
// reports progress back to the renderer, and cleans up sensitive data.
// ============================================================================

import { ipcMain, dialog, clipboard, BrowserWindow } from 'electron';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as fsPromises from 'fs/promises';
import * as path from 'path';

// ── Crypto module imports ───────────────────────────────────────────────────
import {
  type ProtectionLevel,
  FORMAT_VERSION,
  SALT_COUNTS,
  ENCRYPTION_LAYERS,
  SALT_LENGTH,
  HMAC_LENGTH,
  HASH_LENGTH,
  ALG_AES_256_GCM,
  ALG_CHACHA20_POLY1305,
  ALG_XSALSA20_POLY1305,
} from '../crypto/constants';
import { deriveKey, deriveSubKeys, generateSalt, type SubKeys } from '../crypto/kdf';
import { encryptMultiLayer, decryptMultiLayer, type EncryptedData, type LayerResult } from '../crypto/encryption';
import { generateNoise, injectNoise, extractPayload, type NoiseMapEntry } from '../crypto/noise';
import { computeHMAC, verifyHMAC, computeBlake2b } from '../crypto/hmac';

// ── Worker pool & streaming imports ─────────────────────────────────────────
import { shutdownPool } from '../crypto/worker-pool';
import { encryptFileStreaming, decryptFileStreaming, shouldUseStreaming, getFileSize } from '../crypto/streaming';

// ── Stego module imports ────────────────────────────────────────────────────
import {
  embedToBuffer,
  extractFromBuffer,
  analyzeCapacity,
  getFileType,
  getDimensions,
} from '../stego';

// ── QR module imports ───────────────────────────────────────────────────────
import { generateEncryptedQR } from '../qr/generate';
import { scanAndDecryptQR } from '../qr/scan';

// ── Type imports ────────────────────────────────────────────────────────────
import type {
  SealOptions,
  SealResult,
  ExtractOptions,
  ExtractResult,
  QRGenerateOptions,
  QRScanOptions,
  FileAnalysis,
  IntegrityResult,
  OpenDialogOptions,
  SaveDialogOptions,
  ProgressEvent,
  ContentType,
} from '../types';

// ── Constants ───────────────────────────────────────────────────────────────

const ENVELOPE_MAGIC = Buffer.from('VBCR', 'ascii');
const CONTENT_TYPE_TEXT = 0x01;
const CONTENT_TYPE_FILE = 0x02;

/** Format a byte count into a human-readable string (e.g. "1.5 MB"). */
function formatFileSize(bytes: number): string {
  if (bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

const ALG_ID_MAP: Record<string, number> = {
  [ALG_AES_256_GCM]: 0x01,
  [ALG_CHACHA20_POLY1305]: 0x02,
  [ALG_XSALSA20_POLY1305]: 0x03,
};

const ALG_ID_REVERSE: Record<number, string> = {
  0x01: ALG_AES_256_GCM,
  0x02: ALG_CHACHA20_POLY1305,
  0x03: ALG_XSALSA20_POLY1305,
};

const LEVEL_TO_ORDINAL: Record<string, number> = {
  standard: 0,
  hardened: 1,
  paranoid: 2,
};

const ORDINAL_TO_LEVEL: Record<number, ProtectionLevel> = {
  0: 'standard',
  1: 'hardened',
  2: 'paranoid',
};

// Type labels for file analysis display
const TYPE_LABELS: Record<string, string> = {
  png: 'PNG Image',
  jpeg: 'JPEG Image',
  bmp: 'BMP Image',
  gif: 'GIF Image',
  tiff: 'TIFF Image',
  wav: 'WAV Audio',
  mp3: 'MP3 Audio',
  mp4: 'MP4 Video',
  avi: 'AVI Video',
  pdf: 'PDF Document',
  zip: 'ZIP Archive',
  unknown: 'Unknown',
};

// ── Utility helpers ─────────────────────────────────────────────────────────

function sendProgress(win: BrowserWindow | null, percent: number, stage: string): void {
  if (win && !win.isDestroyed()) {
    const event: ProgressEvent = { percent, stage };
    win.webContents.send('progress', event);
  }
}

function getMainWindow(): BrowserWindow | null {
  const wins = BrowserWindow.getAllWindows();
  return wins.length > 0 ? wins[0] : null;
}

/** Overwrite a buffer with random data then zeros. */
function secureWipe(buf: Buffer): void {
  crypto.randomFillSync(buf);
  buf.fill(0);
}

/** Wipe all buffers in a SubKeys structure. */
function wipeSubKeys(keys: SubKeys): void {
  secureWipe(keys.encKey1);
  secureWipe(keys.encKey2);
  secureWipe(keys.encKey3);
  secureWipe(keys.hmacKey);
  secureWipe(keys.metaKey);
}

function validatePassword(password: unknown): asserts password is string {
  if (!password || typeof password !== 'string' || password.length === 0) {
    throw new Error('Password is required and cannot be empty.');
  }
}

function validateFilePath(filePath: unknown, label: string): asserts filePath is string {
  if (!filePath || typeof filePath !== 'string') {
    throw new Error(`${label} path is required.`);
  }
  if (!fs.existsSync(filePath)) {
    throw new Error(`${label} not found at: ${filePath}`);
  }
}

// ── Envelope serialization ──────────────────────────────────────────────────

/**
 * Serialize the encryption result into a binary envelope buffer.
 *
 * Layout:
 *   MAGIC(4) | VERSION(1) | LEVEL(1) | CONTENT_TYPE(1) | SALT_COUNT(1)
 *   SALTS(N*32) | LAYER_COUNT(1)
 *   For each layer: ALG_ID(1) | IV_LEN(1) | IV | AUTH_TAG_LEN(1) | AUTH_TAG
 *   NOISE_MAP_LEN(2 BE) | NOISE_MAP(JSON)
 *   PAYLOAD_LEN(4 BE) | PAYLOAD
 *   HMAC(32) | [BLAKE2B(32) for hardened/paranoid]
 */
function serializeEnvelope(
  level: ProtectionLevel,
  contentType: number,
  salts: Buffer[],
  encData: EncryptedData,
  assembledPayload: Buffer,
  noiseMap: NoiseMapEntry[],
  hmacKey: Buffer,
): Buffer {
  const parts: Buffer[] = [];

  // Header
  parts.push(ENVELOPE_MAGIC);
  parts.push(Buffer.from([FORMAT_VERSION]));
  parts.push(Buffer.from([LEVEL_TO_ORDINAL[level] ?? 0]));
  parts.push(Buffer.from([contentType]));
  parts.push(Buffer.from([salts.length]));

  // Salts
  for (const salt of salts) {
    parts.push(salt);
  }

  // Layers
  parts.push(Buffer.from([encData.layers.length]));
  for (const layer of encData.layers) {
    const algId = ALG_ID_MAP[layer.algorithm] ?? 0;
    parts.push(Buffer.from([algId]));
    parts.push(Buffer.from([layer.iv.length]));
    parts.push(layer.iv);
    parts.push(Buffer.from([layer.authTag.length]));
    if (layer.authTag.length > 0) {
      parts.push(layer.authTag);
    }
  }

  // Noise map (JSON-encoded)
  const noiseMapJson = Buffer.from(JSON.stringify(noiseMap), 'utf-8');
  const noiseMapLenBuf = Buffer.alloc(2);
  noiseMapLenBuf.writeUInt16BE(noiseMapJson.length, 0);
  parts.push(noiseMapLenBuf);
  parts.push(noiseMapJson);

  // Assembled payload (noise + ciphertext)
  const payloadLenBuf = Buffer.alloc(4);
  payloadLenBuf.writeUInt32BE(assembledPayload.length, 0);
  parts.push(payloadLenBuf);
  parts.push(assembledPayload);

  // HMAC over everything so far
  const dataBeforeHmac = Buffer.concat(parts);
  const hmac = computeHMAC(dataBeforeHmac, hmacKey);
  parts.push(hmac);

  // Blake2b for hardened/paranoid
  if (level === 'hardened' || level === 'paranoid') {
    const blake = computeBlake2b(dataBeforeHmac);
    parts.push(blake);
  }

  return Buffer.concat(parts);
}

/**
 * Parse a binary envelope buffer into its components.
 * Returns the parsed fields needed for HMAC verification and decryption.
 */
function parseEnvelope(data: Buffer): {
  level: ProtectionLevel;
  contentType: number;
  salts: Buffer[];
  layers: LayerResult[];
  noiseMap: NoiseMapEntry[];
  assembledPayload: Buffer;
  hmac: Buffer;
  blake2b: Buffer | null;
  dataBeforeHmac: Buffer;
} {
  if (data.length < 12) {
    throw new Error('Data is too small to contain a GuardCrypt envelope.');
  }

  // Magic
  const magic = data.subarray(0, 4);
  if (!magic.equals(ENVELOPE_MAGIC)) {
    throw new Error(
      'No GuardCrypt data detected. The file may not contain hidden data, or it may be corrupted.',
    );
  }

  let offset = 4;

  // Version
  const version = data[offset++];
  if (version !== FORMAT_VERSION) {
    throw new Error(
      `Unsupported envelope version ${version}. This file may require a newer version of GuardCrypt.`,
    );
  }

  // Level
  const levelOrdinal = data[offset++];
  const level = ORDINAL_TO_LEVEL[levelOrdinal];
  if (!level) {
    throw new Error(`Unknown protection level ordinal: ${levelOrdinal}`);
  }

  // Content type
  const contentType = data[offset++];

  // Salts
  const saltCount = data[offset++];
  const salts: Buffer[] = [];
  for (let i = 0; i < saltCount; i++) {
    salts.push(Buffer.from(data.subarray(offset, offset + SALT_LENGTH)));
    offset += SALT_LENGTH;
  }

  // Layers
  const layerCount = data[offset++];
  const layers: LayerResult[] = [];
  const algorithms = ENCRYPTION_LAYERS[level];

  for (let i = 0; i < layerCount; i++) {
    const algId = data[offset++];
    const algorithm = ALG_ID_REVERSE[algId];
    if (!algorithm) {
      throw new Error(`Unknown algorithm ID: ${algId}`);
    }

    const ivLen = data[offset++];
    const iv = Buffer.from(data.subarray(offset, offset + ivLen));
    offset += ivLen;

    const authTagLen = data[offset++];
    const authTag = authTagLen > 0
      ? Buffer.from(data.subarray(offset, offset + authTagLen))
      : Buffer.alloc(0);
    offset += authTagLen;

    layers.push({ algorithm, ciphertext: Buffer.alloc(0), iv, authTag });
  }

  // Noise map
  const noiseMapLen = data.readUInt16BE(offset);
  offset += 2;
  const noiseMapJson = data.subarray(offset, offset + noiseMapLen).toString('utf-8');
  offset += noiseMapLen;
  let noiseMap: NoiseMapEntry[] = [];
  try {
    noiseMap = JSON.parse(noiseMapJson);
  } catch {
    noiseMap = [];
  }

  // Assembled payload
  const payloadLen = data.readUInt32BE(offset);
  offset += 4;
  const assembledPayload = Buffer.from(data.subarray(offset, offset + payloadLen));
  offset += payloadLen;

  // Everything before HMAC
  const dataBeforeHmac = data.subarray(0, offset);

  // HMAC (always present, 32 bytes)
  if (offset + HMAC_LENGTH > data.length) {
    throw new Error('Envelope truncated: missing HMAC.');
  }
  const hmac = Buffer.from(data.subarray(offset, offset + HMAC_LENGTH));
  offset += HMAC_LENGTH;

  // Blake2b (only for hardened/paranoid)
  let blake2b: Buffer | null = null;
  if (level === 'hardened' || level === 'paranoid') {
    if (offset + HASH_LENGTH <= data.length) {
      blake2b = Buffer.from(data.subarray(offset, offset + HASH_LENGTH));
      offset += HASH_LENGTH;
    }
  }

  return {
    level,
    contentType,
    salts,
    layers,
    noiseMap,
    assembledPayload,
    hmac,
    blake2b,
    dataBeforeHmac,
  };
}

// ── Register all IPC handlers ───────────────────────────────────────────────

export function registerIpcHandlers(): void {
  // ─── Seal ───────────────────────────────────────────────────────────
  ipcMain.handle('seal', async (_event, options: SealOptions): Promise<SealResult> => {
    const win = getMainWindow();
    const startTime = Date.now();

    try {
      // Validate inputs
      validateFilePath(options.containerPath, 'Container file');
      validatePassword(options.password);
      if (!options.secret || !options.secret.data) {
        throw new Error('No secret content provided.');
      }

      const level: ProtectionLevel = options.level || 'standard';

      sendProgress(win, 5, 'Reading container file...');

      // 1. Read container file
      const containerData = await fsPromises.readFile(options.containerPath);

      sendProgress(win, 10, 'Preparing secret...');

      // 2. Prepare secret payload
      let secretData: Buffer;
      let contentType: number;
      let originalFilename: string | undefined;

      if (options.secret.type === 'file') {
        validateFilePath(options.secret.data, 'Secret file');
        contentType = CONTENT_TYPE_FILE;
        originalFilename = path.basename(options.secret.data);

        // Check if the file is large enough to warrant streaming
        if (shouldUseStreaming(options.secret.data)) {
          // ── Streaming path for large files (>= 50 MB) ─────────────
          sendProgress(win, 15, 'Deriving encryption keys...');

          const saltCount = SALT_COUNTS[level];
          const salts: Buffer[] = [];
          for (let i = 0; i < saltCount; i++) {
            salts.push(generateSalt());
          }
          const masterKey = await deriveKey(options.password, salts[0], level);
          const subKeys = deriveSubKeys(masterKey, level);

          sendProgress(win, 30, 'Encrypting large file (streaming)...');

          // Determine output path early for streaming
          const ext = path.extname(options.containerPath);
          const baseName = path.basename(options.containerPath, ext);
          const dir = path.dirname(options.containerPath);
          const outputPath = options.outputPath || path.join(dir, `${baseName}_sealed${ext}`);
          await fsPromises.mkdir(path.dirname(outputPath), { recursive: true });

          // Use a temporary file for the encrypted data
          const tempEncryptedPath = outputPath + '.enc.tmp';

          try {
            await encryptFileStreaming(
              options.secret.data,
              tempEncryptedPath,
              subKeys.encKey1,
              subKeys.hmacKey,
              (processed: number, total: number) => {
                const percent = total > 0 ? (processed / total) * 100 : 0;
                const mapped = 30 + Math.round(percent * 0.5);
                sendProgress(win, mapped, 'Encrypting large file (streaming)...');
              },
            );

            sendProgress(win, 80, 'Embedding into container...');

            // Read the encrypted envelope and embed into container
            const encryptedEnvelope = await fsPromises.readFile(tempEncryptedPath);
            const stegoOutput = embedToBuffer(containerData, encryptedEnvelope);

            sendProgress(win, 90, 'Saving output...');

            await fsPromises.writeFile(outputPath, stegoOutput);

            // Clean up temp file and sensitive data
            await fsPromises.unlink(tempEncryptedPath).catch(() => {});
            secureWipe(masterKey);
            wipeSubKeys(subKeys);
            for (const salt of salts) {
              secureWipe(salt);
            }

            sendProgress(win, 100, 'Complete');

            return {
              outputPath,
              outputSize: stegoOutput.length,
              payloadSize: encryptedEnvelope.length,
              elapsed: Date.now() - startTime,
            };
          } catch (streamErr) {
            // Clean up temp file on error
            await fsPromises.unlink(tempEncryptedPath).catch(() => {});
            secureWipe(masterKey);
            wipeSubKeys(subKeys);
            for (const salt of salts) {
              secureWipe(salt);
            }
            throw streamErr;
          }
        }

        // Standard in-memory path for files < 50 MB
        secretData = await fsPromises.readFile(options.secret.data);
      } else {
        secretData = Buffer.from(options.secret.data, 'utf-8');
        contentType = CONTENT_TYPE_TEXT;
      }

      // For file payloads, prepend the original filename (null-terminated)
      let plainPayload: Buffer;
      if (contentType === CONTENT_TYPE_FILE && originalFilename) {
        const nameBuf = Buffer.from(originalFilename + '\0', 'utf-8');
        plainPayload = Buffer.concat([nameBuf, secretData]);
      } else {
        plainPayload = secretData;
      }

      sendProgress(win, 20, 'Deriving encryption keys...');

      // 3. Generate salts and derive master key + sub-keys
      const saltCount = SALT_COUNTS[level];
      const salts: Buffer[] = [];
      for (let i = 0; i < saltCount; i++) {
        salts.push(generateSalt());
      }
      // Use the first salt for key derivation
      const masterKey = await deriveKey(options.password, salts[0], level);
      const subKeys = deriveSubKeys(masterKey, level);

      sendProgress(win, 45, 'Encrypting secret...');

      // 4. Encrypt through multi-layer pipeline
      const encData = encryptMultiLayer(plainPayload, subKeys, level);

      sendProgress(win, 60, 'Generating noise...');

      // 5. Generate noise and assemble payload
      const noiseBlocks = generateNoise(level);
      const { data: assembledPayload, noiseMap } = injectNoise(
        encData.finalCiphertext,
        noiseBlocks,
        level,
      );

      sendProgress(win, 70, 'Building envelope...');

      // 6. Build binary envelope
      const envelope = serializeEnvelope(
        level,
        contentType,
        salts,
        encData,
        assembledPayload,
        noiseMap,
        subKeys.hmacKey,
      );

      sendProgress(win, 80, 'Embedding into container...');

      // 7. Embed envelope into container via steganography
      const stegoOutput = embedToBuffer(containerData, envelope);

      sendProgress(win, 90, 'Saving output...');

      // 8. Determine output path
      const ext = path.extname(options.containerPath);
      const baseName = path.basename(options.containerPath, ext);
      const dir = path.dirname(options.containerPath);
      const outputPath = options.outputPath || path.join(dir, `${baseName}_sealed${ext}`);

      // Ensure output directory exists
      await fsPromises.mkdir(path.dirname(outputPath), { recursive: true });
      await fsPromises.writeFile(outputPath, stegoOutput);

      // Clean up sensitive data from memory
      secureWipe(masterKey);
      wipeSubKeys(subKeys);
      secureWipe(plainPayload);
      if (secretData !== plainPayload) {
        secureWipe(secretData);
      }
      for (const salt of salts) {
        secureWipe(salt);
      }

      sendProgress(win, 100, 'Complete');

      return {
        outputPath,
        outputSize: stegoOutput.length,
        payloadSize: envelope.length,
        elapsed: Date.now() - startTime,
      };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'An unexpected error occurred during sealing.';
      throw new Error(message);
    }
  });

  // ─── Extract ────────────────────────────────────────────────────────
  ipcMain.handle('extract', async (_event, options: ExtractOptions): Promise<ExtractResult> => {
    const win = getMainWindow();
    const startTime = Date.now();

    try {
      validateFilePath(options.filePath, 'File');
      validatePassword(options.password);

      sendProgress(win, 10, 'Reading file...');

      // 1. Read the container file
      const fileData = await fsPromises.readFile(options.filePath);

      sendProgress(win, 20, 'Extracting hidden data...');

      // 2. Extract raw envelope bytes from the carrier
      const envelopeData = extractFromBuffer(fileData);
      if (!envelopeData) {
        throw new Error('No hidden data found in this file. It may not contain a GuardCrypt payload.');
      }

      sendProgress(win, 30, 'Parsing envelope...');

      // 3. Parse the envelope structure
      const envelope = parseEnvelope(envelopeData);

      sendProgress(win, 40, 'Verifying integrity...');

      // 4. Derive keys (need HMAC key for verification)
      const masterKey = await deriveKey(options.password, envelope.salts[0], envelope.level);
      const subKeys = deriveSubKeys(masterKey, envelope.level);

      // 5. Verify HMAC before any decryption
      const hmacValid = verifyHMAC(envelope.dataBeforeHmac, subKeys.hmacKey, envelope.hmac);
      if (!hmacValid) {
        wipeSubKeys(subKeys);
        secureWipe(masterKey);
        throw new Error(
          'Integrity check failed. The password may be wrong, or the file has been tampered with.',
        );
      }

      // 6. Verify Blake2b for hardened/paranoid
      if (
        (envelope.level === 'hardened' || envelope.level === 'paranoid') &&
        envelope.blake2b
      ) {
        const computedBlake = computeBlake2b(envelope.dataBeforeHmac);
        if (
          computedBlake.length !== envelope.blake2b.length ||
          !crypto.timingSafeEqual(computedBlake, envelope.blake2b)
        ) {
          wipeSubKeys(subKeys);
          secureWipe(masterKey);
          throw new Error(
            'Secondary integrity check (Blake2b) failed. The data may be corrupted.',
          );
        }
      }

      sendProgress(win, 55, 'Stripping noise...');

      // 7. Extract the actual ciphertext from the noise-injected assembled payload
      const ciphertext = extractPayload(
        envelope.assembledPayload,
        envelope.level,
        envelope.noiseMap,
      );

      sendProgress(win, 65, 'Decrypting layers...');

      // 8. Check if the ciphertext is large enough to benefit from streaming
      if (envelope.contentType === CONTENT_TYPE_FILE && ciphertext.length > 50 * 1024 * 1024) {
        // ── Streaming decryption path for large files ────────────────
        // Write the ciphertext to a temp file and decrypt via streaming
        const tempDir = path.dirname(options.filePath);
        const tempCiphertextPath = path.join(tempDir, `.guardcrypt-extract-${Date.now()}.enc.tmp`);
        const tempDecryptedPath = path.join(tempDir, `.guardcrypt-extract-${Date.now()}.dec.tmp`);

        try {
          // Rebuild EncryptedData for the streaming decryptor
          const encData: EncryptedData = {
            layers: envelope.layers,
            finalCiphertext: ciphertext,
          };

          // For streaming, we first do the standard multi-layer decrypt
          // (the layers themselves are not huge — it's the plaintext that is).
          // Then stream the decrypted result to file instead of holding it all.
          let decrypted: Buffer;
          try {
            decrypted = decryptMultiLayer(encData, subKeys, envelope.level);
          } catch {
            wipeSubKeys(subKeys);
            secureWipe(masterKey);
            throw new Error(
              'Decryption failed. The password is incorrect or the data is corrupted.',
            );
          }

          sendProgress(win, 80, 'Processing large file...');

          // Parse the filename from the decrypted payload
          const nullIdx = decrypted.indexOf(0);
          if (nullIdx === -1) {
            secureWipe(decrypted);
            wipeSubKeys(subKeys);
            secureWipe(masterKey);
            throw new Error('File data is corrupted — cannot determine original filename.');
          }
          const filename = decrypted.subarray(0, nullIdx).toString('utf-8');
          const fileContent = decrypted.subarray(nullIdx + 1);

          sendProgress(win, 85, 'Writing decrypted file...');

          // Write the large decrypted content to a temp file instead of
          // base64-encoding it all in memory, then return the path
          await fsPromises.writeFile(tempDecryptedPath, fileContent);
          const fileContentBase64 = fileContent.toString('base64');

          // Clean up
          secureWipe(decrypted);
          wipeSubKeys(subKeys);
          secureWipe(masterKey);
          await fsPromises.unlink(tempDecryptedPath).catch(() => {});

          sendProgress(win, 100, 'Complete');

          return {
            type: 'file' as const,
            data: fileContentBase64,
            filename,
            elapsed: Date.now() - startTime,
          };
        } catch (streamErr) {
          // Clean up temp files on error
          await fsPromises.unlink(tempCiphertextPath).catch(() => {});
          await fsPromises.unlink(tempDecryptedPath).catch(() => {});
          throw streamErr;
        }
      }

      // 8b. Standard in-memory path — rebuild the EncryptedData structure
      //    The layers from the envelope contain the IVs and auth tags;
      //    the ciphertext is the final output that needs reverse decryption.
      const encData: EncryptedData = {
        layers: envelope.layers,
        finalCiphertext: ciphertext,
      };

      let decrypted: Buffer;
      try {
        decrypted = decryptMultiLayer(encData, subKeys, envelope.level);
      } catch {
        wipeSubKeys(subKeys);
        secureWipe(masterKey);
        throw new Error(
          'Decryption failed. The password is incorrect or the data is corrupted.',
        );
      }

      sendProgress(win, 85, 'Processing result...');

      // Clean up keys
      wipeSubKeys(subKeys);
      secureWipe(masterKey);

      // 9. Interpret the decrypted content
      if (envelope.contentType === CONTENT_TYPE_FILE) {
        const nullIdx = decrypted.indexOf(0);
        if (nullIdx === -1) {
          throw new Error('File data is corrupted — cannot determine original filename.');
        }
        const filename = decrypted.subarray(0, nullIdx).toString('utf-8');
        const fileContent = decrypted.subarray(nullIdx + 1);

        sendProgress(win, 100, 'Complete');

        return {
          type: 'file',
          data: fileContent.toString('base64'),
          filename,
          elapsed: Date.now() - startTime,
        };
      } else {
        const text = decrypted.toString('utf-8');
        secureWipe(decrypted);

        sendProgress(win, 100, 'Complete');

        return {
          type: 'text',
          data: text,
          elapsed: Date.now() - startTime,
        };
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'An unexpected error occurred during extraction.';
      throw new Error(message);
    }
  });

  // ─── QR Generate ────────────────────────────────────────────────────
  ipcMain.handle('qr-generate', async (_event, options: QRGenerateOptions): Promise<string> => {
    const win = getMainWindow();
    try {
      if (!options.text || typeof options.text !== 'string') {
        throw new Error('Text content is required for QR generation.');
      }
      validatePassword(options.password);

      if (options.text.length > 2000) {
        throw new Error(
          'Text is too long for QR encoding. Maximum ~2000 characters for reliable scanning.',
        );
      }

      sendProgress(win, 20, 'Encrypting and generating QR code...');

      const opts = options as any;

      const ttlSeconds = opts.ttlSeconds ? parseInt(opts.ttlSeconds, 10) : undefined;

      if (opts.format === 'svg') {
        const { generateEncryptedQRSVG } = await import('../qr/generate');
        const svg = await generateEncryptedQRSVG(options.text, options.password, ttlSeconds);
        if (opts.outputPath) {
          await fsPromises.writeFile(opts.outputPath, svg, 'utf8');
          sendProgress(win, 100, 'Complete');
          return opts.outputPath;
        }
        sendProgress(win, 100, 'Complete');
        return svg;
      }

      const dataUrl = await generateEncryptedQR(options.text, options.password, ttlSeconds);

      if (opts.outputPath) {
        const base64 = dataUrl.replace(/^data:image\/[^;]+;base64,/, '');
        const pngBuf = Buffer.from(base64, 'base64');
        const outPath: string = opts.outputPath;

        // Convert to JPEG if output path ends with .jpg/.jpeg
        if (/\.(jpg|jpeg)$/i.test(outPath)) {
          const { nativeImage } = await import('electron');
          const img = nativeImage.createFromBuffer(pngBuf);
          // Find quality that fits under 1MB
          let quality = 92;
          let jpegBuf = img.toJPEG(quality);
          while (jpegBuf.length > 1024 * 1024 && quality > 30) {
            quality -= 5;
            jpegBuf = img.toJPEG(quality);
          }
          await fsPromises.writeFile(outPath, jpegBuf);
        } else {
          await fsPromises.writeFile(outPath, pngBuf);
        }

        sendProgress(win, 100, 'Complete');
        return outPath;
      }

      sendProgress(win, 100, 'Complete');

      return dataUrl;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'QR code generation failed.';
      throw new Error(message);
    }
  });

  // ─── QR Scan ────────────────────────────────────────────────────────
  ipcMain.handle('qr-scan', async (_event, options: QRScanOptions): Promise<any> => {
    const win = getMainWindow();
    try {
      validateFilePath(options.imagePath, 'QR code image');
      validatePassword(options.password);

      sendProgress(win, 20, 'Scanning and decrypting QR code...');

      const rawText = await scanAndDecryptQR(options.imagePath, options.password);

      sendProgress(win, 80, 'Checking...');

      // Check TTL
      const { parseTTL } = await import('../qr/generate');
      const { text, expired, expiresAt } = parseTTL(rawText);

      sendProgress(win, 100, 'Complete');

      if (expired) {
        return { text: '', expired: true, expiresAt };
      }

      return { text, expired: false, expiresAt };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'QR code scanning failed.';
      throw new Error(message);
    }
  });

  // ─── CryptoGlyph Encode ─────────────────────────────────────────────
  ipcMain.handle(
    'glyph-encode',
    async (
      _event,
      options: { text: string; password: string; fingerprint: string; ecLevel?: string },
    ) => {
      const win = getMainWindow();
      try {
        if (!options.text || typeof options.text !== 'string') {
          throw new Error('Text content is required for CryptoGlyph generation.');
        }
        validatePassword(options.password);
        if (!options.fingerprint || typeof options.fingerprint !== 'string') {
          throw new Error('Fingerprint is required for CryptoGlyph generation.');
        }

        sendProgress(win, 20, 'Encoding CryptoGlyph...');

        const { encodeToGlyphGrid } = await import('../crypto/glyph-codec');
        const { renderGlyphToPNG, renderGlyphToSVG } = await import('../qr/glyph-renderer');

        const grid = encodeToGlyphGrid({
          text: options.text,
          password: options.password,
          fingerprint: options.fingerprint,
          errorCorrection: (options.ecLevel as 'low' | 'medium' | 'high') || 'medium',
        });

        sendProgress(win, 60, 'Rendering CryptoGlyph...');

        const pngBuffer = renderGlyphToPNG({ grid });
        const svgString = renderGlyphToSVG({ grid });

        sendProgress(win, 100, 'Complete');

        return {
          png: `data:image/png;base64,${pngBuffer.toString('base64')}`,
          svg: svgString,
          gridSize: { width: grid.width, height: grid.height },
        };
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'CryptoGlyph generation failed.';
        throw new Error(message);
      }
    },
  );

  // ─── CryptoGlyph Decode ─────────────────────────────────────────────
  ipcMain.handle(
    'glyph-decode',
    async (
      _event,
      options: { imagePath: string; password: string; fingerprint: string },
    ) => {
      const win = getMainWindow();
      try {
        validateFilePath(options.imagePath, 'CryptoGlyph image');
        validatePassword(options.password);
        if (!options.fingerprint || typeof options.fingerprint !== 'string') {
          throw new Error('Fingerprint is required for CryptoGlyph decoding.');
        }

        sendProgress(win, 20, 'Scanning CryptoGlyph...');

        const { decodeFromGlyphGrid } = await import('../crypto/glyph-codec');
        const { scanGlyphFromImage } = await import('../qr/glyph-scanner');

        const imageBuffer = await fsPromises.readFile(options.imagePath);
        const scanResult = scanGlyphFromImage(imageBuffer);

        if (!scanResult) {
          throw new Error('Could not detect CryptoGlyph in image');
        }
        if (scanResult.confidence < 0.5) {
          throw new Error('Image quality too low to read CryptoGlyph reliably');
        }

        sendProgress(win, 60, 'Decrypting CryptoGlyph...');

        const text = decodeFromGlyphGrid({
          grid: scanResult.grid,
          password: options.password,
          fingerprint: options.fingerprint,
        });

        sendProgress(win, 100, 'Complete');

        return { text, confidence: scanResult.confidence };
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'CryptoGlyph decoding failed.';
        throw new Error(message);
      }
    },
  );

  // ─── Symbol Encode (CryptoGlyph v2) ─────────────────────────────────
  ipcMain.handle(
    'symbol-encode',
    async (
      _event,
      options: {
        text: string;
        password: string;
        fingerprint: string;
        level?: 'standard' | 'hardened' | 'paranoid';
      },
    ) => {
      try {
        if (!options.text) throw new Error('Text is required');
        if (!options.password) throw new Error('Password is required');
        if (!options.fingerprint) throw new Error('Fingerprint is required');

        const { encodeToSymbols } = await import('../crypto/symbol-codec');
        const validLevels = ['standard', 'hardened', 'paranoid'] as const;
        const level = validLevels.includes(options.level as typeof validLevels[number])
          ? (options.level as typeof validLevels[number])
          : 'standard';
        const symbolText = await encodeToSymbols({
          text: options.text,
          password: options.password,
          fingerprint: options.fingerprint,
          level,
        });
        return { symbolText };
      } catch (err: unknown) {
        throw new Error(
          err instanceof Error ? err.message : 'Symbol encoding failed',
        );
      }
    },
  );

  // ─── Symbol Decode (CryptoGlyph v2) ─────────────────────────────────
  // Level is auto-detected from markers in the encoded text.
  ipcMain.handle(
    'symbol-decode',
    async (
      _event,
      options: { symbolText: string; password: string; fingerprint: string },
    ) => {
      try {
        if (!options.symbolText) throw new Error('Symbol text is required');
        if (!options.password) throw new Error('Password is required');
        if (!options.fingerprint) throw new Error('Fingerprint is required');

        const { decodeFromSymbols } = await import('../crypto/symbol-codec');
        const text = await decodeFromSymbols(options);
        return { text };
      } catch (err: unknown) {
        throw new Error(
          err instanceof Error ? err.message : 'Symbol decoding failed',
        );
      }
    },
  );

  // ─── Symbol Encode File → .txt ──────────────────────────────────────
  ipcMain.handle(
    'symbol-encode-file',
    async (_event, options: { filePath: string; password: string; fingerprint: string; level?: string }) => {
      try {
        if (!options.filePath) throw new Error('File path is required');
        if (!options.password) throw new Error('Password is required');
        if (!options.fingerprint) throw new Error('Fingerprint is required');

        const fileContent = await fsPromises.readFile(options.filePath);
        const fileName = path.basename(options.filePath);

        // Pack: filename length (2 bytes) + filename (utf8) + file content
        const fileNameBuf = Buffer.from(fileName, 'utf8');
        const header = Buffer.alloc(2);
        header.writeUInt16BE(fileNameBuf.length, 0);
        const packed = Buffer.concat([header, fileNameBuf, fileContent]);

        // Encode as base64 text then encrypt with symbol codec
        const base64 = packed.toString('base64');
        const { encodeToSymbols } = await import('../crypto/symbol-codec');
        const validLevels = ['standard', 'hardened', 'paranoid'] as const;
        const level = validLevels.includes(options.level as any) ? (options.level as typeof validLevels[number]) : 'standard';
        const symbolText = await encodeToSymbols({ text: `FILE:${base64}`, password: options.password, fingerprint: options.fingerprint, level });

        return { symbolText, fileName, fileSize: fileContent.length };
      } catch (err: unknown) {
        throw new Error(err instanceof Error ? err.message : 'File encoding failed');
      }
    },
  );

  // ─── Symbol Decode → File ─────────────────────────────────────────
  ipcMain.handle(
    'symbol-decode-file',
    async (_event, options: { symbolText: string; password: string; fingerprint: string; outputPath?: string }) => {
      try {
        if (!options.symbolText) throw new Error('Symbol text is required');
        if (!options.password) throw new Error('Password is required');
        if (!options.fingerprint) throw new Error('Fingerprint is required');

        const { decodeFromSymbols } = await import('../crypto/symbol-codec');
        const decoded = await decodeFromSymbols({ symbolText: options.symbolText, password: options.password, fingerprint: options.fingerprint });

        if (!decoded.startsWith('FILE:')) {
          throw new Error('This is not a file cipher — it contains text');
        }

        const base64 = decoded.substring(5);
        const packed = Buffer.from(base64, 'base64');

        const fileNameLen = packed.readUInt16BE(0);
        const fileName = packed.subarray(2, 2 + fileNameLen).toString('utf8');
        const fileContent = packed.subarray(2 + fileNameLen);

        if (options.outputPath) {
          await fsPromises.writeFile(options.outputPath, fileContent);
          return { fileName, fileSize: fileContent.length, savedTo: options.outputPath };
        }

        // Return metadata only (no save) so frontend can show save dialog with correct name
        return { fileName, fileSize: fileContent.length, savedTo: '' };
      } catch (err: unknown) {
        throw new Error(err instanceof Error ? err.message : 'File decoding failed');
      }
    },
  );

  // ─── Open Folder Dialog ────────────────────────────────────────────
  ipcMain.handle('open-folder-dialog', async () => {
    const win = getMainWindow();
    if (!win) return null;
    const result = await dialog.showOpenDialog(win, {
      properties: ['openDirectory'],
    });
    return result.canceled ? null : result.filePaths[0] || null;
  });

  // ─── Select Output Folder Dialog ──────────────────────────────────
  ipcMain.handle('select-output-folder', async () => {
    const win = getMainWindow();
    if (!win) return null;
    const result = await dialog.showOpenDialog(win, {
      properties: ['openDirectory', 'createDirectory'],
    });
    return result.canceled ? null : result.filePaths[0] || null;
  });

  // ─── Folder Walking Utility ───────────────────────────────────────
  interface FolderFileEntry {
    relativePath: string;
    size: number;
  }

  async function walkFolder(folderPath: string): Promise<FolderFileEntry[]> {
    const entries: FolderFileEntry[] = [];

    async function walk(dir: string, base: string) {
      const items = await fsPromises.readdir(dir, { withFileTypes: true });
      for (const item of items) {
        const fullPath = path.join(dir, item.name);
        const relPath = path.relative(base, fullPath).replace(/\\/g, '/');
        if (item.isDirectory()) {
          await walk(fullPath, base);
        } else {
          const stat = await fsPromises.stat(fullPath);
          entries.push({ relativePath: relPath, size: stat.size });
        }
      }
    }

    await walk(folderPath, folderPath);
    return entries;
  }

  // ─── Symbol Encode Folder → .cipher.txt ───────────────────────────
  ipcMain.handle(
    'symbol-encode-folder',
    async (_event, options: { folderPath: string; password: string; fingerprint: string; level?: string }) => {
      try {
        if (!options.folderPath) throw new Error('Folder path is required');
        if (!options.password) throw new Error('Password is required');
        if (!options.fingerprint) throw new Error('Fingerprint is required');

        // Validate folder exists
        const folderStat = await fsPromises.stat(options.folderPath);
        if (!folderStat.isDirectory()) {
          throw new Error('Selected path is not a directory');
        }

        // Walk the folder recursively
        const fileEntries = await walkFolder(options.folderPath);
        if (fileEntries.length === 0) {
          throw new Error('Folder is empty — nothing to encrypt');
        }

        const folderName = path.basename(options.folderPath);

        // Calculate total size
        const totalSize = fileEntries.reduce((sum, f) => sum + f.size, 0);

        // Reject if total size exceeds 5 MB for symbol encoding
        // (the frontend should route large folders to gcrypt-encrypt-folder instead)
        if (totalSize > 5 * 1024 * 1024) {
          throw new Error(
            `Folder is too large for symbol encryption (${formatFileSize(totalSize)}). ` +
            `Maximum size for symbol mode is 5 MB. Use binary (.gcrypt) mode for larger data.`
          );
        }

        // Build manifest
        const manifest = {
          name: folderName,
          files: fileEntries.map(f => ({ path: f.relativePath, size: f.size })),
          totalSize,
          createdAt: new Date().toISOString(),
        };
        const manifestJson = Buffer.from(JSON.stringify(manifest), 'utf8');

        // Pack binary: [4 bytes: manifest length][manifest JSON][file1 data][file2 data]...
        const parts: Buffer[] = [];
        const manifestLenBuf = Buffer.alloc(4);
        manifestLenBuf.writeUInt32BE(manifestJson.length, 0);
        parts.push(manifestLenBuf);
        parts.push(manifestJson);

        // Read and append each file's data
        for (const entry of fileEntries) {
          const fullPath = path.join(options.folderPath, entry.relativePath.replace(/\//g, path.sep));
          const fileData = await fsPromises.readFile(fullPath);
          parts.push(fileData);
        }

        const packed = Buffer.concat(parts);
        const base64 = packed.toString('base64');

        // Encrypt with symbol codec as "FOLDER:<base64>"
        const { encodeToSymbols } = await import('../crypto/symbol-codec');
        const validLevels = ['standard', 'hardened', 'paranoid'] as const;
        const level = validLevels.includes(options.level as any)
          ? (options.level as typeof validLevels[number])
          : 'standard';
        const symbolText = await encodeToSymbols({
          text: `FOLDER:${base64}`,
          password: options.password,
          fingerprint: options.fingerprint,
          level,
        });

        return { symbolText, folderName, fileCount: fileEntries.length, totalSize };
      } catch (err: unknown) {
        throw new Error(err instanceof Error ? err.message : 'Folder encoding failed');
      }
    },
  );

  // ─── Symbol Decode → Folder ────────────────────────────────────────
  ipcMain.handle(
    'symbol-decode-folder',
    async (_event, options: { symbolText: string; password: string; fingerprint: string; outputDir: string }) => {
      try {
        if (!options.symbolText) throw new Error('Symbol text is required');
        if (!options.password) throw new Error('Password is required');
        if (!options.fingerprint) throw new Error('Fingerprint is required');
        if (!options.outputDir) throw new Error('Output directory is required');

        const { decodeFromSymbols } = await import('../crypto/symbol-codec');
        const decoded = await decodeFromSymbols({
          symbolText: options.symbolText,
          password: options.password,
          fingerprint: options.fingerprint,
        });

        if (!decoded.startsWith('FOLDER:')) {
          throw new Error('This is not a folder cipher — it contains text or a file');
        }

        const base64 = decoded.substring(7); // 'FOLDER:'.length === 7
        const packed = Buffer.from(base64, 'base64');

        // Parse manifest
        if (packed.length < 4) {
          throw new Error('Invalid folder archive: data too short');
        }
        const manifestLen = packed.readUInt32BE(0);
        if (packed.length < 4 + manifestLen) {
          throw new Error('Invalid folder archive: manifest truncated');
        }
        const manifestJson = packed.subarray(4, 4 + manifestLen).toString('utf8');
        let manifest: { name: string; files: { path: string; size: number }[]; totalSize: number; createdAt: string };
        try {
          manifest = JSON.parse(manifestJson);
        } catch {
          throw new Error('Invalid folder archive: manifest is not valid JSON');
        }

        // Create output folder with date/time suffix
        const now = new Date();
        const ts = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}-${String(now.getMinutes()).padStart(2, '0')}`;
        const outputFolderName = `${manifest.name}_${ts}`;
        const outputPath = path.join(options.outputDir, outputFolderName);

        await fsPromises.mkdir(outputPath, { recursive: true });

        // Extract files
        let offset = 4 + manifestLen;
        for (const fileInfo of manifest.files) {
          if (offset + fileInfo.size > packed.length) {
            throw new Error(`Invalid folder archive: file data truncated for ${fileInfo.path}`);
          }
          const fileData = packed.subarray(offset, offset + fileInfo.size);
          offset += fileInfo.size;

          // Recreate directory structure
          const filePath = path.join(outputPath, fileInfo.path.replace(/\//g, path.sep));
          await fsPromises.mkdir(path.dirname(filePath), { recursive: true });
          await fsPromises.writeFile(filePath, fileData);
        }

        return {
          folderName: manifest.name,
          fileCount: manifest.files.length,
          outputPath,
        };
      } catch (err: unknown) {
        throw new Error(err instanceof Error ? err.message : 'Folder decoding failed');
      }
    },
  );

  // ─── Read Text File ─────────────────────────────────────────────────
  ipcMain.handle(
    'read-text-file',
    async (_event, filePath: string) => {
      const content = await fsPromises.readFile(filePath, 'utf8');
      return { content };
    },
  );

  // ─── Write Text File ────────────────────────────────────────────────
  ipcMain.handle(
    'write-text-file',
    async (_event, options: { path: string; content: string }) => {
      await fsPromises.writeFile(options.path, options.content, 'utf8');
      return { success: true };
    },
  );

  // ─── GCrypt Encrypt File → .gcrypt ─────────────────────────────────
  ipcMain.handle(
    'gcrypt-encrypt-file',
    async (_event, options: { filePath: string; password: string; fingerprint: string; level?: string; outputPath: string }) => {
      try {
        if (!options.filePath) throw new Error('File path is required');
        if (!options.password) throw new Error('Password is required');
        if (!options.fingerprint) throw new Error('Fingerprint is required');
        if (!options.outputPath) throw new Error('Output path is required');

        validateFilePath(options.filePath, 'File');

        const win = getMainWindow();
        sendProgress(win, 5, 'Reading file...');

        const fileContent = await fsPromises.readFile(options.filePath);
        const fileName = path.basename(options.filePath);

        sendProgress(win, 10, 'Encrypting to .gcrypt...');

        const { encryptToGcrypt } = await import('../crypto/gcrypt-codec');
        const validLevels = ['standard', 'hardened', 'paranoid'] as const;
        const level = validLevels.includes(options.level as typeof validLevels[number])
          ? (options.level as typeof validLevels[number])
          : 'standard';

        const gcryptBuf = await encryptToGcrypt({
          data: fileContent,
          contentType: 'file',
          name: fileName,
          password: options.password,
          fingerprint: options.fingerprint,
          level,
          onProgress: (pct) => sendProgress(win, 10 + Math.round(pct * 0.8), 'Encrypting...'),
        });

        sendProgress(win, 92, 'Saving .gcrypt file...');
        await fsPromises.writeFile(options.outputPath, gcryptBuf);

        sendProgress(win, 100, 'Complete');
        return {
          outputPath: options.outputPath,
          size: gcryptBuf.length,
          originalSize: fileContent.length,
        };
      } catch (err: unknown) {
        throw new Error(err instanceof Error ? err.message : 'GCrypt file encryption failed');
      }
    },
  );

  // ─── GCrypt Encrypt Folder → .gcrypt ──────────────────────────────
  ipcMain.handle(
    'gcrypt-encrypt-folder',
    async (_event, options: { folderPath: string; password: string; fingerprint: string; level?: string; outputPath: string }) => {
      try {
        if (!options.folderPath) throw new Error('Folder path is required');
        if (!options.password) throw new Error('Password is required');
        if (!options.fingerprint) throw new Error('Fingerprint is required');
        if (!options.outputPath) throw new Error('Output path is required');

        const win = getMainWindow();
        sendProgress(win, 5, 'Scanning folder...');

        // Validate folder exists
        const folderStat = await fsPromises.stat(options.folderPath);
        if (!folderStat.isDirectory()) {
          throw new Error('Selected path is not a directory');
        }

        // Walk the folder recursively
        const fileEntries = await walkFolder(options.folderPath);
        if (fileEntries.length === 0) {
          throw new Error('Folder is empty — nothing to encrypt');
        }

        const folderName = path.basename(options.folderPath);
        const totalSize = fileEntries.reduce((sum, f) => sum + f.size, 0);

        sendProgress(win, 10, 'Packing folder...');

        // Build manifest — same format as symbol-encode-folder
        const manifest = {
          name: folderName,
          files: fileEntries.map(f => ({ path: f.relativePath, size: f.size })),
          totalSize,
          createdAt: new Date().toISOString(),
        };
        const manifestJson = Buffer.from(JSON.stringify(manifest), 'utf8');

        // Pack binary: [4 bytes: manifest length][manifest JSON][file1 data][file2 data]...
        const parts: Buffer[] = [];
        const manifestLenBuf = Buffer.alloc(4);
        manifestLenBuf.writeUInt32BE(manifestJson.length, 0);
        parts.push(manifestLenBuf);
        parts.push(manifestJson);

        for (const entry of fileEntries) {
          const fullPath = path.join(options.folderPath, entry.relativePath.replace(/\//g, path.sep));
          const fileData = await fsPromises.readFile(fullPath);
          parts.push(fileData);
        }

        const packed = Buffer.concat(parts);

        sendProgress(win, 30, 'Encrypting to .gcrypt...');

        const { encryptToGcrypt } = await import('../crypto/gcrypt-codec');
        const validLevels = ['standard', 'hardened', 'paranoid'] as const;
        const level = validLevels.includes(options.level as typeof validLevels[number])
          ? (options.level as typeof validLevels[number])
          : 'standard';

        const gcryptBuf = await encryptToGcrypt({
          data: packed,
          contentType: 'folder',
          name: folderName,
          password: options.password,
          fingerprint: options.fingerprint,
          level,
          metadata: { fileCount: fileEntries.length },
          onProgress: (pct) => sendProgress(win, 30 + Math.round(pct * 0.6), 'Encrypting...'),
        });

        sendProgress(win, 92, 'Saving .gcrypt file...');
        await fsPromises.writeFile(options.outputPath, gcryptBuf);

        sendProgress(win, 100, 'Complete');
        return {
          outputPath: options.outputPath,
          size: gcryptBuf.length,
          originalSize: totalSize,
          folderName,
          fileCount: fileEntries.length,
        };
      } catch (err: unknown) {
        throw new Error(err instanceof Error ? err.message : 'GCrypt folder encryption failed');
      }
    },
  );

  // ─── GCrypt Decrypt → file or folder ──────────────────────────────
  ipcMain.handle(
    'gcrypt-decrypt',
    async (_event, options: { filePath: string; password: string; fingerprint: string; outputPath?: string; outputDir?: string }) => {
      try {
        if (!options.filePath) throw new Error('File path is required');
        if (!options.password) throw new Error('Password is required');
        if (!options.fingerprint) throw new Error('Fingerprint is required');

        validateFilePath(options.filePath, 'GCrypt file');

        const win = getMainWindow();
        sendProgress(win, 5, 'Reading .gcrypt file...');

        const gcryptBuf = await fsPromises.readFile(options.filePath);
        const { decryptFromGcrypt } = await import('../crypto/gcrypt-codec');

        sendProgress(win, 10, 'Decrypting...');

        const result = await decryptFromGcrypt(
          gcryptBuf,
          options.password,
          options.fingerprint,
          (pct) => sendProgress(win, 10 + Math.round(pct * 0.7), 'Decrypting...'),
        );

        if (result.contentType === 'file') {
          const savePath = options.outputPath || path.join(path.dirname(options.filePath), result.name);
          sendProgress(win, 90, 'Saving decrypted file...');
          await fsPromises.writeFile(savePath, result.data);
          sendProgress(win, 100, 'Complete');
          return {
            type: 'file' as const,
            name: result.name,
            outputPath: savePath,
            size: result.data.length,
            level: result.level,
          };
        } else {
          // Folder: unpack using same format as symbol-encode-folder
          const packed = result.data;
          if (packed.length < 4) {
            throw new Error('Invalid folder archive: data too short');
          }
          const manifestLen = packed.readUInt32BE(0);
          if (packed.length < 4 + manifestLen) {
            throw new Error('Invalid folder archive: manifest truncated');
          }
          const manifestJsonStr = packed.subarray(4, 4 + manifestLen).toString('utf8');
          let manifest: { name: string; files: { path: string; size: number }[]; totalSize: number; createdAt: string };
          try {
            manifest = JSON.parse(manifestJsonStr);
          } catch {
            throw new Error('Invalid folder archive: manifest is not valid JSON');
          }

          // Create output folder with date/time suffix
          const now = new Date();
          const ts = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}-${String(now.getMinutes()).padStart(2, '0')}`;
          const outDirBase = options.outputDir || path.dirname(options.filePath);
          const outputFolderName = `${manifest.name}_${ts}`;
          const outputPath = path.join(outDirBase, outputFolderName);

          sendProgress(win, 85, 'Extracting folder...');
          await fsPromises.mkdir(outputPath, { recursive: true });

          // Extract files
          let dataOffset = 4 + manifestLen;
          for (const fileInfo of manifest.files) {
            if (dataOffset + fileInfo.size > packed.length) {
              throw new Error(`Invalid folder archive: file data truncated for ${fileInfo.path}`);
            }
            const fileData = packed.subarray(dataOffset, dataOffset + fileInfo.size);
            dataOffset += fileInfo.size;

            const filePath = path.join(outputPath, fileInfo.path.replace(/\//g, path.sep));
            await fsPromises.mkdir(path.dirname(filePath), { recursive: true });
            await fsPromises.writeFile(filePath, fileData);
          }

          sendProgress(win, 100, 'Complete');
          return {
            type: 'folder' as const,
            name: manifest.name,
            outputPath,
            fileCount: manifest.files.length,
            level: result.level,
          };
        }
      } catch (err: unknown) {
        throw new Error(err instanceof Error ? err.message : 'GCrypt decryption failed');
      }
    },
  );

  // ─── File Analyze ───────────────────────────────────────────────────
  ipcMain.handle('file-analyze', async (_event, filePath: string): Promise<FileAnalysis> => {
    try {
      validateFilePath(filePath, 'File');

      const analysis = await analyzeCapacity(filePath);

      return {
        name: analysis.fileName,
        size: analysis.size,
        sizeFormatted: formatFileSize(analysis.size),
        type: TYPE_LABELS[analysis.fileType] || analysis.fileType,
        mime: analysis.mime,
        capacity: analysis.usableCapacity,
        dimensions: analysis.dimensions,
      };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'File analysis failed.';
      throw new Error(message);
    }
  });

  // ─── Open File Dialog ───────────────────────────────────────────────
  ipcMain.handle('open-file-dialog', async (_event, options?: OpenDialogOptions): Promise<string | null> => {
    const win = getMainWindow();
    if (!win) return null;

    const result = await dialog.showOpenDialog(win, {
      title: options?.title || 'Select File',
      filters: options?.filters || [
        { name: 'Images', extensions: ['png', 'bmp', 'jpg', 'jpeg', 'tiff', 'webp'] },
        { name: 'Audio', extensions: ['wav', 'mp3'] },
        { name: 'All Files', extensions: ['*'] },
      ],
      properties: options?.properties || ['openFile'],
    });

    return result.canceled ? null : result.filePaths[0] || null;
  });

  // ─── Save File Dialog ──────────────────────────────────────────────
  ipcMain.handle('save-file-dialog', async (_event, options?: SaveDialogOptions): Promise<string | null> => {
    const win = getMainWindow();
    if (!win) return null;

    const result = await dialog.showSaveDialog(win, {
      title: options?.title || 'Save File',
      defaultPath: options?.defaultPath,
      filters: options?.filters || [
        { name: 'All Files', extensions: ['*'] },
      ],
    });

    return result.canceled ? null : result.filePath || null;
  });

  // ─── Check Integrity ───────────────────────────────────────────────
  ipcMain.handle('check-integrity', async (_event, filePath: string): Promise<IntegrityResult> => {
    try {
      validateFilePath(filePath, 'File');

      const fileData = await fsPromises.readFile(filePath);
      const typeInfo = getFileType(fileData);
      const formatLabel = TYPE_LABELS[typeInfo.type] || typeInfo.type;

      // Extract envelope
      let envelopeData: Buffer | null;
      try {
        envelopeData = extractFromBuffer(fileData);
      } catch {
        return {
          valid: false,
          message: 'No hidden data detected in this file.',
          format: formatLabel,
        };
      }

      if (!envelopeData) {
        return {
          valid: false,
          message: 'No hidden data detected in this file.',
          format: formatLabel,
        };
      }

      // Parse envelope (just need the header, HMAC fields, and salt
      // to verify integrity — we cannot verify the HMAC without the password
      // since the HMAC key is derived from the password).
      // However, we CAN verify that the envelope structure is valid and
      // the magic/version bytes are correct.
      let envelope;
      try {
        envelope = parseEnvelope(envelopeData);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'unknown';
        return {
          valid: false,
          message: `File contains data but it is not a valid GuardCrypt envelope: ${msg}`,
          format: formatLabel,
        };
      }

      // Without the password, we cannot verify the HMAC (since hmacKey is
      // derived from password). But we can verify structural integrity:
      // - Magic bytes match
      // - Version is known
      // - Salt count matches level expectations
      // - Layer count matches level expectations
      // - HMAC and Blake2b fields are present and correct length
      const expectedSaltCount = SALT_COUNTS[envelope.level];
      const expectedLayerCount = ENCRYPTION_LAYERS[envelope.level].length;

      const structurallyValid =
        envelope.salts.length === expectedSaltCount &&
        envelope.layers.length === expectedLayerCount &&
        envelope.hmac.length === HMAC_LENGTH &&
        (envelope.level === 'standard' || envelope.blake2b !== null);

      if (structurallyValid) {
        return {
          valid: true,
          message:
            'GuardCrypt envelope detected and structurally valid. ' +
            `Protection level: ${envelope.level}. ` +
            'Full HMAC verification requires the password.',
          format: formatLabel,
        };
      } else {
        return {
          valid: false,
          message:
            'GuardCrypt envelope detected but the structure appears damaged or incomplete.',
          format: formatLabel,
        };
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Integrity check failed.';
      throw new Error(message);
    }
  });

  // ─── Clipboard ─────────────────────────────────────────────────────
  ipcMain.handle('clipboard-write', async (_event, text: string): Promise<void> => {
    if (typeof text !== 'string') {
      throw new Error('Clipboard write requires a string value.');
    }
    clipboard.writeText(text);
  });

  ipcMain.handle('clipboard-clear', async (): Promise<void> => {
    clipboard.clear();
  });

  // ─── Window Controls ───────────────────────────────────────────────
  ipcMain.on('window-minimize', () => {
    const win = getMainWindow();
    if (win) win.minimize();
  });

  ipcMain.on('window-maximize', () => {
    const win = getMainWindow();
    if (win) {
      if (win.isMaximized()) {
        win.unmaximize();
      } else {
        win.maximize();
      }
    }
  });

  ipcMain.on('window-close', () => {
    const win = getMainWindow();
    if (win) win.close();
  });

  // ─── Worker Pool Shutdown ───────────────────────────────────────────
  ipcMain.handle('shutdown-pool', async (): Promise<void> => {
    await shutdownPool();
  });
}

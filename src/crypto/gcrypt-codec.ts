// ============================================================================
// GuardCrypt — .gcrypt Binary Codec
//
// Encrypts/decrypts data directly to/from a binary .gcrypt file format.
// Designed for large files and folders that exceed the 5MB symbol encoding
// limit. The output file size is roughly equal to the input (often smaller
// thanks to zlib compression).
//
// File format:
//   [8 bytes: magic "GCRYPT01"]
//   [1 byte: content type: 0x01=file, 0x02=folder]
//   [1 byte: protection level: 0x01=standard, 0x02=hardened, 0x03=paranoid]
//   [4 bytes: metadata JSON length (uint32 BE)]
//   [metadata JSON]
//   [32 bytes: salt]
//   [12 bytes: IV]
//   [16 bytes: auth tag]
//   [encrypted data (zlib compressed before encryption)]
//
// Two keys required:
//   1. Password    — used for key derivation
//   2. Fingerprint — combined with password for key material
// ============================================================================

import * as crypto from 'crypto';
import * as zlib from 'zlib';

const MAGIC = Buffer.from('GCRYPT01');
const CONTENT_FILE = 0x01;
const CONTENT_FOLDER = 0x02;
const LEVEL_MAP: Record<string, number> = { standard: 0x01, hardened: 0x02, paranoid: 0x03 };
const LEVEL_REVERSE: Record<number, string> = { 0x01: 'standard', 0x02: 'hardened', 0x03: 'paranoid' };

export interface EncryptOptions {
  data: Buffer;           // raw data to encrypt
  contentType: 'file' | 'folder';
  name: string;           // original filename or folder name
  password: string;
  fingerprint: string;
  level?: 'standard' | 'hardened' | 'paranoid';
  metadata?: Record<string, unknown>;  // extra metadata fields
  onProgress?: (percent: number) => void;
}

export interface DecryptResult {
  data: Buffer;
  contentType: 'file' | 'folder';
  name: string;
  level: string;
  metadata: Record<string, unknown>;
}

export async function encryptToGcrypt(options: EncryptOptions): Promise<Buffer> {
  const level = options.level || 'standard';

  // 1. Compress with zlib
  options.onProgress?.(10);
  const compressed = zlib.deflateSync(options.data, { level: 6 });

  // 2. Derive key from password + fingerprint combined
  options.onProgress?.(30);
  const salt = crypto.randomBytes(32);
  const keyMaterial = options.password + ':' + options.fingerprint;
  const iterations = level === 'paranoid' ? 600000 : level === 'hardened' ? 400000 : 200000;
  const key = await new Promise<Buffer>((resolve, reject) =>
    crypto.pbkdf2(keyMaterial, salt, iterations, 32, 'sha512', (err, k) => err ? reject(err) : resolve(k)));

  // 3. Encrypt with AES-256-GCM
  options.onProgress?.(50);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv, { authTagLength: 16 });
  const encrypted = Buffer.concat([cipher.update(compressed), cipher.final()]);
  const authTag = cipher.getAuthTag();

  // 4. Build metadata
  const fingerprintHash = crypto.createHash('sha256').update(options.fingerprint).digest('hex').substring(0, 16);
  const meta: Record<string, unknown> = {
    name: options.name,
    type: options.contentType,
    originalSize: options.data.length,
    compressedSize: compressed.length,
    createdAt: new Date().toISOString(),
    fingerprint_hash: fingerprintHash,
    ...options.metadata,
  };
  const metaJson = Buffer.from(JSON.stringify(meta), 'utf8');

  // 5. Assemble .gcrypt file
  options.onProgress?.(80);
  const header = Buffer.alloc(8 + 1 + 1 + 4); // magic + type + level + meta length
  MAGIC.copy(header, 0);
  header[8] = options.contentType === 'folder' ? CONTENT_FOLDER : CONTENT_FILE;
  header[9] = LEVEL_MAP[level] || LEVEL_MAP.standard;
  header.writeUInt32BE(metaJson.length, 10);

  options.onProgress?.(100);
  return Buffer.concat([header, metaJson, salt, iv, authTag, encrypted]);
}

export async function decryptFromGcrypt(
  fileBuffer: Buffer,
  password: string,
  fingerprint: string,
  onProgress?: (percent: number) => void,
): Promise<DecryptResult> {
  // 1. Verify magic
  if (fileBuffer.length < 14 || !fileBuffer.subarray(0, 8).equals(MAGIC)) {
    throw new Error('Not a valid .gcrypt file');
  }

  const contentType: 'file' | 'folder' = fileBuffer[8] === CONTENT_FOLDER ? 'folder' : 'file';
  const levelByte = fileBuffer[9];
  const level = LEVEL_REVERSE[levelByte] || 'standard';
  const metaLength = fileBuffer.readUInt32BE(10);

  let offset = 14;

  // 2. Read metadata
  const metaJson = fileBuffer.subarray(offset, offset + metaLength).toString('utf8');
  let metadata: Record<string, unknown>;
  try {
    metadata = JSON.parse(metaJson);
  } catch {
    throw new Error('Invalid .gcrypt file: metadata is corrupted');
  }
  offset += metaLength;

  // 3. Verify fingerprint hash (fail fast before expensive key derivation)
  onProgress?.(10);
  const fingerprintHash = crypto.createHash('sha256').update(fingerprint).digest('hex').substring(0, 16);
  if (metadata.fingerprint_hash && metadata.fingerprint_hash !== fingerprintHash) {
    throw new Error('Wrong fingerprint — the fingerprint does not match the one used for encryption');
  }

  // 4. Read crypto params
  const salt = fileBuffer.subarray(offset, offset + 32); offset += 32;
  const iv = fileBuffer.subarray(offset, offset + 12); offset += 12;
  const authTag = fileBuffer.subarray(offset, offset + 16); offset += 16;
  const encrypted = fileBuffer.subarray(offset);

  // 5. Derive key
  onProgress?.(30);
  const keyMaterial = password + ':' + fingerprint;
  const iterations = level === 'paranoid' ? 600000 : level === 'hardened' ? 400000 : 200000;
  const key = await new Promise<Buffer>((resolve, reject) =>
    crypto.pbkdf2(keyMaterial, salt, iterations, 32, 'sha512', (err, k) => err ? reject(err) : resolve(k)));

  // 6. Decrypt
  onProgress?.(50);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv, { authTagLength: 16 });
  decipher.setAuthTag(authTag);
  let compressed: Buffer;
  try {
    compressed = Buffer.concat([decipher.update(encrypted), decipher.final()]);
  } catch {
    throw new Error('Decryption failed — wrong password or corrupted data');
  }

  // 7. Decompress
  onProgress?.(80);
  let data: Buffer;
  try {
    data = zlib.inflateSync(compressed);
  } catch {
    throw new Error('Decompression failed — the encrypted data may be corrupted');
  }

  onProgress?.(100);
  return { data, contentType, name: metadata.name as string, level, metadata };
}

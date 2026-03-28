/**
 * GuardCrypt Streaming Encryption / Decryption
 *
 * Handles gigabyte-scale files without loading them entirely into memory.
 * Files are split into 16 MB chunks, each encrypted independently with
 * AES-256-GCM using a unique random IV. An overall HMAC-SHA256 covers
 * the entire ciphertext and is verified BEFORE any decryption begins
 * (preventing chosen-ciphertext / oracle attacks).
 *
 * Output format:
 *   [4 bytes: chunk count (uint32 BE)]
 *   [chunk 0]
 *   [chunk 1]
 *   ...
 *   [chunk N-1]
 *   [32 bytes: HMAC-SHA256 over everything above]
 *
 * Each chunk:
 *   [4 bytes: encrypted data size (uint32 BE)]
 *   [12 bytes: IV]
 *   [16 bytes: GCM auth tag]
 *   [encrypted data]
 */

import * as fs from 'fs';
import * as crypto from 'crypto';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const CHUNK_SIZE = 16 * 1024 * 1024; // 16 MB

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface StreamProgressCallback {
  (processed: number, total: number): void;
}

// ---------------------------------------------------------------------------
// Streaming encryption
// ---------------------------------------------------------------------------

/**
 * Encrypt a large file using chunked AES-256-GCM with streaming I/O.
 *
 * Each chunk receives its own random 12-byte IV (no IV reuse). An
 * HMAC-SHA256 is appended at the end to allow integrity verification
 * before any decryption takes place.
 *
 * @param inputPath   Path to the plaintext file
 * @param outputPath  Path where the encrypted file will be written
 * @param key         32-byte AES-256 key
 * @param hmacKey     32-byte HMAC key (should be a different sub-key)
 * @param onProgress  Optional callback invoked after each chunk
 */
export async function encryptFileStreaming(
  inputPath: string,
  outputPath: string,
  key: Buffer,
  hmacKey: Buffer,
  onProgress?: StreamProgressCallback,
): Promise<void> {
  const stat = fs.statSync(inputPath);
  const totalSize = stat.size;
  const chunkCount = Math.ceil(totalSize / CHUNK_SIZE);

  const writeStream = fs.createWriteStream(outputPath);
  const hmac = crypto.createHmac('sha256', hmacKey);

  // Write chunk count header
  const header = Buffer.alloc(4);
  header.writeUInt32BE(chunkCount, 0);
  writeStream.write(header);
  hmac.update(header);

  const readFd = fs.openSync(inputPath, 'r');
  let processed = 0;

  try {
    for (let i = 0; i < chunkCount; i++) {
      const offset = i * CHUNK_SIZE;
      const remaining = totalSize - offset;
      const currentChunkSize = Math.min(CHUNK_SIZE, remaining);

      // Read chunk from disk
      const chunk = Buffer.alloc(currentChunkSize);
      fs.readSync(readFd, chunk, 0, currentChunkSize, offset);

      // Encrypt with a fresh random IV
      const iv = crypto.randomBytes(12);
      const cipher = crypto.createCipheriv('aes-256-gcm', key, iv, { authTagLength: 16 });
      const encrypted = Buffer.concat([cipher.update(chunk), cipher.final()]);
      const authTag = cipher.getAuthTag();

      // Write chunk: [4B size][12B IV][16B authTag][encrypted data]
      const chunkHeader = Buffer.alloc(4);
      chunkHeader.writeUInt32BE(encrypted.length, 0);

      writeStream.write(chunkHeader);
      writeStream.write(iv);
      writeStream.write(authTag);
      writeStream.write(encrypted);

      hmac.update(chunkHeader);
      hmac.update(iv);
      hmac.update(authTag);
      hmac.update(encrypted);

      processed += currentChunkSize;
      if (onProgress) onProgress(processed, totalSize);

      // Wipe plaintext chunk from memory
      chunk.fill(0);
    }

    // Append HMAC-SHA256 at the end
    const hmacDigest = hmac.digest();
    writeStream.write(hmacDigest);
  } finally {
    fs.closeSync(readFd);
    await new Promise<void>((resolve, reject) => {
      writeStream.end((err: Error | null) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }
}

// ---------------------------------------------------------------------------
// Streaming decryption
// ---------------------------------------------------------------------------

/**
 * Decrypt a streaming-encrypted file.
 *
 * The HMAC is verified BEFORE any decryption is attempted (the entire
 * ciphertext is read once for the HMAC check, then a second pass
 * decrypts the chunks). This prevents oracle attacks.
 *
 * @param inputPath   Path to the encrypted file
 * @param outputPath  Path where the decrypted file will be written
 * @param key         32-byte AES-256 key
 * @param hmacKey     32-byte HMAC key
 * @param onProgress  Optional callback invoked after each chunk
 */
export async function decryptFileStreaming(
  inputPath: string,
  outputPath: string,
  key: Buffer,
  hmacKey: Buffer,
  onProgress?: StreamProgressCallback,
): Promise<void> {
  const stat = fs.statSync(inputPath);
  const totalSize = stat.size;

  // Read and verify HMAC first (last 32 bytes)
  const fd = fs.openSync(inputPath, 'r');

  try {
    const storedHmac = Buffer.alloc(32);
    fs.readSync(fd, storedHmac, 0, 32, totalSize - 32);

    // Compute HMAC over everything except the trailing 32-byte HMAC
    const dataSize = totalSize - 32;
    const hmac = crypto.createHmac('sha256', hmacKey);
    let hmacOffset = 0;
    const hmacBuf = Buffer.alloc(Math.min(CHUNK_SIZE, dataSize));

    while (hmacOffset < dataSize) {
      const toRead = Math.min(hmacBuf.length, dataSize - hmacOffset);
      fs.readSync(fd, hmacBuf, 0, toRead, hmacOffset);
      hmac.update(hmacBuf.subarray(0, toRead));
      hmacOffset += toRead;
    }

    const computedHmac = hmac.digest();
    if (!crypto.timingSafeEqual(storedHmac, computedHmac)) {
      throw new Error('HMAC verification failed — file is corrupted or wrong key');
    }

    // Read chunk count
    const headerBuf = Buffer.alloc(4);
    fs.readSync(fd, headerBuf, 0, 4, 0);
    const chunkCount = headerBuf.readUInt32BE(0);

    // Decrypt chunks
    const writeStream = fs.createWriteStream(outputPath);
    let readOffset = 4; // past the chunk count header
    let processed = 0;

    for (let i = 0; i < chunkCount; i++) {
      // Read chunk metadata: [4B size][12B IV][16B authTag]
      const chunkMeta = Buffer.alloc(4 + 12 + 16);
      fs.readSync(fd, chunkMeta, 0, chunkMeta.length, readOffset);
      readOffset += chunkMeta.length;

      const encryptedSize = chunkMeta.readUInt32BE(0);
      const iv = chunkMeta.subarray(4, 16);
      const authTag = chunkMeta.subarray(16, 32);

      // Read encrypted data
      const encrypted = Buffer.alloc(encryptedSize);
      fs.readSync(fd, encrypted, 0, encryptedSize, readOffset);
      readOffset += encryptedSize;

      // Decrypt
      const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv, { authTagLength: 16 });
      decipher.setAuthTag(authTag);
      const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);

      writeStream.write(decrypted);

      processed += encryptedSize;
      if (onProgress) onProgress(processed, dataSize - 4); // subtract header

      // Wipe sensitive data from memory
      encrypted.fill(0);
      decrypted.fill(0);
    }

    await new Promise<void>((resolve, reject) => {
      writeStream.end((err: Error | null) => {
        if (err) reject(err);
        else resolve();
      });
    });
  } finally {
    fs.closeSync(fd);
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Determine if a file is large enough to benefit from streaming processing.
 * Files over 50 MB use streaming; smaller files use the existing in-memory
 * approach.
 */
export function shouldUseStreaming(filePath: string): boolean {
  try {
    const stat = fs.statSync(filePath);
    return stat.size > 50 * 1024 * 1024; // 50 MB threshold
  } catch {
    return false;
  }
}

/**
 * Get file size in bytes.
 */
export function getFileSize(filePath: string): number {
  return fs.statSync(filePath).size;
}

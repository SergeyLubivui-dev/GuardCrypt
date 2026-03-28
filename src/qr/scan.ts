/**
 * GuardCrypt QR Code Scanning and Decryption
 *
 * Reads QR codes from image files or buffers, extracts the Base64-encoded
 * encrypted payload, and decrypts it using AES-256-GCM with a PBKDF2-derived
 * key. Uses Electron's nativeImage API for robust image decoding across all
 * formats (PNG, JPEG, BMP, etc.) and platform-specific variants.
 *
 * This module runs in the main (Node.js) process.
 */

import * as crypto from 'crypto';
import { nativeImage } from 'electron';
import * as fs from 'fs/promises';
import jsQR from 'jsqr';

// ---------------------------------------------------------------------------
// Cryptographic constants (must match generate.ts)
// ---------------------------------------------------------------------------

const SALT_LENGTH = 32;
const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;
const KEY_LENGTH = 32;
const PBKDF2_ITERATIONS = 600_000;
const PBKDF2_DIGEST = 'sha512';

// Minimum packed payload size: salt + iv + authTag + at least 1 byte ciphertext
const MIN_PACKED_SIZE = SALT_LENGTH + IV_LENGTH + AUTH_TAG_LENGTH + 1;

// ---------------------------------------------------------------------------
// Key derivation
// ---------------------------------------------------------------------------

function deriveKey(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise<Buffer>((resolve, reject) => {
    crypto.pbkdf2(
      password,
      salt,
      PBKDF2_ITERATIONS,
      KEY_LENGTH,
      PBKDF2_DIGEST,
      (err, derivedKey) => {
        if (err) {
          reject(new Error(`PBKDF2 key derivation failed: ${err.message}`));
        } else {
          resolve(derivedKey);
        }
      },
    );
  });
}

// ---------------------------------------------------------------------------
// Image decoder using Electron's nativeImage
// ---------------------------------------------------------------------------

/**
 * Decodes an image buffer (PNG, JPEG, BMP, etc.) into raw RGBA pixel data
 * using Electron's nativeImage API.
 *
 * nativeImage.toBitmap() returns BGRA on Windows, so we swap the R and B
 * channels to produce the RGBA format that jsQR requires.
 */
function decodeImageToPixels(
  imageBuffer: Buffer,
): { data: Uint8ClampedArray; width: number; height: number } {
  const image = nativeImage.createFromBuffer(imageBuffer);

  if (image.isEmpty()) {
    throw new Error('Failed to decode image: unsupported or corrupt image data');
  }

  const size = image.getSize();
  const bitmap = image.toBitmap();

  // nativeImage.toBitmap() returns BGRA pixel order; jsQR needs RGBA.
  // Swap the B and R channels in-place.
  const rgba = new Uint8ClampedArray(bitmap.length);
  for (let i = 0; i < bitmap.length; i += 4) {
    rgba[i]     = bitmap[i + 2]; // R <- B
    rgba[i + 1] = bitmap[i + 1]; // G
    rgba[i + 2] = bitmap[i];     // B <- R
    rgba[i + 3] = bitmap[i + 3]; // A
  }

  return { data: rgba, width: size.width, height: size.height };
}

// ---------------------------------------------------------------------------
// QR decoding helper
// ---------------------------------------------------------------------------

/**
 * Attempts to decode a QR code from raw RGBA pixel data.
 * Returns the decoded string content or throws on failure.
 */
function decodeQRFromPixels(
  data: Uint8ClampedArray,
  width: number,
  height: number,
): string {
  const result = jsQR(data, width, height, {
    inversionAttempts: 'attemptBoth',
  });

  if (!result) {
    throw new Error('No QR code found in image');
  }

  return result.data;
}

// ---------------------------------------------------------------------------
// Decryption
// ---------------------------------------------------------------------------

/**
 * Decrypts a packed encrypted payload (Base64 string) using the provided password.
 *
 * Expected binary layout after Base64 decoding:
 *   salt (32 bytes) + iv (12 bytes) + authTag (16 bytes) + ciphertext
 *
 * @param base64Payload - Base64-encoded packed encrypted data
 * @param password      - The passphrase used during encryption
 * @returns The decrypted plaintext string
 */
export async function decryptQRPayload(
  base64Payload: string,
  password: string,
): Promise<string> {
  if (!base64Payload) {
    throw new Error('Payload cannot be empty');
  }
  if (!password) {
    throw new Error('Password cannot be empty');
  }

  let packed: Buffer;
  try {
    packed = Buffer.from(base64Payload, 'base64');
  } catch {
    throw new Error('Invalid Base64 payload');
  }

  if (packed.length < MIN_PACKED_SIZE) {
    throw new Error(
      `Payload too short: expected at least ${MIN_PACKED_SIZE} bytes, got ${packed.length}`,
    );
  }

  // Unpack: salt + iv + authTag + ciphertext
  let offset = 0;

  const salt = packed.subarray(offset, offset + SALT_LENGTH);
  offset += SALT_LENGTH;

  const iv = packed.subarray(offset, offset + IV_LENGTH);
  offset += IV_LENGTH;

  const authTag = packed.subarray(offset, offset + AUTH_TAG_LENGTH);
  offset += AUTH_TAG_LENGTH;

  const ciphertext = packed.subarray(offset);

  // Derive key
  const key = await deriveKey(password, salt);

  // Decrypt AES-256-GCM
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv, {
    authTagLength: AUTH_TAG_LENGTH,
  });
  decipher.setAuthTag(authTag);

  try {
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    return decrypted.toString('utf8');
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    if (
      msg.includes('Unsupported state') ||
      msg.includes('unable to authenticate') ||
      msg.includes('auth')
    ) {
      throw new Error('Decryption failed: wrong password or corrupted data');
    }
    throw new Error(`Decryption failed: ${msg}`);
  }
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Reads an image file, scans for a QR code, and decrypts the embedded payload.
 *
 * @param imagePath - Path to an image file containing a QR code (PNG, JPEG, BMP, etc.)
 * @param password  - The passphrase used during encryption
 * @returns The decrypted plaintext string
 */
export async function scanAndDecryptQR(
  imagePath: string,
  password: string,
): Promise<string> {
  if (!imagePath) {
    throw new Error('Image path cannot be empty');
  }
  if (!password) {
    throw new Error('Password cannot be empty');
  }

  let imageBuffer: Buffer;
  try {
    imageBuffer = await fs.readFile(imagePath);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`Failed to read image file: ${msg}`);
  }

  return scanQRFromBuffer(imageBuffer, password);
}

/**
 * Scans a QR code from an image buffer and decrypts the embedded payload.
 *
 * The buffer can contain any image format supported by Electron's nativeImage
 * (PNG, JPEG, BMP, etc.). The function:
 *  1. Decodes the image to raw RGBA pixels using Electron's nativeImage
 *  2. Scans the pixel data for a QR code using jsQR
 *  3. Decodes the Base64 payload from the QR
 *  4. Decrypts the AES-256-GCM encrypted data
 *
 * @param imageBuffer - Buffer containing an image (PNG, JPEG, BMP, etc.)
 * @param password    - The passphrase used during encryption
 * @returns The decrypted plaintext string
 */
export async function scanQRFromBuffer(
  imageBuffer: Buffer,
  password: string,
): Promise<string> {
  if (!imageBuffer || imageBuffer.length === 0) {
    throw new Error('Image buffer cannot be empty');
  }
  if (!password) {
    throw new Error('Password cannot be empty');
  }

  // Decode image to raw RGBA pixel data using Electron's nativeImage
  let pixelData: { data: Uint8ClampedArray; width: number; height: number };
  try {
    pixelData = decodeImageToPixels(imageBuffer);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`Failed to decode image: ${msg}`);
  }

  // Scan QR code from pixel data
  const base64Payload = decodeQRFromPixels(
    pixelData.data,
    pixelData.width,
    pixelData.height,
  );

  // Decrypt the payload
  return decryptQRPayload(base64Payload, password);
}

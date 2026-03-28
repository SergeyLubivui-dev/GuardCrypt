/**
 * GuardCrypt Encryption Primitives
 *
 * Provides low-level encrypt/decrypt operations for AES-256-GCM,
 * ChaCha20-Poly1305, and XSalsa20-Poly1305 as well as the multi-layer
 * encryption pipeline used by the envelope module.
 */

import * as crypto from 'crypto';
import * as nacl from 'tweetnacl';
import {
  ProtectionLevel,
  ALG_AES_256_GCM,
  ALG_CHACHA20_POLY1305,
  ALG_XSALSA20_POLY1305,
  IV_LENGTH_AES_GCM,
  NONCE_LENGTH_CHACHA20,
  NONCE_LENGTH_XSALSA20,
  AUTH_TAG_LENGTH,
  KEY_LENGTH,
  ENCRYPTION_LAYERS,
} from './constants';
import { SubKeys } from './kdf';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface LayerResult {
  algorithm: string;
  ciphertext: Buffer;
  iv: Buffer; // IV or nonce depending on algorithm
  authTag: Buffer; // authentication tag (empty for XSalsa20 which embeds it)
}

export interface EncryptedData {
  layers: LayerResult[];
  finalCiphertext: Buffer;
}

// ---------------------------------------------------------------------------
// AES-256-GCM
// ---------------------------------------------------------------------------

export function encryptAES256GCM(
  data: Buffer,
  key: Buffer,
): { encrypted: Buffer; iv: Buffer; authTag: Buffer } {
  if (key.length !== KEY_LENGTH) {
    throw new Error(`AES-256-GCM requires a ${KEY_LENGTH}-byte key, got ${key.length}`);
  }

  const iv = crypto.randomBytes(IV_LENGTH_AES_GCM);
  const cipher = crypto.createCipheriv(ALG_AES_256_GCM, key, iv, {
    authTagLength: AUTH_TAG_LENGTH,
  });

  const encrypted = Buffer.concat([cipher.update(data), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return { encrypted, iv, authTag };
}

export function decryptAES256GCM(
  encrypted: Buffer,
  key: Buffer,
  iv: Buffer,
  authTag: Buffer,
): Buffer {
  if (key.length !== KEY_LENGTH) {
    throw new Error(`AES-256-GCM requires a ${KEY_LENGTH}-byte key, got ${key.length}`);
  }
  if (iv.length !== IV_LENGTH_AES_GCM) {
    throw new Error(`AES-256-GCM requires a ${IV_LENGTH_AES_GCM}-byte IV, got ${iv.length}`);
  }

  const decipher = crypto.createDecipheriv(ALG_AES_256_GCM, key, iv, {
    authTagLength: AUTH_TAG_LENGTH,
  });
  decipher.setAuthTag(authTag);

  try {
    return Buffer.concat([decipher.update(encrypted), decipher.final()]);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`AES-256-GCM decryption failed (authentication error): ${msg}`);
  }
}

// ---------------------------------------------------------------------------
// ChaCha20-Poly1305
// ---------------------------------------------------------------------------

export function encryptChaCha20(
  data: Buffer,
  key: Buffer,
): { encrypted: Buffer; nonce: Buffer } {
  if (key.length !== KEY_LENGTH) {
    throw new Error(`ChaCha20-Poly1305 requires a ${KEY_LENGTH}-byte key, got ${key.length}`);
  }

  const nonce = crypto.randomBytes(NONCE_LENGTH_CHACHA20);
  const cipher = crypto.createCipheriv(ALG_CHACHA20_POLY1305, key, nonce, {
    authTagLength: AUTH_TAG_LENGTH,
  });

  const ciphertext = Buffer.concat([cipher.update(data), cipher.final()]);
  const authTag = cipher.getAuthTag();

  // Append the auth tag to the ciphertext for self-contained storage
  const encrypted = Buffer.concat([ciphertext, authTag]);

  return { encrypted, nonce };
}

export function decryptChaCha20(
  encrypted: Buffer,
  key: Buffer,
  nonce: Buffer,
): Buffer {
  if (key.length !== KEY_LENGTH) {
    throw new Error(`ChaCha20-Poly1305 requires a ${KEY_LENGTH}-byte key, got ${key.length}`);
  }
  if (nonce.length !== NONCE_LENGTH_CHACHA20) {
    throw new Error(
      `ChaCha20-Poly1305 requires a ${NONCE_LENGTH_CHACHA20}-byte nonce, got ${nonce.length}`,
    );
  }

  // Auth tag is the last AUTH_TAG_LENGTH bytes
  if (encrypted.length < AUTH_TAG_LENGTH) {
    throw new Error('ChaCha20-Poly1305 ciphertext too short to contain auth tag');
  }
  const ciphertext = encrypted.subarray(0, encrypted.length - AUTH_TAG_LENGTH);
  const authTag = encrypted.subarray(encrypted.length - AUTH_TAG_LENGTH);

  const decipher = crypto.createDecipheriv(ALG_CHACHA20_POLY1305, key, nonce, {
    authTagLength: AUTH_TAG_LENGTH,
  });
  decipher.setAuthTag(authTag);

  try {
    return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`ChaCha20-Poly1305 decryption failed (authentication error): ${msg}`);
  }
}

// ---------------------------------------------------------------------------
// XSalsa20-Poly1305 (via tweetnacl)
// ---------------------------------------------------------------------------

export function encryptXSalsa20(
  data: Buffer,
  key: Buffer,
): { encrypted: Buffer; nonce: Buffer } {
  if (key.length !== KEY_LENGTH) {
    throw new Error(`XSalsa20-Poly1305 requires a ${KEY_LENGTH}-byte key, got ${key.length}`);
  }

  const nonce = crypto.randomBytes(NONCE_LENGTH_XSALSA20);
  const keyUint8 = new Uint8Array(key);
  const nonceUint8 = new Uint8Array(nonce);
  const dataUint8 = new Uint8Array(data);

  const sealed = nacl.secretbox(dataUint8, nonceUint8, keyUint8);
  if (!sealed) {
    throw new Error('XSalsa20-Poly1305 encryption failed');
  }

  return {
    encrypted: Buffer.from(sealed),
    nonce,
  };
}

export function decryptXSalsa20(
  encrypted: Buffer,
  key: Buffer,
  nonce: Buffer,
): Buffer {
  if (key.length !== KEY_LENGTH) {
    throw new Error(`XSalsa20-Poly1305 requires a ${KEY_LENGTH}-byte key, got ${key.length}`);
  }
  if (nonce.length !== NONCE_LENGTH_XSALSA20) {
    throw new Error(
      `XSalsa20-Poly1305 requires a ${NONCE_LENGTH_XSALSA20}-byte nonce, got ${nonce.length}`,
    );
  }

  const keyUint8 = new Uint8Array(key);
  const nonceUint8 = new Uint8Array(nonce);
  const encUint8 = new Uint8Array(encrypted);

  const opened = nacl.secretbox.open(encUint8, nonceUint8, keyUint8);
  if (!opened) {
    throw new Error('XSalsa20-Poly1305 decryption failed (authentication error)');
  }

  return Buffer.from(opened);
}

// ---------------------------------------------------------------------------
// Multi-layer encryption
// ---------------------------------------------------------------------------

/**
 * Applies encryption layers based on the protection level.
 *
 * - Standard:  AES-256-GCM
 * - Hardened:  AES-256-GCM -> ChaCha20-Poly1305
 * - Paranoid:  AES-256-GCM -> ChaCha20-Poly1305 -> XSalsa20-Poly1305
 *
 * Each layer uses a different sub-key (encKey1, encKey2, encKey3).
 */
export function encryptMultiLayer(
  data: Buffer,
  keys: SubKeys,
  level: ProtectionLevel,
): EncryptedData {
  const algorithms = ENCRYPTION_LAYERS[level];
  const keyMap: Record<string, Buffer> = {
    [ALG_AES_256_GCM]: keys.encKey1,
    [ALG_CHACHA20_POLY1305]: keys.encKey2,
    [ALG_XSALSA20_POLY1305]: keys.encKey3,
  };

  const layers: LayerResult[] = [];
  let current = data;

  for (const alg of algorithms) {
    const key = keyMap[alg];
    if (!key) {
      throw new Error(`No key mapped for algorithm: ${alg}`);
    }

    switch (alg) {
      case ALG_AES_256_GCM: {
        const result = encryptAES256GCM(current, key);
        layers.push({
          algorithm: ALG_AES_256_GCM,
          ciphertext: result.encrypted,
          iv: result.iv,
          authTag: result.authTag,
        });
        current = result.encrypted;
        break;
      }
      case ALG_CHACHA20_POLY1305: {
        const result = encryptChaCha20(current, key);
        layers.push({
          algorithm: ALG_CHACHA20_POLY1305,
          ciphertext: result.encrypted,
          iv: result.nonce,
          authTag: Buffer.alloc(0), // auth tag is embedded in ciphertext
        });
        current = result.encrypted;
        break;
      }
      case ALG_XSALSA20_POLY1305: {
        const result = encryptXSalsa20(current, key);
        layers.push({
          algorithm: ALG_XSALSA20_POLY1305,
          ciphertext: result.encrypted,
          iv: result.nonce,
          authTag: Buffer.alloc(0), // auth tag is embedded in ciphertext
        });
        current = result.encrypted;
        break;
      }
      default:
        throw new Error(`Unsupported encryption algorithm: ${alg}`);
    }
  }

  return { layers, finalCiphertext: current };
}

/**
 * Decrypts layers in reverse order.
 */
export function decryptMultiLayer(
  encryptedData: EncryptedData,
  keys: SubKeys,
  level: ProtectionLevel,
): Buffer {
  const algorithms = ENCRYPTION_LAYERS[level];
  const keyMap: Record<string, Buffer> = {
    [ALG_AES_256_GCM]: keys.encKey1,
    [ALG_CHACHA20_POLY1305]: keys.encKey2,
    [ALG_XSALSA20_POLY1305]: keys.encKey3,
  };

  if (encryptedData.layers.length !== algorithms.length) {
    throw new Error(
      `Layer count mismatch: expected ${algorithms.length}, got ${encryptedData.layers.length}`,
    );
  }

  // Decrypt in reverse order: last encrypted layer is decrypted first
  let current = encryptedData.finalCiphertext;

  for (let i = encryptedData.layers.length - 1; i >= 0; i--) {
    const layer = encryptedData.layers[i];
    const key = keyMap[layer.algorithm];
    if (!key) {
      throw new Error(`No key mapped for algorithm: ${layer.algorithm}`);
    }

    switch (layer.algorithm) {
      case ALG_AES_256_GCM:
        current = decryptAES256GCM(current, key, layer.iv, layer.authTag);
        break;
      case ALG_CHACHA20_POLY1305:
        current = decryptChaCha20(current, key, layer.iv);
        break;
      case ALG_XSALSA20_POLY1305:
        current = decryptXSalsa20(current, key, layer.iv);
        break;
      default:
        throw new Error(`Unsupported encryption algorithm: ${layer.algorithm}`);
    }
  }

  return current;
}

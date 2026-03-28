/**
 * GuardCrypt Key Derivation Functions
 *
 * Provides password-based key derivation at three protection levels and
 * HKDF-based sub-key derivation for multi-layer encryption.
 */

import * as crypto from 'crypto';
import * as argon2 from 'argon2';
import {
  ProtectionLevel,
  KDF_PARAMS,
  KEY_LENGTH,
  SALT_LENGTH,
  HKDF_INFO,
  ALG_PBKDF2_SHA512,
} from './constants';

// ---------------------------------------------------------------------------
// Sub-key bundle type
// ---------------------------------------------------------------------------

export interface SubKeys {
  encKey1: Buffer;
  encKey2: Buffer;
  encKey3: Buffer;
  hmacKey: Buffer;
  metaKey: Buffer;
}

// ---------------------------------------------------------------------------
// Salt generation
// ---------------------------------------------------------------------------

export function generateSalt(): Buffer {
  return crypto.randomBytes(SALT_LENGTH);
}

// ---------------------------------------------------------------------------
// PBKDF2-SHA512 (Standard)
// ---------------------------------------------------------------------------

export function deriveKeyStandard(password: string, salt: Buffer): Promise<Buffer> {
  const params = KDF_PARAMS.standard;
  if (params.algorithm !== ALG_PBKDF2_SHA512 || params.iterations === undefined) {
    throw new Error('Invalid KDF params for standard level');
  }
  return new Promise<Buffer>((resolve, reject) => {
    crypto.pbkdf2(
      password,
      salt,
      params.iterations!,
      KEY_LENGTH,
      'sha512',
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
// Argon2id (Hardened)
// ---------------------------------------------------------------------------

export async function deriveKeyHardened(password: string, salt: Buffer): Promise<Buffer> {
  const params = KDF_PARAMS.hardened;
  if (
    params.memoryCost === undefined ||
    params.timeCost === undefined ||
    params.parallelism === undefined
  ) {
    throw new Error('Invalid KDF params for hardened level');
  }

  const hash = await argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: params.memoryCost,
    timeCost: params.timeCost,
    parallelism: params.parallelism,
    hashLength: KEY_LENGTH,
    salt: salt,
    raw: true,
  });

  return Buffer.from(hash);
}

// ---------------------------------------------------------------------------
// Argon2id (Paranoid)
// ---------------------------------------------------------------------------

export async function deriveKeyParanoid(password: string, salt: Buffer): Promise<Buffer> {
  const params = KDF_PARAMS.paranoid;
  if (
    params.memoryCost === undefined ||
    params.timeCost === undefined ||
    params.parallelism === undefined
  ) {
    throw new Error('Invalid KDF params for paranoid level');
  }

  const hash = await argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: params.memoryCost,
    timeCost: params.timeCost,
    parallelism: params.parallelism,
    hashLength: KEY_LENGTH,
    salt: salt,
    raw: true,
  });

  return Buffer.from(hash);
}

// ---------------------------------------------------------------------------
// Dispatcher
// ---------------------------------------------------------------------------

export async function deriveKey(
  password: string,
  salt: Buffer,
  level: ProtectionLevel,
): Promise<Buffer> {
  switch (level) {
    case 'standard':
      return deriveKeyStandard(password, salt);
    case 'hardened':
      return deriveKeyHardened(password, salt);
    case 'paranoid':
      return deriveKeyParanoid(password, salt);
    default:
      throw new Error(`Unknown protection level: ${level as string}`);
  }
}

// ---------------------------------------------------------------------------
// HKDF sub-key derivation
// ---------------------------------------------------------------------------

function hkdfDerive(masterKey: Buffer, info: Buffer): Buffer {
  // Node.js crypto.hkdfSync is available from v15+.
  // Signature: hkdfSync(hash, ikm, salt, info, keylen)
  // We use an empty salt (HKDF extracts from IKM internally).
  const derived = crypto.hkdfSync('sha256', masterKey, Buffer.alloc(0), info, KEY_LENGTH);
  return Buffer.from(derived);
}

export function deriveSubKeys(masterKey: Buffer, level: ProtectionLevel): SubKeys {
  if (masterKey.length !== KEY_LENGTH) {
    throw new Error(`Master key must be ${KEY_LENGTH} bytes, got ${masterKey.length}`);
  }

  // Derive all sub-keys. Every level gets all five keys even if some layers
  // are unused — unused keys are simply never consumed. This avoids leaking
  // the protection level through derivation timing side-channels.
  const encKey1 = hkdfDerive(masterKey, HKDF_INFO.ENC_KEY_1);
  const encKey2 = hkdfDerive(masterKey, HKDF_INFO.ENC_KEY_2);
  const encKey3 = hkdfDerive(masterKey, HKDF_INFO.ENC_KEY_3);
  const hmacKey = hkdfDerive(masterKey, HKDF_INFO.HMAC_KEY);
  const metaKey = hkdfDerive(masterKey, HKDF_INFO.META_KEY);

  // Verify all keys are the correct length
  for (const [name, key] of Object.entries({ encKey1, encKey2, encKey3, hmacKey, metaKey })) {
    if (key.length !== KEY_LENGTH) {
      throw new Error(`HKDF produced invalid key length for ${name}: ${key.length}`);
    }
  }

  return { encKey1, encKey2, encKey3, hmacKey, metaKey };
}

/**
 * GuardCrypt Cryptographic Constants
 *
 * Central definition of all cryptographic parameters, algorithm identifiers,
 * and configuration values used across the encryption engine.
 */

// ---------------------------------------------------------------------------
// Protection levels
// ---------------------------------------------------------------------------

export type ProtectionLevel = 'standard' | 'hardened' | 'paranoid';

// ---------------------------------------------------------------------------
// Format versioning
// ---------------------------------------------------------------------------

export const FORMAT_VERSION = 1;

// ---------------------------------------------------------------------------
// Algorithm identifiers
// ---------------------------------------------------------------------------

export const ALG_AES_256_GCM = 'aes-256-gcm' as const;
export const ALG_CHACHA20_POLY1305 = 'chacha20-poly1305' as const;
export const ALG_XSALSA20_POLY1305 = 'xsalsa20-poly1305' as const;
export const ALG_PBKDF2_SHA512 = 'pbkdf2-sha512' as const;
export const ALG_ARGON2ID = 'argon2id' as const;
export const ALG_HMAC_SHA256 = 'hmac-sha256' as const;
export const ALG_BLAKE2B = 'blake2b' as const;
export const ALG_SHA256 = 'sha256' as const;
export const ALG_HKDF_SHA256 = 'hkdf-sha256' as const;

// ---------------------------------------------------------------------------
// Key / salt / nonce lengths (bytes)
// ---------------------------------------------------------------------------

export const KEY_LENGTH = 32; // 256 bits for all symmetric keys
export const SALT_LENGTH = 32; // 256-bit salts
export const IV_LENGTH_AES_GCM = 12; // 96-bit IV for AES-GCM (NIST recommended)
export const NONCE_LENGTH_CHACHA20 = 12; // 96-bit nonce for ChaCha20-Poly1305
export const NONCE_LENGTH_XSALSA20 = 24; // 192-bit nonce for XSalsa20-Poly1305
export const AUTH_TAG_LENGTH = 16; // 128-bit auth tag for AES-GCM and ChaCha20
export const HMAC_LENGTH = 32; // 256-bit HMAC output
export const HASH_LENGTH = 32; // 256-bit SHA-256 / Blake2b-256 output

// ---------------------------------------------------------------------------
// HKDF info strings for sub-key derivation
// ---------------------------------------------------------------------------

export const HKDF_INFO = {
  ENC_KEY_1: Buffer.from('vibecrypt-enc-key-1-v1', 'utf8'),
  ENC_KEY_2: Buffer.from('vibecrypt-enc-key-2-v1', 'utf8'),
  ENC_KEY_3: Buffer.from('vibecrypt-enc-key-3-v1', 'utf8'),
  HMAC_KEY: Buffer.from('vibecrypt-hmac-key-v1', 'utf8'),
  META_KEY: Buffer.from('vibecrypt-meta-key-v1', 'utf8'),
} as const;

// ---------------------------------------------------------------------------
// KDF parameters per protection level
// ---------------------------------------------------------------------------

export interface KdfParams {
  algorithm: typeof ALG_PBKDF2_SHA512 | typeof ALG_ARGON2ID;
  // PBKDF2
  iterations?: number;
  // Argon2id
  memoryCost?: number; // in KiB
  timeCost?: number;
  parallelism?: number;
}

export const KDF_PARAMS: Record<ProtectionLevel, KdfParams> = {
  standard: {
    algorithm: ALG_PBKDF2_SHA512,
    iterations: 600_000,
  },
  hardened: {
    algorithm: ALG_ARGON2ID,
    memoryCost: 65_536, // 64 MB in KiB
    timeCost: 3,
    parallelism: 4,
  },
  paranoid: {
    algorithm: ALG_ARGON2ID,
    memoryCost: 262_144, // 256 MB in KiB
    timeCost: 6,
    parallelism: 4,
  },
} as const;

// ---------------------------------------------------------------------------
// Noise configuration per protection level
// ---------------------------------------------------------------------------

export interface NoiseConfig {
  blockCount: { min: number; max: number };
  blockSize: { min: number; max: number }; // in bytes
}

export const NOISE_CONFIG: Record<ProtectionLevel, NoiseConfig | null> = {
  standard: null, // No noise for standard level
  hardened: {
    blockCount: { min: 2, max: 2 },
    blockSize: { min: 16_384, max: 262_144 }, // 16KB - 256KB
  },
  paranoid: {
    blockCount: { min: 3, max: 7 },
    blockSize: { min: 262_144, max: 2_097_152 }, // 256KB - 2MB
  },
} as const;

// ---------------------------------------------------------------------------
// Encryption layer configuration per protection level
// ---------------------------------------------------------------------------

export const ENCRYPTION_LAYERS: Record<ProtectionLevel, readonly string[]> = {
  standard: [ALG_AES_256_GCM],
  hardened: [ALG_AES_256_GCM, ALG_CHACHA20_POLY1305],
  paranoid: [ALG_AES_256_GCM, ALG_CHACHA20_POLY1305, ALG_XSALSA20_POLY1305],
} as const;

// ---------------------------------------------------------------------------
// Salt counts per protection level
// ---------------------------------------------------------------------------

export const SALT_COUNTS: Record<ProtectionLevel, number> = {
  standard: 1,
  hardened: 2,
  paranoid: 3,
} as const;

// ---------------------------------------------------------------------------
// Header length field size
// ---------------------------------------------------------------------------

export const HEADER_LENGTH_BYTES = 4; // uint32 big-endian

// ---------------------------------------------------------------------------
// Metadata padding target (obfuscation for Hardened/Paranoid)
// ---------------------------------------------------------------------------

export const METADATA_PAD_BLOCK = 256; // pad metadata to multiples of 256 bytes

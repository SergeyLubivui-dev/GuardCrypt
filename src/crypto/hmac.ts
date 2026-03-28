/**
 * GuardCrypt Integrity Verification
 *
 * HMAC-SHA256, SHA-256, and Blake2b hash operations for envelope
 * integrity verification. All comparisons use constant-time algorithms
 * to prevent timing side-channel attacks.
 */

import * as crypto from 'crypto';
import { ProtectionLevel, HMAC_LENGTH, HASH_LENGTH } from './constants';

// ---------------------------------------------------------------------------
// HMAC-SHA256
// ---------------------------------------------------------------------------

/**
 * Computes HMAC-SHA256 over the given data with the specified key.
 * Returns a 32-byte Buffer.
 */
export function computeHMAC(data: Buffer, key: Buffer): Buffer {
  const hmac = crypto.createHmac('sha256', key);
  hmac.update(data);
  return hmac.digest();
}

/**
 * Verifies an HMAC-SHA256 tag using constant-time comparison.
 * Returns true if the computed HMAC matches the expected value.
 */
export function verifyHMAC(data: Buffer, key: Buffer, expected: Buffer): boolean {
  const computed = computeHMAC(data, key);

  if (computed.length !== expected.length) {
    return false;
  }

  try {
    return crypto.timingSafeEqual(computed, expected);
  } catch {
    // timingSafeEqual throws if lengths differ — should not happen after
    // the length check above, but guard defensively.
    return false;
  }
}

// ---------------------------------------------------------------------------
// SHA-256
// ---------------------------------------------------------------------------

/**
 * Computes SHA-256 hash of the given data.
 * Returns a 32-byte Buffer.
 */
export function computeSHA256(data: Buffer): Buffer {
  return crypto.createHash('sha256').update(data).digest();
}

// ---------------------------------------------------------------------------
// Blake2b
// ---------------------------------------------------------------------------

/**
 * Computes a Blake2b-256 hash of the given data.
 *
 * Uses Node.js crypto.createHash('blake2b512') and truncates to 32 bytes.
 * If blake2b512 is not available in the runtime (older Node.js builds without
 * OpenSSL 1.1+), falls back to SHA-256 for compatibility.
 */
export function computeBlake2b(data: Buffer): Buffer {
  try {
    const hash = crypto.createHash('blake2b512').update(data).digest();
    // Truncate to 32 bytes (Blake2b-256)
    return hash.subarray(0, HASH_LENGTH);
  } catch {
    // Fallback to SHA-256 if Blake2b is not supported
    return computeSHA256(data);
  }
}

// ---------------------------------------------------------------------------
// Combined integrity verification
// ---------------------------------------------------------------------------

/**
 * Verifies data integrity using the appropriate hash/HMAC algorithms for
 * the given protection level.
 *
 * - Standard:           HMAC-SHA256
 * - Hardened / Paranoid: HMAC-SHA256 AND Blake2b-256
 *
 * For Hardened/Paranoid, both the HMAC and the Blake2b hash must match.
 *
 * @param data          The data whose integrity is being verified
 * @param key           The HMAC key
 * @param expectedHmac  The expected HMAC-SHA256 value
 * @param level         The protection level
 * @param expectedBlake Optional expected Blake2b-256 hash (required for Hardened/Paranoid)
 * @returns             true if all integrity checks pass
 */
export function verifyIntegrity(
  data: Buffer,
  key: Buffer,
  expectedHmac: Buffer,
  level: ProtectionLevel,
  expectedBlake?: Buffer,
): boolean {
  // Always verify HMAC
  const hmacValid = verifyHMAC(data, key, expectedHmac);
  if (!hmacValid) {
    return false;
  }

  // For Hardened and Paranoid, also verify Blake2b
  if (level === 'hardened' || level === 'paranoid') {
    if (!expectedBlake || expectedBlake.length === 0) {
      // Blake2b hash is required for Hardened/Paranoid but was not provided
      return false;
    }

    const computedBlake = computeBlake2b(data);

    if (computedBlake.length !== expectedBlake.length) {
      return false;
    }

    try {
      return crypto.timingSafeEqual(computedBlake, expectedBlake);
    } catch {
      return false;
    }
  }

  return true;
}

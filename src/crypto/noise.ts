/**
 * GuardCrypt Noise Injection
 *
 * Generates cryptographically random noise blocks and manages their injection
 * into and extraction from the encrypted envelope. All noise is produced with
 * crypto.randomBytes so it is computationally indistinguishable from ciphertext.
 */

import * as crypto from 'crypto';
import { ProtectionLevel, NOISE_CONFIG } from './constants';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/**
 * Describes the position and size of a noise block within the assembled
 * envelope body. Stored in the encrypted header so the recipient can
 * strip noise during extraction.
 */
export interface NoiseMapEntry {
  /** Byte offset from the start of the noise+payload region */
  offset: number;
  /** Length in bytes */
  length: number;
  /** Whether this block appears before or after the payload */
  position: 'before' | 'after';
}

// ---------------------------------------------------------------------------
// Noise generation
// ---------------------------------------------------------------------------

/**
 * Returns a random integer in [min, max] (inclusive).
 */
function randomIntInRange(min: number, max: number): number {
  if (min > max) throw new Error(`Invalid range: min (${min}) > max (${max})`);
  if (min === max) return min;
  const range = max - min + 1;
  // Use crypto.randomInt for uniform distribution without modulo bias
  return crypto.randomInt(range) + min;
}

/**
 * Generates an array of cryptographically random noise blocks.
 *
 * - Standard: no noise (empty array)
 * - Hardened:  2 blocks, 16 KB - 256 KB each
 * - Paranoid:  3-7 blocks, 256 KB - 2 MB each
 */
export function generateNoise(level: ProtectionLevel): Buffer[] {
  const config = NOISE_CONFIG[level];
  if (!config) {
    return [];
  }

  const blockCount = randomIntInRange(config.blockCount.min, config.blockCount.max);
  const blocks: Buffer[] = [];

  for (let i = 0; i < blockCount; i++) {
    const size = randomIntInRange(config.blockSize.min, config.blockSize.max);
    blocks.push(crypto.randomBytes(size));
  }

  return blocks;
}

// ---------------------------------------------------------------------------
// Noise injection
// ---------------------------------------------------------------------------

/**
 * Wraps the encrypted payload with noise blocks.
 *
 * For Standard level the payload is returned unmodified.
 *
 * For Hardened: 1 block before, 1 block after.
 * For Paranoid: roughly half the blocks before, the rest after.
 *
 * Returns: { assembled buffer, noiseMap describing block positions }
 */
export function injectNoise(
  payload: Buffer,
  noiseBlocks: Buffer[],
  level: ProtectionLevel,
): { data: Buffer; noiseMap: NoiseMapEntry[] } {
  if (level === 'standard' || noiseBlocks.length === 0) {
    return { data: payload, noiseMap: [] };
  }

  // Decide how many blocks go before the payload
  let beforeCount: number;
  if (level === 'hardened') {
    // Always 1 before, 1 after
    beforeCount = 1;
  } else {
    // Paranoid: roughly half before, rest after
    beforeCount = Math.floor(noiseBlocks.length / 2);
  }

  const beforeBlocks = noiseBlocks.slice(0, beforeCount);
  const afterBlocks = noiseBlocks.slice(beforeCount);

  const noiseMap: NoiseMapEntry[] = [];
  const parts: Buffer[] = [];
  let offset = 0;

  // Before-noise
  for (const block of beforeBlocks) {
    noiseMap.push({ offset, length: block.length, position: 'before' });
    parts.push(block);
    offset += block.length;
  }

  // Payload
  const payloadOffset = offset;
  parts.push(payload);
  offset += payload.length;

  // After-noise
  for (const block of afterBlocks) {
    noiseMap.push({ offset, length: block.length, position: 'after' });
    parts.push(block);
    offset += block.length;
  }

  // Store payload offset and length in the noise map as a special entry
  // so extraction knows exactly where the payload lives.
  // We use position 'before' with a sentinel offset of -1 — but it's cleaner
  // to just record the payload bounds separately. We'll use the noiseMap
  // to compute payload bounds by subtraction.

  return { data: Buffer.concat(parts), noiseMap };
}

// ---------------------------------------------------------------------------
// Payload extraction
// ---------------------------------------------------------------------------

/**
 * Strips noise from the assembled data to recover the encrypted payload.
 *
 * Uses the noiseMap (from the decrypted header) to identify noise regions
 * and extract only the payload bytes.
 */
export function extractPayload(
  data: Buffer,
  level: ProtectionLevel,
  noiseMap: NoiseMapEntry[],
): Buffer {
  if (level === 'standard' || noiseMap.length === 0) {
    return data;
  }

  // Sort noise entries by offset
  const sorted = [...noiseMap].sort((a, b) => a.offset - b.offset);

  // The payload occupies the gap between the last 'before' noise block
  // and the first 'after' noise block (or end of before-noise to start
  // of after-noise).

  // Find the end of the last 'before' block
  let payloadStart = 0;
  for (const entry of sorted) {
    if (entry.position === 'before') {
      const blockEnd = entry.offset + entry.length;
      if (blockEnd > payloadStart) {
        payloadStart = blockEnd;
      }
    }
  }

  // Find the start of the first 'after' block
  let payloadEnd = data.length;
  for (const entry of sorted) {
    if (entry.position === 'after') {
      if (entry.offset < payloadEnd) {
        payloadEnd = entry.offset;
      }
    }
  }

  if (payloadStart > payloadEnd) {
    throw new Error(
      'Noise map inconsistency: payload start exceeds payload end. Data may be corrupt.',
    );
  }

  return data.subarray(payloadStart, payloadEnd);
}

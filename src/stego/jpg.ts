// ============================================================================
// GuardCrypt — JPEG Append Steganography
// ============================================================================
//
// JPEG files end with the EOI (End Of Image) marker: FF D9.
// Most image viewers and parsers ignore any data after this marker.
// We embed encrypted payloads after FFD9 using this format:
//
//   [original JPEG data including FFD9]
//   [2 bytes: gap size N (uint16 BE)]
//   [N bytes: random gap data]
//   [4 bytes: payload length (uint32 BE)]
//   [payload bytes]
//   [0-4096 bytes: random tail]
//
// ============================================================================

import * as crypto from 'crypto';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const EOI_MARKER = Buffer.from([0xFF, 0xD9]);
const MAX_GAP = 4096;
const MAX_TAIL = 4096;

// ---------------------------------------------------------------------------
// Find the last FFD9 (EOI) marker in a JPEG buffer
// ---------------------------------------------------------------------------

/**
 * Find the position of the last FFD9 marker in the buffer.
 * Returns the offset of the first byte (0xFF) of the marker, or -1 if not found.
 *
 * We scan from the end backwards for efficiency, but need to find the *correct*
 * EOI that ends the actual JPEG data. In a clean JPEG (no prior embedding),
 * this is the last FFD9. In an already-embedded file, we still want the last
 * FFD9 of the original JPEG content.
 */
function findLastEOI(buffer: Buffer): number {
  // Scan backwards for FF D9
  for (let i = buffer.length - 2; i >= 0; i--) {
    if (buffer[i] === 0xFF && buffer[i + 1] === 0xD9) {
      return i;
    }
  }
  return -1;
}

/**
 * Find the first FFD9 marker after the SOI marker.
 * For a clean JPEG, this is the actual end of image data.
 * We walk through JPEG segments properly to find the true EOI.
 */
function findFirstEOI(buffer: Buffer): number {
  if (buffer.length < 4) return -1;

  // Verify SOI
  if (buffer[0] !== 0xFF || buffer[1] !== 0xD8) return -1;

  let offset = 2;

  while (offset < buffer.length - 1) {
    if (buffer[offset] !== 0xFF) {
      offset++;
      continue;
    }

    const marker = buffer[offset + 1];

    // Skip fill bytes
    if (marker === 0xFF) {
      offset++;
      continue;
    }

    // EOI found
    if (marker === 0xD9) {
      return offset;
    }

    // SOS (Start of Scan) - after this is compressed data
    // We need to scan through it byte by byte looking for FFD9
    if (marker === 0xDA) {
      if (offset + 4 > buffer.length) return -1;
      const segLen = buffer.readUInt16BE(offset + 2);
      offset += 2 + segLen;

      // Scan through compressed data for FF D9
      while (offset < buffer.length - 1) {
        if (buffer[offset] === 0xFF) {
          const next = buffer[offset + 1];
          if (next === 0xD9) {
            return offset; // Found EOI
          }
          if (next === 0x00) {
            // Byte-stuffed FF in scan data, skip
            offset += 2;
            continue;
          }
          if (next >= 0xD0 && next <= 0xD7) {
            // RST markers within scan data
            offset += 2;
            continue;
          }
          // Another marker - could be another SOS or other segment
          if (next === 0xDA) {
            // Another SOS segment
            if (offset + 4 > buffer.length) return -1;
            const innerLen = buffer.readUInt16BE(offset + 2);
            offset += 2 + innerLen;
            continue;
          }
          // Some other segment marker inside the scan — skip its length
          if (offset + 4 <= buffer.length) {
            const innerLen = buffer.readUInt16BE(offset + 2);
            offset += 2 + innerLen;
            continue;
          }
          return -1;
        }
        offset++;
      }
      return -1;
    }

    // Standalone markers (no length field)
    if (marker === 0x00 || marker === 0x01 || (marker >= 0xD0 && marker <= 0xD7)) {
      offset += 2;
      continue;
    }

    // All other markers have a length field
    if (offset + 4 > buffer.length) return -1;
    const segLength = buffer.readUInt16BE(offset + 2);
    offset += 2 + segLength;
  }

  return -1;
}

// ---------------------------------------------------------------------------
// Embedding
// ---------------------------------------------------------------------------

/**
 * Embed a payload into a JPEG buffer by appending data after the EOI marker.
 *
 * @param containerBuffer - The original JPEG file contents
 * @param payload - The encrypted envelope to embed
 * @returns A new buffer containing the JPEG with the embedded payload
 */
export function embedInJPG(containerBuffer: Buffer, payload: Buffer): Buffer {
  const eoiOffset = findFirstEOI(containerBuffer);
  if (eoiOffset === -1) {
    throw new Error('Invalid JPEG: no EOI (FFD9) marker found');
  }

  // Keep everything up to and including the EOI marker
  const jpegData = containerBuffer.subarray(0, eoiOffset + 2);

  // Generate random gap (0 to MAX_GAP bytes)
  const gapSize = crypto.randomInt(0, MAX_GAP + 1);
  const gapData = crypto.randomBytes(gapSize);

  // Generate random tail (0 to MAX_TAIL bytes)
  const tailSize = crypto.randomInt(0, MAX_TAIL + 1);
  const tailData = crypto.randomBytes(tailSize);

  // Build the appended block
  const gapSizeBuf = Buffer.alloc(2);
  gapSizeBuf.writeUInt16BE(gapSize, 0);

  const payloadLenBuf = Buffer.alloc(4);
  payloadLenBuf.writeUInt32BE(payload.length, 0);

  return Buffer.concat([
    jpegData,
    gapSizeBuf,
    gapData,
    payloadLenBuf,
    payload,
    tailData,
  ]);
}

// ---------------------------------------------------------------------------
// Extraction
// ---------------------------------------------------------------------------

/**
 * Extract a payload from a JPEG buffer that has data appended after EOI.
 *
 * @param containerBuffer - The JPEG file contents (with embedded data)
 * @returns The extracted payload buffer, or null if no embedded data found
 */
export function extractFromJPG(containerBuffer: Buffer): Buffer | null {
  const eoiOffset = findFirstEOI(containerBuffer);
  if (eoiOffset === -1) return null;

  const afterEOI = eoiOffset + 2;

  // Need at least 2 (gap size) + 4 (payload length) = 6 bytes after EOI
  if (containerBuffer.length - afterEOI < 6) return null;

  // Read gap size
  const gapSize = containerBuffer.readUInt16BE(afterEOI);

  // Validate: enough data for gap + payload length header
  const payloadLenOffset = afterEOI + 2 + gapSize;
  if (payloadLenOffset + 4 > containerBuffer.length) return null;

  // Read payload length
  const payloadLength = containerBuffer.readUInt32BE(payloadLenOffset);

  // Validate payload length
  if (payloadLength <= 0 || payloadLength > 100_000_000) return null;

  const payloadStart = payloadLenOffset + 4;
  const payloadEnd = payloadStart + payloadLength;
  if (payloadEnd > containerBuffer.length) return null;

  return Buffer.from(containerBuffer.subarray(payloadStart, payloadEnd));
}

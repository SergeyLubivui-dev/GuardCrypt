// ============================================================================
// GuardCrypt — Generic Append Steganography
// ============================================================================
//
// For file formats where we append steganographic data after the valid
// container content (MP3, WAV, PDF, MP4, ZIP, BMP, GIF, TIFF, etc.).
//
// Appended block format:
//
//   [original container data]
//   [8 bytes: masked magic "VCST" (4 bytes XOR'd) + offset to payload start (4 bytes)]
//   [2 bytes: gap size N (uint16 BE)]
//   [N bytes: random gap data]
//   [4 bytes: payload length (uint32 BE)]
//   [payload bytes]
//   [0-4096 bytes: random tail]
//
// The magic bytes "VCST" are XOR'd with a fixed mask to avoid easy detection
// by signature scanners. The offset field stores the distance from the start
// of the 8-byte header to the start of the payload data.
//
// ============================================================================

import * as crypto from 'crypto';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** Raw magic: 'V' 'C' 'S' 'T' => [0x56, 0x43, 0x53, 0x54] */
const MAGIC_RAW = Buffer.from([0x56, 0x43, 0x53, 0x54]);

/** XOR mask applied to the magic bytes to obscure them */
const MAGIC_MASK = Buffer.from([0xA3, 0x7F, 0x1E, 0x82]);

/** Masked magic: MAGIC_RAW XOR MAGIC_MASK */
const MAGIC_MASKED = Buffer.alloc(4);
for (let i = 0; i < 4; i++) {
  MAGIC_MASKED[i] = MAGIC_RAW[i] ^ MAGIC_MASK[i];
}

const MAX_GAP = 4096;
const MAX_TAIL = 4096;

/** Total header size: 4 (masked magic) + 4 (offset) = 8 bytes */
const HEADER_SIZE = 8;

// ---------------------------------------------------------------------------
// Embedding
// ---------------------------------------------------------------------------

/**
 * Embed a payload into a container buffer using generic append steganography.
 *
 * @param containerBuffer - The original file contents
 * @param payload - The encrypted envelope to embed
 * @param _fileType - The detected file type (for potential format-specific handling)
 * @returns A new buffer containing the file with embedded payload
 */
export function embedGeneric(
  containerBuffer: Buffer,
  payload: Buffer,
  _fileType: string,
): Buffer {
  // Generate random gap (0 to MAX_GAP bytes)
  const gapSize = crypto.randomInt(0, MAX_GAP + 1);
  const gapData = crypto.randomBytes(gapSize);

  // Generate random tail (0 to MAX_TAIL bytes)
  const tailSize = crypto.randomInt(0, MAX_TAIL + 1);
  const tailData = crypto.randomBytes(tailSize);

  // Calculate offset from the start of the 8-byte header to the payload start
  // Offset = HEADER_SIZE(8) + gap_size_field(2) + gap(N) + payload_length_field(4) = 14 + N
  const offsetToPayload = HEADER_SIZE + 2 + gapSize + 4;

  // Build the 8-byte header: [4 bytes masked magic] [4 bytes offset BE]
  const header = Buffer.alloc(HEADER_SIZE);
  MAGIC_MASKED.copy(header, 0);
  header.writeUInt32BE(offsetToPayload, 4);

  // Build gap size field
  const gapSizeBuf = Buffer.alloc(2);
  gapSizeBuf.writeUInt16BE(gapSize, 0);

  // Build payload length field
  const payloadLenBuf = Buffer.alloc(4);
  payloadLenBuf.writeUInt32BE(payload.length, 0);

  return Buffer.concat([
    containerBuffer,
    header,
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
 * Extract a payload from a container buffer that has generic append steganography.
 * Searches for the masked magic bytes from the end of the file backwards.
 *
 * @param containerBuffer - The file contents (with embedded data)
 * @param _fileType - The detected file type
 * @returns The extracted payload buffer, or null if no embedded data found
 */
export function extractGeneric(
  containerBuffer: Buffer,
  _fileType: string,
): Buffer | null {
  // Search for the masked magic bytes scanning from the end backwards.
  // The magic could be anywhere after the original container data.
  const magicPos = findMaskedMagic(containerBuffer);
  if (magicPos === -1) return null;

  // Read the offset to payload start
  if (magicPos + HEADER_SIZE > containerBuffer.length) return null;
  const offsetToPayload = containerBuffer.readUInt32BE(magicPos + 4);

  // Calculate payload start position
  const payloadStart = magicPos + offsetToPayload;

  // The 4 bytes before payloadStart should be the payload length
  const payloadLenOffset = payloadStart - 4;
  if (payloadLenOffset < magicPos + HEADER_SIZE) return null;
  if (payloadLenOffset + 4 > containerBuffer.length) return null;

  const payloadLength = containerBuffer.readUInt32BE(payloadLenOffset);

  // Validate
  if (payloadLength <= 0 || payloadLength > 100_000_000) return null;
  if (payloadStart + payloadLength > containerBuffer.length) return null;

  return Buffer.from(containerBuffer.subarray(payloadStart, payloadStart + payloadLength));
}

// ---------------------------------------------------------------------------
// Magic byte search
// ---------------------------------------------------------------------------

/**
 * Search for the masked magic bytes in the buffer, scanning from the end.
 * Returns the offset of the first byte of the magic, or -1 if not found.
 *
 * We search backwards because the stego header is appended at the end,
 * and we want the last occurrence in case the original file happens to
 * contain the same byte sequence.
 */
function findMaskedMagic(buffer: Buffer): number {
  // We need at least HEADER_SIZE + 2 (gap size) + 4 (payload len) + 1 (min payload)
  // bytes after the magic position
  const minTrailingBytes = HEADER_SIZE + 2 + 4 + 1;

  // Start searching from a position where there's enough room for a valid block
  for (let i = buffer.length - minTrailingBytes; i >= 0; i--) {
    if (
      buffer[i] === MAGIC_MASKED[0] &&
      buffer[i + 1] === MAGIC_MASKED[1] &&
      buffer[i + 2] === MAGIC_MASKED[2] &&
      buffer[i + 3] === MAGIC_MASKED[3]
    ) {
      // Verify this looks like a valid header by checking the offset is reasonable
      if (i + HEADER_SIZE <= buffer.length) {
        const offset = buffer.readUInt32BE(i + 4);
        // Offset should be reasonable: at least HEADER_SIZE + 6 (gap_size + payload_len)
        // and the payload start should be within bounds
        if (offset >= 14 && i + offset <= buffer.length) {
          return i;
        }
      }
    }
  }

  return -1;
}

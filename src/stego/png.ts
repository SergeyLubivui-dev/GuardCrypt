// ============================================================================
// GuardCrypt — PNG LSB Steganography
// ============================================================================
//
// Embeds data into PNG images using Least Significant Bit (LSB) steganography.
// CRITICAL: Raw pixel data must be UN-FILTERED before modifying LSBs,
// otherwise PNG row filters (Sub/Up/Average/Paeth) cause cascading artifacts.
//
// Pipeline:
//   1. Decompress IDAT → filtered scanlines
//   2. Un-filter scanlines → raw pixel values
//   3. Modify LSBs of color channel bytes (skip filter bytes, skip alpha)
//   4. Set all filter bytes to 0 (None) — raw values go directly
//   5. Recompress → new IDAT chunks
//   6. Rebuild PNG
// ============================================================================

import * as zlib from 'zlib';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface PNGChunk {
  type: string;
  data: Buffer;
  crc: Buffer;
}

interface IHDRData {
  width: number;
  height: number;
  bitDepth: number;
  colorType: number;
  compressionMethod: number;
  filterMethod: number;
  interlaceMethod: number;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const LENGTH_HEADER_BITS = 32;

// ---------------------------------------------------------------------------
// CRC-32
// ---------------------------------------------------------------------------

let crcTableGenerated = false;
const crcTable = new Uint32Array(256);

function ensureCRCTable(): void {
  if (crcTableGenerated) return;
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    crcTable[n] = c;
  }
  crcTableGenerated = true;
}

function crc32(data: Buffer): number {
  ensureCRCTable();
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    crc = crcTable[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

// ---------------------------------------------------------------------------
// PNG chunk parsing / building
// ---------------------------------------------------------------------------

export function parsePNGChunks(buffer: Buffer): PNGChunk[] {
  if (buffer.length < 8 || !buffer.subarray(0, 8).equals(PNG_SIGNATURE)) {
    throw new Error('Invalid PNG: missing or incorrect signature');
  }

  const chunks: PNGChunk[] = [];
  let offset = 8;

  while (offset < buffer.length) {
    if (offset + 8 > buffer.length) break;

    const dataLength = buffer.readUInt32BE(offset);
    const type = buffer.toString('ascii', offset + 4, offset + 8);
    const chunkEnd = offset + 8 + dataLength + 4;
    if (chunkEnd > buffer.length) break;

    const data = Buffer.from(buffer.subarray(offset + 8, offset + 8 + dataLength));
    const crc = Buffer.from(buffer.subarray(offset + 8 + dataLength, chunkEnd));

    chunks.push({ type, data, crc });
    offset = chunkEnd;

    if (type === 'IEND') break;
  }

  return chunks;
}

export function buildPNG(chunks: PNGChunk[]): Buffer {
  const parts: Buffer[] = [PNG_SIGNATURE];

  for (const chunk of chunks) {
    const lengthBuf = Buffer.alloc(4);
    lengthBuf.writeUInt32BE(chunk.data.length, 0);

    const typeBuf = Buffer.from(chunk.type, 'ascii');
    const crcInput = Buffer.concat([typeBuf, chunk.data]);
    const crcValue = crc32(crcInput);
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE(crcValue >>> 0, 0);

    parts.push(lengthBuf, typeBuf, chunk.data, crcBuf);
  }

  return Buffer.concat(parts);
}

// ---------------------------------------------------------------------------
// IHDR
// ---------------------------------------------------------------------------

function parseIHDR(chunks: PNGChunk[]): IHDRData {
  const ihdr = chunks.find((c) => c.type === 'IHDR');
  if (!ihdr || ihdr.data.length < 13) {
    throw new Error('Invalid PNG: missing or malformed IHDR chunk');
  }
  return {
    width: ihdr.data.readUInt32BE(0),
    height: ihdr.data.readUInt32BE(4),
    bitDepth: ihdr.data[8],
    colorType: ihdr.data[9],
    compressionMethod: ihdr.data[10],
    filterMethod: ihdr.data[11],
    interlaceMethod: ihdr.data[12],
  };
}

function bytesPerPixel(colorType: number, bitDepth: number): number {
  const cs = bitDepth / 8;
  switch (colorType) {
    case 0: return 1 * cs;
    case 2: return 3 * cs;
    case 3: return 1;
    case 4: return 2 * cs;
    case 6: return 4 * cs;
    default: throw new Error(`Unsupported PNG color type: ${colorType}`);
  }
}

function lsbChannelsPerPixel(colorType: number): number {
  switch (colorType) {
    case 0: return 1;
    case 2: return 3;
    case 3: return 0;
    case 4: return 1;
    case 6: return 3;
    default: return 0;
  }
}

// ---------------------------------------------------------------------------
// IDAT decompression / compression
// ---------------------------------------------------------------------------

export function decompressIDAT(chunks: PNGChunk[]): Buffer {
  const idatBuffers: Buffer[] = [];
  for (const chunk of chunks) {
    if (chunk.type === 'IDAT') idatBuffers.push(chunk.data);
  }
  if (idatBuffers.length === 0) throw new Error('Invalid PNG: no IDAT chunks found');
  return zlib.inflateSync(Buffer.concat(idatBuffers));
}

export function compressToIDAT(rawData: Buffer): PNGChunk[] {
  const compressed = zlib.deflateSync(rawData, { level: zlib.constants.Z_DEFAULT_COMPRESSION });
  const CHUNK_SIZE = 65536;
  const chunks: PNGChunk[] = [];
  for (let offset = 0; offset < compressed.length; offset += CHUNK_SIZE) {
    const end = Math.min(offset + CHUNK_SIZE, compressed.length);
    chunks.push({ type: 'IDAT', data: Buffer.from(compressed.subarray(offset, end)), crc: Buffer.alloc(4) });
  }
  return chunks;
}

// ---------------------------------------------------------------------------
// PNG Filter: un-filter and re-filter
// ---------------------------------------------------------------------------

function paethPredictor(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

/**
 * Un-filter all scanlines in-place, converting filtered data to raw pixel values.
 * After this, each scanline's filter byte is set to 0 (None).
 */
function unfilterScanlines(data: Buffer, width: number, height: number, bpp: number): Buffer {
  const stride = 1 + width * bpp; // filter byte + pixel bytes per row
  const raw = Buffer.alloc(data.length);

  for (let y = 0; y < height; y++) {
    const rowStart = y * stride;
    const filterType = data[rowStart];
    raw[rowStart] = 0; // Set filter to None for output

    for (let x = 0; x < width * bpp; x++) {
      const i = rowStart + 1 + x;
      const curr = data[i];

      // a = raw byte to the left (same row), 0 if x < bpp
      const a = x >= bpp ? raw[i - bpp] : 0;
      // b = raw byte above (previous row, same position), 0 if first row
      const b = y > 0 ? raw[i - stride] : 0;
      // c = raw byte above-left, 0 if first row or x < bpp
      const c = y > 0 && x >= bpp ? raw[i - stride - bpp] : 0;

      switch (filterType) {
        case 0: // None
          raw[i] = curr;
          break;
        case 1: // Sub
          raw[i] = (curr + a) & 0xff;
          break;
        case 2: // Up
          raw[i] = (curr + b) & 0xff;
          break;
        case 3: // Average
          raw[i] = (curr + Math.floor((a + b) / 2)) & 0xff;
          break;
        case 4: // Paeth
          raw[i] = (curr + paethPredictor(a, b, c)) & 0xff;
          break;
        default:
          raw[i] = curr; // Unknown filter, treat as None
          break;
      }
    }
  }

  return raw;
}

// ---------------------------------------------------------------------------
// LSB embedding
// ---------------------------------------------------------------------------

export function embedInPNG(containerBuffer: Buffer, payload: Buffer): Buffer {
  const chunks = parsePNGChunks(containerBuffer);
  const ihdr = parseIHDR(chunks);

  if (ihdr.bitDepth !== 8) {
    throw new Error(`LSB steganography requires 8-bit depth PNG (got ${ihdr.bitDepth}-bit)`);
  }
  if (ihdr.interlaceMethod !== 0) {
    throw new Error('LSB steganography does not support interlaced PNGs');
  }
  if (ihdr.colorType === 3) {
    throw new Error('LSB steganography does not support palette-based PNGs');
  }

  const lsbChannels = lsbChannelsPerPixel(ihdr.colorType);
  if (lsbChannels === 0) {
    throw new Error(`Cannot embed in PNG with color type ${ihdr.colorType}`);
  }

  const totalBitsAvailable = ihdr.width * ihdr.height * lsbChannels;
  const bitsNeeded = LENGTH_HEADER_BITS + payload.length * 8;
  if (bitsNeeded > totalBitsAvailable) {
    throw new Error(
      `Payload too large: need ${bitsNeeded} bits but only ${totalBitsAvailable} available ` +
        `(max ${Math.floor((totalBitsAvailable - LENGTH_HEADER_BITS) / 8)} bytes)`,
    );
  }

  const bpp = bytesPerPixel(ihdr.colorType, ihdr.bitDepth);
  const stride = 1 + ihdr.width * bpp;

  // Decompress IDAT → filtered scanlines
  const filteredData = decompressIDAT(chunks);

  const expectedSize = stride * ihdr.height;
  if (filteredData.length !== expectedSize) {
    throw new Error(`Raw pixel data size mismatch: got ${filteredData.length}, expected ${expectedSize}`);
  }

  // UN-FILTER scanlines to get true raw pixel values
  // This is CRITICAL — modifying LSBs on filtered data causes cascading artifacts
  const rawData = unfilterScanlines(filteredData, ihdr.width, ihdr.height, bpp);

  // Build the bit stream: 32-bit length header + payload bytes
  const lengthBuf = Buffer.alloc(4);
  lengthBuf.writeUInt32BE(payload.length, 0);
  const bitSource = Buffer.concat([lengthBuf, payload]);
  const totalBitsToWrite = bitSource.length * 8;

  // Embed bits into LSB of color channels on the RAW (un-filtered) pixel data
  let bitIndex = 0;
  const hasAlpha = ihdr.colorType === 4 || ihdr.colorType === 6;
  const alphaChannelIndex = ihdr.colorType === 4 ? 1 : ihdr.colorType === 6 ? 3 : -1;

  for (let y = 0; y < ihdr.height && bitIndex < totalBitsToWrite; y++) {
    const scanlineOffset = y * stride;
    // Filter byte is already set to 0 (None) by unfilterScanlines

    for (let x = 0; x < ihdr.width && bitIndex < totalBitsToWrite; x++) {
      const pixelOffset = scanlineOffset + 1 + x * bpp;

      for (let ch = 0; ch < bpp && bitIndex < totalBitsToWrite; ch++) {
        if (hasAlpha && ch === alphaChannelIndex) continue;

        const byteOffset = pixelOffset + ch;
        const bitValue = (bitSource[bitIndex >>> 3] >>> (7 - (bitIndex & 7))) & 1;

        // Replace LSB — since data is un-filtered, this changes pixel value by at most 1
        rawData[byteOffset] = (rawData[byteOffset] & 0xfe) | bitValue;
        bitIndex++;
      }
    }
  }

  // Recompress (filter bytes are all 0 = None, so rawData goes directly)
  const newIDATChunks = compressToIDAT(rawData);

  // Replace old IDAT chunks
  const newChunks: PNGChunk[] = [];
  let idatInserted = false;
  for (const chunk of chunks) {
    if (chunk.type === 'IDAT') {
      if (!idatInserted) {
        newChunks.push(...newIDATChunks);
        idatInserted = true;
      }
    } else {
      newChunks.push(chunk);
    }
  }

  return buildPNG(newChunks);
}

// ---------------------------------------------------------------------------
// LSB extraction
// ---------------------------------------------------------------------------

export function extractFromPNG(containerBuffer: Buffer): Buffer | null {
  let chunks: PNGChunk[];
  try {
    chunks = parsePNGChunks(containerBuffer);
  } catch {
    return null;
  }

  let ihdr: IHDRData;
  try {
    ihdr = parseIHDR(chunks);
  } catch {
    return null;
  }

  if (ihdr.bitDepth !== 8 || ihdr.interlaceMethod !== 0 || ihdr.colorType === 3) {
    return null;
  }

  const lsbChannels = lsbChannelsPerPixel(ihdr.colorType);
  if (lsbChannels === 0) return null;

  let filteredData: Buffer;
  try {
    filteredData = decompressIDAT(chunks);
  } catch {
    return null;
  }

  const bpp = bytesPerPixel(ihdr.colorType, ihdr.bitDepth);
  const stride = 1 + ihdr.width * bpp;
  const totalBitsAvailable = ihdr.width * ihdr.height * lsbChannels;

  if (totalBitsAvailable < LENGTH_HEADER_BITS) return null;

  // Un-filter to get raw pixel data (matching what embedInPNG wrote)
  const rawData = unfilterScanlines(filteredData, ihdr.width, ihdr.height, bpp);

  const hasAlpha = ihdr.colorType === 4 || ihdr.colorType === 6;
  const alphaChannelIndex = ihdr.colorType === 4 ? 1 : ihdr.colorType === 6 ? 3 : -1;

  // Read 32-bit length header
  let bitIndex = 0;
  let payloadLength = 0;

  outerLength: for (let y = 0; y < ihdr.height; y++) {
    const scanlineOffset = y * stride;
    for (let x = 0; x < ihdr.width; x++) {
      const pixelOffset = scanlineOffset + 1 + x * bpp;
      for (let ch = 0; ch < bpp; ch++) {
        if (hasAlpha && ch === alphaChannelIndex) continue;
        if (bitIndex >= LENGTH_HEADER_BITS) break outerLength;

        const bit = rawData[pixelOffset + ch] & 1;
        payloadLength = (payloadLength << 1) | bit;
        bitIndex++;
      }
    }
  }

  if (payloadLength <= 0 || payloadLength > 100_000_000) return null;

  const totalBitsNeeded = LENGTH_HEADER_BITS + payloadLength * 8;
  if (totalBitsNeeded > totalBitsAvailable) return null;

  // Read payload
  const result = Buffer.alloc(payloadLength);
  bitIndex = 0;
  let payloadBitIndex = 0;

  for (let y = 0; y < ihdr.height && bitIndex < totalBitsNeeded; y++) {
    const scanlineOffset = y * stride;
    for (let x = 0; x < ihdr.width && bitIndex < totalBitsNeeded; x++) {
      const pixelOffset = scanlineOffset + 1 + x * bpp;
      for (let ch = 0; ch < bpp && bitIndex < totalBitsNeeded; ch++) {
        if (hasAlpha && ch === alphaChannelIndex) continue;

        if (bitIndex >= LENGTH_HEADER_BITS) {
          const bit = rawData[pixelOffset + ch] & 1;
          const byteIdx = payloadBitIndex >>> 3;
          const bitOff = 7 - (payloadBitIndex & 7);
          result[byteIdx] = result[byteIdx] | (bit << bitOff);
          payloadBitIndex++;
        }

        bitIndex++;
      }
    }
  }

  return result;
}

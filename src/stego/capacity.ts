// ============================================================================
// GuardCrypt — Steganography Capacity Analysis
// ============================================================================

import * as fs from 'fs/promises';
import * as path from 'path';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface FileTypeInfo {
  type: string;
  mime: string;
  extension: string;
}

export interface ContainerAnalysis {
  fileName: string;
  fileType: string;
  mime: string;
  size: number;
  dimensions?: { width: number; height: number };
  maxCapacity: number;
  usableCapacity: number;
  recommended: boolean;
}

// ---------------------------------------------------------------------------
// Magic byte signatures
// ---------------------------------------------------------------------------

interface MagicSignature {
  bytes: number[];
  offset: number;
  type: string;
  mime: string;
  extension: string;
}

const SIGNATURES: MagicSignature[] = [
  { bytes: [0x89, 0x50, 0x4E, 0x47], offset: 0, type: 'png', mime: 'image/png', extension: '.png' },
  { bytes: [0xFF, 0xD8, 0xFF],       offset: 0, type: 'jpeg', mime: 'image/jpeg', extension: '.jpg' },
  { bytes: [0x42, 0x4D],             offset: 0, type: 'bmp', mime: 'image/bmp', extension: '.bmp' },
  { bytes: [0x47, 0x49, 0x46],       offset: 0, type: 'gif', mime: 'image/gif', extension: '.gif' },
  { bytes: [0x49, 0x44, 0x33],       offset: 0, type: 'mp3', mime: 'audio/mpeg', extension: '.mp3' },
  { bytes: [0xFF, 0xFB],             offset: 0, type: 'mp3', mime: 'audio/mpeg', extension: '.mp3' },
  { bytes: [0xFF, 0xF3],             offset: 0, type: 'mp3', mime: 'audio/mpeg', extension: '.mp3' },
  { bytes: [0xFF, 0xF2],             offset: 0, type: 'mp3', mime: 'audio/mpeg', extension: '.mp3' },
  { bytes: [0x52, 0x49, 0x46, 0x46], offset: 0, type: 'wav', mime: 'audio/wav', extension: '.wav' },
  { bytes: [0x25, 0x50, 0x44, 0x46], offset: 0, type: 'pdf', mime: 'application/pdf', extension: '.pdf' },
  { bytes: [0x50, 0x4B, 0x03, 0x04], offset: 0, type: 'zip', mime: 'application/zip', extension: '.zip' },
  // TIFF little-endian
  { bytes: [0x49, 0x49, 0x2A, 0x00], offset: 0, type: 'tiff', mime: 'image/tiff', extension: '.tiff' },
  // TIFF big-endian
  { bytes: [0x4D, 0x4D, 0x00, 0x2A], offset: 0, type: 'tiff', mime: 'image/tiff', extension: '.tiff' },
];

// MP4 ftyp box: 4-byte size at offset 0, then 'ftyp' at offset 4
const FTYP_MARKER = [0x66, 0x74, 0x79, 0x70]; // 'ftyp'

// RIFF subtypes
const WAVE_MARKER = [0x57, 0x41, 0x56, 0x45]; // 'WAVE'
const AVI_MARKER  = [0x41, 0x56, 0x49, 0x20]; // 'AVI '

// ---------------------------------------------------------------------------
// File type detection from buffer header
// ---------------------------------------------------------------------------

export function getFileType(buffer: Buffer): FileTypeInfo {
  if (buffer.length < 12) {
    return { type: 'unknown', mime: 'application/octet-stream', extension: '' };
  }

  // Check MP4 (ftyp at offset 4)
  if (buffer.length >= 8) {
    let isFtyp = true;
    for (let i = 0; i < FTYP_MARKER.length; i++) {
      if (buffer[4 + i] !== FTYP_MARKER[i]) {
        isFtyp = false;
        break;
      }
    }
    if (isFtyp) {
      return { type: 'mp4', mime: 'video/mp4', extension: '.mp4' };
    }
  }

  // Check RIFF subtypes (WAV vs AVI)
  if (buffer.length >= 12 &&
      buffer[0] === 0x52 && buffer[1] === 0x49 &&
      buffer[2] === 0x46 && buffer[3] === 0x46) {
    let isWave = true;
    for (let i = 0; i < WAVE_MARKER.length; i++) {
      if (buffer[8 + i] !== WAVE_MARKER[i]) {
        isWave = false;
        break;
      }
    }
    if (isWave) {
      return { type: 'wav', mime: 'audio/wav', extension: '.wav' };
    }

    let isAvi = true;
    for (let i = 0; i < AVI_MARKER.length; i++) {
      if (buffer[8 + i] !== AVI_MARKER[i]) {
        isAvi = false;
        break;
      }
    }
    if (isAvi) {
      return { type: 'avi', mime: 'video/x-msvideo', extension: '.avi' };
    }

    // Generic RIFF
    return { type: 'riff', mime: 'application/octet-stream', extension: '.riff' };
  }

  // Check all other signatures
  for (const sig of SIGNATURES) {
    if (sig.type === 'wav') continue; // Already handled above via RIFF
    if (buffer.length < sig.offset + sig.bytes.length) continue;

    let match = true;
    for (let i = 0; i < sig.bytes.length; i++) {
      if (buffer[sig.offset + i] !== sig.bytes[i]) {
        match = false;
        break;
      }
    }
    if (match) {
      return { type: sig.type, mime: sig.mime, extension: sig.extension };
    }
  }

  return { type: 'unknown', mime: 'application/octet-stream', extension: '' };
}

// ---------------------------------------------------------------------------
// Image dimension extraction
// ---------------------------------------------------------------------------

export function getDimensions(
  buffer: Buffer,
  type: string,
): { width: number; height: number } | null {
  switch (type) {
    case 'png':
      return getPNGDimensions(buffer);
    case 'jpeg':
      return getJPEGDimensions(buffer);
    case 'bmp':
      return getBMPDimensions(buffer);
    default:
      return null;
  }
}

/**
 * PNG: Width and height are in the IHDR chunk, which is always the first chunk.
 * Layout: 8-byte signature, then IHDR chunk:
 *   [4 bytes length][4 bytes 'IHDR'][4 bytes width BE][4 bytes height BE]...
 * Width at offset 16, height at offset 20.
 */
function getPNGDimensions(buffer: Buffer): { width: number; height: number } | null {
  // Minimum: 8 (sig) + 4 (len) + 4 (type) + 4 (w) + 4 (h) = 24 bytes
  if (buffer.length < 24) return null;

  // Verify IHDR type
  const chunkType = buffer.toString('ascii', 12, 16);
  if (chunkType !== 'IHDR') return null;

  const width = buffer.readUInt32BE(16);
  const height = buffer.readUInt32BE(20);
  return { width, height };
}

/**
 * JPEG: Dimensions are in a Start Of Frame marker (SOFn: 0xFFC0-0xFFCF, excluding 0xFFC4 and 0xFFC8).
 * Layout after SOFn marker: [2 bytes length][1 byte precision][2 bytes height BE][2 bytes width BE]
 */
function getJPEGDimensions(buffer: Buffer): { width: number; height: number } | null {
  if (buffer.length < 4) return null;

  let offset = 2; // Skip SOI marker (FFD8)

  while (offset < buffer.length - 1) {
    // Find next marker (0xFF followed by non-zero byte)
    if (buffer[offset] !== 0xFF) {
      offset++;
      continue;
    }

    const marker = buffer[offset + 1];

    // Skip padding bytes (0xFF)
    if (marker === 0xFF) {
      offset++;
      continue;
    }

    // Skip standalone markers (RST, SOI, EOI, TEM)
    if (marker === 0x00 || marker === 0x01 || (marker >= 0xD0 && marker <= 0xD9)) {
      offset += 2;
      continue;
    }

    // Check for SOF markers (0xC0-0xCF, excluding 0xC4 DHT, 0xC8 JPG, 0xCC DAC)
    if (marker >= 0xC0 && marker <= 0xCF &&
        marker !== 0xC4 && marker !== 0xC8 && marker !== 0xCC) {
      // SOFn found: offset+2 = length (2), offset+4 = precision (1),
      // offset+5 = height (2), offset+7 = width (2)
      if (offset + 9 > buffer.length) return null;
      const height = buffer.readUInt16BE(offset + 5);
      const width = buffer.readUInt16BE(offset + 7);
      return { width, height };
    }

    // Skip this segment: read its length and advance
    if (offset + 4 > buffer.length) return null;
    const segmentLength = buffer.readUInt16BE(offset + 2);
    offset += 2 + segmentLength;
  }

  return null;
}

/**
 * BMP: Width at offset 18 (4 bytes LE signed), height at offset 22 (4 bytes LE signed).
 * Height can be negative (top-down DIB), so we take absolute value.
 */
function getBMPDimensions(buffer: Buffer): { width: number; height: number } | null {
  if (buffer.length < 26) return null;
  const width = buffer.readInt32LE(18);
  const height = Math.abs(buffer.readInt32LE(22));
  return { width, height };
}

// ---------------------------------------------------------------------------
// Capacity analysis
// ---------------------------------------------------------------------------

/**
 * Analyze a container file's suitability for steganography.
 * Detects file type, image dimensions, and calculates available capacity.
 */
export async function analyzeCapacity(filePath: string): Promise<ContainerAnalysis> {
  const stat = await fs.stat(filePath);
  const fileSize = stat.size;
  const fileName = path.basename(filePath);

  // Read enough header to detect type and dimensions (64 KB covers all cases)
  const headerSize = Math.min(fileSize, 65536);
  const handle = await fs.open(filePath, 'r');
  try {
    const headerBuf = Buffer.alloc(headerSize);
    await handle.read(headerBuf, 0, headerSize, 0);

    const typeInfo = getFileType(headerBuf);
    const dimensions = getDimensions(headerBuf, typeInfo.type);

    let maxCapacity: number;
    let usableCapacity: number;
    let recommended: boolean;

    if (typeInfo.type === 'png' && dimensions) {
      // PNG LSB capacity: 1 bit per color channel byte, 3 channels (RGB)
      // Subtract 32 bits (4 bytes) used for storing payload length
      const lsbBits = dimensions.width * dimensions.height * 3;
      maxCapacity = Math.floor(lsbBits / 8) - 4; // subtract length header
      // Usable capacity: recommend using at most 50% to minimize visual artifacts
      usableCapacity = Math.floor(maxCapacity * 0.5);
      recommended = maxCapacity > 0;
    } else if (typeInfo.type === 'jpeg') {
      // JPEG append: practically unlimited, but flag if payload would be
      // larger than 50% of the container (suspicious size increase)
      maxCapacity = Number.MAX_SAFE_INTEGER;
      // Recommend keeping payload under 50% of container size
      usableCapacity = Math.floor(fileSize * 0.5);
      recommended = fileSize >= 10240; // At least 10 KB container
    } else if (typeInfo.type === 'unknown') {
      // Unknown format: still can use generic append, but not recommended
      maxCapacity = Number.MAX_SAFE_INTEGER;
      usableCapacity = Math.floor(fileSize * 0.25);
      recommended = false;
    } else {
      // Generic append for known formats (MP3, WAV, PDF, MP4, ZIP, etc.)
      maxCapacity = Number.MAX_SAFE_INTEGER;
      usableCapacity = Math.floor(fileSize * 0.5);
      recommended = fileSize >= 4096; // At least 4 KB container
    }

    return {
      fileName,
      fileType: typeInfo.type,
      mime: typeInfo.mime,
      size: fileSize,
      dimensions: dimensions ?? undefined,
      maxCapacity,
      usableCapacity,
      recommended,
    };
  } finally {
    await handle.close();
  }
}

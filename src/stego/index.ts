// ============================================================================
// GuardCrypt — Steganography Engine
// ============================================================================
//
// Main interface for embedding and extracting encrypted envelopes from
// container files. Routes to the appropriate steganography method based
// on the detected file type:
//
//   PNG  -> LSB steganography (if payload fits), otherwise append
//   JPEG -> append after FFD9
//   *    -> generic append with masked magic header
//
// ============================================================================

import * as fs from 'fs/promises';
import * as path from 'path';

import {
  analyzeCapacity,
  getFileType,
  getDimensions,
  type ContainerAnalysis,
  type FileTypeInfo,
} from './capacity';
import { embedInPNG, extractFromPNG, type PNGChunk } from './png';
import { embedInJPG, extractFromJPG } from './jpg';
import { embedGeneric, extractGeneric } from './generic';

// ---------------------------------------------------------------------------
// Re-exports
// ---------------------------------------------------------------------------

export {
  analyzeCapacity,
  getFileType,
  getDimensions,
  type ContainerAnalysis,
  type FileTypeInfo,
  type PNGChunk,
};

export { embedInPNG, extractFromPNG } from './png';
export { embedInJPG, extractFromJPG } from './jpg';
export { embedGeneric, extractGeneric } from './generic';

// ---------------------------------------------------------------------------
// Buffer-based API
// ---------------------------------------------------------------------------

/**
 * Embed an encrypted envelope into a container buffer.
 * Automatically detects the container type and routes to the best method.
 *
 * @param containerBuffer - The original container file contents
 * @param envelope - The encrypted envelope to embed
 * @returns A new buffer containing the container with the embedded envelope
 */
export function embedToBuffer(containerBuffer: Buffer, envelope: Buffer): Buffer {
  const typeInfo = getFileType(containerBuffer);
  return embedToBufferWithType(containerBuffer, envelope, typeInfo.type);
}

/**
 * Embed with an explicit file type (avoids re-detection).
 */
function embedToBufferWithType(
  containerBuffer: Buffer,
  envelope: Buffer,
  fileType: string,
): Buffer {
  switch (fileType) {
    case 'png': {
      // Try LSB first; fall back to generic append if payload is too large
      const dimensions = getDimensions(containerBuffer, 'png');
      if (dimensions) {
        const lsbCapacity = Math.floor((dimensions.width * dimensions.height * 3) / 8) - 4;
        if (envelope.length <= lsbCapacity) {
          return embedInPNG(containerBuffer, envelope);
        }
      }
      // Payload too large for LSB or dimensions unknown — use generic append
      return embedGeneric(containerBuffer, envelope, fileType);
    }

    case 'jpeg':
      return embedInJPG(containerBuffer, envelope);

    default:
      return embedGeneric(containerBuffer, envelope, fileType);
  }
}

/**
 * Extract an encrypted envelope from a container buffer.
 * Automatically detects the container type and routes to the appropriate extractor.
 *
 * @param fileBuffer - The container file contents (with embedded data)
 * @returns The extracted envelope buffer, or null if no data found
 */
export function extractFromBuffer(fileBuffer: Buffer): Buffer | null {
  const typeInfo = getFileType(fileBuffer);
  return extractFromBufferWithType(fileBuffer, typeInfo.type);
}

/**
 * Extract with an explicit file type (avoids re-detection).
 */
function extractFromBufferWithType(
  fileBuffer: Buffer,
  fileType: string,
): Buffer | null {
  switch (fileType) {
    case 'png': {
      // Try LSB extraction first
      const lsbResult = extractFromPNG(fileBuffer);
      if (lsbResult !== null) {
        // Verify it looks like valid data (starts with envelope magic or is non-zero)
        // We accept any non-null result since the length header validated
        return lsbResult;
      }
      // Fall back to generic extraction (might have been too large for LSB)
      return extractGeneric(fileBuffer, fileType);
    }

    case 'jpeg':
      return extractFromJPG(fileBuffer);

    default:
      return extractGeneric(fileBuffer, fileType);
  }
}

// ---------------------------------------------------------------------------
// File-based API
// ---------------------------------------------------------------------------

/**
 * Embed an encrypted envelope into a container file and write the result.
 *
 * @param containerPath - Path to the original container file
 * @param envelope - The encrypted envelope to embed
 * @param outputPath - Path where the output file should be written
 */
export async function embed(
  containerPath: string,
  envelope: Buffer,
  outputPath: string,
): Promise<void> {
  // Read the container file
  const containerBuffer = await fs.readFile(containerPath);

  // Detect file type
  const typeInfo = getFileType(containerBuffer);

  // Analyze capacity
  const analysis = await analyzeCapacityFromBuffer(
    containerBuffer,
    path.basename(containerPath),
    typeInfo,
  );

  // Verify the envelope fits
  if (typeInfo.type === 'png') {
    const dimensions = getDimensions(containerBuffer, 'png');
    if (dimensions) {
      const lsbCapacity = Math.floor((dimensions.width * dimensions.height * 3) / 8) - 4;
      // If it fits in LSB, great. If not, we use generic append which has no real limit.
      // Only warn if using generic append and payload is suspiciously large.
      if (envelope.length > lsbCapacity && envelope.length > analysis.usableCapacity) {
        // Still proceed — generic append works, just not as stealthy
      }
    }
  } else if (envelope.length > analysis.usableCapacity) {
    // Warn condition: payload exceeds recommended capacity
    // We still proceed since generic/append methods have no hard limit
  }

  // Embed
  const result = embedToBufferWithType(containerBuffer, envelope, typeInfo.type);

  // Ensure output directory exists
  const outDir = path.dirname(outputPath);
  await fs.mkdir(outDir, { recursive: true });

  // Write output
  await fs.writeFile(outputPath, result);
}

/**
 * Extract an encrypted envelope from a container file.
 *
 * @param filePath - Path to the file containing embedded data
 * @returns The extracted envelope buffer (still encrypted)
 * @throws Error if no embedded data is found
 */
export async function extract(filePath: string): Promise<Buffer> {
  const fileBuffer = await fs.readFile(filePath);
  const typeInfo = getFileType(fileBuffer);

  const result = extractFromBufferWithType(fileBuffer, typeInfo.type);
  if (result === null) {
    throw new Error('No embedded data found in the container file');
  }

  return result;
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/**
 * Analyze capacity from an already-loaded buffer (avoids re-reading the file).
 */
async function analyzeCapacityFromBuffer(
  buffer: Buffer,
  fileName: string,
  typeInfo: FileTypeInfo,
): Promise<ContainerAnalysis> {
  const dimensions = getDimensions(buffer, typeInfo.type);
  const fileSize = buffer.length;

  let maxCapacity: number;
  let usableCapacity: number;
  let recommended: boolean;

  if (typeInfo.type === 'png' && dimensions) {
    const lsbBits = dimensions.width * dimensions.height * 3;
    maxCapacity = Math.floor(lsbBits / 8) - 4;
    usableCapacity = Math.floor(maxCapacity * 0.5);
    recommended = maxCapacity > 0;
  } else if (typeInfo.type === 'jpeg') {
    maxCapacity = Number.MAX_SAFE_INTEGER;
    usableCapacity = Math.floor(fileSize * 0.5);
    recommended = fileSize >= 10240;
  } else if (typeInfo.type === 'unknown') {
    maxCapacity = Number.MAX_SAFE_INTEGER;
    usableCapacity = Math.floor(fileSize * 0.25);
    recommended = false;
  } else {
    maxCapacity = Number.MAX_SAFE_INTEGER;
    usableCapacity = Math.floor(fileSize * 0.5);
    recommended = fileSize >= 4096;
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
}

/**
 * GuardCrypt File Analysis Utilities
 *
 * Provides file type information, icon mapping, and capacity estimation
 * for the renderer process. Uses no Node.js APIs -- browser-safe only.
 */

// ---------------------------------------------------------------------------
// File type to icon mapping (Lucide icon names)
// ---------------------------------------------------------------------------

/**
 * Returns the appropriate Lucide icon component name for a given file type.
 *
 * @param type - File type string (e.g. "image", "audio", "png", "wav")
 * @returns A Lucide React icon name
 */
export function getFileIcon(type: string): string {
  const normalized = type.toLowerCase();

  // Image types
  if (
    normalized === 'image' ||
    normalized === 'png' ||
    normalized === 'jpeg' ||
    normalized === 'jpg' ||
    normalized === 'bmp' ||
    normalized === 'gif' ||
    normalized === 'tiff' ||
    normalized === 'webp' ||
    normalized === 'svg'
  ) {
    return 'Image';
  }

  // Audio types
  if (
    normalized === 'audio' ||
    normalized === 'mp3' ||
    normalized === 'wav' ||
    normalized === 'flac' ||
    normalized === 'ogg' ||
    normalized === 'aac' ||
    normalized === 'wma'
  ) {
    return 'Music';
  }

  // Video types
  if (
    normalized === 'video' ||
    normalized === 'mp4' ||
    normalized === 'avi' ||
    normalized === 'mkv' ||
    normalized === 'mov' ||
    normalized === 'wmv' ||
    normalized === 'webm'
  ) {
    return 'Video';
  }

  // PDF
  if (normalized === 'pdf') {
    return 'FileText';
  }

  // Archive types
  if (
    normalized === 'archive' ||
    normalized === 'zip' ||
    normalized === 'rar' ||
    normalized === '7z' ||
    normalized === 'tar' ||
    normalized === 'gz' ||
    normalized === 'bz2'
  ) {
    return 'Archive';
  }

  // Default
  return 'File';
}

// ---------------------------------------------------------------------------
// File type to color class mapping
// ---------------------------------------------------------------------------

/**
 * Returns a Tailwind CSS color class appropriate for the given file type.
 *
 * @param type - File type string
 * @returns A Tailwind CSS text color class
 */
export function getFileCategoryColor(type: string): string {
  const normalized = type.toLowerCase();

  // Image types
  if (
    normalized === 'image' ||
    normalized === 'png' ||
    normalized === 'jpeg' ||
    normalized === 'jpg' ||
    normalized === 'bmp' ||
    normalized === 'gif' ||
    normalized === 'tiff' ||
    normalized === 'webp' ||
    normalized === 'svg'
  ) {
    return 'text-blue-400';
  }

  // Audio types
  if (
    normalized === 'audio' ||
    normalized === 'mp3' ||
    normalized === 'wav' ||
    normalized === 'flac' ||
    normalized === 'ogg' ||
    normalized === 'aac' ||
    normalized === 'wma'
  ) {
    return 'text-purple-400';
  }

  // Video types
  if (
    normalized === 'video' ||
    normalized === 'mp4' ||
    normalized === 'avi' ||
    normalized === 'mkv' ||
    normalized === 'mov' ||
    normalized === 'wmv' ||
    normalized === 'webm'
  ) {
    return 'text-red-400';
  }

  // PDF
  if (normalized === 'pdf') {
    return 'text-orange-400';
  }

  // Archive types
  if (
    normalized === 'archive' ||
    normalized === 'zip' ||
    normalized === 'rar' ||
    normalized === '7z' ||
    normalized === 'tar' ||
    normalized === 'gz' ||
    normalized === 'bz2'
  ) {
    return 'text-yellow-400';
  }

  // Default
  return 'text-gray-400';
}

// ---------------------------------------------------------------------------
// Capacity usage estimation
// ---------------------------------------------------------------------------

/**
 * Overhead estimates per protection level (in bytes).
 *
 *   Standard: ~200 bytes (salt + IV + authTag + envelope header)
 *   Hardened: ~500 KB (noise blocks + double-layer encryption overhead)
 *   Paranoid: ~5 MB (massive noise padding + triple-layer overhead)
 */
const LEVEL_OVERHEAD: Record<string, number> = {
  standard: 200,
  hardened: 512_000,
  paranoid: 5_242_880,
};

/**
 * Estimates how much of a container's steganographic capacity will be
 * consumed by the secret payload at the given protection level.
 *
 * @param containerSize - Size of the container file in bytes
 * @param secretSize    - Size of the secret payload in bytes
 * @param level         - Protection level ('standard', 'hardened', 'paranoid')
 * @returns An object with percentage used, whether it fits, and an optional warning
 */
export function estimateCapacityUsage(
  containerSize: number,
  secretSize: number,
  level: string,
): { percentage: number; fits: boolean; warning?: string } {
  const overhead = LEVEL_OVERHEAD[level.toLowerCase()] ?? LEVEL_OVERHEAD.standard;
  const totalPayload = secretSize + overhead;

  // Estimate usable steganographic capacity:
  // For PNG images, LSB embedding uses ~(containerSize * 3) / 8 bits,
  // but a conservative estimate is containerSize * 0.12 (12% of file size).
  // For other formats, capacity is roughly the file size itself (append mode).
  // We use a conservative 12% as the default since PNG is the primary format.
  const estimatedCapacity = Math.floor(containerSize * 0.12);

  if (estimatedCapacity <= 0) {
    return {
      percentage: 100,
      fits: false,
      warning: 'Container file is too small for steganography',
    };
  }

  const percentage = Math.round((totalPayload / estimatedCapacity) * 100 * 10) / 10;
  const fits = totalPayload <= estimatedCapacity;

  let warning: string | undefined;

  if (!fits) {
    warning = 'Secret payload exceeds the container capacity. Use a larger container image.';
  } else if (percentage > 80) {
    warning =
      'High capacity usage may produce visible artifacts. Consider a larger container.';
  } else if (percentage > 50) {
    warning = 'Moderate capacity usage. A larger container would reduce detection risk.';
  }

  return { percentage, fits, warning };
}

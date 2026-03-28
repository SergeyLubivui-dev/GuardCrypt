/**
 * GuardCrypt Formatting Utilities
 *
 * Pure formatting functions for file sizes, durations, crack times,
 * filenames, and percentages. No Node.js APIs -- safe for renderer process.
 */

// ---------------------------------------------------------------------------
// File size formatting
// ---------------------------------------------------------------------------

/**
 * Formats a byte count into a human-readable file size string.
 *
 * @param bytes - File size in bytes
 * @returns Formatted string (e.g. "1.5 MB", "342 B")
 */
export function formatFileSize(bytes: number): string {
  if (bytes < 0) return '0 B';
  if (bytes === 0) return '0 B';

  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

// ---------------------------------------------------------------------------
// Duration formatting
// ---------------------------------------------------------------------------

/**
 * Formats a duration in milliseconds into a human-readable string.
 *
 * @param ms - Duration in milliseconds
 * @returns Formatted string (e.g. "2m 15s", "1h 30m")
 */
export function formatDuration(ms: number): string {
  if (ms < 0) return '0s';

  if (ms < 1000) {
    return `0.${Math.round(ms / 100)}s`;
  }

  const totalSeconds = Math.floor(ms / 1000);

  if (totalSeconds < 60) {
    return `${totalSeconds}s`;
  }

  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  if (minutes < 60) {
    return seconds > 0 ? `${minutes}m ${seconds}s` : `${minutes}m`;
  }

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  return remainingMinutes > 0
    ? `${hours}h ${remainingMinutes}m`
    : `${hours}h`;
}

// ---------------------------------------------------------------------------
// Crack time formatting
// ---------------------------------------------------------------------------

/**
 * Formats an estimated crack time (in seconds) into a human-readable string.
 *
 * @param seconds - Estimated crack time in seconds
 * @returns Formatted string (e.g. "15 years", "3 centuries")
 */
export function formatCrackTime(seconds: number): string {
  if (!isFinite(seconds) || seconds <= 0) return 'instant';
  if (seconds < 60) return `${Math.round(seconds)} seconds`;
  if (seconds < 3600) return `${Math.round(seconds / 60)} minutes`;
  if (seconds < 86400) return `${Math.round(seconds / 3600)} hours`;
  if (seconds < 2592000) return `${Math.round(seconds / 86400)} days`;
  if (seconds < 31536000) return `${Math.round(seconds / 2592000)} months`;
  if (seconds < 3153600000) return `${Math.round(seconds / 31536000)} years`;
  if (seconds < 315360000000) return `${Math.round(seconds / 3153600000)} centuries`;
  return 'longer than the universe';
}

// ---------------------------------------------------------------------------
// Filename truncation
// ---------------------------------------------------------------------------

/**
 * Truncates a long filename while preserving readability by keeping
 * the beginning and end of the name.
 *
 * @param name      - Original filename
 * @param maxLength - Maximum allowed length (default: 30)
 * @returns Truncated filename or the original if it fits
 */
export function truncateFilename(name: string, maxLength: number = 30): string {
  if (!name) return '';
  if (name.length <= maxLength) return name;
  if (maxLength < 7) return name.slice(0, maxLength);

  // Allocate characters: first portion + "..." + last portion
  // Target: ~60% at start, ~40% at end (adjusted for the 3-char ellipsis)
  const ellipsis = '...';
  const available = maxLength - ellipsis.length;
  const headLength = Math.ceil(available * 0.55);
  const tailLength = available - headLength;

  return name.slice(0, headLength) + ellipsis + name.slice(name.length - tailLength);
}

// ---------------------------------------------------------------------------
// Percentage formatting
// ---------------------------------------------------------------------------

/**
 * Formats a numeric value as a percentage string.
 *
 * @param value    - The numeric value (0-100 or 0-1 depending on context)
 * @param decimals - Number of decimal places (default: 1)
 * @returns Formatted percentage string (e.g. "73.5%")
 */
export function formatPercentage(value: number, decimals: number = 1): string {
  if (!isFinite(value)) return '0%';
  return `${value.toFixed(decimals)}%`;
}

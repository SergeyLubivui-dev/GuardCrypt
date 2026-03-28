/**
 * GuardCrypt Application Constants
 *
 * App-level constants for the renderer process. These define UI labels,
 * supported file types, protection level descriptions, and configuration
 * values used throughout the front-end.
 */

// ---------------------------------------------------------------------------
// Application metadata
// ---------------------------------------------------------------------------

export const APP_NAME = 'GuardCrypt';
export const APP_VERSION = '1.0.0';

// ---------------------------------------------------------------------------
// Behavior settings
// ---------------------------------------------------------------------------

/** Auto-clear clipboard after this many milliseconds. */
export const CLIPBOARD_AUTO_CLEAR_MS = 30_000;

/** Maximum text secret length in characters (approx 1 MB of text). */
export const MAX_TEXT_SECRET_LENGTH = 1_000_000;

// ---------------------------------------------------------------------------
// Supported container formats
// ---------------------------------------------------------------------------

export interface SupportedContainer {
  /** File extension without dot (e.g. "png"). */
  extension: string;
  /** MIME type. */
  mime: string;
  /** Category for icon/color grouping. */
  category: 'image' | 'audio' | 'video' | 'archive';
  /** Human-readable description. */
  description: string;
}

export const SUPPORTED_CONTAINERS: readonly SupportedContainer[] = [
  {
    extension: 'png',
    mime: 'image/png',
    category: 'image',
    description: 'PNG Image (best for steganography — lossless compression preserves hidden data)',
  },
  {
    extension: 'bmp',
    mime: 'image/bmp',
    category: 'image',
    description: 'BMP Image (uncompressed — maximum capacity, larger file size)',
  },
  {
    extension: 'jpg',
    mime: 'image/jpeg',
    category: 'image',
    description: 'JPEG Image (append mode — data appended after image end marker)',
  },
  {
    extension: 'jpeg',
    mime: 'image/jpeg',
    category: 'image',
    description: 'JPEG Image (append mode — data appended after image end marker)',
  },
  {
    extension: 'gif',
    mime: 'image/gif',
    category: 'image',
    description: 'GIF Image (append mode — limited capacity)',
  },
  {
    extension: 'tiff',
    mime: 'image/tiff',
    category: 'image',
    description: 'TIFF Image (append mode)',
  },
  {
    extension: 'wav',
    mime: 'audio/wav',
    category: 'audio',
    description: 'WAV Audio (LSB embedding in audio samples — good capacity)',
  },
  {
    extension: 'mp3',
    mime: 'audio/mpeg',
    category: 'audio',
    description: 'MP3 Audio (append mode — data appended after audio frames)',
  },
  {
    extension: 'mp4',
    mime: 'video/mp4',
    category: 'video',
    description: 'MP4 Video (append mode — large files provide good cover)',
  },
  {
    extension: 'avi',
    mime: 'video/x-msvideo',
    category: 'video',
    description: 'AVI Video (append mode)',
  },
  {
    extension: 'pdf',
    mime: 'application/pdf',
    category: 'archive',
    description: 'PDF Document (append mode — data hidden after PDF EOF marker)',
  },
  {
    extension: 'zip',
    mime: 'application/zip',
    category: 'archive',
    description: 'ZIP Archive (append mode — data appended to archive)',
  },
] as const;

// ---------------------------------------------------------------------------
// Protection levels (for UI display)
// ---------------------------------------------------------------------------

export interface ProtectionLevelInfo {
  /** Internal identifier. */
  id: 'standard' | 'hardened' | 'paranoid';
  /** Display name. */
  name: string;
  /** Short description shown in the UI. */
  description: string;
  /** Detailed explanation of what this level does. */
  details: string;
  /** Encryption algorithms used at this level. */
  algorithms: string[];
  /** Key derivation function used. */
  kdf: string;
  /** Whether noise padding is applied. */
  hasNoise: boolean;
  /** Approximate time to encrypt/decrypt (human-readable). */
  estimatedTime: string;
  /** Hex color for the level badge. */
  color: string;
  /** Icon name (Lucide). */
  icon: string;
}

export const PROTECTION_LEVELS: readonly ProtectionLevelInfo[] = [
  {
    id: 'standard',
    name: 'Standard',
    description: 'Fast encryption with strong security for everyday use.',
    details:
      'Uses AES-256-GCM with PBKDF2-SHA512 key derivation (600,000 iterations). ' +
      'Single encryption layer with authenticated encryption. Suitable for most use cases.',
    algorithms: ['AES-256-GCM'],
    kdf: 'PBKDF2-SHA512 (600k iterations)',
    hasNoise: false,
    estimatedTime: '< 1 second',
    color: '#00E676',
    icon: 'Shield',
  },
  {
    id: 'hardened',
    name: 'Hardened',
    description: 'Double-layer encryption with noise padding for high-value secrets.',
    details:
      'Applies AES-256-GCM followed by ChaCha20-Poly1305 with Argon2id key derivation ' +
      '(64 MB memory, 3 iterations). Random noise blocks (16-256 KB) are injected before ' +
      'and after the payload to resist statistical analysis.',
    algorithms: ['AES-256-GCM', 'ChaCha20-Poly1305'],
    kdf: 'Argon2id (64 MB, 3 iterations)',
    hasNoise: true,
    estimatedTime: '2-5 seconds',
    color: '#FFB300',
    icon: 'ShieldCheck',
  },
  {
    id: 'paranoid',
    name: 'Paranoid',
    description: 'Maximum security with triple encryption, massive noise, and extreme KDF.',
    details:
      'Triple-layer encryption: AES-256-GCM, then ChaCha20-Poly1305, then XSalsa20-Poly1305. ' +
      'Argon2id key derivation uses 256 MB memory with 6 iterations. Massive random noise ' +
      'blocks (256 KB - 2 MB each, 3-7 blocks) surround the payload. Designed for the most ' +
      'sensitive information where computational cost is not a concern.',
    algorithms: ['AES-256-GCM', 'ChaCha20-Poly1305', 'XSalsa20-Poly1305'],
    kdf: 'Argon2id (256 MB, 6 iterations)',
    hasNoise: true,
    estimatedTime: '10-30 seconds',
    color: '#FF3D3D',
    icon: 'ShieldAlert',
  },
] as const;

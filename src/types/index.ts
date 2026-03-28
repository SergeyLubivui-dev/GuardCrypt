// ============================================================================
// GuardCrypt — Shared Type Definitions
// ============================================================================

// Re-export the canonical ProtectionLevel from the crypto module's constants
// so that the rest of the app has a single source of truth.
// NOTE: The crypto module defines ProtectionLevel as 'standard'|'hardened'|'paranoid'.
// We re-export it here so renderer and main code can import from one place.
export type { ProtectionLevel } from '../crypto/constants';

// ---------------------------------------------------------------------------
// Content Type
// ---------------------------------------------------------------------------

/** Describes what kind of content was sealed inside a container. */
export enum ContentType {
  Text = 0x01,
  File = 0x02,
}

// ---------------------------------------------------------------------------
// Seal / Extract
// ---------------------------------------------------------------------------

export interface SealOptions {
  /** Path to the carrier file (PNG, JPEG, BMP, WAV, etc.). */
  containerPath: string;
  /** Secret payload — either inline text or a path to a file. */
  secret: {
    type: 'text' | 'file';
    data: string; // text content or file path
  };
  /** User-supplied passphrase. */
  password: string;
  /** Protection level. */
  level: 'standard' | 'hardened' | 'paranoid';
  /** Optional output path override. If omitted, defaults next to container. */
  outputPath?: string;
}

export interface SealResult {
  /** Absolute path to the produced output file. */
  outputPath: string;
  /** Size of the output file in bytes. */
  outputSize: number;
  /** Size of the embedded payload (encrypted envelope) in bytes. */
  payloadSize: number;
  /** Time taken in milliseconds. */
  elapsed: number;
}

export interface ExtractOptions {
  /** Path to the stego file. */
  filePath: string;
  /** Passphrase used during sealing. */
  password: string;
}

export interface ExtractResult {
  /** Whether the extracted content is text or a file. */
  type: 'text' | 'file';
  /** For text: the plaintext string.  For file: base64-encoded file bytes. */
  data: string;
  /** Original filename, present when type === 'file'. */
  filename?: string;
  /** Time taken in milliseconds. */
  elapsed: number;
}

// ---------------------------------------------------------------------------
// QR
// ---------------------------------------------------------------------------

export interface QRGenerateOptions {
  /** Plaintext to encrypt and encode into a QR code. */
  text: string;
  /** Passphrase for encryption. */
  password: string;
}

export interface QRScanOptions {
  /** Path to the QR code image on disk. */
  imagePath: string;
  /** Passphrase for decryption. */
  password: string;
}

// ---------------------------------------------------------------------------
// File Analysis
// ---------------------------------------------------------------------------

export interface FileAnalysis {
  name: string;
  /** Size in bytes. */
  size: number;
  /** Human-readable size string (e.g. "1.5 MB"). */
  sizeFormatted?: string;
  /** Detected file type label (e.g. "PNG Image"). */
  type: string;
  /** MIME type. */
  mime: string;
  /** Estimated steganographic capacity in bytes. */
  capacity: number;
  /** Image dimensions, if applicable. */
  dimensions?: { width: number; height: number };
}

// ---------------------------------------------------------------------------
// Integrity Check
// ---------------------------------------------------------------------------

export interface IntegrityResult {
  /** True when the embedded HMAC matches the data (no tampering). */
  valid: boolean;
  /** Human-readable status message. */
  message: string;
  /** Container file format detected. */
  format?: string;
}

// ---------------------------------------------------------------------------
// Password Strength
// ---------------------------------------------------------------------------

export interface PasswordStrength {
  /** 0-100 score. */
  score: number;
  /** Label for the score. */
  label: string;
  /** Entropy in bits. */
  entropy: number;
  /** Estimated crack time as a human-readable string. */
  crackTime: string;
  /** Suggestions for improving the password. */
  suggestions: string[];
}

// ---------------------------------------------------------------------------
// Encrypted Envelope (binary layout)
// ---------------------------------------------------------------------------

/**
 * Binary envelope layout embedded into the carrier:
 *
 * ┌──────────────────────────────────────────────────────────────────┐
 * │ MAGIC (4 bytes)      "VBCR"                                     │
 * │ VERSION (1 byte)                                                 │
 * │ LEVEL (1 byte)       0=standard, 1=hardened, 2=paranoid          │
 * │ CONTENT_TYPE (1 byte) 0x01=text, 0x02=file                      │
 * │ SALT_COUNT (1 byte)                                              │
 * │ SALTS (SALT_COUNT x 32 bytes)                                    │
 * │ LAYER_COUNT (1 byte)                                             │
 * │ For each layer:                                                  │
 * │   ALG_ID (1 byte)                                                │
 * │   IV_LEN (1 byte)                                                │
 * │   IV (IV_LEN bytes)                                              │
 * │   AUTH_TAG_LEN (1 byte)                                          │
 * │   AUTH_TAG (AUTH_TAG_LEN bytes)                                   │
 * │ NOISE_MAP_LEN (2 bytes BE)                                       │
 * │ NOISE_MAP (NOISE_MAP_LEN bytes, JSON)                            │
 * │ PAYLOAD_LEN (4 bytes BE)                                         │
 * │ PAYLOAD (PAYLOAD_LEN bytes) — assembled noise+ciphertext         │
 * │ HMAC (32 bytes)      HMAC-SHA256 over everything before          │
 * │ BLAKE2B (32 bytes)   Blake2b-256 over everything before HMAC     │
 * │                      (present for hardened/paranoid only)         │
 * └──────────────────────────────────────────────────────────────────┘
 */
export interface EncryptedEnvelope {
  magic: Buffer;
  version: number;
  level: 'standard' | 'hardened' | 'paranoid';
  contentType: ContentType;
  salts: Buffer[];
  layers: EnvelopeLayer[];
  noiseMap: NoiseMapEntry[];
  payload: Buffer;
  hmac: Buffer;
  blake2b?: Buffer;
}

export interface EnvelopeLayer {
  algorithmId: number;
  iv: Buffer;
  authTag: Buffer;
}

export interface NoiseMapEntry {
  offset: number;
  length: number;
  position: 'before' | 'after';
}

// ---------------------------------------------------------------------------
// Electron Dialog Options (subset used in preload)
// ---------------------------------------------------------------------------

export interface OpenDialogOptions {
  title?: string;
  filters?: Array<{ name: string; extensions: string[] }>;
  properties?: Array<
    'openFile' | 'openDirectory' | 'multiSelections' | 'showHiddenFiles'
  >;
}

export interface SaveDialogOptions {
  title?: string;
  defaultPath?: string;
  filters?: Array<{ name: string; extensions: string[] }>;
}

// ---------------------------------------------------------------------------
// Progress event sent from main → renderer
// ---------------------------------------------------------------------------

export interface ProgressEvent {
  /** 0–100 percentage. */
  percent: number;
  /** Short description of current step. */
  stage: string;
}

// ---------------------------------------------------------------------------
// Window augmentation for the renderer
// ---------------------------------------------------------------------------

export interface GuardCryptAPI {
  seal(options: SealOptions): Promise<SealResult>;
  extract(options: ExtractOptions): Promise<ExtractResult>;
  qrGenerate(options: QRGenerateOptions): Promise<string>;
  qrScan(options: QRScanOptions): Promise<string>;
  glyphEncode(options: {
    text: string;
    password: string;
    fingerprint: string;
    ecLevel?: string;
  }): Promise<{ png: string; svg: string; gridSize: { width: number; height: number } }>;
  glyphDecode(options: {
    imagePath: string;
    password: string;
    fingerprint: string;
  }): Promise<{ text: string; confidence: number }>;
  symbolEncode(options: {
    text: string;
    password: string;
    fingerprint: string;
    level?: 'standard' | 'hardened' | 'paranoid';
  }): Promise<{ symbolText: string }>;
  symbolDecode(options: {
    symbolText: string;
    password: string;
    fingerprint: string;
  }): Promise<{ text: string }>;
  symbolEncodeFile(options: {
    filePath: string;
    password: string;
    fingerprint: string;
    level?: string;
  }): Promise<{ symbolText: string; fileName: string; fileSize: number }>;
  symbolDecodeFile(options: {
    symbolText: string;
    password: string;
    fingerprint: string;
    outputPath?: string;
  }): Promise<{ fileName: string; fileSize: number; savedTo: string }>;
  symbolEncodeFolder(options: {
    folderPath: string;
    password: string;
    fingerprint: string;
    level?: string;
  }): Promise<{ symbolText: string; folderName: string; fileCount: number; totalSize: number }>;
  symbolDecodeFolder(options: {
    symbolText: string;
    password: string;
    fingerprint: string;
    outputDir: string;
  }): Promise<{ folderName: string; fileCount: number; outputPath: string }>;
  gcryptEncryptFile(options: {
    filePath: string;
    password: string;
    fingerprint: string;
    level?: string;
    outputPath: string;
  }): Promise<{ outputPath: string; size: number; originalSize: number }>;
  gcryptEncryptFolder(options: {
    folderPath: string;
    password: string;
    fingerprint: string;
    level?: string;
    outputPath: string;
  }): Promise<{ outputPath: string; size: number; originalSize: number; folderName: string; fileCount: number }>;
  gcryptDecrypt(options: {
    filePath: string;
    password: string;
    fingerprint: string;
    outputPath?: string;
    outputDir?: string;
  }): Promise<{ type: 'file' | 'folder'; name: string; outputPath: string; size?: number; fileCount?: number; level: string }>;
  openFolderDialog(): Promise<string | null>;
  selectOutputFolder(): Promise<string | null>;
  readTextFile(filePath: string): Promise<{ content: string }>;
  writeTextFile(options: { path: string; content: string }): Promise<{ success: boolean }>;
  analyzeFile(filePath: string): Promise<FileAnalysis>;
  openFileDialog(options?: OpenDialogOptions): Promise<string | null>;
  saveFileDialog(options?: SaveDialogOptions): Promise<string | null>;
  checkIntegrity(filePath: string): Promise<IntegrityResult>;
  clipboardWrite(text: string): Promise<void>;
  clipboardClear(): Promise<void>;
  windowMinimize(): void;
  windowMaximize(): void;
  windowClose(): void;
  onProgress(callback: (progress: ProgressEvent) => void): () => void;
}

declare global {
  interface Window {
    guardCrypt: GuardCryptAPI;
  }
}

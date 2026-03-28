/**
 * GuardCrypt Cryptographic Engine — Public API
 *
 * Re-exports all modules and exposes the top-level convenience functions
 * used by the rest of the application.
 */

// ---------------------------------------------------------------------------
// Re-exports from all sub-modules
// ---------------------------------------------------------------------------

export {
  // Types and constants
  type ProtectionLevel,
  FORMAT_VERSION,
  ALG_AES_256_GCM,
  ALG_CHACHA20_POLY1305,
  ALG_XSALSA20_POLY1305,
  ALG_PBKDF2_SHA512,
  ALG_ARGON2ID,
  ALG_HMAC_SHA256,
  ALG_BLAKE2B,
  ALG_SHA256,
  ALG_HKDF_SHA256,
  KEY_LENGTH,
  SALT_LENGTH,
  IV_LENGTH_AES_GCM,
  NONCE_LENGTH_CHACHA20,
  NONCE_LENGTH_XSALSA20,
  AUTH_TAG_LENGTH,
  HMAC_LENGTH,
  HASH_LENGTH,
  HKDF_INFO,
  KDF_PARAMS,
  NOISE_CONFIG,
  ENCRYPTION_LAYERS,
  SALT_COUNTS,
  HEADER_LENGTH_BYTES,
  METADATA_PAD_BLOCK,
  type KdfParams,
  type NoiseConfig,
} from './constants';

export {
  deriveKey,
  deriveKeyStandard,
  deriveKeyHardened,
  deriveKeyParanoid,
  deriveSubKeys,
  generateSalt,
  type SubKeys,
} from './kdf';

export {
  encryptAES256GCM,
  decryptAES256GCM,
  encryptChaCha20,
  decryptChaCha20,
  encryptXSalsa20,
  decryptXSalsa20,
  encryptMultiLayer,
  decryptMultiLayer,
  type LayerResult,
  type EncryptedData,
} from './encryption';

export {
  generateNoise,
  injectNoise,
  extractPayload,
  type NoiseMapEntry,
} from './noise';

export {
  computeHMAC,
  verifyHMAC,
  computeBlake2b,
  computeSHA256,
  verifyIntegrity,
} from './hmac';

export {
  buildEnvelope,
  extractEnvelope,
  type EnvelopeHeader,
  type BuildEnvelopeOptions,
  type ExtractedContent,
} from './envelope';

export {
  analyzePassword,
  type PasswordStrength,
  type StrengthLabel,
} from './password';

// ---------------------------------------------------------------------------
// Top-level convenience API
// ---------------------------------------------------------------------------

import { buildEnvelope, extractEnvelope, BuildEnvelopeOptions, ExtractedContent } from './envelope';
import { ProtectionLevel } from './constants';

/**
 * Encrypts and seals content into a GuardCrypt envelope.
 *
 * This is the primary entry point for encryption. It handles the full
 * pipeline: key derivation, multi-layer encryption, noise injection,
 * header encryption, and HMAC computation.
 *
 * @param content     The plaintext content to encrypt
 * @param password    The user's password
 * @param level       Protection level: 'standard', 'hardened', or 'paranoid'
 * @param options     Additional options (content type, filename, decoy)
 * @returns           The sealed envelope as a Buffer
 */
export async function seal(
  content: Buffer,
  password: string,
  level: ProtectionLevel,
  options?: {
    contentType?: 'text' | 'file';
    filename?: string;
    decoyContent?: Buffer;
    decoyPassword?: string;
  },
): Promise<Buffer> {
  const buildOptions: BuildEnvelopeOptions = {
    content,
    contentType: options?.contentType ?? 'text',
    filename: options?.filename,
    password,
    level,
    decoyContent: options?.decoyContent,
    decoyPassword: options?.decoyPassword,
  };

  return buildEnvelope(buildOptions);
}

/**
 * Extracts and decrypts content from a GuardCrypt envelope.
 *
 * This is the primary entry point for decryption. It verifies the HMAC
 * before attempting any decryption, then reverses the full pipeline.
 *
 * @param data        The sealed envelope buffer
 * @param password    The user's password (or decoy password if isDecoy=true)
 * @param isDecoy     If true, extract the decoy payload (Paranoid level only)
 * @returns           The extracted content and metadata
 */
export async function extract(
  data: Buffer,
  password: string,
  isDecoy: boolean = false,
): Promise<ExtractedContent> {
  return extractEnvelope(data, password, isDecoy);
}

/**
 * Generates a compact payload suitable for embedding in a QR code.
 *
 * For QR codes, we use the Standard protection level (to keep the payload
 * small) and encode the result as base64.
 *
 * @param text        The text message to encrypt
 * @param password    The user's password
 * @returns           Base64-encoded sealed envelope string
 */
export async function generateQRPayload(
  text: string,
  password: string,
): Promise<string> {
  const content = Buffer.from(text, 'utf8');

  // QR codes have limited capacity, so we use standard level
  const envelope = await seal(content, password, 'standard', {
    contentType: 'text',
  });

  return envelope.toString('base64');
}

/**
 * Decrypts a QR code payload produced by generateQRPayload.
 *
 * @param base64Payload  The base64-encoded sealed envelope from a QR code
 * @param password       The user's password
 * @returns              The decrypted text message
 */
export async function decryptQRPayload(
  base64Payload: string,
  password: string,
): Promise<string> {
  const envelopeData = Buffer.from(base64Payload, 'base64');
  const result = await extract(envelopeData, password);

  if (result.contentType !== 'text') {
    throw new Error('QR payload does not contain text content');
  }

  return result.content.toString('utf8');
}

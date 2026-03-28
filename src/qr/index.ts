/**
 * GuardCrypt QR Module
 *
 * Re-exports all QR code generation and scanning functionality,
 * including CryptoGlyph rendering and scanning.
 */

export { generateEncryptedQR, generateEncryptedQRSVG } from './generate';
export { scanAndDecryptQR, scanQRFromBuffer, decryptQRPayload } from './scan';
export { renderGlyphToPNG, renderGlyphToSVG } from './glyph-renderer';
export type { GlyphRenderOptions } from './glyph-renderer';
export { scanGlyphFromImage } from './glyph-scanner';
export type { GlyphScanResult } from './glyph-scanner';

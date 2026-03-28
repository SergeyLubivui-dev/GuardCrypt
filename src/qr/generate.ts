/**
 * GuardCrypt QR Code Generation
 *
 * Features:
 *   - AES-256-GCM encrypted payload
 *   - Styled QR: dots instead of squares, rounded finder patterns, circle logo
 *   - Optional TTL (time-to-live) embedded in payload
 */

import * as crypto from 'crypto';
import QRCode from 'qrcode';

const SALT_LENGTH = 32;
const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;
const KEY_LENGTH = 32;
const PBKDF2_ITERATIONS = 600_000;

// TTL magic prefix
const TTL_PREFIX = 'VCT1:'; // GuardCrypt TTL v1

function deriveKey(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise<Buffer>((resolve, reject) => {
    crypto.pbkdf2(password, salt, PBKDF2_ITERATIONS, KEY_LENGTH, 'sha512', (err, key) =>
      err ? reject(err) : resolve(key));
  });
}

async function encryptPayload(text: string, password: string, ttlSeconds?: number): Promise<Buffer> {
  // If TTL set, prepend expiration timestamp
  let plaintext: string;
  if (ttlSeconds && ttlSeconds > 0) {
    const expiresAt = Math.floor(Date.now() / 1000) + ttlSeconds;
    plaintext = `${TTL_PREFIX}${expiresAt}:${text}`;
  } else {
    plaintext = text;
  }

  const salt = crypto.randomBytes(SALT_LENGTH);
  const key = await deriveKey(password, salt);
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv, { authTagLength: AUTH_TAG_LENGTH });
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return Buffer.concat([salt, iv, authTag, encrypted]);
}

/**
 * Generate a styled SVG QR code with dots, rounded finders, and optional logo circle.
 */
function generateStyledSVG(
  modules: boolean[][],
  size: number,
  darkColor: string,
  lightColor: string,
): string {
  const count = modules.length;
  const cellSize = size / (count + 4); // margin of 2 cells each side
  const margin = cellSize * 2;

  const isFinderArea = (r: number, c: number): boolean => {
    // Top-left, top-right, bottom-left finder patterns (7x7)
    if (r < 7 && c < 7) return true;
    if (r < 7 && c >= count - 7) return true;
    if (r >= count - 7 && c < 7) return true;
    return false;
  };

  const parts: string[] = [];

  // Background
  parts.push(`<rect width="${size}" height="${size}" rx="16" fill="${lightColor}"/>`);

  // Draw data modules as circles (dots)
  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (!modules[r][c]) continue;
      if (isFinderArea(r, c)) continue; // draw finders separately

      const x = margin + c * cellSize + cellSize * 0.1;
      const y = margin + r * cellSize + cellSize * 0.1;
      const w = cellSize * 0.8;
      const rx = cellSize * 0.25;
      parts.push(`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${w.toFixed(1)}" rx="${rx.toFixed(1)}" fill="${darkColor}"/>`);
    }
  }

  // Draw finder patterns (rounded squares)
  const drawFinder = (startR: number, startC: number) => {
    const x = margin + startC * cellSize;
    const y = margin + startR * cellSize;
    const outerSize = cellSize * 7;
    const midSize = cellSize * 5;
    const innerSize = cellSize * 3;
    const midOffset = cellSize;
    const innerOffset = cellSize * 2;
    const r1 = cellSize * 1.2;
    const r2 = cellSize * 0.8;
    const r3 = cellSize * 0.6;

    // Outer ring
    parts.push(`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${outerSize.toFixed(1)}" height="${outerSize.toFixed(1)}" rx="${r1.toFixed(1)}" fill="${darkColor}"/>`);
    // Middle (background color = gap)
    parts.push(`<rect x="${(x + midOffset).toFixed(1)}" y="${(y + midOffset).toFixed(1)}" width="${midSize.toFixed(1)}" height="${midSize.toFixed(1)}" rx="${r2.toFixed(1)}" fill="${lightColor}"/>`);
    // Inner dot
    parts.push(`<rect x="${(x + innerOffset).toFixed(1)}" y="${(y + innerOffset).toFixed(1)}" width="${innerSize.toFixed(1)}" height="${innerSize.toFixed(1)}" rx="${r3.toFixed(1)}" fill="${darkColor}"/>`);
  };

  drawFinder(0, 0);                   // top-left
  drawFinder(0, count - 7);           // top-right
  drawFinder(count - 7, 0);           // bottom-left

  // Bottom-right subtle circle accent (small, doesn't overlap data)
  const logoCx = size - margin - cellSize * 1.5;
  const logoCy = size - margin - cellSize * 1.5;
  const logoR = cellSize * 1.2;
  parts.push(`<circle cx="${logoCx.toFixed(1)}" cy="${logoCy.toFixed(1)}" r="${logoR.toFixed(1)}" fill="none" stroke="${darkColor}" stroke-width="${(cellSize * 0.2).toFixed(1)}" opacity="0.1"/>`);
  parts.push(`<circle cx="${logoCx.toFixed(1)}" cy="${logoCy.toFixed(1)}" r="${(logoR * 0.5).toFixed(1)}" fill="${darkColor}" opacity="0.06"/>`);

  // GuardCrypt text
  const textY = size - margin * 0.3;
  parts.push(`<text x="${(size / 2).toFixed(1)}" y="${textY.toFixed(1)}" text-anchor="middle" font-family="Montserrat,system-ui,sans-serif" font-size="${(cellSize * 0.7).toFixed(1)}" fill="${darkColor}" opacity="0.15">GuardCrypt</text>`);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">\n${parts.join('\n')}\n</svg>`;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export async function generateEncryptedQR(
  text: string,
  password: string,
  ttlSeconds?: number,
): Promise<string> {
  if (!text) throw new Error('Text to encrypt cannot be empty');
  if (!password) throw new Error('Password cannot be empty');

  const packed = await encryptPayload(text, password, ttlSeconds);
  const base64Payload = packed.toString('base64');

  // Generate standard PNG QR at 2K resolution — scannable by jsQR from screenshots
  const dataUrl = await QRCode.toDataURL(base64Payload, {
    errorCorrectionLevel: 'M',
    color: { dark: '#1A1A2E', light: '#FFFFFF' },
    margin: 3,
    width: 2048,
    type: 'image/png',
  } as QRCode.QRCodeToDataURLOptions);

  return dataUrl;
}

export async function generateEncryptedQRSVG(
  text: string,
  password: string,
  ttlSeconds?: number,
): Promise<string> {
  if (!text) throw new Error('Text to encrypt cannot be empty');
  if (!password) throw new Error('Password cannot be empty');

  const packed = await encryptPayload(text, password, ttlSeconds);
  const base64Payload = packed.toString('base64');

  const qr = QRCode.create(base64Payload, { errorCorrectionLevel: 'M' });
  const modules: boolean[][] = [];
  const size = qr.modules.size;
  for (let r = 0; r < size; r++) {
    const row: boolean[] = [];
    for (let c = 0; c < size; c++) {
      row.push(qr.modules.get(r, c) === 1);
    }
    modules.push(row);
  }

  return generateStyledSVG(modules, 512, '#1A1A2E', '#FFFFFF');
}

/**
 * Parse TTL from decrypted text. Returns { text, expired, expiresAt }.
 */
export function parseTTL(decrypted: string): { text: string; expired: boolean; expiresAt: number | null } {
  if (decrypted.startsWith(TTL_PREFIX)) {
    const rest = decrypted.substring(TTL_PREFIX.length);
    const colonIdx = rest.indexOf(':');
    if (colonIdx > 0) {
      const expiresAt = parseInt(rest.substring(0, colonIdx), 10);
      const text = rest.substring(colonIdx + 1);
      const now = Math.floor(Date.now() / 1000);
      return { text, expired: now > expiresAt, expiresAt };
    }
  }
  return { text: decrypted, expired: false, expiresAt: null };
}

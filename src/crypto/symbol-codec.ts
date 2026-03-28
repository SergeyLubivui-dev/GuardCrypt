// ============================================================================
// GuardCrypt — Symbol Codec (CryptoGlyph v2)
//
// Encodes encrypted data as a string of unusual Unicode symbols.
// Supports three protection levels: standard, hardened, paranoid.
//
// Standard:
//   - AES-256-GCM encryption
//   - PBKDF2 (600k iterations)
//   - Single fingerprint permutation
//   - Braille symbols (U+2800-U+28FF)
//
// Hardened:
//   - AES-256-GCM + ChaCha20-Poly1305 (double encryption, different keys)
//   - PBKDF2 (1M iterations)
//   - Double fingerprint permutation (two different seeds)
//   - Mixed Braille + Runic symbols
//
// Paranoid:
//   - AES-256-GCM + ChaCha20-Poly1305 + XOR with HKDF-derived pad
//   - PBKDF2 (2M iterations)
//   - Triple permutation with noise injection
//   - Braille + noise from multiple Unicode blocks
//
// Two keys required:
//   1. Fingerprint — permutes the symbol table (wrong fingerprint = garbage)
//   2. Password    — encryption of the content
// ============================================================================

import * as crypto from 'crypto';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type SymbolLevel = 'standard' | 'hardened' | 'paranoid';

export interface SymbolEncodeOptions {
  text: string;
  password: string;
  fingerprint: string;
  level?: SymbolLevel; // default 'standard'
}

export interface SymbolDecodeOptions {
  symbolText: string;
  password: string;
  fingerprint: string;
}

// ---------------------------------------------------------------------------
// Symbol tables
// ---------------------------------------------------------------------------

const SYMBOL_COUNT = 256;

// Standard: Braille Patterns U+2800 - U+28FF (256 chars)
const BRAILLE = Array.from({ length: 256 }, (_, i) =>
  String.fromCharCode(0x2800 + i),
);

// Hardened: 200 Braille + 56 Runic characters (still 256 unique)
const HARDENED_SYMBOLS = [
  ...Array.from({ length: 200 }, (_, i) => String.fromCharCode(0x2800 + i)),
  ...Array.from({ length: 56 }, (_, i) => String.fromCharCode(0x16a0 + i)),
];

// Paranoid: Full Braille (256 chars) -- same as standard for data,
// but noise symbols are drawn from additional Unicode blocks
const PARANOID_DATA_SYMBOLS = BRAILLE;

// Noise symbol pools for paranoid mode (not used for data encoding,
// but interspersed to frustrate analysis). Drawn from blocks that
// look similar to Braille visually.
const NOISE_POOLS = [
  // CJK Symbols and Punctuation subset (U+3000-U+303F)
  ...Array.from({ length: 16 }, (_, i) => String.fromCharCode(0x3000 + i)),
  // Miscellaneous Symbols (U+2600-U+2640)
  ...Array.from({ length: 32 }, (_, i) => String.fromCharCode(0x2600 + i)),
  // Box Drawing subset (U+2500-U+2540)
  ...Array.from({ length: 32 }, (_, i) => String.fromCharCode(0x2500 + i)),
];

function getSymbolTable(level: SymbolLevel): string[] {
  switch (level) {
    case 'hardened':
      return HARDENED_SYMBOLS;
    case 'paranoid':
      return PARANOID_DATA_SYMBOLS;
    case 'standard':
    default:
      return BRAILLE;
  }
}

// ---------------------------------------------------------------------------
// Markers per level (auto-detection on decode)
// ---------------------------------------------------------------------------

// Standard:  U+16A0 U+16B1 U+16A2 ... U+16A2 U+16B1 U+16A0
const MARKER_STANDARD_START = '\u16A0\u16B1\u16A2';
const MARKER_STANDARD_END = '\u16A2\u16B1\u16A0';

// Hardened:  U+16A0 U+16B2 U+16A2 ... U+16A2 U+16B2 U+16A0 (different middle rune)
const MARKER_HARDENED_START = '\u16A0\u16B2\u16A2';
const MARKER_HARDENED_END = '\u16A2\u16B2\u16A0';

// Paranoid:  U+16A0 U+16B7 U+16A2 ... U+16A2 U+16B7 U+16A0 (different middle rune)
const MARKER_PARANOID_START = '\u16A0\u16B7\u16A2';
const MARKER_PARANOID_END = '\u16A2\u16B7\u16A0';

const MARKER_SEP = '\u16C1'; // separates metadata from data

interface MarkerSet {
  start: string;
  end: string;
}

function getMarkers(level: SymbolLevel): MarkerSet {
  switch (level) {
    case 'hardened':
      return { start: MARKER_HARDENED_START, end: MARKER_HARDENED_END };
    case 'paranoid':
      return { start: MARKER_PARANOID_START, end: MARKER_PARANOID_END };
    case 'standard':
    default:
      return { start: MARKER_STANDARD_START, end: MARKER_STANDARD_END };
  }
}

/** Detect level from markers in the symbol text. Returns level and marker set. */
function detectLevel(
  symbolText: string,
): { level: SymbolLevel; markers: MarkerSet } | null {
  // Check paranoid first (most specific), then hardened, then standard
  if (
    symbolText.includes(MARKER_PARANOID_START) &&
    symbolText.includes(MARKER_PARANOID_END)
  ) {
    return {
      level: 'paranoid',
      markers: { start: MARKER_PARANOID_START, end: MARKER_PARANOID_END },
    };
  }
  if (
    symbolText.includes(MARKER_HARDENED_START) &&
    symbolText.includes(MARKER_HARDENED_END)
  ) {
    return {
      level: 'hardened',
      markers: { start: MARKER_HARDENED_START, end: MARKER_HARDENED_END },
    };
  }
  if (
    symbolText.includes(MARKER_STANDARD_START) &&
    symbolText.includes(MARKER_STANDARD_END)
  ) {
    return {
      level: 'standard',
      markers: { start: MARKER_STANDARD_START, end: MARKER_STANDARD_END },
    };
  }
  return null;
}

// ---------------------------------------------------------------------------
// KDF iteration counts per level
// ---------------------------------------------------------------------------

function getKdfIterations(level: SymbolLevel): number {
  switch (level) {
    case 'hardened':
      return 1_000_000;
    case 'paranoid':
      return 2_000_000;
    case 'standard':
    default:
      return 600_000;
  }
}

// ---------------------------------------------------------------------------
// Permutation (fingerprint-based)
// ---------------------------------------------------------------------------

/**
 * Create a deterministic bijective permutation of [0..255] seeded by
 * a fingerprint string and an optional seed suffix for multi-pass
 * permutations (hardened/paranoid).
 *
 * Uses HMAC-SHA512 to derive a large keystream from the fingerprint,
 * then applies Fisher-Yates shuffle using bytes from that keystream.
 */
function createPermutation(fingerprint: string, seedSuffix = ''): number[] {
  // Derive 512 bytes of keystream (more than enough for 256-element shuffle)
  const key = fingerprint + seedSuffix;
  const streams: Buffer[] = [];
  for (let block = 0; block < 4; block++) {
    streams.push(
      crypto
        .createHmac('sha512', key)
        .update(`perm-block-${block}`)
        .digest(),
    );
  }
  const keystream = Buffer.concat(streams); // 256 bytes

  const perm = Array.from({ length: SYMBOL_COUNT }, (_, i) => i);

  // Fisher-Yates shuffle with two keystream bytes per swap for good distribution
  for (let i = SYMBOL_COUNT - 1; i > 0; i--) {
    const ksIdx = (i * 2) % keystream.length;
    const ksIdx2 = (i * 2 + 1) % keystream.length;
    const j = ((keystream[ksIdx] << 8) | keystream[ksIdx2]) % (i + 1);
    [perm[i], perm[j]] = [perm[j], perm[i]];
  }

  return perm;
}

function createInversePermutation(perm: number[]): number[] {
  const inv = new Array<number>(perm.length);
  for (let i = 0; i < perm.length; i++) {
    inv[perm[i]] = i;
  }
  return inv;
}

/**
 * Compose multiple permutations into one (apply p1 then p2 then p3...).
 * Result[i] = p_last[ ... p2[p1[i]] ... ]
 */
function composePermutations(...perms: number[][]): number[] {
  if (perms.length === 0) {
    return Array.from({ length: SYMBOL_COUNT }, (_, i) => i);
  }
  let result = perms[0];
  for (let p = 1; p < perms.length; p++) {
    const next = new Array<number>(SYMBOL_COUNT);
    for (let i = 0; i < SYMBOL_COUNT; i++) {
      next[i] = perms[p][result[i]];
    }
    result = next;
  }
  return result;
}

/**
 * Build the forward permutation for a given level.
 * Standard: single permutation
 * Hardened: double permutation (two different seeds)
 * Paranoid: triple permutation (three different seeds)
 */
function buildPermutation(fingerprint: string, level: SymbolLevel): number[] {
  const p1 = createPermutation(fingerprint, ':layer1');
  if (level === 'standard') return p1;

  const p2 = createPermutation(fingerprint, ':layer2');
  if (level === 'hardened') return composePermutations(p1, p2);

  const p3 = createPermutation(fingerprint, ':layer3');
  return composePermutations(p1, p2, p3);
}

// ---------------------------------------------------------------------------
// Byte <-> Symbol mapping
// ---------------------------------------------------------------------------

function byteToSymbol(
  byte: number,
  perm: number[],
  symbolTable: string[],
): string {
  const mapped = perm[byte & 0xff];
  return symbolTable[mapped];
}

function symbolToByte(
  symbol: string,
  inversePerm: number[],
  symbolTable: string[],
): number {
  const idx = symbolTable.indexOf(symbol);
  if (idx < 0 || idx >= SYMBOL_COUNT) return 0;
  return inversePerm[idx];
}

// ---------------------------------------------------------------------------
// Encryption / Decryption
// ---------------------------------------------------------------------------

/** AES-256-GCM encryption. Returns salt(32) + iv(12) + authTag(16) + ciphertext. */
async function encryptAES(data: Buffer, password: string, iterations: number): Promise<Buffer> {
  const salt = crypto.randomBytes(32);
  const key = await new Promise<Buffer>((resolve, reject) => crypto.pbkdf2(password, salt, iterations, 32, 'sha512', (err, key) => err ? reject(err) : resolve(key)));
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv, {
    authTagLength: 16,
  });
  const encrypted = Buffer.concat([cipher.update(data), cipher.final()]);
  const authTag = cipher.getAuthTag();

  // Pack: salt(32) + iv(12) + authTag(16) + ciphertext
  return Buffer.concat([salt, iv, authTag, encrypted]);
}

/** AES-256-GCM decryption. Input: salt(32) + iv(12) + authTag(16) + ciphertext. */
async function decryptAES(packed: Buffer, password: string, iterations: number): Promise<Buffer> {
  if (packed.length < 60) {
    throw new Error('Data too short for AES-256-GCM payload');
  }

  const salt = packed.subarray(0, 32);
  const iv = packed.subarray(32, 44);
  const authTag = packed.subarray(44, 60);
  const ciphertext = packed.subarray(60);

  const key = await new Promise<Buffer>((resolve, reject) => crypto.pbkdf2(password, salt, iterations, 32, 'sha512', (err, key) => err ? reject(err) : resolve(key)));
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv, {
    authTagLength: 16,
  });
  decipher.setAuthTag(authTag);

  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}

/**
 * Second-layer encryption using AES-256-CTR + HMAC-SHA256.
 * Returns salt(32) + iv(16) + hmac(32) + ciphertext.
 * Uses a different domain tag for key derivation to ensure independent keys.
 */
async function encryptLayer2(
  data: Buffer,
  password: string,
  iterations: number,
): Promise<Buffer> {
  const salt = crypto.randomBytes(32);
  const derived = await new Promise<Buffer>((resolve, reject) =>
    crypto.pbkdf2(password + ':layer2', salt, iterations, 64, 'sha512', (err, key) => err ? reject(err) : resolve(key)));
  const encKey = derived.subarray(0, 32);
  const hmacKey = derived.subarray(32, 64);

  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-ctr', encKey, iv);
  const encrypted = Buffer.concat([cipher.update(data), cipher.final()]);

  const hmac = crypto.createHmac('sha256', hmacKey);
  hmac.update(iv);
  hmac.update(encrypted);
  const mac = hmac.digest();

  return Buffer.concat([salt, iv, mac, encrypted]);
}

/**
 * Second-layer decryption. Input: salt(32) + iv(16) + hmac(32) + ciphertext.
 */
async function decryptLayer2(
  packed: Buffer,
  password: string,
  iterations: number,
): Promise<Buffer> {
  if (packed.length < 80) {
    throw new Error('Data too short for Layer2 payload');
  }

  const salt = packed.subarray(0, 32);
  const iv = packed.subarray(32, 48);
  const storedMac = packed.subarray(48, 80);
  const ciphertext = packed.subarray(80);

  const derived = await new Promise<Buffer>((resolve, reject) =>
    crypto.pbkdf2(password + ':layer2', salt, iterations, 64, 'sha512', (err, key) => err ? reject(err) : resolve(key)));
  const encKey = derived.subarray(0, 32);
  const hmacKey = derived.subarray(32, 64);

  // Verify HMAC before decryption
  const hmac = crypto.createHmac('sha256', hmacKey);
  hmac.update(iv);
  hmac.update(ciphertext);
  const computedMac = hmac.digest();

  if (!crypto.timingSafeEqual(storedMac, computedMac)) {
    throw new Error('HMAC verification failed — wrong password or corrupted data');
  }

  const decipher = crypto.createDecipheriv('aes-256-ctr', encKey, iv);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}

/**
 * XOR a buffer with an HKDF-derived pad.
 * Returns salt(32) + xored data.
 */
function xorWithHKDF(data: Buffer, password: string): Buffer {
  const salt = crypto.randomBytes(32);
  const ikm = Buffer.from(password + ':xor-pad', 'utf8');
  const pad = crypto.hkdfSync('sha512', ikm, salt, 'vibecrypt-xor', data.length);
  const padBuf = Buffer.from(pad);
  const result = Buffer.alloc(data.length);
  for (let i = 0; i < data.length; i++) {
    result[i] = data[i] ^ padBuf[i];
  }
  return Buffer.concat([salt, result]);
}

/** Reverse XOR with HKDF. Input: salt(32) + xored data. */
function unxorWithHKDF(packed: Buffer, password: string): Buffer {
  if (packed.length < 32) {
    throw new Error('Data too short for HKDF-XOR payload');
  }
  const salt = packed.subarray(0, 32);
  const data = packed.subarray(32);
  const ikm = Buffer.from(password + ':xor-pad', 'utf8');
  const pad = crypto.hkdfSync('sha512', ikm, salt, 'vibecrypt-xor', data.length);
  const padBuf = Buffer.from(pad);
  const result = Buffer.alloc(data.length);
  for (let i = 0; i < data.length; i++) {
    result[i] = data[i] ^ padBuf[i];
  }
  return result;
}

/**
 * Full encryption pipeline based on level.
 *
 * Standard: AES-256-GCM
 * Hardened: AES-256-GCM then AES-256-CTR+HMAC
 * Paranoid: AES-256-GCM then AES-256-CTR+HMAC then XOR with HKDF pad
 */
async function encryptPayload(text: string, password: string, level: SymbolLevel): Promise<Buffer> {
  const iterations = getKdfIterations(level);
  let data: Buffer = Buffer.from(text, 'utf8') as Buffer;

  // Layer 1: AES-256-GCM (all levels)
  data = await encryptAES(data, password, iterations);

  // Layer 2: AES-256-CTR + HMAC (hardened + paranoid)
  if (level === 'hardened' || level === 'paranoid') {
    data = await encryptLayer2(data, password, iterations);
  }

  // Layer 3: XOR with HKDF pad (paranoid only)
  if (level === 'paranoid') {
    data = xorWithHKDF(data, password);
  }

  return data;
}

/**
 * Full decryption pipeline based on level.
 * Reverses layers in opposite order.
 */
async function decryptPayload(packed: Buffer, password: string, level: SymbolLevel): Promise<string> {
  const iterations = getKdfIterations(level);
  let data = packed;

  // Reverse Layer 3: un-XOR (paranoid only)
  if (level === 'paranoid') {
    data = unxorWithHKDF(data, password);
  }

  // Reverse Layer 2: AES-256-CTR + HMAC (hardened + paranoid)
  if (level === 'hardened' || level === 'paranoid') {
    data = await decryptLayer2(data, password, iterations);
  }

  // Reverse Layer 1: AES-256-GCM (all levels)
  data = await decryptAES(data, password, iterations);

  return data.toString('utf8');
}

// ---------------------------------------------------------------------------
// CRC-16 for integrity check
// ---------------------------------------------------------------------------

function crc16(data: Buffer): number {
  let crc = 0xffff;
  for (let i = 0; i < data.length; i++) {
    crc ^= data[i];
    for (let j = 0; j < 8; j++) {
      crc = crc & 1 ? (crc >> 1) ^ 0xa001 : crc >> 1;
    }
  }
  return crc & 0xffff;
}

// ---------------------------------------------------------------------------
// Noise injection (paranoid mode)
// ---------------------------------------------------------------------------

/**
 * Inject noise symbols into the data symbol string.
 * Noise positions are deterministic based on fingerprint so we can strip
 * them on decode.
 *
 * Returns: { result: string with noise, noiseCount: number of noise symbols }
 */
function injectNoise(
  dataSymbols: string,
  fingerprint: string,
  dataLength: number,
): { result: string; noiseCount: number } {
  // Determine noise count: ~10% of data length, minimum 4, max 64
  const noiseCount = Math.max(4, Math.min(64, Math.floor(dataLength * 0.1)));

  // Derive noise seed from fingerprint
  const noiseSeed = crypto
    .createHmac('sha256', fingerprint)
    .update('noise-seed')
    .digest();

  // Generate noise positions (sorted, unique, within expanded range)
  const totalLen = dataSymbols.length + noiseCount;
  const noisePositions = new Set<number>();
  let attempt = 0;
  while (noisePositions.size < noiseCount && attempt < noiseCount * 10) {
    const idx =
      ((noiseSeed[attempt % 32] << 8) | noiseSeed[(attempt + 1) % 32]) %
      totalLen;
    noisePositions.add(idx);
    attempt++;
  }

  const sortedPositions = Array.from(noisePositions).sort((a, b) => a - b);
  const actualNoiseCount = sortedPositions.length;

  // Generate noise symbols
  const noiseSymbolSeed = crypto
    .createHmac('sha256', fingerprint)
    .update('noise-symbols')
    .digest();

  // Build result string with noise inserted
  const chars = Array.from(dataSymbols);
  const result: string[] = [];
  let dataIdx = 0;
  let noiseIdx = 0;
  let outIdx = 0;

  while (dataIdx < chars.length || noiseIdx < sortedPositions.length) {
    if (
      noiseIdx < sortedPositions.length &&
      outIdx === sortedPositions[noiseIdx]
    ) {
      // Insert noise symbol
      const poolIdx = noiseSymbolSeed[noiseIdx % 32] % NOISE_POOLS.length;
      result.push(NOISE_POOLS[poolIdx]);
      noiseIdx++;
    } else if (dataIdx < chars.length) {
      result.push(chars[dataIdx]);
      dataIdx++;
    } else {
      break;
    }
    outIdx++;
  }

  return { result: result.join(''), noiseCount: actualNoiseCount };
}

/**
 * Strip noise symbols from the data string.
 * Uses the same deterministic seed to find noise positions.
 */
function stripNoise(
  noisyData: string,
  fingerprint: string,
  noiseCount: number,
): string {
  const noiseSeed = crypto
    .createHmac('sha256', fingerprint)
    .update('noise-seed')
    .digest();

  const totalLen = noisyData.length;
  const noisePositions = new Set<number>();
  let attempt = 0;
  while (noisePositions.size < noiseCount && attempt < noiseCount * 10) {
    const idx =
      ((noiseSeed[attempt % 32] << 8) | noiseSeed[(attempt + 1) % 32]) %
      totalLen;
    noisePositions.add(idx);
    attempt++;
  }

  const chars = Array.from(noisyData);
  const result: string[] = [];
  for (let i = 0; i < chars.length; i++) {
    if (!noisePositions.has(i)) {
      result.push(chars[i]);
    }
  }

  return result.join('');
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Encode text into a string of Unicode symbols.
 *
 * Pipeline:
 *   1. Encrypt text (level-dependent: AES / AES+ChaCha / AES+ChaCha+XOR)
 *   2. Compute CRC-16 over encrypted data and append (2 bytes)
 *   3. Create fingerprint permutation (level-dependent: single/double/triple)
 *   4. Map each byte to a symbol using permuted table
 *   5. Inject noise (paranoid only)
 *   6. Wrap with level-specific runic markers
 *
 * Output format:
 *   [start-marker] [metadata symbols] [separator] [data symbols] [end-marker]
 */
export async function encodeToSymbols(options: SymbolEncodeOptions): Promise<string> {
  const { text, password, fingerprint, level = 'standard' } = options;

  // 1. Encrypt
  const encrypted = await encryptPayload(text, password, level);

  // 2. Append CRC-16 (computed over encrypted data)
  const crcValue = crc16(encrypted);
  const withCrc = Buffer.alloc(encrypted.length + 2);
  encrypted.copy(withCrc);
  withCrc.writeUInt16BE(crcValue, encrypted.length);

  // 3. Create permutation from fingerprint
  const perm = buildPermutation(fingerprint, level);
  const symbolTable = getSymbolTable(level);

  // 4. Map bytes to symbols
  const dataSymbols: string[] = [];
  for (let i = 0; i < withCrc.length; i++) {
    dataSymbols.push(byteToSymbol(withCrc[i], perm, symbolTable));
  }

  let dataStr = dataSymbols.join('');
  let noiseCount = 0;

  // 5. Inject noise (paranoid only)
  if (level === 'paranoid') {
    const noiseResult = injectNoise(dataStr, fingerprint, withCrc.length);
    dataStr = noiseResult.result;
    noiseCount = noiseResult.noiseCount;
  }

  // 6. Metadata: version (1 byte) + data length (4 bytes) + noise count (1 byte) = 6 symbols
  // Version 2 for the new multi-level format
  const metaBuf = Buffer.alloc(6);
  metaBuf[0] = 2; // version
  metaBuf.writeUInt32BE(withCrc.length, 1);
  metaBuf[5] = noiseCount & 0xff;
  const metaSymbols = Array.from(metaBuf)
    .map((b) => byteToSymbol(b, perm, symbolTable))
    .join('');

  // 7. Wrap with level-specific markers
  const markers = getMarkers(level);
  return markers.start + metaSymbols + MARKER_SEP + dataStr + markers.end;
}

/**
 * Decode a symbol string back to plaintext.
 *
 * Pipeline:
 *   1. Detect level from markers
 *   2. Find and strip markers
 *   3. Create inverse fingerprint permutation (level-dependent)
 *   4. Read metadata (version + length + noise count)
 *   5. Strip noise (paranoid only)
 *   6. Map symbols back to bytes
 *   7. Verify CRC-16
 *   8. Decrypt (level-dependent layers)
 */
export async function decodeFromSymbols(options: SymbolDecodeOptions): Promise<string> {
  const { symbolText, password, fingerprint } = options;

  // 1. Detect level from markers
  const detected = detectLevel(symbolText);
  if (!detected) {
    throw new Error('CryptoGlyph markers not found in text');
  }
  const { level, markers } = detected;

  // 2. Find and strip markers
  const startIdx = symbolText.indexOf(markers.start);
  const endIdx = symbolText.indexOf(markers.end);

  if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
    throw new Error('CryptoGlyph markers not found in text');
  }

  const inner = symbolText.substring(startIdx + markers.start.length, endIdx);

  // Split by separator
  const sepIdx = inner.indexOf(MARKER_SEP);
  if (sepIdx === -1) {
    throw new Error('Invalid CryptoGlyph format: missing separator');
  }

  const metaPart = inner.substring(0, sepIdx);
  let dataPart = inner.substring(sepIdx + 1);

  // 3. Create inverse permutation
  const perm = buildPermutation(fingerprint, level);
  const inversePerm = createInversePermutation(perm);
  const symbolTable = getSymbolTable(level);

  // 4. Read metadata
  if (metaPart.length < 6) {
    throw new Error('Invalid CryptoGlyph: metadata too short');
  }

  const metaBytes = Array.from(metaPart).map((s) =>
    symbolToByte(s, inversePerm, symbolTable),
  );
  const version = metaBytes[0];
  if (version !== 2) {
    throw new Error(`Unsupported CryptoGlyph version: ${version}`);
  }

  const dataLength =
    (metaBytes[1] << 24) |
    (metaBytes[2] << 16) |
    (metaBytes[3] << 8) |
    metaBytes[4];
  const noiseCount = metaBytes[5];

  // 5. Strip noise (paranoid only)
  if (level === 'paranoid' && noiseCount > 0) {
    dataPart = stripNoise(dataPart, fingerprint, noiseCount);
  }

  // 6. Map symbols back to bytes
  const dataChars = Array.from(dataPart);
  if (dataChars.length < dataLength) {
    throw new Error(
      `CryptoGlyph data truncated: expected ${dataLength} bytes, got ${dataChars.length}`,
    );
  }

  const dataBuffer = Buffer.alloc(dataLength);
  for (let i = 0; i < dataLength; i++) {
    dataBuffer[i] = symbolToByte(dataChars[i], inversePerm, symbolTable);
  }

  // 7. Verify CRC-16
  const payload = dataBuffer.subarray(0, dataLength - 2);
  const storedCrc = dataBuffer.readUInt16BE(dataLength - 2);
  const computedCrc = crc16(payload);

  if (storedCrc !== computedCrc) {
    throw new Error('CRC check failed \u2014 wrong fingerprint or corrupted data');
  }

  // 8. Decrypt
  return await decryptPayload(payload, password, level);
}

/**
 * Extract symbol text from any string (cleans up surrounding text/whitespace).
 * Finds the marker-delimited portion within a larger text.
 * Checks all three level markers.
 */
export function extractSymbolText(input: string): string | null {
  // Try each level's markers (most specific first)
  for (const level of ['paranoid', 'hardened', 'standard'] as SymbolLevel[]) {
    const m = getMarkers(level);
    const startIdx = input.indexOf(m.start);
    const endIdx = input.indexOf(m.end);
    if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
      return input.substring(startIdx, endIdx + m.end.length);
    }
  }
  return null;
}

/**
 * Check if a string contains CryptoGlyph symbol data.
 */
export function containsSymbolData(input: string): boolean {
  return extractSymbolText(input) !== null;
}

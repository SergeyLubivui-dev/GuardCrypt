/**
 * GuardCrypt CryptoGlyph Codec
 *
 * A custom multi-layer visual encoding system that uses geometric shapes
 * (triangles, rectangles, strokes) in a grid to encode encrypted data.
 *
 * Two-key security model:
 *   1. Fingerprint — shuffles the shape-to-bits mapping via a deterministic
 *      permutation derived from SHA-256. Without it, decoded shapes yield
 *      garbage bits.
 *   2. Password — AES-256-GCM encrypts the actual content (PBKDF2 key
 *      derivation, 600 000 iterations, SHA-512).
 *
 * Even a screenshot of the rendered glyph is useless without both keys.
 */

import * as crypto from 'crypto';

// ---------------------------------------------------------------------------
// Shape enum
// ---------------------------------------------------------------------------

/** Each shape encodes 3 bits (one octal digit). */
export enum GlyphShape {
  Empty = 0,            // 000 — blank cell
  FilledSquare = 1,     // 001 — filled rectangle
  TriangleUp = 2,       // 010 — triangle pointing up
  TriangleDown = 3,     // 011 — triangle pointing down
  TriangleLeft = 4,     // 100 — triangle pointing left
  TriangleRight = 5,    // 101 — triangle pointing right
  StrokeHorizontal = 6, // 110 — horizontal line / stroke
  StrokeVertical = 7,   // 111 — vertical line / stroke
}

// ---------------------------------------------------------------------------
// Grid interface
// ---------------------------------------------------------------------------

export interface GlyphGrid {
  /** Number of columns. */
  width: number;
  /** Number of rows. */
  height: number;
  /** Shape data — cells[row][col]. */
  cells: GlyphShape[][];
  /** Whether alignment corner markers are present. */
  cornerMarkers: boolean;
  /** Codec version (currently 1). */
  version: number;
}

// ---------------------------------------------------------------------------
// Encode / decode option interfaces
// ---------------------------------------------------------------------------

export interface GlyphEncodeOptions {
  /** Plaintext to encode. */
  text: string;
  /** Password for AES-256-GCM encryption. */
  password: string;
  /** Fingerprint string — seeds the shape permutation. */
  fingerprint: string;
  /** Error correction level (default: 'low'). */
  errorCorrection?: 'low' | 'medium' | 'high';
}

export interface GlyphDecodeOptions {
  /** The glyph grid to decode. */
  grid: GlyphGrid;
  /** Password for AES-256-GCM decryption. */
  password: string;
  /** Fingerprint string — must match the one used during encoding. */
  fingerprint: string;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const GLYPH_VERSION = 1;
const BITS_PER_CELL = 3;

/** Fixed positions of the four corner-marker cells. */
const cornerPositions = (w: number, h: number): [number, number][] => [
  [0, 0],
  [0, w - 1],
  [h - 1, 0],
  [h - 1, w - 1],
];

/** Corner marker shapes (visually distinctive large triangles). */
const CORNER_SHAPES: GlyphShape[] = [
  GlyphShape.TriangleDown,  // top-left  ◤  (approximated)
  GlyphShape.TriangleLeft,  // top-right ◥
  GlyphShape.TriangleRight, // bot-left  ◣
  GlyphShape.TriangleUp,    // bot-right ◢
];

/** Number of metadata cells (row 0, cols 1..10). */
const METADATA_CELLS = 10;

const EC_LEVEL_MAP: Record<string, number> = { low: 0, medium: 1, high: 2 };
const EC_LEVEL_REVERSE: Record<number, 'low' | 'medium' | 'high'> = {
  0: 'low',
  1: 'medium',
  2: 'high',
};

// Encryption constants (self-contained, mirrors the project's standard params)
const PBKDF2_ITERATIONS = 600_000;
const KEY_BYTES = 32;
const SALT_BYTES = 32;
const IV_BYTES = 12;
const AUTH_TAG_BYTES = 16;

// ---------------------------------------------------------------------------
// Fingerprint permutation
// ---------------------------------------------------------------------------

/**
 * Derive a deterministic permutation of [0..7] from a fingerprint string.
 *
 * Uses SHA-256 of the fingerprint as a seed for a Fisher-Yates shuffle.
 * This permutation maps shape indices to bit values — without the correct
 * fingerprint the mapping is wrong and decoded data is garbage.
 */
export function createShapePermutation(fingerprint: string): number[] {
  const hash = crypto.createHash('sha256').update(fingerprint).digest();

  const perm = [0, 1, 2, 3, 4, 5, 6, 7];
  for (let i = 7; i > 0; i--) {
    const j = hash[i % 32] % (i + 1);
    [perm[i], perm[j]] = [perm[j], perm[i]];
  }
  return perm;
}

/**
 * Compute the inverse of a permutation array.
 *
 * If `perm` maps original index `i` to shuffled value `perm[i]`, then the
 * inverse maps shuffled value back to original index.
 */
export function createInversePermutation(perm: number[]): number[] {
  const inv = new Array<number>(perm.length);
  for (let i = 0; i < perm.length; i++) {
    inv[perm[i]] = i;
  }
  return inv;
}

// ---------------------------------------------------------------------------
// CRC-16 (CCITT / Modbus variant, polynomial 0xA001)
// ---------------------------------------------------------------------------

function crc16(data: Buffer): number {
  let crc = 0xFFFF;
  for (let i = 0; i < data.length; i++) {
    crc ^= data[i];
    for (let j = 0; j < 8; j++) {
      crc = crc & 1 ? (crc >> 1) ^ 0xA001 : crc >> 1;
    }
  }
  return crc & 0xFFFF;
}

// ---------------------------------------------------------------------------
// Error correction helpers
// ---------------------------------------------------------------------------

function ecRepetitions(level: 'low' | 'medium' | 'high'): number {
  return level === 'high' ? 3 : level === 'medium' ? 2 : 1;
}

function applyErrorCorrection(data: Buffer, level: 'low' | 'medium' | 'high'): Buffer {
  const reps = ecRepetitions(level);
  if (reps === 1) return data;

  const result = Buffer.alloc(data.length * reps);
  for (let i = 0; i < data.length; i++) {
    for (let r = 0; r < reps; r++) {
      result[i * reps + r] = data[i];
    }
  }
  return result;
}

function majorityVote(votes: number[]): number {
  const counts = new Map<number, number>();
  for (const v of votes) {
    counts.set(v, (counts.get(v) ?? 0) + 1);
  }
  let best = votes[0];
  let bestCount = 0;
  for (const [val, cnt] of counts) {
    if (cnt > bestCount) {
      bestCount = cnt;
      best = val;
    }
  }
  return best;
}

function removeErrorCorrection(data: Buffer, level: 'low' | 'medium' | 'high'): Buffer {
  const reps = ecRepetitions(level);
  if (reps === 1) return data;

  const resultLen = Math.floor(data.length / reps);
  const result = Buffer.alloc(resultLen);
  for (let i = 0; i < resultLen; i++) {
    const votes: number[] = [];
    for (let r = 0; r < reps; r++) {
      votes.push(data[i * reps + r]);
    }
    result[i] = majorityVote(votes);
  }
  return result;
}

// ---------------------------------------------------------------------------
// Self-contained AES-256-GCM encrypt / decrypt
// ---------------------------------------------------------------------------

function encryptPayload(text: string, password: string): Buffer {
  const salt = crypto.randomBytes(SALT_BYTES);
  const key = crypto.pbkdf2Sync(password, salt, PBKDF2_ITERATIONS, KEY_BYTES, 'sha512');
  const iv = crypto.randomBytes(IV_BYTES);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv, { authTagLength: AUTH_TAG_BYTES });
  const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  // Pack: salt(32) | iv(12) | authTag(16) | ciphertext
  return Buffer.concat([salt, iv, authTag, encrypted]);
}

function decryptPayload(packed: Buffer, password: string): string {
  if (packed.length < SALT_BYTES + IV_BYTES + AUTH_TAG_BYTES) {
    throw new Error('CryptoGlyph: packed payload too short for header fields');
  }

  const salt = packed.subarray(0, SALT_BYTES);
  const iv = packed.subarray(SALT_BYTES, SALT_BYTES + IV_BYTES);
  const authTag = packed.subarray(SALT_BYTES + IV_BYTES, SALT_BYTES + IV_BYTES + AUTH_TAG_BYTES);
  const ciphertext = packed.subarray(SALT_BYTES + IV_BYTES + AUTH_TAG_BYTES);

  const key = crypto.pbkdf2Sync(password, salt, PBKDF2_ITERATIONS, KEY_BYTES, 'sha512');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv, { authTagLength: AUTH_TAG_BYTES });
  decipher.setAuthTag(authTag);

  try {
    return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`CryptoGlyph: decryption failed (wrong password or corrupted data): ${msg}`);
  }
}

// ---------------------------------------------------------------------------
// Bit ↔ shape conversion
// ---------------------------------------------------------------------------

/**
 * Convert a byte buffer to an array of 3-bit values (0-7).
 *
 * Bits are read MSB-first. When the total number of bits is not a multiple
 * of 3 the final group is zero-padded on the right.
 */
function bytesToTriBits(data: Buffer): number[] {
  const totalBits = data.length * 8;
  const triBits: number[] = [];
  let bitIndex = 0;

  while (bitIndex < totalBits) {
    let value = 0;
    for (let b = 0; b < BITS_PER_CELL; b++) {
      value <<= 1;
      if (bitIndex < totalBits) {
        const byteIdx = Math.floor(bitIndex / 8);
        const bitOff = 7 - (bitIndex % 8);
        value |= (data[byteIdx] >> bitOff) & 1;
      }
      bitIndex++;
    }
    triBits.push(value);
  }

  return triBits;
}

/**
 * Convert an array of 3-bit values back into a byte buffer.
 *
 * @param triBits  Array of values in [0..7].
 * @param byteLen  Expected number of output bytes (needed to trim padding).
 */
function triBitsToBytes(triBits: number[], byteLen: number): Buffer {
  const result = Buffer.alloc(byteLen);
  let bitIndex = 0;

  for (const val of triBits) {
    for (let b = BITS_PER_CELL - 1; b >= 0; b--) {
      if (bitIndex >= byteLen * 8) break;
      const bit = (val >> b) & 1;
      const byteIdx = Math.floor(bitIndex / 8);
      const bitOff = 7 - (bitIndex % 8);
      result[byteIdx] |= bit << bitOff;
      bitIndex++;
    }
  }

  return result;
}

// ---------------------------------------------------------------------------
// Metadata packing (30 bits = 10 cells of 3 bits each)
// ---------------------------------------------------------------------------

/**
 * Pack metadata fields into 10 three-bit values.
 *
 * Layout (30 bits total, MSB-first):
 *   version     :  4 bits  (0-15)
 *   gridSize    :  8 bits  (width, max 255)
 *   ecLevel     :  2 bits  (0=low, 1=medium, 2=high)
 *   dataLength  : 16 bits  (original data byte count before EC, max 65535)
 */
function packMetadata(
  version: number,
  gridWidth: number,
  ecLevel: 'low' | 'medium' | 'high',
  dataByteLength: number,
): number[] {
  const ecBits = EC_LEVEL_MAP[ecLevel];

  // Assemble all 30 bits into a single value
  let bits = 0;
  bits = (bits << 4) | (version & 0xF);
  bits = (bits << 8) | (gridWidth & 0xFF);
  bits = (bits << 2) | (ecBits & 0x3);
  bits = (bits << 16) | (dataByteLength & 0xFFFF);

  // Split into 10 groups of 3 bits (MSB first).
  // cells[0] holds the most-significant 3 bits (bits 27-29),
  // cells[9] holds the least-significant 3 bits (bits 0-2).
  const cells: number[] = [];
  for (let i = METADATA_CELLS - 1; i >= 0; i--) {
    cells.push((bits >> (i * BITS_PER_CELL)) & 0x7);
  }
  return cells;
}

function unpackMetadata(cells: number[]): {
  version: number;
  gridWidth: number;
  ecLevel: 'low' | 'medium' | 'high';
  dataByteLength: number;
} {
  // Reassemble the 30-bit value
  let bits = 0;
  for (let i = 0; i < METADATA_CELLS; i++) {
    bits = (bits << BITS_PER_CELL) | (cells[i] & 0x7);
  }

  const dataByteLength = bits & 0xFFFF;
  bits >>= 16;
  const ecBits = bits & 0x3;
  bits >>= 2;
  const gridWidth = bits & 0xFF;
  bits >>= 8;
  const version = bits & 0xF;

  const ecLevel = EC_LEVEL_REVERSE[ecBits];
  if (!ecLevel) {
    throw new Error(`CryptoGlyph: invalid EC level bits: ${ecBits}`);
  }

  return { version, gridWidth, ecLevel, dataByteLength };
}

// ---------------------------------------------------------------------------
// Grid size calculation
// ---------------------------------------------------------------------------

/**
 * Calculate the optimal square-ish grid size for a given plaintext length.
 *
 * Each cell stores 3 bits. Reserved cells:
 *   - 4 corner markers
 *   - 10 metadata cells (row 0, cols 1..10)
 *
 * The payload passed through the grid is:
 *   encrypted(text) + CRC-16 (2 bytes), then expanded by error correction.
 */
export function calculateGridSize(
  textLength: number,
  ecLevel: 'low' | 'medium' | 'high' = 'low',
): { width: number; height: number } {
  // Estimate encrypted payload size:
  //   salt(32) + iv(12) + authTag(16) + ciphertext(~textLength) + CRC(2)
  const encryptedLen = SALT_BYTES + IV_BYTES + AUTH_TAG_BYTES + textLength + 2;
  const reps = ecRepetitions(ecLevel);
  const ecBytes = encryptedLen * reps;

  // Number of 3-bit cells needed for the EC-expanded data
  const dataCells = Math.ceil((ecBytes * 8) / BITS_PER_CELL);

  // Total cells = data + 4 corners + 10 metadata
  const totalCells = dataCells + 4 + METADATA_CELLS;

  // Aim for a near-square grid; width must be >= 12 to fit metadata row
  const minWidth = Math.max(12, METADATA_CELLS + 2); // 2 corners + 10 metadata
  const side = Math.max(minWidth, Math.ceil(Math.sqrt(totalCells)));

  let width = side;
  let height = Math.ceil(totalCells / width);

  // Ensure minimum dimensions
  if (width < minWidth) width = minWidth;
  if (height < 2) height = 2;

  return { width, height };
}

// ---------------------------------------------------------------------------
// Encoding
// ---------------------------------------------------------------------------

/**
 * Encode text into a CryptoGlyph grid.
 *
 * Pipeline:
 *   1. Encrypt text with password (AES-256-GCM, PBKDF2 key derivation)
 *   2. Append CRC-16 checksum (2 bytes)
 *   3. Apply error correction (byte repetition per EC level)
 *   4. Convert bytes to 3-bit groups
 *   5. Apply fingerprint permutation to map bits -> shapes
 *   6. Fill grid with corner markers, metadata, and data shapes
 */
export function encodeToGlyphGrid(options: GlyphEncodeOptions): GlyphGrid {
  const ecLevel = options.errorCorrection ?? 'low';

  // 1. Encrypt
  const encrypted = encryptPayload(options.text, options.password);

  // 2. CRC-16 checksum
  const checksum = crc16(encrypted);
  const withChecksum = Buffer.alloc(encrypted.length + 2);
  encrypted.copy(withChecksum);
  withChecksum.writeUInt16BE(checksum, encrypted.length);

  // Store the pre-EC data length so the decoder knows how many bytes to expect
  const dataByteLength = withChecksum.length;

  // 3. Error correction
  const ecData = applyErrorCorrection(withChecksum, ecLevel);

  // 4. Convert to 3-bit groups
  const triBits = bytesToTriBits(ecData);

  // 5. Calculate grid dimensions
  const dataCells = triBits.length;
  const { width, height } = calculateGridSize(options.text.length, ecLevel);

  // Make sure the grid can hold everything; grow height if needed
  let finalHeight = height;
  while (width * finalHeight - 4 - METADATA_CELLS < dataCells) {
    finalHeight++;
  }

  // 6. Build fingerprint permutation
  const perm = createShapePermutation(options.fingerprint);

  // 7. Pack metadata
  const metaCells = packMetadata(GLYPH_VERSION, width, ecLevel, dataByteLength);

  // 8. Assemble grid
  const cells: GlyphShape[][] = Array.from({ length: finalHeight }, () =>
    new Array<GlyphShape>(width).fill(GlyphShape.Empty),
  );

  const corners = cornerPositions(width, finalHeight);
  const cornerSet = new Set(corners.map(([r, c]) => `${r},${c}`));

  // Place corner markers
  for (let ci = 0; ci < corners.length; ci++) {
    const [r, c] = corners[ci];
    cells[r][c] = CORNER_SHAPES[ci];
  }

  // Place metadata (row 0, cols 1..10)
  for (let m = 0; m < METADATA_CELLS; m++) {
    cells[0][1 + m] = metaCells[m] as GlyphShape;
  }

  // Build an ordered list of data cell positions (reading order, skipping
  // corners and metadata slots).
  const dataPositions: [number, number][] = [];
  for (let r = 0; r < finalHeight; r++) {
    for (let c = 0; c < width; c++) {
      if (cornerSet.has(`${r},${c}`)) continue;
      if (r === 0 && c >= 1 && c <= METADATA_CELLS) continue;
      dataPositions.push([r, c]);
    }
  }

  // Fill data cells with permuted shapes
  for (let i = 0; i < triBits.length; i++) {
    if (i >= dataPositions.length) {
      throw new Error(
        `CryptoGlyph: ran out of data positions (need ${triBits.length}, have ${dataPositions.length})`,
      );
    }
    const [r, c] = dataPositions[i];
    // Apply permutation: the 3-bit value maps through perm to decide which
    // shape is placed. This is the fingerprint-dependent scrambling.
    cells[r][c] = perm[triBits[i]] as GlyphShape;
  }

  return {
    width,
    height: finalHeight,
    cells,
    cornerMarkers: true,
    version: GLYPH_VERSION,
  };
}

// ---------------------------------------------------------------------------
// Decoding
// ---------------------------------------------------------------------------

/**
 * Decode a CryptoGlyph grid back to plaintext.
 *
 * Pipeline (reverse of encoding):
 *   1. Verify corner markers for alignment
 *   2. Read metadata cells (version, grid width, EC level, data byte length)
 *   3. Apply inverse fingerprint permutation: shapes -> 3-bit values
 *   4. Convert 3-bit groups to bytes
 *   5. Undo error correction (majority vote)
 *   6. Verify CRC-16 checksum
 *   7. Unpack encrypted payload (salt + iv + authTag + ciphertext)
 *   8. Derive key from password and decrypt AES-256-GCM
 *   9. Return plaintext
 */
export function decodeFromGlyphGrid(options: GlyphDecodeOptions): string {
  const { grid, password, fingerprint } = options;
  const { width, height, cells } = grid;

  if (height < 2 || width < METADATA_CELLS + 2) {
    throw new Error('CryptoGlyph: grid is too small to contain valid data');
  }

  // 1. Verify corner markers
  const corners = cornerPositions(width, height);
  for (let ci = 0; ci < corners.length; ci++) {
    const [r, c] = corners[ci];
    if (cells[r][c] !== CORNER_SHAPES[ci]) {
      throw new Error(
        `CryptoGlyph: corner marker mismatch at [${r},${c}] ` +
        `(expected ${CORNER_SHAPES[ci]}, got ${cells[r][c]})`,
      );
    }
  }

  // 2. Read metadata
  const rawMeta: number[] = [];
  for (let m = 0; m < METADATA_CELLS; m++) {
    rawMeta.push(cells[0][1 + m]);
  }
  const { version, gridWidth, ecLevel, dataByteLength } = unpackMetadata(rawMeta);

  if (version !== GLYPH_VERSION) {
    throw new Error(`CryptoGlyph: unsupported version ${version} (expected ${GLYPH_VERSION})`);
  }
  if (gridWidth !== width) {
    throw new Error(
      `CryptoGlyph: grid width mismatch in metadata (expected ${width}, got ${gridWidth})`,
    );
  }

  // 3. Build inverse permutation
  const perm = createShapePermutation(fingerprint);
  const inversePerm = createInversePermutation(perm);

  // 4. Collect data cells in reading order
  const cornerSet = new Set(corners.map(([r, c]) => `${r},${c}`));
  const dataPositions: [number, number][] = [];
  for (let r = 0; r < height; r++) {
    for (let c = 0; c < width; c++) {
      if (cornerSet.has(`${r},${c}`)) continue;
      if (r === 0 && c >= 1 && c <= METADATA_CELLS) continue;
      dataPositions.push([r, c]);
    }
  }

  // Determine how many 3-bit cells we need
  const reps = ecRepetitions(ecLevel);
  const ecBytes = dataByteLength * reps;
  const neededCells = Math.ceil((ecBytes * 8) / BITS_PER_CELL);

  if (neededCells > dataPositions.length) {
    throw new Error(
      `CryptoGlyph: not enough data cells (need ${neededCells}, have ${dataPositions.length})`,
    );
  }

  // Read shapes and un-permute them back to 3-bit values
  const triBits: number[] = [];
  for (let i = 0; i < neededCells; i++) {
    const [r, c] = dataPositions[i];
    const shape = cells[r][c] as number;
    triBits.push(inversePerm[shape]);
  }

  // 5. Convert 3-bit groups to bytes
  const ecData = triBitsToBytes(triBits, ecBytes);

  // 6. Undo error correction
  const withChecksum = removeErrorCorrection(ecData, ecLevel);

  if (withChecksum.length !== dataByteLength) {
    throw new Error(
      `CryptoGlyph: data length mismatch after EC removal ` +
      `(expected ${dataByteLength}, got ${withChecksum.length})`,
    );
  }

  // 7. Verify CRC-16
  const encrypted = withChecksum.subarray(0, withChecksum.length - 2);
  const storedCRC = withChecksum.readUInt16BE(withChecksum.length - 2);
  const computedCRC = crc16(encrypted);
  if (storedCRC !== computedCRC) {
    throw new Error(
      `CryptoGlyph: CRC-16 mismatch (stored 0x${storedCRC.toString(16)}, ` +
      `computed 0x${computedCRC.toString(16)}) — data may be corrupted or ` +
      `the fingerprint is incorrect`,
    );
  }

  // 8. Decrypt
  return decryptPayload(encrypted, password);
}

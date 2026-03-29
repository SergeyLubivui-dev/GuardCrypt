/**
 * Test: GuardCrypt Seal Standard Level - Full Pipeline
 *
 * Tests the complete seal (embed) -> extract pipeline:
 * 1. Create a valid PNG programmatically
 * 2. Build an encrypted envelope with a secret message (Standard level)
 * 3. Embed the envelope into the PNG via LSB steganography
 * 4. Extract the envelope back from the sealed PNG
 * 5. Decrypt the envelope and verify the message matches
 *
 * Run with: node test-seal-standard.js
 */

// Register ts-node so we can require TypeScript source files directly
require('ts-node').register({
  skipProject: true,  // Don't use tsconfig.json (rootDir conflict)
  compilerOptions: {
    target: 'ES2022',
    module: 'commonjs',
    lib: ['ES2022'],
    strict: true,
    esModuleInterop: true,
    skipLibCheck: true,
    resolveJsonModule: true,
    moduleResolution: 'node',
    rootDir: '.',
  },
});

const crypto = require('crypto');
const zlib = require('zlib');
const fs = require('fs');
const path = require('path');

// Now we can import TypeScript source modules directly
const { embedInPNG, extractFromPNG } = require('./src/stego/png');
const { buildEnvelope, extractEnvelope } = require('./src/crypto/envelope');

// =========================================================================
// PNG Creation Utilities
// =========================================================================

const crcTable = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c;
}

function crc32(buf) {
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) {
    crc = crcTable[(crc ^ buf[i]) & 0xFF] ^ (crc >>> 8);
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const typeB = Buffer.from(type, 'ascii');
  const crcData = Buffer.concat([typeB, data]);
  const crcVal = crc32(crcData);
  const crcB = Buffer.alloc(4);
  crcB.writeUInt32BE(crcVal >>> 0);
  return Buffer.concat([len, typeB, data, crcB]);
}

/**
 * Create a valid PNG image in memory.
 * Uses RGB color type (2), 8-bit depth, filter None on all rows.
 * Pixels are randomized light colors to provide realistic LSB capacity.
 */
function createTestPNG(width, height) {
  const signature = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);

  // IHDR chunk data
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8;   // bit depth
  ihdrData[9] = 2;   // color type RGB
  ihdrData[10] = 0;  // compression method
  ihdrData[11] = 0;  // filter method
  ihdrData[12] = 0;  // interlace method

  // Build raw pixel data with filter bytes (filter=0 None for each row)
  const rowSize = 1 + width * 3;  // filter byte + RGB per pixel
  const rawData = Buffer.alloc(rowSize * height);
  for (let y = 0; y < height; y++) {
    rawData[y * rowSize] = 0; // filter None
    for (let x = 0; x < width; x++) {
      const offset = y * rowSize + 1 + x * 3;
      rawData[offset]     = 128 + Math.floor(Math.random() * 127); // R
      rawData[offset + 1] = 128 + Math.floor(Math.random() * 127); // G
      rawData[offset + 2] = 128 + Math.floor(Math.random() * 127); // B
    }
  }

  const compressed = zlib.deflateSync(rawData);

  const ihdr = makeChunk('IHDR', ihdrData);
  const idat = makeChunk('IDAT', compressed);
  const iend = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdr, idat, iend]);
}

// =========================================================================
// Test Runner
// =========================================================================

async function testSealStandard() {
  console.log('===========================================================');
  console.log(' GuardCrypt Seal Standard Level - Full Pipeline Test');
  console.log('===========================================================');
  console.log();

  // --- Step 1: Create test PNG ---
  const WIDTH = 100;
  const HEIGHT = 100;
  console.log(`[Step 1] Creating test PNG (${WIDTH}x${HEIGHT}, RGB)...`);
  const testPNG = createTestPNG(WIDTH, HEIGHT);
  console.log(`  PNG size: ${testPNG.length} bytes`);

  // Validate PNG signature
  const sig = testPNG.subarray(0, 8);
  const expectedSig = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);
  if (!sig.equals(expectedSig)) {
    console.error('FAIL: Invalid PNG signature');
    process.exit(1);
  }
  console.log('  PNG signature: valid');

  // Calculate LSB capacity
  const capacityBits = WIDTH * HEIGHT * 3; // 3 RGB channels
  const capacityBytes = Math.floor((capacityBits - 32) / 8); // minus 32-bit length header
  console.log(`  LSB capacity: ${capacityBits} bits (~${capacityBytes} bytes usable)`);
  console.log();

  // --- Step 2: Build encrypted envelope ---
  const secretMessage = 'Hello GuardCrypt! This is a secret test message for Standard protection.';
  const password = 'test-password-123';

  console.log(`[Step 2] Building encrypted envelope (Standard level)...`);
  console.log(`  Secret message: "${secretMessage}"`);
  console.log(`  Password: "${password}"`);
  console.log(`  Message size: ${Buffer.byteLength(secretMessage, 'utf8')} bytes`);

  const startBuild = Date.now();
  const envelope = await buildEnvelope({
    content: Buffer.from(secretMessage, 'utf8'),
    contentType: 'text',
    password: password,
    level: 'standard',
  });
  const buildTime = Date.now() - startBuild;

  console.log(`  Envelope size: ${envelope.length} bytes`);
  console.log(`  Build time: ${buildTime}ms`);

  // Check if envelope fits in the PNG
  if (envelope.length > capacityBytes) {
    console.error(`FAIL: Envelope (${envelope.length} bytes) exceeds PNG capacity (${capacityBytes} bytes)`);
    process.exit(1);
  }
  console.log(`  Fits in PNG: yes (${envelope.length}/${capacityBytes} bytes)`);
  console.log();

  // --- Step 3: Embed envelope into PNG (Seal) ---
  console.log('[Step 3] Embedding envelope into PNG (LSB steganography)...');
  const sealedPNG = embedInPNG(testPNG, envelope);
  console.log(`  Sealed PNG size: ${sealedPNG.length} bytes`);

  // Verify it is still a valid PNG
  const sealedSig = sealedPNG.subarray(0, 8);
  if (!sealedSig.equals(expectedSig)) {
    console.error('FAIL: Sealed PNG has invalid signature');
    process.exit(1);
  }
  console.log('  Sealed PNG signature: valid');

  // Save for manual inspection if desired
  const testDir = path.join(__dirname, 'test-output');
  if (!fs.existsSync(testDir)) fs.mkdirSync(testDir, { recursive: true });
  const originalPath = path.join(testDir, 'test-original.png');
  const sealedPath = path.join(testDir, 'test-sealed-standard.png');
  fs.writeFileSync(originalPath, testPNG);
  fs.writeFileSync(sealedPath, sealedPNG);
  console.log(`  Saved original: ${originalPath}`);
  console.log(`  Saved sealed:   ${sealedPath}`);
  console.log();

  // --- Step 4: Extract envelope from sealed PNG ---
  console.log('[Step 4] Extracting envelope from sealed PNG...');
  const extractedEnvelope = extractFromPNG(sealedPNG);
  if (!extractedEnvelope) {
    console.error('FAIL: extractFromPNG returned null - could not extract envelope');
    process.exit(1);
  }
  console.log(`  Extracted envelope: ${extractedEnvelope.length} bytes`);

  // Verify extracted envelope matches original
  if (extractedEnvelope.length !== envelope.length) {
    console.error(`FAIL: Envelope size mismatch: original=${envelope.length}, extracted=${extractedEnvelope.length}`);
    process.exit(1);
  }
  if (!extractedEnvelope.equals(envelope)) {
    console.error('FAIL: Extracted envelope bytes do not match original envelope');
    process.exit(1);
  }
  console.log('  Envelope integrity: match (byte-for-byte identical)');
  console.log();

  // --- Step 5: Decrypt envelope ---
  console.log('[Step 5] Decrypting envelope (extractEnvelope)...');
  const startExtract = Date.now();
  const result = await extractEnvelope(extractedEnvelope, password);
  const extractTime = Date.now() - startExtract;

  const decryptedText = result.content.toString('utf8');
  console.log(`  Decrypted text: "${decryptedText}"`);
  console.log(`  Content type: ${result.contentType}`);
  console.log(`  Original size: ${result.originalSize}`);
  console.log(`  Level: ${result.level}`);
  console.log(`  Verified: ${result.verified}`);
  console.log(`  Extract time: ${extractTime}ms`);
  console.log();

  // --- Step 6: Verify ---
  console.log('[Step 6] Verification...');
  let allPassed = true;

  // Check decrypted text matches
  if (decryptedText === secretMessage) {
    console.log('  [PASS] Decrypted text matches original secret message');
  } else {
    console.error('  [FAIL] Decrypted text does not match!');
    console.error(`    Expected: "${secretMessage}"`);
    console.error(`    Got:      "${decryptedText}"`);
    allPassed = false;
  }

  // Check content type
  if (result.contentType === 'text') {
    console.log('  [PASS] Content type is "text"');
  } else {
    console.error(`  [FAIL] Content type: expected "text", got "${result.contentType}"`);
    allPassed = false;
  }

  // Check original size
  if (result.originalSize === Buffer.byteLength(secretMessage, 'utf8')) {
    console.log('  [PASS] Original size matches');
  } else {
    console.error(`  [FAIL] Original size: expected ${Buffer.byteLength(secretMessage, 'utf8')}, got ${result.originalSize}`);
    allPassed = false;
  }

  // Check level
  if (result.level === 'standard') {
    console.log('  [PASS] Protection level is "standard"');
  } else {
    console.error(`  [FAIL] Protection level: expected "standard", got "${result.level}"`);
    allPassed = false;
  }

  // Check verified flag
  if (result.verified === true) {
    console.log('  [PASS] Content hash verified');
  } else {
    console.error('  [FAIL] Content hash verification returned false');
    allPassed = false;
  }

  console.log();
  console.log('===========================================================');
  if (allPassed) {
    console.log(' ALL TESTS PASSED - Seal Standard pipeline works correctly');
  } else {
    console.log(' SOME TESTS FAILED');
    process.exit(1);
  }
  console.log('===========================================================');
}

testSealStandard().catch((err) => {
  console.error();
  console.error('TEST FAILED with error:');
  console.error(err);
  process.exit(1);
});

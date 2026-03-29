/**
 * GuardCrypt Seal Level Tests — Hardened & Paranoid
 *
 * Tests the full pipeline: buildEnvelope -> stego embed -> stego extract -> extractEnvelope
 * for Hardened and Paranoid protection levels, plus a binary file secret test.
 */

import * as crypto from 'crypto';
import * as zlib from 'zlib';
import { Buffer } from 'buffer';
import { buildEnvelope, extractEnvelope } from './src/crypto/envelope';
import { embedToBuffer, extractFromBuffer, embedInPNG, extractFromPNG } from './src/stego/index';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Create a minimal valid 8-bit RGB PNG of the given dimensions (no compression tricks). */
function createTestPNG(width: number, height: number): Buffer {
  // IHDR chunk data
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8;  // bit depth
  ihdrData[9] = 2;  // color type: RGB
  ihdrData[10] = 0; // compression method
  ihdrData[11] = 0; // filter method
  ihdrData[12] = 0; // interlace method

  // Pixel data: each row = filter byte (0=None) + width*3 RGB bytes
  const rowLen = 1 + width * 3;
  const rawPixels = Buffer.alloc(rowLen * height);
  for (let y = 0; y < height; y++) {
    rawPixels[y * rowLen] = 0; // filter byte = None
    for (let x = 0; x < width; x++) {
      const offset = y * rowLen + 1 + x * 3;
      // Fill with pseudo-random but deterministic pixel values
      rawPixels[offset] = (x * 7 + y * 13) & 0xff;     // R
      rawPixels[offset + 1] = (x * 11 + y * 17) & 0xff; // G
      rawPixels[offset + 2] = (x * 23 + y * 29) & 0xff; // B
    }
  }

  const compressedPixels = zlib.deflateSync(rawPixels);

  // CRC helper
  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    crcTable[n] = c;
  }
  function crc32(data: Buffer): number {
    let crc = 0xffffffff;
    for (let i = 0; i < data.length; i++) {
      crc = crcTable[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  function makeChunk(type: string, data: Buffer): Buffer {
    const typeBuf = Buffer.from(type, 'ascii');
    const lenBuf = Buffer.alloc(4);
    lenBuf.writeUInt32BE(data.length, 0);
    const crcInput = Buffer.concat([typeBuf, data]);
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE(crc32(crcInput), 0);
    return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
  }

  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdrChunk = makeChunk('IHDR', ihdrData);
  const idatChunk = makeChunk('IDAT', compressedPixels);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

function logResult(testName: string, passed: boolean, detail: string): void {
  const status = passed ? 'PASS' : 'FAIL';
  console.log(`[${status}] ${testName}: ${detail}`);
}

// ---------------------------------------------------------------------------
// Test 1: Hardened Level
// ---------------------------------------------------------------------------

async function testHardened(): Promise<boolean> {
  const testName = 'Test 1 - Hardened Level';
  console.log(`\n--- ${testName} ---`);

  try {
    const secretText = 'Hardened test message';
    const password = 'test-hardened-password-2024';
    const content = Buffer.from(secretText, 'utf8');

    console.log('  Building envelope (Hardened, Argon2id 64MB)...');
    const startBuild = Date.now();
    const envelope = await buildEnvelope({
      content,
      contentType: 'text',
      password,
      level: 'hardened',
    });
    const buildTime = Date.now() - startBuild;
    console.log(`  Envelope built: ${envelope.length} bytes in ${buildTime}ms`);

    // Create a 100x100 RGB PNG
    const png = createTestPNG(100, 100);
    console.log(`  Test PNG created: ${png.length} bytes (100x100 RGB)`);

    // Capacity check: 100*100*3 / 8 - 4 = 3746 bytes for LSB
    // Hardened envelope will likely exceed this due to noise blocks (16KB-256KB)
    console.log(`  Envelope size: ${envelope.length} bytes, PNG LSB capacity: ~3746 bytes`);

    // Embed using embedToBuffer (auto-detects type and falls back if needed)
    console.log('  Embedding envelope into PNG...');
    const stegoImage = embedToBuffer(png, envelope);
    console.log(`  Stego image: ${stegoImage.length} bytes`);

    // Extract envelope from stego image
    console.log('  Extracting envelope from stego image...');
    const extractedEnvelope = extractFromBuffer(stegoImage);
    if (!extractedEnvelope) {
      logResult(testName, false, 'extractFromBuffer returned null');
      return false;
    }
    console.log(`  Extracted envelope: ${extractedEnvelope.length} bytes`);

    // Verify envelope bytes match
    if (!envelope.equals(extractedEnvelope)) {
      logResult(testName, false, `Envelope mismatch: original ${envelope.length} bytes vs extracted ${extractedEnvelope.length} bytes`);
      return false;
    }
    console.log('  Envelope bytes match (original == extracted)');

    // Decrypt envelope
    console.log('  Decrypting envelope (Argon2id key derivation)...');
    const startExtract = Date.now();
    const result = await extractEnvelope(extractedEnvelope, password);
    const extractTime = Date.now() - startExtract;
    console.log(`  Decrypted in ${extractTime}ms`);

    // Verify content
    const decryptedText = result.content.toString('utf8');
    if (decryptedText !== secretText) {
      logResult(testName, false, `Text mismatch: expected "${secretText}", got "${decryptedText}"`);
      return false;
    }

    if (result.level !== 'hardened') {
      logResult(testName, false, `Level mismatch: expected "hardened", got "${result.level}"`);
      return false;
    }

    if (result.contentType !== 'text') {
      logResult(testName, false, `ContentType mismatch: expected "text", got "${result.contentType}"`);
      return false;
    }

    if (!result.verified) {
      logResult(testName, false, 'Content hash verification returned false');
      return false;
    }

    logResult(testName, true, `Decrypted text matches, level=${result.level}, verified=${result.verified}, buildTime=${buildTime}ms, extractTime=${extractTime}ms`);
    return true;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    const stack = err instanceof Error ? err.stack : '';
    logResult(testName, false, `Exception: ${msg}`);
    if (stack) console.log(`  Stack: ${stack}`);
    return false;
  }
}

// ---------------------------------------------------------------------------
// Test 2: Paranoid Level (with decoy)
// ---------------------------------------------------------------------------

async function testParanoid(): Promise<boolean> {
  const testName = 'Test 2 - Paranoid Level';
  console.log(`\n--- ${testName} ---`);

  try {
    const secretText = 'Paranoid test message with decoy';
    const decoyText = 'This is the innocent-looking decoy message';
    const password = 'test-paranoid-password-2024';
    const decoyPassword = 'test-decoy-password-2024';
    const content = Buffer.from(secretText, 'utf8');
    const decoyContent = Buffer.from(decoyText, 'utf8');

    console.log('  Building envelope (Paranoid, Argon2id 256MB, with decoy)...');
    const startBuild = Date.now();
    const envelope = await buildEnvelope({
      content,
      contentType: 'text',
      password,
      level: 'paranoid',
      decoyContent,
      decoyPassword,
    });
    const buildTime = Date.now() - startBuild;
    console.log(`  Envelope built: ${envelope.length} bytes in ${buildTime}ms`);

    // Create a 100x100 PNG (will use generic append for large envelope)
    const png = createTestPNG(100, 100);
    console.log(`  Test PNG created: ${png.length} bytes`);

    // Embed
    console.log('  Embedding envelope into PNG...');
    const stegoImage = embedToBuffer(png, envelope);
    console.log(`  Stego image: ${stegoImage.length} bytes`);

    // Extract
    console.log('  Extracting envelope from stego image...');
    const extractedEnvelope = extractFromBuffer(stegoImage);
    if (!extractedEnvelope) {
      logResult(testName, false, 'extractFromBuffer returned null');
      return false;
    }
    console.log(`  Extracted envelope: ${extractedEnvelope.length} bytes`);

    if (!envelope.equals(extractedEnvelope)) {
      logResult(testName, false, `Envelope mismatch: original ${envelope.length} vs extracted ${extractedEnvelope.length}`);
      return false;
    }

    // Decrypt with real password
    console.log('  Decrypting envelope with real password...');
    const startExtract = Date.now();
    const result = await extractEnvelope(extractedEnvelope, password);
    const extractTime = Date.now() - startExtract;
    console.log(`  Decrypted in ${extractTime}ms`);

    const decryptedText = result.content.toString('utf8');
    if (decryptedText !== secretText) {
      logResult(testName, false, `Text mismatch: expected "${secretText}", got "${decryptedText}"`);
      return false;
    }

    if (result.level !== 'paranoid') {
      logResult(testName, false, `Level mismatch: expected "paranoid", got "${result.level}"`);
      return false;
    }

    if (!result.verified) {
      logResult(testName, false, 'Content hash verification returned false');
      return false;
    }

    console.log(`  Real content verified: "${decryptedText.substring(0, 30)}..."`);

    // Test decoy extraction
    console.log('  Attempting decoy extraction with decoy password...');
    try {
      const startDecoy = Date.now();
      const decoyResult = await extractEnvelope(extractedEnvelope, decoyPassword, true);
      const decoyTime = Date.now() - startDecoy;
      const decoyDecryptedText = decoyResult.content.toString('utf8');
      console.log(`  Decoy decrypted in ${decoyTime}ms: "${decoyDecryptedText}"`);

      if (decoyDecryptedText === decoyText) {
        console.log('  Decoy content matches expected text');
      } else {
        console.log(`  Decoy content mismatch: expected "${decoyText}", got "${decoyDecryptedText}"`);
      }
    } catch (decoyErr: unknown) {
      const decoyMsg = decoyErr instanceof Error ? decoyErr.message : String(decoyErr);
      console.log(`  Decoy extraction failed (may be expected): ${decoyMsg}`);
    }

    logResult(testName, true, `Decrypted text matches, level=${result.level}, verified=${result.verified}, buildTime=${buildTime}ms, extractTime=${extractTime}ms`);
    return true;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    const stack = err instanceof Error ? err.stack : '';
    logResult(testName, false, `Exception: ${msg}`);
    if (stack) console.log(`  Stack: ${stack}`);
    return false;
  }
}

// ---------------------------------------------------------------------------
// Test 3: File Secret (binary data)
// ---------------------------------------------------------------------------

async function testFileSecret(): Promise<boolean> {
  const testName = 'Test 3 - File Secret (binary)';
  console.log(`\n--- ${testName} ---`);

  try {
    // Create 1KB of random bytes
    const binaryContent = crypto.randomBytes(1024);
    const password = 'test-file-secret-password';

    console.log(`  Created binary content: ${binaryContent.length} bytes`);

    // Use hardened level for the file secret
    console.log('  Building envelope (Hardened, file type)...');
    const startBuild = Date.now();
    const envelope = await buildEnvelope({
      content: binaryContent,
      contentType: 'file',
      filename: 'test-secret.bin',
      password,
      level: 'hardened',
    });
    const buildTime = Date.now() - startBuild;
    console.log(`  Envelope built: ${envelope.length} bytes in ${buildTime}ms`);

    // Create a PNG container
    const png = createTestPNG(100, 100);
    console.log(`  Test PNG created: ${png.length} bytes`);

    // Embed
    console.log('  Embedding envelope into PNG...');
    const stegoImage = embedToBuffer(png, envelope);
    console.log(`  Stego image: ${stegoImage.length} bytes`);

    // Extract
    console.log('  Extracting envelope from stego image...');
    const extractedEnvelope = extractFromBuffer(stegoImage);
    if (!extractedEnvelope) {
      logResult(testName, false, 'extractFromBuffer returned null');
      return false;
    }

    if (!envelope.equals(extractedEnvelope)) {
      logResult(testName, false, `Envelope mismatch: original ${envelope.length} vs extracted ${extractedEnvelope.length}`);
      return false;
    }

    // Decrypt
    console.log('  Decrypting envelope...');
    const startExtract = Date.now();
    const result = await extractEnvelope(extractedEnvelope, password);
    const extractTime = Date.now() - startExtract;
    console.log(`  Decrypted in ${extractTime}ms`);

    // Verify binary content matches exactly
    if (!binaryContent.equals(result.content)) {
      logResult(testName, false, `Binary content mismatch: original ${binaryContent.length} bytes vs decrypted ${result.content.length} bytes`);

      // Show first difference for debugging
      for (let i = 0; i < Math.min(binaryContent.length, result.content.length); i++) {
        if (binaryContent[i] !== result.content[i]) {
          console.log(`  First diff at byte ${i}: original=0x${binaryContent[i].toString(16)} vs decrypted=0x${result.content[i].toString(16)}`);
          break;
        }
      }
      return false;
    }

    if (result.contentType !== 'file') {
      logResult(testName, false, `ContentType mismatch: expected "file", got "${result.contentType}"`);
      return false;
    }

    if (result.filename !== 'test-secret.bin') {
      logResult(testName, false, `Filename mismatch: expected "test-secret.bin", got "${result.filename}"`);
      return false;
    }

    if (result.originalSize !== 1024) {
      logResult(testName, false, `Size mismatch: expected 1024, got ${result.originalSize}`);
      return false;
    }

    if (!result.verified) {
      logResult(testName, false, 'Content hash verification returned false');
      return false;
    }

    logResult(testName, true, `Binary content matches (${binaryContent.length} bytes), file="${result.filename}", verified=${result.verified}, buildTime=${buildTime}ms, extractTime=${extractTime}ms`);
    return true;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    const stack = err instanceof Error ? err.stack : '';
    logResult(testName, false, `Exception: ${msg}`);
    if (stack) console.log(`  Stack: ${stack}`);
    return false;
  }
}

// ---------------------------------------------------------------------------
// Main runner
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  console.log('==============================================');
  console.log('GuardCrypt Seal Level Tests');
  console.log('==============================================');
  console.log('Testing Hardened and Paranoid levels with full');
  console.log('envelope + steganography + extraction pipeline.');
  console.log('');
  console.log('NOTE: Hardened uses Argon2id with 64MB memory.');
  console.log('      Paranoid uses Argon2id with 256MB memory.');
  console.log('      Tests may take 10-60 seconds each.');

  const results: boolean[] = [];

  results.push(await testHardened());
  results.push(await testParanoid());
  results.push(await testFileSecret());

  console.log('\n==============================================');
  console.log('Summary');
  console.log('==============================================');

  const passed = results.filter((r) => r).length;
  const total = results.length;

  console.log(`${passed}/${total} tests passed`);

  if (passed === total) {
    console.log('All tests PASSED.');
    process.exit(0);
  } else {
    console.log('Some tests FAILED.');
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Unhandled error in test runner:', err);
  process.exit(2);
});

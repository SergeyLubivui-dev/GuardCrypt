import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import * as zlib from 'zlib';

// Create a test PNG with known pixel values (filter type 0 = None for all rows)
function createTestPNG(width: number, height: number): Buffer {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8;   // 8-bit depth
  ihdrData[9] = 2;   // RGB color type
  ihdrData[10] = 0;  // compression method
  ihdrData[11] = 0;  // filter method
  ihdrData[12] = 0;  // interlace method

  // Build raw scanline data with filter byte 0 (None) per row
  const bpp = 3;
  const rowSize = 1 + width * bpp;
  const rawData = Buffer.alloc(rowSize * height);

  for (let y = 0; y < height; y++) {
    rawData[y * rowSize] = 0; // filter type = None
    for (let x = 0; x < width; x++) {
      const offset = y * rowSize + 1 + x * bpp;
      rawData[offset]     = Math.floor((x / width) * 255);   // R: horizontal gradient
      rawData[offset + 1] = Math.floor((y / height) * 255);  // G: vertical gradient
      rawData[offset + 2] = 128;                             // B: constant
    }
  }

  const compressed = zlib.deflateSync(rawData);

  // CRC-32 helper
  const crcTableLocal: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crcTableLocal[n] = c;
  }
  function crc32Local(buf: Buffer): number {
    let crc = 0xffffffff;
    for (let i = 0; i < buf.length; i++) crc = crcTableLocal[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
  }

  function makeChunk(type: string, data: Buffer): Buffer {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const typeB = Buffer.from(type, 'ascii');
    const crcVal = crc32Local(Buffer.concat([typeB, data]));
    const crcB = Buffer.alloc(4);
    crcB.writeUInt32BE(crcVal >>> 0);
    return Buffer.concat([len, typeB, data, crcB]);
  }

  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdrData),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

async function testStegoQuality() {
  const { embedInPNG, extractFromPNG, decompressIDAT, parsePNGChunks } = await import('./src/stego/png');

  console.log('=== Test: PNG Stego Visual Quality ===');

  // Create test image
  const width = 100, height = 100;
  const original = createTestPNG(width, height);
  console.log(`Original PNG: ${original.length} bytes`);

  // Create a payload (100 random bytes)
  const payload = crypto.randomBytes(100);
  console.log(`Payload: ${payload.length} bytes`);

  // Embed
  const sealed = embedInPNG(original, payload);
  console.log(`Sealed PNG: ${sealed.length} bytes`);

  // Save both for visual comparison
  const testDir = path.resolve(__dirname, 'test-output');
  if (!fs.existsSync(testDir)) fs.mkdirSync(testDir, { recursive: true });
  fs.writeFileSync(path.join(testDir, 'original.png'), original);
  fs.writeFileSync(path.join(testDir, 'sealed.png'), sealed);

  // Compare pixel data (both images use filter 0 = None, so bytes are raw pixel values)
  const origPixels = decompressIDAT(parsePNGChunks(original));
  const sealedPixels = decompressIDAT(parsePNGChunks(sealed));

  let maxDiff = 0;
  let totalDiff = 0;
  let diffCount = 0;
  const bpp = 3;
  const rowSize = 1 + width * bpp;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width * bpp; x++) {
      const idx = y * rowSize + 1 + x; // skip filter byte
      const origVal = origPixels[idx];
      const sealedVal = sealedPixels[idx];
      const diff = Math.abs(origVal - sealedVal);
      if (diff > 0) {
        diffCount++;
        totalDiff += diff;
        if (diff > maxDiff) maxDiff = diff;
      }
    }
  }

  console.log(`\nMax pixel difference: ${maxDiff} (should be <= 1 for LSB)`);
  console.log(`Pixels changed: ${diffCount} out of ${width * height * bpp}`);
  console.log(`Average diff of changed pixels: ${diffCount > 0 ? (totalDiff / diffCount).toFixed(2) : 0}`);

  if (maxDiff <= 1) {
    console.log('\nPASS: No visible artifacts! Max diff is <= 1 (LSB only).');
  } else {
    console.log(`\nFAIL: Max pixel diff is ${maxDiff} -- artifacts present!`);
  }

  // Verify extraction round-trip
  const extracted = extractFromPNG(sealed);
  if (extracted && extracted.equals(payload)) {
    console.log('PASS: Payload extracted correctly!');
  } else {
    console.log('FAIL: Extracted payload does not match!');
  }
}

testStegoQuality().catch(err => {
  console.error('FAIL:', err.message, err.stack);
  process.exit(1);
});

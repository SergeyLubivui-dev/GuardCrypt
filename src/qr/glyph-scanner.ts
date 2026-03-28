/**
 * GuardCrypt CryptoGlyph Scanner
 *
 * Reads a CryptoGlyph from a PNG image buffer. Decodes the PNG to raw pixels,
 * locates corner markers, determines the grid boundaries, and recognizes each
 * cell's shape to reconstruct the GlyphGrid.
 */

import * as zlib from 'zlib';

import type { GlyphGrid } from '../crypto/glyph-codec';
import { GlyphShape } from '../crypto/glyph-codec';

// ---------------------------------------------------------------------------
// Public interface
// ---------------------------------------------------------------------------

export interface GlyphScanResult {
  grid: GlyphGrid;
  confidence: number; // 0-1, overall scan confidence
}

/**
 * Scans a PNG image buffer for a CryptoGlyph pattern.
 *
 * Steps:
 *  1. Decode PNG to raw RGBA pixels
 *  2. Convert to grayscale
 *  3. Find corner markers (colored triangles)
 *  4. Determine grid boundaries and cell size
 *  5. Recognize each cell's shape
 *  6. Build and return the GlyphGrid
 */
export function scanGlyphFromImage(imageBuffer: Buffer): GlyphScanResult | null {
  // 1. Decode PNG
  let pixelData: { data: Uint8ClampedArray; width: number; height: number };
  try {
    pixelData = decodePNG(imageBuffer);
  } catch {
    return null;
  }

  const { data: pixels, width, height } = pixelData;

  // 2. Find corner markers
  const markers = findCornerMarkers(pixels, width, height);
  if (!markers) return null;

  // 3. Calculate grid boundaries from markers
  const { gridLeft, gridTop, gridRight, gridBottom } = markers;

  // Estimate grid dimensions by looking for a reasonable cell count.
  // The cell size should be consistent: try different grid sizes and pick
  // the one that best matches the marker spacing.
  const gridPixelW = gridRight - gridLeft;
  const gridPixelH = gridBottom - gridTop;

  // Attempt to find the cell size. We try cell sizes from 8 to 40 pixels
  // and find the one that divides the grid dimensions most cleanly.
  let bestCellSize = 24;
  let bestRemainder = Infinity;

  for (let cs = 8; cs <= 48; cs++) {
    const remW = gridPixelW % cs;
    const remH = gridPixelH % cs;
    const totalRem = Math.min(remW, cs - remW) + Math.min(remH, cs - remH);
    if (totalRem < bestRemainder) {
      bestRemainder = totalRem;
      bestCellSize = cs;
    }
  }

  const gridCols = Math.round(gridPixelW / bestCellSize);
  const gridRows = Math.round(gridPixelH / bestCellSize);

  if (gridCols < 3 || gridRows < 3 || gridCols > 100 || gridRows > 100) {
    return null;
  }

  // Recalculate actual cell size
  const cellW = gridPixelW / gridCols;
  const cellH = gridPixelH / gridRows;

  // 4. Recognize shapes in each cell
  const cells: GlyphShape[][] = [];
  let totalConfidence = 0;
  let cellCount = 0;

  for (let row = 0; row < gridRows; row++) {
    const rowShapes: GlyphShape[] = [];
    for (let col = 0; col < gridCols; col++) {
      const cellX = Math.round(gridLeft + col * cellW);
      const cellY = Math.round(gridTop + row * cellH);
      const cw = Math.round(cellW);
      const ch = Math.round(cellH);

      const result = recognizeShape(pixels, width, height, cellX, cellY, cw, ch);
      rowShapes.push(result.shape);
      totalConfidence += result.confidence;
      cellCount++;
    }
    cells.push(rowShapes);
  }

  const avgConfidence = cellCount > 0 ? totalConfidence / cellCount : 0;

  const grid: GlyphGrid = {
    width: gridCols,
    height: gridRows,
    cells,
    cornerMarkers: true,
    version: 1,
  };

  return {
    grid,
    confidence: avgConfidence,
  };
}

// ---------------------------------------------------------------------------
// Corner marker detection
// ---------------------------------------------------------------------------

interface MarkerBounds {
  gridLeft: number;
  gridTop: number;
  gridRight: number;
  gridBottom: number;
}

/**
 * Searches for corner markers by looking for clusters of red-ish pixels
 * near the image corners. The markers are painted in the accent color
 * (#E8364F) which has high red and low green/blue.
 */
function findCornerMarkers(
  pixels: Uint8ClampedArray, width: number, height: number,
): MarkerBounds | null {
  // Search each quadrant for the marker (a cluster of reddish pixels).
  // The marker color is #E8364F — high R, low G, moderate B.
  const searchFraction = 0.35; // search top/bottom 35% and left/right 35%

  const searchW = Math.floor(width * searchFraction);
  const searchH = Math.floor(height * searchFraction);

  const tl = findRedCluster(pixels, width, height, 0, 0, searchW, searchH);
  const tr = findRedCluster(pixels, width, height, width - searchW, 0, searchW, searchH);
  const bl = findRedCluster(pixels, width, height, 0, height - searchH, searchW, searchH);
  const br = findRedCluster(pixels, width, height, width - searchW, height - searchH, searchW, searchH);

  if (!tl || !tr || !bl || !br) {
    // Fall back to edge detection: find the grid region by looking for
    // the boundary between background and drawn content.
    return findGridByContrast(pixels, width, height);
  }

  // The grid region is bounded by the inner edges of the markers.
  // Markers are slightly outside the grid, so we estimate the grid edges
  // from the marker centroids.
  const gridLeft = Math.round(Math.max(tl.x, bl.x));
  const gridTop = Math.round(Math.max(tl.y, tr.y));
  const gridRight = Math.round(Math.min(tr.x, br.x));
  const gridBottom = Math.round(Math.min(bl.y, br.y));

  if (gridRight <= gridLeft || gridBottom <= gridTop) {
    return findGridByContrast(pixels, width, height);
  }

  return { gridLeft, gridTop, gridRight, gridBottom };
}

interface ClusterPoint { x: number; y: number }

function findRedCluster(
  pixels: Uint8ClampedArray, imgWidth: number, _imgHeight: number,
  startX: number, startY: number, searchW: number, searchH: number,
): ClusterPoint | null {
  let sumX = 0, sumY = 0, count = 0;

  for (let y = startY; y < startY + searchH; y++) {
    for (let x = startX; x < startX + searchW; x++) {
      const idx = (y * imgWidth + x) * 4;
      const r = pixels[idx];
      const g = pixels[idx + 1];
      const b = pixels[idx + 2];

      // Detect reddish pixels: high red, low green, moderate blue
      if (r > 150 && g < 120 && r - g > 80 && r > b) {
        sumX += x;
        sumY += y;
        count++;
      }
    }
  }

  if (count < 10) return null;

  return { x: sumX / count, y: sumY / count };
}

/**
 * Fallback grid detection: find the bounding box of non-background content
 * by scanning from edges inward.
 */
function findGridByContrast(
  pixels: Uint8ClampedArray, width: number, height: number,
): MarkerBounds | null {
  // Determine the dominant background color from the corners
  const cornerIdx = (0) * 4;
  const bgR = pixels[cornerIdx];
  const bgG = pixels[cornerIdx + 1];
  const bgB = pixels[cornerIdx + 2];

  const threshold = 50;

  function isDifferent(idx: number): boolean {
    return (
      Math.abs(pixels[idx] - bgR) > threshold ||
      Math.abs(pixels[idx + 1] - bgG) > threshold ||
      Math.abs(pixels[idx + 2] - bgB) > threshold
    );
  }

  // Scan from top
  let gridTop = 0;
  topScan:
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (isDifferent((y * width + x) * 4)) {
        gridTop = y;
        break topScan;
      }
    }
  }

  // Scan from bottom
  let gridBottom = height - 1;
  bottomScan:
  for (let y = height - 1; y >= 0; y--) {
    for (let x = 0; x < width; x++) {
      if (isDifferent((y * width + x) * 4)) {
        gridBottom = y;
        break bottomScan;
      }
    }
  }

  // Scan from left
  let gridLeft = 0;
  leftScan:
  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) {
      if (isDifferent((y * width + x) * 4)) {
        gridLeft = x;
        break leftScan;
      }
    }
  }

  // Scan from right
  let gridRight = width - 1;
  rightScan:
  for (let x = width - 1; x >= 0; x--) {
    for (let y = 0; y < height; y++) {
      if (isDifferent((y * width + x) * 4)) {
        gridRight = x;
        break rightScan;
      }
    }
  }

  // Add a small inward margin to skip marker area
  const marginX = Math.floor((gridRight - gridLeft) * 0.05);
  const marginY = Math.floor((gridBottom - gridTop) * 0.05);

  gridLeft += marginX;
  gridTop += marginY;
  gridRight -= marginX;
  gridBottom -= marginY;

  if (gridRight <= gridLeft || gridBottom <= gridTop) return null;

  return { gridLeft, gridTop, gridRight, gridBottom };
}

// ---------------------------------------------------------------------------
// Shape recognition
// ---------------------------------------------------------------------------

interface ShapeResult {
  shape: GlyphShape;
  confidence: number;
}

/**
 * Analyzes the pixel content of a single cell to determine which GlyphShape
 * it represents.
 */
function recognizeShape(
  pixels: Uint8ClampedArray,
  imgWidth: number,
  imgHeight: number,
  cellX: number,
  cellY: number,
  cellW: number,
  cellH: number,
): ShapeResult {
  const totalPixels = cellW * cellH;
  if (totalPixels <= 0) return { shape: GlyphShape.Empty, confidence: 0.5 };

  let darkCount = 0;
  let topHalf = 0, bottomHalf = 0, leftHalf = 0, rightHalf = 0;
  let centerStripH = 0, centerStripV = 0;

  const midY = cellY + cellH / 2;
  const midX = cellX + cellW / 2;
  const stripThresholdH = cellH * 0.15;
  const stripThresholdV = cellW * 0.15;

  for (let y = cellY; y < cellY + cellH && y < imgHeight; y++) {
    for (let x = cellX; x < cellX + cellW && x < imgWidth; x++) {
      if (x < 0 || y < 0) continue;

      const idx = (y * imgWidth + x) * 4;
      const brightness = (pixels[idx] + pixels[idx + 1] + pixels[idx + 2]) / 3;
      const isDark = brightness < 128;

      if (isDark) {
        darkCount++;
        if (y < midY) topHalf++;
        else bottomHalf++;
        if (x < midX) leftHalf++;
        else rightHalf++;

        // Horizontal center strip (middle 30% of height)
        if (Math.abs(y - midY) < stripThresholdH) centerStripH++;
        // Vertical center strip (middle 30% of width)
        if (Math.abs(x - midX) < stripThresholdV) centerStripV++;
      }
    }
  }

  const fillRatio = darkCount / totalPixels;

  // Empty cell
  if (fillRatio < 0.10) {
    return { shape: GlyphShape.Empty, confidence: 0.95 };
  }

  // Filled square
  if (fillRatio > 0.65) {
    return { shape: GlyphShape.FilledSquare, confidence: 0.9 };
  }

  // Strokes: low fill, concentrated in center strip
  if (fillRatio < 0.35) {
    const hRatio = darkCount > 0 ? centerStripH / darkCount : 0;
    const vRatio = darkCount > 0 ? centerStripV / darkCount : 0;

    if (hRatio > 0.6 && hRatio > vRatio * 1.3) {
      return { shape: GlyphShape.StrokeHorizontal, confidence: 0.8 };
    }
    if (vRatio > 0.6 && vRatio > hRatio * 1.3) {
      return { shape: GlyphShape.StrokeVertical, confidence: 0.8 };
    }
  }

  // Triangles: ~30-60% fill, asymmetric distribution
  const topBottomTotal = topHalf + bottomHalf;
  const leftRightTotal = leftHalf + rightHalf;

  if (topBottomTotal > 0) {
    const tbRatio = topHalf / topBottomTotal;

    // TriangleUp: more dark pixels in the bottom half (the triangle base is at bottom,
    // but the filled area spreads from the bottom upward)
    if (tbRatio < 0.35) {
      return { shape: GlyphShape.TriangleUp, confidence: 0.75 };
    }
    // TriangleDown: more dark pixels in the top half
    if (tbRatio > 0.65) {
      return { shape: GlyphShape.TriangleDown, confidence: 0.75 };
    }
  }

  if (leftRightTotal > 0) {
    const lrRatio = leftHalf / leftRightTotal;

    // TriangleLeft: more dark pixels on the right side (base on right, point on left)
    if (lrRatio < 0.35) {
      return { shape: GlyphShape.TriangleLeft, confidence: 0.75 };
    }
    // TriangleRight: more dark pixels on the left side
    if (lrRatio > 0.65) {
      return { shape: GlyphShape.TriangleRight, confidence: 0.75 };
    }
  }

  // Fallback: if fill is moderate, call it a filled square with low confidence
  return { shape: GlyphShape.FilledSquare, confidence: 0.4 };
}

// ---------------------------------------------------------------------------
// Minimal PNG decoder (reused from scan.ts concept)
// ---------------------------------------------------------------------------

function decodePNG(
  pngBuffer: Buffer,
): { data: Uint8ClampedArray; width: number; height: number } {
  const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (pngBuffer.length < 8 || !pngBuffer.subarray(0, 8).equals(PNG_SIGNATURE)) {
    throw new Error('Not a valid PNG file');
  }

  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let interlaceMethod = 0;
  const idatChunks: Buffer[] = [];
  let palette: Buffer | null = null;
  let trns: Buffer | null = null;

  while (offset < pngBuffer.length) {
    if (offset + 8 > pngBuffer.length) break;

    const chunkLength = pngBuffer.readUInt32BE(offset);
    const chunkType = pngBuffer.toString('ascii', offset + 4, offset + 8);
    const chunkDataStart = offset + 8;
    const chunkDataEnd = chunkDataStart + chunkLength;

    if (chunkDataEnd > pngBuffer.length) {
      throw new Error('PNG chunk extends beyond file boundary');
    }

    switch (chunkType) {
      case 'IHDR': {
        if (chunkLength < 13) throw new Error('Invalid IHDR chunk');
        width = pngBuffer.readUInt32BE(chunkDataStart);
        height = pngBuffer.readUInt32BE(chunkDataStart + 4);
        bitDepth = pngBuffer[chunkDataStart + 8];
        colorType = pngBuffer[chunkDataStart + 9];
        interlaceMethod = pngBuffer[chunkDataStart + 12];
        break;
      }
      case 'PLTE':
        palette = pngBuffer.subarray(chunkDataStart, chunkDataEnd);
        break;
      case 'tRNS':
        trns = pngBuffer.subarray(chunkDataStart, chunkDataEnd);
        break;
      case 'IDAT':
        idatChunks.push(pngBuffer.subarray(chunkDataStart, chunkDataEnd));
        break;
      case 'IEND':
        break;
      default:
        break;
    }

    offset = chunkDataEnd + 4;
  }

  if (width === 0 || height === 0) throw new Error('PNG missing IHDR chunk');
  if (idatChunks.length === 0) throw new Error('PNG missing IDAT chunks');
  if (interlaceMethod !== 0) throw new Error('Interlaced PNGs are not supported');
  if (bitDepth !== 8) throw new Error(`Unsupported PNG bit depth: ${bitDepth}`);

  const compressedData = Buffer.concat(idatChunks);
  const rawData = zlib.inflateSync(compressedData);

  let samplesPerPixel: number;
  switch (colorType) {
    case 0: samplesPerPixel = 1; break;
    case 2: samplesPerPixel = 3; break;
    case 3: samplesPerPixel = 1; break;
    case 4: samplesPerPixel = 2; break;
    case 6: samplesPerPixel = 4; break;
    default: throw new Error(`Unsupported PNG color type: ${colorType}`);
  }

  const bytesPerPixel = samplesPerPixel;
  const scanlineBytes = width * bytesPerPixel;
  const expectedRawLength = height * (1 + scanlineBytes);

  if (rawData.length < expectedRawLength) {
    throw new Error(`Decompressed data too short: expected ${expectedRawLength}, got ${rawData.length}`);
  }

  // Un-filter scanlines
  const unfiltered = Buffer.alloc(height * scanlineBytes);

  for (let y = 0; y < height; y++) {
    const rawRowStart = y * (1 + scanlineBytes);
    const filterType = rawData[rawRowStart];
    const rowDataStart = rawRowStart + 1;
    const outRowStart = y * scanlineBytes;
    const prevRowStart = (y - 1) * scanlineBytes;

    for (let x = 0; x < scanlineBytes; x++) {
      const raw = rawData[rowDataStart + x];
      const a = x >= bytesPerPixel ? unfiltered[outRowStart + x - bytesPerPixel] : 0;
      const b = y > 0 ? unfiltered[prevRowStart + x] : 0;
      const c = y > 0 && x >= bytesPerPixel ? unfiltered[prevRowStart + x - bytesPerPixel] : 0;

      let value: number;
      switch (filterType) {
        case 0: value = raw; break;
        case 1: value = (raw + a) & 0xff; break;
        case 2: value = (raw + b) & 0xff; break;
        case 3: value = (raw + Math.floor((a + b) / 2)) & 0xff; break;
        case 4: value = (raw + paethPredictor(a, b, c)) & 0xff; break;
        default: throw new Error(`Unknown PNG filter type: ${filterType}`);
      }

      unfiltered[outRowStart + x] = value;
    }
  }

  // Convert to RGBA
  const rgba = new Uint8ClampedArray(width * height * 4);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const srcIdx = y * scanlineBytes + x * bytesPerPixel;
      const dstIdx = (y * width + x) * 4;

      switch (colorType) {
        case 0: {
          const g = unfiltered[srcIdx];
          rgba[dstIdx] = g;
          rgba[dstIdx + 1] = g;
          rgba[dstIdx + 2] = g;
          rgba[dstIdx + 3] = trns && g === trns.readUInt16BE(0) ? 0 : 255;
          break;
        }
        case 2: {
          rgba[dstIdx] = unfiltered[srcIdx];
          rgba[dstIdx + 1] = unfiltered[srcIdx + 1];
          rgba[dstIdx + 2] = unfiltered[srcIdx + 2];
          if (trns && trns.length >= 6 &&
              unfiltered[srcIdx] === trns.readUInt16BE(0) &&
              unfiltered[srcIdx + 1] === trns.readUInt16BE(2) &&
              unfiltered[srcIdx + 2] === trns.readUInt16BE(4)) {
            rgba[dstIdx + 3] = 0;
          } else {
            rgba[dstIdx + 3] = 255;
          }
          break;
        }
        case 3: {
          const palIdx = unfiltered[srcIdx];
          if (!palette || palIdx * 3 + 2 >= palette.length) {
            throw new Error(`Palette index ${palIdx} out of range`);
          }
          rgba[dstIdx] = palette[palIdx * 3];
          rgba[dstIdx + 1] = palette[palIdx * 3 + 1];
          rgba[dstIdx + 2] = palette[palIdx * 3 + 2];
          rgba[dstIdx + 3] = trns && palIdx < trns.length ? trns[palIdx] : 255;
          break;
        }
        case 4: {
          const gray = unfiltered[srcIdx];
          rgba[dstIdx] = gray;
          rgba[dstIdx + 1] = gray;
          rgba[dstIdx + 2] = gray;
          rgba[dstIdx + 3] = unfiltered[srcIdx + 1];
          break;
        }
        case 6: {
          rgba[dstIdx] = unfiltered[srcIdx];
          rgba[dstIdx + 1] = unfiltered[srcIdx + 1];
          rgba[dstIdx + 2] = unfiltered[srcIdx + 2];
          rgba[dstIdx + 3] = unfiltered[srcIdx + 3];
          break;
        }
      }
    }
  }

  return { data: rgba, width, height };
}

function paethPredictor(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

/**
 * GuardCrypt CryptoGlyph Renderer
 *
 * Renders a GlyphGrid to SVG (primary) and PNG (raw pixel buffer + manual encoding).
 * No Canvas dependency — runs in pure Node.js.
 */

import * as zlib from 'zlib';

// ---------------------------------------------------------------------------
// Import glyph types from the codec module
// ---------------------------------------------------------------------------

import type { GlyphGrid } from '../crypto/glyph-codec';
import { GlyphShape } from '../crypto/glyph-codec';

// ---------------------------------------------------------------------------
// Public interface
// ---------------------------------------------------------------------------

export interface GlyphRenderOptions {
  grid: GlyphGrid;
  cellSize?: number;       // pixels per cell, default 24
  padding?: number;        // padding around grid, default 40
  backgroundColor?: string; // default '#FFFFFF'
  shapeColor?: string;      // default '#1A1A2E'
  markerColor?: string;     // default '#E8364F' (accent for corner markers)
  showGridLines?: boolean;  // subtle grid lines, default true
}

// ---------------------------------------------------------------------------
// Color helpers
// ---------------------------------------------------------------------------

interface RGB { r: number; g: number; b: number }

function parseHexColor(hex: string): RGB {
  const h = hex.replace('#', '');
  return {
    r: parseInt(h.substring(0, 2), 16),
    g: parseInt(h.substring(2, 4), 16),
    b: parseInt(h.substring(4, 6), 16),
  };
}

// ---------------------------------------------------------------------------
// SVG Renderer (primary)
// ---------------------------------------------------------------------------

/**
 * Renders a GlyphGrid to an SVG string.
 */
export function renderGlyphToSVG(options: GlyphRenderOptions): string {
  const {
    grid,
    cellSize = 24,
    padding = 40,
    backgroundColor = '#FFFFFF',
    shapeColor = '#1A1A2E',
    markerColor = '#E8364F',
    showGridLines = true,
  } = options;

  const gridW = grid.width * cellSize;
  const gridH = grid.height * cellSize;
  const footerHeight = 20;
  const totalW = gridW + padding * 2;
  const totalH = gridH + padding * 2 + footerHeight;

  const lines: string[] = [];
  lines.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${totalH}" viewBox="0 0 ${totalW} ${totalH}">`);

  // Background
  lines.push(`  <rect width="${totalW}" height="${totalH}" fill="${backgroundColor}" />`);

  // Grid lines (subtle)
  if (showGridLines) {
    const gridLineColor = '#E0E0E0';
    for (let x = 0; x <= grid.width; x++) {
      const px = padding + x * cellSize;
      lines.push(`  <line x1="${px}" y1="${padding}" x2="${px}" y2="${padding + gridH}" stroke="${gridLineColor}" stroke-width="0.5" />`);
    }
    for (let y = 0; y <= grid.height; y++) {
      const py = padding + y * cellSize;
      lines.push(`  <line x1="${padding}" y1="${py}" x2="${padding + gridW}" y2="${py}" stroke="${gridLineColor}" stroke-width="0.5" />`);
    }
  }

  // Draw cells
  for (let row = 0; row < grid.height; row++) {
    for (let col = 0; col < grid.width; col++) {
      const shape = grid.cells[row][col];
      if (shape === GlyphShape.Empty) continue;

      const cx = padding + col * cellSize;
      const cy = padding + row * cellSize;
      const m = cellSize * 0.1; // inner margin

      const x1 = cx + m;
      const y1 = cy + m;
      const x2 = cx + cellSize - m;
      const y2 = cy + cellSize - m;
      const midX = cx + cellSize / 2;
      const midY = cy + cellSize / 2;

      const color = shapeColor;

      switch (shape) {
        case GlyphShape.FilledSquare:
          lines.push(`  <rect x="${x1}" y="${y1}" width="${x2 - x1}" height="${y2 - y1}" fill="${color}" />`);
          break;
        case GlyphShape.TriangleUp:
          lines.push(`  <polygon points="${midX},${y1} ${x2},${y2} ${x1},${y2}" fill="${color}" />`);
          break;
        case GlyphShape.TriangleDown:
          lines.push(`  <polygon points="${x1},${y1} ${x2},${y1} ${midX},${y2}" fill="${color}" />`);
          break;
        case GlyphShape.TriangleLeft:
          lines.push(`  <polygon points="${x2},${y1} ${x2},${y2} ${x1},${midY}" fill="${color}" />`);
          break;
        case GlyphShape.TriangleRight:
          lines.push(`  <polygon points="${x1},${y1} ${x2},${midY} ${x1},${y2}" fill="${color}" />`);
          break;
        case GlyphShape.StrokeHorizontal: {
          const strokeH = cellSize * 0.2;
          lines.push(`  <rect x="${x1}" y="${midY - strokeH / 2}" width="${x2 - x1}" height="${strokeH}" fill="${color}" />`);
          break;
        }
        case GlyphShape.StrokeVertical: {
          const strokeW = cellSize * 0.2;
          lines.push(`  <rect x="${midX - strokeW / 2}" y="${y1}" width="${strokeW}" height="${y2 - y1}" fill="${color}" />`);
          break;
        }
      }
    }
  }

  // Corner markers (larger triangles)
  if (grid.cornerMarkers) {
    const ms = cellSize * 1.2; // marker size
    const mo = cellSize * 0.3; // marker offset from grid edge

    // Top-left: triangle pointing down-right
    const tlX = padding - mo;
    const tlY = padding - mo;
    lines.push(`  <polygon points="${tlX},${tlY} ${tlX + ms},${tlY} ${tlX},${tlY + ms}" fill="${markerColor}" />`);

    // Top-right: triangle pointing down-left
    const trX = padding + gridW + mo;
    const trY = padding - mo;
    lines.push(`  <polygon points="${trX},${trY} ${trX - ms},${trY} ${trX},${trY + ms}" fill="${markerColor}" />`);

    // Bottom-left: triangle pointing up-right
    const blX = padding - mo;
    const blY = padding + gridH + mo;
    lines.push(`  <polygon points="${blX},${blY} ${blX + ms},${blY} ${blX},${blY - ms}" fill="${markerColor}" />`);

    // Bottom-right: triangle pointing up-left
    const brX = padding + gridW + mo;
    const brY = padding + gridH + mo;
    lines.push(`  <polygon points="${brX},${brY} ${brX - ms},${brY} ${brX},${brY - ms}" fill="${markerColor}" />`);
  }

  // Footer text
  const textY = padding + gridH + padding * 0.6 + footerHeight * 0.5;
  lines.push(`  <text x="${totalW / 2}" y="${textY}" text-anchor="middle" font-family="monospace, sans-serif" font-size="9" fill="#999999">GuardCrypt CryptoGlyph v${grid.version}</text>`);

  lines.push('</svg>');

  return lines.join('\n');
}

// ---------------------------------------------------------------------------
// PNG Renderer (raw pixel buffer → manual PNG encoding)
// ---------------------------------------------------------------------------

/**
 * Renders a GlyphGrid to a PNG buffer using raw pixel drawing and manual
 * PNG encoding via zlib. No Canvas dependency.
 */
export function renderGlyphToPNG(options: GlyphRenderOptions): Buffer {
  const {
    grid,
    cellSize = 24,
    padding = 40,
    backgroundColor = '#FFFFFF',
    shapeColor = '#1A1A2E',
    markerColor = '#E8364F',
    showGridLines = true,
  } = options;

  const gridW = grid.width * cellSize;
  const gridH = grid.height * cellSize;
  const footerHeight = 20;
  const imgWidth = gridW + padding * 2;
  const imgHeight = gridH + padding * 2 + footerHeight;

  const bg = parseHexColor(backgroundColor);
  const fg = parseHexColor(shapeColor);
  const mk = parseHexColor(markerColor);
  const gridLineColor = parseHexColor('#E0E0E0');

  // Allocate RGBA pixel buffer
  const pixels = Buffer.alloc(imgWidth * imgHeight * 4);

  // Fill background
  for (let i = 0; i < imgWidth * imgHeight; i++) {
    const idx = i * 4;
    pixels[idx] = bg.r;
    pixels[idx + 1] = bg.g;
    pixels[idx + 2] = bg.b;
    pixels[idx + 3] = 255;
  }

  // Grid lines
  if (showGridLines) {
    for (let x = 0; x <= grid.width; x++) {
      const px = padding + x * cellSize;
      drawLineV(pixels, imgWidth, imgHeight, px, padding, padding + gridH, gridLineColor);
    }
    for (let y = 0; y <= grid.height; y++) {
      const py = padding + y * cellSize;
      drawLineH(pixels, imgWidth, imgHeight, padding, padding + gridW, py, gridLineColor);
    }
  }

  // Draw cells
  for (let row = 0; row < grid.height; row++) {
    for (let col = 0; col < grid.width; col++) {
      const shape = grid.cells[row][col];
      if (shape === GlyphShape.Empty) continue;

      const cx = padding + col * cellSize;
      const cy = padding + row * cellSize;
      const m = Math.floor(cellSize * 0.1);

      const x1 = cx + m;
      const y1 = cy + m;
      const x2 = cx + cellSize - m;
      const y2 = cy + cellSize - m;
      const midX = cx + Math.floor(cellSize / 2);
      const midY = cy + Math.floor(cellSize / 2);

      switch (shape) {
        case GlyphShape.FilledSquare:
          fillRect(pixels, imgWidth, imgHeight, x1, y1, x2 - x1, y2 - y1, fg.r, fg.g, fg.b);
          break;
        case GlyphShape.TriangleUp:
          fillTriangle(pixels, imgWidth, imgHeight, midX, y1, x2, y2, x1, y2, fg.r, fg.g, fg.b);
          break;
        case GlyphShape.TriangleDown:
          fillTriangle(pixels, imgWidth, imgHeight, x1, y1, x2, y1, midX, y2, fg.r, fg.g, fg.b);
          break;
        case GlyphShape.TriangleLeft:
          fillTriangle(pixels, imgWidth, imgHeight, x2, y1, x2, y2, x1, midY, fg.r, fg.g, fg.b);
          break;
        case GlyphShape.TriangleRight:
          fillTriangle(pixels, imgWidth, imgHeight, x1, y1, x2, midY, x1, y2, fg.r, fg.g, fg.b);
          break;
        case GlyphShape.StrokeHorizontal: {
          const sh = Math.max(2, Math.floor(cellSize * 0.2));
          fillRect(pixels, imgWidth, imgHeight, x1, midY - Math.floor(sh / 2), x2 - x1, sh, fg.r, fg.g, fg.b);
          break;
        }
        case GlyphShape.StrokeVertical: {
          const sw = Math.max(2, Math.floor(cellSize * 0.2));
          fillRect(pixels, imgWidth, imgHeight, midX - Math.floor(sw / 2), y1, sw, y2 - y1, fg.r, fg.g, fg.b);
          break;
        }
      }
    }
  }

  // Corner markers
  if (grid.cornerMarkers) {
    const ms = Math.floor(cellSize * 1.2);
    const mo = Math.floor(cellSize * 0.3);

    // Top-left
    const tlX = padding - mo;
    const tlY = padding - mo;
    fillTriangle(pixels, imgWidth, imgHeight, tlX, tlY, tlX + ms, tlY, tlX, tlY + ms, mk.r, mk.g, mk.b);

    // Top-right
    const trX = padding + gridW + mo;
    const trY = padding - mo;
    fillTriangle(pixels, imgWidth, imgHeight, trX, trY, trX - ms, trY, trX, trY + ms, mk.r, mk.g, mk.b);

    // Bottom-left
    const blX = padding - mo;
    const blY = padding + gridH + mo;
    fillTriangle(pixels, imgWidth, imgHeight, blX, blY, blX + ms, blY, blX, blY - ms, mk.r, mk.g, mk.b);

    // Bottom-right
    const brX = padding + gridW + mo;
    const brY = padding + gridH + mo;
    fillTriangle(pixels, imgWidth, imgHeight, brX, brY, brX - ms, brY, brX, brY - ms, mk.r, mk.g, mk.b);
  }

  return encodePNG(pixels, imgWidth, imgHeight);
}

// ---------------------------------------------------------------------------
// Pixel drawing primitives
// ---------------------------------------------------------------------------

function fillRect(
  pixels: Buffer, imgWidth: number, imgHeight: number,
  x: number, y: number, w: number, h: number,
  r: number, g: number, b: number,
): void {
  for (let py = y; py < y + h && py < imgHeight; py++) {
    if (py < 0) continue;
    for (let px = x; px < x + w && px < imgWidth; px++) {
      if (px < 0) continue;
      const idx = (py * imgWidth + px) * 4;
      pixels[idx] = r;
      pixels[idx + 1] = g;
      pixels[idx + 2] = b;
      pixels[idx + 3] = 255;
    }
  }
}

/**
 * Fills a triangle using scanline algorithm.
 * Points (x1,y1), (x2,y2), (x3,y3) are the three vertices.
 */
function fillTriangle(
  pixels: Buffer, imgWidth: number, imgHeight: number,
  x1: number, y1: number,
  x2: number, y2: number,
  x3: number, y3: number,
  r: number, g: number, b: number,
): void {
  // Sort vertices by Y coordinate
  let vx1 = x1, vy1 = y1, vx2 = x2, vy2 = y2, vx3 = x3, vy3 = y3;

  if (vy1 > vy2) { [vx1, vy1, vx2, vy2] = [vx2, vy2, vx1, vy1]; }
  if (vy1 > vy3) { [vx1, vy1, vx3, vy3] = [vx3, vy3, vx1, vy1]; }
  if (vy2 > vy3) { [vx2, vy2, vx3, vy3] = [vx3, vy3, vx2, vy2]; }

  // Scanline fill
  const minY = Math.max(0, Math.floor(vy1));
  const maxY = Math.min(imgHeight - 1, Math.ceil(vy3));

  for (let y = minY; y <= maxY; y++) {
    let xLeft = imgWidth;
    let xRight = 0;

    // Find intersections of scanline with triangle edges
    // Edge 1-2
    if (vy1 !== vy2) {
      const t = (y - vy1) / (vy2 - vy1);
      if (t >= 0 && t <= 1) {
        const ix = Math.round(vx1 + t * (vx2 - vx1));
        xLeft = Math.min(xLeft, ix);
        xRight = Math.max(xRight, ix);
      }
    }
    // Edge 1-3
    if (vy1 !== vy3) {
      const t = (y - vy1) / (vy3 - vy1);
      if (t >= 0 && t <= 1) {
        const ix = Math.round(vx1 + t * (vx3 - vx1));
        xLeft = Math.min(xLeft, ix);
        xRight = Math.max(xRight, ix);
      }
    }
    // Edge 2-3
    if (vy2 !== vy3) {
      const t = (y - vy2) / (vy3 - vy2);
      if (t >= 0 && t <= 1) {
        const ix = Math.round(vx2 + t * (vx3 - vx2));
        xLeft = Math.min(xLeft, ix);
        xRight = Math.max(xRight, ix);
      }
    }

    // Fill the scanline segment
    const pxLeft = Math.max(0, xLeft);
    const pxRight = Math.min(imgWidth - 1, xRight);
    for (let px = pxLeft; px <= pxRight; px++) {
      const idx = (y * imgWidth + px) * 4;
      pixels[idx] = r;
      pixels[idx + 1] = g;
      pixels[idx + 2] = b;
      pixels[idx + 3] = 255;
    }
  }
}

/** Draw a thin vertical line (1px wide). */
function drawLineV(
  pixels: Buffer, imgWidth: number, imgHeight: number,
  x: number, yStart: number, yEnd: number, color: RGB,
): void {
  if (x < 0 || x >= imgWidth) return;
  for (let y = Math.max(0, yStart); y <= Math.min(imgHeight - 1, yEnd); y++) {
    const idx = (y * imgWidth + x) * 4;
    pixels[idx] = color.r;
    pixels[idx + 1] = color.g;
    pixels[idx + 2] = color.b;
    pixels[idx + 3] = 255;
  }
}

/** Draw a thin horizontal line (1px wide). */
function drawLineH(
  pixels: Buffer, imgWidth: number, imgHeight: number,
  xStart: number, xEnd: number, y: number, color: RGB,
): void {
  if (y < 0 || y >= imgHeight) return;
  for (let x = Math.max(0, xStart); x <= Math.min(imgWidth - 1, xEnd); x++) {
    const idx = (y * imgWidth + x) * 4;
    pixels[idx] = color.r;
    pixels[idx + 1] = color.g;
    pixels[idx + 2] = color.b;
    pixels[idx + 3] = 255;
  }
}

// ---------------------------------------------------------------------------
// Minimal PNG encoder
// ---------------------------------------------------------------------------

/** CRC-32 lookup table (ISO 3309 / ITU-T V.42 polynomial). */
const crc32Table = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[n] = c;
  }
  return table;
})();

function crc32(buf: Buffer, start: number, end: number): number {
  let crc = 0xFFFFFFFF;
  for (let i = start; i < end; i++) {
    crc = crc32Table[(crc ^ buf[i]) & 0xFF] ^ (crc >>> 8);
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

/**
 * Build a single PNG chunk: length (4B) + type (4B) + data + CRC (4B).
 */
function buildChunk(type: string, data: Buffer): Buffer {
  const chunk = Buffer.alloc(4 + 4 + data.length + 4);
  chunk.writeUInt32BE(data.length, 0);
  chunk.write(type, 4, 4, 'ascii');
  data.copy(chunk, 8);
  const crcVal = crc32(chunk, 4, 8 + data.length);
  chunk.writeUInt32BE(crcVal, 8 + data.length);
  return chunk;
}

/**
 * Encodes raw RGBA pixel data into a PNG buffer.
 */
function encodePNG(pixels: Buffer, width: number, height: number): Buffer {
  // PNG signature
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR: width(4) + height(4) + bitDepth(1) + colorType(1) + compression(1) + filter(1) + interlace(1)
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8;   // bit depth
  ihdrData[9] = 6;   // color type: RGBA
  ihdrData[10] = 0;  // compression
  ihdrData[11] = 0;  // filter
  ihdrData[12] = 0;  // interlace
  const ihdr = buildChunk('IHDR', ihdrData);

  // IDAT: raw pixel data with filter byte (0 = None) prepended to each row
  const rowSize = width * 4;
  const rawData = Buffer.alloc(height * (1 + rowSize));
  for (let y = 0; y < height; y++) {
    const outOffset = y * (1 + rowSize);
    rawData[outOffset] = 0; // filter type: None
    pixels.copy(rawData, outOffset + 1, y * rowSize, (y + 1) * rowSize);
  }
  const compressed = zlib.deflateSync(rawData, { level: 6 });
  const idat = buildChunk('IDAT', compressed);

  // IEND
  const iend = buildChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdr, idat, iend]);
}

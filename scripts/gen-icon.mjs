// Generate a simple tray icon (16x16 PNG with a music note-like shape)
// Uses raw PNG construction without dependencies
import fs from 'fs';
import { deflateSync } from 'zlib';

const SIZE = 16;

// Create RGBA pixel data (16x16)
const pixels = Buffer.alloc(SIZE * SIZE * 4, 0);

function setPixel(x, y, r, g, b, a = 255) {
  if (x < 0 || x >= SIZE || y < 0 || y >= SIZE) return;
  const i = (y * SIZE + x) * 4;
  pixels[i] = r;
  pixels[i + 1] = g;
  pixels[i + 2] = b;
  pixels[i + 3] = a;
}

// Spotify green: #1DB954
const R = 0x1D, G = 0xB9, B = 0x54;

// Draw a simple music note icon
// Filled circle (note head) at bottom-left
for (let y = 10; y <= 14; y++) {
  for (let x = 2; x <= 6; x++) {
    const cx = 4, cy = 12;
    if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= 7) {
      setPixel(x, y, R, G, B);
    }
  }
}

// Stem going up
for (let y = 2; y <= 12; y++) {
  setPixel(6, y, R, G, B);
  setPixel(7, y, R, G, B);
}

// Flag at top
for (let y = 2; y <= 5; y++) {
  for (let x = 7; x <= 12; x++) {
    if (y <= 2 + (x - 7) * 0.6) {
      setPixel(x, y, R, G, B);
    }
  }
}
setPixel(8, 2, R, G, B);
setPixel(9, 2, R, G, B);
setPixel(10, 3, R, G, B);
setPixel(11, 3, R, G, B);
setPixel(12, 4, R, G, B);
setPixel(8, 3, R, G, B);
setPixel(9, 3, R, G, B);
setPixel(10, 4, R, G, B);
setPixel(11, 4, R, G, B);
setPixel(12, 5, R, G, B);

// Second note head at bottom-right
for (let y = 9; y <= 13; y++) {
  for (let x = 9; x <= 13; x++) {
    const cx = 11, cy = 11;
    if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= 7) {
      setPixel(x, y, R, G, B);
    }
  }
}

// Second stem
for (let y = 3; y <= 11; y++) {
  setPixel(12, y, R, G, B);
  setPixel(13, y, R, G, B);
}

// Construct PNG file manually
function createPNG(width, height, pixelData) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  
  // IHDR chunk
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8;  // bit depth
  ihdrData[9] = 6;  // color type (RGBA)
  ihdrData[10] = 0; // compression
  ihdrData[11] = 0; // filter
  ihdrData[12] = 0; // interlace
  const ihdr = createChunk('IHDR', ihdrData);
  
  // IDAT chunk (image data)
  const rawData = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    rawData[y * (1 + width * 4)] = 0; // filter type: none
    for (let x = 0; x < width; x++) {
      const srcIdx = (y * width + x) * 4;
      const dstIdx = y * (1 + width * 4) + 1 + x * 4;
      rawData[dstIdx] = pixelData[srcIdx];
      rawData[dstIdx + 1] = pixelData[srcIdx + 1];
      rawData[dstIdx + 2] = pixelData[srcIdx + 2];
      rawData[dstIdx + 3] = pixelData[srcIdx + 3];
    }
  }
  const compressed = deflateSync(rawData);
  const idat = createChunk('IDAT', compressed);
  
  // IEND chunk
  const iend = createChunk('IEND', Buffer.alloc(0));
  
  return Buffer.concat([signature, ihdr, idat, iend]);
}

function createChunk(type, data) {
  const typeBuffer = Buffer.from(type, 'ascii');
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  
  const crcInput = Buffer.concat([typeBuffer, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(crcInput) >>> 0, 0);
  
  return Buffer.concat([length, typeBuffer, data, crc]);
}

function crc32(buf) {
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xEDB88320 : 0);
    }
  }
  return crc ^ 0xFFFFFFFF;
}

const png = createPNG(SIZE, SIZE, pixels);
fs.writeFileSync('resources/icon.png', png);
console.log('✓ Tray icon generated: resources/icon.png');

// Also create a 256x256 version for the app icon
const SIZE2 = 256;
const pixels2 = Buffer.alloc(SIZE2 * SIZE2 * 4, 0);
const scale = SIZE2 / SIZE;

for (let y = 0; y < SIZE2; y++) {
  for (let x = 0; x < SIZE2; x++) {
    const srcX = Math.floor(x / scale);
    const srcY = Math.floor(y / scale);
    const srcIdx = (srcY * SIZE + srcX) * 4;
    const dstIdx = (y * SIZE2 + x) * 4;
    pixels2[dstIdx] = pixels[srcIdx];
    pixels2[dstIdx + 1] = pixels[srcIdx + 1];
    pixels2[dstIdx + 2] = pixels[srcIdx + 2];
    pixels2[dstIdx + 3] = pixels[srcIdx + 3];
  }
}

const png2 = createPNG(SIZE2, SIZE2, pixels2);
fs.writeFileSync('resources/icon256.png', png2);
console.log('✓ App icon generated: resources/icon256.png');

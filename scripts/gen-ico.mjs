import fs from 'fs';
import path from 'path';

// Converts a PNG file into a valid Windows ICO file with PNG container format
function createIcoFromPng(pngPath, icoPath) {
  const pngBuffer = fs.readFileSync(pngPath);

  // 1. Header: Reserved(2 bytes), Type=1 ICO(2 bytes), Count=1(2 bytes)
  const header = Buffer.from([0, 0, 1, 0, 1, 0]);

  // 2. Directory Entry (16 bytes)
  const dirEntry = Buffer.alloc(16);
  dirEntry.writeUInt8(0, 0);       // Width: 0 means 256px
  dirEntry.writeUInt8(0, 1);       // Height: 0 means 256px
  dirEntry.writeUInt8(0, 2);       // Color palette count
  dirEntry.writeUInt8(0, 3);       // Reserved
  dirEntry.writeUInt16LE(1, 4);    // Color planes
  dirEntry.writeUInt16LE(32, 6);   // Bits per pixel
  dirEntry.writeUInt32LE(pngBuffer.length, 8);  // PNG file size
  dirEntry.writeUInt32LE(22, 12);  // Image data offset (6 header + 16 entry = 22)

  const icoBuffer = Buffer.concat([header, dirEntry, pngBuffer]);
  fs.writeFileSync(icoPath, icoBuffer);
  console.log(`✓ Created valid Windows ICO file: ${icoPath}`);
}

const pngPath = 'resources/icon256.png';
const icoPath = 'resources/icon.ico';

createIcoFromPng(pngPath, icoPath);

import { Jimp } from 'jimp';
import pngToIco from 'png-to-ico';
import fs from 'fs/promises';
import path from 'path';

async function processUserLogo() {
  const userLogo = path.join(process.cwd(), 'resources', 'logo baru.png');
  const outPng = path.join(process.cwd(), 'resources', 'icon.png');
  const outIco = path.join(process.cwd(), 'resources', 'icon.ico');

  console.log('Loading user logo...');
  const image = await Jimp.read(userLogo);
  
  const w = image.width;
  const h = image.height;
  const maxDim = Math.max(w, h);
  
  console.log(`Original dimensions: ${w}x${h}. Making square canvas: ${maxDim}x${maxDim}...`);
  
  // Create a square transparent canvas
  const squareImage = new Jimp({ width: maxDim, height: maxDim, color: 0x00000000 });
  
  // Calculate position to center the logo
  const offsetX = Math.floor((maxDim - w) / 2);
  const offsetY = Math.floor((maxDim - h) / 2);
  
  squareImage.composite(image, offsetX, offsetY);
  
  // Resize to 256x256 for standard icon size
  squareImage.resize({ w: 256, h: 256 });
  
  console.log('Saving square PNG to icon.png...');
  await squareImage.write(outPng);

  console.log('Converting square PNG to ICO...');
  const buf = await pngToIco(outPng);
  await fs.writeFile(outIco, buf);
  
  console.log('User logo processed successfully!');
}

processUserLogo().catch(console.error);

// Build script for Spotify Lyrics Overlay
// Bundles main process + preload with esbuild, copies renderer files
import { build } from 'esbuild';
import fs from 'fs';
import path from 'path';

const outDir = 'out';

// Clean output
if (fs.existsSync(outDir)) {
  fs.rmSync(outDir, { recursive: true });
}

// 1. Build main process
await build({
  entryPoints: ['src/main/index.ts'],
  bundle: true,
  platform: 'node',
  target: 'node22',
  outfile: 'out/main/index.cjs',
  format: 'cjs',
  external: ['electron'],
  sourcemap: true,
  define: {
    'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV || 'production')
  }
});
console.log('✓ Main process built');

// 2. Build preload
await build({
  entryPoints: ['src/preload/index.ts'],
  bundle: true,
  platform: 'node',
  target: 'node22',
  outfile: 'out/preload/index.cjs',
  format: 'cjs',
  external: ['electron'],
  sourcemap: true
});
console.log('✓ Preload built');

// 3. Build renderer TypeScript files
await build({
  entryPoints: [
    'src/renderer/overlay/overlay.ts',
    'src/renderer/settings/settings.ts'
  ],
  bundle: true,
  platform: 'browser',
  target: 'chrome130',
  outdir: 'out/renderer',
  format: 'esm',
  splitting: false,
  sourcemap: true,
  outbase: 'src/renderer'
});
console.log('✓ Renderer scripts built');

// 4. Copy HTML and CSS files
function copyDir(src, dest) {
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }
  for (const entry of fs.readdirSync(src)) {
    const srcPath = path.join(src, entry);
    const destPath = path.join(dest, entry);
    const stat = fs.statSync(srcPath);
    if (stat.isDirectory()) {
      copyDir(srcPath, destPath);
    } else if (entry.endsWith('.html') || entry.endsWith('.css')) {
      // For HTML, replace .ts references with .js
      if (entry.endsWith('.html')) {
        let content = fs.readFileSync(srcPath, 'utf8');
        content = content.replace(/\.ts"/g, '.js"');
        content = content.replace(/\.ts'/g, ".js'");
        fs.writeFileSync(destPath, content);
      } else {
        fs.copyFileSync(srcPath, destPath);
      }
    }
  }
}

copyDir('src/renderer/overlay', 'out/renderer/overlay');
copyDir('src/renderer/settings', 'out/renderer/settings');
if (fs.existsSync('.env')) {
  fs.copyFileSync('.env', 'out/.env');
}
console.log('✓ HTML and CSS copied');

console.log('\n✅ Build complete!');

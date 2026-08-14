import { defineConfig, externalizeDepsPlugin } from 'electron-vite';
import path from 'path';

const root = process.cwd();

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin({ exclude: ['electron-store'] })],
    build: {
      outDir: 'out/main'
    }
  },
  preload: {
    plugins: [externalizeDepsPlugin()],
    build: {
      outDir: 'out/preload'
    }
  },
  renderer: {
    plugins: [
      {
        name: 'force-multi-page-input',
        enforce: 'pre',
        configResolved(config) {
          // Override the auto-detected input with our multi-page entries
          config.build.rollupOptions.input = {
            overlay: path.resolve(root, 'src/renderer/overlay/index.html'),
            settings: path.resolve(root, 'src/renderer/settings/index.html')
          };
        }
      }
    ],
    build: {
      outDir: 'out/renderer'
    }
  }
});

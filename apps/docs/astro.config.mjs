import { defineConfig } from 'astro/config';

export default defineConfig({
  build: {
    // pricing.html rather than pricing/index.html: works on any static host.
    format: 'file',
    // No leading underscores ("_astro", "_slug_"): some hosts reserve them.
    assets: 'assets',
  },
  vite: {
    build: {
      rollupOptions: {
        output: {
          entryFileNames: 'assets/page-[hash].js',
          chunkFileNames: 'assets/chunk-[hash].js',
          assetFileNames: 'assets/style-[hash][extname]',
        },
      },
    },
  },
});

import { transformAsync } from '@babel/core';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';

const packages = fileURLToPath(new URL('../../packages/', import.meta.url));

// Reanimated's worklets need their Babel plugin; Vite 8 has no Babel step,
// so this runs it on Luce's own sources (and this app) before anything else.
function worklets(): Plugin {
  return {
    name: 'luce-worklets',
    enforce: 'pre',
    async transform(code, id) {
      if (!/\.(t|j)sx?$/.test(id) || id.includes('node_modules')) return null;
      if (!/packages\/[^/]+\/src|apps\/preview\/src/.test(id)) return null;
      const out = await transformAsync(code, {
        filename: id,
        babelrc: false,
        configFile: false,
        sourceMaps: true,
        parserOpts: { plugins: ['typescript', 'jsx'] },
        plugins: ['react-native-worklets/plugin'],
      });
      return out?.code ? { code: out.code, map: out.map } : null;
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [worklets(), react()],
  resolve: {
    alias: [
      { find: /^react-native$/, replacement: 'react-native-web' },
      // Lucide's icons draw with react-native-svg, whose web build reaches
      // for a native module and an asset registry no web page has.
      { find: /^.*\/fabric\/NativeSvgSoundModule$/, replacement: fileURLToPath(new URL('./src/stubs/svgSound.ts', import.meta.url)) },
      { find: /^@react-native\/assets-registry\/registry$/, replacement: fileURLToPath(new URL('./src/stubs/assetsRegistry.ts', import.meta.url)) },
      // The sources, not dist: the worklets plugin has to see them.
      // One package per component: @luce-ui/<slug> is packages/<slug>.
      { find: /^@luce-ui\/([a-z-]+)$/, replacement: `${packages}$1/src/index.ts` },
    ],
    extensions: ['.web.tsx', '.web.ts', '.web.js', '.tsx', '.ts', '.js', '.jsx', '.json'],
  },
  define: {
    __DEV__: 'false',
    'process.env.NODE_ENV': JSON.stringify('production'),
    global: 'globalThis',
  },
  build: {
    // Served by the docs site from /preview/.
    outDir: '../docs/public/preview',
    emptyOutDir: true,
    assetsDir: '.',
    rollupOptions: {
      input: 'src/main.tsx',
      // The chunks carry their content's hash and the page asks for the
      // entry with its own (apps/docs/src/pages/components/[slug].astro):
      // under fixed names a browser's cache could run yesterday's component
      // under today's controls.
      output: { entryFileNames: 'luce-preview.js', chunkFileNames: '[name]-[hash].js', assetFileNames: '[name][extname]' },
    },
  },
});

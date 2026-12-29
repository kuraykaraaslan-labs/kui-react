// The page builder preview as static files: `npm run build:preview-builder`, or with OUT=<folder> to put them elsewhere. Relative addresses, so the folder works anywhere.
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const repo = resolve(import.meta.dirname, '../..');

export default defineConfig({
  root: import.meta.dirname,
  base: './',
  plugins: [
    react(),
    // The library's two blocks with icons load the whole icon set; here they get the icons a visitor can choose.
    { name: 'few-icons', enforce: 'pre', resolveId: (id, from) => (id === '@fortawesome/free-solid-svg-icons' && /landing\/(feature|how-it-works)\//.test(from ?? '') ? resolve(import.meta.dirname, 'kit-icons.ts') : undefined) },
  ],
  resolve: {
    alias: [
      { find: /^@\//, replacement: `${repo}/` },
    ],
  },
  build: {
    outDir: process.env.OUT ? resolve(process.env.OUT) : resolve(repo, 'dist-preview/page-builder'),
    emptyOutDir: true,
    assetsInlineLimit: 0,
    license: { fileName: 'THIRD-PARTY' },
    modulePreload: { polyfill: false },
  },
});

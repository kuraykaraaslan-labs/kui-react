// The city map preview as static files: `npm run build:preview-city`, or with OUT=<folder> to put them elsewhere. Relative addresses, so the folder works anywhere.
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const repo = resolve(import.meta.dirname, '../..');

export default defineConfig({
  root: import.meta.dirname,
  base: './',
  plugins: [react()],
  // MapLibre's worker is a module.
  worker: { format: 'es' },
  // This folder has a package.json of its own, so the search for the PostCSS settings would stop here.
  css: { postcss: repo },
  resolve: {
    alias: [
      { find: /^@\//, replacement: `${repo}/` },
    ],
  },
  build: {
    outDir: process.env.OUT ? resolve(process.env.OUT) : resolve(repo, 'dist-preview/city-map'),
    emptyOutDir: true,
    assetsInlineLimit: 0,
    license: { fileName: 'THIRD-PARTY' },
    modulePreload: { polyfill: false },
  },
});

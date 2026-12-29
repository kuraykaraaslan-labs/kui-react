// The event tickets preview as static files: `npm run build:preview-tickets`, or with OUT=<folder> to put them elsewhere. Relative addresses, so the folder works anywhere.
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const repo = resolve(import.meta.dirname, '../..');

export default defineConfig({
  root: import.meta.dirname,
  base: './',
  plugins: [react()],
  resolve: {
    alias: [
      { find: /^@\//, replacement: `${repo}/` },
    ],
  },
  build: {
    outDir: process.env.OUT ? resolve(process.env.OUT) : resolve(repo, 'dist-preview/event-tickets'),
    emptyOutDir: true,
    assetsInlineLimit: 0,
    license: { fileName: 'THIRD-PARTY' },
    modulePreload: { polyfill: false },
  },
});

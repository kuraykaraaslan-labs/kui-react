// The smart home preview as static files: `npm run build:preview-dashboard`, or with OUT=<folder> to put them elsewhere
// (kui-wordpress-saas: scripts/build-preview-dashboard.mjs). Relative addresses, so the folder works anywhere.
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
      // No router here: an overlay that closes on a route change has no route to watch.
      { find: 'next/navigation', replacement: resolve(import.meta.dirname, 'no-router.ts') },
      // No video card here, so nobody is asked "Still watching?" and the player stays out of the build.
      { find: /^\.\/views\/video-presence$/, replacement: resolve(import.meta.dirname, 'no-video.ts') },
      { find: /^@\//, replacement: `${repo}/` },
    ],
  },
  build: {
    outDir: process.env.OUT ? resolve(process.env.OUT) : resolve(repo, 'dist-preview/smart-home'),
    emptyOutDir: true,
    assetsInlineLimit: 0,
    license: { fileName: 'THIRD-PARTY.md' },
    modulePreload: { polyfill: false },
  },
});

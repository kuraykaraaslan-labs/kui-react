// The city map preview as static files: `npm run build:preview-city`, or with OUT=<folder> to put them elsewhere. Relative addresses, so the folder works anywhere.
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const repo = resolve(import.meta.dirname, '../..');
// KUIviewer from its source, beside this repo unless KUIVIEWER_ROOT says otherwise: only the parts the map uses are shipped. Its own packages (three) come with it.
const viewer = resolve(process.env.KUIVIEWER_ROOT ?? resolve(repo, '../kui-viewer'));
if (!existsSync(resolve(viewer, 'node_modules/three'))) throw new Error(`no KUIviewer with its packages in ${viewer}: set KUIVIEWER_ROOT`);

export default defineConfig({
  root: import.meta.dirname,
  base: './',
  plugins: [
    react(),
    // The viewer can also open compressed textures of models; the map has none, so their decoder stays out.
    { name: 'no-texture-decoder', generateBundle(_, files) { for (const name of Object.keys(files)) if (name.includes('basis_transcoder')) delete files[name]; } },
  ],
  resolve: {
    alias: [
      { find: /^@viewer\//, replacement: `${viewer}/` },
      { find: /^three(?=\/|$)/, replacement: `${viewer}/node_modules/three` },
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

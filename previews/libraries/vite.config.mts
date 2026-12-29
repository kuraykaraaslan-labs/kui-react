// The demos of KUIplayer, KUIcalendar and KUIgantt as static files: `npm run build:preview-libraries`, or with OUT=<folder> to put them elsewhere.
// Each library is built from its own source, from a checkout beside this repo unless KUIPLAYER_ROOT, KUICALENDAR_ROOT or KUIGANTT_ROOT says otherwise.
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const repo = resolve(import.meta.dirname, '../..');
const at = (name: string) => resolve(process.env[`KUI${name.toUpperCase()}_ROOT`] ?? resolve(repo, `../kui-${name}`));
const libraries = { player: at('player'), calendar: at('calendar'), gantt: at('gantt') };
for (const [name, root] of Object.entries(libraries)) if (!existsSync(resolve(root, 'react/index.ts'))) throw new Error(`no KUI${name} in ${root}: set KUI${name.toUpperCase()}_ROOT`);
const version = (root: string) => JSON.stringify((JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')) as { version: string }).version);

/** The libraries' own packages (React, zustand, the icons) are this repo's, so there is one React and the checkouts need no install. */
const shared: Plugin = {
  name: 'one-react', enforce: 'pre',
  resolveId(id, from) { return from && !/^[./@]|^\0/.test(id.replace(/^@(fortawesome|kuraykaraaslan)/, 'x')) && Object.values(libraries).some((root) => from.startsWith(`${root}/`)) ? this.resolve(id, resolve(repo, 'package.json'), { skipSelf: true }) : null; },
};
/** The library's Tailwind classes are found in the checkouts, wherever they are. */
const sources: Plugin = { name: 'library-classes', enforce: 'pre', transform: (code, id) => (id.endsWith('libraries/preview.css') ? code.replace('@custom-variant', `${[libraries.calendar, libraries.gantt].flatMap((r) => [`@source "${r}/react";`, `@source "${r}/modules";`]).join('\n')}\n@custom-variant`) : null) };

export default defineConfig({
  root: import.meta.dirname,
  base: './',
  plugins: [shared, sources, react()],
  define: { __PLAYER__: version(libraries.player), __CALENDAR__: version(libraries.calendar), __GANTT__: version(libraries.gantt) },
  resolve: { alias: [...Object.entries(libraries).map(([name, root]) => ({ find: new RegExp(`^@${name}/`), replacement: `${root}/` })), { find: /^@\//, replacement: `${repo}/` }] },
  build: {
    outDir: process.env.OUT ? resolve(process.env.OUT) : resolve(repo, 'dist-preview/libraries'),
    emptyOutDir: true,
    assetsInlineLimit: 0,
    license: { fileName: 'THIRD-PARTY' },
    modulePreload: { polyfill: false },
    rolldownOptions: { input: Object.fromEntries(Object.keys(libraries).map((n) => [n, resolve(import.meta.dirname, `${n}.html`)])) },
  },
});

// The demos of KUIplayer, KUIcalendar and KUIgantt as static files: `npm run build:preview-libraries`, or with OUT=<folder> to put them elsewhere.
// Each library is built from its own source, from a checkout beside this repo unless KUIPLAYER_ROOT, KUICALENDAR_ROOT or KUIGANTT_ROOT says otherwise.
import { createHash } from 'node:crypto';
import { cpSync, existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const repo = resolve(import.meta.dirname, '../..');
const at = (name: string) => resolve(process.env[`KUI${name.toUpperCase()}_ROOT`] ?? resolve(repo, `../kui-${name}`));
const libraries = { player: at('player'), calendar: at('calendar'), gantt: at('gantt') };
for (const [name, root] of Object.entries(libraries)) if (!existsSync(resolve(root, 'react/index.ts'))) throw new Error(`no KUI${name} in ${root}: set KUI${name.toUpperCase()}_ROOT`);
const version = (root: string) => JSON.stringify((JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')) as { version: string }).version);

/** KUInative's demo is an Expo app of its own, built in its repo (`npm run build:preview-bakery`). Without KUINATIVE_ROOT its page is left out. */
const native = process.env.KUINATIVE_ROOT && resolve(process.env.KUINATIVE_ROOT), bakery = native && resolve(native, 'dist-preview/bakery');
if (bakery && !existsSync(resolve(bakery, 'index.html'))) throw new Error(`no ${bakery}: run npm run build:preview-bakery there first`);
/** The page's name never changes, so its address carries a mark of its content: a browser would keep the old one. Its own files are marked in it. */
const mark = JSON.stringify(bakery ? createHash('sha256').update(readFileSync(resolve(bakery, 'index.html'))).digest('hex').slice(0, 8) : '');
const phone: Plugin = { name: 'the-bakery', apply: 'build', closeBundle() { if (bakery) cpSync(bakery, resolve(out, 'native'), { recursive: true }); } };
const out = process.env.OUT ? resolve(process.env.OUT) : resolve(repo, 'dist-preview/libraries');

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
  plugins: [shared, sources, react(), phone],
  define: { __PLAYER__: version(libraries.player), __CALENDAR__: version(libraries.calendar), __GANTT__: version(libraries.gantt), __NATIVE__: native ? version(native) : '""', __BAKERY__: mark },
  resolve: { alias: [...Object.entries(libraries).map(([name, root]) => ({ find: new RegExp(`^@${name}/`), replacement: `${root}/` })), { find: /^@\//, replacement: `${repo}/` }] },
  build: {
    outDir: out,
    emptyOutDir: true,
    assetsInlineLimit: 0,
    license: { fileName: 'THIRD-PARTY' },
    modulePreload: { polyfill: false },
    rolldownOptions: { input: Object.fromEntries([...Object.keys(libraries), ...(native ? ['native'] : [])].map((n) => [n, resolve(import.meta.dirname, `${n}.html`)])) },
  },
});

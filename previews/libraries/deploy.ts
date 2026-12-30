// A pretend deployer: which push is built when, what its log says, and which version visitors get. No screen, no clock of its own: tick() is one
// step of time. The rules are kui-deployer's: one build at a time, a newer push of the same app takes the waiting one's place, a version that
// does not answer never gets a visitor, and after going back new pushes wait until they are allowed again.
export type App = 'bakery' | 'books';
export type Kind = 'good' | 'type' | 'silent';
export type Step = 'fetch' | 'install' | 'build' | 'start';
export type Status = 'waiting' | Step | 'ready' | 'failed' | 'canceled' | 'replaced';
export type Line = { id: string; ts: number; severity: 'debug' | 'info' | 'warn' | 'error'; message: string; source?: string };
export type Deployment = { n: number; app: App; change: number; kind: Kind; hash: string; status: Status; at: number; log: Line[]; took: number };
export type World = { now: number; next: number; all: Deployment[]; live: Record<App, number>; held: Record<App, { change: number; kind: Kind } | null>; stopped: Record<App, boolean>; answered: number; lost: number };

export const STEPS: readonly Step[] = ['fetch', 'install', 'build', 'start'];
export const LENGTH: Record<Step, number> = { fetch: 6, install: 14, build: 22, start: 8 };
/** So many live versions one can go back to. */
export const KEPT = 5;
export const NAMES: Record<App, string> = { bakery: 'corner-bakery', books: 'reading-list' };
const PAGES: Record<App, string[]> = { bakery: ['/', '/cakes', '/hours', '/order'], books: ['/', '/shelf', '/book/[id]'] };

const hashOf = (n: number) => ((n * 2654435761) >>> 0).toString(16).padStart(8, '0').slice(0, 7);
export const isBuilding = (d: Deployment) => (STEPS as readonly string[]).includes(d.status);
export const isActive = (d: Deployment) => d.status === 'waiting' || isBuilding(d);
export const get = (w: World, n: number) => w.all.find((d) => d.n === n);

type Entry = [step: Step, at: number, severity: Line['severity'], message: string, source?: string];
/** What a deployment writes, and when. */
export function script(d: Pick<Deployment, 'app' | 'kind' | 'hash' | 'n'>): Entry[] {
  const own = 'deployer', app = NAMES[d.app], good: Entry[] = [
    ['fetch', 0, 'info', `Fetch ${app} at ${d.hash}`, own], ['fetch', 4, 'info', 'Fetch took 2 s', own],
    ['install', 0, 'info', 'Install: npm ci', own], ['install', 5, 'debug', 'npm warn deprecated inflight@1.0.6: this module is not supported'], ['install', 11, 'debug', 'added 412 packages in 21s'], ['install', 13, 'info', 'Install took 21 s', own],
    ['build', 0, 'info', 'Build: npm run build', own], ['build', 2, 'debug', `> ${app}@1.4.0 build`], ['build', 3, 'debug', '> next build'], ['build', 6, 'debug', 'Creating an optimized production build ...'], ['build', 12, 'debug', '✓ Compiled successfully in 9.4s'],
    ...(d.kind === 'type' ? ([['build', 16, 'error', "app/order/page.tsx:18:22  Type error: Property 'price' does not exist on type 'Cake'."], ['build', 17, 'error', 'The build ended with code 1. The live version stays as it is.', own]] as Entry[]) : [
      ...PAGES[d.app].map((page, i): Entry => ['build', 14 + i, 'debug', `○ ${page}`]), ['build', 21, 'info', 'Build took 34 s', own] as Entry,
      ['start', 0, 'info', `Start version ${d.n} beside the live one`, own] as Entry,
      ...(d.kind === 'silent' ? ([['start', 3, 'warn', 'No answer yet from the new version', own], ['start', 5, 'warn', 'No answer yet from the new version', own], ['start', 7, 'error', 'The new version does not answer. No visitor was sent to it.', own]] as Entry[])
        : ([['start', 3, 'debug', '✓ Ready in 412ms'], ['start', 5, 'info', 'The new version answers', own], ['start', 7, 'info', `Visitors now get version ${d.n}`, own]] as Entry[])),
    ]),
  ];
  return good;
}
/** The step a push of this kind ends in, and the tick it ends at. */
const end = (d: Deployment): [Step, number] => (d.kind === 'type' ? ['build', 17] : ['start', LENGTH.start - 1]);

const lines = (d: Deployment, now: number): Line[] => script(d).filter(([step, at]) => step === d.status && at === d.at).map(([, , severity, message, source], i) => ({ id: `${d.n}-${d.log.length + i}`, ts: now, severity, message, ...(source ? { source } : {}) }));

/** Three versions of the bakery and one of the reading list are already there. */
export function start(now: number): World {
  const old = (n: number, app: App, change: number, ago: number): Deployment => ({ n, app, change, kind: 'good', hash: hashOf(n), status: 'ready', at: 0, took: 57 + n, log: script({ n, app, kind: 'good', hash: hashOf(n) }).map(([, , severity, message, source], i) => ({ id: `${n}-${i}`, ts: now - ago + i * 2000, severity, message, ...(source ? { source } : {}) })) });
  return { now, next: 42, all: [old(38, 'bakery', 0, 9e7), old(39, 'books', 0, 7e7), old(40, 'bakery', 1, 5e7), old(41, 'bakery', 2, 9e6)], live: { bakery: 41, books: 39 }, held: { bakery: null, books: null }, stopped: { bakery: false, books: false }, answered: 0, lost: 0 };
}

export function push(w: World, app: App, kind: Kind = 'good', change = 1 + Math.max(...w.all.filter((d) => d.app === app).map((d) => d.change), w.held[app]?.change ?? 0)): World {
  if (w.stopped[app]) return { ...w, held: { ...w.held, [app]: { change, kind } } };
  const all = w.all.map((d) => (d.app === app && d.status === 'waiting' ? { ...d, status: 'replaced' as const } : d));
  return { ...w, next: w.next + 1, all: [...all, { n: w.next, app, change, kind, hash: hashOf(w.next), status: 'waiting', at: 0, log: [], took: 0 }] };
}
export const cancel = (w: World, n: number): World => ({ ...w, all: w.all.map((d) => (d.n === n && isActive(d) ? { ...d, status: 'canceled' as const } : d)) });

/** The versions one can go back to: the last few that were live, without a new build. */
export const kept = (w: World, app: App) => w.all.filter((d) => d.app === app && d.status === 'ready' && d.n !== w.live[app]).slice(-KEPT);
export function goBack(w: World, n: number): World {
  const d = get(w, n);
  if (!d || !kept(w, d.app).includes(d)) return w;
  return { ...w, live: { ...w.live, [d.app]: n }, stopped: { ...w.stopped, [d.app]: true } };
}
/** New pushes are deployed again, and the last one that came meanwhile. */
export function resume(w: World, app: App): World {
  const held = w.held[app], open = { ...w, stopped: { ...w.stopped, [app]: false }, held: { ...w.held, [app]: null } };
  return held ? push(open, app, held.kind, held.change) : open;
}

/** Can this version answer a visitor? */
const answers = (d?: Deployment) => d?.status === 'ready' && d.kind === 'good';

export function tick(w: World, ms = 1000): World {
  const now = w.now + ms, visitors = 3 + (w.now / ms | 0) % 4;
  let { all, live } = w;
  const d = all.find(isBuilding);
  if (!d) {
    const first = all.find((x) => x.status === 'waiting');
    if (first) { const begun: Deployment = { ...first, status: 'fetch', at: 0 }; all = all.map((x) => (x === first ? { ...begun, log: lines(begun, now) } : x)); }
  } else {
    const [last, until] = end(d), took = d.took + 1;
    let next: Deployment;
    if (d.status === last && d.at >= until) {
      next = { ...d, took, status: d.kind === 'good' ? 'ready' : 'failed' };
      if (d.kind === 'good') live = { ...live, [d.app]: d.n };
    } else {
      const step = d.status as Step, over = d.at + 1 >= LENGTH[step], moved: Deployment = { ...d, took, status: over ? STEPS[STEPS.indexOf(step) + 1] : step, at: over ? 0 : d.at + 1 };
      next = { ...moved, log: [...d.log, ...lines(moved, now)] };
    }
    all = all.map((x) => (x === d ? next : x));
  }
  const ok = answers(all.find((x) => x.n === live.bakery));
  return { ...w, now, all, live, answered: w.answered + (ok ? visitors : 0), lost: w.lost + (ok ? 0 : visitors) };
}

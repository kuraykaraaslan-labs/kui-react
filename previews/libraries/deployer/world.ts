// A pretend server with kui-deployer on it: which push is built when, what its log says, and which version visitors get. No screen, no clock of its
// own: tick() is one second of it. The rules are kui-deployer's, none of its code is: one build at a time for all projects, a newer push of the same
// project takes the waiting one's place, a version that does not answer never gets a visitor, going back needs no build, and new pushes wait after it.
import { nextRun } from './cron';

export type Kind = 'good' | 'type' | 'silent';
export type Step = 'fetch' | 'install' | 'build' | 'release' | 'start';
export type Status = 'waiting' | Step | 'ready' | 'failed' | 'canceled' | 'replaced';
export type Trigger = 'push' | 'hand' | 'back' | 'hook';
export type Line = { id: string; ts: number; severity: 'debug' | 'info' | 'warn' | 'error'; message: string; source?: string };
export type Commit = { hash: string; message: string; change: number; kind: Kind };
export type Deployment = Commit & { id: number; n: number; app: string; status: Status; trigger: Trigger; noCache: boolean; step: number; asked: number; began?: number; ended?: number; log: Line[] };
export type AppState = 'never' | 'running' | 'again' | 'stopped' | 'crashed';
export type Settings = { name: string; repo: string; branch: string; folder: string; preset: 'next' | 'node' | 'static' | 'expo'; runs: 'server' | 'files'; install: string; build: string; start: string; worker: string; release: string; health: string; output: string; strategy: 'beside' | 'stop'; auto: boolean; headers: string; redirects: string; showErrors: boolean };
export type Project = Settings & { id: string; state: AppState; live: number | null; head: Commit; paused: boolean; held: boolean; stale: boolean; memory: number; cpu: number; disk: [releases: number, cache: number, data: number]; pages: string[]; lines: Line[]; back: number; access: string };
export type Scope = 'both' | 'build' | 'run';
export type Variable = { id: number; app: string; key: string; value: string; scope: Scope; at: number };
export type Domain = { id: number; app: string; host: string; primary: boolean; state: 'dns' | 'issuing' | 'active'; at: number; until?: number };
export type Database = { id: number; name: string; app?: string; variable?: string; state: 'creating' | 'ready'; at: number; size: number; connections: number; backup?: number; made: number; password: string };
export type Backup = { id: number; db?: number; label: string; at: number; reason: 'nightly' | 'hand' | 'delete'; state: 'running' | 'ready'; size: number; until?: number };
export type RedisKey = { name: string; type: 'string' | 'hash' | 'list' | 'zset'; size: number; ttl: number | null; value: string };
export type Redis = { id: number; name: string; app?: string; variable?: string; state: 'creating' | 'ready'; at: number; max: number; used: number; policy: 'keep' | 'cache'; clients: number; hits: number; ops: number; evicted: number; made: number; password: string; keys: RedisKey[]; queues: { name: string; waiting: number; active: number; delayed: number; failed: number; completed: number }[]; slow: { at: number; ms: number; command: string }[] };
export type Fault = { id: number; app: string; type: string; message: string; stack: string; state: 'open' | 'resolved' | 'ignored'; count: number; crashes: number; first: number; last: number; firstN: number; lastN: number; returned?: number; every: number; times: { at: number; n: number; crash: boolean }[] };
export type Run = { id: number; at: number; hand: boolean; state: 'running' | 'ok' | 'failed'; took: number; output: string };
export type Cron = { id: number; app: string; name: string; target: string; schedule: string; next: number | null; paused: boolean; runs: Run[] };
export type Hook = { id: number; app: string; name: string; used?: number; made: number };
export type Delivery = { id: number; event: Event; at: number; code: number; body: string };
export type Event = 'deployment.ready' | 'deployment.failed' | 'app.crashed' | 'error.new' | 'test';
export type Webhook = { id: number; app?: string; url: string; events: Event[]; on: boolean; secret: string; sent: Delivery[] };
export type Action = 'signedIn' | 'projectAdded' | 'projectChanged' | 'projectDeleted' | 'deployed' | 'canceled' | 'wentBack' | 'resumed' | 'started' | 'stopped' | 'restarted' | 'envChanged' | 'envRemoved' | 'envShown' | 'envExported' | 'domainAdded' | 'domainRemoved' | 'domainPrimary' | 'dbCreated' | 'dbDeleted' | 'dbShown' | 'dbPassword' | 'dbLinked' | 'dbUnlinked' | 'backup' | 'backupDeleted' | 'redisCreated' | 'redisChanged' | 'redisDeleted' | 'redisShown' | 'redisPassword' | 'redisLinked' | 'redisUnlinked' | 'redisValue' | 'cronAdded' | 'cronChanged' | 'cronDeleted' | 'cronRun' | 'hookAdded' | 'hookDeleted' | 'webhookAdded' | 'webhookChanged' | 'webhookDeleted' | 'webhookShown' | 'errorResolved' | 'errorIgnored' | 'errorOpened' | 'passwordSet' | 'passwordRemoved';
export type Entry = { id: number; at: number; action: Action; target: string; detail?: string };
export type Names = { changes: Record<string, string[]>; more: string[]; crons: string[]; hook: string };
export type World = { now: number; next: number; ticks: number; projects: Project[]; all: Deployment[]; env: Variable[]; domains: Domain[]; databases: Database[]; backups: Backup[]; redis: Redis[]; faults: Fault[]; crons: Cron[]; hooks: Hook[]; webhooks: Webhook[]; audit: Entry[]; answered: number; lost: number; names: Names };

export const LENGTH: Record<Step, number> = { fetch: 5, install: 14, build: 22, release: 5, start: 8 };
/** So many live versions one can go back to. */
export const KEPT = 5;
export const MB = 1024 * 1024;
const DAY = 864e5, HOUR = 36e5, MINUTE = 6e4, LINES = 200;
/** What a visitor of the demo watches: the bakery's site. */
export const SHOP = 'bakery';

const hashOf = (n: number) => ((n * 2654435761 + 97) >>> 0).toString(16).padStart(8, '0').slice(0, 7);
const secretOf = (n: number) => hashOf(n) + hashOf(n + 31) + hashOf(n + 77);
export const project = (w: World, id: string) => w.projects.find((p) => p.id === id);
export const get = (w: World, id: number | null) => w.all.find((d) => d.id === id);
export const of = (w: World, app: string) => w.all.filter((d) => d.app === app);
export const latest = (w: World, app: string) => of(w, app).at(-1);
export const isBuilding = (d: Deployment) => d.status in LENGTH;
export const isActive = (d: Deployment) => d.status === 'waiting' || isBuilding(d);
export const stepsOf = (p: Project, d: Pick<Deployment, 'trigger'>): Step[] => (d.trigger === 'back' ? ['start'] : ['fetch', ...(p.install ? ['install' as const] : []), ...(p.build ? ['build' as const] : []), ...(p.release ? ['release' as const] : []), 'start']);
export const hostOf = (w: World, app: string) => { const all = w.domains.filter((d) => d.app === app && d.state === 'active'); return (all.find((d) => d.primary) ?? all[0])?.host; };

const change = (w: World, id: string, part: Partial<Project> | ((p: Project) => Partial<Project>)): World => ({ ...w, projects: w.projects.map((p) => (p.id === id ? { ...p, ...(typeof part === 'function' ? part(p) : part) } : p)) });
const swap = <T extends { id: number }>(all: T[], id: number, part: Partial<T>) => all.map((x) => (x.id === id ? { ...x, ...part } : x));
export const note = (w: World, action: Action, target: string, detail?: string): World => ({ ...w, next: w.next + 1, audit: [{ id: w.next, at: w.now, action, target, detail }, ...w.audit].slice(0, 300) });

type Row = [step: Step, at: number, severity: Line['severity'], message: string, own?: true];
/** What a deployment writes, and when. Own lines are the deployer's, the rest comes from the programs it runs. */
export function script(p: Project, d: Pick<Deployment, 'n' | 'hash' | 'message' | 'kind' | 'trigger' | 'noCache'>, liveN?: number): Row[] {
  const took = (s: Step, name: string): Row => [s, LENGTH[s] - 1, 'info', `${name} took ${LENGTH[s]} s`, true], files = p.runs === 'files', next = p.preset === 'next';
  const start: Row[] = files
    ? [['start', 1, 'info', `Copying the files of ${p.output}`, true], ['start', 7, 'info', 'Visitors now see this version', true]]
    : [...(p.strategy === 'stop' ? [['start', 0, 'info', 'Stopping the running version first', true] as Row] : []), ['start', 1, 'info', `Start: ${p.start}`, true],
      ...(d.kind === 'silent' ? ([['start', 3, 'warn', `No answer yet at ${p.health}`, true], ['start', 5, 'warn', `No answer yet at ${p.health}`, true], ...(p.strategy === 'stop' && liveN ? [['start', 6, 'info', 'Starting the previous version again', true] as Row] : []), ['start', 7, 'error', `The app does not answer at ${p.health}. ${liveN ? `Visitors still see deployment ${liveN}.` : 'It was not put live.'}`, true]] as Row[])
        : ([['start', 3, 'debug', next ? '✓ Ready in 412ms' : 'listening'], ['start', 5, 'info', `The app answers at ${p.health}`, true], ...(p.worker ? [['start', 6, 'info', `Worker: ${p.worker}`, true] as Row] : []), ['start', 7, 'info', 'Visitors now see this version', true]] as Row[]))];
  if (d.trigger === 'back') return [['start', 0, 'info', `Going back to commit ${d.hash}`, true], ...start];
  const name = p.repo.split('/').at(-1)!;
  return [
    ['fetch', 0, 'info', `Fetching ${p.repo}, branch ${p.branch}`, true], ['fetch', 3, 'info', `Commit: ${d.message}`, true], took('fetch', 'Fetching'),
    ...(p.install ? ([['install', 0, 'info', `Install: ${p.install}`, true], ...(d.noCache ? [['install', 0, 'info', 'Building without the cache', true] as Row] : []), ['install', 5, 'warn', 'npm warn deprecated inflight@1.0.6: this module is not supported'], ['install', 11, 'debug', 'added 412 packages in 11s'], took('install', 'Install')] as Row[]) : []),
    ...(p.build ? ([['build', 0, 'info', `Build: ${p.build}`, true], ['build', 2, 'debug', `> ${name}@1.4.0 build`], ['build', 3, 'debug', next ? '> next build' : p.preset === 'expo' ? '> expo export -p web' : '> node build.js'], ...(next ? [['build', 6, 'debug', '  Creating an optimized production build ...'] as Row] : []), ['build', 12, 'debug', '✓ Compiled successfully in 9.4s'],
      ...(d.kind === 'type' ? ([['build', 16, 'error', "app/order/page.tsx:18:22  Type error: Property 'price' does not exist on type 'Cake'."], ['build', 17, 'error', `Build ended with code 1. ${liveN ? `Visitors still see deployment ${liveN}.` : 'Nothing was put live.'}`, true]] as Row[])
        : [...p.pages.slice(0, 6).map((page, i): Row => ['build', 14 + i, 'debug', `○ ${page}`]), took('build', 'Build')])] as Row[]) : []),
    ...(d.kind === 'type' ? [] : [...(p.release ? ([['release', 0, 'info', `Release: ${p.release}`, true], ['release', 3, 'debug', 'No pending migrations to apply.'], took('release', 'Release')] as Row[]) : []), ...start]),
  ];
}
/** The step a deployment ends in, and the second it ends at. */
const end = (p: Project, d: Deployment): [Step, number] => (d.kind === 'type' && d.trigger !== 'back' && p.build ? ['build', 17] : ['start', LENGTH.start - 1]);
const says = (w: World, p: Project, d: Deployment, now: number): Line[] => script(p, d, get(w, p.live)?.n).filter(([step, at]) => step === d.status && at === d.step).map(([, , severity, message, own], i) => ({ id: `${d.id}-${d.log.length + i}`, ts: now, severity, message, ...(own ? { source: 'deployer' } : {}) }));

/* What one does with projects. */
function enqueue(w: World, app: string, commit: Commit, trigger: Trigger, noCache = false): World {
  const n = 1 + Math.max(0, ...of(w, app).map((d) => d.n));
  const all = w.all.map((d) => (d.app === app && d.status === 'waiting' ? { ...d, status: 'replaced' as const, ended: w.now } : d));
  return { ...w, next: w.next + 1, all: [...all, { ...commit, id: w.next, n, app, status: 'waiting', trigger, noCache, step: 0, asked: w.now, log: [] }] };
}
/** A commit arrives at GitHub. */
export function push(w: World, app: string, kind: Kind = 'good'): World {
  const p = project(w, app);
  if (!p) return w;
  const number = p.head.change + 1, all = w.names.changes[app] ?? w.names.more, head: Commit = { hash: hashOf(w.next * 7 + number), message: all[number % all.length], change: number, kind };
  const seen = change({ ...w, next: w.next + 1 }, app, { head, held: p.auto && p.paused });
  return p.auto && !p.paused ? enqueue(seen, app, head, 'push') : seen;
}
export function deploy(w: World, app: string, noCache = false, trigger: Trigger = 'hand'): World {
  const p = project(w, app);
  return p ? note(enqueue(w, app, p.head, trigger, noCache), 'deployed', p.name, p.head.hash) : w;
}
export function cancel(w: World, id: number): World {
  const d = get(w, id);
  return d && isActive(d) ? note({ ...w, all: swap(w.all, id, { status: 'canceled', ended: w.now }) }, 'canceled', project(w, d.app)!.name, `${d.n}`) : w;
}
/** The versions one can go back to: the last few that were live and are not now. */
export const kept = (w: World, app: string) => { const live = get(w, project(w, app)?.live ?? null); return of(w, app).filter((d) => d.status === 'ready' && d.trigger !== 'back' && d.hash !== live?.hash).slice(-KEPT); };
export function goBack(w: World, id: number): World {
  const d = get(w, id);
  if (!d || !kept(w, d.app).includes(d)) return w;
  const { hash, message, change: number, kind } = d;
  return note(change(enqueue(w, d.app, { hash, message, change: number, kind }, 'back'), d.app, { paused: true }), 'wentBack', project(w, d.app)!.name, `${d.n}`);
}
/** Pushes are deployed again, and the last one that came meanwhile at once. */
export function resume(w: World, app: string): World {
  const p = project(w, app);
  if (!p?.paused) return w;
  const open = note(change(w, app, { paused: false, held: false }), 'resumed', p.name);
  return p.held ? enqueue(open, app, p.head, 'push') : open;
}
export function control(w: World, app: string, what: 'start' | 'stop' | 'restart'): World {
  const p = project(w, app);
  if (!p?.live) return w;
  if (what === 'stop') return note(change(w, app, { state: 'stopped', memory: 0, cpu: 0, back: 0 }), 'stopped', p.name);
  return note(change(w, app, { state: 'again', back: p.runs === 'files' ? 1 : 4 }), what === 'start' ? 'started' : 'restarted', p.name);
}
export function saveSettings(w: World, app: string, part: Partial<Settings>): World {
  const p = project(w, app);
  if (!p) return w;
  // Headers and redirects work at once; everything else with the next deployment.
  const later = (Object.keys(part) as (keyof Settings)[]).some((k) => !['name', 'auto', 'headers', 'redirects', 'showErrors', 'health', 'strategy'].includes(k) && part[k] !== p[k]);
  return note(change(w, app, { ...part, stale: p.stale || (later && p.live !== null) }), 'projectChanged', part.name ?? p.name);
}
export const setPassword = (w: World, app: string, name: string): World => note(change(w, app, { access: name }), name ? 'passwordSet' : 'passwordRemoved', project(w, app)!.name);

export const PRESETS: Record<Settings['preset'], Pick<Settings, 'runs' | 'install' | 'build' | 'start' | 'output'>> = {
  next: { runs: 'server', install: 'npm ci', build: 'npm run build', start: 'npm start', output: '' }, node: { runs: 'server', install: 'npm ci', build: 'npm run build', start: 'node dist/server.js', output: '' },
  static: { runs: 'files', install: 'npm ci', build: 'npm run build', start: '', output: 'dist' }, expo: { runs: 'files', install: 'npm ci', build: 'npx expo export -p web', start: '', output: 'dist' },
};
const blank = (repo: string, preset: Settings['preset']): Settings => ({ name: repo.split('/').at(-1)!, repo, branch: 'main', folder: '', preset, worker: '', release: '', health: '/', strategy: 'beside', auto: true, headers: '', redirects: '', showErrors: false, ...PRESETS[preset] });
/** The repositories of the made-up GitHub account, and what the deployer finds in each. */
export const REPOS: { repo: string; preset: Settings['preset']; hidden: boolean; ago: number }[] = [
  { repo: 'pine-street/corner-bakery', preset: 'next', hidden: true, ago: 2 * HOUR }, { repo: 'pine-street/reading-list', preset: 'next', hidden: true, ago: 9 * HOUR }, { repo: 'pine-street/recipe-box', preset: 'next', hidden: true, ago: 20 * HOUR },
  { repo: 'pine-street/tide-clock', preset: 'node', hidden: true, ago: 26 * HOUR }, { repo: 'pine-street/weather-station', preset: 'static', hidden: false, ago: 6 * DAY }, { repo: 'pine-street/trail-club', preset: 'expo', hidden: false, ago: 2 * DAY }, { repo: 'pine-street/chess-puzzles', preset: 'static', hidden: false, ago: 40 * DAY },
];
export const proposal = (repo: string): Settings => blank(repo, REPOS.find((r) => r.repo === repo)?.preset ?? 'next');
export const slugOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^[^a-z]+|-+$/g, '').slice(0, 30);
export function addProject(w: World, id: string, s: Settings): World {
  if (project(w, id)) return w;
  const fresh: Project = { ...s, id, state: 'never', live: null, head: { hash: hashOf(w.next + 400), message: w.names.more[0], change: 0, kind: 'good' }, paused: false, held: false, stale: false, memory: 0, cpu: 0, disk: [0, 0, 0], pages: ['/', '/about'], lines: [], back: 0, access: '' };
  return note({ ...w, projects: [...w.projects, fresh] }, 'projectAdded', s.name);
}
export function removeProject(w: World, id: string): World {
  const p = project(w, id), keep = <T extends { app?: string }>(all: T[]) => all.filter((x) => x.app !== id), free = <T extends { app?: string; variable?: string }>(all: T[]) => all.map((x) => (x.app === id ? { ...x, app: undefined, variable: undefined } : x));
  if (!p) return w;
  return note({ ...w, projects: w.projects.filter((x) => x.id !== id), all: keep(w.all), env: keep(w.env), domains: keep(w.domains), faults: keep(w.faults), crons: keep(w.crons), hooks: keep(w.hooks), webhooks: w.webhooks.filter((x) => x.app !== id), databases: free(w.databases), redis: free(w.redis) }, 'projectDeleted', p.name);
}

/* Variables. */
export function parseEnv(text: string): { key: string; value: string }[] {
  return text.split(/\r?\n/).flatMap((line) => { const m = /^\s*(?:export\s+)?([A-Za-z_]\w*)\s*=\s*(.*?)\s*$/.exec(line); return m ? [{ key: m[1], value: m[2].replace(/^(["'])(.*)\1$/, '$2') }] : []; });
}
export const isKey = (key: string) => /^[A-Za-z_]\w*$/.test(key);
export function setEnv(w: World, app: string, rows: { key: string; value?: string }[], scope: Scope): World {
  let next = w.next, env = w.env;
  for (const { key, value } of rows) {
    const old = env.find((v) => v.app === app && v.key === key);
    env = old ? swap(env, old.id, { ...(value === undefined ? {} : { value }), scope, at: w.now }) : [...env, { id: next++, app, key, value: value ?? '', scope, at: w.now }];
  }
  return note(change({ ...w, env, next }, app, (p) => ({ stale: p.live !== null })), 'envChanged', project(w, app)!.name, rows.map((r) => r.key).join(', '));
}
export function removeEnv(w: World, id: number): World {
  const v = w.env.find((x) => x.id === id);
  return v ? note(change({ ...w, env: w.env.filter((x) => x !== v) }, v.app, (p) => ({ stale: p.live !== null })), 'envRemoved', project(w, v.app)!.name, v.key) : w;
}

/* Domains: first the DNS record, then the certificate, then visitors. */
export const isHost = (host: string) => /^(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/.test(host);
export const addDomain = (w: World, app: string, host: string): World => (w.domains.some((d) => d.host === host) ? w : note({ ...w, next: w.next + 1, domains: [...w.domains, { id: w.next, app, host, primary: !w.domains.some((d) => d.app === app), state: 'dns', at: w.now }] }, 'domainAdded', host));
export function removeDomain(w: World, id: number): World {
  const d = w.domains.find((x) => x.id === id);
  if (!d) return w;
  const rest = w.domains.filter((x) => x !== d), heir = d.primary ? rest.find((x) => x.app === d.app) : undefined;
  return note({ ...w, domains: heir ? swap(rest, heir.id, { primary: true }) : rest }, 'domainRemoved', d.host);
}
export function makePrimary(w: World, id: number): World {
  const d = w.domains.find((x) => x.id === id);
  return d ? note({ ...w, domains: w.domains.map((x) => (x.app === d.app ? { ...x, primary: x === d } : x)) }, 'domainPrimary', d.host) : w;
}

/* Databases and Redis. */
export function createDatabase(w: World, name: string, size = 8 * MB): World {
  return w.databases.some((d) => d.name === name) ? w : note({ ...w, next: w.next + 1, databases: [...w.databases, { id: w.next, name, state: 'creating', at: w.now, size, connections: 0, made: w.now, password: secretOf(w.next) }] }, 'dbCreated', name);
}
export function backUp(w: World, id: number, reason: Backup['reason'] = 'hand'): World {
  const d = w.databases.find((x) => x.id === id);
  return d ? note({ ...w, next: w.next + 1, backups: [{ id: w.next, db: reason === 'delete' ? undefined : id, label: d.name, at: w.now, reason, state: 'running', size: Math.round(d.size / 5), ...(reason === 'hand' ? {} : { until: w.now + (reason === 'delete' ? 30 : 14) * DAY }) }, ...w.backups] }, 'backup', d.name) : w;
}
/** Only while nothing uses it, and never without a last backup. */
export function deleteDatabase(w: World, id: number): World {
  const d = w.databases.find((x) => x.id === id);
  if (!d || d.app) return w;
  const last = backUp(w, id, 'delete');
  return note({ ...last, databases: last.databases.filter((x) => x.id !== id), backups: last.backups.map((b) => (b.db === id ? { ...b, db: undefined } : b)) }, 'dbDeleted', d.name);
}
export const removeBackup = (w: World, id: number): World => note({ ...w, backups: w.backups.filter((b) => b.id !== id) }, 'backupDeleted', w.backups.find((b) => b.id === id)?.label ?? '');
export function createRedis(w: World, name: string, max: number, policy: Redis['policy']): World {
  return w.redis.some((r) => r.name === name) ? w : note({ ...w, next: w.next + 1, redis: [...w.redis, { id: w.next, name, state: 'creating', at: w.now, max, used: 1, policy, clients: 0, hits: 0, ops: 0, evicted: 0, made: w.now, password: secretOf(w.next), keys: [], queues: [], slow: [] }] }, 'redisCreated', name);
}
export const limitRedis = (w: World, id: number, max: number, policy: Redis['policy']): World => note({ ...w, redis: swap(w.redis, id, { max, policy, made: w.now }) }, 'redisChanged', w.redis.find((r) => r.id === id)!.name);
export function deleteRedis(w: World, id: number): World { const r = w.redis.find((x) => x.id === id); return r && !r.app ? note({ ...w, redis: w.redis.filter((x) => x !== r) }, 'redisDeleted', r.name) : w; }
type Store = 'databases' | 'redis';
export const addressOf = (kind: Store, s: Pick<Database, 'name' | 'password'>) => (kind === 'redis' ? `redis://default:${s.password}@127.0.0.1:6380/0` : `postgresql://${s.name}:${s.password}@127.0.0.1:5432/${s.name}`);
const store = (w: World, kind: Store, id: number) => (w[kind] as (Database | Redis)[]).find((x) => x.id === id);
const put = (w: World, kind: Store, id: number, part: Partial<Database & Redis>): World => ({ ...w, [kind]: swap(w[kind] as (Database & Redis)[], id, part) });
/** The project gets the address as a variable. */
export function link(w: World, kind: Store, id: number, app: string, variable: string): World {
  const s = store(w, kind, id);
  if (!s || !project(w, app)) return w;
  return note({ ...setEnv(put(w, kind, id, { app, variable }), app, [{ key: variable, value: addressOf(kind, s) }], 'both'), audit: w.audit }, kind === 'redis' ? 'redisLinked' : 'dbLinked', s.name, project(w, app)!.name);
}
export function unlink(w: World, kind: Store, id: number): World {
  const s = store(w, kind, id), v = s?.app && w.env.find((x) => x.app === s.app && x.key === s.variable);
  if (!s) return w;
  return note({ ...(v ? removeEnv(put(w, kind, id, { app: undefined, variable: undefined }), v.id) : put(w, kind, id, { app: undefined, variable: undefined })), audit: w.audit }, kind === 'redis' ? 'redisUnlinked' : 'dbUnlinked', s.name);
}
export function newPassword(w: World, kind: Store, id: number): World {
  const s = store(w, kind, id);
  if (!s) return w;
  const password = secretOf(w.next), next = put(w, kind, id, { password }), v = w.env.find((x) => x.app === s.app && x.key === s.variable);
  return note(v ? { ...next, env: swap(next.env, v.id, { value: addressOf(kind, { name: s.name, password }), at: w.now }) } : next, kind === 'redis' ? 'redisPassword' : 'dbPassword', s.name);
}

/* Cron jobs, hooks, errors. */
const OUTPUT = { ok: 'HTTP 200\n{"ok":true}', failed: 'HTTP 500\n{"error":"The feed did not answer"}' };
export function runCron(w: World, id: number, hand = true): World {
  const c = w.crons.find((x) => x.id === id);
  if (!c || c.runs[0]?.state === 'running') return w; // never twice at once
  const run: Run = { id: w.next, at: w.now, hand, state: 'running', took: 0, output: '' };
  const next = { ...w, next: w.next + 1, crons: swap(w.crons, id, { runs: [run, ...c.runs].slice(0, 20), next: hand ? c.next : nextRun(c.schedule, w.now) }) };
  return hand ? note(next, 'cronRun', project(w, c.app)!.name, c.name) : next;
}
export function saveCron(w: World, app: string, c: Pick<Cron, 'name' | 'target' | 'schedule'> & { id?: number }): World {
  const base = { name: c.name, target: c.target, schedule: c.schedule, next: nextRun(c.schedule, w.now) }, name = project(w, app)!.name;
  return c.id ? note({ ...w, crons: swap(w.crons, c.id, { ...base, paused: false }) }, 'cronChanged', name, c.name) : note({ ...w, next: w.next + 1, crons: [...w.crons, { ...base, id: w.next, app, paused: false, runs: [] }] }, 'cronAdded', name, c.name);
}
export function pauseCron(w: World, id: number, paused: boolean): World { const c = w.crons.find((x) => x.id === id)!; return note({ ...w, crons: swap(w.crons, id, { paused, next: paused ? null : nextRun(c.schedule, w.now) }) }, 'cronChanged', project(w, c.app)!.name, c.name); }
export function removeCron(w: World, id: number): World { const c = w.crons.find((x) => x.id === id)!; return note({ ...w, crons: w.crons.filter((x) => x !== c) }, 'cronDeleted', project(w, c.app)!.name, c.name); }
export const addHook = (w: World, app: string, name: string): World => note({ ...w, next: w.next + 1, hooks: [...w.hooks, { id: w.next, app, name, made: w.now }] }, 'hookAdded', project(w, app)!.name, name);
export const hookLink = (h: Pick<Hook, 'id'>) => `https://deployer.example.com/api/v1/hooks/deploy/${secretOf(h.id + 9)}`;
export function fireHook(w: World, id: number): World { const h = w.hooks.find((x) => x.id === id); return h ? { ...enqueue(w, h.app, project(w, h.app)!.head, 'hook'), hooks: swap(w.hooks, id, { used: w.now }) } : w; }
export function removeHook(w: World, id: number): World { const h = w.hooks.find((x) => x.id === id)!; return note({ ...w, hooks: w.hooks.filter((x) => x !== h) }, 'hookDeleted', project(w, h.app)!.name, h.name); }
export function saveWebhook(w: World, h: Pick<Webhook, 'url' | 'events' | 'on' | 'app'> & { id?: number }): World {
  return h.id ? note({ ...w, webhooks: swap(w.webhooks, h.id, h) }, 'webhookChanged', h.url) : note({ ...w, next: w.next + 1, webhooks: [...w.webhooks, { ...h, id: w.next, secret: secretOf(w.next), sent: [] }] }, 'webhookAdded', h.url);
}
export function removeWebhook(w: World, id: number): World { const h = w.webhooks.find((x) => x.id === id)!; return note({ ...w, webhooks: w.webhooks.filter((x) => x !== h) }, 'webhookDeleted', h.url); }
export function tell(w: World, event: Event, app?: string, facts: Record<string, unknown> = {}, only?: number): World {
  let next = w.next;
  const webhooks = w.webhooks.map((h) => {
    if (only !== undefined ? h.id !== only : !h.on || !h.events.includes(event) || (h.app && h.app !== app)) return h;
    const id = next++, body = JSON.stringify({ id: `evt_${hashOf(id)}`, event, createdAt: new Date(w.now).toISOString(), ...(app ? { project: project(w, app)?.name } : {}), ...facts }, null, 2);
    return { ...h, sent: [{ id, event, at: w.now, code: 200, body }, ...h.sent].slice(0, 20) };
  });
  return { ...w, next, webhooks };
}
export function setFault(w: World, id: number, state: Fault['state']): World {
  const f = w.faults.find((x) => x.id === id)!;
  return note({ ...w, faults: swap(w.faults, id, { state, returned: undefined }) }, state === 'resolved' ? 'errorResolved' : state === 'ignored' ? 'errorIgnored' : 'errorOpened', project(w, f.app)!.name, f.type);
}

/* Time. */
const wave = (n: number, k: number) => Math.sin(n / k) + Math.sin(n / (k * 2.7) + 1);
const REST: Record<string, [memory: number, cpu: number]> = { bakery: [186, 3], books: [243, 6], tide: [92, 2] };
function request(p: Project, n: number, ticks: number, now: number): Line {
  const roll = (ticks * 7919 + p.id.length * 31) % 97, slow = roll > 90, page = p.pages[roll % p.pages.length].replace('[id]', String(100 + roll));
  return { id: `${p.id}-${ticks}`, ts: now, severity: slow ? 'warn' : 'info', message: `GET ${page} 200 in ${slow ? 900 + roll * 11 : 8 + (roll % 40)}ms${slow ? ' (slow)' : ''}`, source: String(n) };
}
const write = (p: Project, more: Line[]): Line[] => [...p.lines, ...more].slice(-LINES);

export function tick(w: World, ms = 1000): World {
  const now = w.now + ms, ticks = w.ticks + 1, visitors = 3 + (ticks % 4);
  let o: World = { ...w, now, ticks };
  // One build at a time, whoever asked first.
  const d = o.all.find(isBuilding);
  if (!d) {
    const first = o.all.find((x) => x.status === 'waiting');
    if (first) { const p = project(o, first.app)!, begun: Deployment = { ...first, status: stepsOf(p, first)[0], step: 0, began: now }; o = { ...o, all: swap(o.all, first.id, { ...begun, log: says(o, p, begun, now) }) }; }
  } else {
    const p = project(o, d.app)!, [last, until] = end(p, d);
    if (d.status === last && d.step >= until) {
      const good = d.kind === 'good';
      o = { ...o, all: swap(o.all, d.id, { status: good ? 'ready' : 'failed', ended: now }) };
      if (good) o = change(o, p.id, { live: d.id, state: 'running', back: 0, stale: d.trigger === 'back' && p.stale, memory: p.runs === 'files' ? 0 : (REST[p.id]?.[0] ?? 128), cpu: 1, disk: [p.disk[0] + (d.trigger === 'back' ? 0 : 38 * MB), d.trigger === 'back' ? p.disk[1] : Math.max(p.disk[1], 120 * MB), p.disk[2]] });
      o = tell(o, good ? 'deployment.ready' : 'deployment.failed', p.id, { deployment: d.n, commit: d.hash });
    } else {
      const over = d.step + 1 >= LENGTH[d.status as Step], steps = stepsOf(p, d), moved: Deployment = { ...d, status: over ? steps[steps.indexOf(d.status as Step) + 1] : d.status, step: over ? 0 : d.step + 1 };
      o = { ...o, all: swap(o.all, d.id, { ...moved, log: [...d.log, ...says(o, p, moved, now)] }) };
    }
  }
  // Errors come again as long as nobody mends the app; the one of the tide clock ends it.
  for (const f of o.faults) {
    const p = project(o, f.app);
    if (p?.state !== 'running' || ticks % f.every) continue;
    const n = get(o, p.live)!.n, crash = f.crashes > 0, back = f.state === 'resolved';
    o = { ...o, faults: swap(o.faults, f.id, { count: f.count + 1, crashes: f.crashes + (crash ? 1 : 0), last: now, lastN: n, times: [{ at: now, n, crash }, ...f.times].slice(0, 12), ...(back ? { state: 'open' as const, returned: n } : {}) }) };
    o = change(o, p.id, { lines: write(p, f.stack.split('\n').map((message, i) => ({ id: `${f.id}-${ticks}-${i}`, ts: now, severity: 'error' as const, message, source: String(n) }))), ...(crash ? { state: 'again' as const, back: 6, memory: 0, cpu: 0 } : {}) });
    if (crash) o = tell(o, 'app.crashed', p.id, { deployment: n });
  }
  o = { ...o, projects: o.projects.map((p, i) => {
    if (p.state === 'again') return p.back <= 1 ? { ...p, state: 'running', back: 0, memory: p.runs === 'files' ? 0 : (REST[p.id]?.[0] ?? 128) } : { ...p, back: p.back - 1 };
    if (p.state !== 'running' || p.runs === 'files' || !p.live) return p;
    const [memory, cpu] = REST[p.id] ?? [128, 2], n = get(o, p.live)!.n;
    return { ...p, memory: Math.round(memory + 9 * wave(ticks, 17 + i)), cpu: Math.max(0, Math.round(cpu + 2 * wave(ticks, 5 + i))), lines: (ticks + i) % 3 ? p.lines : write(p, [request(p, n, ticks, now)]) };
  }) };
  if (ticks % 2 === 0) o = {
    ...o,
    domains: o.domains.map((x) => (x.state === 'dns' && now - x.at > 40_000 ? { ...x, state: 'issuing', at: now } : x.state === 'issuing' && now - x.at > 12_000 ? { ...x, state: 'active', until: now + 90 * DAY } : x)),
    databases: o.databases.map((x) => (x.state === 'creating' && now - x.at > 6000 ? { ...x, state: 'ready' } : x.app && x.state === 'ready' ? { ...x, connections: project(o, x.app)?.state === 'running' ? 4 + (ticks >> 4) % 3 : 0 } : x)),
    redis: o.redis.map((x, i) => (x.state === 'creating' && now - x.at > 3000 ? { ...x, state: 'ready' } : x.app && x.state === 'ready' ? { ...x, ops: Math.max(1, Math.round(38 + 14 * wave(ticks, 9 + i))), queues: x.queues.map((q, k) => (k || ticks % 14 ? q : { ...q, completed: q.completed + 1 })) } : x)),
    backups: o.backups.map((b) => (b.state === 'running' && now - b.at > 9000 ? { ...b, state: 'ready' } : b)),
    crons: o.crons.map((c) => (c.runs[0]?.state === 'running' && now - c.runs[0].at > 3000 ? { ...c, runs: [{ ...c.runs[0], state: c.runs[0].id % 9 === 8 ? 'failed' as const : 'ok' as const, took: 1400 + (c.runs[0].id * 137) % 1800, output: c.runs[0].id % 9 === 8 ? OUTPUT.failed : OUTPUT.ok }, ...c.runs.slice(1)] } : c)),
  };
  for (const b of o.backups) if (b.state === 'ready' && b.db) { const x = o.databases.find((y) => y.id === b.db); if (x && (x.backup ?? 0) < b.at) o = { ...o, databases: swap(o.databases, x.id, { backup: b.at }) }; }
  for (const c of o.crons) if (!c.paused && c.next !== null && c.next <= now && project(o, c.app)?.state === 'running') o = runCron(o, c.id, false);
  const ok = serves(o, SHOP);
  return { ...o, answered: w.answered + (ok ? visitors : 0), lost: w.lost + (ok ? 0 : visitors) };
}
/** Does a visitor of this project get an answer? A version that is stopped first leaves a gap; one started beside it does not. */
export function serves(w: World, app: string): boolean {
  const p = project(w, app);
  return p?.state === 'running' && !(p.strategy === 'stop' && w.all.some((d) => d.app === app && d.status === 'start'));
}

/* The beginning. */
export function start(now: number, names: Names): World {
  let next = 1;
  const id = () => next++;
  const make = (key: string, preset: Settings['preset'], repo: string, part: Partial<Project>): Project => ({ ...blank(repo, preset), id: key, state: 'running', live: null, head: { hash: '', message: '', change: 0, kind: 'good' }, paused: false, held: false, stale: false, memory: REST[key]?.[0] ?? 0, cpu: REST[key]?.[1] ?? 0, disk: [212 * MB, 340 * MB, 4 * MB], pages: ['/'], lines: [], back: 0, access: '', ...part });
  const projects = [
    make('bakery', 'next', 'pine-street/corner-bakery', { pages: ['/', '/cakes', '/hours', '/order'], disk: [194 * MB, 412 * MB, 36 * MB] }),
    make('books', 'next', 'pine-street/reading-list', { pages: ['/', '/shelf', '/book/[id]', '/api/books'], release: 'npx prisma migrate deploy', worker: 'npm run worker', disk: [251 * MB, 498 * MB, 118 * MB] }),
    make('station', 'static', 'pine-street/weather-station', { pages: ['/', '/build', '/values'], disk: [14 * MB, 96 * MB, 0] }),
    make('tide', 'node', 'pine-street/tide-clock', { pages: ['/api/tide', '/api/harbours', '/health'], health: '/health', start: 'node dist/server.js', strategy: 'stop', disk: [61 * MB, 180 * MB, 9 * MB] }),
    make('trail', 'expo', 'pine-street/trail-club', { pages: ['/', '/map', '/walks'], disk: [48 * MB, 520 * MB, 0], stale: true }),
  ];
  const all: Deployment[] = [];
  const old = (app: string, n: number, number: number, ago: number, kind: Kind = 'good', trigger: Trigger = 'push') => {
    const p = projects.find((x) => x.id === app)!, key = id(), base = { hash: hashOf(key * 7 + number), message: names.changes[app][number], change: number, kind, n, trigger, noCache: false }, rows = script(p, base, get({ all } as World, p.live)?.n), began = now - ago + 2000;
    let t = began; const seen = new Set<Step>(), log = rows.map(([step, at, severity, message, own], i): Line => { if (!seen.has(step)) { if (seen.size) t += LENGTH[[...seen].at(-1)!] * 1000; seen.add(step); } return { id: `${key}-${i}`, ts: t + at * 1000, severity, message, ...(own ? { source: 'deployer' } : {}) }; });
    all.push({ ...base, id: key, app, status: kind === 'good' ? 'ready' : 'failed', step: 0, asked: now - ago, began, ended: log.at(-1)!.ts + 1000, log });
    p.head = { hash: base.hash, message: base.message, change: number, kind }; if (kind === 'good') p.live = key;
  };
  old('station', 8, 0, 6 * DAY); old('bakery', 38, 0, 4 * DAY); old('books', 17, 0, 3 * DAY); old('trail', 5, 0, 2.4 * DAY); old('bakery', 39, 1, 2.2 * DAY); old('trail', 6, 1, 2 * DAY, 'type'); old('tide', 25, 0, 1.6 * DAY); old('books', 18, 1, 1.2 * DAY); old('tide', 26, 1, 1.1 * DAY); old('bakery', 40, 2, 22 * HOUR); old('books', 19, 2, 9 * HOUR); old('bakery', 41, 3, 2 * HOUR);
  const variable = (app: string, key: string, value: string, scope: Scope, ago: number): Variable => ({ id: id(), app, key, value, scope, at: now - ago });
  const db = (name: string, app: string | undefined, size: number, made: number): Database => ({ id: id(), name, app, variable: app && 'DATABASE_URL', state: 'ready', at: now, size, connections: app ? 5 : 0, backup: undefined, made: now - made * DAY, password: secretOf(next) });
  const databases = [db('corner_bakery', 'bakery', 46 * MB, 210), db('reading_list', 'books', 212 * MB, 130), db('sandbox', undefined, 9 * MB, 12)];
  const night = new Date(now); night.setUTCHours(3, 0, 0, 0); if (+night > now) night.setUTCDate(night.getUTCDate() - 1);
  const backups = databases.flatMap((x) => { x.backup = +night; return Array.from({ length: 4 }, (_, i): Backup => ({ id: id(), db: x.id, label: x.name, at: +night - i * DAY, reason: 'nightly', state: 'ready', size: Math.round((x.size * (1 - i * 0.004)) / 5), until: +night + (14 - i) * DAY })); });
  backups.push({ id: id(), label: 'recipe_box', at: now - 11 * DAY, reason: 'delete', state: 'ready', size: 3 * MB, until: now + 19 * DAY });
  const redis: Redis[] = [{ id: id(), name: 'reading-list', app: 'books', variable: 'REDIS_URL', state: 'ready', at: now, max: 256, used: 31, policy: 'keep', clients: 6, hits: 97, ops: 38, evicted: 0, made: now - 41 * DAY, password: secretOf(next),
    keys: [{ name: 'bull:covers:meta', type: 'hash', size: 212, ttl: null, value: '{"opts.maxLenEvents":"10000"}' }, { name: 'bull:mails:completed', type: 'zset', size: 14820, ttl: null, value: '1: 1782\n2: 1783\n3: 1784' }, { name: 'shelf:popular', type: 'list', size: 1240, ttl: 11 * MINUTE, value: '1: "The Lighthouse Keeper"\n2: "Notes on Rain"\n3: "A Short Walk"' }, { name: 'session:7f3a1c', type: 'string', size: 412, ttl: 6 * DAY, value: '{"user":"reader-18","theme":"dark"}' }, { name: 'session:b20e94', type: 'string', size: 398, ttl: 5 * DAY, value: '{"user":"reader-4","theme":"light"}' }],
    queues: [{ name: 'mails', waiting: 0, active: 1, delayed: 3, failed: 0, completed: 1784 }, { name: 'covers', waiting: 2, active: 0, delayed: 0, failed: 1, completed: 326 }], slow: [{ at: now - 5 * HOUR, ms: 34.2, command: 'KEYS session:*' }, { at: now - 2 * DAY, ms: 12.8, command: 'ZRANGE bull:mails:completed 0 -1' }] },
  { id: id(), name: 'page-cache', app: 'bakery', variable: 'CACHE_REDIS_URL', state: 'ready', at: now, max: 64, used: 58, policy: 'cache', clients: 2, hits: 91, ops: 22, evicted: 418, made: now - 9 * DAY, password: secretOf(next), keys: [{ name: 'page:/', type: 'string', size: 18240, ttl: 4 * MINUTE, value: '<!doctype html><html lang="en">…' }, { name: 'page:/cakes', type: 'string', size: 22610, ttl: 2 * MINUTE, value: '<!doctype html><html lang="en">…' }], queues: [], slow: [] }];
  const fault = (app: string, type: string, message: string, at: string[], count: number, crashes: number, since: number, last: number, ns: [number, number], every: number, state: Fault['state'] = 'open'): Fault => ({ id: id(), app, type, message, stack: [`${type}: ${message}`, ...at.map((x) => `    at ${x}`)].join('\n'), state, count, crashes, first: now - since, last: now - last, firstN: ns[0], lastN: ns[1], every, times: Array.from({ length: Math.min(4, count) }, (_, i) => ({ at: now - last - i * 3.1 * HOUR, n: ns[1], crash: crashes > 0 && i === 0 })) });
  const run = (ago: number, state: Run['state'] = 'ok'): Run => ({ id: id(), at: now - ago, hand: false, state, took: 1900, output: state === 'ok' ? OUTPUT.ok : OUTPUT.failed });
  const cron = (app: string, name: string, target: string, schedule: string, runs: Run[], paused = false): Cron => ({ id: id(), app, name, target, schedule, next: paused ? null : nextRun(schedule, now), paused, runs });
  const domain = (app: string, host: string, primary: boolean, days: number): Domain => ({ id: id(), app, host, primary, state: 'active', at: now, until: now + days * DAY });
  const faults = [
    fault('tide', 'TypeError', "Cannot read properties of undefined (reading 'height')", ['nextTide (dist/tide.js:41:27)', 'Server.<anonymous> (dist/server.js:18:16)'], 37, 4, 1.5 * DAY, 2 * HOUR, [25, 26], 240),
    fault('books', 'FetchError', 'The cover server did not answer within 5000 ms', ['getCover (.next/server/chunks/218.js:3:1190)', 'async worker (.next/server/chunks/218.js:9:77)'], 12, 0, 1.1 * DAY, 40 * MINUTE, [18, 19], 110),
    fault('bakery', 'RangeError', 'Invalid time zone specified: Europe/Bakery', ['hoursOf (.next/server/app/hours/page.js:1:884)'], 3, 0, 2.1 * DAY, 30 * HOUR, [39, 39], Infinity, 'resolved'),
  ];
  for (const p of projects) if (p.runs === 'server') { const n = all.find((x) => x.id === p.live)!.n; p.lines = Array.from({ length: 24 }, (_, i) => request(p, n, -24 + i + 1000, now - (24 - i) * 3000)).map((l, i) => ({ ...l, id: `${p.id}-old-${i}` })); }
  const bakeryAddress = addressOf('databases', databases[0]);
  const w: World = {
    now, next, ticks: 0, projects, all, names, databases, backups, redis, faults, answered: 0, lost: 0,
    env: [variable('bakery', 'DATABASE_URL', bakeryAddress, 'both', 210 * DAY), variable('bakery', 'CACHE_REDIS_URL', addressOf('redis', redis[1]), 'both', 9 * DAY), variable('bakery', 'NEXT_PUBLIC_SITE_NAME', 'Corner bakery', 'build', 90 * DAY), variable('bakery', 'ORDER_MAIL', 'orders@example.com', 'run', 34 * DAY), variable('books', 'DATABASE_URL', addressOf('databases', databases[1]), 'both', 130 * DAY), variable('books', 'REDIS_URL', addressOf('redis', redis[0]), 'both', 41 * DAY), variable('books', 'CRON_SECRET', secretOf(5), 'run', 60 * DAY), variable('tide', 'HARBOUR', 'north', 'run', 20 * DAY), variable('trail', 'EXPO_PUBLIC_MAP_STYLE', 'outdoor', 'build', 3 * HOUR)],
    domains: [domain('bakery', 'bakery.example.com', true, 71), domain('bakery', 'www.bakery.example.com', false, 71), domain('books', 'books.example.com', true, 48), domain('station', 'station.example.org', true, 83), domain('tide', 'tide.example.net', true, 62), domain('trail', 'trail.example.org', true, 35)],
    crons: [cron('books', names.crons[0], '/api/cron/digest', '0 7 * * 1', [run(3 * DAY)]), cron('books', names.crons[1], '/api/cron/covers', '*/5 * * * *', [run(4 * MINUTE), run(9 * MINUTE), run(14 * MINUTE, 'failed'), run(19 * MINUTE)]), cron('bakery', names.crons[2], 'npm run close-orders', '0 19 * * *', [run(16 * HOUR)]), cron('tide', names.crons[3], '/api/cron/tables', '30 2 1 * *', [], true)],
    hooks: [{ id: id(), app: 'bakery', name: names.hook, used: now - 2 * DAY, made: now - 60 * DAY }],
    webhooks: [{ id: id(), url: 'https://chat.example.com/hooks/deploys', events: ['deployment.failed', 'app.crashed', 'error.new'], on: true, secret: secretOf(12), sent: [] }],
    audit: [],
  };
  const past: [number, Action, string, string?][] = [[2 * HOUR, 'signedIn', 'owner@example.com'], [3 * HOUR, 'envChanged', 'trail-club', 'EXPO_PUBLIC_MAP_STYLE'], [9 * HOUR, 'deployed', 'reading-list'], [30 * HOUR, 'errorResolved', 'corner-bakery', 'RangeError'], [2 * DAY, 'domainAdded', 'trail.example.org'], [9 * DAY, 'redisCreated', 'page-cache'], [11 * DAY, 'dbDeleted', 'recipe_box']];
  w.audit = past.map(([ago, action, target, detail]) => ({ id: id(), at: now - ago, action, target, detail }));
  return { ...w, next };
}

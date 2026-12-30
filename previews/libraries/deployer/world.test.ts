import { describe, expect, it } from 'vitest';
import { nextRun, parse } from './cron';
import * as v from './world';
import type { World } from './world';

const more = Array.from({ length: 12 }, (_, i) => `Change ${i}`);
const NOW = Date.UTC(2026, 11, 30, 12, 1);
const start = () => v.start(NOW, { changes: { bakery: more, books: more, station: more, tide: more, trail: more }, more, crons: ['Digest', 'Covers', 'Orders', 'Tables'], hook: 'Editor' });
const run = (w: World, n = 60) => { for (let i = 0; i < n; i++) { w = v.tick(w); expect(w.all.filter(v.isBuilding).length).toBeLessThan(2); } return w; };
const nth = (w: World, app: string, n: number) => v.of(w, app).find((d) => d.n === n)!;
const live = (w: World, app = 'bakery') => v.get(w, v.project(w, app)!.live)!.n;

describe('deployments', () => {
  it('takes a push live, and says so in its log', () => {
    const w = run(v.push(start(), 'bakery')), d = nth(w, 'bakery', 42);
    expect(d.status).toBe('ready'); expect(live(w)).toBe(42);
    expect(d.log.at(-1)!.message).toBe('Visitors now see this version');
    expect(new Set(d.log.map((l) => l.id)).size).toBe(d.log.length);
    expect(d.ended! - d.began!).toBe((v.LENGTH.fetch + v.LENGTH.install + v.LENGTH.build + v.LENGTH.start) * 1000);
  });
  it('builds one at a time for all projects, and writes only the steps a project has', () => {
    let w = v.push(v.push(start(), 'bakery'), 'books');
    w = run(w, 30); expect(nth(w, 'books', 20).status).toBe('waiting');
    w = run(w, 90); expect([live(w), live(w, 'books')]).toEqual([42, 20]);
    expect(nth(w, 'books', 20).log.some((l) => l.message.startsWith('Release:'))).toBe(true);
    expect(nth(w, 'bakery', 42).log.some((l) => l.message.startsWith('Release:'))).toBe(false);
  });
  it('lets a newer push take the place of a waiting one of the same project only', () => {
    let w = v.tick(v.push(start(), 'bakery'));
    w = v.push(v.push(v.push(w, 'books'), 'bakery'), 'bakery');
    expect([nth(w, 'bakery', 42), nth(w, 'books', 20), nth(w, 'bakery', 43), nth(w, 'bakery', 44)].map((d) => d.status)).toEqual(['fetch', 'waiting', 'replaced', 'waiting']);
  });
  it.each(['type', 'silent'] as const)('never sends a visitor to a broken version (%s)', (kind) => {
    const w = run(v.push(start(), 'bakery', kind), 80), d = nth(w, 'bakery', 42);
    expect(d.status).toBe('failed'); expect(live(w)).toBe(41); expect(w.lost).toBe(0); expect(w.answered).toBeGreaterThan(200);
    expect(d.log.at(-1)!).toMatchObject({ severity: 'error', message: expect.stringContaining('Visitors still see deployment 41') });
  });
  it('leaves a gap only when the running version is stopped first', () => {
    const w = run(v.push(v.saveSettings(start(), 'bakery', { strategy: 'stop' }), 'bakery'));
    expect(live(w)).toBe(42); expect(w.lost).toBeGreaterThan(0);
  });
  it('goes back without a build, keeps new pushes waiting, and deploys the last of them afterwards', () => {
    let w = run(v.goBack(start(), nth(start(), 'bakery', 40).id), 12);
    const back = nth(w, 'bakery', 42);
    expect(back).toMatchObject({ trigger: 'back', status: 'ready', hash: nth(w, 'bakery', 40).hash }); expect(live(w)).toBe(42);
    expect(back.log.some((l) => l.message.startsWith('Build:'))).toBe(false);
    w = run(v.push(v.push(w, 'bakery'), 'bakery'));
    expect(live(w)).toBe(42); expect(v.latest(w, 'bakery')!.n).toBe(42);
    w = run(v.resume(w, 'bakery'));
    expect(live(w)).toBe(43); expect(nth(w, 'bakery', 43).change).toBe(5);
  });
  it('goes back only to versions that were live, and only to the last few', () => {
    let w = run(v.push(start(), 'bakery', 'type'), 80);
    expect(v.goBack(w, nth(w, 'bakery', 42).id)).toBe(w);
    for (let i = 0; i < 6; i++) w = run(v.push(w, 'bakery'));
    expect(v.kept(w, 'bakery')).toHaveLength(v.KEPT); expect(v.goBack(w, nth(w, 'bakery', 38).id)).toBe(w);
  });
  it('stops a build when asked, and goes on with the next', () => {
    const begun = v.tick(v.push(v.push(start(), 'bakery'), 'books')), w = run(v.cancel(begun, nth(begun, 'bakery', 42).id), 70);
    expect(nth(w, 'bakery', 42).status).toBe('canceled'); expect([live(w), live(w, 'books')]).toEqual([41, 20]);
  });
  it('only notices a push when pushes are not deployed, and deploys it by hand', () => {
    let w = v.push(v.saveSettings(start(), 'bakery', { auto: false }), 'bakery');
    expect(v.latest(w, 'bakery')!.n).toBe(41); expect(v.project(w, 'bakery')!.head.change).toBe(4);
    w = run(v.deploy(w, 'bakery')); expect(nth(w, 'bakery', 42)).toMatchObject({ trigger: 'hand', change: 4, status: 'ready' });
  });
});

describe('the running app', () => {
  it('loses visits while it is stopped, and not afterwards', () => {
    let w = run(v.control(start(), 'bakery', 'stop'), 5); const { lost } = w;
    expect(lost).toBeGreaterThan(0); expect(v.project(w, 'bakery')!.memory).toBe(0);
    w = run(v.control(w, 'bakery', 'start'), 6); const { lost: later } = w;
    expect(v.project(w, 'bakery')!.state).toBe('running'); expect(run(w, 5).lost).toBe(later);
  });
  it('comes back by itself after a crash, and opens an error that was marked as resolved', () => {
    let w = start(); const tide = w.faults[0];
    w = run(v.setFault(w, tide.id, 'resolved'), 240);
    expect(w.faults[0]).toMatchObject({ state: 'open', returned: 26, count: tide.count + 1, crashes: tide.crashes + 1 }); expect(v.project(w, 'tide')!.state).toBe('again');
    expect(w.webhooks[0].sent[0].event).toBe('app.crashed');
    expect(v.project(run(w, 8), 'tide')!.state).toBe('running');
  });
  it('asks for a new deployment after a change of the variables, and forgets it after one', () => {
    let w = v.setEnv(start(), 'bakery', [{ key: 'A', value: '1' }, { key: 'A', value: '2' }], 'run');
    expect(w.env.filter((x) => x.key === 'A').map((x) => x.value)).toEqual(['2']); expect(v.project(w, 'bakery')!.stale).toBe(true);
    w = run(v.deploy(w, 'bakery')); expect(v.project(w, 'bakery')!.stale).toBe(false);
  });
  it('adds a project that is live only after its first deployment', () => {
    let w = v.addProject(start(), 'recipe-box', v.proposal('pine-street/recipe-box'));
    expect(v.project(w, 'recipe-box')!.state).toBe('never');
    w = run(v.deploy(w, 'recipe-box')); expect([live(w, 'recipe-box'), v.project(w, 'recipe-box')!.state]).toEqual([1, 'running']);
    w = v.removeProject(w, 'recipe-box'); expect(v.of(w, 'recipe-box')).toEqual([]);
  });
});

describe('what an app needs', () => {
  it('waits for DNS, then for the certificate', () => {
    const w = v.addDomain(start(), 'bakery', 'cakes.example.org'), state = (x: World) => x.domains.at(-1)!.state;
    expect([state(w), state(run(w, 45)), state(run(w, 60))]).toEqual(['dns', 'issuing', 'active']);
    expect(w.domains.at(-1)!.primary).toBe(false); expect(v.addDomain(w, 'books', 'cakes.example.org')).toBe(w);
    const primary = w.domains.find((d) => d.host === 'bakery.example.com')!;
    expect(v.removeDomain(w, primary.id).domains.find((d) => d.host === 'www.bakery.example.com')!.primary).toBe(true);
    expect(['a.example.com', 'example', '-a.com', 'a b.com'].map(v.isHost)).toEqual([true, false, false, false]);
  });
  it('does not delete a database that is in use, and backs up one that is not', () => {
    const w = start(), [mine] = w.databases;
    expect(v.deleteDatabase(w, mine.id)).toBe(w);
    const gone = v.deleteDatabase(v.unlink(w, 'databases', mine.id), mine.id);
    expect(gone.databases.some((d) => d.id === mine.id)).toBe(false); expect(gone.env.some((x) => x.app === 'bakery' && x.key === 'DATABASE_URL')).toBe(false);
    expect(gone.backups[0]).toMatchObject({ label: 'corner_bakery', reason: 'delete' });
    expect(run(gone, 12).backups[0].state).toBe('ready');
  });
  it('puts a new password into the variable of the linked project', () => {
    const w = start(), [mine] = w.databases, after = v.newPassword(w, 'databases', mine.id), value = (x: World) => x.env.find((e) => e.app === 'bakery' && e.key === 'DATABASE_URL')!.value;
    expect(value(after)).not.toBe(value(w)); expect(value(after)).toBe(v.addressOf('databases', after.databases[0]));
  });
  it('reads a .env text', () => {
    expect(v.parseEnv('# note\nexport A="one two"\nB=3\n\nnot this')).toEqual([{ key: 'A', value: 'one two' }, { key: 'B', value: '3' }]);
  });
  it('runs a cron job when it is due, and never twice at once', () => {
    let w = start(); const covers = w.crons[1], before = covers.runs[0].id;
    expect(covers.next).toBe(NOW + 4 * 60_000);
    w = v.runCron(w, covers.id); expect(v.runCron(w, covers.id)).toBe(w);
    w = run(w, 245); expect(w.crons[1].runs[1].hand).toBe(true); expect(w.crons[1].runs[0].id).toBeGreaterThan(before); expect(w.crons[1].next).toBe(NOW + 9 * 60_000);
  });
});

describe('cron lines', () => {
  it('finds the next minute', () => {
    const at = (line: string) => { const t = nextRun(line, NOW); return t && new Date(t).toISOString().slice(0, 16); };
    expect(at('*/15 * * * *')).toBe('2026-12-30T12:15'); expect(at('0 7 * * 1')).toBe('2027-01-04T07:00'); expect(at('30 2 1 * *')).toBe('2027-01-01T02:30');
    expect(at('0 0 13 * 5')).toBe('2027-01-01T00:00'); expect(at('0 0 29 2 *')).toBe('2028-02-29T00:00'); expect(at('0 0 30 2 *')).toBe(null);
    expect(['* * * *', '60 * * * *', 'a * * * *', '5-1 * * * *', '*/0 * * * *'].map(parse)).toEqual([null, null, null, null, null]);
  });
});

// The made-up building site of the Gantt demo: a timber cabin. Pure: no React, no DOM, no library. A task has a length in working days and
// what it waits for; `schedule` finds the dates, so a delay moves everything that hangs on it and nothing else.
import type { Lang } from './words';

export const DAY = 86400000;
export type Role = 'architect' | 'ground' | 'timber' | 'second' | 'pipes' | 'finish';
export type Step = { id: string; group: string; days: number; after: string[]; role: Role };
export type Task = { id: string; name: string; start: Date; end: Date; progress: number; owner?: string; parentId?: string; isGroup?: boolean; isMilestone?: boolean };
export type Link = { id: string; from: string; to: string; type: 'FS' };
/** What the visitor changed: a longer or shorter step, a step that may not start before a day, and links drawn by hand. */
export type Change = { days: Record<string, number>; notBefore: Record<string, Date>; progress: Record<string, number>; links: Link[]; secondCrew: boolean };
export const NO_CHANGE: Change = { days: {}, notBefore: {}, progress: {}, links: [], secondCrew: false };

export const STEPS: readonly Step[] = [
  { id: 'permit', group: 'prepare', days: 10, after: [], role: 'architect' },
  { id: 'clearing', group: 'prepare', days: 3, after: [], role: 'ground' },
  { id: 'base', group: 'shell', days: 6, after: ['permit', 'clearing'], role: 'ground' },
  { id: 'frame', group: 'shell', days: 8, after: ['base'], role: 'timber' },
  { id: 'roof', group: 'shell', days: 5, after: ['frame'], role: 'timber' },
  { id: 'windows', group: 'shell', days: 3, after: ['frame'], role: 'timber' },
  { id: 'pipes', group: 'inside', days: 7, after: ['roof'], role: 'pipes' },
  { id: 'floors', group: 'inside', days: 6, after: ['pipes', 'windows'], role: 'finish' },
  { id: 'terrace', group: 'inside', days: 4, after: ['roof'], role: 'ground' },
];
export const GROUPS = ['prepare', 'shell', 'inside'] as const;
export const END = 'handover';

const works = (d: Date) => d.getDay() !== 0 && d.getDay() !== 6;
export const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const plus = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
/** The day itself, or the next one on which the site works. */
export function workday(d: Date): Date { let x = midnight(d); while (!works(x)) x = plus(x, 1); return x; }
/** The morning after `n` working days from `start`: where the step's bar ends. */
export function after(start: Date, n: number): Date { let x = workday(start); for (let left = n - 1; left > 0; ) { x = plus(x, 1); if (works(x)) left--; } return plus(x, 1); }
/** Working days between two mornings. */
export function workdays(from: Date, to: Date): number { let n = 0; for (let x = midnight(from); x < to; x = plus(x, 1)) if (works(x)) n++; return n; }
/** The site began on the Monday three weeks ago, so there is always something done and something to come. */
export function siteStart(today: Date): Date { const d = midnight(today); return plus(d, -((d.getDay() + 6) % 7) - 21); }

const linksOf = (change: Change): Link[] => [...STEPS.flatMap((s) => s.after.map((from): Link => ({ id: `${from}-${s.id}`, from, to: s.id, type: 'FS' }))), { id: `floors-${END}`, from: 'floors', to: END, type: 'FS' }, { id: `terrace-${END}`, from: 'terrace', to: END, type: 'FS' }, ...change.links];

/** Would this link make the plan wait for itself? */
export function loops(change: Change, from: string, to: string): boolean {
  const next = new Map<string, string[]>();
  for (const l of linksOf(change)) next.set(l.from, [...(next.get(l.from) ?? []), l.to]);
  const seen = new Set<string>(), todo = [to];
  while (todo.length) { const id = todo.pop()!; if (id === from) return true; if (!seen.has(id)) { seen.add(id); todo.push(...(next.get(id) ?? [])); } }
  return false;
}

export type Names = { steps: Record<string, string>; roles: Record<Role, string> };
/** The whole plan with its dates. A step starts when all it waits for is done, or later if it was told to. */
export function schedule(today: Date, change: Change, names: Names): { tasks: Task[]; links: Link[]; end: Date } {
  const first = siteStart(today), links = linksOf(change);
  const done = new Map<string, { start: Date; end: Date }>();
  const place = (id: string): { start: Date; end: Date } => {
    const have = done.get(id);
    if (have) return have;
    const waits = links.filter((l) => l.to === id).map((l) => place(l.from).end);
    const own = change.notBefore[id];
    const start = new Date(Math.max(first.getTime(), own?.getTime() ?? 0, ...waits.map(Number)));
    const step = STEPS.find((s) => s.id === id);
    const at = step ? { start: workday(start), end: after(start, change.days[id] ?? step.days) } : { start, end: start };
    done.set(id, at);
    return at;
  };
  const now = midnight(today);
  const progress = (id: string, start: Date, end: Date) => change.progress[id] ?? (now >= end ? 100 : now <= start ? 0 : Math.round((100 * workdays(start, now)) / Math.max(1, workdays(start, end))));
  const tasks: Task[] = [];
  for (const g of GROUPS) {
    const rows = STEPS.filter((s) => s.group === g).map((s): Task => {
      const { start, end } = place(s.id);
      return { id: s.id, name: names.steps[s.id], start, end, progress: progress(s.id, start, end), owner: names.roles[s.id === 'windows' && change.secondCrew ? 'second' : s.role], parentId: g };
    });
    const start = new Date(Math.min(...rows.map((r) => +r.start))), end = new Date(Math.max(...rows.map((r) => +r.end)));
    const days = rows.map((r) => workdays(r.start, r.end));
    tasks.push({ id: g, name: names.steps[g], start, end, isGroup: true, progress: Math.round(rows.reduce((sum, r, i) => sum + r.progress * days[i], 0) / days.reduce((a, b) => a + b, 0)) }, ...rows);
  }
  const end = place(END).end;
  tasks.push({ id: END, name: names.steps[END], start: end, end, isMilestone: true, progress: now >= end ? 100 : 0 });
  return { tasks, links, end };
}

/** Steps of one crew that run at the same time. */
export function clashes(tasks: Task[]): string[][] {
  const rows = tasks.filter((t) => t.owner && !t.isGroup && !t.isMilestone), out: string[][] = [];
  rows.forEach((a, i) => rows.slice(i + 1).forEach((b) => { if (a.owner === b.owner && a.start < b.end && b.start < a.end) out.push([a.id, b.id]); }));
  return out;
}
/** What the visitor's drag means: a new length, or a day before which the step may not start. */
export function dragged(change: Change, before: Task, now: Task): Change {
  if ((now.progress ?? 0) !== before.progress) return { ...change, progress: { ...change.progress, [now.id]: now.progress } };
  const days = Math.max(1, workdays(now.start, now.end)), had = workdays(before.start, before.end);
  const moved = +now.start !== +before.start;
  return { ...change, days: days === had ? change.days : { ...change.days, [now.id]: days }, notBefore: moved ? { ...change.notBefore, [now.id]: workday(now.start) } : change.notBefore };
}
export const dateOf = (d: Date, lang: Lang) => new Intl.DateTimeFormat(lang === 'tr' ? 'tr-TR' : 'en-GB', { day: 'numeric', month: 'long' }).format(d);

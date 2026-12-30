// The sealed record: each day's lines and the seal of the day before, and what counting again finds.
import type { City } from './world';

/* Each day is sealed with SHA-256 over its lines and the seal of the day before; the newest seal is also kept elsewhere. */
export type Entry = { time: string; who: string; what: 'in' | 'out' | 'denied'; city: City };
export type Trick = 'none' | 'line' | 'seal' | 'all';
export const DAYS: readonly Entry[][] = [
  [{ time: '08:02', who: 'ada', what: 'in', city: 'vienna' }, { time: '08:40', who: 'tomas', what: 'in', city: 'prague' }, { time: '17:31', who: 'ada', what: 'out', city: 'vienna' }],
  [{ time: '07:55', who: 'jonas', what: 'in', city: 'berlin' }, { time: '11:14', who: 'sam', what: 'in', city: 'lisbon' }, { time: '18:06', who: 'jonas', what: 'out', city: 'berlin' }],
  [{ time: '08:11', who: 'mira', what: 'in', city: 'porto' }, { time: '23:47', who: 'tomas', what: 'in', city: 'prague' }, { time: '23:58', who: 'tomas', what: 'out', city: 'prague' }],
  [{ time: '08:20', who: 'lena', what: 'in', city: 'oslo' }, { time: '09:03', who: 'lost', what: 'denied', city: 'berlin' }, { time: '16:45', who: 'lena', what: 'out', city: 'oslo' }],
  [{ time: '07:49', who: 'ada', what: 'in', city: 'vienna' }, { time: '08:15', who: 'mira', what: 'in', city: 'porto' }, { time: '17:20', who: 'mira', what: 'out', city: 'porto' }],
];
/** The line somebody would like to be different: a visit shortly before midnight. */
export const CHANGED = { day: 2, line: 1, time: '09:47' };
export async function seal(before: string, day: readonly Entry[]): Promise<string> {
  const text = [before, ...day.map((e) => `${e.time} ${e.who} ${e.what} ${e.city}`)].join('\n'), sum = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(sum)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
async function chain(days: readonly Entry[][]): Promise<string[]> { const out: string[] = []; for (const day of days) out.push(await seal(out.at(-1) ?? '', day)); return out; }
export type Archive = { days: Entry[][]; seals: string[]; elsewhere: string };
/** The archive after somebody has been at it: a line changed, its day sealed again as well, or every day after it too. */
export async function archive(trick: Trick): Promise<Archive> {
  const real = await chain(DAYS), elsewhere = real.at(-1)!;
  if (trick === 'none') return { days: DAYS.map((d) => [...d]), seals: real, elsewhere };
  const days = DAYS.map((d, i) => d.map((e, j) => (i === CHANGED.day && j === CHANGED.line ? { ...e, time: CHANGED.time } : e)));
  if (trick === 'all') return { days, seals: await chain(days), elsewhere };
  return { days, elsewhere, seals: trick === 'line' ? real : await Promise.all(real.map((s, i) => (i === CHANGED.day ? seal(real[i - 1], days[i]) : s))) };
}
/** Counts again: which days fit their seal, and whether the newest seal is the one kept elsewhere. */
export async function check(a: Archive): Promise<{ days: boolean[]; elsewhere: boolean }> {
  return { days: await Promise.all(a.days.map(async (d, i) => (await seal(a.seals[i - 1] ?? '', d)) === a.seals[i])), elsewhere: a.seals.at(-1) === a.elsewhere };
}

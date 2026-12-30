// The five fields of a cron line: minute, hour, day of the month, month, day of the week. UTC, as the demo's jobs are.
const RANGES = [[0, 59], [0, 23], [1, 31], [1, 12], [0, 6]] as const;
type Fields = [Set<number>, Set<number>, Set<number>, Set<number>, Set<number>];

function field(text: string, [low, high]: readonly [number, number]): Set<number> | null {
  const all = new Set<number>();
  for (const part of text.split(',')) {
    const m = /^(?:\*|(\d+)(?:-(\d+))?)(?:\/(\d+))?$/.exec(part);
    if (!m) return null;
    const from = m[1] ? +m[1] : low, to = m[2] ? +m[2] : m[1] && !m[3] ? from : high, by = m[3] ? +m[3] : 1;
    if (from < low || to > high || from > to || by < 1) return null;
    for (let i = from; i <= to; i += by) all.add(i);
  }
  return all;
}
export function parse(line: string): Fields | null {
  const parts = line.trim().split(/\s+/);
  if (parts.length !== 5) return null;
  const all = parts.map((p, i) => field(p, RANGES[i]));
  return all.every(Boolean) ? (all as Fields) : null;
}
/** The first minute after `from` that the line names; null for a line that never comes, like 30 February. */
export function nextRun(line: string, from: number): number | null {
  const f = parse(line);
  if (!f) return null;
  const [minutes, hours, days, months, weekdays] = f, [, , d, , wd] = line.trim().split(/\s+/);
  const begin = new Date(from), day = Date.UTC(begin.getUTCFullYear(), begin.getUTCMonth(), begin.getUTCDate());
  for (let i = 0; i < 366 * 4; i++) {
    const at = new Date(day + i * 864e5), inMonth = days.has(at.getUTCDate()), inWeek = weekdays.has(at.getUTCDay());
    // Both days given: either is enough, as in every cron.
    if (!months.has(at.getUTCMonth() + 1) || !(d !== '*' && wd !== '*' ? inMonth || inWeek : inMonth && inWeek)) continue;
    for (const h of hours) for (const m of minutes) { const t = +at + h * 36e5 + m * 6e4; if (t > from) return t; }
  }
  return null;
}

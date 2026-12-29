// The made-up week of the calendar demo: a small design studio with three rooms. Pure: no React, no DOM, no library. Every date is counted
// from this week's Monday, so the week is never empty.
export type Room = 'studio' | 'meeting' | 'workshop';
export type Book = 'team' | 'clients' | 'build';
export type Entry = { id: string; title: string; start: Date; end: Date; allDay?: boolean; calendarId?: string; resourceId?: string; rrule?: string; description?: string };
export const ROOMS: readonly Room[] = ['studio', 'meeting', 'workshop'];
export const BOOKS: readonly { id: Book; color: 'primary' | 'success' | 'warning' }[] = [{ id: 'team', color: 'primary' }, { id: 'clients', color: 'success' }, { id: 'build', color: 'warning' }];

export const monday = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));

type Row = [key: string, day: number, from: number, to: number, book: Book, room?: Room, rule?: string];
// Hours as numbers, 9.5 is half past nine. The standup repeats on working days, the sprint every second week.
const ROWS: readonly Row[] = [
  ['standup', 0, 9, 9.5, 'team', 'studio', 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR'],
  ['sprint', 0, 10, 11.5, 'team', 'meeting', 'FREQ=WEEKLY;INTERVAL=2;BYDAY=MO'],
  ['brief', 0, 14, 15, 'clients', 'meeting'],
  ['model', 1, 10, 13, 'build', 'workshop'],
  ['review', 1, 14, 15.5, 'team', 'studio'],
  ['pitch', 2, 11, 12, 'clients', 'meeting'],
  ['colour', 2, 11.5, 12.5, 'team', 'meeting'],
  ['print', 2, 14, 17, 'build', 'workshop'],
  ['call', 3, 10, 10.5, 'clients'],
  ['paint', 3, 13, 16, 'build', 'workshop'],
  ['handover', 4, 11, 12, 'clients', 'meeting'],
  ['retro', 4, 15, 16, 'team', 'studio', 'FREQ=WEEKLY;BYDAY=FR'],
];
export function week(today: Date, names: Record<string, string>): Entry[] {
  const first = monday(today);
  const at = (day: number, h: number) => new Date(first.getFullYear(), first.getMonth(), first.getDate() + day, Math.floor(h), Math.round((h % 1) * 60));
  // Repeating ones began four weeks ago, so last week shows them too.
  const back = (rule?: string) => (rule ? -28 : 0);
  return [
    ...ROWS.map(([key, day, from, to, book, room, rule]): Entry => ({ id: key, title: names[key], start: at(day + back(rule), from), end: at(day + back(rule), to), calendarId: book, resourceId: room, rrule: rule })),
    { id: 'fair', title: names.fair, start: at(8, 0), end: at(10, 0), allDay: true, calendarId: 'clients' },
  ];
}
/** Two bookings of one room at the same time, outside the repeating ones (these are laid out so that they never meet). */
export function doubles(entries: Entry[]): [Entry, Entry][] {
  const rows = entries.filter((e) => e.resourceId && !e.rrule && !e.allDay), out: [Entry, Entry][] = [];
  rows.forEach((a, i) => rows.slice(i + 1).forEach((b) => { if (a.resourceId === b.resourceId && a.start < b.end && b.start < a.end) out.push([a, b]); }));
  return out;
}
/** The first free hour of the room on that day, between nine and six. */
export function freeHour(entries: Entry[], entry: Entry): Date | undefined {
  const long = +entry.end - +entry.start, day = new Date(entry.start.getFullYear(), entry.start.getMonth(), entry.start.getDate());
  for (let half = 18; half < 36; half++) {
    const start = new Date(day.getFullYear(), day.getMonth(), day.getDate(), Math.floor(half / 2), (half % 2) * 30), end = new Date(+start + long);
    if (end.getHours() * 60 + end.getMinutes() > 18 * 60 || end.getDate() !== start.getDate()) return undefined;
    if (!entries.some((e) => e.id !== entry.id && e.resourceId === entry.resourceId && !e.allDay && meets(e, start, end))) return start;
  }
  return undefined;
}
/** Does the entry, or its repeat on that day, touch this time? */
function meets(e: Entry, start: Date, end: Date): boolean {
  if (!e.rrule) return e.start < end && start < e.end;
  if (!(e.rrule.match(/BYDAY=([A-Z,]+)/)?.[1] ?? '').split(',').includes(['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'][start.getDay()])) return false;
  const min = (d: Date) => d.getHours() * 60 + d.getMinutes();
  return min(e.start) < min(end) && min(start) < min(e.end);
}

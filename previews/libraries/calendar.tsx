'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { faCheck, faRotateLeft, faTriangleExclamation } from '@fortawesome/free-solid-svg-icons';
import '@/libs/config/fontawesome';
import './preview.css';
import { Calendar } from '@calendar/react/index';
import { Button } from '@/modules/ui/Button';
import { Input } from '@/modules/ui/Input';
import { asked, Frame, Icon, List, ownColours, Part, useLook } from './Frame';
import { LOOKS, W, type Lang, type Look } from './words';
import { BOOKS, doubles, freeHour, ROOMS, week, type Entry } from './week';

const HOURS = { start: 9, end: 18, days: [1, 2, 3, 4, 5] };

function Studio({ lang, back, look }: { lang: Lang; back?: string; look: Look<'calendar'> }) {
  const w = W[lang], c = w.calendar;
  const [view, setView] = useState<Look<'calendar'>>(look);
  const [day, setDay] = useState(() => new Date());
  const [entries, setEntries] = useState(() => week(day, c.events));
  const [open, setOpen] = useState<string>();
  const [round, setRound] = useState(0);
  useLook('calendar', setView);
  const stage = useRef<HTMLDivElement>(null);
  // The day begins at eight, not at midnight: 48 px an hour in the library.
  useEffect(() => { stage.current?.querySelector('[role="region"] > .overflow-x-auto')?.scrollTo({ top: 8 * 48 + 8 }); }, [view, round]);
  const calendars = useMemo(() => BOOKS.map((b) => ({ id: b.id, name: c.books[b.id], color: b.color })), [c]);
  const rooms = useMemo(() => ROOMS.map((id) => ({ id, name: c.rooms[id] })), [c]);
  const twice = doubles(entries)[0];
  const free = twice && freeHour(entries, twice[1]);
  const hour = (d: Date) => new Intl.DateTimeFormat(lang === 'tr' ? 'tr-TR' : 'en-GB', { hour: '2-digit', minute: '2-digit' }).format(d);
  const change = (id: string, to: Partial<Entry>) => setEntries((all) => all.map((e) => (e.id === id ? { ...e, ...to } : e)));
  const opened = entries.find((e) => e.id === open);
  return (
    <Frame lang={lang} back={back} brand={{ name: 'KUI Calendar', version: __CALENDAR__, github: 'https://github.com/kuraykaraaslan/kui-calendar', npm: '@kuraykaraaslan/kui-calendar' }} panel={c.panel} count={c.count(entries.length)} status={{ text: twice ? c.clash : c.none, more: c.views[view], busy: !!twice }}
      actions={<Button size="sm" variant="outline" iconLeft={<Icon icon={faRotateLeft} />} onClick={() => { setEntries(week(new Date(), c.events)); setOpen(undefined); setDay(new Date()); setRound((n) => n + 1); }}>{w.reset}</Button>}
      side={<>
        {opened && (
          <form className="space-y-2 rounded-md border border-border bg-surface-base p-3" onSubmit={(e) => { e.preventDefault(); setOpen(undefined); }}>
            <h2 className="text-sm font-semibold">{c.edit}</h2>
            <Input id="name" label={c.name} value={opened.title} autoFocus onChange={(e) => change(opened.id, { title: e.target.value })} />
            <Button type="submit" size="sm" iconLeft={<Icon icon={faCheck} />}>{c.save}</Button>
          </form>
        )}
        <div role="status" className={`rounded-md border p-3 text-sm ${twice ? 'border-warning bg-warning-subtle text-warning-fg' : 'border-border text-text-secondary'}`}>
          {twice ? <><p className="flex gap-2"><Icon icon={faTriangleExclamation} className="mt-0.5 h-3.5 w-3.5 shrink-0" /><span>{c.twice(c.rooms[twice[0].resourceId!], twice[0].title, twice[1].title)}</span></p>
            {free && <Button size="sm" className="mt-2" onClick={() => change(twice[1].id, { start: free, end: new Date(+free + (+twice[1].end - +twice[1].start)) })}>{c.move(hour(free))}</Button>}</> : c.none}
        </div>
        <Part title={c.view}><List label={c.view} options={LOOKS.calendar} value={view} name={(v) => c.views[v]} onChange={setView} /></Part>
        <Part title={c.tasks}><ul className="list-disc space-y-1.5 ps-4 text-sm text-text-secondary">{c.hints.map((h) => <li key={h}>{h}</li>)}</ul></Part>
      </>}>
      <div ref={stage} data-hours>
      <Calendar
        key={round} events={entries} view={view} onViewChange={setView} onDateChange={setDay} locale={lang} recurrence workingHours={HOURS} slotMinutes={30} calendars={calendars} resources={rooms}
        onEventCreate={({ start, end }) => { const id = `own-${+start}-${entries.length}`; setEntries((all) => [...all, { id, title: c.added, start, end, calendarId: 'team', resourceId: 'studio' }]); setOpen(id); }}
        onEventUpdate={(e) => { const have = entries.find((x) => x.id === e.id); if (!have) return; if (+have.start === +e.start && +have.end === +e.end) setOpen(e.id); else change(e.id, { start: e.start, end: e.end }); }}
        onEventDelete={(id) => { setEntries((all) => all.filter((e) => e.id !== id)); if (open === id) setOpen(undefined); }}
      />
      </div>
    </Frame>
  );
}

declare const __CALENDAR__: string;
const { lang, back, look } = asked('calendar');
document.documentElement.lang = lang;
ownColours();
document.title = W[lang].calendar.title;
if (window.parent === window) document.documentElement.classList.toggle('dark', matchMedia('(prefers-color-scheme: dark)').matches);
createRoot(document.getElementById('root')!).render(<Studio lang={lang} back={back} look={look} />);

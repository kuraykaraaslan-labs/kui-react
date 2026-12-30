'use client';
import { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { faRotateLeft, faTriangleExclamation } from '@fortawesome/free-solid-svg-icons';
import '@/libs/config/fontawesome';
import './preview.css';
import { Gantt } from '@gantt/react/index';
import { Button } from '@/modules/ui/Button';
import { Toggle } from '@/modules/ui/Toggle';
import { asked, Frame, Icon, Part, useLook } from './Frame';
import { W, type Lang, type Look } from './words';
import { clashes, dateOf, dragged, END, loops, NO_CHANGE, schedule, STEPS, workdays, type Change } from './plan';

const PERMIT = STEPS.find((s) => s.id === 'permit')!.days;
const changeFor = (look: Look<'gantt'>): Change => (look === 'late' ? { ...NO_CHANGE, days: { permit: PERMIT + 8 } } : look === 'crew' ? { ...NO_CHANGE, secondCrew: true } : NO_CHANGE);

function Site({ lang, back, look }: { lang: Lang; back?: string; look: Look<'gantt'> }) {
  const w = W[lang], g = w.gantt;
  const [today] = useState(() => new Date());
  const [change, setChange] = useState<Change>(() => changeFor(look));
  const [base, setBase] = useState(look === 'late');
  const [note, setNote] = useState('');
  // Where the whole plan would not fit it opens by the month; after that the scale is the visitor's.
  const [scale, setScale] = useState<'month' | undefined>(() => (window.innerWidth < 1500 ? 'month' : undefined));
  useEffect(() => { const id = requestAnimationFrame(() => setScale(undefined)); return () => cancelAnimationFrame(id); }, []);
  useLook('gantt', (to) => { setChange(changeFor(to)); setBase(to === 'late'); setNote(''); });
  const first = useMemo(() => schedule(today, NO_CHANGE, g), [today, g]);
  const plan = useMemo(() => schedule(today, change, g), [today, change, g]);
  const baselines = useMemo(() => (base ? first.tasks.filter((t) => !t.isGroup && !t.isMilestone).map((t) => ({ taskId: t.id, start: t.start, end: t.end })) : undefined), [base, first]);
  const late = +plan.end >= +first.end ? workdays(first.end, plan.end) : -workdays(plan.end, first.end);
  const both = clashes(plan.tasks)[0]?.map((id) => plan.tasks.find((t) => t.id === id)!);
  const permitLate = (change.days.permit ?? PERMIT) > PERMIT;
  return (
    <Frame lang={lang} back={back} title={g.title} version={__GANTT__}
      actions={<Button size="sm" variant="outline" iconLeft={<Icon icon={faRotateLeft} />} onClick={() => { setChange(NO_CHANGE); setBase(false); setNote(''); }}>{w.reset}</Button>}
      side={<>
        <div role="status" className="rounded-md border border-border bg-surface-base p-3"><p className="text-xs text-text-secondary">{g.end}</p><p data-end className="text-xl font-semibold tabular-nums">{dateOf(plan.end, lang)}</p><p className={`text-sm ${late > 0 ? 'text-error' : 'text-text-secondary'}`}>{late > 0 ? g.later(late) : late < 0 ? g.early(-late) : g.same}</p></div>
        <Part title={g.what}><div className="space-y-3">
          <Toggle id="late" label={g.cases.late} checked={permitLate} onChange={(v) => { setChange((c) => { const { permit: _, ...rest } = c.days; return { ...c, days: v ? { ...rest, permit: PERMIT + 8 } : rest }; }); if (v) setBase(true); }} />
          <Toggle id="crew" label={g.cases.crew} checked={change.secondCrew} onChange={(v) => setChange((c) => ({ ...c, secondCrew: v }))} />
        </div></Part>
        <div role="status" className={`rounded-md border p-3 text-sm ${both ? 'border-warning bg-warning-subtle text-warning-fg' : 'border-border text-text-secondary'}`}>{both ? <p className="flex gap-2"><Icon icon={faTriangleExclamation} className="mt-0.5 h-3.5 w-3.5 shrink-0" /><span>{g.clash(both[0].owner!, both[0].name, both[1].name)}</span></p> : g.noClash}</div>
        <Toggle id="base" label={g.base} checked={base} onChange={setBase} />
        {note && <p role="alert" className="text-sm text-error">{note}</p>}
        <ul className="list-disc space-y-1.5 ps-4 text-sm text-text-secondary">{g.hints.map((h) => <li key={h}>{h}</li>)}</ul>
      </>}>
      <h2 className="mb-3 text-lg font-semibold">{g.project}</h2>
      <Gantt
        scale={scale} tasks={plan.tasks} dependencies={plan.links} baselines={baselines} criticalPath workingDays={[1, 2, 3, 4, 5]} messages={g.messages} locale={lang === 'tr' ? 'tr-TR' : 'en-GB'} exportFormats={['csv', 'png']}
        onTaskUpdate={(t) => { const before = plan.tasks.find((x) => x.id === t.id); if (before && !before.isGroup && t.id !== END) setChange((c) => dragged(c, before, { ...before, start: t.start, end: t.end, progress: t.progress ?? before.progress })); }}
        onDependencyCreate={(d) => { if (loops(change, d.from, d.to)) { setNote(g.loop); setChange((c) => ({ ...c })); } else { setNote(''); setChange((c) => ({ ...c, links: [...c.links, { id: d.id, from: d.from, to: d.to, type: 'FS' }] })); } }}
      />
    </Frame>
  );
}

declare const __GANTT__: string;
const { lang, back, look } = asked('gantt');
document.documentElement.lang = lang;
document.title = W[lang].gantt.title;
if (window.parent === window) document.documentElement.classList.toggle('dark', matchMedia('(prefers-color-scheme: dark)').matches);
createRoot(document.getElementById('root')!).render(<Site lang={lang} back={back} look={look} />);

'use client';
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { faCircleCheck, faCircleXmark, faDownload, faHand, faRotateLeft, faTriangleExclamation } from '@fortawesome/free-solid-svg-icons';
import '@/libs/config/fontawesome';
import './preview.css';
import { cn } from '@/libs/utils/cn';
import { Badge } from '@/modules/ui/Badge';
import { Button } from '@/modules/ui/Button';
import { LogViewer } from '@/modules/ui/LogViewer';
import { Stepper, type StepState } from '@/modules/ui/Stepper';
import { Toggle } from '@/modules/ui/Toggle';
import { asked, Choice, Frame, Icon, Part, ring, useLook } from './Frame';
import { archive, CHANGED, check, DAYS, download, groupsOf, knock, online, pair, PAIRS, PEOPLE, reached, rules, setService, start, STEPS, tick, wall, type Archive, type Group, type Knock, type Trick, type Who, type World } from './vpn';
import { W, type Lang, type Look } from './words';

type View = 'people' | 'groups' | 'record';
const VIEWS = ['people', 'groups', 'record'] as const, TRICKS = ['none', 'line', 'seal', 'all'] as const;
/** Where each person stands in the picture; the server is in the middle. */
const AT: Record<Who, [number, number]> = { mira: [48, 48], jonas: [48, 136], ada: [48, 224], lena: [352, 48], tomas: [352, 136], ruben: [352, 224], sam: [200, 252], lost: [200, 34] };
const HUB: [number, number] = [200, 136];
const INK: Record<Group, string> = { office: 'fill-primary-subtle stroke-primary', workshop: 'fill-success-subtle stroke-success', guests: 'fill-warning-subtle stroke-warning' };
const PILL = { office: 'primary', workshop: 'success', guests: 'warning' } as const;
const MARK: Record<string, StepState> = { ok: 'complete', warn: 'warning', no: 'error' };

const after = (w: World, n: number) => { for (let i = 0; i < n; i++) w = tick(w); return w; };
function opened(look: Look<'vpn'>): { world: World; view: View; who: Who; trick: Trick } {
  const w = start(Date.now()), all = { world: w, view: 'people' as View, who: 'ada' as Who, trick: 'none' as Trick };
  if (look === 'travel') return { ...all, world: after(knock(w, 'jonas', 'singapore'), 12), who: 'jonas' };
  if (look === 'data') return { ...all, world: after(download(w, 'lena'), 30), who: 'lena' };
  if (look === 'groups') return { ...all, view: 'groups', who: 'sam' };
  if (look === 'record') return { ...all, view: 'record', trick: 'line' };
  return { ...all, world: after(knock(w, 'mira'), 4), who: 'mira' };
}

/** The server, everybody's tunnel, and whom the chosen person reaches. The table and the sentence under it say the same in words. */
function Network({ world, who, pick, names, groups, server }: { world: World; who: Who; pick: (who: Who) => void; names: Record<Who, string>; groups: Record<Group, string>; server: string }) {
  const k = world.knock && !world.knock.end ? world.knock : null, can = reached(world, who);
  const people = (Object.keys(AT) as Who[]).filter((p) => p !== 'lost' || k?.who === 'lost' || (world.knock?.who === 'lost' && who !== 'lost' && world.knock.wait > 0));
  return (
    <svg viewBox="0 0 400 290" className="mx-auto block w-full max-w-xl" aria-hidden="true">
      {people.map((p) => {
        const s = online(world, p), [x, y] = AT[p], lit = p === who || can.includes(p), asks = k?.who === p;
        if (!s && !asks) return null;
        return <line key={p} x1={x} y1={y} x2={HUB[0]} y2={HUB[1]} strokeWidth={lit && s ? 3 : 1.5} strokeDasharray={asks || s?.slow ? '3 6' : lit ? '8 6' : undefined}
          className={cn('transition-colors', asks ? 'stroke-info' : s?.slow ? 'stroke-warning' : lit ? 'stroke-primary' : 'stroke-border-strong', (lit || asks) && 'kui-flow')} />;
      })}
      <rect x={HUB[0] - 34} y={HUB[1] - 20} width={68} height={40} rx={8} className="fill-primary" /><text x={HUB[0]} y={HUB[1] + 5} textAnchor="middle" className="fill-primary-fg text-sm font-semibold">{server}</text>
      {([['office', 48], ['workshop', 352]] as const).map(([g, x]) => <text key={g} x={x} y={14} textAnchor="middle" className="fill-text-secondary text-xs">{groups[g]}</text>)}
      <text x={174} y={256} textAnchor="end" className="fill-text-secondary text-xs">{groups.guests}</text>
      {people.map((p) => {
        const [x, y] = AT[p], s = online(world, p), lit = p === who || can.includes(p);
        return (
          <g key={p} onClick={() => pick(p)} className={cn('cursor-pointer transition-opacity', !s && k?.who !== p && 'opacity-40')}>
            <circle cx={x} cy={y} r={17} strokeWidth={p === who ? 4 : 2} className={p === 'lost' ? 'fill-error-subtle stroke-error' : cn(INK[PEOPLE[p].group], !lit && 'stroke-border-strong')} />
            <text x={x} y={y + 5} textAnchor="middle" className="fill-text-primary text-sm font-semibold">{names[p][0]}</text>
            <text x={x} y={y + 32} textAnchor="middle" className="fill-text-primary text-xs">{names[p]}</text>
          </g>
        );
      })}
    </svg>
  );
}

function Panel({ lang, back, look }: { lang: Lang; back?: string; look: Look<'vpn'> }) {
  const w = W[lang], v = w.vpn, [first] = useState(() => opened(look));
  const [world, setWorld] = useState(first.world), [view, setView] = useState(first.view), [who, setWho] = useState(first.who), [trick, setTrick] = useState(first.trick);
  const [record, setRecord] = useState<(Archive & { trick: Trick; fits: Awaited<ReturnType<typeof check>> }) | null>(null);
  const show = (to: ReturnType<typeof opened>) => { setWorld(to.world); setView(to.view); setWho(to.who); setTrick(to.trick); };
  useLook('vpn', (to) => show(opened(to)));
  useEffect(() => { const id = setInterval(() => { if (!document.hidden) setWorld(tick); }, 110); return () => clearInterval(id); }, []);
  useEffect(() => { let here = true; void archive(trick).then(async (a) => { const fits = await check(a); if (here) setRecord({ ...a, trick, fits }); }); return () => { here = false; }; }, [trick]);

  const locale = lang === 'tr' ? 'tr-TR' : 'en-GB', number = (n: number, digits = 0) => n.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const list = (all: string[]) => new Intl.ListFormat(locale).format(all);
  const come = (p: Who, city?: Parameters<typeof knock>[2]) => { setView('people'); if (p !== 'lost') setWho(p); setWorld((x) => knock(x, p, city)); };
  const say = (k: Knock) => STEPS.map((s) => {
    const f = k.done[s], now = !k.end && s === STEPS.find((x) => !k.done[x]);
    const text = f?.why === 'routes' ? list((f.text ? f.text.split(' ') : []).map((g) => v.groups[g as Group])) : f?.text ?? '';
    return { label: v.steps[s], state: (f ? MARK[f.mark] : now ? 'active' : 'pending') as StepState, description: f && v.found[f.why](f.n === undefined ? '' : number(f.n, f.why === 'left' && f.n < 10 ? 1 : 0), text) };
  });
  const k = world.knock, end = !k ? null : !k.end ? 'busy' : k.end === 'out' && k.done.place ? 'kicked' : k.end;
  const can = reached(world, who).map((p) => v.names[p]), sentence = !online(world, who) ? v.away(v.names[who]) : can.length ? v.reaches(v.names[who], list(can)) : v.reachesNone(v.names[who]);
  const button = 'h-auto min-h-8 justify-start text-start whitespace-normal';
  // Beside the page on a wide screen, above it on a phone: knocking is what there is to do here.
  const doors = (where: string) => (
    <Part title={v.knocks}><div className="grid gap-2 max-lg:grid-cols-2">
      <Button size="sm" className={button} iconLeft={<Icon icon={faHand} />} onClick={() => come('mira')}>{v.knock.mira}</Button>
      <Button size="sm" variant="outline" className={button} iconLeft={<Icon icon={faHand} />} onClick={() => come('ruben')}>{v.knock.ruben}</Button>
      <Button size="sm" variant="outline" className={button} iconLeft={<Icon icon={faHand} />} onClick={() => come('lost')}>{v.knock.lost}</Button>
      <Button size="sm" variant="outline" className={button} iconLeft={<Icon icon={faHand} />} onClick={() => come('jonas', 'singapore')}>{v.knock.travel}</Button>
      <Button size="sm" variant="outline" className={button} iconLeft={<Icon icon={faDownload} />} disabled={!online(world, 'lena') || online(world, 'lena')!.slow || world.big === 'lena'} onClick={() => { setView('people'); setWho('lena'); setWorld((x) => download(x, 'lena')); }}>{v.data}</Button>
    </div>
      <div className="mt-4"><Toggle id={`service-${where}`} size="sm" label={v.service} checked={world.service} onChange={(on) => { setView('people'); setWorld((x) => setService(x, on)); }} /><p className="mt-1 text-xs text-text-secondary">{v.serviceHint}</p></div>
    </Part>
  );
  const card = 'min-w-0 rounded-lg border border-border bg-surface-raised p-4';
  const picture = (
    <section aria-label={v.map} className={card}>
      <h2 className="font-semibold">{v.map}</h2><p className="mb-2 text-xs text-text-secondary">{v.pick}</p>
      <Network world={world} who={who} pick={setWho} names={v.names} groups={v.groups} server={v.server} />
      <div role="group" aria-label={v.pick} className="mt-2 flex flex-wrap justify-center gap-1">{(Object.keys(PEOPLE) as Who[]).filter((p) => p !== 'lost').map((p) => <button key={p} type="button" aria-pressed={p === who} onClick={() => setWho(p)} className={cn('rounded-full border px-2.5 py-1 text-xs', ring, p === who ? 'border-primary bg-primary text-primary-fg' : 'border-border text-text-secondary hover:text-text-primary')}>{v.names[p]}</button>)}</div>
      <p className="mt-2 text-center text-sm" data-reach={can.length}>{sentence}</p>
    </section>
  );
  return (
    <Frame lang={lang} back={back} title={v.title} version=""
      actions={<Button size="sm" variant="outline" iconLeft={<Icon icon={faRotateLeft} />} onClick={() => { setWorld(start(Date.now())); setTrick('none'); }}><span className="max-sm:sr-only">{w.reset}</span></Button>}
      side={<>
        <div className="max-lg:hidden">{doors('side')}</div>
        <p className="text-xs text-text-secondary">{v.fast}</p>
      </>}>
      <div className="space-y-3">
        <Choice label={v.views} options={VIEWS} value={view} name={(o) => v.view[o]} onChange={setView} className="sm:max-w-sm" />
        {view === 'people' && <>
          <div className="lg:hidden">{doors('top')}</div>
          <div className="grid gap-3 xl:grid-cols-2">
            <section aria-label={v.door} className={card} data-end={end ?? ''}>
              <div className="mb-3 flex flex-wrap items-center gap-2"><h2 className="font-semibold">{k ? v.from(v.names[k.who], v.cities[k.city]) : v.door}</h2>
                {end && <Badge dot variant={end === 'in' ? 'success' : end === 'busy' ? 'info' : end === 'slow' ? 'warning' : 'error'}>{v.end[end]}</Badge>}
                {world.waiting.length > 0 && <span className="text-xs text-text-secondary">{v.waiting(world.waiting.length)}</span>}</div>
              {k ? <Stepper orientation="vertical" steps={say(k)} /> : <><p className="mb-3 text-sm text-text-secondary">{v.nobody}</p><Stepper orientation="vertical" steps={STEPS.map((s) => ({ label: v.steps[s] }))} /></>}
              <p role="status" className="sr-only">{k?.end && end ? `${v.names[k.who]}: ${v.end[end]}` : ''}</p>
            </section>
            {picture}
          </div>
          <section aria-label={v.online} className="overflow-x-auto rounded-lg border border-border bg-surface-raised">
            <table className="w-full text-sm"><caption className="px-4 py-3 text-start font-semibold">{v.online}</caption>
              <thead><tr className="text-xs text-text-secondary">{([[v.who, ''], [v.group, 'max-sm:hidden'], [v.address, ''], [v.since, 'max-lg:hidden'], [v.used, ''], [v.speed, 'text-end']] as const).map(([t, c]) => <th key={t} scope="col" className={cn('px-3 py-1.5 text-start font-medium first:ps-4 last:pe-4', c)}>{t}</th>)}</tr></thead>
              <tbody>{[...world.sessions].sort((a, b) => a.cid - b.cid).map((s) => {
                const p = PEOPLE[s.who], part = Math.min(1, world.used[s.who] / p.limit);
                return (
                  <tr key={s.who} className={cn('border-t border-border', s.who === who && 'bg-primary-subtle')}>
                    <td className="px-3 py-2 ps-4"><button type="button" aria-pressed={s.who === who} onClick={() => setWho(s.who)} className={cn('rounded font-semibold text-primary hover:underline', ring)}>{v.names[s.who]}</button><span className="block text-xs text-text-secondary">{v.cities[s.city]}</span></td>
                    <td className="px-3 py-2 max-sm:hidden"><Badge variant={PILL[p.group]}>{v.groups[p.group]}</Badge></td>
                    <td className="px-3 py-2 font-mono text-xs">{world.leases[s.who]}</td>
                    <td className="px-3 py-2 whitespace-nowrap tabular-nums max-lg:hidden">{v.min(number(Math.floor((world.now - s.since) / 60e3)))}</td>
                    <td className="px-3 py-2"><span className="text-xs whitespace-nowrap tabular-nums">{v.of(number(world.used[s.who], 1), number(p.limit))}</span><span aria-hidden="true" className="mt-1 block h-1.5 w-full max-w-40 min-w-16 overflow-hidden rounded-full bg-surface-sunken"><span className={cn('block h-full', part >= 1 ? 'bg-error' : part > 0.9 ? 'bg-warning' : 'bg-primary')} style={{ width: `${part * 100}%` }} /></span></td>
                    <td className="px-3 py-2 pe-4 text-end tabular-nums"><span className="whitespace-nowrap">{v.rate(number(s.rate, s.rate < 100 ? 1 : 0))}</span>{s.slow && <span className="block text-xs text-warning-fg">{v.slowed}</span>}</td>
                  </tr>);
              })}</tbody></table>
          </section>
          <section aria-label={v.log} className={card}><h2 className="mb-2 font-semibold">{v.log}</h2><LogViewer lines={world.log} height={230} defaultFollow defaultWrap={window.innerWidth >= 640} facetFields={[]} messages={{ ...v.log_, label: v.log, noLines: v.none }} /></section>
        </>}
        {view === 'groups' && <div className="grid gap-3 xl:grid-cols-2">
          {picture}
          <section aria-label={v.may} className={cn(card, 'space-y-3')}>
            <h2 className="font-semibold">{v.may}</h2>
            <div className="grid gap-3 sm:grid-cols-2">{PAIRS.map(([a, b]) => <Toggle key={pair(a, b)} id={pair(a, b)} size="sm" label={a === b ? v.own(v.groups[a]) : v.both(v.groups[a], v.groups[b])} checked={groupsOf(world, a).includes(b)} onChange={(on) => setWorld((x) => wall(x, a, b, on))} />)}</div>
            <p role="status" className="text-sm text-text-secondary">{v.kept(world.changes)}</p>
            <h3 className="text-xs font-semibold text-text-secondary">{v.rules}</h3>
            <pre tabIndex={0} aria-label={v.rules} className={cn('overflow-auto rounded-md bg-surface-sunken p-3 font-mono text-xs', ring)}>{rules(world)}</pre>
          </section>
        </div>}
        {view === 'record' && <section aria-label={v.view.record} className={cn(card, 'space-y-4')}>
          <p className="max-w-3xl text-sm">{v.about}</p>
          <div className="space-y-2"><h2 className="text-xs font-semibold text-text-secondary">{v.tricks}</h2><Choice label={v.tricks} options={TRICKS} value={trick} name={(o) => v.trick[o]} onChange={setTrick} className="sm:w-fit" /></div>
          {record && <>
            <p role="status" data-trick={record.trick} className={cn('flex items-start gap-2 rounded-lg border px-4 py-3 text-sm', record.trick === 'none' ? 'border-success bg-success-subtle text-success-fg' : 'border-error bg-error-subtle text-error-fg')}><Icon icon={record.trick === 'none' ? faCircleCheck : faTriangleExclamation} className="mt-0.5 h-4 w-4 shrink-0" />{v.verdict[record.trick]}</p>
            <ol className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">{record.days.map((day, i) => (
              <li key={i} className={cn('rounded-lg border p-3', record.fits.days[i] ? 'border-border' : 'border-error')}>
                <h3 className="text-sm font-semibold">{v.day(i + 1)}</h3>
                <ul className="my-2 space-y-1 text-sm">{day.map((e, j) => <li key={j} className={cn('rounded px-1.5 tabular-nums', record.trick !== 'none' && i === CHANGED.day && j === CHANGED.line && 'bg-warning-subtle text-warning-fg')}>{record.trick !== 'none' && i === CHANGED.day && j === CHANGED.line && <del className="me-1">{DAYS[i][j].time}</del>}{e.time} {v.names[e.who]} {v.what[e.what]}, {v.cities[e.city]}</li>)}</ul>
                <p className={cn('flex items-center gap-1.5 text-xs', record.fits.days[i] ? 'text-success-fg' : 'font-semibold text-error-fg')}><Icon icon={record.fits.days[i] ? faCircleCheck : faCircleXmark} />{record.fits.days[i] ? v.fits : v.breaks}</p>
                <p className="mt-1 font-mono text-xs break-all text-text-secondary">{record.seals[i].slice(0, 24)}…</p>
              </li>))}
              <li className={cn('rounded-lg border border-dashed p-3', record.fits.elsewhere ? 'border-border-strong' : 'border-error')}><h3 className="text-sm font-semibold">{v.elsewhere}</h3>
                <p className={cn('mt-2 flex items-center gap-1.5 text-xs', record.fits.elsewhere ? 'text-success-fg' : 'font-semibold text-error-fg')}><Icon icon={record.fits.elsewhere ? faCircleCheck : faCircleXmark} />{record.fits.elsewhere ? v.fits : v.breaks}</p>
                <p className="mt-1 font-mono text-xs break-all text-text-secondary">{record.elsewhere.slice(0, 24)}…</p></li>
            </ol>
          </>}
        </section>}
      </div>
    </Frame>
  );
}

const { lang, back, look } = asked('vpn');
document.documentElement.lang = lang;
document.title = W[lang].vpn.title;
if (window.parent === window) document.documentElement.classList.toggle('dark', matchMedia('(prefers-color-scheme: dark)').matches);
createRoot(document.getElementById('root')!).render(<Panel lang={lang} back={back} look={look} />);

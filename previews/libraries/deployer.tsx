'use client';
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { faBreadSlice, faCodeCommit, faRotateLeft } from '@fortawesome/free-solid-svg-icons';
import '@/libs/config/fontawesome';
import './preview.css';
import { cn } from '@/libs/utils/cn';
import { Badge } from '@/modules/ui/Badge';
import { Button } from '@/modules/ui/Button';
import { LogViewer } from '@/modules/ui/LogViewer';
import { Stepper, type StepState } from '@/modules/ui/Stepper';
import { asked, Frame, Icon, Part, ring, useLook } from './Frame';
import { cancel, get, goBack, isActive, isBuilding, kept, NAMES, push, resume, start, STEPS, tick, type App, type Deployment, type Kind, type Status, type World } from './deploy';
import { W, type Lang, type Look } from './words';

const FACES = ['bg-primary text-primary-fg', 'bg-success-subtle text-success-fg', 'bg-warning-subtle text-warning-fg', 'bg-info-subtle text-info-fg', 'bg-error-subtle text-error-fg'];
const LOOK: Record<Status, 'info' | 'success' | 'error' | 'neutral'> = { waiting: 'info', fetch: 'info', install: 'info', build: 'info', start: 'info', ready: 'success', failed: 'error', canceled: 'neutral', replaced: 'neutral' };

function opened(look: Look<'deployer'>): { world: World; shown: number } {
  const w = start(Date.now());
  if (look === 'broken') return { world: push(w, 'bakery', 'silent'), shown: 42 };
  if (look === 'queue') return { world: push(push(tick(push(w, 'bakery')), 'books'), 'bakery'), shown: 42 };
  if (look === 'back') return { world: push(goBack(w, 40), 'bakery'), shown: 40 };
  return { world: push(w, 'bakery'), shown: 42 };
}
/** How far each step is. A version that ended keeps the marks of the way it went. */
function stepsOf(d: Deployment, names: Record<string, string>) {
  const last = d.log.length ? STEPS.findLastIndex((s) => d.log.some((l) => l.message.startsWith({ fetch: 'Fetch ', install: 'Install:', build: 'Build:', start: 'Start version' }[s]))) : -1;
  const now = isBuilding(d) ? STEPS.indexOf(d.status as (typeof STEPS)[number]) : last;
  return STEPS.map((s, i) => ({ label: names[s], state: (d.status === 'ready' || i < now ? 'complete' : i > now || d.status === 'waiting' ? 'pending' : d.status === 'failed' ? 'error' : d.status === 'canceled' ? 'warning' : 'active') as StepState }));
}

function Panel({ lang, back, look }: { lang: Lang; back?: string; look: Look<'deployer'> }) {
  const w = W[lang], d = w.deployer;
  const [first] = useState(() => opened(look));
  const [world, setWorld] = useState(first.world), [shown, setShown] = useState(first.shown);
  useLook('deployer', (to) => { const next = opened(to); setWorld(next.world); setShown(next.shown); });
  useEffect(() => { const id = setInterval(() => { if (!document.hidden) setWorld((x) => tick(x)); }, 110); return () => clearInterval(id); }, []);
  const send = (app: App, kind: Kind) => { if (!world.stopped[app]) setShown(world.next); setWorld(push(world, app, kind)); };
  const it = get(world, shown) ?? world.all.at(-1)!, site = get(world, world.live.bakery)!;
  const named = (x: Deployment) => { const all = d.changes[x.app]; return all[x.change % all.length]; };
  const count = (n: number) => n.toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-GB');
  // Beside the page on a wide screen, above it on a phone: pushing is what there is to do here.
  const pushes = (
    <Part title={d.pushes}><div className="grid gap-2 max-lg:grid-cols-2">
        {(['good', 'type', 'silent'] as const).map((k) => <Button key={k} size="sm" variant={k === 'good' ? 'primary' : 'outline'} className="h-auto min-h-8 justify-start text-start whitespace-normal" iconLeft={<Icon icon={faCodeCommit} />} onClick={() => send('bakery', k)}>{d.push[k]}</Button>)}
        <Button size="sm" variant="outline" className="h-auto min-h-8 justify-start text-start whitespace-normal" iconLeft={<Icon icon={faCodeCommit} />} onClick={() => send('books', 'good')}>{d.other}</Button>
      </div></Part>
  );
  return (
    <Frame lang={lang} back={back} title={d.title} version={__DEPLOYER__}
      actions={<Button size="sm" variant="outline" iconLeft={<Icon icon={faRotateLeft} />} onClick={() => { const next = opened('push'); setWorld(next.world); setShown(next.shown); }}>{w.reset}</Button>}
      side={<>
        <div className="max-lg:hidden">{pushes}</div>
        <Part title={d.live}>
          <div className="overflow-hidden rounded-lg border border-border bg-surface-base" data-live={site.n}>
            <p className="truncate border-b border-border px-3 py-1.5 font-mono text-xs text-text-secondary">{NAMES.bakery}.example.com</p>
            <div className={cn('space-y-1 px-3 py-4 transition-colors', FACES[site.change % FACES.length])}><p className="flex items-center gap-2 text-sm font-semibold"><Icon icon={faBreadSlice} />{d.bakery}</p><p className="text-lg leading-tight font-bold">{named(site)}</p><p className="text-xs">{d.open}: 07:00–19:00</p></div>
            <p className="px-3 py-1.5 text-xs text-text-secondary">{d.version(site.n)}</p>
          </div>
          <dl className="mt-2 grid grid-cols-2 gap-2 text-sm">{([[d.answered, world.answered], [d.lost, world.lost]] as const).map(([k, n]) => <div key={k} className="rounded-md border border-border bg-surface-base px-3 py-2"><dt className="text-xs text-text-secondary">{k}</dt><dd className="text-lg font-semibold tabular-nums">{count(n)}</dd></div>)}</dl>
        </Part>
        <p className="text-xs text-text-secondary">{d.fast}</p>
      </>}>
      <div className="space-y-3">
        <div className="lg:hidden">{pushes}</div>
        {world.stopped.bakery && <div role="status" className="flex flex-wrap items-center gap-3 rounded-lg border border-warning bg-warning-subtle px-4 py-3 text-sm text-warning-fg"><p className="min-w-0 flex-1 basis-60">{d.stopped}{world.held.bakery ? ` ${d.held}` : ''}</p><Button size="sm" variant="outline" onClick={() => { if (world.held.bakery) setShown(world.next); setWorld(resume(world, 'bakery')); }}>{d.resume}</Button></div>}
        <section aria-label={d.now(it.n)} className="space-y-4 rounded-lg border border-border bg-surface-raised p-4" data-shown={it.status}>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><h2 className="text-lg font-semibold">{d.now(it.n)}</h2><Badge variant={LOOK[it.status]} dot>{d.status[it.status]}</Badge><p className="me-auto text-sm text-text-secondary"><span className="font-mono text-xs">{NAMES[it.app]} · {it.hash}</span> · {named(it)}</p>
            {isActive(it) && <Button size="sm" variant="outline" onClick={() => setWorld(cancel(world, it.n))}>{d.cancel}</Button>}</div>
          <Stepper steps={stepsOf(it, d.steps)} />
          <h3 className="sr-only">{d.log}</h3>
          <LogViewer key={it.n} lines={it.log} height={230} defaultFollow defaultWrap={window.innerWidth >= 640} facetFields={[]} messages={{ ...d.log_, label: d.log, noLines: d.none }} />
        </section>
        <section aria-label={d.versions} className="overflow-x-auto rounded-lg border border-border bg-surface-raised">
          <table className="w-full text-sm"><caption className="px-4 py-3 text-start font-semibold">{d.versions}</caption>
            <thead className="sr-only"><tr><th scope="col">#</th><th scope="col">{d.app}</th><th scope="col">{d.change}</th><th scope="col">{d.state}</th><th scope="col">{d.back}</th></tr></thead>
            <tbody>{[...world.all].reverse().slice(0, 12).map((x) => (
              <tr key={x.n} className={cn('border-t border-border', x.n === it.n && 'bg-primary-subtle')}>
                <td className="px-4 py-2"><button type="button" aria-label={d.now(x.n)} aria-pressed={x.n === it.n} onClick={() => setShown(x.n)} className={cn('rounded font-semibold text-primary tabular-nums hover:underline', ring)}>{x.n}</button></td>
                <td className="px-2 py-2 font-mono text-xs whitespace-nowrap text-text-secondary max-sm:hidden">{NAMES[x.app]}</td><td className="px-2 py-2">{named(x)}</td>
                <td className="px-2 py-2">{world.live[x.app] === x.n ? <Badge variant="success" dot>{d.isLive}</Badge> : <Badge variant={LOOK[x.status]}>{d.status[x.status]}</Badge>}</td>
                <td className="px-4 py-1.5 text-end">{kept(world, x.app).includes(x) && <Button size="sm" variant="outline" className="whitespace-nowrap" aria-label={d.backTo(x.n)} onClick={() => { setWorld(goBack(world, x.n)); setShown(x.n); }}>{d.back}</Button>}</td>
              </tr>))}</tbody></table>
        </section>
      </div>
    </Frame>
  );
}

declare const __DEPLOYER__: string;
const { lang, back, look } = asked('deployer');
document.documentElement.lang = lang;
document.title = W[lang].deployer.title;
if (window.parent === window) document.documentElement.classList.toggle('dark', matchMedia('(prefers-color-scheme: dark)').matches);
createRoot(document.getElementById('root')!).render(<Panel lang={lang} back={back} look={look} />);

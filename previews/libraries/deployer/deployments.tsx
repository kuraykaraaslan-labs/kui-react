'use client';
import { useState } from 'react';
import { Button } from '@/modules/ui/Button';
import { Card } from '@/modules/ui/Card';
import { LogViewer } from '@/modules/ui/LogViewer';
import { PageHeader } from '@/modules/ui/PageHeader';
import { Stepper, type StepState } from '@/modules/ui/Stepper';
import { Facts, Go, Mono, Quiet, Rows, save, Says, StatusBadge, Sure, useDesk } from './ui';
import { cancel, get, goBack, isActive, isBuilding, kept, latest, of, project, stepsOf, type Deployment, type Line, type Step } from './world';

const textOf = (lines: Line[]) => lines.map((l) => `${new Date(l.ts).toISOString()} ${l.severity.toUpperCase()} ${l.source ? `${l.source} ` : ''}${l.message}`).join('\n');
export const saveLog = (name: string, lines: Line[]) => save(name, textOf(lines));

function Back({ d, done }: { d: Deployment; done?: (id: number) => void }) {
  const { w, act } = useDesk(), [ask, setAsk] = useState(false);
  const then = () => { const now = act((x) => goBack(x, d.id)); done?.(latest(now, d.app)!.id); };
  return <><Button size="sm" variant="outline" className="whitespace-nowrap" onClick={() => setAsk(true)}>{w.deploy.back}</Button><Sure ask={ask ? { title: w.deploy.backTitle(d.n), text: w.deploy.backNote(d.hash), yes: w.deploy.backYes, calm: true, then } : null} close={() => setAsk(false)} /></>;
}
const useColumns = () => {
  const { w, world, f } = useDesk();
  return {
    state: { key: 'status', header: w.project.state, render: (d: Deployment) => <StatusBadge d={d} p={project(world, d.app)} /> },
    rest: [
      { key: 'hash', header: w.deploy.commit, find: (d: Deployment) => `${d.hash} ${d.message}`, render: (d: Deployment) => <span className="block max-w-xs min-w-0"><Go to={{ page: 'deployment', id: d.id }}><Mono>{d.hash}</Mono></Go><span className="block truncate text-text-secondary">{d.message}</span></span> },
      { key: 'trigger', header: w.deploy.by, hideBelow: 'md' as const, render: (d: Deployment) => w.deploy.trigger[d.trigger] },
      { key: 'took', header: w.deploy.took, hideBelow: 'sm' as const, render: (d: Deployment) => (d.began ? f.span((d.ended ?? world.now) - d.began) : '') },
      { key: 'asked', header: w.deploy.time, hideBelow: 'sm' as const, render: (d: Deployment) => f.time(d.asked) },
    ],
  };
};
export function Deployments({ app }: { app: string }) {
  const { w, world } = useDesk(), { state, rest } = useColumns(), rows = of(world, app).toReversed(), back = kept(world, app);
  return <Rows caption={w.project.tabs.deployments} rows={rows} size={10} find={rows.length > 10 ? w.table.search : undefined} empty={w.deploy.empty} columns={[state, ...rest, { key: 'back', header: '', align: 'right', render: (d) => back.includes(d) && <Back d={d} /> }]} />;
}
export function Queue() {
  const { w, world } = useDesk(), { state, rest } = useColumns(), q = w.deploy;
  const list = (caption: string, rows: Deployment[], empty: string) => <Rows caption={caption} rows={rows} empty={empty} columns={[{ key: 'app', header: w.project.one, render: (d) => <Go to={{ page: 'project', id: d.app, tab: 'deployments' }} className="font-medium">{project(world, d.app)!.name}</Go> }, state, ...rest]} />;
  return (
    <div className="space-y-4">
      <PageHeader title={w.pages.queue} subtitle={w.about.queue} />
      <Card title={q.building}>{list(q.building, world.all.filter(isBuilding), q.nothing)}</Card>
      <Card title={q.waiting} subtitle={q.order}>{list(q.waiting, world.all.filter((d) => d.status === 'waiting'), q.noneWaits)}</Card>
    </div>
  );
}

const REACHED: Record<Step, string> = { fetch: 'Fetching ', install: 'Install: ', build: 'Build: ', release: 'Release: ', start: 'Start: ' };
export function DeploymentPage({ id }: { id: number }) {
  const { w, world, f, go, act } = useDesk(), d = get(world, id), p = d && project(world, d.app), t = w.deploy;
  if (!d || !p) return <Says kind="info">{t.empty}</Says>;
  const steps = stepsOf(p, d), files = p.runs === 'files', active = isActive(d);
  // One that ended keeps the marks of the way it went: its log says how far it came.
  const far = steps.findLastIndex((s) => d.log.some((l) => l.source === 'deployer' && (l.message.startsWith(REACHED[s]) || (s === 'start' && (files ? l.message.startsWith('Copying ') : l.message.startsWith('Stopping ') || l.message.startsWith('Going back'))))));
  const now = isBuilding(d) ? steps.indexOf(d.status as Step) : far;
  const mark = (i: number): StepState => (d.status === 'ready' || (d.status !== 'waiting' && i < now) ? 'complete' : i > now || !d.log.length ? 'pending' : d.status === 'failed' ? 'error' : d.status === 'canceled' ? 'warning' : 'active');
  const why = d.status === 'failed' ? d.log.at(-1)?.message : undefined;
  return (
    <div className="space-y-4" data-shown={d.status}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0"><Go to={{ page: 'project', id: p.id, tab: 'deployments' }} className="text-sm">{p.name}</Go><h1 className="flex flex-wrap items-center gap-3 text-xl font-semibold text-text-primary">{t.one(d.n)} <StatusBadge d={d} p={p} /></h1></div>
        {active && <Button variant="outline" onClick={() => act((x) => cancel(x, d.id))}>{w.cancel}</Button>}
        {kept(world, p.id).includes(d) && <Back d={d} done={(to) => go({ page: 'deployment', id: to })} />}
      </div>
      {why && <Says kind="error">{why}</Says>}
      {d.status === 'waiting' && <Says kind="info">{t.wait}</Says>}
      <Card><div className="space-y-5">
        <Stepper steps={steps.map((s, i) => ({ label: t.steps[s], state: mark(i) }))} />
        <Facts items={[
          { label: t.commit, value: <>{d.message} <Quiet><Mono>{d.hash}</Mono></Quiet></> }, { label: t.by, value: `${t.trigger[d.trigger]}${d.noCache ? t.withoutCache : ''}` },
          { label: t.asked, value: f.time(d.asked) }, { label: t.took, value: d.began ? f.span((d.ended ?? world.now) - d.began) : t.notStarted },
        ]} />
      </div></Card>
      <Card title={t.log} headerRight={d.log.length > 0 && <Button size="sm" variant="outline" onClick={() => saveLog(`${p.id}-${d.hash}.log`, d.log)}>{w.download}</Button>}>
        <LogViewer key={d.id} lines={d.log} height={window.innerWidth < 640 ? 320 : 480} defaultFollow={active} defaultWrap facetFields={[]} messages={{ ...w.log, noLines: active ? t.noLog : t.noLogEver }} />
      </Card>
    </div>
  );
}
export const Newest = ({ app }: { app: string }) => { const { world } = useDesk(), d = latest(world, app), p = project(world, app); return d && d.status !== 'ready' && p?.live !== d.id ? <StatusBadge d={d} /> : null; };

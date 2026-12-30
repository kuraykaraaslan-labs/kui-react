'use client';
import { useState } from 'react';
import { Badge } from '@/modules/ui/Badge';
import { Button } from '@/modules/ui/Button';
import { Card } from '@/modules/ui/Card';
import { PageHeader } from '@/modules/ui/PageHeader';
import { Select } from '@/modules/ui/Select';
import { Dark, Facts, Go, Rows, Says, useDesk } from './ui';
import { of, project, setFault, type Fault } from './world';

const STATE = { open: 'error', resolved: 'success', ignored: 'neutral' } as const;
export function Errors({ app }: { app?: string }) {
  const { w, world, f } = useDesk(), t = w.error, [state, setState] = useState<Fault['state']>('open'), rows = world.faults.filter((x) => x.state === state && (!app || x.app === app)).toSorted((a, b) => b.last - a.last);
  return (
    <Card title={app ? t.ofApp : t.all} headerRight={<Select id="error-state" label={w.project.state} options={(['open', 'resolved', 'ignored'] as const).map((value) => ({ value, label: t.states[value] }))} value={state} onChange={(e) => setState(e.target.value as Fault['state'])} />}>
      <Rows caption={t.one} rows={rows} empty={t.empty[state]} columns={[
        { key: 'message', header: t.one, render: (x) => <div className="max-w-xl min-w-48 space-y-1"><Go to={{ page: 'error', id: x.id }}>{x.type}</Go><p className="line-clamp-2 text-sm break-words text-text-secondary">{x.message}</p><span className="flex flex-wrap gap-1">{x.crashes > 0 && <Badge variant="error">{t.ended}</Badge>}{x.returned && <Badge variant="warning">{t.cameBack(x.returned)}</Badge>}</span></div> },
        ...(app ? [] : [{ key: 'app', header: w.project.one, render: (x: Fault) => <Go to={{ page: 'project' as const, id: x.app, tab: 'errors' as const }}>{project(world, x.app)!.name}</Go> }]),
        { key: 'count', header: t.times, render: (x) => f.n(x.count) }, { key: 'last', header: t.lastTime, render: (x) => f.time(x.last) }, { key: 'n', header: t.deployment, hideBelow: 'sm', render: (x) => (x.firstN === x.lastN ? x.lastN : t.range(x.firstN, x.lastN)) },
      ]} />
    </Card>
  );
}
export const ErrorsPage = () => { const { w } = useDesk(); return <div className="space-y-4"><PageHeader title={w.pages.errors} subtitle={w.about.errors} /><Errors /></div>; };
export function ErrorPage({ id }: { id: number }) {
  const { w, world, f, act } = useDesk(), t = w.error, x = world.faults.find((y) => y.id === id);
  if (!x) return <ErrorsPage />;
  const release = (n: number, text: string | number = n) => { const d = of(world, x.app).find((y) => y.n === n); return d ? <Go to={{ page: 'deployment', id: d.id }}>{text}</Go> : text; }, set = (state: Fault['state']) => act((y) => setFault(y, id, state));
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1"><h1 className="text-xl font-semibold break-words text-text-primary">{x.type}</h1><p className="break-words text-text-secondary">{x.message}</p></div>
        <div className="flex flex-wrap gap-2">{x.state === 'open' ? <><Button variant="outline" onClick={() => set('ignored')}>{t.ignore}</Button><Button onClick={() => set('resolved')}>{t.resolve}</Button></> : <Button variant="outline" onClick={() => set('open')}>{t.reopen}</Button>}</div>
      </div>
      {x.state === 'open' && x.returned && <Says kind="warning">{t.backNote(x.returned)}</Says>}
      {x.state === 'resolved' && <Says kind="success">{t.resolvedNote}</Says>}
      <Card title={t.one}><Facts items={[
        { label: w.project.state, value: <Badge variant={STATE[x.state]}>{t.states[x.state]}</Badge> }, { label: w.project.one, value: <Go to={{ page: 'project', id: x.app, tab: 'errors' }}>{project(world, x.app)!.name}</Go> },
        { label: t.times, value: f.n(x.count) }, { label: t.ended, value: x.crashes ? t.endedTimes(f.n(x.crashes)) : w.never },
        { label: t.first, value: <>{f.time(x.first)}, {release(x.firstN, t.inDeployment(x.firstN))}</> }, { label: t.lastTime, value: <>{f.time(x.last)}, {release(x.lastN, t.inDeployment(x.lastN))}</> },
      ]} /></Card>
      <Card title={t.printed} subtitle={t.printedAbout}><Dark>{x.stack}</Dark></Card>
      <Card title={t.lastTimes} subtitle={t.lastTimesAbout}><Rows caption={t.lastTimes} rows={x.times.map((y, i) => ({ ...y, id: i }))} empty={w.none} columns={[{ key: 'at', header: w.deploy.time, render: (y) => f.time(y.at) }, { key: 'n', header: t.deployment, render: (y) => release(y.n) }, { key: 'crash', header: t.effect, render: (y) => (y.crash ? <Badge variant="error">{t.ended}</Badge> : t.wentOn) }]} /></Card>
    </div>
  );
}

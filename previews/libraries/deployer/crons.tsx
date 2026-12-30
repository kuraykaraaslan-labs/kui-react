'use client';
import { useState } from 'react';
import { Badge } from '@/modules/ui/Badge';
import { Button } from '@/modules/ui/Button';
import { Card } from '@/modules/ui/Card';
import { Input } from '@/modules/ui/Input';
import { nextRun } from './cron';
import { Dark, Form, Mono, Quiet, Rows, Sure, useDesk, Window, type Question } from './ui';
import { pauseCron, removeCron, runCron, saveCron, type Cron, type Run } from './world';

const HOW = { running: 'info', ok: 'success', failed: 'error' } as const;
const RunBadge = ({ run }: { run: Run }) => <Badge variant={HOW[run.state]} dot>{useDesk().w.cron.states[run.state]}</Badge>;
function Edit({ app, job, close }: { app: string; job?: Cron; close: () => void }) {
  const { w, world, f, act } = useDesk(), t = w.cron, [name, setName] = useState(job?.name ?? ''), [target, setTarget] = useState(job?.target ?? ''), [schedule, setSchedule] = useState(job?.schedule ?? '0 3 * * *'), [tried, setTried] = useState(false), next = nextRun(schedule, world.now), need = (v: string) => (tried && !v.trim() ? w.needed : undefined);
  return (
    <Form title={job ? t.edit : t.add} label={job ? w.save : t.add} close={close} send={() => { setTried(true); if (!name.trim() || !target.trim() || !next) return false; act((x) => saveCron(x, app, { id: job?.id, name: name.trim(), target: target.trim(), schedule: schedule.trim() })); }}>
      <Input id="cron-name" label={t.name} required error={need(name)} value={name} onChange={(e) => setName(e.target.value)} />
      <Input id="cron-target" label={t.target} required placeholder="/api/cron/cleanup" hint={t.targetHint} error={need(target)} value={target} onChange={(e) => setTarget(e.target.value)} />
      <Input id="cron-schedule" label={t.schedule} required className="font-mono" hint={next ? `${t.fields}. ${t.nextIs(`${f.time(next)}`)}` : t.fields} error={next ? undefined : t.bad} value={schedule} onChange={(e) => setSchedule(e.target.value)} />
    </Form>
  );
}
export function Crons({ app }: { app: string }) {
  const { w, world, f, act } = useDesk(), t = w.cron, [editing, setEditing] = useState<Cron | 'new' | null>(null), [seen, setSeen] = useState<number | null>(null), [ask, setAsk] = useState<Question | null>(null), rows = world.crons.filter((c) => c.app === app), shown = rows.find((c) => c.id === seen);
  return (
    <Card title={t.title} subtitle={t.about} headerRight={<Button size="sm" onClick={() => setEditing('new')}>{t.add}</Button>}>
      <Rows caption={t.title} rows={rows} empty={t.empty} name={(c) => c.name} columns={[
        { key: 'name', header: t.name, render: (c) => <><p>{c.name}</p><Mono className="text-xs text-text-secondary">{c.target}</Mono></> }, { key: 'schedule', header: t.schedule, render: (c) => <><p className="font-mono whitespace-nowrap">{c.schedule}</p><p className="text-xs text-text-secondary">UTC</p></> },
        { key: 'next', header: t.next, render: (c) => (c.next ? f.time(c.next) : <Badge>{t.paused}</Badge>) }, { key: 'last', header: t.last, render: (c) => (c.runs[0] ? <div className="space-y-1"><RunBadge run={c.runs[0]} /><p className="text-xs text-text-secondary">{f.time(c.runs[0].at)}</p></div> : <Quiet>{w.none}</Quiet>) },
      ]} actions={[{ id: 'run', label: t.run, onClick: (c) => act((x) => runCron(x, c.id)) }, { id: 'runs', label: t.runs, onClick: (c) => setSeen(c.id) }, { id: 'edit', label: w.edit, onClick: setEditing }, { id: 'pause', label: t.pause, hidden: (c) => c.paused, onClick: (c) => act((x) => pauseCron(x, c.id, true)) }, { id: 'resume', label: t.resume, hidden: (c) => !c.paused, onClick: (c) => act((x) => pauseCron(x, c.id, false)) }, { id: 'delete', label: w.delete, destructive: true, onClick: (c) => setAsk({ title: t.deleteTitle, text: t.deleteNote(c.name), yes: w.delete, then: () => act((x) => removeCron(x, c.id)) }) }]} />
      {editing && <Edit app={app} job={editing === 'new' ? undefined : editing} close={() => setEditing(null)} />}
      {shown && <Window title={t.runsOf(shown.name)} wide close={() => setSeen(null)}><Rows caption={t.runs} rows={shown.runs} empty={t.noRuns} open={(r) => r.output && <Dark>{r.output}</Dark>} columns={[{ key: 'at', header: w.deploy.time, render: (r) => <>{f.time(r.at)}{r.hand && <p className="text-sm text-text-secondary">{t.hand}</p>}</> }, { key: 'state', header: t.result, render: (r) => <RunBadge run={r} /> }, { key: 'took', header: t.took, render: (r) => (r.took ? `${f.n(r.took / 1000)} s` : '') }]} /></Window>}
      <Sure ask={ask} close={() => setAsk(null)} />
    </Card>
  );
}

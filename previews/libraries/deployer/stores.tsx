'use client';
import { useState } from 'react';
import { Badge } from '@/modules/ui/Badge';
import { Button } from '@/modules/ui/Button';
import { Card } from '@/modules/ui/Card';
import { Input } from '@/modules/ui/Input';
import { PageHeader } from '@/modules/ui/PageHeader';
import { Select } from '@/modules/ui/Select';
import { TabGroup } from '@/modules/ui/TabGroup';
import { Copyable, Dark, Facts, Form, Go, Mono, Quiet, Rows, save, Says, Sure, useDesk, Window, type Question } from './ui';
import { addressOf, backUp, createDatabase, createRedis, deleteDatabase, deleteRedis, isKey, limitRedis, link, newPassword, note, project, removeBackup, unlink, type Backup, type Database, type Redis, type RedisKey } from './world';

type Kind = 'databases' | 'redis';
const StateBadge = ({ state }: { state: 'creating' | 'ready' }) => <Badge variant={state === 'ready' ? 'success' : 'info'} dot>{useDesk().w.db.states[state]}</Badge>;
const ProjectCell = ({ s }: { s: Database | Redis }) => { const { w, world } = useDesk(); return s.app ? <><Go to={{ page: 'project', id: s.app, tab: 'environment' }}>{project(world, s.app)!.name}</Go><p><Mono className="text-xs text-text-secondary">{s.variable}</Mono></p></> : <Quiet>{w.db.notLinked}</Quiet>; };
function LinkCard({ kind, s }: { kind: Kind; s: Database | Redis }) {
  const { w, world, act } = useDesk(), t = w.store, [app, setApp] = useState(''), [variable, setVariable] = useState(kind === 'redis' ? 'REDIS_URL' : 'DATABASE_URL'), [ask, setAsk] = useState<Question | null>(null), name = s.app && project(world, s.app)!.name;
  return (
    <Card title={w.project.one} subtitle={t.linkAbout}>
      {s.app ? <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-text-primary">{t.linked} <Go to={{ page: 'project', id: s.app, tab: 'environment' }}>{name}</Go>, {t.as} <Mono>{s.variable}</Mono>. {t.after}</p><Button size="sm" variant="outline" onClick={() => setAsk({ title: t.unlink, text: t.unlinkNote(s.variable!, name!), yes: t.unlink, then: () => act((x) => unlink(x, kind, s.id)) })}>{t.unlink}</Button></div>
        : <form noValidate className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]" onSubmit={(e) => { e.preventDefault(); if (app && isKey(variable)) act((x) => link(x, kind, s.id, app, variable)); }}><Select id="link-project" label={w.project.one} value={app} onChange={(e) => setApp(e.target.value)} options={[{ value: '', label: w.choose }, ...world.projects.map((p) => ({ value: p.id, label: p.name }))]} /><Input id="link-variable" label={t.variable} className="font-mono" value={variable} onChange={(e) => setVariable(e.target.value.trim())} /><Button type="submit" disabled={!app || !isKey(variable)}>{t.link}</Button></form>}
      <Sure ask={ask} close={() => setAsk(null)} />
    </Card>
  );
}
function AddressCard({ kind, s, text }: { kind: Kind; s: Database | Redis; text: string }) {
  const { w, act } = useDesk(), t = w.store, [shown, setShown] = useState(false), [ask, setAsk] = useState<Question | null>(null);
  return (
    <Card title={t.address} headerRight={<div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={() => { if (!shown) act((x) => note(x, kind === 'redis' ? 'redisShown' : 'dbShown', s.name)); setShown(!shown); }}>{shown ? w.hide : w.show}</Button><Button size="sm" variant="outline" onClick={() => setAsk({ title: t.newPassword, text, yes: t.setNew, calm: true, then: () => { act((x) => newPassword(x, kind, s.id)); setShown(false); } })}>{t.newPassword}</Button></div>}>
      {shown ? <Copyable text={addressOf(kind, s)} /> : <p className="text-sm text-text-secondary">{t.hidden}</p>}
      <Sure ask={ask} close={() => setAsk(null)} />
    </Card>
  );
}
function BackupRows({ rows, named }: { rows: Backup[]; named?: boolean }) {
  const { w, f, act } = useDesk(), t = w.db, [restore, setRestore] = useState<Backup | null>(null), [ask, setAsk] = useState<Question | null>(null);
  return (
    <>
      <Rows caption={t.backups} rows={rows} empty={t.noBackups} name={(b) => `${b.label}, ${f.time(b.at)}`} columns={[
        ...(named ? [{ key: 'label', header: t.name, render: (b: Backup) => b.label }] : []), { key: 'at', header: t.made, render: (b) => f.time(b.at) }, { key: 'reason', header: t.kind, render: (b) => t.reasons[b.reason] }, { key: 'state', header: w.project.state, render: (b) => <Badge variant={b.state === 'ready' ? 'success' : 'info'} dot>{t.backupStates[b.state]}</Badge> },
        { key: 'size', header: t.size, render: (b) => (b.state === 'ready' ? f.size(b.size) : '') }, { key: 'until', header: t.kept, render: (b) => (b.until ? f.day(b.until) : t.youDelete) },
      ]} actions={[{ id: 'restore', label: t.restore, hidden: (b) => b.state !== 'ready', onClick: setRestore }, { id: 'download', label: w.download, hidden: (b) => b.state !== 'ready', onClick: (b) => save(`${b.label}.sql`, `-- ${b.label}, ${new Date(b.at).toISOString()}\n-- A made-up database: there is nothing in it.\n`) }, { id: 'delete', label: w.delete, destructive: true, onClick: (b) => setAsk({ title: t.deleteBackup, text: t.deleteBackupNote(b.label, f.time(b.at)), yes: w.delete, then: () => act((x) => removeBackup(x, b.id)) }) }]} />
      {restore && <CreateDatabase from={restore} close={() => setRestore(null)} />}
      <Sure ask={ask} close={() => setAsk(null)} />
    </>
  );
}
function CreateDatabase({ from, close }: { from?: Backup; close: () => void }) {
  const { w, world, f, act, go } = useDesk(), t = w.db, [name, setName] = useState(from ? `${from.label}_2` : ''), [backup, setBackup] = useState(from ? String(from.id) : ''), [tried, setTried] = useState(false), error = !/^[a-z][a-z0-9_]{0,40}$/.test(name) ? t.bad : world.databases.some((d) => d.name === name) ? w.taken : undefined;
  return (
    <Form title={from ? t.restore : t.create} label={t.create} close={close} send={() => { setTried(true); if (error) return false; const b = world.backups.find((x) => String(x.id) === backup); go({ page: 'database', id: act((x) => createDatabase(x, name, b ? b.size * 5 : undefined)).databases.at(-1)!.id }); }}>
      <Input id="db-name" label={t.name} required placeholder="my_app" hint={t.nameHint} error={tried ? error : undefined} value={name} onChange={(e) => setName(e.target.value)} />
      <Select id="db-content" label={t.content} value={backup} onChange={(e) => setBackup(e.target.value)} options={[{ value: '', label: t.emptyOne }, ...world.backups.filter((b) => b.state === 'ready').map((b) => ({ value: String(b.id), label: `${b.label}, ${f.time(b.at)} (${t.reasons[b.reason]})` }))]} />
    </Form>
  );
}
export function Databases() {
  const { w, world, f } = useDesk(), t = w.db, [adding, setAdding] = useState(false);
  return (
    <div className="space-y-4">
      <PageHeader title={w.pages.databases} subtitle={w.about.databases} />
      <Card title={t.all} headerRight={<Button size="sm" onClick={() => setAdding(true)}>{t.create}</Button>}><Rows caption={t.all} rows={world.databases} empty={t.empty} columns={[
        { key: 'name', header: t.name, render: (d) => <Go to={{ page: 'database', id: d.id }}>{d.name}</Go> }, { key: 'state', header: w.project.state, render: (d) => <StateBadge state={d.state} /> }, { key: 'app', header: w.project.one, render: (d) => <ProjectCell s={d} /> },
        { key: 'size', header: t.size, render: (d) => f.size(d.size) }, { key: 'connections', header: t.connections, render: (d) => d.connections }, { key: 'backup', header: t.backup, render: (d) => (d.backup ? f.time(d.backup) : <Quiet>{w.none}</Quiet>) },
      ]} /></Card>
      <Card title={t.dumps} subtitle={t.dumpsAbout}><BackupRows rows={world.backups.filter((b) => b.db === undefined)} named /></Card>
      {adding && <CreateDatabase close={() => setAdding(false)} />}
    </div>
  );
}
export function DatabasePage({ id }: { id: number }) {
  const { w, world, f, act, go } = useDesk(), t = w.db, d = world.databases.find((x) => x.id === id), [ask, setAsk] = useState<Question | null>(null);
  if (!d) return <Says kind="success" title={t.deleted} action={{ label: w.pages.databases, onClick: () => go({ page: 'databases' }) }}>{t.deletedNote}</Says>;
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold break-all text-text-primary">{d.name}</h1>
      <Card title={t.title}><Facts items={[{ label: w.project.state, value: <StateBadge state={d.state} /> }, { label: t.size, value: f.size(d.size) }, { label: t.open, value: t.most(d.connections) }, { label: t.backup, value: d.backup ? f.time(d.backup) : w.none }, { label: t.created, value: f.time(d.made) }]} /></Card>
      {d.state === 'ready' && <><LinkCard kind="databases" s={d} /><AddressCard kind="databases" s={d} text={w.store.passwordNote} />
        <Card title={t.backups} subtitle={t.backupsAbout} headerRight={<Button size="sm" onClick={() => act((x) => backUp(x, id))}>{t.backUp}</Button>}><BackupRows rows={world.backups.filter((b) => b.db === id)} /></Card>
        <Card title={t.deleteTitle} subtitle={t.deleteAbout}><div className="flex flex-wrap items-center gap-3"><Button variant="danger" disabled={!!d.app} onClick={() => setAsk({ title: t.deleteTitle, text: t.deleteNote(d.name), yes: w.delete, phrase: d.name, then: () => act((x) => deleteDatabase(x, id)) })}>{t.deleteTitle}</Button>{d.app && <Quiet>{w.store.inUse}</Quiet>}</div></Card></>}
      <Sure ask={ask} close={() => setAsk(null)} />
    </div>
  );
}

function RedisForm({ r, close }: { r?: Redis; close: () => void }) {
  const { w, world, act, go } = useDesk(), t = w.redis, [name, setName] = useState(''), [max, setMax] = useState(String(r?.max ?? 128)), [policy, setPolicy] = useState<Redis['policy']>(r?.policy ?? 'keep'), [tried, setTried] = useState(false), error = r ? undefined : !/^[a-z][a-z0-9-]{0,40}$/.test(name) ? w.needed : world.redis.some((x) => x.name === name) ? w.taken : undefined, size = Math.min(4096, Math.max(16, Math.round(+max) || 0));
  return (
    <Form title={r ? t.limits : t.create} label={r ? t.saveRestart : t.create} close={close} send={() => { setTried(true); if (error || !+max) return false; if (r) act((x) => limitRedis(x, r.id, size, policy)); else go({ page: 'redisOne', id: act((x) => createRedis(x, name, size, policy)).redis.at(-1)!.id }); }}>
      {r ? <p className="text-sm text-text-secondary">{t.restarts}</p> : <Input id="redis-name" label={w.db.name} required placeholder="shop" hint={t.nameHint} error={tried ? error : undefined} value={name} onChange={(e) => setName(e.target.value)} />}
      <Input id="redis-max" label={t.inMb} type="number" min={16} max={4096} required hint={t.inMbHint} error={tried && !+max ? w.needed : undefined} value={max} onChange={(e) => setMax(e.target.value)} />
      <Select id="redis-policy" label={t.full} options={[{ value: 'keep', label: t.keep }, { value: 'cache', label: t.cache }]} value={policy} onChange={(e) => setPolicy(e.target.value as Redis['policy'])} />
    </Form>
  );
}
export function RedisList() {
  const { w, world } = useDesk(), t = w.redis, [adding, setAdding] = useState(false);
  return (
    <div className="space-y-4">
      <PageHeader title={w.pages.redis} subtitle={w.about.redis} />
      <Card title={t.all} headerRight={<Button size="sm" onClick={() => setAdding(true)}>{t.create}</Button>}><Rows caption={t.all} rows={world.redis} empty={t.empty} columns={[
        { key: 'name', header: w.db.name, render: (r) => <Go to={{ page: 'redisOne', id: r.id }}>{r.name}</Go> }, { key: 'state', header: w.project.state, render: (r) => <StateBadge state={r.state} /> }, { key: 'app', header: w.project.one, render: (r) => <ProjectCell s={r} /> },
        { key: 'memory', header: t.memory, render: (r) => t.used(r.used, r.max) }, { key: 'clients', header: t.clients, render: (r) => r.clients }, { key: 'hits', header: t.hits, render: (r) => (r.hits ? `${r.hits} %` : w.none) },
      ]} /></Card>
      {adding && <RedisForm close={() => setAdding(false)} />}
    </div>
  );
}
function Keys({ r }: { r: Redis }) {
  const { w, f, act } = useDesk(), t = w.redis, [shown, setShown] = useState<RedisKey | null>(null);
  return (
    <Card title={t.tabs.keys} subtitle={t.keysAbout}>
      <Rows caption={t.tabs.keys} rows={r.keys.map((k) => ({ ...k, id: k.name }))} find={w.table.search} empty={t.noKeys} name={(k) => k.name} columns={[{ key: 'name', header: t.key, render: (k) => <Mono>{k.name}</Mono> }, { key: 'type', header: t.type, render: (k) => <Badge>{k.type}</Badge> }, { key: 'size', header: w.db.size, render: (k) => f.size(k.size) }, { key: 'ttl', header: t.expires, render: (k) => (k.ttl === null ? w.never : t.inTime(f.span(k.ttl))) }]} actions={[{ id: 'show', label: t.showValue, onClick: (k) => { setShown(k); act((x) => note(x, 'redisValue', r.name, k.name)); } }]} />
      {shown && <Window title={t.value} about={shown.name} close={() => setShown(null)}><Dark>{shown.value}</Dark></Window>}
    </Card>
  );
}
export function RedisPage({ id }: { id: number }) {
  const { w, world, f, act } = useDesk(), t = w.redis, r = world.redis.find((x) => x.id === id), [tab, setTab] = useState('keys'), [limits, setLimits] = useState(false), [ask, setAsk] = useState<Question | null>(null);
  if (!r) return <RedisList />;
  const count = (key: 'waiting' | 'active' | 'delayed' | 'failed' | 'completed') => ({ key, header: t[key], render: (q: Redis['queues'][number]) => f.n(q[key]) });
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold break-all text-text-primary">{r.name}</h1>
      <Card title="Redis" headerRight={r.state === 'ready' && <Button size="sm" variant="outline" onClick={() => setLimits(true)}>{t.limits}</Button>}><Facts items={[
        { label: w.project.state, value: <StateBadge state={r.state} /> }, { label: t.memory, value: t.used(r.used, r.max) }, { label: t.isFull, value: r.policy === 'cache' ? t.drops : t.keeps }, { label: t.clients, value: r.clients },
        { label: t.hits, value: r.hits ? `${r.hits} %` : w.none }, { label: t.ops, value: f.n(r.ops) }, { label: t.evicted, value: f.n(r.evicted) }, { label: t.since, value: f.span(world.now - r.made) },
      ]} /></Card>
      {r.state === 'ready' && <><LinkCard kind="redis" s={r} />
        <TabGroup label="Redis" lazy activeTab={tab} onTabChange={setTab} tabs={[
          { id: 'keys', label: t.tabs.keys, content: <Keys r={r} /> },
          { id: 'queues', label: t.tabs.queues, content: <Card title={t.tabs.queues} subtitle={t.queuesAbout}><Rows caption={t.tabs.queues} rows={r.queues.map((q) => ({ ...q, id: q.name }))} empty={t.noQueues} columns={[{ key: 'name', header: t.queue, render: (q) => q.name }, count('waiting'), count('active'), count('delayed'), count('failed'), count('completed')]} /></Card> },
          { id: 'slow', label: t.tabs.slow, content: <Card title={t.tabs.slow} subtitle={t.slowAbout}><Rows caption={t.tabs.slow} rows={r.slow.map((s) => ({ ...s, id: s.at }))} empty={t.noSlow} columns={[{ key: 'at', header: w.deploy.time, render: (s) => f.time(s.at) }, { key: 'ms', header: t.took, render: (s) => `${f.n(s.ms)} ms` }, { key: 'command', header: t.command, render: (s) => <Mono>{s.command}</Mono> }]} /></Card> },
        ]} />
        <AddressCard kind="redis" s={r} text={t.passwordNote} />
        <Card title={t.deleteTitle} subtitle={t.deleteAbout}><div className="flex flex-wrap items-center gap-3"><Button variant="danger" disabled={!!r.app} onClick={() => setAsk({ title: t.deleteTitle, text: t.deleteNote(r.name), yes: w.delete, phrase: r.name, then: () => act((x) => deleteRedis(x, id)) })}>{t.deleteTitle}</Button>{r.app && <Quiet>{w.store.inUse}</Quiet>}</div></Card></>}
      {limits && <RedisForm r={r} close={() => setLimits(false)} />}
      <Sure ask={ask} close={() => setAsk(null)} />
    </div>
  );
}

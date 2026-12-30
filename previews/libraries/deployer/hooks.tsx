'use client';
import { useState } from 'react';
import { Badge } from '@/modules/ui/Badge';
import { Button } from '@/modules/ui/Button';
import { Card } from '@/modules/ui/Card';
import { CheckboxGroup } from '@/modules/ui/CheckboxGroup';
import { Input } from '@/modules/ui/Input';
import { Select } from '@/modules/ui/Select';
import { Toggle } from '@/modules/ui/Toggle';
import { Copyable, Dark, Form, Mono, Quiet, Rows, Says, Sure, useDesk, Window, type Question } from './ui';
import { addHook, fireHook, hookLink, note, project, removeHook, removeWebhook, saveWebhook, tell, type Event, type Webhook } from './world';

const EVENTS: Event[] = ['deployment.ready', 'deployment.failed', 'app.crashed', 'error.new'];
export function DeployHooks({ app }: { app: string }) {
  const { w, world, f, act } = useDesk(), t = w.hook, [adding, setAdding] = useState(false), [name, setName] = useState(''), [tried, setTried] = useState(false), [link, setLink] = useState(''), [ask, setAsk] = useState<Question | null>(null), rows = world.hooks.filter((h) => h.app === app);
  return (
    <Card title={t.title} subtitle={t.about} headerRight={<Button size="sm" onClick={() => { setName(''); setTried(false); setAdding(true); }}>{t.add}</Button>}>
      <Rows caption={t.title} rows={rows} empty={t.empty} name={(h) => h.name} columns={[{ key: 'name', header: t.name, render: (h) => h.name }, { key: 'used', header: t.used, render: (h) => (h.used ? f.time(h.used) : <Quiet>{w.never}</Quiet>) }, { key: 'made', header: t.added, render: (h) => f.time(h.made) }]} actions={[{ id: 'call', label: t.call, onClick: (h) => act((x) => fireHook(x, h.id)) }, { id: 'delete', label: w.delete, destructive: true, onClick: (h) => setAsk({ title: t.deleteTitle, text: t.deleteNote(h.name), yes: w.delete, then: () => act((x) => removeHook(x, h.id)) }) }]} />
      {adding && <Form title={t.add} label={t.make} close={() => setAdding(false)} send={() => { setTried(true); if (!name.trim()) return false; setLink(hookLink(act((x) => addHook(x, app, name.trim())).hooks.at(-1)!)); }}><Input id="hook-name" label={t.name} required error={tried && !name.trim() ? w.needed : undefined} value={name} onChange={(e) => setName(e.target.value)} /></Form>}
      {link && <Window title={t.yours} close={() => setLink('')}><div className="space-y-4"><Says kind="warning">{t.once}</Says><Copyable text={link} /></div></Window>}
      <Sure ask={ask} close={() => setAsk(null)} />
    </Card>
  );
}
function Edit({ hook, app, close }: { hook?: Webhook; app?: string; close: () => void }) {
  const { w, world, act } = useDesk(), t = w.webhook, [url, setUrl] = useState(hook?.url ?? ''), [of, setOf] = useState(hook ? (hook.app ?? '') : (app ?? '')), [events, setEvents] = useState<string[]>(hook?.events ?? EVENTS), [on, setOn] = useState(hook?.on ?? true), [tried, setTried] = useState(false), good = /^https:\/\/[\w.-]+\.\w+\S*$/.test(url.trim());
  return (
    <Form title={hook ? t.edit : t.add} label={hook ? w.save : t.add} close={close} send={() => { setTried(true); if (!good || !events.length) return false; act((x) => saveWebhook(x, { id: hook?.id, url: url.trim(), app: of || undefined, events: events as Event[], on })); }}>
      <Input id="hook-url" label={t.address} type="url" required placeholder="https://example.com/hooks/deployer" error={tried && !good ? t.bad : undefined} value={url} onChange={(e) => setUrl(e.target.value)} />
      <Select id="hook-project" label={t.projects} value={of} onChange={(e) => setOf(e.target.value)} options={[{ value: '', label: t.everyProject }, ...world.projects.map((p) => ({ value: p.id, label: p.name }))]} />
      <CheckboxGroup legend={t.events} options={EVENTS.map((e) => ({ value: e, label: e }))} selected={events} onChange={setEvents} error={tried && !events.length ? w.needed : undefined} />
      <Toggle id="hook-on" label={t.active} description={t.activeAbout} checked={on} onChange={setOn} />
    </Form>
  );
}
export function Webhooks({ app }: { app?: string }) {
  const { w, world, f, act } = useDesk(), t = w.webhook, [editing, setEditing] = useState<Webhook | 'new' | null>(null), [seen, setSeen] = useState<number | null>(null), [secret, setSecret] = useState(''), [ask, setAsk] = useState<Question | null>(null), rows = world.webhooks.filter((h) => !app || !h.app || h.app === app), shown = rows.find((h) => h.id === seen);
  return (
    <Card title={t.title} subtitle={t.about} headerRight={<Button size="sm" onClick={() => setEditing('new')}>{t.add}</Button>}>
      <Rows caption={t.title} rows={rows} empty={t.empty} name={(h) => h.url} columns={[
        { key: 'url', header: t.address, render: (h) => <div className="space-y-1"><p className="max-w-md break-all whitespace-normal">{h.url}</p>{!h.on && <Badge>{t.off}</Badge>}</div> }, { key: 'app', header: t.projects, render: (h) => (h.app ? project(world, h.app)?.name : t.every) },
        { key: 'events', header: t.events, render: (h) => <span className="block max-w-xs font-mono text-xs break-words whitespace-normal text-text-secondary">{h.events.join(', ')}</span> }, { key: 'last', header: t.last, render: (h) => (h.sent[0] ? <Badge variant="success" dot>{t.arrived}</Badge> : <Quiet>{w.none}</Quiet>) },
      ]} actions={[{ id: 'sent', label: t.deliveries, onClick: (h) => setSeen(h.id) }, { id: 'test', label: t.test, hidden: (h) => !h.on, onClick: (h) => { act((x) => tell(x, 'test', undefined, {}, h.id)); setSeen(h.id); } }, { id: 'edit', label: w.edit, onClick: setEditing }, { id: 'secret', label: t.secret, onClick: (h) => { setSecret(h.secret); act((x) => note(x, 'webhookShown', h.url)); } }, { id: 'delete', label: w.delete, destructive: true, onClick: (h) => setAsk({ title: t.deleteTitle, text: t.deleteNote(h.url), yes: w.delete, then: () => act((x) => removeWebhook(x, h.id)) }) }]} />
      {editing && <Edit app={app} hook={editing === 'new' ? undefined : editing} close={() => setEditing(null)} />}
      {secret && <Window title={t.secretOf} close={() => setSecret('')}><div className="space-y-4"><p className="text-sm text-text-secondary">{t.secretAbout}</p><Copyable text={secret} /></div></Window>}
      {shown && <Window title={t.deliveries} wide close={() => setSeen(null)}><Rows caption={t.deliveries} rows={shown.sent} empty={t.none} open={(d) => <Dark>{d.body}</Dark>} columns={[{ key: 'event', header: t.event, render: (d) => <><Mono className="text-xs">{d.event}</Mono><p className="text-xs text-text-secondary">{f.time(d.at)}</p></> }, { key: 'code', header: t.result, render: (d) => <span className="flex items-center gap-2"><Badge variant="success" dot>{t.arrived}</Badge><Quiet>HTTP {d.code}</Quiet></span> }]} /></Window>}
      <Sure ask={ask} close={() => setAsk(null)} />
    </Card>
  );
}

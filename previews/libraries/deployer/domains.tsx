'use client';
import { useState } from 'react';
import { Badge } from '@/modules/ui/Badge';
import { Button } from '@/modules/ui/Button';
import { Card } from '@/modules/ui/Card';
import { Input } from '@/modules/ui/Input';
import { PageHeader } from '@/modules/ui/PageHeader';
import { Form, Go, Mono, Quiet, Rows, Sure, useDesk, type Question } from './ui';
import { addDomain, isHost, makePrimary, project, removeDomain, type Domain } from './world';

const STATE = { dns: 'warning', issuing: 'info', active: 'success' } as const;
function useColumns() {
  const { w, f } = useDesk(), t = w.domain;
  return {
    name: { key: 'host', header: t.one, render: (d: Domain) => <span className="flex flex-wrap items-center gap-2"><span className="break-all">{d.host}</span>{d.primary && <Badge>{t.primary}</Badge>}</span> },
    rest: [{ key: 'state', header: w.project.state, render: (d: Domain) => <Badge variant={STATE[d.state]} dot>{t.states[d.state]}</Badge> }, { key: 'until', header: t.certificate, render: (d: Domain) => (d.until ? <><p>Let&apos;s Encrypt</p><p className="text-sm text-text-secondary">{w.until(f.day(d.until))}</p></> : <Quiet>{w.none}</Quiet>) }],
  };
}
export function Domains() {
  const { w, world } = useDesk(), { name, rest } = useColumns(), t = w.domain;
  return <div className="space-y-4"><PageHeader title={w.pages.domains} subtitle={w.about.domains} /><Card title={t.all}><Rows caption={t.all} rows={world.domains} empty={t.empty} columns={[name, { key: 'app', header: w.project.one, render: (d) => <Go to={{ page: 'project', id: d.app, tab: 'domains' }}>{project(world, d.app)!.name}</Go> }, ...rest]} /></Card></div>;
}
function Add({ app, close }: { app: string; close: () => void }) {
  const { w, world, act } = useDesk(), t = w.domain, [host, setHost] = useState(''), [tried, setTried] = useState(false), clean = host.trim().toLowerCase().replace(/^https?:\/\/|\/.*$/g, ''), error = !isHost(clean) ? t.bad : world.domains.some((d) => d.host === clean) ? w.taken : undefined;
  return <Form title={t.add} label={t.add} close={close} send={() => { setTried(true); if (error) return false; act((x) => addDomain(x, app, clean)); }}><Input id="host" label={t.one} required placeholder="shop.example.com" error={tried ? error : undefined} value={host} onChange={(e) => setHost(e.target.value)} /></Form>;
}
export function ProjectDomains({ app }: { app: string }) {
  const { w, world, act } = useDesk(), { name, rest } = useColumns(), t = w.domain, [adding, setAdding] = useState(false), [ask, setAsk] = useState<Question | null>(null), rows = world.domains.filter((d) => d.app === app), waiting = rows.filter((d) => d.state === 'dns');
  return (
    <div className="space-y-4">
      <Card title={t.title} subtitle={t.about} headerRight={<Button size="sm" onClick={() => setAdding(true)}>{t.add}</Button>}>
        <Rows caption={t.title} rows={rows} empty={t.empty} columns={[name, ...rest]} name={(d) => d.host} actions={[{ id: 'primary', label: t.makePrimary, hidden: (d) => d.primary, onClick: (d) => act((x) => makePrimary(x, d.id)) }, { id: 'remove', label: t.remove, destructive: true, onClick: (d) => setAsk({ title: t.removeTitle, text: t.removeNote(d.host), yes: t.remove, then: () => act((x) => removeDomain(x, d.id)) }) }]} />
      </Card>
      {waiting.length > 0 && <Card title={t.dns} subtitle={t.dnsAbout}><Rows caption={t.dns} rows={waiting} empty={t.empty} columns={[{ key: 'type', header: t.type, render: () => 'A' }, { key: 'host', header: t.name, render: (d) => <Mono>{d.host}</Mono> }, { key: 'value', header: t.value, render: () => <Mono>203.0.113.10</Mono> }]} /></Card>}
      {adding && <Add app={app} close={() => setAdding(false)} />}
      <Sure ask={ask} close={() => setAsk(null)} />
    </div>
  );
}

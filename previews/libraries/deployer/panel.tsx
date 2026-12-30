'use client';
import { Badge } from '@/modules/ui/Badge';
import { Card } from '@/modules/ui/Card';
import { PageHeader } from '@/modules/ui/PageHeader';
import { ring } from '../Frame';
import { Webhooks } from './hooks';
import { Facts, Rows, useDesk, type Route } from './ui';
import type { Action } from './world';

type Section = Extract<Route, { page: 'set' }>['id'];
export function SettingsPage() {
  const { w, go } = useDesk(), t = w.panel;
  const all: [Section, string, string][] = [['github', t.github, t.githubAbout], ['webhooks', w.webhook.title, t.webhooksAbout], ['signIn', t.signIn, t.signInAbout], ['account', t.account, t.accountAbout], ['audit', t.audit, t.auditAbout]];
  return <div className="space-y-4"><PageHeader title={w.pages.settings} /><ul className="grid gap-4 sm:grid-cols-2">{all.map(([id, title, about]) => <li key={id}><button type="button" onClick={() => go({ page: 'set', id })} className={`block h-full w-full rounded-xl border border-border bg-surface-raised p-4 text-start shadow-sm transition-colors hover:border-border-focus ${ring}`}><span className="block font-medium text-text-primary">{title}</span><span className="mt-1 block text-sm text-text-secondary">{about}</span></button></li>)}</ul></div>;
}
const WARNING: Action[] = ['projectDeleted', 'canceled', 'wentBack', 'stopped', 'envRemoved', 'envExported', 'domainRemoved', 'dbDeleted', 'dbPassword', 'dbUnlinked', 'backupDeleted', 'redisDeleted', 'redisPassword', 'redisUnlinked', 'cronDeleted', 'hookDeleted', 'webhookDeleted', 'webhookShown', 'passwordRemoved'];
export function SectionPage({ id }: { id: Section }) {
  const { w, world, f } = useDesk(), t = w.panel, title = { github: t.github, webhooks: w.webhook.title, signIn: t.signIn, account: t.account, audit: t.audit }[id];
  return (
    <div className="space-y-4">
      <PageHeader title={title} />
      {id === 'webhooks' && <Webhooks />}
      {id === 'github' && <Card title={t.access} subtitle={t.accessAbout}><Rows caption={t.access} rows={[{ id: 'pine-street' }]} empty={w.none} columns={[{ key: 'id', header: w.db.name, render: (r) => r.id }, { key: 'kind', header: t.kind, render: () => t.connection }, { key: 'call', header: t.lastCall, render: () => f.time(Math.max(...world.all.filter((d) => d.trigger === 'push').map((d) => d.asked))) }]} /></Card>}
      {id === 'signIn' && <Card title={t.signIn} subtitle={t.signInAbout}><Rows caption={t.signIn} rows={[{ id: 'owner' as const, ok: true }, { id: 'editor' as const, ok: false }]} empty={w.none} columns={[{ key: 'id', header: t.role, render: (r) => t.roles[r.id] }, { key: 'ok', header: w.project.state, render: (r) => <Badge variant={r.ok ? 'success' : 'neutral'} dot>{r.ok ? t.allowed : t.refused}</Badge> }]} /></Card>}
      {id === 'account' && <Card title={t.account}><Facts items={[{ label: t.signedIn, value: w.user }, { label: t.factor, value: t.factorOn }]} /></Card>}
      {id === 'audit' && <Rows caption={t.audit} rows={world.audit} size={25} find={w.table.search} empty={t.noEntries} columns={[{ key: 'at', header: w.deploy.time, render: (e) => f.time(e.at) }, { key: 'action', header: t.action, find: (e) => w.actions[e.action], render: (e) => <Badge variant={e.action === 'signedIn' ? 'success' : WARNING.includes(e.action) ? 'warning' : 'neutral'}>{w.actions[e.action]}</Badge> }, { key: 'target', header: t.target, render: (e) => <span className="whitespace-nowrap">{e.target}</span> }, { key: 'detail', header: t.detail, hideBelow: 'sm', render: (e) => e.detail ?? '' }]} />}
    </div>
  );
}

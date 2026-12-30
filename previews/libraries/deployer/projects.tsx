'use client';
import { useState } from 'react';
import { faPlus } from '@fortawesome/free-solid-svg-icons';
import { Badge } from '@/modules/ui/Badge';
import { Button } from '@/modules/ui/Button';
import { Card } from '@/modules/ui/Card';
import { Input } from '@/modules/ui/Input';
import { LogViewer } from '@/modules/ui/LogViewer';
import { PageHeader } from '@/modules/ui/PageHeader';
import { Select } from '@/modules/ui/Select';
import { TabGroup } from '@/modules/ui/TabGroup';
import { Textarea } from '@/modules/ui/Textarea';
import { Toggle } from '@/modules/ui/Toggle';
import { Icon } from '../Frame';
import { Crons } from './crons';
import { Deployments, Newest, saveLog } from './deployments';
import { ProjectDomains } from './domains';
import { Environment } from './environment';
import { Errors } from './errors';
import { DeployHooks, Webhooks } from './hooks';
import { AppBadge, Facts, Go, Mono, Quiet, Rows, Says, Sure, useDesk, type Question, type Tab } from './ui';
import { addProject, control, deploy, get, hostOf, latest, PRESETS, project, proposal, removeProject, REPOS, resume, saveSettings, setPassword, slugOf, type Project, type Settings } from './world';

const AddButton = () => { const { w, go } = useDesk(); return <Button size="sm" iconLeft={<Icon icon={faPlus} className="h-3 w-3" />} onClick={() => go({ page: 'new' })}>{w.project.add}</Button>; };
export function ProjectList() {
  const { w, world, f } = useDesk(), t = w.project;
  return <Rows caption={w.pages.projects} rows={world.projects} size={25} find={t.search} empty={w.none} columns={[
    { key: 'name', header: t.one, render: (p) => <Go to={{ page: 'project', id: p.id, tab: 'deployments' }} className="font-medium">{p.name}</Go> },
    { key: 'state', header: t.state, render: (p) => <span className="flex flex-wrap gap-1"><AppBadge state={p.state} /><Newest app={p.id} />{p.stale && <Badge variant="warning">{t.stale}</Badge>}</span> },
    { key: 'branch', header: t.branch, hideBelow: 'sm', render: (p) => p.branch }, { key: 'head', header: t.newest, hideBelow: 'md', render: (p) => <Mono>{p.head.hash}</Mono> },
    { key: 'disk', header: t.disk, hideBelow: 'lg', render: (p) => (p.live ? f.size(p.disk[0] + p.disk[1] + p.disk[2]) : '') }, { key: 'last', header: t.last, hideBelow: 'md', render: (p) => { const d = latest(world, p.id); return d ? f.time(d.asked) : ''; } },
  ]} />;
}
export function Overview() {
  const { w } = useDesk(), t = w.project;
  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3"><PageHeader title={w.pages.overview} /><AddButton /></div>
      <ProjectList />
      <Card title={t.services} subtitle={t.servicesAbout}><dl className="divide-y divide-border">{['PostgreSQL', 'Redis', 'Worker'].map((x) => <div key={x} className="flex items-center justify-between py-2 first:pt-0 last:pb-0"><dt className="text-sm text-text-primary">{x}</dt><dd><Badge variant="success" dot>{t.running}</Badge></dd></div>)}</dl></Card>
    </div>
  );
}
export const Projects = () => { const { w } = useDesk(); return <div className="space-y-4"><div className="flex items-start justify-between gap-3"><PageHeader title={w.pages.projects} /><AddButton /></div><ProjectList /></div>; };

function AppCard({ p }: { p: Project }) {
  const { w, world, f, act } = useDesk(), t = w.project, [ask, setAsk] = useState<Question | null>(null), live = get(world, p.live), on = p.state === 'running' || p.state === 'again', host = hostOf(world, p.id);
  const send = (what: 'start' | 'stop' | 'restart') => act((x) => control(x, p.id, what));
  return (
    <Card title={t.app} headerRight={live && <div className="flex flex-wrap gap-2">
      {on && p.runs === 'server' && <Button size="sm" variant="outline" disabled={p.state === 'again'} onClick={() => send('restart')}>{t.restart}</Button>}
      {on ? <Button size="sm" variant="outline" onClick={() => setAsk({ title: t.stopTitle, text: t.stopNote, yes: t.stop, then: () => send('stop') })}>{t.stop}</Button> : <Button size="sm" onClick={() => send('start')}>{t.start}</Button>}
    </div>}>
      <Facts items={[
        { label: t.state, value: <AppBadge state={p.state} /> }, { label: t.address, value: live && host ? <Mono>{host}</Mono> : live ? t.noDomain : t.afterFirst },
        { label: t.live, value: live ? <Go to={{ page: 'deployment', id: live.id }}>{w.deploy.one(live.n)}</Go> : w.none }, { label: t.memory, value: p.memory ? `${p.memory} MB` : w.none },
        ...(p.runs === 'server' ? [{ label: t.cpu, value: p.memory ? t.ofCore(f.n(p.cpu)) : w.none }] : []),
        { label: t.disk, value: p.live ? <>{f.size(p.disk[0] + p.disk[1] + p.disk[2])} <Quiet>{t.parts(f.size(p.disk[0]), f.size(p.disk[1]), f.size(p.disk[2]))}</Quiet></> : t.notMeasured },
      ]} />
      <Sure ask={ask} close={() => setAsk(null)} />
    </Card>
  );
}
function Logs({ p }: { p: Project }) {
  const { w } = useDesk(), t = w.logs, [only, setOnly] = useState(false), lines = only ? p.lines.filter((l) => l.severity === 'error') : p.lines;
  return (
    <Card title={t.title} subtitle={t.about} headerRight={<div className="flex flex-wrap gap-2"><Button size="sm" variant={only ? 'primary' : 'outline'} aria-pressed={only} onClick={() => setOnly(!only)}>{t.only}</Button>{lines.length > 0 && <Button size="sm" variant="outline" onClick={() => saveLog(`${p.id}-app.log`, lines)}>{w.download}</Button>}</div>}>
      <LogViewer lines={lines} height={window.innerWidth < 640 ? 320 : 520} defaultFollow defaultWrap facetFields={[]} messages={{ ...w.log, noLines: only ? t.noErrors : t.empty }} />
    </Card>
  );
}
export function ProjectPage({ id, tab }: { id: string; tab: Tab }) {
  const { w, world, act, go } = useDesk(), t = w.project, p = project(world, id);
  if (!p) return <Projects />;
  const send = (noCache: boolean) => { go({ page: 'deployment', id: latest(act((x) => deploy(x, id, noCache)), id)!.id }); };
  const tabs: [Tab, React.ReactNode][] = [
    ['deployments', <Deployments key="d" app={id} />], ['logs', <Logs key="l" p={p} />], ...(p.runs === 'server' ? [['errors', <Errors key="e" app={id} />], ['crons', <Crons key="c" app={id} />]] as [Tab, React.ReactNode][] : []),
    ['domains', <ProjectDomains key="o" app={id} />], ['environment', <Environment key="v" app={id} />], ['webhooks', <div key="w" className="space-y-4"><DeployHooks app={id} /><Webhooks app={id} /></div>], ['settings', <ProjectSettings key="s" p={p} />],
  ];
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="min-w-0 text-xl font-semibold break-words text-text-primary">{p.name}</h1><div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => send(true)}>{t.noCache}</Button><Button onClick={() => send(false)}>{t.now}</Button></div></div>
      {p.auto && p.paused && <Says kind="warning" title={t.heldTitle} action={{ label: t.resume, onClick: () => act((x) => resume(x, id)) }}>{t.held}</Says>}
      {p.stale && <Says kind="warning">{t.staleNote}</Says>}
      <AppCard p={p} />
      <Card title={t.source}><Facts items={[{ label: t.repository, value: <Mono>{p.repo}</Mono> }, { label: t.branch, value: p.folder ? t.folder(p.branch, p.folder) : p.branch }, { label: t.seen, value: p.head.hash, mono: true }, { label: t.every, value: !p.auto ? t.off : p.paused ? t.paused : t.on }]} /></Card>
      <TabGroup label={t.one} lazy activeTab={tab} onTabChange={(to) => go({ page: 'project', id, tab: to as Tab })} tabs={tabs.map(([key, content]) => ({ id: key, label: t.tabs[key], content }))} />
    </div>
  );
}

type Set = <K extends keyof Settings>(key: K, value: Settings[K]) => void;
function BuildFields({ s, set, missing }: { s: Settings; set: Set; missing: boolean }) {
  const { w } = useDesk(), t = w.settings, server = s.runs === 'server';
  const line = (key: 'install' | 'build' | 'start' | 'worker' | 'release' | 'health' | 'output', label: string, hint?: string, required = false) => <Input id={key} label={label} hint={hint} required={required} error={required && missing && !s[key].trim() ? w.needed : undefined} value={s[key]} spellCheck={false} onChange={(e) => set(key, e.target.value)} />;
  const pick = <T extends string>(names: Record<T, string>) => (Object.keys(names) as T[]).map((value) => ({ value, label: names[value] }));
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Select id="preset" label={t.preset} options={pick(t.presets)} value={s.preset} onChange={(e) => { const to = e.target.value as Settings['preset']; set('preset', to); for (const [k, v] of Object.entries(PRESETS[to])) set(k as 'install', v); }} />
      <Select id="runs" label={t.runs} options={pick(t.kinds)} value={s.runs} onChange={(e) => set('runs', e.target.value as Settings['runs'])} />
      {line('install', t.install)}{line('build', t.buildCommand, t.buildHint)}
      {server ? <>{line('start', t.start, undefined, true)}{line('worker', t.worker, t.workerHint)}{line('release', t.release, t.releaseHint)}{line('health', t.health, t.healthHint)}<Select id="strategy" label={t.strategy} options={pick(t.strategies)} value={s.strategy} onChange={(e) => set('strategy', e.target.value as Settings['strategy'])} /></> : line('output', t.output, t.outputHint, true)}
      <div className="sm:col-span-2"><Toggle id="auto" label={t.auto} description={t.autoAbout} checked={s.auto} onChange={(v) => set('auto', v)} /></div>
    </div>
  );
}
const complete = (s: Settings) => s.name.trim() && s.branch.trim() && (s.runs === 'server' ? s.start.trim() : s.output.trim());
const useSettings = (from: Settings): [Settings, Set] => { const [s, put] = useState(from); return [s, (key, value) => put((x) => ({ ...x, [key]: value }))]; };
const settingsOf = ({ name, repo, branch, folder, preset, runs, install, build, start, worker, release, health, output, strategy, auto, headers, redirects, showErrors }: Project): Settings => ({ name, repo, branch, folder, preset, runs, install, build, start, worker, release, health, output, strategy, auto, headers, redirects, showErrors });
function ProjectSettings({ p }: { p: Project }) {
  const { w, act, go } = useDesk(), t = w.settings, [s, set] = useSettings(settingsOf(p)), [tried, setTried] = useState(false), [saved, setSaved] = useState(false), [ask, setAsk] = useState<Question | null>(null), [visitor, setVisitor] = useState(p.access), [secret, setSecret] = useState('');
  const line = (key: 'name' | 'branch', label: string) => <Input id={key} label={label} required error={tried && !s[key].trim() ? w.needed : undefined} value={s[key]} onChange={(e) => set(key, e.target.value)} />;
  return (
    <div className="space-y-4">
      <form noValidate className="space-y-4" onSubmit={(e) => { e.preventDefault(); setTried(true); setSaved(!!complete(s)); if (complete(s)) act((x) => saveSettings(x, p.id, s)); }}>
        <Card title={t.project}>{line('name', t.name)}</Card>
        <Card title={w.project.source}><div className="grid gap-4 sm:grid-cols-2"><Input id="repo" label={w.project.repository} value={`https://github.com/${s.repo}`} readOnly className="sm:col-span-2" /><Select id="access" label={t.access} options={[{ value: 'a', label: t.connection }]} value="a" onChange={() => { /* there is only one */ }} />{line('branch', w.project.branch)}<Input id="folder" label={t.folder} hint={t.folderHint} value={s.folder} onChange={(e) => set('folder', e.target.value)} /></div></Card>
        <Card title={t.build}><BuildFields s={s} set={set} missing={tried} /></Card>
        <Card title={t.headers} subtitle={t.headersAbout}><Textarea id="headers" label={t.headers} rows={5} className="font-mono" spellCheck={false} placeholder={'X-Frame-Options: DENY\n\n/assets/*\nCache-Control: public, max-age=31536000, immutable'} hint={t.headersHint} value={s.headers} onChange={(e) => set('headers', e.target.value)} /></Card>
        <Card title={t.redirects} subtitle={t.redirectsAbout}><Textarea id="redirects" label={t.redirects} rows={3} className="font-mono" spellCheck={false} placeholder={'/old /new\n/blog/* /news/* 301'} hint={t.redirectsHint} value={s.redirects} onChange={(e) => set('redirects', e.target.value)} /></Card>
        {s.runs === 'server' && <Card title={t.errorPage} subtitle={t.errorPageAbout}><Toggle id="showErrors" label={t.showErrors} description={t.showErrorsAbout} checked={s.showErrors} onChange={(v) => set('showErrors', v)} /></Card>}
        {saved && <Says kind="success">{t.saved}</Says>}
        <Button type="submit">{w.save}</Button>
      </form>
      <Card title={t.password} subtitle={p.access ? t.passwordOn : t.passwordOff}>
        <form noValidate className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (visitor.trim() && secret) { act((x) => setPassword(x, p.id, visitor.trim())); setSecret(''); } }}>
          <div className="grid gap-4 sm:grid-cols-2"><Input id="visitor" label={t.visitor} autoComplete="off" value={visitor} onChange={(e) => setVisitor(e.target.value)} /><Input id="secret" type="password" label={t.password} autoComplete="new-password" hint={t.notAgain} value={secret} onChange={(e) => setSecret(e.target.value)} /></div>
          <div className="flex flex-wrap gap-2"><Button type="submit">{t.setPassword}</Button>{p.access && <Button variant="outline" onClick={() => { act((x) => setPassword(x, p.id, '')); setVisitor(''); }}>{t.removePassword}</Button>}</div>
        </form>
      </Card>
      <Card title={t.deleteTitle} subtitle={t.deleteAbout}><Button variant="danger" onClick={() => setAsk({ title: t.deleteTitle, text: t.deleteNote(p.name), yes: w.delete, phrase: slugOf(p.name), then: () => { act((x) => removeProject(x, p.id)); go({ page: 'projects' }); } })}>{t.deleteTitle}</Button></Card>
      <Sure ask={ask} close={() => setAsk(null)} />
    </div>
  );
}

function Details({ from, back }: { from: Settings; back: () => void }) {
  const { w, act, go, world } = useDesk(), t = w.fresh, [s, set] = useSettings(from), [slug, setSlug] = useState(slugOf(from.name)), [tried, setTried] = useState(false), taken = !!project(world, slug) || world.projects.some((p) => slugOf(p.name) === slug);
  return (
    <form noValidate className="space-y-4" onSubmit={(e) => { e.preventDefault(); setTried(true); if (!complete(s) || !slug || taken) return; act((x) => addProject(x, slug, s)); go({ page: 'project', id: slug, tab: 'environment' }); }}>
      <Says kind="success">{t.found(s.branch, 'a41c09e')}</Says>
      <Card title={w.settings.project}><div className="grid gap-4 sm:grid-cols-2"><Input id="name" label={w.settings.name} required error={tried && !s.name.trim() ? w.needed : undefined} value={s.name} onChange={(e) => set('name', e.target.value)} /><Input id="slug" label={t.short} required hint={t.shortHint} error={tried && !slug ? w.needed : taken ? w.taken : undefined} value={slug} onChange={(e) => setSlug(slugOf(e.target.value))} /></div></Card>
      <Card title={w.settings.build} subtitle={t.proposed}><BuildFields s={s} set={set} missing={tried} /></Card>
      <div className="flex gap-2"><Button type="submit">{w.project.add}</Button><Button variant="ghost" onClick={back}>{t.back}</Button></div>
      <p className="text-sm text-text-secondary">{t.later}</p>
    </form>
  );
}
export function NewProject() {
  const { w, world, f, go } = useDesk(), t = w.fresh, [from, setFrom] = useState<Settings | null>(null), [address, setAddress] = useState(''), [branch, setBranch] = useState(''), [folder, setFolder] = useState(''), [bad, setBad] = useState(false);
  const check = () => { const m = /^(?:https:\/\/)?github\.com\/([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/.exec(address.trim()); setBad(!m); if (m) setFrom({ ...proposal(m[1]), branch: branch.trim() || 'main', folder: folder.trim() }); };
  return (
    <div className="space-y-4">
      <PageHeader title={w.project.add} />
      {from ? <Details from={from} back={() => setFrom(null)} /> : <>
        <Card title={t.from}>
          <Rows caption={t.from} rows={REPOS.map((r) => ({ ...r, id: r.repo }))} find={w.table.search} empty={w.none} columns={[
            { key: 'repo', header: w.project.repository, render: (r) => <div className="space-y-1"><div className="flex flex-wrap items-center gap-2"><span className="break-all">{r.repo}</span>{r.hidden && <Badge>{t.private}</Badge>}{world.projects.some((p) => p.repo === r.repo) && <Badge variant="success">{t.added}</Badge>}</div><div className="text-xs text-text-secondary">{t.push} {f.time(world.now - r.ago)}</div></div> },
            { key: 'add', header: '', align: 'right', render: (r) => { const p = world.projects.find((x) => x.repo === r.repo); return p ? <Button size="sm" variant="outline" aria-label={`${t.open}: ${r.repo}`} onClick={() => go({ page: 'project', id: p.id, tab: 'deployments' })}>{t.open}</Button> : <Button size="sm" aria-label={`${t.add}: ${r.repo}`} onClick={() => setFrom(proposal(r.repo))}>{t.add}</Button>; } },
          ]} />
          <p className="mt-3 text-sm text-text-secondary">{t.missing}</p>
        </Card>
        <Card title={t.byAddress} subtitle={t.byAddressAbout}>
          <form noValidate className="space-y-4" onSubmit={(e) => { e.preventDefault(); check(); }}>
            <Input id="address" label={t.address} required placeholder="https://github.com/owner/repository" error={bad ? t.bad : undefined} value={address} onChange={(e) => setAddress(e.target.value)} />
            <div className="grid gap-4 sm:grid-cols-2"><Input id="from-branch" label={w.project.branch} hint={t.branchHint} value={branch} onChange={(e) => setBranch(e.target.value)} /><Input id="from-folder" label={w.settings.folder} hint={t.folderHint} value={folder} onChange={(e) => setFolder(e.target.value)} /></div>
            <Button type="submit">{t.check}</Button>
          </form>
        </Card>
      </>}
    </div>
  );
}

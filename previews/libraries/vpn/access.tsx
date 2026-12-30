'use client';
import { useState } from 'react';
import { faArrowDown, faArrowUp, faBan, faCheck, faMinus, faPlus, faTrash, faXmark } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { Button } from '@/modules/ui/Button';
import { Checkbox } from '@/modules/ui/Checkbox';
import { Input } from '@/modules/ui/Input';
import { SearchBar } from '@/modules/ui/SearchBar';
import { Select } from '@/modules/ui/Select';
import { Toggle } from '@/modules/ui/Toggle';
import { Choice, Icon } from '../Frame';
import { DeviceState, Flows, iconOf, stateOf, Subject, useOut, whyOf, type Of } from './subject';
import { Code, Dialog, Meter, Mono, Panel, Rows, StateBadge, targetName, Two, useDesk } from './ui';
import { addDevice, addGroup, addRule, addUser, CATEGORIES, checkNew, checkSite, clients, closedFor, gateways, groupOf, groupsOf, mayOpen, mayReach, moveRule, nft, reaches, regroup, removeRule, roomForDevices, saveFilter, saveGroup, SERVICES, setUser, SITES, sources, switchRule, targets, userOf, type Category, type Device, type Os, type Service, type Target, type User } from './world';

type Shown = 'all' | 'online' | 'offline' | 'banned' | 'revoked';
export function Devices() {
  const d = useDesk(), { w, t, f, world, act } = d, all = clients(t), out = useOut();
  const [text, setText] = useState(''), [filter, setFilter] = useState<Shown>('all'), [open, setOpen] = useState<Of | null>(null);
  const [adding, setAdding] = useState(false), [tried, setTried] = useState(false), [form, setForm] = useState({ name: '', user: '', os: 'windows' as Os });
  const room = roomForDevices(t), wrong = checkNew(form.name, t.devices), q = text.trim().toLocaleLowerCase(d.lang);
  const rows = all.filter((x) => { const s = stateOf(t, x); return (filter === 'all' || s === filter || (filter === 'offline' && s === 'back')) && (!q || [x.name, x.ip, userOf(t, x)?.name].some((v) => v?.toLocaleLowerCase(d.lang).includes(q))); });
  const ends = (y: Device) => Math.round((y.until - world.now) / 86400e3);
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-48 flex-1 sm:max-w-xs"><SearchBar id="find-device" label={w.search} placeholder={w.search} clearLabel={w.clear} value={text} onChange={setText} onClear={() => setText('')} /></div>
        <Choice label={w.state} options={['all', 'online', 'offline', 'banned', 'revoked'] as const} value={filter} name={(v) => w.filter[v]} onChange={setFilter} />
        <div className="ms-auto flex items-center gap-3"><span className="text-xs text-text-secondary max-sm:hidden">{room > 0 ? w.left(f.n(room)) : w.fullPlan}</span><Button size="sm" disabled={room <= 0} onClick={() => { setForm({ name: '', user: t.users[0].id, os: 'windows' }); setTried(false); setAdding(true); }}><Icon icon={faPlus} /> {w.addDevice}</Button></div>
      </div>
      <Panel flush>
        <Rows caption={w.pages.devices} rows={rows} id={(y) => y.id} empty={w.nothing} onOpen={(y) => setOpen({ kind: 'device', id: y.id })} columns={[
          { key: 'name', header: w.device, render: (y) => <span className="flex items-center gap-2.5"><Icon icon={iconOf(y)} className="h-3.5 w-3.5 text-text-secondary" /><Two a={y.name} b={userOf(t, y)?.name} /></span> },
          { key: 'state', header: w.state, render: (y) => <DeviceState x={y} /> },
          { key: 'ip', header: w.address, hideBelow: 'md', render: (y) => (y.ip ? <Mono>{y.ip}</Mono> : <span className="text-xs text-text-secondary">{y.revoked ? '–' : w.noIp}</span>) },
          { key: 'group', header: w.group, hideBelow: 'lg', render: (y) => groupOf(t, y).name },
          { key: 'at', header: w.server, hideBelow: 'lg', render: (y) => t.servers.find((g) => g.id === y.session?.server)?.name ?? '–' },
          { key: 'data', header: w.data, hideBelow: 'md', render: (y) => { const g = groupOf(t, y); return <Meter value={y.used} of={g.quota} label={`${w.data}: ${y.name}`} text={w.of(f.gb(y.used), f.gb(g.quota))} />; } },
          { key: 'cert', header: w.certificate, hideBelow: 'lg', render: (y) => (y.revoked ? '–' : <span className={cn('text-xs tabular-nums', ends(y) < 14 && 'font-semibold text-warning-fg')}>{w.days(f.n(ends(y)))}</span>) },
          { key: 'do', header: <span className="sr-only">{w.actions}</span>, align: 'right', render: (y) => (y.revoked ? null : <span className="flex justify-end">{out.buttons({ kind: 'device', id: y.id }, y.name)}</span>) },
        ]} />
      </Panel>
      <Dialog title={w.addDevice} open={adding} close={() => setAdding(false)} send={() => { if (wrong.name) return setTried(true); act((v) => addDevice(v, t.id, form), w.saved); setAdding(false); }}>
        <Input id="d-name" label={w.name} value={form.name} placeholder="mira-tablet" onChange={(e) => setForm({ ...form, name: e.target.value })} error={tried && wrong.name ? w.wrong[wrong.name] : undefined} />
        <Select id="d-user" label={w.person} options={t.users.map((u) => ({ value: u.id, label: u.name }))} value={form.user} onChange={(e) => setForm({ ...form, user: e.target.value })} />
        <Select id="d-os" label={w.system} options={(Object.keys(w.os) as Os[]).filter((o) => o !== 'router').map((o) => ({ value: o, label: w.os[o] }))} value={form.os} onChange={(e) => setForm({ ...form, os: e.target.value as Os })} />
      </Dialog>
      {out.ui}<Subject of={open} close={() => setOpen(null)} open={setOpen} />
    </>
  );
}

export function People() {
  const d = useDesk(), { w, t, f, act } = d, groups = groupsOf(t), subnets = t.subnets.filter((s) => s.mode === 'routed');
  const [adding, setAdding] = useState<'person' | 'group' | null>(null), [tried, setTried] = useState(false), [form, setForm] = useState({ name: '', group: '', role: 'member' as User['role'], subnet: '', quota: '50' });
  const wrong = checkNew(form.name, adding === 'group' ? t.groups : t.users), begin = (what: 'person' | 'group') => { setForm({ name: '', group: groups[0]?.id ?? '', role: 'member', subnet: subnets[0]?.id ?? '', quota: '50' }); setTried(false); setAdding(what); };
  const send = () => {
    if (wrong.name) return setTried(true);
    act((x) => (adding === 'group' ? addGroup(x, t.id, { name: form.name, subnet: form.subnet, quota: Math.max(1, Number(form.quota) || 1), full: false }) : addUser(x, t.id, form)), w.saved); setAdding(null);
  };
  return (
    <>
      <Panel title={w.groupsTitle} end={<Button size="sm" variant="outline" onClick={() => begin('group')}><Icon icon={faPlus} /> {w.addGroup}</Button>}>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {groups.map((g) => (
            <div key={g.id} className="space-y-3 rounded-lg border border-border p-3">
              <p className="flex items-baseline justify-between gap-2"><strong className="text-sm font-semibold">{g.name}</strong><span className="text-xs text-text-secondary">{w.people}: {t.users.filter((u) => u.group === g.id).length}</span></p>
              <p className="text-xs text-text-secondary">{t.subnets.find((s) => s.id === g.subnet)?.name} <Mono>{t.subnets.find((s) => s.id === g.subnet)?.cidr}</Mono></p>
              <Select id={`q-${g.id}`} label={w.quota} value={String(g.quota)} options={[...new Set([5, 20, 30, 50, 60, 80, 100, 200, g.quota])].sort((a, b) => a - b).map((v) => ({ value: String(v), label: f.gb(v) }))} onChange={(e) => act((x) => saveGroup(x, t.id, g.id, { quota: Number(e.target.value) }))} />
              <Toggle id={`f-${g.id}`} size="sm" label={w.fullTunnel} description={w.fullText} checked={g.full} onChange={(v) => act((x) => saveGroup(x, t.id, g.id, { full: v }))} />
            </div>
          ))}
        </div>
      </Panel>
      <Panel title={w.people} flush end={<Button size="sm" onClick={() => begin('person')}><Icon icon={faPlus} /> {w.addPerson}</Button>}>
        <Rows caption={w.people} rows={t.users} id={(u) => u.id} empty={w.nothing} columns={[
          { key: 'name', header: w.name, render: (u) => <Two a={u.name} b={w.roles[u.role]} /> },
          { key: 'group', header: w.group, render: (u) => <Select id={`g-${u.id}`} label={`${w.group}: ${u.name}`} hideLabel value={u.group} options={groups.map((g) => ({ value: g.id, label: g.name }))} onChange={(e) => act((x) => regroup(x, t.id, u.id, e.target.value), w.regrouped)} /> },
          { key: 'devices', header: w.devices, hideBelow: 'sm', render: (u) => { const all = t.devices.filter((x) => x.user === u.id); return <span className="text-sm">{all.map((x) => x.name).join(', ') || '–'}</span>; } },
          { key: 'on', header: w.allowed, align: 'right', render: (u) => <span className="flex justify-end"><Toggle id={`u-${u.id}`} size="sm" label="" ariaLabel={`${w.allowed}: ${u.name}`} checked={u.on} onChange={(v) => act((x) => setUser(x, t.id, u.id, v))} /></span> },
        ]} />
      </Panel>
      <Dialog title={adding === 'group' ? w.addGroup : w.addPerson} open={!!adding} close={() => setAdding(null)} send={send}>
        <Input id="p-name" label={w.name} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={tried && wrong.name ? w.wrong[wrong.name] : undefined} />
        {adding === 'group'
          ? <><Select id="p-subnet" label={w.subnet} options={subnets.map((s) => ({ value: s.id, label: `${s.name}, ${s.cidr}` }))} value={form.subnet} onChange={(e) => setForm({ ...form, subnet: e.target.value })} /><Input id="p-quota" label={`${w.quota} (GB)`} inputMode="numeric" value={form.quota} onChange={(e) => setForm({ ...form, quota: e.target.value.replace(/\D/g, '') })} /></>
          : <><Select id="p-group" label={w.group} options={groups.map((g) => ({ value: g.id, label: g.name }))} value={form.group} onChange={(e) => setForm({ ...form, group: e.target.value })} /><Select id="p-role" label={w.role} options={(['member', 'admin', 'owner'] as const).map((r) => ({ value: r, label: w.roles[r] }))} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as User['role'] })} /></>}
      </Dialog>
    </>
  );
}

/** Three figures counted from the access log, over the pages that decide it. */
function Counted({ of }: { of: [string, number, string?][] }) { const { f } = useDesk(); return <dl className="grid grid-cols-3 gap-3">{of.map(([label, n, tone]) => <div key={label} className="min-w-0 rounded-xl border border-border bg-surface-raised px-4 py-3"><dt className="text-xs text-text-secondary">{label}</dt><dd className={cn('mt-1 text-2xl font-semibold tabular-nums', tone)}>{f.n(n)}</dd></div>)}</dl>; }

export function Rules() {
  const d = useDesk(), { w, t, f, act, go } = d, all = targets(t), from = sources(t);
  const [adding, setAdding] = useState(false), [form, setForm] = useState({ from: '', to: '', service: 'web' as Service, allow: 'yes' }), [test, setTest] = useState({ from: '', to: '', service: 'ssh' as Service }), [open, setOpen] = useState<Of | null>(null);
  const list = (one: string, targets: Target[]) => [{ value: 'any', label: one }, ...targets.map((x) => ({ value: x, label: targetName(d, x) }))], services = SERVICES.map((s) => ({ value: s, label: w.services[s] })), site = all.find((x) => x.startsWith('gateway:'));
  const who = from.includes(test.from) ? test.from : from[0], where = all.includes(test.to) ? test.to : (site ?? 'internet'), answer = mayReach(t, who, where, test.service), number = answer.rule ? t.rules.indexOf(answer.rule) + 1 : 0;
  const drops = t.flows.filter((x) => !x.allow && x.why !== 'filter');
  return (
    <>
      <Counted of={[[w.allowedN, t.flows.filter((x) => x.allow).length], [w.droppedN, drops.length, drops.length ? 'text-error-fg' : undefined], [w.blockedList, t.bans.length, t.bans.length ? 'text-error-fg' : undefined]]} />
      <Panel title={w.rulesTitle} text={w.newFirst} flush end={<Button size="sm" onClick={() => { setForm({ from: from[0] ?? 'any', to: site ?? 'any', service: 'web', allow: 'yes' }); setAdding(true); }}><Icon icon={faPlus} /> {w.addRule}</Button>}>
        {t.bans.length > 0 && <p className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5 text-sm"><span className="flex min-w-0 items-center gap-2"><Icon icon={faBan} className="h-3.5 w-3.5 text-error" /><span className="truncate">{w.blockedList}: {t.bans.map((b) => b.name).join(', ')}</span></span><Button size="xs" variant="ghost" onClick={() => go('live')}>{w.details}</Button></p>}
        <Rows caption={w.pages.rules} rows={t.rules} id={(r) => r.id} empty={w.noRule} tone={(r) => (r.on ? undefined : 'opacity-60')} columns={[
          { key: 'n', header: '#', hideBelow: 'sm', render: (r) => <span className="text-xs text-text-secondary tabular-nums">{t.rules.indexOf(r) + 1}</span> },
          { key: 'from', header: w.from, render: (r) => <><span className="block">{targetName(d, r.from, true)}</span><span className="block text-xs text-text-secondary sm:hidden">→ {targetName(d, r.to)}, {w.services[r.service]}</span></> }, { key: 'to', header: w.to, hideBelow: 'sm', render: (r) => targetName(d, r.to) },
          { key: 'service', header: w.service, hideBelow: 'sm', render: (r) => w.services[r.service] },
          { key: 'answer', header: w.answer, render: (r) => <StateBadge tone={r.allow ? 'success' : 'error'}>{r.allow ? w.allow : w.deny}</StateBadge> },
          { key: 'hits', header: w.hits, hideBelow: 'md', render: (r) => <span className="text-xs tabular-nums">{f.n(r.hits)}</span> },
          { key: 'on', header: w.on, hideBelow: 'sm', render: (r) => <Toggle id={`r-${r.id}`} size="sm" label="" ariaLabel={`${w.on}: ${t.rules.indexOf(r) + 1}`} checked={r.on} onChange={(v) => act((x) => switchRule(x, t.id, r.id, v))} /> },
          { key: 'do', header: <span className="sr-only">{w.actions}</span>, align: 'right', render: (r) => { const i = t.rules.indexOf(r); return <span className="flex justify-end"><Button size="xs" variant="ghost" iconOnly disabled={!i} aria-label={`${w.higher}: ${i + 1}`} onClick={() => act((x) => moveRule(x, t.id, r.id, -1))}><Icon icon={faArrowUp} className="h-3 w-3" /></Button><Button size="xs" variant="ghost" iconOnly disabled={i === t.rules.length - 1} aria-label={`${w.lower}: ${i + 1}`} onClick={() => act((x) => moveRule(x, t.id, r.id, 1))}><Icon icon={faArrowDown} className="h-3 w-3" /></Button><Button size="xs" variant="ghost" iconOnly aria-label={`${w.remove}: ${i + 1}`} onClick={() => act((x) => removeRule(x, t.id, r.id))}><Icon icon={faTrash} className="h-3 w-3" /></Button></span>; } },
        ]} />
        <p className="flex items-center justify-between border-t border-border px-4 py-2.5 text-sm text-text-secondary">{w.otherwise}<StateBadge tone="error">{w.deny}</StateBadge></p>
      </Panel>
      <Panel title={w.matrix} text={`${w.matrixText} ${w.intoTunnel}`}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm"><caption className="sr-only">{w.matrix}</caption>
            <thead><tr><td />{all.map((x) => <th key={x} scope="col" className="min-w-20 px-2 pb-2 text-center align-bottom text-xs font-medium text-text-secondary">{targetName(d, x)}</th>)}</tr></thead>
            <tbody>{from.map((g) => <tr key={g}><th scope="row" className="py-1.5 pe-3 text-start text-xs font-medium whitespace-nowrap">{targetName(d, g)}</th>{all.map((x) => { const got = reaches(t, g, x), full = got.length === SERVICES.length - 1; return <td key={x} className="p-1 text-center"><span title={got.map((s) => w.services[s]).join(', ') || w.nothingAt} className={cn('inline-flex h-8 w-full min-w-10 items-center justify-center rounded-md', x === g ? 'text-text-disabled' : full ? 'bg-success-subtle text-success-fg' : got.length ? 'bg-warning-subtle text-warning-fg' : 'bg-surface-sunken text-text-secondary')}><Icon icon={full ? faCheck : got.length ? faMinus : faXmark} /><span className="sr-only">{full ? w.every : got.length ? got.map((s) => w.services[s]).join(', ') : w.nothingAt}</span></span></td>; })}</tr>)}</tbody>
          </table>
        </div>
        <p className="mt-3 flex flex-wrap gap-4 text-xs text-text-secondary"><span><Icon icon={faCheck} className="me-1 h-3 w-3" />{w.every}</span><span><Icon icon={faMinus} className="me-1 h-3 w-3" />{w.some}</span><span><Icon icon={faXmark} className="me-1 h-3 w-3" />{w.nothingAt}</span></p>
      </Panel>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Panel title={w.drops} flush end={<Button size="xs" variant="ghost" onClick={() => go('logs')}>{w.wholeLog}</Button>}><Flows rows={drops.slice(0, 7)} caption={w.drops} empty={w.noDrops} onOpen={setOpen} /></Panel>
        <div className="min-w-0 space-y-4">
          <Panel title={w.test}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3"><Select id="t-from" label={w.from} options={list('', from).slice(1)} value={who} onChange={(e) => setTest({ ...test, from: e.target.value })} /><Select id="t-to" label={w.to} options={list('', all).slice(1)} value={where} onChange={(e) => setTest({ ...test, to: e.target.value })} /><Select id="t-service" label={w.service} options={services.slice(1)} value={test.service} onChange={(e) => setTest({ ...test, service: e.target.value as Service })} /></div>
            <p className="mt-4 flex items-center gap-2 text-sm" aria-live="polite"><StateBadge tone={answer.allow ? 'success' : 'error'}>{answer.allow ? w.yes : w.no}</StateBadge>{number ? w.because(String(number)) : w.noRule}</p>
          </Panel>
          <Panel title={w.kernel} text={w.kernelText}><Code label={w.kernel}>{nft(t)}</Code></Panel>
        </div>
      </div>
      <Dialog title={w.addRule} open={adding} close={() => setAdding(false)} send={() => { act((x) => addRule(x, t.id, { from: form.from, to: form.to, service: form.service, allow: form.allow === 'yes' }), w.saved); setAdding(false); }}>
        <Select id="n-from" label={w.from} options={list(w.anyone, from)} value={form.from} onChange={(e) => setForm({ ...form, from: e.target.value })} /><Select id="n-to" label={w.to} options={list(w.anywhere, all)} value={form.to} onChange={(e) => setForm({ ...form, to: e.target.value })} />
        <Select id="n-service" label={w.service} options={services} value={form.service} onChange={(e) => setForm({ ...form, service: e.target.value as Service })} /><Choice label={w.answer} options={['yes', 'no'] as const} value={form.allow as 'yes' | 'no'} name={(v) => (v === 'yes' ? w.allow : w.deny)} onChange={(v) => setForm({ ...form, allow: v })} />
      </Dialog>
      <Subject of={open} close={() => setOpen(null)} open={setOpen} />
    </>
  );
}

export function FilterPage() {
  const d = useDesk(), { w, t, f, act, go } = d, asks: Target[] = [...groupsOf(t).map((g) => `group:${g.id}`), ...gateways(t).filter((g) => g.behind.mode === 'bridged').map((g) => `gateway:${g.id}`)], closed = t.flows.filter((x) => x.why === 'filter');
  const [name, setName] = useState('www.friends.example'), [as, setAs] = useState(''), [open, setOpen] = useState<Of | null>(null), who = asks.includes(as) ? as : asks[0], answer = name.trim() ? mayOpen(t, who, name) : null;
  const save = (change: Parameters<typeof saveFilter>[2]) => act((x) => saveFilter(x, t.id, change)), flip = (list: Category[], c: Category) => (list.includes(c) ? list.filter((x) => x !== c) : [...list, c]);
  const own = (x: Target, mode: 'inherit' | 'own' | 'off') => { const { [x]: _, ...rest } = t.filter.own; save({ own: mode === 'inherit' ? rest : { ...rest, [x]: { mode, categories: closedFor(t, x) } } }); };
  return (
    <>
      <Counted of={[[w.closedN, closed.length, closed.length ? 'text-error-fg' : undefined], [w.closedCats, t.filter.categories.length], [w.lists, t.filter.allow.length + t.filter.deny.length]]} />
      <Panel title={w.closedCats} text={w.closedCatsText}>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">{CATEGORIES.map((c) => { const n = closed.filter((x) => x.category === c).length; return <li key={c} className={cn('rounded-lg border p-3', t.filter.categories.includes(c) ? 'border-error/50 bg-error-subtle/40' : 'border-border')}><Toggle id={`c-${c}`} size="sm" label={w.categories[c][0]} description={w.categories[c][1]} checked={t.filter.categories.includes(c)} onChange={() => save({ categories: flip(t.filter.categories, c) })} />{n > 0 && <p className="mt-2 text-xs text-text-secondary tabular-nums">{w.lately}: {f.n(n)}</p>}</li>; })}</ul>
      </Panel>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Panel title={w.perGroup} text={w.perGroupText}>
          <ul className="divide-y divide-border">{asks.map((x) => { const mine = t.filter.own[x], mode = mine?.mode ?? 'inherit'; return (
            <li key={x} className="space-y-3 py-3 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-sm font-medium">{targetName(d, x)}</strong><Choice label={targetName(d, x)} options={['inherit', 'own', 'off'] as const} value={mode} name={(v) => w.inherit[v]} onChange={(v) => own(x, v)} /></div>
              {mode === 'own' && <div className="flex flex-wrap gap-x-4 gap-y-2">{CATEGORIES.map((c) => <Checkbox key={c} id={`o-${x}-${c}`} label={w.categories[c][0]} checked={mine.categories.includes(c)} onChange={() => save({ own: { ...t.filter.own, [x]: { mode: 'own', categories: flip(mine.categories, c) } } })} />)}</div>}
            </li>
          ); })}</ul>
        </Panel>
        <Panel title={w.lists} text={w.listsText}><div className="grid grid-cols-1 gap-5 sm:grid-cols-2"><Names key={`a${t.id}`} list="allow" title={w.alwaysOpen} /><Names key={`d${t.id}`} list="deny" title={w.alwaysClosed} /></div></Panel>
        <Panel title={w.tryName}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2"><Input id="site-name" label={w.site} dir="ltr" value={name} onChange={(e) => setName(e.target.value)} /><Select id="site-as" label={w.askAs} options={asks.map((x) => ({ value: x, label: targetName(d, x) }))} value={who} onChange={(e) => setAs(e.target.value)} /></div>
          {answer && <p className="mt-3 flex items-center gap-2 text-sm" aria-live="polite"><StateBadge tone={answer.allow ? 'success' : 'error'}>{answer.allow ? w.opens : w.closes}</StateBadge>{answer.by === null ? w.closedBy.none : answer.by === 'list' ? w.closedBy.list : w.categories[answer.by][0]}</p>}
          <div className="mt-3 flex flex-wrap gap-2">{Object.keys(SITES).slice(4).map((x) => <Button key={x} size="xs" variant="outline" onClick={() => setName(x)}><Mono>{x}</Mono></Button>)}</div>
        </Panel>
        <Panel title={w.lately} flush end={<Button size="xs" variant="ghost" onClick={() => go('logs')}>{w.wholeLog}</Button>}>
          <Rows caption={w.lately} rows={closed.slice(0, 7)} id={(x) => x.id} empty={w.noneLately} onOpen={(x) => setOpen({ kind: x.kind, id: x.ref })} columns={[{ key: 'at', header: w.time, hideBelow: 'sm', render: (x) => <span className="text-xs tabular-nums">{f.time(x.at)}</span> }, { key: 'who', header: w.who, render: (x) => <Two a={x.name} b={x.via ? w.behind(x.via) : undefined} /> }, { key: 'site', header: w.site, render: (x) => <Two a={<Mono>{x.dest}</Mono>} b={whyOf(d, x).split(': ')[1]} /> }]} />
        </Panel>
      </div>
      <Subject of={open} close={() => setOpen(null)} open={setOpen} />
    </>
  );
}
function Names({ list, title }: { list: 'allow' | 'deny'; title: string }) {
  const { w, t, act } = useDesk(), [text, setText] = useState(''), [tried, setTried] = useState(false), wrong = checkSite(t, list, text), all = t.filter[list];
  const add = () => { if (wrong) return setTried(true); act((x) => saveFilter(x, t.id, { [list]: [...all, text.trim().toLowerCase()] })); setText(''); setTried(false); };
  return (
    <div className="min-w-0 space-y-3">
      <form className="flex items-start gap-2" onSubmit={(e) => { e.preventDefault(); add(); }}><div className="min-w-0 flex-1"><Input id={`list-${list}`} label={title} dir="ltr" placeholder="shop.example" value={text} onChange={(e) => setText(e.target.value)} error={tried && wrong ? w.wrong[wrong] : undefined} /></div><Button type="submit" size="md" variant="outline" iconOnly aria-label={`${w.add}: ${title}`} className="mt-6.5"><Icon icon={faPlus} /></Button></form>
      {all.length ? <ul className="space-y-1.5">{all.map((x) => <li key={x} className="flex items-center justify-between gap-2 rounded-md bg-surface-sunken py-1 ps-3 pe-1"><Mono className="truncate">{x}</Mono><Button size="xs" variant="ghost" iconOnly aria-label={`${w.remove}: ${x}`} onClick={() => act((v) => saveFilter(v, t.id, { [list]: all.filter((y) => y !== x) }))}><Icon icon={faXmark} className="h-3 w-3" /></Button></li>)}</ul> : <p className="text-xs text-text-secondary">{w.noSites}</p>}
    </div>
  );
}

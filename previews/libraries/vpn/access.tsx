'use client';
import { useState } from 'react';
import { faArrowDown, faArrowUp, faCheck, faLaptop, faMinus, faMobileScreen, faPlug, faPlus, faRotate, faServer, faTrash, faXmark } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { Button } from '@/modules/ui/Button';
import { DescriptionList } from '@/modules/ui/DescriptionList';
import { Drawer } from '@/modules/ui/Drawer';
import { Input } from '@/modules/ui/Input';
import { SearchBar } from '@/modules/ui/SearchBar';
import { Select } from '@/modules/ui/Select';
import { Toggle } from '@/modules/ui/Toggle';
import { Choice, Icon } from '../Frame';
import { Code, Dialog, Meter, Mono, Panel, Rows, StateBadge, Sure, targetName, Two, useDesk, type Desk, type Question } from './ui';
import { addDevice, addGroup, addRule, addUser, checkNew, connect, groupOf, kick, mayReach, moveRule, nft, profile, reaches, regroup, removeRule, renew, revoke, roomForDevices, saveGroup, SERVICES, setUser, switchRule, targets, topUp, userOf, type Device, type Os, type Service, type User } from './world';

const OS_ICON: Record<Os, typeof faLaptop> = { windows: faLaptop, macos: faLaptop, linux: faServer, ios: faMobileScreen, android: faMobileScreen };
const stateOf = (d: Device) => (d.revoked ? 'revoked' : d.session ? 'online' : 'offline');
export function DeviceState({ x, d }: { x: Device; d: Desk }) { const s = stateOf(x); return <StateBadge tone={s === 'online' ? (x.session!.slow ? 'warning' : 'success') : s === 'revoked' ? 'error' : 'neutral'}>{s === 'online' ? (x.session!.slow ? d.w.slowed : d.w.online) : s === 'revoked' ? d.w.revokedState : d.w.offline}</StateBadge>; }

export function Devices() {
  const d = useDesk(), { w, t, f, world, act } = d;
  const [text, setText] = useState(''), [filter, setFilter] = useState<'all' | 'online' | 'offline' | 'revoked'>('all'), [open, setOpen] = useState<string | null>(null), [ask, setAsk] = useState<Question | null>(null);
  const [adding, setAdding] = useState(false), [tried, setTried] = useState(false), [form, setForm] = useState({ name: '', user: '', os: 'windows' as Os });
  const room = roomForDevices(t), wrong = checkNew(form.name, t.devices), q = text.trim().toLocaleLowerCase(d.lang);
  const rows = t.devices.filter((x) => (filter === 'all' || stateOf(x) === filter) && (!q || [x.name, x.ip, userOf(t, x).name].some((v) => v?.toLocaleLowerCase(d.lang).includes(q)))), x = t.devices.find((y) => y.id === open);
  const ends = (y: Device) => Math.round((y.until - world.now) / 86400e3);
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-48 flex-1 sm:max-w-xs"><SearchBar id="find-device" label={w.search} placeholder={w.search} clearLabel={w.clear} value={text} onChange={setText} onClear={() => setText('')} /></div>
        <Choice label={w.state} options={['all', 'online', 'offline', 'revoked'] as const} value={filter} name={(v) => w.filter[v]} onChange={setFilter} />
        <div className="ms-auto flex items-center gap-3"><span className="text-xs text-text-secondary max-sm:hidden">{room > 0 ? w.left(f.n(room)) : w.fullPlan}</span><Button size="sm" disabled={room <= 0} onClick={() => { setForm({ name: '', user: t.users[0].id, os: 'windows' }); setTried(false); setAdding(true); }}><Icon icon={faPlus} /> {w.addDevice}</Button></div>
      </div>
      <Panel flush>
        <Rows caption={w.pages.devices} rows={rows} getRowKey={(y) => y.id} emptyText={w.nothing} onRowClick={(y) => setOpen(y.id)} columns={[
          { key: 'name', header: w.device, render: (y) => <span className="flex items-center gap-2.5"><Icon icon={OS_ICON[y.os]} className="h-3.5 w-3.5 text-text-secondary" /><Two a={y.name} b={userOf(t, y).name} /></span> },
          { key: 'state', header: w.state, render: (y) => <DeviceState x={y} d={d} /> },
          { key: 'ip', header: w.address, hideBelow: 'sm', render: (y) => (y.ip ? <Mono>{y.ip}</Mono> : <span className="text-xs text-text-secondary">{y.revoked ? '–' : w.noIp}</span>) },
          { key: 'group', header: w.group, hideBelow: 'lg', render: (y) => groupOf(t, y).name },
          { key: 'at', header: w.gateway, hideBelow: 'lg', render: (y) => t.gateways.find((g) => g.id === y.session?.gateway)?.name ?? '–' },
          { key: 'data', header: w.data, hideBelow: 'md', render: (y) => { const g = groupOf(t, y); return <Meter value={y.used} of={g.quota} label={`${w.data}: ${y.name}`} text={w.of(f.gb(y.used), f.gb(g.quota))} />; } },
          { key: 'cert', header: w.certificate, hideBelow: 'lg', render: (y) => (y.revoked ? '–' : <span className={cn('text-xs tabular-nums', ends(y) < 14 && 'font-semibold text-warning-fg')}>{w.days(f.n(ends(y)))}</span>) },
        ]} />
      </Panel>
      <Dialog title={w.addDevice} open={adding} close={() => setAdding(false)} send={() => { if (wrong.name) return setTried(true); act((v) => addDevice(v, t.id, form), w.saved); setAdding(false); }}>
        <Input id="d-name" label={w.name} value={form.name} placeholder="mira-tablet" onChange={(e) => setForm({ ...form, name: e.target.value })} error={tried && wrong.name ? w.wrong[wrong.name] : undefined} />
        <Select id="d-user" label={w.person} options={t.users.map((u) => ({ value: u.id, label: u.name }))} value={form.user} onChange={(e) => setForm({ ...form, user: e.target.value })} />
        <Select id="d-os" label={w.system} options={(Object.keys(w.os) as Os[]).map((o) => ({ value: o, label: w.os[o] }))} value={form.os} onChange={(e) => setForm({ ...form, os: e.target.value as Os })} />
      </Dialog>
      <Drawer open={!!x} onClose={() => setOpen(null)} title={x?.name ?? ''} closeLabel={w.close} className="w-full max-w-lg">
        {x && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2"><DeviceState x={x} d={d} /><span className="text-sm text-text-secondary">{userOf(t, x).name}, {groupOf(t, x).name}</span></div>
            <div className="flex flex-wrap gap-2">
              {x.session ? <Button size="sm" variant="outline" onClick={() => act((v) => kick(v, t.id, x.id))}><Icon icon={faXmark} /> {w.kick}</Button> : !x.revoked && <Button size="sm" onClick={() => act((v) => connect(v, t.id, x.id, x.last?.city ?? t.gateways[0]?.city ?? 'berlin'))}><Icon icon={faPlug} /> {w.connect}</Button>}
              <Button size="sm" variant="outline" onClick={() => act((v) => renew(v, t.id, x.id), w.renewed)}><Icon icon={faRotate} /> {w.renew}</Button>
              {!x.revoked && <Button size="sm" variant="outline" onClick={() => setAsk({ title: `${w.revoke}: ${x.name}`, text: w.revokeText(x.name), label: w.revoke, yes: () => act((v) => revoke(v, t.id, x.id)) })}><Icon icon={faTrash} /> {w.revoke}</Button>}
            </div>
            <DescriptionList dense messages={{ copy: w.copy, copied: w.copied }} items={[
              { label: w.address, value: x.ip ?? w.noIp, mono: !!x.ip }, { label: w.system, value: w.os[x.os] },
              { label: w.gateway, value: t.gateways.find((g) => g.id === x.session?.gateway)?.name, hidden: !x.session }, { label: w.publicIp, value: x.session && `${x.session.from}, ${w.cities[x.session.city]}`, hidden: !x.session },
              { label: w.received, value: x.session && `${f.n(x.session.rx)} MB`, hidden: !x.session }, { label: w.sentData, value: x.session && `${f.n(x.session.tx)} MB`, hidden: !x.session },
              { label: w.serial, value: x.serial, mono: true }, { label: w.until, value: x.revoked ? w.revokedState : f.day(x.until) },
            ]} />
            <div><p className="mb-2 flex items-center justify-between text-sm font-semibold">{w.data}<Button size="xs" variant="ghost" onClick={() => act((v) => topUp(v, t.id, x.id))}>{w.topUp}</Button></p><Meter value={x.used} of={groupOf(t, x).quota} label={w.data} text={w.of(f.gb(x.used), f.gb(groupOf(t, x).quota))} /></div>
            {!x.revoked && <div><p className="mb-1 text-sm font-semibold">{w.profile}</p><p className="mb-2 text-xs text-text-secondary">{w.profileText}</p><Code label={w.profile}>{profile(t, x)}</Code></div>}
          </div>
        )}
      </Drawer>
      <Sure ask={ask} close={() => setAsk(null)} />
    </>
  );
}

export function People() {
  const d = useDesk(), { w, t, f, act } = d;
  const [adding, setAdding] = useState<'person' | 'group' | null>(null), [tried, setTried] = useState(false), [form, setForm] = useState({ name: '', group: '', role: 'member' as User['role'], subnet: '', quota: '50' });
  const wrong = checkNew(form.name, adding === 'group' ? t.groups : t.users), begin = (what: 'person' | 'group') => { setForm({ name: '', group: t.groups[0]?.id ?? '', role: 'member', subnet: t.subnets[0]?.id ?? '', quota: '50' }); setTried(false); setAdding(what); };
  const send = () => {
    if (wrong.name) return setTried(true);
    act((x) => (adding === 'group' ? addGroup(x, t.id, { name: form.name, subnet: form.subnet, quota: Math.max(1, Number(form.quota) || 1), full: false }) : addUser(x, t.id, form)), w.saved); setAdding(null);
  };
  return (
    <>
      <Panel title={w.groupsTitle} end={<Button size="sm" variant="outline" onClick={() => begin('group')}><Icon icon={faPlus} /> {w.addGroup}</Button>}>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {t.groups.map((g) => (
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
        <Rows caption={w.people} rows={t.users} getRowKey={(u) => u.id} emptyText={w.nothing} columns={[
          { key: 'name', header: w.name, render: (u) => <Two a={u.name} b={w.roles[u.role]} /> },
          { key: 'group', header: w.group, render: (u) => <Select id={`g-${u.id}`} label={`${w.group}: ${u.name}`} hideLabel value={u.group} options={t.groups.map((g) => ({ value: g.id, label: g.name }))} onChange={(e) => act((x) => regroup(x, t.id, u.id, e.target.value), w.regrouped)} /> },
          { key: 'devices', header: w.devices, hideBelow: 'sm', render: (u) => { const all = t.devices.filter((x) => x.user === u.id); return <span className="text-sm">{all.map((x) => x.name).join(', ') || '–'}</span>; } },
          { key: 'on', header: w.allowed, align: 'right', render: (u) => <span className="flex justify-end"><Toggle id={`u-${u.id}`} size="sm" label="" ariaLabel={`${w.allowed}: ${u.name}`} checked={u.on} onChange={(v) => act((x) => setUser(x, t.id, u.id, v))} /></span> },
        ]} />
      </Panel>
      <Dialog title={adding === 'group' ? w.addGroup : w.addPerson} open={!!adding} close={() => setAdding(null)} send={send}>
        <Input id="p-name" label={w.name} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={tried && wrong.name ? w.wrong[wrong.name] : undefined} />
        {adding === 'group'
          ? <><Select id="p-subnet" label={w.subnet} options={t.subnets.map((s) => ({ value: s.id, label: `${s.name}, ${s.cidr}` }))} value={form.subnet} onChange={(e) => setForm({ ...form, subnet: e.target.value })} /><Input id="p-quota" label={`${w.quota} (GB)`} inputMode="numeric" value={form.quota} onChange={(e) => setForm({ ...form, quota: e.target.value.replace(/\D/g, '') })} /></>
          : <><Select id="p-group" label={w.group} options={t.groups.map((g) => ({ value: g.id, label: g.name }))} value={form.group} onChange={(e) => setForm({ ...form, group: e.target.value })} /><Select id="p-role" label={w.role} options={(['member', 'admin', 'owner'] as const).map((r) => ({ value: r, label: w.roles[r] }))} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as User['role'] })} /></>}
      </Dialog>
    </>
  );
}

export function Rules() {
  const d = useDesk(), { w, t, act } = d, all = targets(t);
  const [adding, setAdding] = useState(false), [form, setForm] = useState({ from: '', to: '', service: 'web' as Service, allow: 'yes' }), [test, setTest] = useState({ from: '', to: '', service: 'ssh' as Service });
  const from = [{ value: 'any', label: w.anyone }, ...t.groups.map((g) => ({ value: `group:${g.id}`, label: g.name }))], to = [{ value: 'any', label: w.anywhere }, ...all.map((x) => ({ value: x, label: targetName(d, x) }))], services = SERVICES.map((s) => ({ value: s, label: w.services[s] }));
  const who = t.groups.some((g) => g.id === test.from) ? test.from : (t.groups[0]?.id ?? ''), where = all.includes(test.to) ? test.to : (all.find((x) => x.startsWith('site:')) ?? 'internet'), answer = mayReach(t, who, where, test.service), number = answer.rule ? t.rules.indexOf(answer.rule) + 1 : 0;
  return (
    <>
      <Panel title={w.pages.rules} text={w.newFirst} flush end={<Button size="sm" onClick={() => { setForm({ from: from[1]?.value ?? 'any', to: all.find((x) => x.startsWith('site:')) ?? 'any', service: 'web', allow: 'yes' }); setAdding(true); }}><Icon icon={faPlus} /> {w.addRule}</Button>}>
        <Rows caption={w.pages.rules} rows={t.rules} getRowKey={(r) => r.id} emptyText={w.noRule} rowClassName={(r) => (r.on ? undefined : 'opacity-60')} columns={[
          { key: 'n', header: '#', render: (r) => <span className="text-xs text-text-secondary tabular-nums">{t.rules.indexOf(r) + 1}</span> },
          { key: 'from', header: w.from, render: (r) => targetName(d, r.from, true) }, { key: 'to', header: w.to, render: (r) => targetName(d, r.to) },
          { key: 'service', header: w.service, hideBelow: 'sm', render: (r) => w.services[r.service] },
          { key: 'answer', header: w.answer, render: (r) => <StateBadge tone={r.allow ? 'success' : 'error'}>{r.allow ? w.allow : w.deny}</StateBadge> },
          { key: 'on', header: w.on, hideBelow: 'sm', render: (r) => <Toggle id={`r-${r.id}`} size="sm" label="" ariaLabel={`${w.on}: ${t.rules.indexOf(r) + 1}`} checked={r.on} onChange={(v) => act((x) => switchRule(x, t.id, r.id, v))} /> },
          { key: 'do', header: <span className="sr-only">{w.actions}</span>, align: 'right', render: (r) => { const i = t.rules.indexOf(r); return <span className="flex justify-end"><Button size="xs" variant="ghost" iconOnly disabled={!i} aria-label={`${w.higher}: ${i + 1}`} onClick={() => act((x) => moveRule(x, t.id, r.id, -1))}><Icon icon={faArrowUp} className="h-3 w-3" /></Button><Button size="xs" variant="ghost" iconOnly disabled={i === t.rules.length - 1} aria-label={`${w.lower}: ${i + 1}`} onClick={() => act((x) => moveRule(x, t.id, r.id, 1))}><Icon icon={faArrowDown} className="h-3 w-3" /></Button><Button size="xs" variant="ghost" iconOnly aria-label={`${w.remove}: ${i + 1}`} onClick={() => act((x) => removeRule(x, t.id, r.id))}><Icon icon={faTrash} className="h-3 w-3" /></Button></span>; } },
        ]} />
        <p className="flex items-center justify-between border-t border-border px-4 py-2.5 text-sm text-text-secondary">{w.otherwise}<StateBadge tone="error">{w.deny}</StateBadge></p>
      </Panel>
      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title={w.matrix} text={w.matrixText}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm"><caption className="sr-only">{w.matrix}</caption>
              <thead><tr><td />{all.map((x) => <th key={x} scope="col" className="px-2 pb-2 text-center text-xs font-medium text-text-secondary">{targetName(d, x)}</th>)}</tr></thead>
              <tbody>{t.groups.map((g) => <tr key={g.id}><th scope="row" className="py-1.5 pe-3 text-start text-xs font-medium whitespace-nowrap">{g.name}</th>{all.map((x) => { const got = reaches(t, g.id, x), full = got.length === SERVICES.length - 1; return <td key={x} className="p-1 text-center"><span title={got.map((s) => w.services[s]).join(', ') || w.nothingAt} className={cn('inline-flex h-8 w-full min-w-10 items-center justify-center rounded-md', full ? 'bg-success-subtle text-success-fg' : got.length ? 'bg-warning-subtle text-warning-fg' : 'bg-surface-sunken text-text-secondary')}><Icon icon={full ? faCheck : got.length ? faMinus : faXmark} /><span className="sr-only">{full ? w.every : got.length ? got.map((s) => w.services[s]).join(', ') : w.nothingAt}</span></span></td>; })}</tr>)}</tbody>
            </table>
          </div>
          <p className="mt-3 flex flex-wrap gap-4 text-xs text-text-secondary"><span><Icon icon={faCheck} className="me-1 h-3 w-3" />{w.every}</span><span><Icon icon={faMinus} className="me-1 h-3 w-3" />{w.some}</span><span><Icon icon={faXmark} className="me-1 h-3 w-3" />{w.nothingAt}</span></p>
        </Panel>
        <Panel title={w.test}>
          <div className="grid gap-4 sm:grid-cols-3"><Select id="t-from" label={w.group} options={t.groups.map((g) => ({ value: g.id, label: g.name }))} value={who} onChange={(e) => setTest({ ...test, from: e.target.value })} /><Select id="t-to" label={w.to} options={to.slice(1)} value={where} onChange={(e) => setTest({ ...test, to: e.target.value })} /><Select id="t-service" label={w.service} options={services.slice(1)} value={test.service} onChange={(e) => setTest({ ...test, service: e.target.value as Service })} /></div>
          <p className="mt-4 flex items-center gap-2 text-sm" aria-live="polite"><StateBadge tone={answer.allow ? 'success' : 'error'}>{answer.allow ? w.yes : w.no}</StateBadge>{number ? w.because(String(number)) : w.noRule}</p>
        </Panel>
      </div>
      <Panel title={w.kernel} text={w.kernelText}><Code label={w.kernel}>{nft(t)}</Code></Panel>
      <Dialog title={w.addRule} open={adding} close={() => setAdding(false)} send={() => { act((x) => addRule(x, t.id, { from: form.from, to: form.to, service: form.service, allow: form.allow === 'yes' }), w.saved); setAdding(false); }}>
        <Select id="n-from" label={w.from} options={from} value={form.from} onChange={(e) => setForm({ ...form, from: e.target.value })} /><Select id="n-to" label={w.to} options={to} value={form.to} onChange={(e) => setForm({ ...form, to: e.target.value })} />
        <Select id="n-service" label={w.service} options={services} value={form.service} onChange={(e) => setForm({ ...form, service: e.target.value as Service })} /><Choice label={w.answer} options={['yes', 'no'] as const} value={form.allow as 'yes' | 'no'} name={(v) => (v === 'yes' ? w.allow : w.deny)} onChange={(v) => setForm({ ...form, allow: v })} />
      </Dialog>
    </>
  );
}

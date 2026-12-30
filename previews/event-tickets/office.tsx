'use client';
import { useState } from 'react';
import { faPlus, faTriangleExclamation } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { AlertBanner } from '@/modules/ui/AlertBanner';
import { Badge } from '@/modules/ui/Badge';
import { BarList } from '@/modules/ui/BarList';
import { Button } from '@/modules/ui/Button';
import { Card } from '@/modules/ui/Card';
import { CheckboxGroup } from '@/modules/ui/CheckboxGroup';
import { DescriptionList } from '@/modules/ui/DescriptionList';
import { Input } from '@/modules/ui/Input';
import { PageHeader } from '@/modules/ui/PageHeader';
import { Select } from '@/modules/ui/Select';
import { StatCard } from '@/modules/ui/StatCard';
import { Textarea } from '@/modules/ui/Textarea';
import { Face, Plan, Poster } from './art';
import { CATEGORIES, type Category } from './data';
import { Mails } from './checkout';
import { Form, Go, Icon, Invoice, Places, Quiet, ring, Rows, SaleBadge, StatusBadge, Sure, useDesk, When, type AdminView, type OwnerView, type Question } from './ui';
import { HallEditor } from './editor';
import { addPerson, addSession, artist, cancel, check, city, DAY, event, free, holds, order, pause, refund, removeEvent, removePerson, removePost, repair, room, saveEvent, savePost, sendLetter, session, setPrice, taken, total, venue, type Event, type Order, type Person, type Post, type Session, type Status, type World } from './world';

const Add = ({ label, onClick }: { label: string; onClick: () => void }) => <Button size="sm" iconLeft={<Icon icon={faPlus} className="h-3 w-3" />} onClick={onClick}>{label}</Button>;

/* ── Pieces that the admin, a hall and an artist share ── */
export function OrderRows({ list, open }: { list: Order[]; open: (id: number) => void }) {
  const { w, world, f } = useDesk(), t = w.office, [status, setStatus] = useState<Status | 'all'>('all'), rows = list.filter((o) => status === 'all' || o.status === status).sort((a, b) => b.id - a.id);
  return (
    <div className="space-y-3">
      <div role="group" aria-label={t.state} className="flex flex-wrap gap-1.5">{(['all', 'pending', 'completed', 'cancelled', 'refunded'] as const).map((k) => <button key={k} type="button" aria-pressed={k === status} onClick={() => setStatus(k)} className={cn('rounded-full border px-3 py-1 text-xs font-semibold', ring, k === status ? 'border-primary bg-primary text-primary-fg' : 'border-border text-text-secondary hover:text-text-primary')}>{k === 'all' ? t.all : w.status[k]} <span className="tabular-nums opacity-80">{f.n(k === 'all' ? list.length : list.filter((o) => o.status === k).length)}</span></button>)}</div>
      <Rows caption={w.admin.orders} rows={rows} size={12} find={t.findOrder} empty={w.none} columns={[
        { key: 'pnr', header: t.number, find: (o) => o.pnr, render: (o) => <button type="button" onClick={() => open(o.id)} className={cn('rounded-sm font-mono font-semibold text-primary hover:underline', ring)}>{o.pnr}</button> },
        { key: 'buyer', header: t.buyer, find: (o) => o.buyer, render: (o) => <>{o.buyer}{o.mine && <Badge variant="primary" className="ms-2">{t.you}</Badge>}</> },
        { key: 'event', header: t.night, find: (o) => event(world, session(world, o.session).event).name, render: (o) => { const s = session(world, o.session); return <><span className="block font-medium">{event(world, s.event).name}</span><Quiet className="text-xs"><When s={s} /> · <Places o={o} /></Quiet></>; } },
        { key: 'total', header: w.total, align: 'right', sort: total, render: (o) => <span className="tabular-nums">{f.money(total(o))}</span> },
        { key: 'status', header: t.state, render: (o) => <><StatusBadge status={o.status} />{o.status === 'pending' && <span className="ms-2 text-xs text-text-secondary tabular-nums">{f.clock(o.until - world.now)}</span>}</> },
        { key: 'at', header: t.when, render: (o) => <Quiet className="text-xs whitespace-nowrap">{f.stamp(o.at)}</Quiet> },
      ]} />
    </div>
  );
}
export function OrderDetail({ id, back, may }: { id: number; back: () => void; /** The office may end an order; a hall or an artist only reads. */ may?: boolean }) {
  const { w, world, f, act } = useDesk(), t = w.office, o = order(world, id), [ask, setAsk] = useState<Question | null>(null), [bill, setBill] = useState(false);
  if (!o) return null;
  const s = session(world, o.session), used = o.lines.filter((l) => l.usedAt).length;
  return (
    <div className="space-y-4">
      <button type="button" onClick={back} className={cn('rounded-sm text-sm text-primary hover:underline', ring)}>← {w.admin.orders}</button>
      <PageHeader className="max-sm:flex-col max-sm:items-start" title={o.pnr} subtitle={event(world, s.event).name} badge={<StatusBadge status={o.status} />} actions={[...(o.paidAt ? [{ label: w.invoice.title, variant: 'outline' as const, onClick: () => setBill(true) }] : []), ...(may && o.status === 'completed' ? [{ label: t.refund, variant: 'danger' as const, disabled: used > 0, onClick: () => setAsk({ title: t.refundTitle(o.pnr), text: t.refundText(f.money(total(o))), yes: t.refund, then: () => act((x) => refund(x, id)) }) }] : []), ...(may && o.status === 'pending' ? [{ label: t.cancel, variant: 'danger' as const, onClick: () => setAsk({ title: t.cancelTitle(o.pnr), text: t.cancelText, yes: t.cancel, then: () => act((x) => cancel(x, id)) }) }] : [])]} />
      {used > 0 && o.status === 'completed' && <AlertBanner variant="info" message={t.usedText(used)} />}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title={t.order}><DescriptionList columns={2} layout="stacked" items={[{ label: t.buyer, value: o.buyer }, { label: t.night, value: <><When s={s} /><br /><Quiet>{venue(world, s.venue).name}</Quiet></> }, { label: t.placesWord, value: <Places o={o} /> }, { label: w.total, value: f.money(total(o)) }, { label: w.buy.method, value: o.method ? (o.method === 'stripe' ? 'Stripe' : 'PayPal') : '—' }, { label: t.tries, value: o.tries > 1 ? t.triesOnce(o.tries) : f.n(o.tries) }, ...(o.status === 'pending' ? [{ label: t.until, value: <span className="tabular-nums">{f.clock(o.until - world.now)}</span> }] : []), ...(o.expired ? [{ label: t.why, value: t.ranOut }] : [])]} /></Card>
        <Mails o={o} />
      </div>
      <Sure ask={ask} close={() => setAsk(null)} />{bill && <Invoice id={id} close={() => setBill(false)} />}
    </div>
  );
}

export function SessionRows({ list, may }: { list: Session[]; /** The office may stop a sale and change prices. */ may?: boolean }) {
  const { w, world, f, act, go } = useDesk(), t = w.office, [prices, setPrices] = useState<Session | null>(null);
  return <>
    <Rows caption={w.admin.sessions} rows={[...list].sort((a, b) => a.at - b.at)} size={12} find={t.findNight} empty={w.none} name={(s) => event(world, s.event).name} columns={[
      { key: 'event', header: t.event, find: (s) => event(world, s.event).name, render: (s) => <span className="font-medium">{event(world, s.event).name}</span> },
      { key: 'at', header: t.when, sort: (s) => s.at, render: (s) => <><When s={s} /><Quiet className="block text-xs">{t.localHour(city(world, venue(world, s.venue).city).name)}</Quiet></> },
      { key: 'venue', header: t.venue, find: (s) => venue(world, s.venue).name, render: (s) => venue(world, s.venue).name },
      { key: 'sold', header: t.sold, sort: (s) => taken(world, s.id).sold / room(world, s), render: (s) => { const n = taken(world, s.id).sold, all = room(world, s); return <span className="flex min-w-32 items-center gap-2"><span aria-hidden="true" className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-sunken"><span className="block h-full rounded-full bg-primary" style={{ width: `${(n / all) * 100}%` }} /></span><span className="text-xs whitespace-nowrap tabular-nums">{f.n(n)} / {f.n(all)}</span></span>; } },
      { key: 'money', header: t.money, align: 'right', sort: (s) => taken(world, s.id).money, render: (s) => <span className="tabular-nums">{f.money(taken(world, s.id).money)}</span> },
      { key: 'sale', header: t.state, render: (s) => <SaleBadge s={s} /> },
    ]} actions={[{ id: 'see', label: t.onSite, onClick: (s) => go({ page: 'event', id: s.event }) }, { id: 'door', label: w.owner.door, onClick: (s) => go({ page: 'owner', kind: 'venue', of: s.venue, view: 'door', night: s.id }) }, ...(may ? [{ id: 'prices', label: t.prices, onClick: (s: Session) => setPrices(s) }, { id: 'pause', label: t.pause, hidden: (s: Session) => s.paused || s.at < world.now, onClick: (s: Session) => act((x) => pause(x, s.id, true)) }, { id: 'go', label: t.resume, hidden: (s: Session) => !s.paused, onClick: (s: Session) => act((x) => pause(x, s.id, false)) }] : [])]} />
    {prices && <Prices s={prices} close={() => setPrices(null)} />}
  </>;
}
const cents = (text: string) => { const n = Math.round(+text.replace(',', '.') * 100); return text.trim() && Number.isFinite(n) && n >= 0 ? n : undefined; };
function Prices({ s, close }: { s: Session; close: () => void }) {
  const { w, world, act } = useDesk(), t = w.office, list = venue(world, s.venue).sections.filter(holds), [v, setV] = useState<Record<string, string>>(() => Object.fromEntries(list.map((x) => [x.id, s.prices[x.id] === undefined ? '' : String(s.prices[x.id] / 100)])));
  return <Form title={`${t.prices}: ${event(world, s.event).name}`} label={w.save} close={close} send={() => { for (const x of list) { const n = cents(v[x.id]); if (n !== undefined) act((y) => setPrice(y, s.id, x.id, n)); } }}><p className="text-sm text-text-secondary">{t.pricesText}</p>{list.map((x) => <Input key={x.id} id={`p-${x.id}`} label={x.name} inputMode="decimal" suffixIcon={<span className="text-xs">{world.currency}</span>} value={v[x.id]} onChange={(e) => setV({ ...v, [x.id]: e.target.value })} />)}</Form>;
}
function NewNight({ of, close }: { of?: string; close: () => void }) {
  const { w, world, act, f } = useDesk(), t = w.office, [e, setE] = useState(of ?? world.events[0].id), [v, setV] = useState('hall'), [date, setDate] = useState(() => new Date(world.now + 21 * DAY).toISOString().slice(0, 10)), [time, setTime] = useState('20:30'), [p, setP] = useState<Record<string, string>>({}), [tried, setTried] = useState(false), hall = venue(world, v), list = hall.sections.filter((x) => holds(x) && !x.off), zone = city(world, hall.city).zone, priced = Object.fromEntries(list.flatMap((x) => { const n = cents(p[x.id] ?? ''); return n === undefined ? [] : [[x.id, n]] as [string, number][]; }));
  const bad = !date || !time || Date.parse(date) < world.now, none = !Object.keys(priced).length;
  return (
    <Form title={t.addNight} label={t.addNight} close={close} send={() => { setTried(true); if (bad || none) return false; act((x) => addSession(x, { event: e, venue: v, date, time, prices: priced })); }}>
      <Select id="n-event" label={t.event} value={e} onChange={(x) => setE(x.target.value)} options={world.events.map((x) => ({ value: x.id, label: x.name }))} />
      <Select id="n-venue" label={t.venue} value={v} onChange={(x) => { setV(x.target.value); setP({}); }} options={world.venues.map((x) => ({ value: x.id, label: `${x.name}, ${city(world, x.city).name}` }))} />
      <div className="grid grid-cols-2 gap-3"><Input id="n-date" type="date" label={t.date} value={date} error={tried && bad ? t.badDate : undefined} onChange={(x) => setDate(x.target.value)} /><Input id="n-time" type="time" label={t.time} value={time} onChange={(x) => setTime(x.target.value)} /></div>
      <p className="text-xs text-text-secondary">{t.zoneText(city(world, hall.city).name, f.hour(world.now, zone))}</p>
      <fieldset className="space-y-3"><legend className="mb-2 text-sm font-semibold">{t.prices}</legend>{list.map((x) => <Input key={x.id} id={`n-${x.id}`} label={x.name} inputMode="decimal" suffixIcon={<span className="text-xs">{world.currency}</span>} value={p[x.id] ?? ''} onChange={(y) => setP({ ...p, [x.id]: y.target.value })} />)}{tried && none && <p role="alert" className="text-sm text-error-fg">{t.noPrice}</p>}</fieldset>
    </Form>
  );
}

/* ── The office ── */
function Overview() {
  const { w, world, f, go } = useDesk(), t = w.office, ahead = world.sessions.filter((s) => s.at > world.now), sum = ahead.reduce((n, s) => { const x = taken(world, s.id); return { sold: n.sold + x.sold, money: n.money + x.money }; }, { sold: 0, money: 0 }), found = check(world);
  return (
    <div className="space-y-5">
      <PageHeader title={w.admin.overview} subtitle={t.overviewText} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><StatCard label={t.ahead} value={f.n(ahead.length)} /><StatCard label={t.soldTickets} value={f.n(sum.sold)} /><StatCard label={t.money} value={f.money(sum.money)} /><StatCard label={t.waiting} value={f.n(world.orders.filter((o) => o.status === 'pending').length)} /></div>
      {found.length > 0 && <AlertBanner variant="warning" title={t.found(found.length)} message={t.foundText} action={{ label: w.admin.check, onClick: () => go({ page: 'admin', view: 'check' }) }} />}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title={t.fullness} subtitle={t.fullnessText}><BarList sort="none" max={100} ariaLabel={t.fullness} valueFormatter={(n) => `${n} %`} items={ahead.sort((a, b) => a.at - b.at).slice(0, 8).map((s) => ({ id: String(s.id), label: event(world, s.event).name, meta: <When s={s} />, value: Math.round((1 - free(world, s) / room(world, s)) * 100) }))} /></Card>
        <Card title={t.latest} headerRight={<Go to={{ page: 'admin', view: 'orders' }} className="text-sm">{t.all}</Go>}><ul className="divide-y divide-border text-sm">{world.orders.slice(-8).reverse().map((o) => <li key={o.id} className="flex items-center gap-3 py-2"><Go to={{ page: 'admin', view: 'orders', id: String(o.id) }} className="font-mono font-semibold">{o.pnr}</Go><span className="min-w-0 flex-1 truncate">{event(world, session(world, o.session).event).name}</span><span className="tabular-nums">{f.money(total(o))}</span><StatusBadge status={o.status} /></li>)}</ul></Card>
      </div>
    </div>
  );
}

function EventForm({ e, close }: { e?: Event; close: () => void }) {
  const { w, world, act } = useDesk(), t = w.office, [v, setV] = useState({ name: e?.name ?? '', about: e?.about ?? '', category: e?.category ?? ('concert' as Category), artists: e?.artists ?? [] }), [tried, setTried] = useState(false);
  return (
    <Form title={e ? t.editEvent : t.addEvent} label={w.save} close={close} send={() => { setTried(true); if (!v.name.trim()) return false; act((x) => saveEvent(x, { ...v, name: v.name.trim(), id: e?.id })); }}>
      <p className="text-sm text-text-secondary">{t.eventText}</p>
      <Input id="e-name" label={t.name} required value={v.name} error={tried && !v.name.trim() ? t.needName : undefined} onChange={(x) => setV({ ...v, name: x.target.value })} />
      <Select id="e-cat" label={t.category} value={v.category} onChange={(x) => setV({ ...v, category: x.target.value as Category })} options={CATEGORIES.map((c) => ({ value: c, label: w.categories[c] }))} />
      <CheckboxGroup legend={w.site.artists} options={world.artists.map((a) => ({ value: a.id, label: a.name }))} selected={v.artists} onChange={(artists) => setV({ ...v, artists })} />
      <Textarea id="e-about" label={t.text} rows={3} value={v.about} onChange={(x) => setV({ ...v, about: x.target.value })} />
    </Form>
  );
}
function EventsAdmin() {
  const { w, world, f, act, go } = useDesk(), t = w.office, [form, setForm] = useState<{ e?: Event } | null>(null), [night, setNight] = useState<string | null>(null), [ask, setAsk] = useState<Question | null>(null);
  return (
    <div className="space-y-4"><PageHeader title={w.admin.events} subtitle={t.eventsText} />
      <Card title={w.admin.events} headerRight={<Add label={t.addEvent} onClick={() => setForm({})} />}><Rows caption={w.admin.events} rows={world.events} find={t.findEvent} size={12} empty={w.none} name={(e) => e.name} columns={[
        { key: 'name', header: t.event, find: (e) => e.name, render: (e) => <span className="flex items-center gap-3"><span className="h-10 w-16 shrink-0 overflow-hidden rounded-md"><Poster id={e.id} category={e.category} hue={e.hue} /></span><Go to={{ page: 'event', id: e.id }} className="font-medium">{e.name}</Go></span> },
        { key: 'cat', header: t.category, render: (e) => w.categories[e.category] }, { key: 'artists', header: w.site.artists, render: (e) => e.artists.map((a) => artist(world, a).name).join(', ') || '—' },
        { key: 'nights', header: w.admin.sessions, align: 'right', render: (e) => f.n(world.sessions.filter((s) => s.event === e.id).length) },
      ]} actions={[{ id: 'edit', label: t.edit, onClick: (e) => setForm({ e }) }, { id: 'night', label: t.addNight, onClick: (e) => setNight(e.id) }, { id: 'see', label: t.onSite, onClick: (e) => go({ page: 'event', id: e.id }) }, { id: 'remove', label: t.remove, destructive: true, hidden: (e) => world.sessions.some((s) => s.event === e.id), onClick: (e) => setAsk({ title: t.removeEvent, text: e.name, yes: t.remove, then: () => act((x) => removeEvent(x, e.id)) }) }]} /></Card>
      {form && <EventForm e={form.e} close={() => setForm(null)} />}{night && <NewNight of={night} close={() => setNight(null)} />}<Sure ask={ask} close={() => setAsk(null)} />
    </div>
  );
}
function Sessions() { const { w, world } = useDesk(), t = w.office, [add, setAdd] = useState(false); return <div className="space-y-4"><PageHeader title={w.admin.sessions} subtitle={t.sessionsText} /><Card title={t.ahead} headerRight={<Add label={t.addNight} onClick={() => setAdd(true)} />}><SessionRows may list={world.sessions} /></Card>{add && <NewNight close={() => setAdd(false)} />}</div>; }
function VenuesAdmin() {
  const { w, world, f, go } = useDesk(), t = w.office;
  return <div className="space-y-4"><PageHeader title={w.admin.venues} subtitle={t.venuesText} /><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{world.venues.map((v) => <Card key={v.id} title={v.name} subtitle={city(world, v.city).name}><Plan sections={v.sections} label={w.site.plan(v.name)} /><p className="my-3 text-sm text-text-secondary">{t.sections(v.sections.length, f.n(v.sections.filter((x) => !x.off).reduce((n, x) => n + holds(x), 0)))}</p><Button size="sm" onClick={() => go({ page: 'admin', view: 'venues', id: v.id })}>{t.plan}</Button></Card>)}</div></div>;
}
function ArtistsAdmin() { const { w, world, f } = useDesk(), t = w.office; return <div className="space-y-4"><PageHeader title={w.admin.artists} subtitle={t.artistsText} /><Card title={w.admin.artists}><Rows caption={w.admin.artists} rows={world.artists} empty={w.none} columns={[{ key: 'name', header: t.name, render: (a) => <span className="flex items-center gap-3"><Face name={a.name} hue={a.hue} className="h-9 w-9 text-xs" /><Go to={{ page: 'artist', id: a.id }} className="font-medium">{a.name}</Go></span> }, { key: 'events', header: w.admin.events, render: (a) => world.events.filter((e) => e.artists.includes(a.id)).map((e) => e.name).join(', ') || '—' }, { key: 'team', header: w.owner.team, align: 'right', render: (a) => f.n(world.staff.filter((p) => p.at === a.id).length) }]} /></Card></div>; }
function Users() { const { w, world, f } = useDesk(), t = w.office; return <div className="space-y-4"><PageHeader title={w.admin.users} subtitle={t.usersText} /><Card title={w.admin.users}><Rows caption={w.admin.users} rows={world.users} size={10} find={t.findUser} empty={w.none} columns={[{ key: 'name', header: t.name, find: (u) => u.name, render: (u) => <span className="font-medium">{u.name}</span> }, { key: 'by', header: t.signIn, render: (u) => u.by }, { key: 'role', header: t.role, render: (u) => <span className="flex flex-wrap gap-1">{u.admin && <Badge variant="primary">{w.panels.admin}</Badge>}{world.staff.filter((p) => p.name === u.name).map((p) => <Badge key={p.id}>{(world.venues.find((v) => v.id === p.at) ?? artist(world, p.at)).name}: {w.roles[p.role]}</Badge>)}{!u.admin && !world.staff.some((p) => p.name === u.name) && <Quiet>{t.customer}</Quiet>}</span> }, { key: 'orders', header: w.admin.orders, align: 'right', sort: (u) => world.orders.filter((o) => o.buyer === u.name).length, render: (u) => f.n(world.orders.filter((o) => o.buyer === u.name).length) }, { key: 'since', header: t.since, render: (u) => f.stamp(u.since).split(/[ ,]/)[0] }]} /></Card></div>; }
function PlacesAdmin() { const { w, world, f } = useDesk(), t = w.office; return <div className="space-y-4"><PageHeader title={w.admin.places} subtitle={t.placesText} /><Card title={w.city}><Rows caption={w.city} rows={world.cities} empty={w.none} columns={[{ key: 'name', header: w.city, render: (c) => <span className="font-medium">{c.name}</span> }, { key: 'country', header: t.country, render: (c) => world.countries.find((x) => x.id === c.country)!.name }, { key: 'zone', header: t.zone, render: (c) => <span className="font-mono text-xs">{c.zone}</span> }, { key: 'now', header: t.nowThere, render: (c) => <span className="tabular-nums">{f.hour(world.now, c.zone)}</span> }, { key: 'halls', header: w.admin.venues, align: 'right', render: (c) => f.n(world.venues.filter((v) => v.city === c.id).length) }]} /></Card></div>; }
function Check() {
  const { w, world, act, go } = useDesk(), t = w.office, rows = check(world);
  return <div className="space-y-4"><PageHeader title={w.admin.check} subtitle={t.checkText} />{rows.length ? <Card title={t.found(rows.length)}><Rows caption={w.admin.check} rows={rows} empty={w.none} columns={[{ key: 'kind', header: t.finding, render: (x) => <span className="flex items-start gap-2"><Icon icon={faTriangleExclamation} className="mt-1 h-3.5 w-3.5 shrink-0 text-warning" /><span><span className="block font-semibold">{t.findings[x.kind][0]}</span><Quiet className="text-xs">{t.findings[x.kind][1]}</Quiet></span></span> }, { key: 'where', header: t.where, render: (x) => <>{venue(world, x.venue).name}<Quiet className="block text-xs">{x.what}{x.count ? ` × ${x.count}` : ''}{x.session && <> · <When s={session(world, x.session)} /></>}</Quiet></> }, { key: 'do', header: t.repair, render: (x) => (x.kind === 'price' ? <Button size="sm" variant="outline" onClick={() => go({ page: 'admin', view: 'sessions' })}>{t.prices}</Button> : <Button size="sm" variant="outline" onClick={() => act((y) => repair(y, x))}>{t.remove}</Button>) }]} /></Card> : <AlertBanner variant="success" title={t.clean} message={t.cleanText} />}</div>;
}
function Settings() {
  const { w, world, act } = useDesk(), t = w.office, set = (k: keyof World['settings']) => (e: { target: { value: string } }) => act((x) => ({ ...x, settings: { ...x.settings, [k]: +e.target.value } }));
  return <div className="space-y-4"><PageHeader title={w.admin.settings} subtitle={t.settingsText} /><Card title={t.selling}><div className="grid gap-4 sm:grid-cols-3"><Select id="hold" label={t.hold} value={String(world.settings.hold)} onChange={set('hold')} options={[2, 5, 10, 15].map((n) => ({ value: String(n), label: t.minutes(n) }))} /><Select id="most" label={t.most} value={String(world.settings.most)} onChange={set('most')} options={[2, 4, 6, 8].map((n) => ({ value: String(n), label: String(n) }))} /><Select id="early" label={t.early} value={String(world.settings.early)} onChange={set('early')} options={[30, 60, 90].map((n) => ({ value: String(n), label: t.minutes(n) }))} /></div></Card></div>;
}

export function Admin({ view, id }: { view: AdminView; id?: string }) {
  const { w, world, go } = useDesk();
  switch (view) {
    case 'overview': return <Overview />;
    case 'events': return <EventsAdmin />;
    case 'sessions': return <Sessions />;
    case 'venues': return id ? <HallEditor key={id} id={id} /> : <VenuesAdmin />;
    case 'artists': return <ArtistsAdmin />;
    case 'users': return <Users />;
    case 'places': return <PlacesAdmin />;
    case 'check': return <Check />;
    case 'settings': return <Settings />;
    case 'orders': return id ? <OrderDetail may id={+id} back={() => go({ page: 'admin', view })} /> : <div className="space-y-4"><PageHeader title={w.admin.orders} subtitle={w.office.ordersText} /><Card><OrderRows list={world.orders} open={(n) => go({ page: 'admin', view, id: String(n) })} /></Card></div>;
  }
}

/* ── A hall's or an artist's own panel: the same pages, and nothing of anyone else ── */
export const nightsOf = (world: World, kind: 'venue' | 'artist', of: string) => world.sessions.filter((s) => (kind === 'venue' ? s.venue === of : event(world, s.event).artists.includes(of))).sort((a, b) => a.at - b.at);
export function Owner({ kind, of, view }: { kind: 'venue' | 'artist'; of: string; view: Exclude<OwnerView, 'door'> }) {
  const { w, world, f, act } = useDesk(), t = w.owner, list = nightsOf(world, kind, of), ids = new Set(list.map((s) => s.id)), orders = world.orders.filter((o) => ids.has(o.session)), [add, setAdd] = useState(false), sum = list.reduce((n, s) => { const x = taken(world, s.id); return [n[0] + x.sold, n[1] + x.money]; }, [0, 0]);
  if (view === 'schedule') return <div className="space-y-4"><PageHeader title={t.schedule} subtitle={t.scheduleText} /><div className="grid grid-cols-2 gap-3 sm:grid-cols-3"><StatCard label={w.office.ahead} value={f.n(list.filter((s) => s.at > world.now).length)} /><StatCard label={w.office.soldTickets} value={f.n(sum[0])} /><StatCard label={w.office.money} value={f.money(sum[1])} /></div><Card><SessionRows list={list} /></Card></div>;
  if (view === 'orders') return <OwnerOrders list={orders} />;
  const people = world.staff.filter((p) => p.at === of), owners = people.filter((p) => p.role === 'owner').length;
  return <div className="space-y-4"><PageHeader title={t.team} subtitle={t.teamText} /><Card title={t.team} headerRight={<Add label={t.invite} onClick={() => setAdd(true)} />}><Rows<Person> caption={t.team} rows={people} empty={w.none} name={(p) => p.name} columns={[{ key: 'name', header: w.office.name, render: (p) => <span className="font-medium">{p.name}</span> }, { key: 'role', header: w.office.role, render: (p) => <Badge variant={p.role === 'owner' ? 'primary' : 'neutral'}>{w.roles[p.role]}</Badge> }, { key: 'may', header: t.may, render: (p) => <Quiet>{t.rights[p.role]}</Quiet> }]} actions={[{ id: 'remove', label: w.office.remove, destructive: true, hidden: (p) => p.role === 'owner' && owners < 2, onClick: (p) => act((x) => removePerson(x, p.id)) }]} /></Card>{add && <Invite of={of} close={() => setAdd(false)} />}</div>;
}
function OwnerOrders({ list }: { list: Order[] }) { const { w } = useDesk(), [id, setId] = useState<number | null>(null); return id ? <OrderDetail id={id} back={() => setId(null)} /> : <div className="space-y-4"><PageHeader title={w.owner.orders} subtitle={w.owner.ordersText} /><Card><OrderRows list={list} open={setId} /></Card></div>; }
function Invite({ of, close }: { of: string; close: () => void }) {
  const { w, world, act } = useDesk(), free = world.users.filter((u) => !world.staff.some((p) => p.at === of && p.name === u.name)), [name, setName] = useState(free[0].name), [role, setRole] = useState<Person['role']>('manager');
  return <Form title={w.owner.invite} label={w.owner.invite} close={close} send={() => { act((x) => addPerson(x, name, of, role)); }}><Select id="i-name" label={w.office.name} value={name} onChange={(e) => setName(e.target.value)} options={free.map((u) => ({ value: u.name, label: u.name }))} /><Select id="i-role" label={w.office.role} value={role} onChange={(e) => setRole(e.target.value as Person['role'])} options={(['manager', 'owner'] as const).map((r) => ({ value: r, label: `${w.roles[r]}: ${w.owner.rights[r]}` }))} /></Form>;
}

/* ── Marketing ── */
function PostForm({ p, close }: { p?: Post; close: () => void }) {
  const { w, act } = useDesk(), t = w.market, [v, setV] = useState({ title: p?.title ?? '', text: p?.text ?? '', category: p?.category ?? ('news' as Post['category']) }), [tried, setTried] = useState(false), keep = (draft: boolean) => { setTried(true); if (!v.title.trim() || !v.text.trim()) return false; act((x) => savePost(x, { ...v, id: p?.id, draft })); return true; };
  return <Form title={p ? t.edit : t.write} label={t.publish} close={close} send={() => keep(false)}><Input id="t-title" label={t.title} required value={v.title} error={tried && !v.title.trim() ? w.office.needName : undefined} onChange={(e) => setV({ ...v, title: e.target.value })} /><Select id="t-cat" label={w.office.category} value={v.category} onChange={(e) => setV({ ...v, category: e.target.value as Post['category'] })} options={(['news', 'guide'] as const).map((k) => ({ value: k, label: w.postKinds[k] }))} /><Textarea id="t-text" label={w.office.text} rows={6} value={v.text} error={tried && !v.text.trim() ? t.needText : undefined} onChange={(e) => setV({ ...v, text: e.target.value })} /><Button variant="ghost" onClick={() => { if (keep(true)) close(); }}>{t.asDraft}</Button></Form>;
}
export function Market({ view }: { view: 'posts' | 'categories' | 'letters' }) {
  const { w, world, f, act, go } = useDesk(), t = w.market, [form, setForm] = useState<{ p?: Post } | null>(null), [subject, setSubject] = useState('');
  if (view === 'categories') return <div className="space-y-4"><PageHeader title={t.categories} subtitle={t.categoriesText} /><Card><Rows caption={t.categories} rows={(['news', 'guide'] as const).map((id) => ({ id }))} empty={w.none} columns={[{ key: 'name', header: w.office.name, render: (x) => <span className="font-medium">{w.postKinds[x.id]}</span> }, { key: 'n', header: t.posts, align: 'right', render: (x) => f.n(world.posts.filter((p) => p.category === x.id).length) }]} /></Card></div>;
  if (view === 'letters') return <div className="space-y-4"><PageHeader title={t.letters} subtitle={t.lettersText} /><div className="grid grid-cols-2 gap-3"><StatCard label={t.readers} value={f.n(world.readers)} /><StatCard label={t.sentAll} value={f.n(world.letters.length)} /></div><Card title={t.newLetter}><form className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); if (subject.trim()) { act((x) => sendLetter(x, subject.trim())); setSubject(''); } }}><Input id="l-subject" label={t.subject} value={subject} onChange={(e) => setSubject(e.target.value)} className="min-w-64 flex-1" /><Button type="submit" disabled={!subject.trim()}>{t.send(f.n(world.readers))}</Button></form><p className="mt-2 text-xs text-text-secondary">{t.notSent}</p></Card><Card title={t.letters}><Rows caption={t.letters} rows={world.letters} empty={w.none} columns={[{ key: 's', header: t.subject, render: (l) => <span className="font-medium">{l.subject}</span> }, { key: 'at', header: w.office.when, render: (l) => f.stamp(l.at) }, { key: 'n', header: t.readers, align: 'right', render: (l) => f.n(l.sent) }]} /></Card></div>;
  return (
    <div className="space-y-4"><PageHeader title={t.posts} subtitle={t.postsText} /><Card title={t.posts} headerRight={<Add label={t.write} onClick={() => setForm({})} />}><Rows caption={t.posts} rows={[...world.posts].sort((a, b) => b.at - a.at)} empty={w.none} name={(p) => p.title} columns={[{ key: 'title', header: t.title, render: (p) => <span className="font-medium">{p.title}</span> }, { key: 'cat', header: w.office.category, render: (p) => w.postKinds[p.category] }, { key: 'state', header: w.office.state, render: (p) => <Badge variant={p.draft ? 'neutral' : 'success'} dot>{p.draft ? t.draft : t.live}</Badge> }, { key: 'at', header: w.office.when, render: (p) => f.stamp(p.at) }]} actions={[{ id: 'edit', label: w.office.edit, onClick: (p) => setForm({ p }) }, { id: 'pub', label: t.publish, hidden: (p) => !p.draft, onClick: (p) => act((x) => savePost(x, { ...p, draft: false })) }, { id: 'see', label: w.office.onSite, hidden: (p) => p.draft, onClick: (p) => go({ page: 'post', id: p.id }) }, { id: 'remove', label: w.office.remove, destructive: true, onClick: (p) => act((x) => removePost(x, p.id)) }]} /></Card>{form && <PostForm p={form.p} close={() => setForm(null)} />}</div>
  );
}

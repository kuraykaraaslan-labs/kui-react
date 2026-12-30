'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { faCheck, faCircleCheck, faClock, faLock, faTicket } from '@fortawesome/free-solid-svg-icons';
import { faPaypal, faStripe } from '@fortawesome/free-brands-svg-icons';
import { cn } from '@/libs/utils/cn';
import { AlertBanner } from '@/modules/ui/AlertBanner';
import { Button } from '@/modules/ui/Button';
import { Card } from '@/modules/ui/Card';
import { DescriptionList } from '@/modules/ui/DescriptionList';
import { EmptyState } from '@/modules/ui/EmptyState';
import { RadioGroup } from '@/modules/ui/RadioGroup';
import { Toggle } from '@/modules/ui/Toggle';
import { TicketCard } from '@/modules/domains/event/TicketCard';
import { SeatMapPicker } from '@/modules/domains/event/SeatMapPicker';
import { Cta, Trail, Wide, crumbs } from './site';
import { Count, Icon, Invoice, Places, Qr, Quiet, ring, StatusBadge, useDesk, type Route } from './ui';
import { basket, cancel, city, codeOf, drop, event, free, left, ME, mine, order, pay, placeOf, PLAN, saleOf, section, session, shapesOf, take, tick, total, treeOf, venue, zoneOf, type Method, type Order } from './world';

/** Seats, details, payment, tickets: the theme's own row of steps. */
function Steps({ at }: { at: number }) {
  const { w } = useDesk();
  return <ol className="mx-auto mb-6 flex max-w-xl items-start">{w.buy.steps.map((label, i, all) => <li key={label} aria-current={i === at ? 'step' : undefined} className={cn('flex items-start', i < all.length - 1 && 'flex-1')}><span className="flex w-14 flex-col items-center gap-1"><span className={cn('grid h-7 w-7 place-items-center rounded-full text-xs font-bold', i < at ? 'bg-success text-text-inverse' : i === at ? 'bg-primary text-primary-fg' : 'border border-border bg-surface-overlay text-text-secondary')}>{i < at ? <Icon icon={faCheck} className="h-3 w-3" /> : i + 1}</span><span className={cn('text-[11px] font-medium', i === at ? 'text-primary' : 'text-text-secondary')}>{label}</span></span>{i < all.length - 1 && <span aria-hidden="true" className={cn('mt-3.5 h-px flex-1', i < at ? 'bg-success' : 'bg-border')} />}</li>)}</ol>;
}

function Clock({ o }: { o: Order }) {
  const { w, world, f, act } = useDesk(), t = w.buy, ms = o.until - world.now;
  return <div className="rounded-lg bg-surface-overlay p-3 text-sm"><p className="flex items-center gap-2 font-semibold"><Icon icon={faClock} />{t.held}<span role="timer" className={cn('ms-auto text-base tabular-nums', ms <= 60_000 && 'text-error-fg')}>{f.clock(ms)}</span></p><p className="mt-1 text-text-secondary">{t.heldText}</p><button type="button" onClick={() => act((x) => tick(x, Math.ceil((o.until - x.now) / 1000)))} className={cn('mt-2 rounded text-xs font-medium text-primary hover:underline', ring)}>{t.skip}</button></div>;
}
function Summary({ o, children, edit }: { o?: Order; children?: ReactNode; edit?: boolean }) {
  const { w, world, f, act } = useDesk(), t = w.buy;
  return (
    <Card title={t.yours} className="self-start">
      {!o ? <p className="text-sm text-text-secondary">{t.none(world.settings.most)}</p> : <div className="space-y-3">
        <ul className="divide-y divide-border text-sm">{o.lines.map((l, i) => { const x = section(world, session(world, o.session), l.section), name = l.seat ? t.seat(x?.name ?? '', placeOf(l.seat)) : (x?.name ?? ''); return <li key={`${l.seat}-${i}`} className="flex items-center gap-2 py-2"><span className="min-w-0 flex-1">{name}{!l.seat && <Quiet className="ms-1.5 text-xs">{w.standing}</Quiet>}</span><span className="tabular-nums">{f.money(l.price)}</span>{edit && <Button size="sm" variant="ghost" aria-label={t.remove(name)} onClick={() => act((y) => drop(y, l.section, l.seat))}>×</Button>}</li>; })}<li className="flex justify-between py-2 text-base font-bold"><span>{w.total}</span><span className="tabular-nums">{f.money(total(o))}</span></li></ul>
        <Clock o={o} />
      </div>}
      {children}
    </Card>
  );
}
function Night({ id }: { id: number }) {
  const { world, f } = useDesk(), s = session(world, id), zone = zoneOf(world, s), v = venue(world, s.venue);
  return <div className="mb-5"><h1 className="text-2xl font-black">{event(world, s.event).name}</h1><p className="text-sm text-text-secondary">{f.long(s.at, zone)}, {f.hour(s.at, zone)} · {v.name}, {city(world, v.city).name}</p></div>;
}

export function Checkout({ id }: { id: number }) {
  const { w, world, f, act, go } = useDesk(), t = w.buy, s = session(world, id), o = basket(world), own = o?.session === id ? o : undefined, last = mine(world)[0], sale = saleOf(world, s), full = (own?.lines.length ?? 0) >= world.settings.most, sample = (n: number) => f.money(Math.round(n * 100));
  // The other buyers of this night come while it is looked at.
  useEffect(() => { act((x) => ({ ...x, watched: id })); return () => { act((x) => ({ ...x, watched: undefined })); }; }, [id, act]);
  const count = (x: string) => own?.lines.filter((l) => l.section === x).length ?? 0;
  return (
    <Wide>
      <Trail items={[...crumbs(world, s), [t.title]]} /><Steps at={0} /><Night id={id} />
      {!own && last?.expired && last.session === id && <div className="mb-4"><AlertBanner variant="warning" title={t.expired} message={t.expiredText} /></div>}
      {sale !== 'open' && !own ? <EmptyState icon={<Icon icon={faTicket} className="h-6 w-6" />} title={w.sale[sale]} description={t.closed[sale as 'soon']} action={<Button variant="outline" onClick={() => go({ page: 'event', id: s.event })}>{t.otherNights}</Button>} /> : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <SeatMapPicker key={id} sections={treeOf(world, s)} selectedSeatIds={own?.lines.flatMap((l) => l.seat ?? []) ?? []} maxSelectable={world.settings.most} mapShapes={shapesOf(world, s)} mapViewBox={PLAN.viewBox} mapMaxWidth={640} stagePoints={PLAN.stage.points} stageLabel={w.map.stage} stageLabelX={PLAN.stage.x} stageLabelY={PLAN.stage.y} messages={w.map} formatPrice={sample} className="self-start"
            onSeatToggle={(seat) => act((x) => (basket(x)?.lines.some((l) => l.seat === seat) ? drop(x, '', seat) : take(x, id, seat.split('/')[0], seat)))}
            renderStanding={(n) => { const x = section(world, s, n.section.sectionId)!; return <div className="flex flex-col items-center gap-3 py-10 text-center"><p className="text-lg font-bold">{w.standing}</p><p className="max-w-sm text-sm text-text-secondary">{t.standingText}</p><Count label={x.name} value={count(x.id)} less={() => act((y) => drop(y, x.id))} more={() => act((y) => take(y, id, x.id))} max={full || !left(world, s, x)} /><p className="text-sm font-semibold">{t.available(left(world, s, x))}</p></div>; }} />
          <Summary o={own} edit><Cta className="mt-4 w-full" disabled={!own} onClick={() => go({ page: 'details', id: own!.id })}>{t.next}</Cta><p className="mt-3 text-xs text-text-secondary">{t.others(free(world, s))}</p></Summary>
        </div>
      )}
    </Wide>
  );
}

/** The order ran out while the visitor was further on: back to the seats, and say so. */
function useStillWaiting(o: Order | undefined) {
  const { go } = useDesk(), gone = !o || o.status === 'cancelled';
  useEffect(() => { if (gone) go(o ? { page: 'checkout', id: o.session } : { page: 'orders' }); }, [gone, go, o]);
  return !gone;
}

export function Details({ id }: { id: number }) {
  const { w, lang, world, go } = useDesk(), t = w.buy, o = order(world, id), here = useStillWaiting(o), [bill, setBill] = useState('person');
  if (!here || !o) return null;
  return (
    <Wide className="max-w-5xl">
      <Trail items={[...crumbs(world, session(world, o.session)), [t.title]]} /><Steps at={1} /><Night id={o.session} />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Card title={t.details} subtitle={t.detailsText}><div className="space-y-5"><DescriptionList columns={2} layout="stacked" items={[{ label: t.name, value: ME[lang] }, { label: t.mail, value: 'visitor@example.com' }, { label: t.address, value: t.addressIs }, { label: t.phone, value: '—' }]} /><RadioGroup name="bill" legend={t.bill} value={bill} onChange={setBill} options={[{ value: 'person', label: t.person }, { value: 'company', label: t.company }]} /></div></Card>
        <Summary o={o}><Cta className="mt-4 w-full" onClick={() => go({ page: 'gateway', id })}>{t.toPay}</Cta><Button variant="ghost" className="mt-2 w-full" onClick={() => go({ page: 'checkout', id: o.session })}>{t.change}</Button></Summary>
      </div>
    </Wide>
  );
}

/** The gateway is an application of its own: it knows the order, the amount and the ways to pay, and nothing of the site. */
export function Gateway({ id }: { id: number }) {
  const { w, lang, world, f, act, go } = useDesk(), t = w.buy, o = order(world, id), here = useStillWaiting(o), [how, setHow] = useState<Method>('stripe'), [twice, setTwice] = useState(false), [busy, setBusy] = useState(false);
  useEffect(() => { if (o?.status === 'completed' && !busy) go({ page: 'order', id }); }, [o?.status, busy, go, id]);
  if (!here || !o) return null;
  const send = () => { setBusy(true); act((x) => (twice ? pay(pay(x, id, how), id, how) : pay(x, id, how))); setTimeout(() => setBusy(false), 700); };
  return (
    <div className="min-h-full bg-surface-sunken px-4 py-8 text-text-primary sm:py-12">
      <div className="mx-auto max-w-xl space-y-4">
        <div className="flex items-center justify-between"><p className="flex items-center gap-2 font-black"><Icon icon={faLock} />{t.gateway}</p><p className="text-sm text-text-secondary">{w.brand}</p></div>
        <Card>
          <p className="text-sm text-text-secondary">{t.amount}</p><p className="text-4xl font-black tabular-nums">{f.money(total(o))}</p>
          <dl className="my-5 divide-y divide-border border-y border-border text-sm">{([[t.order, <span key="o" className="font-mono">{o.pnr}</span>], [t.event, event(world, session(world, o.session).event).name], [t.seats, <Places key="p" o={o} />], [t.billTo, `${ME[lang]}, ${t.addressIs}`], [t.held, <span key="c" role="timer" className="tabular-nums">{f.clock(o.until - world.now)}</span>]] as [string, ReactNode][]).map(([a, b]) => <div key={a} className="flex justify-between gap-4 py-2"><dt className="text-text-secondary">{a}</dt><dd className="text-end font-medium">{b}</dd></div>)}</dl>
          <fieldset className="grid grid-cols-2 gap-3"><legend className="mb-2 text-sm font-semibold">{t.how}</legend>{([['stripe', faStripe, 'Stripe'], ['paypal', faPaypal, 'PayPal']] as const).map(([key, icon, name]) => <label key={key} className={cn('flex cursor-pointer items-center gap-3 rounded-xl border-2 p-3 has-focus-visible:ring-2 has-focus-visible:ring-border-focus', how === key ? 'border-primary bg-primary-subtle' : 'border-border')}><input type="radio" name="how" checked={how === key} onChange={() => setHow(key)} className="sr-only" /><Icon icon={icon} className="h-6 w-6" /><span className="font-semibold">{name}</span></label>)}</fieldset>
          <p className="my-4 rounded-lg bg-info-subtle p-3 text-sm text-info-fg">{t.noCard}</p>
          <Cta className="w-full py-3 text-base" disabled={busy} onClick={send}>{busy ? t.working : `${t.pay} · ${f.money(total(o))}`}</Cta>
          <div className="mt-4 border-t border-dashed border-border-strong pt-4"><Toggle id="twice" size="sm" label={t.twice} description={t.twiceText} checked={twice} onChange={setTwice} /></div>
        </Card>
        <Button variant="ghost" className="w-full" onClick={() => { act((x) => cancel(x, id)); }}>{t.giveUp}</Button>
      </div>
    </div>
  );
}

export function Tickets({ o }: { o: Order }) {
  const { w, world, f } = useDesk(), s = session(world, o.session), v = venue(world, s.venue), zone = zoneOf(world, s), e = event(world, s.event);
  // The ticket writes the hall's own hour: its card knows only the browser's clock, so it gets the moment that reads the same there.
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(s.at).map((x) => [x.type, +x.value])), at = new Date(p.year, p.month - 1, p.day, p.hour, p.minute);
  return (
    <div className="grid gap-4 xl:grid-cols-2">{o.lines.map((l, i) => { const code = codeOf(o, i); return (
      <TicketCard key={code} messages={w.card} locale={f.place} code={<Qr code={code} label={w.qr(code)} />} ticket={{ ticketId: code, orderId: String(o.id), orderItemId: code, eventId: s.event, sectionId: l.section, seatId: l.seat ?? null, eventSeatId: l.seat ?? null, pricingId: l.section, attendeeName: o.buyer, qrCode: code, status: o.status === 'refunded' ? 'REFUNDED' : o.status === 'cancelled' ? 'CANCELLED' : l.usedAt ? 'USED' : 'VALID' } as Parameters<typeof TicketCard>[0]['ticket']}
        event={{ title: e.name, startAt: at, venueName: v.name, venueCity: city(world, v.city).name }} section={{ sectionName: section(world, s, l.section)?.name ?? l.section, seatLabel: l.seat ? placeOf(l.seat) : undefined }} />); })}</div>
  );
}

export function OrderPage({ id }: { id: number }) {
  const { w, world, f, go } = useDesk(), t = w.buy, o = order(world, id), [bill, setBill] = useState(false);
  if (!o) return <Orders />;
  const s = session(world, o.session), v = venue(world, s.venue), fine = o.status === 'completed';
  return (
    <Wide className="max-w-5xl">
      <Trail items={[[w.site.orders, { page: 'orders' }], [o.pnr]]} />
      {fine && <Steps at={4} />}
      <div className="mb-5 flex flex-wrap items-center gap-4 rounded-2xl border border-border bg-surface-raised p-5">
        <Icon icon={fine ? faCircleCheck : faTicket} className={cn('h-10 w-10', fine ? 'text-success' : 'text-text-secondary')} />
        <div className="min-w-56 flex-1"><h1 className="text-xl font-black">{fine ? t.ready : t.stands[o.status]}</h1><p className="text-sm text-text-secondary">{event(world, s.event).name} · {f.long(s.at, zoneOf(world, s))}, {f.hour(s.at, zoneOf(world, s))} · {v.name}</p><p className="mt-1 flex flex-wrap items-center gap-2 text-sm"><span className="font-mono font-semibold">{o.pnr}</span><StatusBadge status={o.status} /><span>{f.money(total(o))}</span></p>{o.tries > 1 && <p data-tries className="mt-2 text-sm text-success-fg">{t.once(o.tries)}</p>}</div>
        <div className="flex flex-wrap gap-2">{fine && <><Button variant="outline" onClick={() => setBill(true)}>{w.invoice.title}</Button><Button onClick={() => go({ page: 'owner', kind: 'venue', of: s.venue, view: 'door', night: s.id })}>{t.toDoor}</Button></>}{o.status === 'pending' && <Button onClick={() => go({ page: 'gateway', id })}>{t.pay}</Button>}</div>
      </div>
      {fine && <Tickets o={o} />}
      <div className="mt-6"><Mails o={o} /></div>
      {bill && <Invoice id={id} close={() => setBill(false)} />}
    </Wide>
  );
}
/** What was mailed about an order; nothing here is really sent. */
export function Mails({ o }: { o: Order }) {
  const { w, f } = useDesk();
  return <Card title={w.mail.title} subtitle={w.mail.about}><ul className="divide-y divide-border text-sm">{[...o.mails].reverse().map((m, i) => <li key={i} className="flex flex-wrap justify-between gap-x-4 py-2"><span><span className="font-semibold">{w.mail.kinds[m.kind][0]}</span> <Quiet>{w.mail.kinds[m.kind][1]}</Quiet></span><time className="text-text-secondary">{f.stamp(m.at)}</time></li>)}</ul></Card>;
}

const Empty = () => { const { w, go } = useDesk(); return <EmptyState icon={<Icon icon={faTicket} className="h-6 w-6" />} title={w.buy.noOrders} description={w.buy.noOrdersText} action={<Button onClick={() => go({ page: 'events' })}>{w.site.all}</Button>} />; };
export function Orders() {
  const { w, world, f, go } = useDesk(), list = mine(world);
  return <Wide className="max-w-4xl"><Trail items={[[w.site.orders]]} /><h1 className="mb-6 text-3xl font-black">{w.site.orders}</h1>{!list.length ? <Empty /> : <ul className="space-y-3">{list.map((o) => { const s = session(world, o.session), to: Route = o.status === 'pending' ? { page: 'checkout', id: s.id } : { page: 'order', id: o.id }; return <li key={o.id}><button type="button" onClick={() => go(to)} className={cn('flex w-full flex-wrap items-center gap-4 rounded-xl border border-border bg-surface-raised p-4 text-start hover:border-primary', ring)}><span className="min-w-52 flex-1"><span className="block font-bold">{event(world, s.event).name}</span><span className="block text-sm text-text-secondary">{f.long(s.at, zoneOf(world, s))} · <Places o={o} /></span></span><span className="font-mono text-sm">{o.pnr}</span><StatusBadge status={o.status} /><span className="font-bold tabular-nums">{f.money(total(o))}</span></button></li>; })}</ul>}</Wide>;
}
export function MyTickets() {
  const { w, world } = useDesk(), list = mine(world).filter((o) => o.status === 'completed');
  return <Wide className="max-w-5xl"><Trail items={[[w.site.tickets]]} /><h1 className="mb-6 text-3xl font-black">{w.site.tickets}</h1>{list.length ? <div className="space-y-4">{list.map((o) => <Tickets key={o.id} o={o} />)}</div> : <Empty />}</Wide>;
}

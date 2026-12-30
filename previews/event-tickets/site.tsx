'use client';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { faBars, faCalendarDays, faChevronDown, faFire, faLocationDot, faPause, faPlay, faTicket, faXmark } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { Badge } from '@/modules/ui/Badge';
import { Button } from '@/modules/ui/Button';
import { Card } from '@/modules/ui/Card';
import { DropdownMenu } from '@/modules/ui/DropdownMenu';
import { EmptyState } from '@/modules/ui/EmptyState';
import { SearchBar } from '@/modules/ui/SearchBar';
import { Face, Plan, Poster } from './art';
import { CATEGORIES, type Category } from './data';
import { CATEGORY_ICON, Go, Icon, Quiet, ring, SaleBadge, useDesk, type Route } from './ui';
import { artist, basket, city, event, free, from, holds, ME, nights, room, saleOf, selling, slug, subscribe, venue, zoneOf, type Event, type Session, type World } from './world';

const BLUE = 'bg-linear-135 from-[#3b82f6] to-[#6366f1] text-white';
export const Cta = ({ children, onClick, disabled, className }: { children: ReactNode; onClick: () => void; disabled?: boolean; className?: string }) => <button type="button" disabled={disabled} onClick={onClick} className={cn('inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-bold shadow-[0_4px_16px_rgba(59,130,246,0.35)] hover:brightness-110 disabled:opacity-50 disabled:shadow-none', BLUE, ring, className)}>{children}</button>;
const Brand = () => { const { w } = useDesk(); return <><span aria-hidden="true" className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-[0_4px_14px_rgba(59,130,246,0.45)]', BLUE)}><Icon icon={faTicket} className="h-5 w-5" /></span><span className="text-start max-sm:hidden"><span className="block text-[15px] leading-tight font-black tracking-tight text-white">{w.brand}</span><span className="block text-[10px] font-medium tracking-widest text-white/60 uppercase">{w.slogan}</span></span></>; };
const LIGHT = `rounded-sm text-xs text-white/65 hover:text-white ${ring}`;

/** Events that are on in the chosen city, or anywhere, the next night first. */
const upcoming = (world: World, town?: string) => world.events.map((e) => ({ e, s: nights(world, e.id).filter((s) => !town || venue(world, s.venue).city === town) })).filter((x) => x.s.length).sort((a, b) => a.s[0].at - b.s[0].at);

function Town({ className }: { className?: string }) {
  const { w, world, town, setTown } = useDesk();
  return <DropdownMenu portal align="left" trigger={<button type="button" className={cn('inline-flex items-center gap-1.5', LIGHT, className)}><Icon icon={faLocationDot} className="h-3 w-3" />{town ? city(world, town).name : w.site.everywhere}<Icon icon={faChevronDown} className="h-2.5 w-2.5" /></button>} items={[{ id: 'all', label: w.site.everywhere, onClick: () => setTown() }, ...world.cities.map((c) => ({ id: c.id, label: c.name, onClick: () => setTown(c.id) }))]} />;
}

export function Site({ route, children }: { route: Route; children: ReactNode }) {
  const { w, lang, go, act, world, f } = useDesk(), t = w.site, [text, setText] = useState(''), [open, setOpen] = useState(false), [joined, setJoined] = useState(false), b = basket(world), at = route.page === 'events' ? route.category : undefined;
  const menu: [string, Route, boolean][] = [...CATEGORIES.map((c): [string, Route, boolean] => [w.categories[c], { page: 'events', category: c }, at === c]), [t.artists, { page: 'artists' }, route.page === 'artists'], [t.venues, { page: 'venues' }, route.page === 'venues'], [t.blog, { page: 'blog' }, route.page === 'blog'], [t.all, { page: 'events' }, route.page === 'events' && !at && !route.find]];
  const to = (r: Route) => { setOpen(false); go(r); };
  return (
    <div className="flex min-h-full flex-col bg-[#0e1521]">
      <div className="hidden border-b border-white/6 bg-[#091018] lg:block"><div className="mx-auto flex h-9 max-w-7xl items-center justify-between px-6"><Town /><div className="flex items-center gap-4"><button type="button" className={LIGHT} onClick={() => go({ page: 'orders' })}>{t.orders}</button><span aria-hidden="true" className="h-3 w-px bg-white/15" /><button type="button" className={cn(LIGHT, 'flex items-center gap-1.5')} onClick={() => go({ page: 'tickets' })}><Icon icon={faTicket} className="h-3 w-3" />{t.tickets}</button></div></div></div>
      <header className="sticky top-0 z-30 border-b border-white/8 bg-linear-to-b from-[#111d2e] to-[#0e1929] shadow-[0_4px_32px_rgba(0,0,0,0.4)]">
        <div className="mx-auto flex h-[62px] max-w-7xl items-center gap-4 px-4 sm:px-6">
          <button type="button" aria-label={w.brand} onClick={() => to({ page: 'home' })} className={cn('flex shrink-0 items-center gap-3 rounded-lg', ring)}><Brand /></button>
          <form role="search" className="max-w-lg min-w-0 flex-1" onSubmit={(e) => { e.preventDefault(); if (text.trim()) to({ page: 'events', find: text.trim() }); }}><SearchBar id="find" placeholder={t.find} value={text} onChange={setText} onClear={() => setText('')} className="[&_input]:border-white/12 [&_input]:bg-white/7 [&_input]:text-white [&_input]:placeholder:text-white/60 [&_input:focus]:border-blue-500 [&_input:focus]:bg-white/10" /></form>
          {b && route.page !== 'checkout' && route.page !== 'details' && <button type="button" onClick={() => to({ page: 'checkout', id: b.session })} className={cn('ms-auto shrink-0 rounded-full bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 tabular-nums', ring)}>{t.waiting(b.lines.length)} · {f.clock(b.until - world.now)}</button>}
          <span className={cn('flex shrink-0 items-center gap-2 text-sm font-semibold text-white/80 max-lg:hidden', (!b || route.page === 'checkout' || route.page === 'details') && 'ms-auto')}><Face name={ME[lang]} hue={210} className="h-8 w-8 text-xs" />{ME[lang]}</span>
          <button type="button" aria-expanded={open} aria-label={open ? t.shut : t.menu} onClick={() => setOpen(!open)} className={cn('ms-auto flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/15 text-white/80 lg:hidden', b && 'ms-0', ring)}><Icon icon={open ? faXmark : faBars} className="h-5 w-5" /></button>
        </div>
        <nav aria-label={t.menu} className="hidden border-t border-white/7 bg-white/3 lg:block"><div className="mx-auto flex max-w-7xl px-6">{menu.map(([label, r, here], i) => <button key={label} type="button" aria-current={here ? 'page' : undefined} onClick={() => go(r)} className={cn('group relative flex items-center gap-1.5 px-3 py-3 text-sm font-semibold whitespace-nowrap xl:px-4', here ? 'text-white' : 'text-white/65 hover:text-white', ring)}>{i < CATEGORIES.length && <Icon icon={CATEGORY_ICON[CATEGORIES[i]]} />}{label}<span aria-hidden="true" className={cn('absolute inset-x-3 bottom-0 h-0.5 rounded-full transition-transform group-hover:scale-x-100', BLUE, !here && 'scale-x-0')} /></button>)}</div></nav>
        {open && <div className="max-h-[70vh] space-y-1 overflow-y-auto border-t border-white/8 bg-[#111d2e] p-4 lg:hidden"><Town className="px-3 py-2 text-sm" />{[...menu, [t.orders, { page: 'orders' }, false] as (typeof menu)[number], [t.tickets, { page: 'tickets' }, false] as (typeof menu)[number]].map(([label, r, here]) => <button key={label} type="button" onClick={() => to(r)} className={cn('block w-full rounded-lg px-3 py-2.5 text-start text-sm font-semibold hover:bg-white/6 hover:text-white', here ? 'text-white' : 'text-white/70', ring)}>{label}</button>)}</div>}
      </header>
      <main className="flex-1 bg-surface-base text-text-primary">{children}</main>
      <footer className="border-t border-white/7 bg-[#0c1623] text-white">
        <div className="border-b border-blue-500/15 bg-blue-500/8"><div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 py-6 sm:flex-row"><div><p className="flex items-center gap-2 text-sm font-bold"><Icon icon={faTicket} className="h-4 w-4" />{t.letter}</p><p className="mt-0.5 text-xs text-white/65">{t.letterText}</p></div>{joined ? <p role="status" className="text-sm font-semibold">{t.joined}</p> : <Cta onClick={() => { act(subscribe); setJoined(true); }}>{t.join}</Cta>}</div></div>
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-6 py-10 md:grid-cols-4">
          <div className="col-span-2 space-y-3 md:col-span-1"><span className="flex items-center gap-3"><Brand /></span><p className="max-w-xs text-xs leading-relaxed text-white/65">{w.sample}</p></div>
          {([[t.discover, CATEGORIES.slice(0, 4).map((c) => [w.categories[c], { page: 'events', category: c }])], [t.places, world.venues.map((v) => [v.name, { page: 'venue', id: v.id }])], [t.account, [[t.orders, { page: 'orders' }], [t.tickets, { page: 'tickets' }], [t.blog, { page: 'blog' }]]]] as [string, [string, Route][]][]).map(([head, links]) => <div key={head}><h2 className="mb-3 text-xs font-bold tracking-wider text-white/80 uppercase">{head}</h2><ul className="space-y-2">{links.map(([label, r]) => <li key={label}><button type="button" onClick={() => go(r)} className={LIGHT}>{label}</button></li>)}</ul></div>)}
        </div>
      </footer>
    </div>
  );
}

export const Wide = ({ children, className }: { children: ReactNode; className?: string }) => <div className={cn('mx-auto max-w-7xl px-4 py-8 sm:px-6', className)}>{children}</div>;
export function Trail({ items }: { items: [string, Route?][] }) {
  const { w } = useDesk();
  return <nav aria-label={w.trail} className="mb-5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">{([[w.site.home, { page: 'home' }], ...items] as [string, Route?][]).map(([label, to], i) => <span key={label} className="flex items-center gap-2">{i > 0 && <span aria-hidden="true" className="text-text-disabled">/</span>}{to ? <Go to={to} className="text-text-secondary">{label}</Go> : <span aria-current="page" className="font-medium">{label}</span>}</span>)}</nav>;
}
const Title = ({ children, note, more }: { children: ReactNode; note?: string; more?: Route }) => { const { w, go } = useDesk(); return <div className="mb-5 flex items-end justify-between gap-4"><div><h2 className="text-2xl font-black">{children}</h2>{note && <p className="mt-1 text-sm text-text-secondary">{note}</p>}</div>{more && <Button size="sm" variant="outline" onClick={() => go(more)}>{w.site.seeAll}</Button>}</div>; };

export function EventCard({ e, s }: { e: Event; s: Session[] }) {
  const { w, world, f, go } = useDesk(), v = venue(world, s[0].venue), zone = zoneOf(world, s[0]), sale = saleOf(world, s[0]);
  return (
    <button type="button" onClick={() => go({ page: 'event', id: e.id })} className={cn('group flex w-full flex-col overflow-hidden rounded-2xl border border-border bg-surface-raised text-start transition-all duration-200 hover:border-border-strong hover:shadow-lg', ring)}>
      <span className="relative block aspect-video w-full overflow-hidden"><Poster id={e.id} category={e.category} hue={e.hue} className="transition-transform duration-300 group-hover:scale-105" />{sale !== 'open' && <span className="absolute start-2 top-2"><Badge variant={sale === 'out' ? 'error' : 'info'}>{sale === 'out' && s.length > 1 ? w.site.firstOut : w.sale[sale]}</Badge></span>}<span className="absolute end-2 bottom-2 rounded-full bg-black/70 px-2.5 py-1 text-xs font-bold text-white">{w.site.from(f.money(from(world, e.id)))}</span></span>
      <span className="flex flex-1 flex-col gap-2 p-4">
        <span className="flex items-center gap-1.5 text-xs font-semibold text-primary"><Icon icon={CATEGORY_ICON[e.category]} className="h-3 w-3" />{w.categories[e.category]}</span>
        <span className="text-base leading-snug font-bold group-hover:text-primary">{e.name}</span>
        <span className="mt-auto space-y-1 text-xs text-text-secondary"><span className="flex items-center gap-1.5"><Icon icon={faCalendarDays} className="h-3 w-3" />{f.day(s[0].at, zone)}, {f.hour(s[0].at, zone)}{s.length > 1 && <span className="font-semibold">{w.site.moreNights(s.length - 1)}</span>}</span><span className="flex items-center gap-1.5"><Icon icon={faLocationDot} className="h-3 w-3" />{v.name}, {city(world, v.city).name}</span></span>
      </span>
    </button>
  );
}
const Grid = ({ list }: { list: { e: Event; s: Session[] }[] }) => <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{list.map((x) => <EventCard key={x.e.id} {...x} />)}</div>;

function Hero({ list }: { list: { e: Event; s: Session[] }[] }) {
  const { w, world, f, go } = useDesk(), t = w.site, [n, setN] = useState(0), [still, setStill] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches), { e, s } = list[n % list.length], next = s.find((x) => saleOf(world, x) === 'open') ?? s[0], zone = zoneOf(world, next), few = free(world, next);
  useEffect(() => { if (still) return; const id = setInterval(() => setN((x) => x + 1), 6000); return () => clearInterval(id); }, [still]);
  return (
    <section aria-label={t.featured} className="relative flex min-h-[420px] items-end overflow-hidden bg-[#0a1220] sm:min-h-[480px]">
      <Poster key={e.id} id={e.id} category={e.category} hue={e.hue} className="absolute inset-0 motion-safe:animate-[fadeIn_.6s_ease-out]" />
      <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(to_right,rgba(10,18,32,.92),rgba(10,18,32,.5)_55%,rgba(10,18,32,.05)),linear-gradient(to_top,rgba(10,18,32,.9),transparent_45%)]" />
      <div className="relative mx-auto w-full max-w-7xl px-6 pt-12 pb-12 text-white">
        <div className="max-w-xl space-y-4">
          <p className="flex flex-wrap gap-2"><Badge variant="primary">{t.featured}</Badge><Badge>{w.categories[e.category]}</Badge></p>
          <h1 className="text-3xl leading-tight font-black sm:text-5xl">{e.name}</h1><p className="text-sm leading-relaxed text-white/80 sm:text-base">{e.about}</p>
          <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-white/75"><span className="flex items-center gap-1.5"><Icon icon={faCalendarDays} />{f.long(next.at, zone)}, {f.hour(next.at, zone)}</span><span className="flex items-center gap-1.5"><Icon icon={faLocationDot} />{city(world, venue(world, next.venue).city).name}</span><span className="flex items-center gap-1.5 font-bold text-white"><Icon icon={faTicket} />{t.from(f.money(from(world, e.id)))}</span></p>
          <p className="flex flex-wrap gap-3 pt-1"><Cta disabled={saleOf(world, next) !== 'open'} onClick={() => go({ page: 'checkout', id: next.id })}>{t.buy}</Cta><button type="button" onClick={() => go({ page: 'event', id: e.id })} className={cn('rounded-lg border border-white/25 bg-white/12 px-5 py-2.5 text-sm font-semibold hover:bg-white/20', ring)}>{t.details}</button></p>
          {saleOf(world, next) === 'open' && few < room(world, next) / 2 && <p className="flex items-center gap-1 text-xs font-medium text-amber-300"><Icon icon={faFire} className="h-3 w-3" />{t.few(few)}</p>}
        </div>
        <div className="mt-6 flex items-center gap-2"><button type="button" aria-label={still ? t.play : t.pause} onClick={() => setStill(!still)} className={cn('grid h-6 w-6 place-items-center rounded-full bg-white/15', ring)}><Icon icon={still ? faPlay : faPause} className="h-2.5 w-2.5" /></button>{list.map((x, i) => <button key={x.e.id} type="button" aria-label={x.e.name} aria-current={i === n % list.length || undefined} onClick={() => { setN(i); setStill(true); }} className={cn('h-2 rounded-full', ring, i === n % list.length ? 'w-6 bg-white' : 'w-2 bg-white/45')} />)}</div>
      </div>
    </section>
  );
}

export function Home() {
  const { w, world, town, go } = useDesk(), t = w.site, list = upcoming(world, town), stars = useMemo(() => ['strings', 'boats', 'lamp', 'fest'], []), hero = stars.flatMap((id) => list.find((x) => x.e.id === id) ?? []);
  return (
    <>
      <Hero key={town} list={hero.length ? hero : list} />
      <Wide className="py-10">
        <Title more={{ page: 'events' }}>{t.categories}</Title>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">{CATEGORIES.map((c) => <button key={c} type="button" onClick={() => go({ page: 'events', category: c })} className={cn('flex flex-col items-center gap-2 rounded-xl border border-border bg-surface-raised p-4 text-text-secondary hover:border-primary hover:bg-primary-subtle hover:text-primary', ring)}><Icon icon={CATEGORY_ICON[c]} className="h-6 w-6" /><span className="text-xs font-semibold">{w.categories[c]}</span></button>)}</div>
        <div className="mt-12"><Title more={{ page: 'events' }} note={t.count(list.length)}>{town ? t.inTown(city(world, town).name) : t.upcoming}</Title><Grid list={list.slice(0, 6)} /></div>
        <div className="mt-12"><Title more={{ page: 'blog' }}>{t.blog}</Title><Posts most={3} /></div>
      </Wide>
    </>
  );
}

export function Events({ category, find }: { category?: Category; find?: string }) {
  const { w, world, town, setTown, go } = useDesk(), t = w.site, all = upcoming(world, town), said = find && slug(find), near = (x: string) => slug(x).includes(said ?? '');
  const list = all.filter(({ e, s }) => (!category || e.category === category) && (!said || near(e.name) || e.artists.some((a) => near(artist(world, a).name)) || s.some((x) => near(venue(world, x.venue).name) || near(city(world, venue(world, x.venue).city).name))));
  const chip = (label: string, on: boolean, press: () => void) => <button key={label} type="button" aria-pressed={on} onClick={press} className={cn('rounded-full border px-3 py-1.5 text-xs font-semibold', ring, on ? 'border-primary bg-primary text-primary-fg' : 'border-border bg-surface-raised text-text-secondary hover:text-text-primary')}>{label}</button>;
  const title = find ? t.results(find) : category ? w.categories[category] : t.all;
  return (
    <Wide>
      <Trail items={[[title]]} /><h1 className="text-3xl font-black">{title}</h1><p className="mt-1 mb-5 text-sm text-text-secondary">{t.count(list.length)}</p>
      <div className="mb-6 space-y-3"><div role="group" aria-label={t.categories} className="flex flex-wrap gap-2">{chip(t.all, !category, () => go({ page: 'events', find }))}{CATEGORIES.map((c) => chip(w.categories[c], category === c, () => go({ page: 'events', category: c, find })))}</div><div role="group" aria-label={w.city} className="flex flex-wrap gap-2">{chip(t.everywhere, !town, () => setTown())}{world.cities.map((c) => chip(c.name, town === c.id, () => setTown(c.id)))}</div></div>
      {list.length ? <Grid list={list} /> : <EmptyState icon={<Icon icon={faTicket} className="h-6 w-6" />} title={t.nothing} description={t.nothingText} action={<Button variant="outline" onClick={() => { setTown(); go({ page: 'events' }); }}>{t.all}</Button>} />}
    </Wide>
  );
}

/** The nights of one event, or of one hall or artist: when, where, how full, and the way in. */
export function Nights({ list, event: withEvent }: { list: Session[]; event?: boolean }) {
  const { w, world, f, go } = useDesk(), t = w.site;
  if (!list.length) return <p className="text-sm text-text-secondary">{t.noNights}</p>;
  return (
    <ul className="space-y-3">{list.map((s) => { const zone = zoneOf(world, s), v = venue(world, s.venue), sale = saleOf(world, s), has = free(world, s), all = room(world, s), e = event(world, s.event); return (
      <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border border-border bg-surface-raised p-4">
        <span className="w-14 shrink-0 rounded-lg bg-primary-subtle py-2 text-center text-primary"><span className="block text-xl leading-none font-black">{new Intl.DateTimeFormat(f.place, { day: 'numeric', timeZone: zone }).format(s.at)}</span><span className="text-xs font-semibold">{new Intl.DateTimeFormat(f.place, { month: 'short', timeZone: zone }).format(s.at)}</span></span>
        <span className="min-w-48 flex-1 text-sm">{withEvent && <Go to={{ page: 'event', id: e.id }} className="block text-base font-bold">{e.name}</Go>}<span className="block font-semibold">{f.long(s.at, zone)}, {f.hour(s.at, zone)}</span><span className="block text-text-secondary"><Go to={{ page: 'venue', id: v.id }} className="text-text-secondary">{v.name}</Go>, {city(world, v.city).name}</span></span>
        <span className="w-36 text-xs text-text-secondary"><span aria-hidden="true" className="mb-1 block h-1.5 overflow-hidden rounded-full bg-surface-sunken"><span className={cn('block h-full rounded-full', has < all * 0.2 ? 'bg-error' : has < all * 0.5 ? 'bg-warning' : 'bg-success')} style={{ width: `${100 - (has / all) * 100}%` }} /></span>{sale === 'soon' ? t.opens(f.stamp(s.opens, zone)) : t.free(has, all)}</span>
        <span className="flex items-center gap-3">{sale === 'open' ? <><span className="text-sm font-bold">{t.from(f.money(Math.min(...selling(world, s).map((x) => s.prices[x.id]))))}</span><Cta className="px-4 py-2" onClick={() => go({ page: 'checkout', id: s.id })}>{t.buy}</Cta></> : <SaleBadge s={s} />}</span>
      </li>); })}</ul>
  );
}

export function EventPage({ id }: { id: string }) {
  const { w, world, f, go } = useDesk(), t = w.site, e = event(world, id), list = nights(world, id), open = list.find((s) => saleOf(world, s) === 'open'), v = list[0] && venue(world, list[0].venue);
  return (
    <>
      <div className="relative h-52 overflow-hidden sm:h-72"><Poster id={e.id} category={e.category} hue={e.hue} /><div aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-black/60 to-transparent" /></div>
      <Wide>
        <Trail items={[[w.categories[e.category], { page: 'events', category: e.category }], [e.name]]} />
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="space-y-8">
            <div><Badge variant="primary">{w.categories[e.category]}</Badge><h1 className="mt-2 text-3xl font-black sm:text-4xl">{e.name}</h1><p className="mt-3 max-w-2xl leading-relaxed text-text-secondary">{e.about}</p></div>
            <section><h2 className="mb-3 text-lg font-bold">{t.nights}</h2><Nights list={list} /><p className="mt-3 text-xs text-text-secondary">{t.zone}</p></section>
            {e.artists.length > 0 && <section><h2 className="mb-3 text-lg font-bold">{t.artists}</h2><div className="grid gap-3 sm:grid-cols-2">{e.artists.map((a) => <ArtistRow key={a} id={a} />)}</div></section>}
          </div>
          <aside className="space-y-4 lg:sticky lg:top-32 lg:self-start">
            {open && <Card><p className="text-xs font-semibold tracking-wide text-text-secondary uppercase">{t.tickets2}</p><p className="mt-1 text-2xl font-black">{t.from(f.money(from(world, id)))}</p><ul className="my-3 divide-y divide-border text-sm">{selling(world, open).map((x) => <li key={x.id} className="flex justify-between py-1.5"><span>{x.name}{x.kind === 'standing' && <Quiet className="ms-1.5 text-xs">{w.standing}</Quiet>}</span><span className="font-semibold tabular-nums">{f.money(open.prices[x.id])}</span></li>)}</ul><Cta className="w-full" onClick={() => go({ page: 'checkout', id: open.id })}>{t.buy}</Cta></Card>}
            {v && <Card title={v.name} subtitle={`${v.street}, ${city(world, v.city).name}`}><Plan sections={v.sections} label={t.plan(v.name)} /></Card>}
          </aside>
        </div>
      </Wide>
    </>
  );
}

const ArtistRow = ({ id }: { id: string }) => { const { world, go } = useDesk(), a = artist(world, id); return <button type="button" onClick={() => go({ page: 'artist', id })} className={cn('flex w-full items-center gap-3 rounded-xl border border-border bg-surface-raised p-3 text-start hover:border-primary', ring)}><Face name={a.name} hue={a.hue} /><span className="min-w-0"><span className="block font-bold">{a.name}</span><span className="block text-xs text-text-secondary">{a.about}</span></span></button>; };
export const Artists = () => { const { w, world } = useDesk(); return <Wide><Trail items={[[w.site.artists]]} /><h1 className="mb-6 text-3xl font-black">{w.site.artists}</h1><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{world.artists.map((a) => <ArtistRow key={a.id} id={a.id} />)}</div></Wide>; };
export function ArtistPage({ id }: { id: string }) {
  const { w, world } = useDesk(), a = artist(world, id);
  return <Wide><Trail items={[[w.site.artists, { page: 'artists' }], [a.name]]} /><div className="mb-8 flex flex-wrap items-center gap-5"><Face name={a.name} hue={a.hue} className="h-24 w-24 text-3xl" /><div className="min-w-60 flex-1"><h1 className="text-3xl font-black">{a.name}</h1><p className="mt-1 max-w-xl text-text-secondary">{a.about}</p></div></div><h2 className="mb-3 text-lg font-bold">{w.site.nights}</h2><Nights event list={world.sessions.filter((s) => s.at > world.now && event(world, s.event).artists.includes(id)).sort((x, y) => x.at - y.at)} /></Wide>;
}
export function Venues() {
  const { w, world, go } = useDesk();
  return <Wide><Trail items={[[w.site.venues]]} /><h1 className="mb-6 text-3xl font-black">{w.site.venues}</h1><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{world.venues.map((v) => <button key={v.id} type="button" onClick={() => go({ page: 'venue', id: v.id })} className={cn('rounded-2xl border border-border bg-surface-raised p-4 text-start hover:border-primary hover:shadow-lg', ring)}><Plan sections={v.sections} label={w.site.plan(v.name)} /><span className="mt-3 block text-lg font-bold">{v.name}</span><span className="block text-sm text-text-secondary">{city(world, v.city).name} · {w.site.places2(v.sections.filter((x) => !x.off).reduce((n, x) => n + holds(x), 0))}</span></button>)}</div></Wide>;
}
export function VenuePage({ id }: { id: string }) {
  const { w, world, f } = useDesk(), t = w.site, v = venue(world, id), c = city(world, v.city);
  return <Wide><Trail items={[[t.venues, { page: 'venues' }], [v.name]]} /><div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]"><div><h1 className="text-3xl font-black">{v.name}</h1><p className="mt-1 text-text-secondary">{v.street}, {c.name}</p><p className="mt-3 max-w-xl">{v.about}</p><h2 className="mt-8 mb-3 text-lg font-bold">{t.nights}</h2><Nights event list={world.sessions.filter((s) => s.venue === id && s.at > world.now).sort((a, b) => a.at - b.at)} /></div><Card title={t.planTitle} subtitle={t.localTime(f.hour(world.now, c.zone))} className="self-start"><Plan sections={v.sections} label={t.plan(v.name)} /></Card></div></Wide>;
}

export function Posts({ most }: { most?: number }) {
  const { w, world, f, go } = useDesk();
  return <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{world.posts.filter((p) => !p.draft).sort((a, b) => b.at - a.at).slice(0, most).map((p) => <button key={p.id} type="button" onClick={() => go({ page: 'post', id: p.id })} className={cn('overflow-hidden rounded-2xl border border-border bg-surface-raised text-start hover:border-primary', ring)}><span className="block aspect-[5/2] overflow-hidden"><Poster id={p.id} category={p.category === 'guide' ? 'theatre' : 'festival'} hue={p.hue} /></span><span className="block p-4"><span className="text-xs text-text-secondary">{w.postKinds[p.category]} · {f.day(p.at)}</span><span className="mt-1 block font-bold">{p.title}</span></span></button>)}</div>;
}
export const Blog = () => { const { w } = useDesk(); return <Wide><Trail items={[[w.site.blog]]} /><h1 className="mb-6 text-3xl font-black">{w.site.blog}</h1><Posts /></Wide>; };
export function PostPage({ id }: { id: string }) {
  const { w, world, f } = useDesk(), p = world.posts.find((x) => x.id === id);
  if (!p) return <Blog />;
  return <Wide className="max-w-3xl"><Trail items={[[w.site.blog, { page: 'blog' }], [p.title]]} /><h1 className="text-3xl font-black">{p.title}</h1><p className="mt-2 mb-6 text-sm text-text-secondary">{w.postKinds[p.category]} · {f.long(p.at)}</p>{p.text.split(/\n\n+/).map((x) => <p key={x} className="mb-4 leading-relaxed">{x}</p>)}</Wide>;
}
export const crumbs = (world: World, s: Session): [string, Route][] => [[event(world, s.event).name, { page: 'event', id: s.event }]];

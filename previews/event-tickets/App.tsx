'use client';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { faArrowLeft, faBuildingColumns, faCalendarDays, faCity, faClock, faEnvelope, faExpand, faGaugeHigh, faGear, faListCheck, faMap, faMicrophone, faMoon, faNewspaper, faQrcode, faReceipt, faRotateLeft, faSun, faTags, faTicket, faUserGroup, faUsers, type IconDefinition } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { AppShell } from '@/modules/app/AppShell';
import { AppSidebar } from '@/modules/app/AppSidebar';
import { AppTopBar } from '@/modules/app/AppTopBar';
import { Button } from '@/modules/ui/Button';
import { Select } from '@/modules/ui/Select';
import { UiMessagesProvider } from '@/modules/ui/UiMessages';
import { Checkout, Details, Gateway, MyTickets, OrderPage, Orders } from './checkout';
import type { Lang } from './data';
import { Door } from './door';
import { Admin, Market, nightsOf, Owner } from './office';
import { ArtistPage, Artists, Blog, EventPage, Events, Home, PostPage, Site, VenuePage, Venues } from './site';
import { DeskContext, format, Icon, ring, useDesk, type AdminView, type Desk, type MarketView, type OwnerView, type Route } from './ui';
import { isLook, W, type Look } from './words';
import { basket, jump, MIN, mine, pay, scan, session, start, take, tick, type World } from './world';

/** What a link to the demo opens: the world already moved to where it is worth looking at. */
function opened(look: Look, lang: Lang): { world: World; route: Route } {
  const w = start(Date.now(), lang), chosen = tick(take(take(w, 1, 'stalls', 'stalls/D4'), 1, 'stalls', 'stalls/D5'), 24), id = basket(chosen)!.id;
  switch (look) {
    case 'home': return { world: w, route: { page: 'home' } };
    case 'event': return { world: w, route: { page: 'event', id: 'strings' } };
    case 'seats': return { world: w, route: { page: 'checkout', id: 1 } };
    case 'hold': return { world: chosen, route: { page: 'gateway', id } };
    case 'ticket': return { world: pay(chosen, id, 'stripe'), route: { page: 'order', id } };
    case 'door': { const paid = pay(chosen, id, 'stripe'), there = jump(paid, session(w, 1).at - 40 * MIN); return { world: scan(there, 1, `${mine(there)[0].pnr}-1`), route: { page: 'owner', kind: 'venue', of: 'hall', view: 'door', night: 1 } }; }
    case 'sales': return { world: w, route: { page: 'admin', view: 'overview' } };
    case 'orders': return { world: w, route: { page: 'admin', view: 'orders' } };
    case 'hall': return { world: w, route: { page: 'admin', view: 'venues', id: 'hall' } };
    case 'artist': return { world: w, route: { page: 'owner', kind: 'artist', of: 'boats', view: 'schedule' } };
    case 'posts': return { world: w, route: { page: 'market', view: 'posts' } };
  }
}

type Role = 'visitor' | 'admin' | 'venue' | 'artist' | 'market';
const ROLES: Role[] = ['visitor', 'admin', 'venue', 'artist', 'market'];
const roleOf = (r: Route): Role => (r.page === 'admin' || r.page === 'market' ? r.page : r.page === 'owner' ? r.kind : 'visitor');
const FIRST: Record<Role, Route> = { visitor: { page: 'home' }, admin: { page: 'admin', view: 'overview' }, venue: { page: 'owner', kind: 'venue', of: 'hall', view: 'schedule' }, artist: { page: 'owner', kind: 'artist', of: 'boats', view: 'schedule' }, market: { page: 'market', view: 'posts' } };

/** Not a part of the platform: who one is, and what time it is there. On the real one each panel is an address of its own. */
function Strip({ role, open, reset, back }: { role: Role; open: (r: Role) => void; reset: () => void; back?: string }) {
  const { w, world, f } = useDesk(), alone = window.parent === window, root = document.documentElement, [dark, setDark] = useState(root.classList.contains('dark'));
  const fill = () => { const top = window.frameElement ?? root, doc = top.ownerDocument; void (doc.fullscreenElement ? doc.exitFullscreen() : top.requestFullscreen()).catch(() => { /* the browser said no: the frame stays */ }); };
  return (
    <div className="flex h-11 shrink-0 items-center gap-2 border-b border-dashed border-border-strong bg-surface-overlay px-2 text-text-primary">
      {back && <a href={back} target="_top" aria-label={w.back} title={w.back} className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-md text-text-secondary hover:text-text-primary', ring)}><Icon icon={faArrowLeft} /></a>}
      <span className="shrink-0 text-xs font-medium text-text-secondary max-md:hidden">{w.as}</span>
      <div role="group" aria-label={w.as} className="flex min-w-0 gap-0.5 overflow-x-auto [scrollbar-width:none]">{ROLES.map((r) => <button key={r} type="button" aria-pressed={r === role} onClick={() => open(r)} className={cn('rounded-md px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap', ring, r === role ? 'bg-surface-raised text-primary shadow-sm' : 'text-text-secondary hover:text-text-primary')}>{w.panels[r]}</button>)}</div>
      <span className="ms-auto flex shrink-0 items-center"><span title={w.demoClock} className="me-1 flex items-center gap-1.5 text-xs text-text-secondary tabular-nums max-md:hidden"><Icon icon={faClock} className="h-3 w-3" /><span className="sr-only">{w.demoClock}</span>{f.day(world.now, 'Europe/Istanbul')}, {f.hour(world.now, 'Europe/Istanbul')}</span>
        <Button size="sm" variant="ghost" iconOnly aria-label={w.reset} title={w.reset} onClick={reset}><Icon icon={faRotateLeft} /></Button>
        {alone && <Button size="sm" variant="ghost" iconOnly aria-label={dark ? w.light : w.dark} onClick={() => setDark(root.classList.toggle('dark'))}><Icon icon={dark ? faSun : faMoon} /></Button>}
        {document.fullscreenEnabled && <Button size="sm" variant="ghost" iconOnly className="max-sm:hidden" aria-label={w.full} title={w.full} onClick={fill}><Icon icon={faExpand} /></Button>}</span>
    </div>
  );
}

const ADMIN: [AdminView, IconDefinition][] = [['overview', faGaugeHigh], ['events', faTicket], ['sessions', faCalendarDays], ['venues', faMap], ['artists', faMicrophone], ['orders', faReceipt], ['users', faUsers], ['places', faCity], ['check', faListCheck], ['settings', faGear]];
const OWNER: [OwnerView, IconDefinition][] = [['schedule', faCalendarDays], ['orders', faReceipt], ['team', faUserGroup], ['door', faQrcode]];
const MARKET: [MarketView, IconDefinition][] = [['posts', faNewspaper], ['categories', faTags], ['letters', faEnvelope]];

function Panel({ route, children }: { route: Extract<Route, { page: 'admin' | 'owner' | 'market' }>; children: ReactNode }) {
  const { w, world, go } = useDesk(), [collapsed, setCollapsed] = useState(false), role = roleOf(route), owner = route.page === 'owner' ? route : undefined, whose = owner && (owner.kind === 'venue' ? world.venues : world.artists);
  const items = role === 'admin' ? ADMIN.map(([id, icon]) => ({ id: id as string, icon, label: w.admin[id] })) : owner ? OWNER.map(([id, icon]) => ({ id: id as string, icon, label: w.owner[id] })) : MARKET.map(([id, icon]) => ({ id: id as string, icon, label: w.market[id] }));
  const mark = <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-linear-135 from-[#3b82f6] to-[#6366f1] text-white"><Icon icon={role === 'venue' ? faBuildingColumns : role === 'artist' ? faMicrophone : faTicket} className="h-4 w-4" /></span>;
  return (
    <AppShell className="h-full text-text-primary" activeView={`${role}${route.view}`} mobileSidebarTitle={w.panels[role]} openSidebarLabel={w.openNav} closeSidebarLabel={w.closeNav} sidebarCollapsed={collapsed} compactLogo={mark} logo={<span className="flex items-center gap-3">{mark}<span className="min-w-0 leading-tight"><span className="block truncate text-sm font-black">{w.brand}</span><span className="block text-xs text-text-secondary">{w.panels[role]}</span></span></span>}
      sidebar={<AppSidebar activeId={route.view} searchable={false} collapsed={collapsed} onCollapsedChange={setCollapsed} messages={{ navigation: w.nav, collapseSidebar: w.collapse, expandSidebar: w.expand }} onSelect={(id) => go(owner ? { ...owner, view: id as OwnerView, night: undefined } : { page: route.page, view: id } as Route)} navItems={items.map((x) => ({ id: x.id, label: x.label, icon: <Icon icon={x.icon} className="h-4 w-4" /> }))} />}
      topbar={<AppTopBar start={owner && whose ? <div className="w-36 sm:w-52"><Select id="whose" hideLabel label={w.whose[owner.kind]} value={owner.of} onChange={(e) => go({ ...owner, of: e.target.value, night: undefined })} options={whose.map((x) => ({ value: x.id, label: x.name }))} /></div> : <span className="truncate text-sm font-semibold">{items.find((x) => x.id === route.view)?.label}</span>} end={<Button size="sm" variant="outline" onClick={() => go({ page: 'home' })}>{w.office.onSite}</Button>} />}>
      <div className="mx-auto max-w-6xl pb-8">{children}</div>
    </AppShell>
  );
}

function OwnerPanel({ route: r }: { route: Extract<Route, { page: 'owner' }> }) {
  const { world, w, go } = useDesk(), list = nightsOf(world, r.kind, r.of), s = list.find((x) => x.id === r.night) ?? list.find((x) => x.at > world.now - 4 * 60 * MIN) ?? list[0];
  if (r.view !== 'door') return <Owner key={`${r.of}${r.view}`} kind={r.kind} of={r.of} view={r.view} />;
  return s ? <Door key={s.id} s={s} list={list} choose={(night) => go({ ...r, night })} /> : <p>{w.site.noNights}</p>;
}

function Page({ route: r }: { route: Exclude<Route, { page: 'admin' | 'owner' | 'market' | 'gateway' }> }) {
  switch (r.page) {
    case 'home': return <Home />;
    case 'events': return <Events category={r.category} find={r.find} />;
    case 'event': return <EventPage id={r.id} />;
    case 'artists': return <Artists />;
    case 'artist': return <ArtistPage id={r.id} />;
    case 'venues': return <Venues />;
    case 'venue': return <VenuePage id={r.id} />;
    case 'blog': return <Blog />;
    case 'post': return <PostPage id={r.id} />;
    case 'checkout': return <Checkout key={r.id} id={r.id} />;
    case 'details': return <Details id={r.id} />;
    case 'order': return <OrderPage key={r.id} id={r.id} />;
    case 'orders': return <Orders />;
    case 'tickets': return <MyTickets />;
  }
}

export function App({ lang, look = 'home', back }: { lang: Lang; /** The first view; the page around can ask for another with the window event `kui:look`. */ look?: Look; /** The page around the frame to go back to. */ back?: string }) {
  const w = W[lang], f = useMemo(() => format(lang), [lang]), [first] = useState(() => opened(look, lang)), at = useRef(first.world), [world, setWorld] = useState(first.world), [route, setRoute] = useState(first.route), [round, setRound] = useState(0), [town, setTown] = useState<string>(), box = useRef<HTMLDivElement>(null), last = useRef<Partial<Record<Role, Route>>>({}), role = roleOf(route);
  const show = useCallback((to: Look) => { const next = opened(to, lang); at.current = next.world; last.current = {}; setWorld(next.world); setRoute(next.route); setTown(undefined); setRound((n) => n + 1); }, [lang]);
  useEffect(() => { const id = setInterval(() => { if (!document.hidden) setWorld((at.current = tick(at.current))); }, 1000); return () => clearInterval(id); }, []);
  const key = JSON.stringify([route.page, 'id' in route && route.id, 'view' in route && route.view, 'category' in route && route.category]);
  useEffect(() => { for (const x of [box.current, box.current?.querySelector('main')]) if (x) x.scrollTop = 0; }, [key]);
  const go = useCallback((to: Route) => { setRoute(to); }, []), act = useCallback<Desk['act']>((change) => { setWorld((at.current = change(at.current))); return at.current; }, []);
  // Each role is a window of its own: coming back finds it where it was left.
  const open = (r: Role) => { last.current[role] = route; setRoute(last.current[r] ?? FIRST[r]); };
  const desk = useMemo<Desk>(() => ({ w, lang, world, f, go, act, town, setTown }), [w, lang, world, f, go, act, town]);
  useLooks(show);
  return (
    <UiMessagesProvider messages={{ required: w.required }}>
      <DeskContext.Provider value={desk}>
        <div className="flex h-screen flex-col bg-surface-base">
          <Strip role={role} open={open} back={back} reset={() => show('home')} />
          <div ref={box} key={round} data-page={route.page} className={cn('min-h-0 flex-1', role === 'visitor' ? 'overflow-y-auto' : 'overflow-hidden')}>
            {route.page === 'admin' ? <Panel route={route}><Admin view={route.view} id={route.id} /></Panel> : route.page === 'market' ? <Panel route={route}><Market view={route.view} /></Panel> : route.page === 'owner' ? <Panel route={route}><OwnerPanel route={route} /></Panel> : route.page === 'gateway' ? <Gateway id={route.id} /> : <Site route={route}><Page route={route} /></Site>}
          </div>
        </div>
      </DeskContext.Provider>
    </UiMessagesProvider>
  );
}
function useLooks(show: (look: Look) => void) {
  useEffect(() => { const see = (e: globalThis.Event) => { const to = (e as CustomEvent<unknown>).detail; if (isLook(to)) show(to); }; window.addEventListener('kui:look', see); return () => window.removeEventListener('kui:look', see); }, [show]);
}

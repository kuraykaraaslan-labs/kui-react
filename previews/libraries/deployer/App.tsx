'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { faArrowLeft, faBreadSlice, faChevronDown, faCodeCommit, faCubes, faDatabase, faExpand, faGaugeHigh, faGear, faGlobe, faListOl, faMemory, faMoon, faPlugCircleXmark, faRightFromBracket, faRotateLeft, faSun, faTriangleExclamation, faXmark, type IconDefinition } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { AppShell } from '@/modules/app/AppShell';
import { AppSidebar } from '@/modules/app/AppSidebar';
import { AppTopBar } from '@/modules/app/AppTopBar';
import { Button } from '@/modules/ui/Button';
import { DropdownMenu } from '@/modules/ui/DropdownMenu';
import { UiMessagesProvider } from '@/modules/ui/UiMessages';
import { Icon, ring, useDark, useLook } from '../Frame';
import type { Lang, Look } from '../words';
import { DeploymentPage, Queue } from './deployments';
import { Domains } from './domains';
import { ErrorPage, ErrorsPage } from './errors';
import { SectionPage, SettingsPage } from './panel';
import { NewProject, Overview, ProjectPage, Projects } from './projects';
import { DatabasePage, Databases, RedisList, RedisPage } from './stores';
import { DeskContext, format, useDesk, type Desk, type Route } from './ui';
import { D } from './words';
import { get, goBack, hostOf, latest, of, project, push, serves, SHOP, start, tick, type Kind, type World } from './world';

const MENU = ['overview', 'projects', 'domains', 'databases', 'redis', 'errors', 'queue', 'settings'] as const;
type Item = (typeof MENU)[number];
const ICONS: Record<Item, IconDefinition> = { overview: faGaugeHigh, projects: faCubes, domains: faGlobe, databases: faDatabase, redis: faMemory, errors: faTriangleExclamation, queue: faListOl, settings: faGear };
const ITEM: Record<Route['page'], Item> = { overview: 'overview', projects: 'projects', new: 'projects', project: 'projects', deployment: 'projects', domains: 'domains', databases: 'databases', database: 'databases', redis: 'redis', redisOne: 'redis', errors: 'errors', error: 'errors', queue: 'queue', settings: 'settings', set: 'settings' };

/** What a link to the demo opens: the world already moved to where it is worth looking at. */
function opened(look: Look<'deployer'>, lang: Lang): { world: World; route: Route } {
  const go = (w: World, n: number) => { for (let i = 0; i < n; i++) w = tick(w); return w; }, fresh = start(Date.now(), D[lang].names), page = (w: World): Route => ({ page: 'deployment', id: latest(w, SHOP)!.id });
  if (look === 'broken') { const w = go(push(fresh, SHOP, 'silent'), 48); return { world: w, route: page(w) }; }
  if (look === 'queue') return { world: push(push(go(push(fresh, SHOP), 12), 'books'), 'station'), route: { page: 'queue' } };
  if (look === 'back') return { world: push(go(goBack(fresh, of(fresh, SHOP).find((d) => d.n === 40)!.id), 12), SHOP), route: { page: 'project', id: SHOP, tab: 'deployments' } };
  if (look === 'push') { const w = go(push(fresh, SHOP), 24); return { world: w, route: page(w) }; }
  return { world: fresh, route: look === 'project' ? { page: 'project', id: SHOP, tab: 'deployments' } : { page: look } };
}

/** The K of the family: a stem that forks, the second arm in the colour of the live version. */
const Mark = ({ label }: { label?: string }) => (
  <svg viewBox="0 0 64 64" className="h-7 w-7 shrink-0" fill="none" strokeWidth={7} strokeLinecap="round" {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}>
    <rect width="64" height="64" rx="14" className="fill-[#0f172a] dark:fill-[#020617]" /><rect x="16" y="16" width="7" height="32" rx="1.5" className="fill-[#3b82f6] dark:fill-[#60a5fa]" /><path d="M25 32 41 16" className="stroke-[#3b82f6] dark:stroke-[#60a5fa]" /><path d="M25 32 41 48" className="stroke-[#d946ef]" />
  </svg>
);

const FACES = ['bg-primary text-primary-fg', 'bg-success-subtle text-success-fg', 'bg-warning-subtle text-warning-fg', 'bg-info-subtle text-info-fg', 'bg-error-subtle text-error-fg'];
/** Not a part of the app: GitHub and the visitors, which a real deployer has around it. */
function Outside({ reset, beside }: { reset: () => void; /** At the foot of the menu, where there is room; otherwise it floats, closed. */ beside?: boolean }) {
  const { w, world, act, go, f } = useDesk(), t = w.dock, [open, setOpen] = useState(!!beside), up = serves(world, SHOP), p = project(world, SHOP), live = get(world, p?.live ?? null);
  const send = (app: string, kind: Kind = 'good') => { const q = project(world, app); if (!q) return; const now = act((x) => push(x, app, kind)); go(q.auto && !q.paused ? { page: 'deployment', id: latest(now, app)!.id } : { page: 'project', id: app, tab: 'deployments' }); };
  const pushes = <DropdownMenu portal align={beside ? 'left' : 'right'} trigger={<Button size="sm" iconLeft={<Icon icon={faCodeCommit} />} iconRight={<Icon icon={faChevronDown} className="h-3 w-3" />}>{t.push}</Button>} items={[...(p ? (['good', 'type', 'silent'] as const).map((k) => ({ id: k, label: t[k], onClick: () => send(SHOP, k) })) : []), { type: 'separator' as const }, { id: 'books', label: t.books, onClick: () => send('books') }]} />;
  if (!open) return <div className="fixed end-4 bottom-4 z-40 flex gap-2 rounded-lg shadow-lg lg:hidden">{pushes}<Button size="sm" variant="outline" className="bg-surface-base" iconOnly aria-label={t.unhide} title={t.unhide} onClick={() => setOpen(true)}><Icon icon={faBreadSlice} /></Button></div>;
  return (
    <aside aria-label={t.title} className={cn('overflow-hidden rounded-lg border border-dashed border-border-strong bg-surface-base text-sm', !beside && 'fixed end-4 bottom-4 z-40 w-72 shadow-xl max-sm:start-4 max-sm:w-auto lg:hidden')}>
      <div className="flex items-center justify-between gap-2 border-b border-dashed border-border-strong bg-surface-overlay py-1 ps-3 pe-1"><h2 className="text-xs font-semibold text-text-secondary">{t.title}</h2><span className="flex"><Button size="sm" variant="ghost" iconOnly aria-label={t.reset} title={t.reset} onClick={reset}><Icon icon={faRotateLeft} /></Button>{!beside && <Button size="sm" variant="ghost" iconOnly aria-label={t.hide} title={t.hide} onClick={() => setOpen(false)}><Icon icon={faXmark} /></Button>}</span></div>
      <div className="space-y-2 p-2.5">
        {pushes}
        <div data-live={live?.n} className="overflow-hidden rounded-lg border border-border"><p dir="ltr" className="truncate border-b border-border px-3 py-1 font-mono text-xs text-text-secondary">{hostOf(world, SHOP) ?? '—'}</p>
          {up && live ? <div className={cn('px-3 py-2.5', FACES[live.change % FACES.length])}><p className="flex items-center gap-2 text-xs font-semibold"><Icon icon={faBreadSlice} />{t.shop}</p><p className="text-base leading-tight font-bold">{live.message}</p><p className="text-xs">{t.open}: 07:00–19:00</p></div> : <p className="flex items-center gap-2 px-3 py-4 text-text-secondary"><Icon icon={faPlugCircleXmark} />{t.down}</p>}
        </div>
        <dl className="space-y-0.5 text-xs"><div className="flex justify-between gap-1.5"><dt className="text-text-secondary">{t.answered}</dt><dd className="font-semibold tabular-nums" data-answered>{f.n(world.answered)}</dd></div><div className="flex justify-between gap-1.5"><dt className="text-text-secondary">{t.lost}</dt><dd data-lost className={cn('font-semibold tabular-nums', world.lost > 0 && 'text-error')}>{f.n(world.lost)}</dd></div></dl>
        <p className="text-xs leading-snug text-text-secondary [@media(max-height:48rem)]:hidden">{t.fast}</p>
      </div>
    </aside>
  );
}

function Screen({ route: r }: { route: Route }) {
  switch (r.page) {
    case 'overview': return <Overview />;
    case 'projects': return <Projects />;
    case 'new': return <NewProject />;
    case 'project': return <ProjectPage key={r.id} id={r.id} tab={r.tab} />;
    case 'deployment': return <DeploymentPage key={r.id} id={r.id} />;
    case 'domains': return <Domains />;
    case 'databases': return <Databases />;
    case 'database': return <DatabasePage key={r.id} id={r.id} />;
    case 'redis': return <RedisList />;
    case 'redisOne': return <RedisPage key={r.id} id={r.id} />;
    case 'errors': return <ErrorsPage />;
    case 'error': return <ErrorPage key={r.id} id={r.id} />;
    case 'queue': return <Queue />;
    case 'settings': return <SettingsPage />;
    case 'set': return <SectionPage key={r.id} id={r.id} />;
  }
}

export function App({ lang, back, look }: { lang: Lang; back?: string; look: Look<'deployer'> }) {
  const w = D[lang], f = useMemo(() => format(lang), [lang]), [first] = useState(() => opened(look, lang)), at = useRef(first.world), [world, setWorld] = useState(first.world), [route, setRoute] = useState(first.route), [round, setRound] = useState(0), [collapsed, setCollapsed] = useState(false), [dark, turn] = useDark(), main = useRef<HTMLDivElement>(null);
  const show = useCallback((to: Look<'deployer'>) => { const next = opened(to, lang); at.current = next.world; setWorld(next.world); setRoute(next.route); setRound((n) => n + 1); }, [lang]);
  useLook('deployer', show);
  // Two seconds of the server at once, about five times a second: the log runs, and the page is not drawn more often than one can see.
  useEffect(() => { const id = setInterval(() => { if (!document.hidden) setWorld((at.current = tick(tick(at.current)))); }, 220); return () => clearInterval(id); }, []);
  const key = `${route.page}${'id' in route ? route.id : ''}`;
  useEffect(() => { main.current?.closest('main')?.scrollTo(0, 0); }, [key]);
  const go = useCallback((to: Route) => setRoute(to), []), act = useCallback<Desk['act']>((change) => { setWorld((at.current = change(at.current))); return at.current; }, []), alone = window.parent === window;
  const fill = () => { const top = window.frameElement ?? document.documentElement, doc = top.ownerDocument; void (doc.fullscreenElement ? doc.exitFullscreen() : top.requestFullscreen()).catch(() => { /* the browser said no: the frame stays */ }); };
  return (
    <UiMessagesProvider messages={{ required: w.required }}>
      <DeskContext.Provider value={{ w, lang, world, f, go, act }}>
        <AppShell
          activeView={key} mobileSidebarTitle={w.title} openSidebarLabel={w.openNav} closeSidebarLabel={w.closeNav} sidebarCollapsed={collapsed} className="text-text-primary" compactLogo={<Mark label={w.title} />}
          logo={<span className="flex items-center gap-3.5"><Mark /><span role="img" aria-label={w.title} className="truncate font-semibold tracking-tight"><span className="text-primary">kui</span> deployer</span></span>}
          sidebar={<AppSidebar activeId={ITEM[route.page]} searchable={false} collapsed={collapsed} onCollapsedChange={setCollapsed} onSelect={(id) => go({ page: id as Item })} messages={{ navigation: w.nav, collapseSidebar: w.collapse, expandSidebar: w.expand }} footerClassName="p-2" footer={({ collapsed: narrow }) => (narrow ? null : <Outside beside reset={() => show('overview')} />)} navItems={MENU.map((id) => ({ id, label: w.pages[id], icon: <Icon icon={ICONS[id]} className="h-4 w-4" /> }))} />}
          topbar={<AppTopBar
            start={back && <a href={back} target="_top" aria-label={w.back} title={w.back} className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-text-secondary hover:bg-surface-overlay hover:text-text-primary ${ring}`}><Icon icon={faArrowLeft} className="h-4 w-4" /></a>}
            end={<>
              {document.fullscreenEnabled && <Button size="sm" variant="ghost" iconOnly aria-label={w.full} title={w.full} onClick={fill}><Icon icon={faExpand} className="h-4 w-4" /></Button>}
              {alone && <Button size="sm" variant="ghost" iconOnly aria-label={dark ? w.light : w.dark} onClick={turn}><Icon icon={dark ? faSun : faMoon} className="h-4 w-4" /></Button>}
              <span className="hidden max-w-64 truncate text-sm text-text-secondary sm:block">{w.user}</span>
              <Button size="sm" variant="ghost" iconOnly aria-label={w.signOut} title={w.signOut} onClick={() => go({ page: 'overview' })}><Icon icon={faRightFromBracket} className="h-4 w-4" /></Button>
            </>}
          />}
        >
          <div ref={main} className="mx-auto max-w-6xl pb-16 lg:pb-4" data-page={route.page}><Screen key={round} route={route} /></div>
        </AppShell>
        <Outside reset={() => show('overview')} />
      </DeskContext.Provider>
    </UiMessagesProvider>
  );
}

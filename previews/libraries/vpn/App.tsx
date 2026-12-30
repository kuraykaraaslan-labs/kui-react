'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { faArrowLeft, faBell, faBook, faBuilding, faChartLine, faChevronDown, faDatabase, faDoorOpen, faExpand, faFilter, faGauge, faGear, faGlobe, faLaptop, faLayerGroup, faListCheck, faMoon, faNetworkWired, faPlug, faRotateLeft, faServer, faShieldHalved, faSitemap, faSun, faUsers, type IconDefinition } from '@fortawesome/free-solid-svg-icons';
import { AppShell } from '@/modules/app/AppShell';
import { AppSidebar } from '@/modules/app/AppSidebar';
import { AppTopBar } from '@/modules/app/AppTopBar';
import { Button } from '@/modules/ui/Button';
import { Callout } from '@/modules/ui/Callout';
import { DropdownMenu } from '@/modules/ui/DropdownMenu';
import { UiMessagesProvider } from '@/modules/ui/UiMessages';
import { Icon, ring, useDark, useLook } from '../Frame';
import type { Lang, Look } from '../words';
import { Devices, FilterPage, People, Rules } from './access';
import { Dhcp, DnsPage, Gateways, Servers, Subnets } from './network';
import { start } from './start';
import { DeskContext, format, type Desk } from './ui';
import { Alerts, Door, Live, Logs, Overview, RecordPage, SettingsPage, Tenants, Traffic } from './watch';
import { VPN, type Page } from './words';
import { tick, type World } from './world';

const MENU: [keyof (typeof VPN)['en']['groups'], Page[]][] = [['start', ['overview', 'live', 'door']], ['network', ['servers', 'gateways', 'subnets', 'dhcp', 'dns']], ['access', ['devices', 'people', 'rules', 'filter']], ['watch', ['logs', 'traffic', 'alerts', 'record', 'settings']], ['provider', ['tenants']]];
const ICONS: Record<Page, IconDefinition> = { overview: faGauge, live: faPlug, door: faDoorOpen, servers: faServer, gateways: faNetworkWired, subnets: faSitemap, dhcp: faDatabase, dns: faGlobe, devices: faLaptop, people: faUsers, rules: faShieldHalved, filter: faFilter, logs: faListCheck, traffic: faChartLine, alerts: faBell, record: faBook, settings: faGear, tenants: faLayerGroup };
const PAGE_OF: Record<Look<'vpn'>, Page> = { overview: 'overview', connected: 'live', gateways: 'gateways', servers: 'servers', subnets: 'subnets', dhcp: 'dhcp', firewall: 'rules', filter: 'filter', travel: 'door', companies: 'tenants' };
const VIEW = { overview: Overview, live: Live, door: Door, servers: Servers, gateways: Gateways, subnets: Subnets, dhcp: Dhcp, dns: DnsPage, devices: Devices, people: People, rules: Rules, filter: FilterPage, logs: Logs, traffic: Traffic, alerts: Alerts, record: RecordPage, settings: SettingsPage, tenants: Tenants } satisfies Record<Page, unknown>;
const initials = (name: string) => name.split(/\s+/).map((x) => x[0]).join('').slice(0, 2).toLocaleUpperCase('en');

export function App({ lang, back, look }: { lang: Lang; back?: string; look: Look<'vpn'> }) {
  const w = VPN[lang], f = useMemo(() => format(lang), [lang]), fresh = useCallback(() => start(Date.now(), w.names), [w]);
  const [world, setWorld] = useState<World>(fresh), [tid, setTid] = useState('kestrel'), [page, setPage] = useState<Page>(PAGE_OF[look]), [far, setFar] = useState(look === 'travel'), [find, setFind] = useState<string>(), [round, setRound] = useState(0), [said, setSaid] = useState<{ text: string; n: number } | null>(null), [dark, turn] = useDark();
  const main = useRef<HTMLDivElement>(null), t = world.tenants.find((x) => x.id === tid) ?? world.tenants[0], alone = window.parent === window;
  useEffect(() => { const id = setInterval(() => { if (!document.hidden) setWorld(tick); }, 1000); return () => clearInterval(id); }, []);
  useEffect(() => { if (!said) return; const id = setTimeout(() => setSaid(null), 2600); return () => clearTimeout(id); }, [said]);
  // Another page begins at its top.
  useEffect(() => { main.current?.closest('main')?.scrollTo(0, 0); }, [page, tid]);
  // Asked for from inside a page, the next one opens anew, even when it is the same one.
  const go = useCallback<Desk['go']>((next, to) => { setPage(next); setFar(false); setFind(to?.find); setRound((n) => n + 1); if (to?.tenant) setTid(to.tenant); }, []);
  useLook('vpn', (to) => { setTid('kestrel'); setPage(PAGE_OF[to]); setFar(to === 'travel'); setFind(undefined); setRound((n) => n + 1); });
  const desk: Desk = { w, lang, world, t, f, go, act: (change, text) => { setWorld(change); if (text) setSaid({ text, n: world.seq }); } };
  const View = VIEW[page] as (props: { far?: boolean; find?: string }) => React.ReactNode, open = t.alerts.filter((a) => a.open).length;
  const fill = () => { const top = window.frameElement ?? document.documentElement, doc = top.ownerDocument; void (doc.fullscreenElement ? doc.exitFullscreen() : top.requestFullscreen()).catch(() => { /* the browser said no: the frame stays */ }); };
  const face = (name: string) => <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary-subtle text-xs font-semibold text-primary">{initials(name)}</span>;
  return (
    <UiMessagesProvider messages={{ calloutInfo: w.severity.info, calloutWarning: w.severity.warning }}>
      <DeskContext.Provider value={desk}>
        <AppShell
          activeView={`${page}${tid}`} mobileSidebarTitle={w.nav} openSidebarLabel={w.openNav} closeSidebarLabel={w.closeNav} className="text-text-primary"
          logo={<span className="flex min-w-0 items-center gap-2.5"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-fg"><Icon icon={faShieldHalved} /></span><span className="truncate text-sm font-semibold">{w.brand}</span></span>}
          sidebar={
            <AppSidebar
              activeId={page} searchable={false} onSelect={(id) => go(id as Page)} messages={{ navigation: w.nav, collapseSidebar: w.collapse, expandSidebar: w.expand }}
              navGroups={MENU.map(([group, pages]) => ({ label: w.groups[group], items: pages.map((id) => ({ id, label: w.pages[id], badge: id === 'alerts' ? open : undefined, icon: <Icon icon={ICONS[id]} className="h-4 w-4" /> })) }))}
              header={({ collapsed }) => (
                <DropdownMenu portal menuClassName="w-64" className={collapsed ? undefined : 'w-full'}
                  trigger={<button type="button" aria-label={`${w.switchTo}: ${t.name}`} className={`flex w-full items-center gap-2.5 rounded-lg p-1 text-start hover:bg-surface-overlay ${ring}`}>{face(t.name)}{!collapsed && <><span className="min-w-0 flex-1 leading-tight"><span className="block truncate text-sm font-semibold">{t.name}</span><span className="block truncate text-xs text-text-secondary">{w.plans[t.plan]}</span></span><Icon icon={faChevronDown} className="me-1 h-3 w-3 text-text-secondary" /></>}</button>}
                  items={[...world.tenants.map((x) => ({ id: x.id, label: x.name, selected: x.id === t.id, icon: <Icon icon={faBuilding} />, onClick: () => { setTid(x.id); if (page === 'tenants') setPage('overview'); } })), { type: 'separator' as const }, { id: 'all', label: w.manage, icon: <Icon icon={faLayerGroup} />, onClick: () => go('tenants') }]} />
              )}
              footer={({ collapsed }) => (collapsed ? null : <p className="p-3 text-xs text-text-secondary">{w.made}</p>)}
            />
          }
          topbar={
            <AppTopBar
              start={<>{back && <a href={back} target="_top" aria-label={w.back} title={w.back} className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-text-secondary hover:bg-surface-overlay hover:text-text-primary ${ring}`}><Icon icon={faArrowLeft} className="h-4 w-4" /></a>}<div className="min-w-0 ps-1 leading-tight"><p className="truncate text-sm font-semibold">{page === 'tenants' ? w.groups.provider : t.name}</p><p className="truncate text-xs text-text-secondary">{page === 'tenants' ? w.pages.tenants : <span dir="ltr" className="font-mono">{t.block}</span>}</p></div></>}
              end={<>
                <Button size="sm" variant="ghost" iconOnly aria-label={`${w.openAlerts}: ${open}`} title={`${w.openAlerts}: ${open}`} onClick={() => go('alerts')} className="relative"><Icon icon={faBell} />{open > 0 && <span className="absolute end-1 top-1 h-2 w-2 rounded-full bg-error" />}</Button>
                {alone && <Button size="sm" variant="ghost" iconOnly aria-label={dark ? w.light : w.dark} onClick={turn}><Icon icon={dark ? faSun : faMoon} /></Button>}
                <Button size="sm" variant="ghost" iconOnly aria-label={w.reset} title={w.reset} onClick={() => { setWorld(fresh()); setTid('kestrel'); setRound((n) => n + 1); go('overview'); }}><Icon icon={faRotateLeft} /></Button>
                {document.fullscreenEnabled && <Button size="sm" variant="ghost" iconOnly aria-label={w.full} title={w.full} onClick={fill}><Icon icon={faExpand} /></Button>}
              </>}
            />
          }
        >
          <div ref={main} className="mx-auto max-w-[96rem] space-y-4">
            <header><h1 className="text-xl font-semibold">{w.pages[page]}</h1><p className="mt-1 text-sm text-text-secondary">{w.about[page]}</p></header>
            {!t.on && page !== 'tenants' && <Callout variant="warning" title={null}>{w.suspendedNote}</Callout>}
            <View key={`${page}${page === 'tenants' ? '' : tid}${round}`} far={far} find={find} />
          </div>
        </AppShell>
        <p role="status" className="pointer-events-none fixed inset-x-0 bottom-5 z-[120] flex justify-center">{said && <span key={said.n} className="kui-arrive rounded-lg bg-text-primary px-4 py-2 text-sm font-medium text-surface-base shadow-lg">{said.text}</span>}</p>
      </DeskContext.Provider>
    </UiMessagesProvider>
  );
}

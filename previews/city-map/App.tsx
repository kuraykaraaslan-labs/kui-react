'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft, faBagShopping, faBan, faBraille, faBuilding, faChartSimple, faCity, faCircle, faDrawPolygon, faFire, faBicycle, faBus, faCar, faExpand, faFutbol, faGraduationCap, faHouse, faLandmark, faLayerGroup, faLocationDot, faMinus, faPlus, faRotateLeft, faRotateRight, faRoute, faSquarePlus, faTowerCell, faTrainSubway, faTrainTram, faWandMagicSparkles, faXmark } from '@fortawesome/free-solid-svg-icons';
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { cn } from '@/libs/utils/cn';
import { AppShell } from '@/modules/app/AppShell';
import { AppSidebar } from '@/modules/app/AppSidebar';
import { AppTopBar } from '@/modules/app/AppTopBar';
import { Button } from '@/modules/ui/Button';
import { bestPlace, buildCity, canStand, cardOf, metroWith, DIMENSIONS, DISTRICTS, MAX_STATIONS, reached, residents, type DistrictId, type P } from './city';
import { buildData, countOf, LAYERS, LINE_LAYERS, PLACE_LAYERS, type Layer, type PlaceLayer } from './layers';
import { DISPLAYS, MEASURES, PER_DOT, perHectare, RAMP, topOf, type Display, type Measure } from './measures';
import { Phones } from './Phones';
import { buildPhones, countsAt, QUARTER } from './phones';
import { Transit } from './Transit';
import { formatMinutes } from '@/modules/ui/TimeBar';
import { calls, nextStop, PLACES, roadsOf, stopNames } from './transit';
import { TINT, type CityView, type Colours, type MapModule, type Mode, type Pick, type Run, type Show, type Signal } from './view';
import { PAGES, W, type Lang, type Page } from './words';

/** What a link on the page around the frame can ask for. */
export const LOOKS = ['city', 'layers', 'heat', 'columns', 'transit', 'phones', 'metro', 'scenario', 'district'] as const;
export type Look = (typeof LOOKS)[number];
export const isLook = (name: unknown): name is Look => LOOKS.includes(name as Look);
/** The page of the menu a look opens on. */
const PAGE_OF: Record<Look, Page> = { city: 'buildings', layers: 'data', heat: 'show', columns: 'show', transit: 'transit', phones: 'phones', metro: 'buildings', scenario: 'scenario', district: 'district' };
const PAGE_ICON: Record<Page, IconDefinition> = { buildings: faBuilding, data: faLayerGroup, show: faFire, transit: faRoute, phones: faTowerCell, scenario: faTrainSubway, district: faDrawPolygon };
const USES = ['home', 'work', 'public'] as const;
const legendSteps = (mode: Mode): number[] => Array.from({ length: mode === 'uses' ? 3 : 4 }, () => 0);
const MODES: Mode[] = ['uses', 'metro', 'school', 'density'];
const ICON: Record<Layer, IconDefinition> = { metro: faTrainSubway, tram: faTrainTram, bus: faBus, bike: faBicycle, traffic: faCar, school: faGraduationCap, health: faSquarePlus, mall: faBagShopping, culture: faLandmark, sport: faFutbol, mast: faTowerCell };
const glyph = (k: PlaceLayer) => { const [width, height, , , path] = ICON[k].icon; return { width, height, path: Array.isArray(path) ? path.join(' ') : path }; };
const SIGNS = Object.fromEntries(PLACE_LAYERS.map((k) => [k, glyph(k)])) as Record<PlaceLayer, ReturnType<typeof glyph>>;
const GROUPS = [['move', LINE_LAYERS], ['places', PLACE_LAYERS]] as const;
/** The places people go to: not the masts. */
const VISITED = PLACE_LAYERS.filter((k) => k !== 'mast');
/** On at the start of a view; walking times and scores are read best with little on top. */
const START: Record<Look, Layer[]> = { city: ['metro', 'tram', 'bus', 'school', 'mall'], layers: ['metro', 'tram', 'bus', 'bike', ...VISITED], heat: [], columns: [], transit: ['metro', 'tram', 'bus', 'school', 'mall'], phones: ['metro', 'tram', 'bus', 'school', 'mall'], metro: ['metro'], scenario: ['metro'], district: ['metro', 'tram', 'bus', ...VISITED] };
const DISPLAY_ICON: Record<Display, IconDefinition> = { heat: faFire, columns: faChartSimple, dots: faBraille, bubbles: faCircle, areas: faDrawPolygon };
/** While the vehicles move, only their lines lie on the map. */
const MOVING: Layer[] = ['metro', 'tram', 'bus'], HEARD: Layer[] = ['mast'];
type State = { page: Page; layers: Layer[]; show?: Show; mode: Mode; stations: P[]; district?: DistrictId };
const ring = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus';
const iconLink = `inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-text-secondary hover:bg-surface-overlay hover:text-text-primary ${ring}`;
const box = 'space-y-4';

export function App({ lang, look = 'city', back, engine }: { lang: Lang; /** The first view; the page can ask for another with the window event `kui:look`. */ look?: Look; back?: string; /** Loads the map (map.ts). */ engine: () => Promise<MapModule> }) {
  const w = W[lang];
  const city = useMemo(() => buildCity(), []);
  const data = useMemo(() => buildData(city), [city]);
  const stateFor = (l: Look): State => ({ page: PAGE_OF[l], layers: START[l], show: l === 'heat' || l === 'columns' ? { measure: 'people', as: l } : undefined, mode: l === 'metro' || l === 'scenario' ? 'metro' : 'uses', stations: l === 'scenario' ? [bestPlace(city)] : [], district: l === 'district' ? 'hill' : undefined });
  const [state, setState] = useState<State>(() => stateFor(look));
  const [measure, setMeasure] = useState<Measure>('people');
  const [placing, setPlacing] = useState(false);
  const [refused, setRefused] = useState(false);
  const [map, setMap] = useState<'opening' | 'open' | 'failed'>('opening');
  const [colours, setColours] = useState<Colours>();
  const [asked, setAsked] = useState(0);
  const holder = useRef<HTMLDivElement>(null);
  const view = useRef<CityView | null>(null);
  const run = useRef<Run>(undefined);
  const heard = useRef<Signal>(undefined);
  /** The line, vehicle or stop that is looked at, and the mast. */
  const [pick, setPick] = useState<Pick>();
  const [mast, setMast] = useState<number>();
  const panel = useRef<HTMLDivElement>(null);
  /** Where the time bar lies, over the map. */
  const [bar, setBar] = useState<HTMLDivElement | null>(null);
  const moving = state.page === 'transit', hearing = state.page === 'phones', timed = moving || hearing;
  const layers = moving ? MOVING : hearing ? HEARD : state.layers, show = timed ? undefined : state.show;
  const drive = useCallback((next?: Run) => { run.current = next; view.current?.setTransit(next); }, []);
  const listen = useCallback((next?: Signal) => { heard.current = next; view.current?.setSignal(next); }, []);
  const phones = useMemo(() => buildPhones(city, data), [city, data]);
  const stops = useMemo(() => Object.fromEntries(roadsOf(data).map((r) => [r.id, stopNames(city, r, w.names)])), [city, data, w]);
  // What is pressed on the map opens at the top of the panel beside it.
  useEffect(() => { if (panel.current) panel.current.scrollTop = 0; }, [pick, mast, state.district]);
  const now = useRef({ state, placing, layers, show });
  useEffect(() => { now.current = { state, placing, layers, show }; });
  const number = useMemo(() => new Intl.NumberFormat(lang === 'tr' ? 'tr-TR' : 'en-GB'), [lang]);

  const add = (at: P, move = false) => {
    if (now.current.state.stations.length >= MAX_STATIONS) return;
    if (!canStand(at)) { setRefused(true); return; }
    setRefused(false); setPlacing(false);
    setState((s) => ({ ...s, mode: 'metro', show: undefined, layers: s.layers.includes('metro') ? s.layers : [...s.layers, 'metro'], stations: [...s.stations, at] }));
    if (move) view.current?.look(at);
  };
  const place = useRef(add);
  useEffect(() => { place.current = add; });

  useEffect(() => {
    let gone = false;
    const fail = () => { if (!gone) setMap('failed'); };
    engine().then((m) => {
      if (gone || !holder.current) return;
      view.current = m.openMap(holder.current, city, {
        title: w.map, names: w.names, data, icons: SIGNS,
        say: ({ layer, name, district, index = 0 }) => {
          if (layer === 'mast') return { title: w.mast(index + 1, w.names[district!]), press: w.press.mast };
          if (layer in w.one) return { title: w.one[layer as PlaceLayer], lines: district && [w.names[district]], press: w.press.place };
          return { title: name ? `${w.layers[layer]} ${name}` : w.layers[layer], press: layer === 'bike' || layer === 'traffic' ? undefined : w.press.line };
        }, onReady: () => setMap('open'), onFail: fail, onColours: () => setColours(m.legendColours()),
        sayValue: (value, { measure: m, as }, district) => { const text = `${number.format(Math.round(value))} ${as === 'areas' ? w.hectare(w.units[m]) : w.units[m]}`; return district ? { title: w.names[district], lines: [text], press: w.press.place } : { title: text }; },
        sayVehicle: (v, day, minute) => {
          const { id, kind } = day.lines[v.line], names = v.way ? [...stops[id]].reverse() : stops[id], trip = day.trips[v.trip], next = nextStop(trip, minute);
          return { title: `${w.kinds[kind]} ${id} · ${w.towards(names[names.length - 1])}`, press: w.press.vehicle, lines: [
            w.filled(Math.round(v.full * 100), number.format(v.load), number.format(PLACES[kind])), w.behind(Math.round(v.late)),
            ...(next === undefined ? [] : [minute >= trip.arrive[next] ? w.standsAt(names[next]) : w.nextAt(names[next], w.wait(Math.round(trip.arrive[next] - minute)))]),
          ] };
        },
        sayStop: (halt, now) => {
          const road = roadsOf(data).find((r) => r.id === halt.line)!;
          const next = now ? calls(now.day, halt, now.minute).slice(0, 3) : [];
          return { title: stops[halt.line][halt.stop], press: w.press.stop, lines: [
            `${w.stopNames[road.kind]} · ${halt.line}`, ...next.map((c) => { const { id } = now!.day.lines[c.line], names = stops[id]; return w.leaves(id, c.way ? names[0] : names[names.length - 1], w.wait(Math.round(c.wait))); }),
          ] };
        },
        sayMast: (i, all, minute) => ({ title: w.mast(i + 1, w.names[all.masts[i].district]), lines: [w.connected(number.format(Math.round(countsAt(all, minute)[i]))), `${w.busiestAt}: ${formatMinutes(all.most[i] * QUARTER)}`], press: w.press.mast }),
        onPick: (next) => { setPick(next); if (next) setState((s) => ({ ...s, page: 'transit' })); },
        onMast: (next) => { setMast(next); if (next !== undefined) setState((s) => ({ ...s, page: 'phones' })); },
        onDistrict: (district) => setState((s) => ({ ...s, page: 'district', district })), onPlace: (at) => place.current(at),
      });
      const { state: s, placing: p } = now.current;
      view.current.setMode(s.mode); view.current.setLayers(now.current.layers); view.current.setShow(now.current.show); view.current.setTransit(run.current); view.current.setSignal(heard.current); view.current.setStations(s.stations); view.current.setPlacing(p); if (s.district) view.current.choose(s.district);
    }).catch(fail);
    return () => { gone = true; view.current?.close(); view.current = null; };
  }, [engine, city, data, number, stops, w]);
  useEffect(() => { view.current?.setMode(state.mode); }, [state.mode]);
  useEffect(() => { view.current?.setLayers(layers); }, [layers]);
  useEffect(() => { view.current?.setShow(show); }, [show]);
  useEffect(() => { view.current?.setStations(state.stations); }, [state.stations]);
  useEffect(() => { view.current?.choose(state.district); }, [state.district, asked]);
  useEffect(() => { view.current?.setPlacing(placing); }, [placing]);
  const start = (l: Look) => { setMeasure('people'); setPick(undefined); setMast(undefined); setState(stateFor(l)); setPlacing(false); setRefused(false); setAsked((n) => n + 1); if (l !== 'district') view.current?.home(); };
  const begin = useRef(start);
  useEffect(() => { begin.current = start; });
  useEffect(() => {
    const show = (e: Event) => { const next: unknown = (e as CustomEvent).detail; if (isLook(next)) begin.current(next); };
    window.addEventListener('kui:look', show);
    return () => window.removeEventListener('kui:look', show);
  }, []);
  useEffect(() => {
    if (!placing) return;
    const stop = (e: KeyboardEvent) => { if (e.key === 'Escape') { setPlacing(false); setRefused(false); } };
    window.addEventListener('keydown', stop);
    return () => window.removeEventListener('keydown', stop);
  }, [placing]);

  const people = useMemo(() => residents(city), [city]);
  const today = useMemo(() => reached(city), [city]);
  const then = useMemo(() => reached(city, state.stations), [city, state.stations]);
  const whole = useMemo(() => cardOf(city, undefined, state.stations), [city, state.stations]);
  const card = useMemo(() => (state.district ? cardOf(city, state.district, state.stations) : undefined), [city, state.district, state.stations]);
  const has = useMemo(() => (state.district ? countOf(city, data, state.district) : undefined), [city, data, state.district]);
  const toggle = (l: Layer) => setState((s) => ({ ...s, layers: s.layers.includes(l) ? s.layers.filter((x) => x !== l) : [...s.layers, l] }));
  const share = (n: number) => Math.round((100 * n) / people);
  const full = state.stations.length >= MAX_STATIONS;
  /** The red end of the legend of what is shown. */
  const top = useMemo(() => (!state.show || state.show.as === 'heat' || state.show.as === 'dots' ? 0 : topOf(city, state.show.measure, state.show.as)), [city, state.show]);
  const display = (as?: Display) => setState((s) => ({ ...s, show: as && { measure, as } }));
  const legend: [string, string | undefined][] = state.mode === 'uses'
    ? USES.map((u) => [w.use[u], colours?.use[u]])
    : (state.mode === 'density' ? w.people : w.minutes).map((text, i) => [text, colours?.ramp[i]]);
  /** How many of the residents live in each step of the legend; for the uses, how many buildings there are of each. */
  const steps = useMemo(() => {
    const { mode, stations } = state, out = legendSteps(mode);
    const dense = Object.fromEntries(city.districts.map((d) => [d.id, city.buildings.reduce((n, b) => n + (b.district === d.id ? b.people : 0), 0) / d.hectares]));
    let all = 0;
    for (const b of city.buildings) {
      const n = mode === 'uses' ? 1 : b.people;
      const at = mode === 'uses' ? USES.indexOf(b.use) : mode === 'density' ? 3 - [120, 180, 240].filter((v) => dense[b.district] >= v).length : [5, 10, 15].filter((v) => (mode === 'metro' ? metroWith(b, stations) : b.school) >= v).length;
      out[at] += n; all += n;
    }
    return out.map((n) => Math.round((100 * n) / all));
  }, [city, state]);
  const ranking = useMemo(() => Object.entries(perHectare(city, measure)).sort((a, b) => b[1] - a[1]).slice(0, 5) as [DistrictId, number][], [city, measure]);
  const canFill = typeof document !== 'undefined' && document.fullscreenEnabled;
  const fill = () => {
    const top = window.frameElement ?? document.documentElement;
    const doc = top.ownerDocument;
    void (doc.fullscreenElement ? doc.exitFullscreen() : top.requestFullscreen()).catch(() => { /* the browser said no: the frame stays */ });
  };

  const count = (p: Page) => (p === 'data' ? state.layers.length : p === 'scenario' ? state.stations.length : 0);

  return (
    <AppShell
      activeView={state.page}
      mobileSidebarTitle={w.nav}
      openSidebarLabel={w.openNav}
      closeSidebarLabel={w.closeNav}
      mainClassName="flex flex-col p-0 sm:p-0 lg:flex-row lg:overflow-hidden"
      logo={
        <span className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-fg"><FontAwesomeIcon icon={faCity} className="h-3.5 w-3.5" aria-hidden="true" /></span>
          <span className="min-w-0 truncate text-sm font-semibold text-text-primary">{w.city}</span>
        </span>
      }
      sidebar={
        <AppSidebar
          navGroups={PAGES.map(([group, pages]) => ({ label: w.menu[group], items: pages.map((id) => ({ id, label: w.pages[id], badge: count(id), icon: <FontAwesomeIcon icon={PAGE_ICON[id]} className="h-4 w-4" aria-hidden="true" /> })) }))}
          activeId={state.page}
          searchable={false}
          messages={{ navigation: w.nav, collapseSidebar: w.closeNav, expandSidebar: w.openNav }}
          onSelect={(id) => setState((s) => ({ ...s, page: id as Page }))}
          footer={({ collapsed }) => (collapsed ? null : <div className="space-y-1.5 p-3 text-xs text-text-secondary"><p>{w.sample}</p><p>{w.made}</p></div>)}
        />
      }
      topbar={
        <AppTopBar
          start={
            <>
              {back && <a href={back} target="_top" aria-label={w.back} title={w.back} className={iconLink}><FontAwesomeIcon icon={faArrowLeft} className="h-4 w-4" aria-hidden="true" /></a>}
              <div className="min-w-0 ps-1 leading-tight">
                <h1 className="truncate text-sm font-semibold">{w.pages[state.page]}</h1>
                <p className="truncate text-xs text-text-secondary">{w.about(number.format(city.buildings.length), number.format(people))}</p>
              </div>
            </>
          }
          end={
            <>
              <Button size="sm" variant="ghost" iconOnly aria-label={w.reset} onClick={() => start('city')}><FontAwesomeIcon icon={faRotateLeft} className="h-3.5 w-3.5" aria-hidden="true" /></Button>
              {canFill && <Button size="sm" variant="ghost" iconOnly aria-label={w.full} onClick={fill}><FontAwesomeIcon icon={faExpand} className="h-3.5 w-3.5" aria-hidden="true" /></Button>}
            </>
          }
        />
      }
    >
        <div className="relative h-[56vh] min-h-72 shrink-0 bg-surface-sunken lg:order-2 lg:h-auto lg:min-w-0 lg:flex-1 lg:shrink">
          <div ref={holder} className="relative isolate h-full w-full overflow-hidden" />
          {map !== 'open' && <p role="status" className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-text-secondary">{map === 'failed' ? w.failed : w.opening}</p>}
          {map === 'open' && (
            <>
              <div className="absolute end-3 top-3 flex flex-col divide-y divide-border overflow-hidden rounded-md border border-border shadow-sm">
                <Tool icon={faPlus} label={w.closer} press={() => view.current?.zoom(0.7)} />
                <Tool icon={faMinus} label={w.farther} press={() => view.current?.zoom(-0.7)} />
                <Tool icon={faRotateRight} label={w.turn} press={() => view.current?.turn(45)} />
                <Tool icon={faHouse} label={w.whole} press={() => view.current?.home()} />
              </div>
              {timed ? <div ref={setBar} className="pointer-events-none absolute inset-x-3 bottom-3" /> : state.show ? (
                <div className="pointer-events-none absolute bottom-3 start-3 w-44 rounded-lg border border-border bg-surface-raised/90 px-3 py-2 text-xs text-text-primary">
                  <p className="font-medium">{w.measures[state.show.measure]}</p>
                  {state.show.as === 'dots'
                    ? <p className="mt-1 flex items-center gap-2"><span className="h-2 w-2 rounded-full" style={{ background: RAMP[4] }} />{w.dot(number.format(PER_DOT[state.show.measure]), w.units[state.show.measure])}</p>
                    : (
                      <>
                        <div className="mt-1.5 h-2.5 rounded-sm" style={{ background: `linear-gradient(to right, ${RAMP.join(', ')})` }} />
                        <p className="mt-1 flex justify-between tabular-nums"><span>{top ? 0 : w.few}</span><span>{top ? number.format(Math.round(top)) : w.many}</span></p>
                        {top > 0 && <p className="text-text-secondary">{state.show.as === 'areas' ? w.hectare(w.units[state.show.measure]) : w.units[state.show.measure]}</p>}
                      </>
                    )}
                </div>
              ) : <ul className="pointer-events-none absolute bottom-3 start-3 space-y-1 rounded-lg border border-border bg-surface-raised/90 px-3 py-2 text-xs text-text-primary">
                {legend.map(([text, colour]) => <li key={text} className="flex items-center gap-2"><span className="h-3 w-3 rounded-sm border border-border-strong" style={{ background: colour }} />{text}</li>)}
              </ul>}
              {placing && <p role="status" className="pointer-events-none absolute inset-x-3 top-3 mx-auto w-fit rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-fg shadow-sm">{w.placing}</p>}
            </>
          )}
        </div>
        <div ref={panel} className="p-4 lg:w-72 lg:shrink-0 lg:overflow-y-auto lg:border-e lg:border-border lg:bg-surface-raised xl:w-80">
          {state.page === 'buildings' && <fieldset className={box}>
            <legend className="sr-only">{w.colour}</legend>
            <p className="text-sm font-semibold" aria-hidden="true">{w.colour}</p>
            <div className="grid grid-cols-2 gap-2">
              {MODES.map((m) => (
                <label key={m} className={cn('flex cursor-pointer items-center justify-center rounded-md border px-2 py-2 text-center text-sm has-focus-visible:ring-2 has-focus-visible:ring-border-focus', !state.show && state.mode === m ? 'border-primary bg-primary font-medium text-primary-fg' : 'border-border hover:bg-surface-overlay')}>
                  <input type="radio" name="mode" className="sr-only" checked={!state.show && state.mode === m} onChange={() => setState((s) => ({ ...s, mode: m, show: undefined }))} />{w.modes[m]}
                </label>
              ))}
            </div>
            <div className="space-y-2.5 border-t border-border pt-4">
              <p className="text-xs text-text-secondary">{state.mode === 'uses' ? w.ofBuildings : w.ofResidents}</p>
              {legend.map(([text, colour], i) => <Bar key={text} label={text} value={steps[i]} colour={colour} />)}
            </div>
          </fieldset>}

          {state.page === 'show' && <section className={box} aria-labelledby="show">
            <h2 id="show" className="text-sm font-semibold">{w.show}</h2>
            <div role="group" aria-label={w.showAs} className="grid grid-cols-3 gap-1.5">
              {([undefined, ...DISPLAYS] as const).map((as) => (
                <button key={as ?? 'off'} type="button" aria-pressed={state.show?.as === as} onClick={() => display(as)} className={cn('flex flex-col items-center gap-1 rounded-md border px-1 py-2 text-xs', ring, state.show?.as === as ? 'border-primary bg-primary font-medium text-primary-fg' : 'border-border hover:bg-surface-overlay')}>
                  <FontAwesomeIcon icon={as ? DISPLAY_ICON[as] : faBan} className="h-3.5 w-3.5" aria-hidden="true" />{as ? w.displays[as] : w.off}
                </button>
              ))}
            </div>
            <label className="block text-xs text-text-secondary">{w.what}
              <select value={measure} onChange={(e) => { const m = e.target.value as Measure; setMeasure(m); setState((s) => ({ ...s, show: { measure: m, as: s.show?.as ?? 'heat' } })); }} className={`mt-1 w-full rounded-md border border-border bg-surface-base px-2 py-2 text-sm text-text-primary ${ring}`}>
                {MEASURES.map((m) => <option key={m} value={m}>{w.measures[m]}</option>)}
              </select>
            </label>
            <div className="space-y-2.5 border-t border-border pt-4">
              <p className="text-xs text-text-secondary">{w.most(w.hectare(w.units[measure]))}</p>
              {ranking.map(([id, n]) => <Bar key={id} label={w.names[id]} value={Math.round((100 * n) / ranking[0][1])} shown={number.format(Math.round(n))} />)}
            </div>
          </section>}

          {moving && <Transit w={w} city={city} data={data} number={number} bar={bar} drive={drive} stops={stops} pick={pick} onPick={setPick} />}

          {hearing && <Phones w={w} phones={phones} number={number} bar={bar} listen={listen} mast={mast} onMast={setMast} />}

          {state.page === 'data' && <section className={box} aria-labelledby="data">
            <div className="flex items-center gap-1">
              <h2 id="data" className="flex-1 text-sm font-semibold">{w.data}</h2>
              <Button size="sm" variant="ghost" onClick={() => setState((s) => ({ ...s, layers: [...LAYERS] }))}>{w.all}</Button>
              <Button size="sm" variant="ghost" onClick={() => setState((s) => ({ ...s, layers: [] }))}>{w.none}</Button>
            </div>
            <p className="text-xs text-text-secondary">{w.dataText}</p>
            {GROUPS.map(([group, list]) => (
              <div key={group} role="group" aria-label={w.groups[group]}>
                <p className="mb-1.5 text-xs font-medium text-text-secondary" aria-hidden="true">{w.groups[group]}</p>
                <div className="flex flex-wrap gap-1.5">
                  {list.map((l) => {
                    const on = state.layers.includes(l);
                    return (
                      <button key={l} type="button" aria-pressed={on} onClick={() => toggle(l)} className={cn('inline-flex items-center gap-1.5 rounded-full border py-1 pe-2.5 ps-1 text-xs', ring, on ? 'border-border-strong bg-surface-overlay font-medium text-text-primary' : 'border-border text-text-secondary hover:text-text-primary')}>
                        <span className={cn('inline-flex h-5 w-5 items-center justify-center rounded-full', on ? 'text-white' : 'bg-surface-sunken')} style={on ? { background: TINT[l] } : undefined}><FontAwesomeIcon icon={ICON[l]} className="h-2.5 w-2.5" aria-hidden="true" /></span>{w.layers[l]}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </section>}

          {state.page === 'scenario' && <section className={box} aria-labelledby="scenario">
            <h2 id="scenario" className="text-sm font-semibold">{w.scenario}</h2>
            <p className="text-xs text-text-secondary">{w.scenarioText}</p>
            <div className="space-y-2" aria-live="polite">
              <Bar label={w.now} value={share(today)} tone="bg-border-strong" />
              {state.stations.length > 0 && <Bar label={w.then(state.stations.length)} value={share(then)} tone="bg-primary" />}
              {then > today && <p className="text-sm font-medium text-text-primary">+{w.more(number.format(then - today))}</p>}
              {refused && <p role="alert" className="text-sm text-error-fg">{w.noPlace}</p>}
              {full && <p className="text-xs text-text-secondary">{w.enough}</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              {placing
                ? <Button size="sm" variant="outline" onClick={() => { setPlacing(false); setRefused(false); }}>{w.stop}</Button>
                : <Button size="sm" disabled={full || map !== 'open'} onClick={() => { setPlacing(true); setState((s) => ({ ...s, mode: 'metro', show: undefined })); }}><FontAwesomeIcon icon={faLocationDot} className="h-3.5 w-3.5" aria-hidden="true" /> {w.place}</Button>}
              <Button size="sm" variant="outline" disabled={full} onClick={() => add(bestPlace(city, state.stations), true)}><FontAwesomeIcon icon={faWandMagicSparkles} className="h-3.5 w-3.5" aria-hidden="true" /> {w.best}</Button>
              {state.stations.length > 0 && <Button size="sm" variant="ghost" onClick={() => setState((s) => ({ ...s, stations: s.stations.slice(0, -1) }))}>{w.undo}</Button>}
            </div>
          </section>}

          {state.page === 'district' && <section className={box} aria-labelledby="district">
            <div className="flex items-center gap-2">
              <h2 id="district" className="flex-1 text-sm font-semibold">{w.district}</h2>
              {card && <button type="button" aria-label={w.close} onClick={() => setState((s) => ({ ...s, district: undefined }))} className={cn(iconLink, 'h-7 w-7')}><FontAwesomeIcon icon={faXmark} className="h-3.5 w-3.5" aria-hidden="true" /></button>}
            </div>
            <select aria-labelledby="district" value={state.district ?? ''} onChange={(e) => setState((s) => ({ ...s, district: (e.target.value || undefined) as DistrictId | undefined }))} className={`w-full rounded-md border border-border bg-surface-base px-2 py-2 text-sm text-text-primary ${ring}`}>
              <option value="">{w.choose}</option>
              {[...DISTRICTS].sort((a, b) => w.names[a].localeCompare(w.names[b], lang)).map((id) => <option key={id} value={id}>{w.names[id]}</option>)}
            </select>
            {!card ? <p className="text-sm text-text-secondary">{w.pick}</p> : (
              <>
                <p className="flex items-baseline gap-2"><span className="text-3xl font-semibold tabular-nums">{card.total}</span><span className="text-sm text-text-secondary">{w.total} · {w.average} {whole.total}</span></p>
                <div className="space-y-2.5">{DIMENSIONS.map((d) => <Bar key={d} label={w.dimensions[d]} hint={w.means[d]} value={card.scores[d]} mark={whole.scores[d]} markLabel={w.average} plain />)}</div>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-border pt-3 text-sm">
                  {(['people', 'jobs', 'density', 'floors'] as const).map((f) => <div key={f}><dt className="text-xs text-text-secondary">{w.facts[f]}</dt><dd className="font-medium tabular-nums">{number.format(card[f])}</dd></div>)}
                </dl>
                {has && (
                  <div className="border-t border-border pt-3">
                    <p className="mb-2 text-xs text-text-secondary">{w.has}</p>
                    <ul className="space-y-1 text-sm">
                      {(['stops', ...PLACE_LAYERS] as const).map((k) => <li key={k} className="flex justify-between gap-2"><span>{k === 'stops' ? w.stops : w.layers[k]}</span><span className="font-medium tabular-nums">{has[k]}</span></li>)}
                    </ul>
                  </div>
                )}
                <div className="border-t border-border pt-3">
                  <p className="mb-2 text-xs text-text-secondary">{w.land}</p>
                  <div className="flex h-2.5 overflow-hidden rounded-full border border-border-strong" aria-hidden="true">{(['home', 'work', 'public'] as const).map((u) => <span key={u} style={{ width: `${card.uses[u]}%`, background: colours?.use[u] }} />)}</div>
                  <p className="mt-1.5 text-xs text-text-secondary">{(['home', 'work', 'public'] as const).map((u) => `${w.use[u]} ${card.uses[u]}%`).join(' · ')}</p>
                </div>
              </>
            )}
          </section>}
        </div>
    </AppShell>
  );
}

/** A value from 0 to 100, with the city's own value as a mark on it. */
export function Bar({ label, hint, value, tone = 'bg-primary', colour, shown, mark, markLabel, plain }: { label: string; hint?: string; value: number; tone?: string; /** A colour of the map instead of a token. */ colour?: string; /** What to write in place of the share. */ shown?: string; mark?: number; markLabel?: string; /** A score, not a share: no percent sign. */ plain?: boolean }) {
  return (
    <div>
      <p className="flex justify-between gap-2 text-sm"><span>{label}</span><span className="font-medium tabular-nums">{shown ?? `${value}${plain ? '' : '%'}`}{mark !== undefined && <span className="sr-only"> ({markLabel} {mark})</span>}</span></p>
      <div className={cn('relative mt-1 h-2 rounded-full bg-surface-sunken', colour && 'overflow-hidden outline outline-border-strong')} aria-hidden="true">
        <span className={cn('absolute inset-y-0 start-0 rounded-full', tone)} style={{ width: `${value}%`, background: colour }} />
        {mark !== undefined && <span className="absolute -inset-y-0.5 w-0.5 bg-text-primary" style={{ insetInlineStart: `${mark}%` }} />}
      </div>
      {hint && <p className="mt-0.5 text-xs text-text-secondary">{hint}</p>}
    </div>
  );
}

function Tool({ icon, label, press }: { icon: IconDefinition; label: string; press: () => void }) {
  return <button type="button" onClick={press} aria-label={label} title={label} className={cn(iconLink, 'rounded-none bg-surface-raised')}><FontAwesomeIcon icon={icon} className="h-3.5 w-3.5" aria-hidden="true" /></button>;
}

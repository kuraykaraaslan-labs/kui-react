// The city on MapLibre: no tiles, no fonts, nothing from another host. The colours are the page's own tokens, read again when they change.
import { Map as GlMap, Marker, Popup, setWorkerUrl, type ExpressionSpecification, type GeoJSONSource } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { LINES, metroWith, PARKS, RIVER, riverAt, round, STATIONS, type City, type DistrictId, type P } from './city';
import { PLACE_LAYERS, type Layer } from './layers';
import { BUBBLE, cells, COLUMN, dots, perHectare, RAMP, valueOf, DISPLAYS, type Display } from './measures';
import { TINT, type CityView, type Mode, type Show, type ViewOptions } from './view';

setWorkerUrl(new URL(workerUrl, document.baseURI).href);

/** The city lies where the equator meets the first meridian: open sea, so nobody takes it for a real place. */
const M = 111320;
const lngLat = ([x, y]: P): [number, number] => [x / M, y / M];
const ring = (shape: P[]) => [[...shape, shape[0]].map(lngLat)];
const feature = (geometry: object, properties: object = {}) => ({ type: 'Feature', geometry, properties });
const all = (features: object[]) => ({ type: 'FeatureCollection', features }) as never;
const polygon = (shape: P[], properties?: object) => feature({ type: 'Polygon', coordinates: ring(shape) }, properties);

type Rgb = [number, number, number];
const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
const probe = document.createElement('span');
/** A token as red, green and blue, whatever way it is written (oklch, color-mix…). */
function token(name: string): Rgb {
  if (!probe.isConnected) { probe.hidden = true; document.body.append(probe); }
  probe.style.color = `var(--${name})`;
  pen.clearRect(0, 0, 1, 1);
  pen.fillStyle = getComputedStyle(probe).color;
  pen.fillRect(0, 0, 1, 1);
  const [r, g, b] = pen.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t)) as Rgb;
const css = (c: Rgb) => `rgb(${c.join(',')})`;

function colours() {
  const base = token('surface-base'), text = token('text-primary'), primary = token('primary');
  const dark = base[0] + base[1] + base[2] < 380;
  const plain = dark ? mix(base, text, 0.2) : mix(base, text, 0.03);
  return {
    dark,
    ground: css(mix(base, text, dark ? 0.02 : 0.09)), block: css(mix(base, text, dark ? 0.07 : 0.045)), edge: css(mix(base, text, 0.35)), base: css(base),
    water: css(mix(base, token('info'), dark ? 0.38 : 0.42)), park: css(mix(base, token('success'), dark ? 0.24 : 0.3)), tree: css(mix(base, token('success'), dark ? 0.45 : 0.6)),
    primary: css(primary), lineA: css(token('error')), lineB: css(token('warning')),
    use: { home: css(plain), work: css(mix(plain, primary, 0.45)), public: css(token('warning')) },
    // From near to far, or from many to few: strong, then fading into the plain colour of a building.
    ramp: [1, 0.62, 0.3, 0].map((t) => css(mix(plain, primary, t))),
  };
}
/** The four steps of the legend, for the page around the map. */
export const legendColours = () => { const c = colours(); return { ramp: c.ramp, use: c.use }; };

/** A white sign on a round plate, twice as large as shown. */
function sign({ width, height, path }: { width: number; height: number; path: string }, colour: string): ImageData {
  const c = document.createElement('canvas').getContext('2d')!;
  c.canvas.width = c.canvas.height = 52;
  c.beginPath(); c.arc(26, 26, 24, 0, 7); c.fillStyle = '#fff'; c.fill();
  c.beginPath(); c.arc(26, 26, 21, 0, 7); c.fillStyle = colour; c.fill();
  const k = 22 / Math.max(width, height);
  c.translate(26 - (width * k) / 2, 26 - (height * k) / 2); c.scale(k, k);
  c.fillStyle = '#fff'; c.fill(new Path2D(path));
  return c.getImageData(0, 0, 52, 52);
}
const ramp = (value: ExpressionSpecification): ExpressionSpecification => ['interpolate', ['linear'], value, ...RAMP.flatMap((colour, i) => [i / (RAMP.length - 1), colour])] as never;
const HEAT = ['interpolate', ['linear'], ['heatmap-density'], 0, `${RAMP[0]}00`, 0.08, `${RAMP[0]}88`, 0.3, `${RAMP[1]}cc`, 0.5, `${RAMP[2]}dd`, 0.75, `${RAMP[3]}ee`, 1, `${RAMP[4]}f5`] as unknown as ExpressionSpecification;
/** How much of the buildings stays to be seen under a display. */
const BUILDINGS: Record<Display, number> = { heat: 1, columns: 0.12, dots: 0.35, bubbles: 0.45, areas: 0.3 };

const minutes = (key: string, ramp: string[]): ExpressionSpecification => ['step', ['get', key], ramp[0], 5, ramp[1], 10, ramp[2], 15, ramp[3]];
const paint = (mode: Mode, c: ReturnType<typeof colours>): ExpressionSpecification =>
  mode === 'metro' ? minutes('metro', c.ramp) : mode === 'school' ? minutes('school', c.ramp)
    : mode === 'density' ? ['step', ['get', 'density'], c.ramp[3], 120, c.ramp[2], 180, c.ramp[1], 240, c.ramp[0]]
      : ['match', ['get', 'use'], 'work', c.use.work, 'public', c.use.public, c.use.home];

export function openMap(box: HTMLElement, city: City, options: ViewOptions): CityView {
  const wide = () => box.clientWidth > 620;
  const home = () => ({ center: lngLat(wide() ? [60, 20] : [40, 60]), zoom: Math.min(Math.log2(box.clientWidth / 1000) + 14.45, Math.log2(box.clientHeight / 667) + 14.55) + (wide() ? 0 : 0.35), pitch: wide() ? 56 : 48, bearing: -22 });
  const density = new Map(city.districts.map((d) => [d.id, city.buildings.reduce((n, b) => n + (b.district === d.id ? b.people : 0), 0) / d.hectares]));
  const { data } = options;
  const wire = (path: P[], properties: object) => feature({ type: 'LineString', coordinates: path.map(lngLat) }, properties);
  const dot = (at: P, properties: object) => feature({ type: 'Point', coordinates: lngLat(at) }, properties);
  let layers: Layer[] = [];
  let show: Show | undefined;
  let added: P[] = [], mode: Mode = 'uses', chosen: DistrictId | undefined, placing = false;
  const buildings = () => all(city.buildings.map((b) => polygon(b.shape, { height: b.height, use: b.use, district: b.district, school: b.school, density: density.get(b.district), metro: metroWith(b, added) })));
  const bank = (side: number): P[] => Array.from({ length: 201 }, (_, i) => { const x = -6000 + i * 60; return [x, riverAt(x) + side * RIVER]; });
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const c = colours();
  const map = new GlMap({
    container: box, ...home(), minZoom: 12, maxZoom: 18, maxPitch: 70, attributionControl: false, fadeDuration: 0, renderWorldCopies: false,
    maxBounds: [lngLat([-4200, -3800]), lngLat([4200, 3800])], locale: { 'Map.Title': options.title }, canvasContextAttributes: { antialias: true },
    style: {
      version: 8,
      light: { anchor: 'viewport', color: '#fff', intensity: 0.32, position: [1.3, 215, 38] },
      sources: {
        blocks: { type: 'geojson', data: all(city.blocks.map((b) => polygon(b))) },
        parks: { type: 'geojson', data: all(PARKS.map((k) => polygon(round(k.at, k.r, 36, 0.06)))) },
        river: { type: 'geojson', data: all([polygon([...bank(1), ...bank(-1).reverse()])]) },
        districts: { type: 'geojson', data: all(city.districts.map((d) => polygon(d.shape, { id: d.id }))) },
        lines: { type: 'geojson', data: all(LINES.map((l) => feature({ type: 'LineString', coordinates: l.stops.map(lngLat) }, { id: l.id }))) },
        buildings: { type: 'geojson', data: buildings() },
        bridges: { type: 'geojson', data: all(data.bridges.map((b) => polygon(b))) },
        routes: { type: 'geojson', data: all(data.lines.map((l) => wire(l.path, { layer: l.kind, name: l.name }))) },
        stops: { type: 'geojson', data: all(data.lines.flatMap((l) => l.stops.map((at) => dot(at, { layer: l.kind, name: l.name, stop: true })))) },
        roads: { type: 'geojson', data: all(data.traffic.map((t) => wire(t.path, { layer: 'traffic', load: t.load }))) },
        places: { type: 'geojson', data: all(data.places.map((p) => dot(p.at, { layer: p.kind, district: p.district }))) },
        ...Object.fromEntries((['weight', 'columns', 'dots', 'bubbles', 'areas'] as const).map((id) => [id, { type: 'geojson' as const, data: all([]) }])),
        trees: { type: 'geojson', data: all(city.trees.map((t) => polygon(round(t.at, t.r, 6), { height: t.height }))) },
      },
      layers: [
        { id: 'ground', type: 'background', paint: { 'background-color': c.ground } },
        { id: 'districts', type: 'fill', source: 'districts', paint: { 'fill-color': c.primary, 'fill-opacity': 0 } },
        { id: 'blocks', type: 'fill', source: 'blocks', paint: { 'fill-color': c.block } },
        { id: 'parks', type: 'fill', source: 'parks', paint: { 'fill-color': c.park } },
        { id: 'river', type: 'fill', source: 'river', paint: { 'fill-color': c.water } },
        { id: 'bridges', type: 'fill', source: 'bridges', paint: { 'fill-color': c.block, 'fill-outline-color': c.edge } },
        { id: 'chosen', type: 'line', source: 'districts', filter: ['==', ['get', 'id'], ''], paint: { 'line-color': c.primary, 'line-width': 4 } },
        { id: 'casing', type: 'line', source: 'lines', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': c.base, 'line-width': 9 } },
        { id: 'lines', type: 'line', source: 'lines', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['match', ['get', 'id'], 'a', c.lineA, c.lineB], 'line-width': 5 } },
        { id: 'trees', type: 'fill-extrusion', source: 'trees', paint: { 'fill-extrusion-color': c.tree, 'fill-extrusion-height': ['get', 'height'], 'fill-extrusion-base': 2 } },
        { id: 'buildings', type: 'fill-extrusion', source: 'buildings', paint: { 'fill-extrusion-color': paint(mode, c), 'fill-extrusion-height': ['get', 'height'], 'fill-extrusion-vertical-gradient': true } },
        { id: 'areas', type: 'fill', source: 'areas', layout: { visibility: 'none' }, paint: { 'fill-color': ramp(['get', 't']), 'fill-opacity': 0.62, 'fill-outline-color': '#fff' } },
        { id: 'heat', type: 'heatmap', source: 'weight', layout: { visibility: 'none' }, paint: { 'heatmap-weight': ['get', 't'], 'heatmap-intensity': 0.42, 'heatmap-radius': ['interpolate', ['exponential', 2], ['zoom'], 12, 7, 17, 224], 'heatmap-color': HEAT, 'heatmap-opacity': 0.82 } },
        { id: 'columns', type: 'fill-extrusion', source: 'columns', layout: { visibility: 'none' }, paint: { 'fill-extrusion-color': ramp(['get', 't']), 'fill-extrusion-height': ['+', 6, ['*', 330, ['get', 't']]], 'fill-extrusion-opacity': 0.94 } },
        { id: 'dots', type: 'circle', source: 'dots', layout: { visibility: 'none' }, paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 13, 1.1, 15, 2.2, 17, 5], 'circle-color': RAMP[4], 'circle-opacity': 0.85 } },
        { id: 'bubbles', type: 'circle', source: 'bubbles', layout: { visibility: 'none' }, paint: { 'circle-radius': ['interpolate', ['exponential', 2], ['zoom'], 12, ['*', 8, ['sqrt', ['get', 't']]], 17, ['*', 256, ['sqrt', ['get', 't']]]], 'circle-color': ramp(['get', 't']), 'circle-opacity': 0.7, 'circle-stroke-color': '#fff', 'circle-stroke-width': 1 } },
        // Over the buildings, so a route can be followed through the city.
        { id: 'traffic', type: 'line', source: 'roads', layout: { visibility: 'none', 'line-cap': 'round' }, paint: { 'line-color': ['match', ['get', 'load'], 2, '#dc2626', 1, '#f59e0b', '#16a34a'], 'line-width': 6, 'line-opacity': 0.85 } },
        ...(['bike', 'bus', 'tram'] as const).map((k) => ({ id: k, type: 'line' as const, source: 'routes', filter: ['==', ['get', 'layer'], k] as never, layout: { visibility: 'none' as const, 'line-cap': 'round' as const, 'line-join': 'round' as const }, paint: { 'line-color': TINT[k], 'line-width': k === 'tram' ? 4 : 3, 'line-offset': k === 'bus' ? 2.5 : 0, ...(k === 'bike' ? { 'line-dasharray': [2, 1.5] } : {}) } })),
        ...(['bus', 'tram'] as const).map((k) => ({ id: `${k}-stops`, type: 'circle' as const, source: 'stops', filter: ['==', ['get', 'layer'], k] as never, layout: { visibility: 'none' as const }, paint: { 'circle-radius': k === 'tram' ? 4.5 : 3.5, 'circle-color': '#fff', 'circle-stroke-width': 2, 'circle-stroke-color': TINT[k] } })),
      ],
    },
  });

  const mark = (at: P, className: string, text?: string, press?: () => void) => {
    const el = document.createElement(press ? 'button' : 'span');
    el.className = className;
    if (text) el.textContent = text;
    if (press) { (el as HTMLButtonElement).type = 'button'; el.addEventListener('click', (e) => { e.stopPropagation(); press(); }); } else el.setAttribute('aria-hidden', 'true');
    return { el, marker: new Marker({ element: el, anchor: press ? 'bottom' : 'center' }).setLngLat(lngLat(at)).addTo(map) };
  };
  const metro = STATIONS.map((at) => mark(at, 'city-stop').el);
  const names = new Map(city.districts.map((d) => [d.id, mark(d.at, 'city-name', options.names[d.id], () => { if (!placing) options.onDistrict(d.id); }).el]));
  let own: Marker[] = [];
  /** Names never cover each other: the chosen district first, then in the order of the list. */
  const spread = () => {
    const kept: { x: number; y: number; w: number }[] = [];
    [...city.districts].sort((a, b) => Number(b.id === chosen) - Number(a.id === chosen)).forEach((d) => {
      const el = names.get(d.id)!;
      const at = map.project(lngLat(d.at)), w = el.offsetWidth;
      const free = kept.every((k) => Math.abs(k.x - at.x) > (k.w + w) / 2 + 4 || Math.abs(k.y - at.y) > 28);
      el.style.visibility = free ? '' : 'hidden';
      if (free) kept.push({ x: at.x, y: at.y, w });
    });
  };
  map.on('move', spread);
  map.on('resize', spread);

  let ready = false;
  map.once('load', () => {
    for (const k of PLACE_LAYERS) {
      map.addImage(k, sign(options.icons[k], TINT[k]), { pixelRatio: 2 });
      map.addLayer({ id: k, type: 'symbol', source: 'places', filter: ['==', ['get', 'layer'], k], layout: { visibility: 'none', 'icon-image': k, 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'icon-size': wide() ? 1 : 0.8 } });
    }
    ready = true; showLayers(); showData();
  });
  map.once('load', () => { dress(); spread(); options.onReady(); });
  map.on('error', (e) => { if (!ready) options.onFail(e.error); });
  map.on('click', (e) => {
    const at: P = [e.lngLat.lng * M, e.lngLat.lat * M];
    if (placing) { options.onPlace(at); return; }
    if (tell(e.point) && !show) return;
    const hit = map.queryRenderedFeatures(e.point, { layers: ['buildings', 'districts'] })[0];
    const id = hit?.properties.district ?? hit?.properties.id;
    if (id) options.onDistrict(id as DistrictId);
  });
  const tip = new Popup({ closeButton: false, closeOnClick: false, className: 'city-tip', offset: 12, maxWidth: '16rem' });
  /** Says what is at this point, if a layer that is on has something there. */
  function tell(point: { x: number; y: number }): boolean {
    const on = layers.flatMap((l) => (l === 'metro' ? ['lines'] : l === 'bus' || l === 'tram' ? [`${l}-stops`, l] : [l]));
    if (show && show.as !== 'heat' && show.as !== 'dots') on.push(show.as);
    const hit = ready && on.length ? map.queryRenderedFeatures([[point.x - 5, point.y - 5], [point.x + 5, point.y + 5]], { layers: on })[0] : undefined;
    if (!hit) { tip.remove(); return false; }
    const p = hit.properties;
    const at = hit.geometry.type === 'Point' ? (hit.geometry.coordinates as [number, number]) : map.unproject([point.x, point.y]);
    tip.setLngLat(at).setText(show && typeof p.value === 'number' ? options.sayValue(p.value, show, p.district) : options.say({ layer: (p.layer ?? 'metro') as Layer, name: p.name, stop: Boolean(p.stop), district: p.district })).addTo(map);
    return true;
  }
  /** The measure on the map in its display: only the shapes that are shown are made. */
  function showData() {
    if (!ready) return;
    for (const id of DISPLAYS) map.setLayoutProperty(id, 'visibility', show?.as === id ? 'visible' : 'none');
    map.setPaintProperty('buildings', 'fill-extrusion-opacity', show ? BUILDINGS[show.as] : 1);
    map.setPaintProperty('buildings', 'fill-extrusion-color', skin(colours()));
    if (!show) return;
    const { measure, as } = show;
    const send = (id: string, features: object[]) => (map.getSource(id) as GeoJSONSource).setData(all(features));
    if (as === 'heat') { const top = city.buildings.map((b) => valueOf(b, measure)).sort((a, b) => b - a)[Math.round(city.buildings.length * 0.04)]; send('weight', city.buildings.map((b) => dot(b.at, { t: Math.min(1.6, (valueOf(b, measure) / top) ** 1.3) }))); }
    if (as === 'dots') send('dots', dots(city, measure).map((at) => dot(at, {})));
    if (as === 'columns' || as === 'bubbles') {
      const list = cells(city, measure, as === 'columns' ? COLUMN : BUBBLE), top = Math.max(...list.map((x) => x.value));
      send(as, list.map((x) => (as === 'columns' ? polygon(x.shape, { t: x.value / top, value: x.value }) : dot(x.at, { t: x.value / top, value: x.value }))));
    }
    if (as === 'areas') { const each = perHectare(city, measure), top = Math.max(...Object.values(each)); send('areas', city.districts.map((d) => polygon(d.shape, { t: each[d.id] / top, value: each[d.id], district: d.id }))); }
  }
  function showLayers() {
    if (!ready) return;
    const see = (id: string, on: boolean) => map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none');
    for (const k of ['traffic', 'bike', 'bus', 'tram', ...PLACE_LAYERS] as Layer[]) see(k, layers.includes(k));
    see('bus-stops', layers.includes('bus')); see('tram-stops', layers.includes('tram'));
    see('lines', layers.includes('metro')); see('casing', layers.includes('metro'));
    metro.forEach((el) => { el.hidden = !layers.includes('metro'); });
  }
  map.on('mousemove', (e) => { if (!placing) tell(e.point); map.getCanvas().style.cursor = placing ? 'crosshair' : map.queryRenderedFeatures(e.point, { layers: ['buildings', 'districts'] }).length ? 'pointer' : ''; });

  /** Under a display the buildings are plain, so only its colours speak. */
  function skin(c: ReturnType<typeof colours>) { return show ? c.use.home : paint(mode, c); }
  function dress() {
    if (!ready) return;
    const c = colours();
    const set = (layer: string, name: string, value: unknown) => map.setPaintProperty(layer, name as never, value as never);
    set('ground', 'background-color', c.ground); set('blocks', 'fill-color', c.block); set('parks', 'fill-color', c.park); set('river', 'fill-color', c.water);
    set('bridges', 'fill-color', c.block); set('bridges', 'fill-outline-color', c.edge);
    set('chosen', 'line-color', c.primary); set('casing', 'line-color', c.base); set('lines', 'line-color', ['match', ['get', 'id'], 'a', c.lineA, c.lineB]);
    set('trees', 'fill-extrusion-color', c.tree); set('buildings', 'fill-extrusion-color', skin(c));
    options.onColours();
  }
  // The page around the frame changes the class and the tokens on this document's root.
  const watch = new MutationObserver(dress);
  watch.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style'] });
  const go = (to: Parameters<GlMap['easeTo']>[0]) => map.easeTo({ duration: still ? 0 : 900, ...to });

  return {
    setMode(next) { mode = next; dress(); },
    setLayers(next) { layers = next; tip.remove(); showLayers(); },
    setShow(next) { show = next; tip.remove(); showData(); },
    setPlacing(on) { placing = on; tip.remove(); map.getCanvas().style.cursor = on ? 'crosshair' : ''; },
    setStations(next) {
      added = next;
      own.forEach((m) => m.remove());
      own = next.map((at) => mark(at, 'city-stop city-stop--own').marker);
      const send = () => (map.getSource('buildings') as GeoJSONSource).setData(buildings());
      if (ready) send(); else map.once('load', send);
    },
    choose(id) {
      chosen = id;
      names.forEach((el, key) => el.setAttribute('aria-pressed', String(key === id)));
      spread();
      const show = () => map.setFilter('chosen', ['==', ['get', 'id'], chosen ?? '']);
      if (ready) show(); else map.once('load', show);
      const at = city.districts.find((d) => d.id === id)?.at;
      if (at) go({ center: lngLat(at), zoom: Math.max(map.getZoom(), home().zoom + 0.5), offset: [0, -0.12 * box.clientHeight] });
    },
    look(at) { go({ center: lngLat(at), zoom: Math.max(map.getZoom(), home().zoom + 0.4) }); },
    home() { go(home()); },
    zoom(by) { go({ zoom: map.getZoom() + by, duration: still ? 0 : 300 }); },
    turn(by) { go({ bearing: map.getBearing() + by, duration: still ? 0 : 500 }); },
    close() { watch.disconnect(); probe.remove(); map.remove(); },
  };
}

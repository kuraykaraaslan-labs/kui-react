// The city on KUIviewer: its scene, camera, renderers, data layers and density grid, built from its source so that only these parts are
// shipped. No tiles, no fonts, nothing from another host. The colours are the page's own tokens, read again when they change.
import { BufferAttribute, BufferGeometry, DataTexture, DirectionalLight, DoubleSide, DynamicDrawUsage, HemisphereLight, LinearFilter, Mesh, MeshBasicMaterial, MOUSE, NoToneMapping, Plane, Points, Raycaster, ShaderMaterial, TOUCH, Vector2, Vector3, type Material, type Matrix4, type Object3D } from 'three';
import { CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { Viewer } from '@viewer/modules/viewer-core/viewer/viewer';
import { dataLayerRegistry } from '@viewer/modules/viewer-core/picking/data-layer-registry';
import { SceneLayerRenderer } from '@viewer/modules/extensions/DataLayers/render/scene-layer-renderer';
import type { IconAtlas } from '@viewer/modules/extensions/DataLayers/render/icon-atlas';
import { SceneHeatmapSink } from '@viewer/modules/extensions/DataLayers/render/aggregation/scene-heatmap-sink';
import { collectPoints } from '@viewer/modules/data/aggregation/aggregation-input';
import { binForKde, blurKde } from '@viewer/modules/data/aggregation/cpu-kde';
import { colorizeDensity } from '@viewer/modules/data/aggregation/heatmap-colorize';
import { evaluateRenderer } from '@viewer/modules/data/renderer/evaluate-renderer';
import type { DataRenderer } from '@viewer/modules/data/renderer/renderer.types';
import type { Symbol3D } from '@viewer/modules/data/renderer/symbol.types';
import type { Feature, LonLat } from '@viewer/modules/data/feature.types';
import type { LayerSizing } from '@viewer/modules/data/layer.types';
import { LINES, metroWith, PARKS, RIVER, riverAt, RX, RY, round, STATIONS, type City, type DistrictId, type P } from './city';
import { PLACE_LAYERS, type Layer } from './layers';
import { BUBBLE, cells, COLUMN, dots, perHectare, RAMP, valueOf, type Display } from './measures';
import { countsAt, mastAt, QUARTERS, spread as spreadOf, squares, topDensity, type Squares } from './phones';
import { timeAt } from '@/modules/ui/TimeBar';
import { farAt, fullness, lateness, pointAt, roadsOf, vehicles, type Halt, type Kind, type Vehicle } from './transit';
import { STATES, TINT, type CityView, type Mode, type Run, type Say, type Show, type Signal, type ViewOptions } from './view';

/** The city lies where the equator meets the first meridian: open sea, so nobody takes it for a real place. */
const M = 111319.49;
const ANCHOR = { lat: 0, lon: 0 };
const geo = ([x, y]: P): LonLat => [x / M, y / M];
const project = ([lon, lat]: LonLat) => ({ x: lon * M, z: -lat * M });
const to3 = ([x, y]: P, h = 0) => new Vector3(x, h, -y);

type Rgb = readonly [number, number, number];
const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
const probe = document.createElement('span');
/** Any CSS colour as red, green and blue from 0 to 255. */
function rgb(colour: string): Rgb {
  pen.clearRect(0, 0, 1, 1);
  pen.fillStyle = colour;
  pen.fillRect(0, 0, 1, 1);
  const [r, g, b] = pen.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}
/** A token, whatever way it is written (oklch, color-mix…). */
function token(name: string): Rgb {
  if (!probe.isConnected) { probe.hidden = true; document.body.append(probe); }
  probe.style.color = `var(--${name})`;
  return rgb(getComputedStyle(probe).color);
}
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t) as unknown as Rgb;
const css = (c: Rgb) => `rgb(${c.map(Math.round).join(',')})`;
/** The viewer's surfaces count in light, its points in screen values. */
const light = (c: Rgb): Rgb => c.map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }) as unknown as Rgb;

function colours() {
  const base = token('surface-base'), text = token('text-primary'), primary = token('primary');
  const dark = base[0] + base[1] + base[2] < 380;
  const plain = dark ? mix(base, text, 0.2) : mix(base, text, 0.03);
  return {
    dark, base, primary,
    ground: mix(base, text, dark ? 0.02 : 0.09), block: mix(base, text, dark ? 0.07 : 0.045), edge: mix(base, text, 0.35),
    water: mix(base, token('info'), dark ? 0.38 : 0.42), park: mix(base, token('success'), dark ? 0.24 : 0.3), tree: mix(base, token('success'), dark ? 0.45 : 0.6),
    line: { a: token('error'), b: token('warning') },
    use: { home: plain, work: mix(plain, primary, 0.45), public: token('warning') },
    // From near to far, or from many to few: strong, then fading into the plain colour of a building.
    ramp: [1, 0.62, 0.3, 0].map((t) => mix(plain, primary, t)),
  };
}
type Palette = ReturnType<typeof colours>;
/** The four steps of the legend, for the page around the map. */
export const legendColours = () => { const c = colours(); return { ramp: c.ramp.map(css), use: { home: css(c.use.home), work: css(c.use.work), public: css(c.use.public) } }; };

/** The signs of the places: a white glyph on a round plate, side by side in one texture. */
function signs(icons: ViewOptions['icons']): IconAtlas & { texture: DataTexture } {
  const size = 96, n = PLACE_LAYERS.length;
  const c = document.createElement('canvas').getContext('2d')!;
  c.canvas.width = size * n; c.canvas.height = size;
  PLACE_LAYERS.forEach((k, i) => {
    const { width, height, path } = icons[k], at = (i + 0.5) * size, half = size / 2, s = (size * 0.42) / Math.max(width, height);
    c.beginPath(); c.arc(at, half, size * 0.46, 0, 7); c.fillStyle = '#fff'; c.fill();
    c.beginPath(); c.arc(at, half, size * 0.4, 0, 7); c.fillStyle = TINT[k]; c.fill();
    c.save(); c.translate(at - (width * s) / 2, half - (height * s) / 2); c.scale(s, s); c.fillStyle = '#fff'; c.fill(new Path2D(path)); c.restore();
  });
  const texture = new DataTexture(new Uint8Array(c.getImageData(0, 0, size * n, size).data.buffer), size * n, size);
  texture.minFilter = texture.magFilter = LinearFilter; texture.needsUpdate = true;
  return { texture, sdf: false, rectOf: (id) => { const i = PLACE_LAYERS.indexOf(id as (typeof PLACE_LAYERS)[number]); return i < 0 ? null : [i / n, 0, 1 / n, 1]; } };
}

/** How the buildings are coloured, as a rule of the viewer: by category or by class, from their own attributes. */
function rule(mode: Mode, c: Palette, plain: boolean): DataRenderer {
  const [near, some, far, none] = c.ramp.map((x) => ({ color: light(x) }));
  const home = { color: light(c.use.home) };
  if (plain) return { type: 'simple', symbol: home };
  if (mode === 'density') return { type: 'class-breaks', field: 'density', breaks: [120, 180, 240], classes: [none, far, some, near], defaultSymbol: home };
  if (mode !== 'uses') return { type: 'class-breaks', field: mode, breaks: [5, 10, 15], classes: [near, some, far, none], defaultSymbol: home };
  return { type: 'unique-value', field: 'use', stops: [{ value: 'work', symbol: { color: light(c.use.work) } }, { value: 'public', symbol: { color: light(c.use.public) } }], defaultSymbol: home };
}
const HEAT = RAMP.map((hex) => rgb(hex).map((v) => v / 255) as unknown as Rgb);
/** The colour of a share from 0 to 1. */
function warm(t: number): Rgb {
  const at = Math.min(1, Math.max(0, t)) * (RAMP.length - 1), i = Math.min(RAMP.length - 2, Math.floor(at));
  return mix(rgb(RAMP[i]), rgb(RAMP[i + 1]), at - i);
}
/** How much of the buildings stays to be seen under a display. */
const BUILDINGS: Record<Display, number> = { heat: 1, columns: 0.12, dots: 0.35, bubbles: 0.45, areas: 0.3 };

/** A path moved to its right by some metres, so that two lines in one street lie side by side. */
const beside = (path: P[], by: number): P[] => path.map(([x, y], i) => {
  const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [x + ((b[1] - a[1]) / l) * by, y - ((b[0] - a[0]) / l) * by];
});
/** A path as dashes, in metres. */
function dashed(path: P[], on: number, off: number): P[][] {
  const out: P[][] = [];
  let left = on, drawing = true, now: P[] = [path[0]];
  for (let i = 1; i < path.length; i++) {
    let [x, y] = path[i - 1];
    const [tx, ty] = path[i];
    for (let rest = Math.hypot(tx - x, ty - y); rest > 0;) {
      const step = Math.min(rest, left);
      x += ((tx - x) * step) / rest; y += ((ty - y) * step) / rest;
      rest -= step; left -= step;
      if (drawing) now.push([x, y]);
      if (left <= 0) { if (drawing) out.push(now); drawing = !drawing; left = drawing ? on : off; now = [[x, y]]; }
    }
  }
  if (drawing && now.length > 1) out.push(now);
  return out;
}
const inside = ([x, y]: P, shape: P[]) => shape.reduce((is, [ax, ay], i) => { const [bx, by] = shape[(i + shape.length - 1) % shape.length]; return (ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !is : is; }, false);

/** What a mark on the map says when the pointer is on it. */
type Fact = { layer?: Layer; name?: string; district?: DistrictId; value?: number };
type Entry = { id: string; symbol: Symbol3D; icon?: string } & Fact;
type Pose = { target: Vector3; distance: number; pitch: number; bearing: number };
const screen = (c: Rgb): Rgb => c.map((v) => v / 255) as unknown as Rgb;
const RAD = Math.PI / 180;
const FOV = 36.87;
const REACH = 4200;
const ROUTES = ['picked', 'traffic', 'bike', 'bus', 'tram', 'casing', 'metro', 'ground-of'];

/** Pixels across: a stop is a ring, a vehicle a dot that fits into it, so that one that has arrived fills its stop. */
const RING: Record<Kind, number> = { metro: 16, tram: 13, bus: 11 }, DOT: Record<Kind, number> = { metro: 11.5, tram: 9, bus: 7.5 };
const FLEET = 160, TAIL = 9;
/** Metres: the side of a square of the phone map, and how far its colours run into each other. */
const SQUARE = 40, SOFT = 125;

export function openMap(box: HTMLElement, city: City, options: ViewOptions): CityView {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const viewer = new Viewer({
    container: box, headlessUi: true, commandLine: false, lights: false, environment: false, postprocessing: false, occlusion: false, background: null, selectionUndo: false, disablePasses: [],
    camera: { fov: FOV, near: 20, far: 30000, minDistance: 260, maxDistance: 6500 }, a11y: { label: options.title, skipLink: false },
  });
  const { scene, camera, renderer, controls } = viewer;
  const canvas = renderer.domElement;
  // Token colours stay what they are: no film curve.
  renderer.toneMapping = NoToneMapping;
  renderer.shadowMap.autoUpdate = false;
  // A city of a few kilometres needs no moving origin.
  viewer.rtc.retileThreshold = Infinity;
  viewer.geoFrame.setAnchor(ANCHOR, 15);
  const layersOf = new SceneLayerRenderer(scene, viewer.geoFrame);
  const heat = new SceneHeatmapSink(scene);
  const frame = () => viewer.invalidate('city');
  if (!still) layersOf.setTransitions({ durationMs: 350 }, frame);
  viewer.loop.addStage('before-render', () => { if (layersOf.tickFades()) frame(); });

  // A low sun from the south-west for the sides of the buildings and one shadow over the whole city.
  const sky = new HemisphereLight('#ffffff', '#b8c0cc', 1.9), sun = new DirectionalLight('#ffffff', 1.75);
  sun.position.set(-2300, 3300, 1700);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -3000, right: 3000, top: 3000, bottom: -3000, near: 100, far: 9000 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 1.5;
  scene.add(sky, sun);

  const facts = new Map<string, Map<string, Fact>>();
  const know = (layer: string, list: Entry[]) => { facts.set(layer, new Map(list.map((e) => [e.id, e]))); };
  const none = { points: [], lines: [], polygons: [] };
  let rank = 0;
  const order = new Map<string, number>();
  /** Draws a layer; layers lie on each other in the order they are first drawn. */
  function put(id: string, what: { points?: (Entry & { at: P[] })[]; lines?: (Entry & { paths: P[][] })[]; shapes?: (Entry & { shape: P[] })[] }, sizing?: LayerSizing, opacity = 1) {
    if (!order.has(id)) order.set(id, rank++);
    layersOf.setLayerOrder(id, order.get(id)!);
    know(id, [...(what.points ?? []), ...(what.lines ?? []), ...(what.shapes ?? [])]);
    layersOf.applyLayer(id, {
      ...none,
      points: (what.points ?? []).map((e) => ({ featureId: e.id, points: e.at.map(geo), symbol: e.symbol, icon: e.icon })),
      lines: (what.lines ?? []).map((e) => ({ featureId: e.id, lines: e.paths.map((p) => p.map(geo)), symbol: e.symbol })),
      polygons: (what.shapes ?? []).map((e) => ({ featureId: e.id, polygons: [[[...e.shape, e.shape[0]].map(geo)]], symbol: e.symbol })),
    }, project, opacity, sizing);
    if (!what.lines) return;
    // Lines lie in the same order as the areas; the routes over the buildings, so that one can be followed through the city.
    for (const o of scene.children) {
      if (o.userData.dataLayerId !== id) continue;
      const over = ROUTES.includes(id);
      o.renderOrder = 10 + order.get(id)! + (over ? 100 : 0);
      ((o as Mesh).material as Material).depthTest = !over;
    }
  }
  const PX: LayerSizing = { lineWidthUnits: 'pixels', sizeUnits: 'pixels' };

  const { data } = options;
  const density = new Map(city.districts.map((d) => [d.id, city.buildings.reduce((n, b) => n + (b.district === d.id ? b.people : 0), 0) / d.hectares]));
  const bank = (side: number): P[] => Array.from({ length: 201 }, (_, i) => { const x = -6000 + i * 60; return [x, riverAt(x) + side * RIVER]; });
  const river: P[] = [...bank(1), ...bank(-1).reverse()];
  const field: P[] = [[-9000, -9000], [9000, -9000], [9000, 9000], [-9000, 9000]];
  const shapes = city.buildings.map((b) => [[[...b.shape, b.shape[0]].map(geo)]]);
  let layers: Layer[] = [], show: Show | undefined, run: Run | undefined, signal: Signal | undefined, added: P[] = [], mode: Mode = 'uses', chosen: DistrictId | undefined, placing = false, open = false;

  function drawGround(c: Palette) {
    const flat = (id: string, list: P[][], colour: Rgb) => put(id, { shapes: list.map((shape, i) => ({ id: String(i), shape, symbol: { color: light(colour) } })) });
    flat('ground', [field], c.ground);
    flat('blocks', city.blocks, c.block);
    flat('parks', PARKS.map((k) => round(k.at, k.r, 36, 0.06)), c.park);
    flat('river', [river], c.water);
    flat('bridges', data.bridges, c.block);
    put('edges', { lines: data.bridges.map((b, i) => ({ id: String(i), paths: [[...b, b[0]]], symbol: { color: light(c.edge), size: 1 } })) }, PX);
    put('trees', { shapes: city.trees.map((t, i) => ({ id: String(i), shape: round(t.at, t.r, 6), symbol: { color: light(c.tree), height: t.height } })) });
    drawChosen(c);
  }
  function drawChosen(c: Palette) {
    const d = city.districts.find((x) => x.id === chosen);
    put('chosen', { lines: d ? [{ id: d.id, paths: [[...d.shape, d.shape[0]]], symbol: { color: light(c.primary), size: 4 } }] : [] }, PX);
  }
  function drawBuildings(c: Palette) {
    const by = rule(mode, c, Boolean(show ?? run ?? signal));
    know('buildings', []);
    if (!order.has('buildings')) { order.set('buildings', rank++); layersOf.setLayerOrder('buildings', order.get('buildings')!); }
    layersOf.applyLayer('buildings', {
      ...none, polygons: city.buildings.map((b, i) => {
        const f: Feature = { id: String(i), attributes: { use: b.use, school: b.school, density: density.get(b.district) ?? 0, metro: metroWith(b, added) }, geometry: { kind: 'none' } };
        return { featureId: f.id, polygons: shapes[i], symbol: { ...evaluateRenderer(by, f), height: b.height } };
      }),
    }, project, show ? BUILDINGS[show.as] : signal?.as === 'areas' ? 0.1 : 1);
    // Buildings that are only hinted at cast no shadow.
    layersOf.setLayerShadows('buildings', !show || show.as === 'heat' || show.as === 'areas');
  }
  /** The lines, stops and places of the city, once; afterwards they are only shown and hidden. */
  function drawData(c: Palette) {
    drawPicked(c);
    put('traffic', { lines: data.traffic.map((t, i) => ({ id: String(i), layer: 'traffic', paths: [t.path], symbol: { color: light(rgb(['#16a34a', '#f59e0b', '#dc2626'][t.load])), size: 5, opacity: 0.9 } })) }, PX);
    drawLines(c);
    drawMetro(c);
    for (const k of PLACE_LAYERS) {
      layersOf.setLayerIcons(k, atlas);
      put(k, { points: data.places.filter((p) => p.kind === k).map((p, i) => ({ id: String(i), layer: k, district: p.district, icon: k, at: [p.at], symbol: { color: [1, 1, 1], size: wide() ? 26 : 21 } })) }, PX);
    }
  }
  /** Under moving vehicles the lines are pale; the one that is looked at less so, and the others more. */
  const strength = (id: string) => (!run ? 1 : run.line === undefined ? 0.45 : run.day.lines[run.line].id === id ? 0.65 : 0.16);
  function drawLines(c: Palette) {
    for (const k of ['bike', 'bus', 'tram'] as const) {
      const of = data.lines.filter((l) => l.kind === k);
      put(k, { lines: of.map((l, i) => ({ id: String(i), layer: k, name: l.name, paths: k === 'bike' ? dashed(beside(l.path, -7), 24, 14) : [k === 'bus' && !run ? beside(l.path, 6) : l.path], symbol: { color: light(rgb(TINT[k])), size: k === 'tram' ? 4 : 3, opacity: strength(l.name) } })) }, PX);
      if (k === 'bike') continue;
      put(`${k}-stops`, { points: of.map((l, i) => ({ id: String(i), layer: k, name: l.name, at: l.stops, symbol: { color: run ? screen(c.base) : [1, 1, 1], size: run ? RING[k] : k === 'tram' ? 10 : 8, opacity: run?.line === undefined || run.day.lines[run.line].id === l.name ? 1 : 0.35 } })) }, PX);
      layersOf.setLayerStroke(`${k}-stops`, { color: screen(rgb(TINT[k])), width: 2 });
    }
  }
  /** The line that is looked at, as a wide band under all of them. */
  function drawPicked(c: Palette) {
    const path = run?.line === undefined ? undefined : run.day.lines[run.line].ways[0].path;
    put('picked', { lines: path ? [{ id: 'picked', paths: [path], symbol: { color: light(c.primary), size: 12, opacity: 0.28 } }] : [] }, PX);
  }
  function drawMetro(c: Palette) {
    const path = (size: number, colour: (id: 'a' | 'b') => Rgb) => LINES.map((l, i) => ({ id: l.id, layer: 'metro' as const, name: `M${i + 1}`, paths: [l.stops], symbol: { color: light(colour(l.id)), size, opacity: strength(`M${i + 1}`) } }));
    put('casing', { lines: path(9, () => c.base) }, PX);
    put('metro', { lines: path(5, (id) => c.line[id]) }, PX);
    put('stations', { points: STATIONS.map((at, i) => ({ id: String(i), layer: 'metro', at: [at], symbol: { color: screen(c.base), size: run ? RING.metro : 12 } })) }, PX);
    layersOf.setLayerStroke('stations', { color: screen(token('text-primary')), width: 2.5 });
  }
  function showLayers() {
    const see = (id: string, on: boolean) => layersOf.setLayerVisible(id, on);
    for (const k of ['traffic', 'bike', 'bus', 'tram', 'metro', ...PLACE_LAYERS] as Layer[]) see(k, layers.includes(k));
    see('bus-stops', layers.includes('bus')); see('tram-stops', layers.includes('tram'));
    see('casing', layers.includes('metro')); see('stations', layers.includes('metro'));
    frame();
  }

  let turnOf = 0;
  /** The measure on the map in its display: only the shapes that are shown are made. */
  async function showData() {
    const mine = ++turnOf;
    drawBuildings(colours());
    for (const id of ['areas', 'edging', 'columns', 'dots', 'bubbles']) if (layersOf.hasLayer(id)) layersOf.removeLayer(id);
    if (show?.as !== 'heat') heat.removeLayer('heat');
    renderer.shadowMap.needsUpdate = true;
    frame();
    if (!show) return;
    const { measure, as } = show;
    if (as === 'heat') {
      // The strongest few in a hundred do not hide the rest.
      const top = city.buildings.map((b) => valueOf(b, measure)).sort((a, b) => b - a)[Math.round(city.buildings.length * 0.04)];
      const points = await collectPoints(city.buildings.map((b, i): Feature => ({ id: String(i), attributes: { t: Math.min(1.6, (valueOf(b, measure) / top) ** 1.3) }, geometry: { kind: 'point', points: [geo(b.at)] } })), ['t']);
      if (mine !== turnOf) return;
      const kde = blurKde(binForKde(points, 52, 't'), 52);
      heat.apply('heat', kde.grid, colorizeDensity(kde, { type: 'heatmap', radiusPixels: 1, colors: HEAT, threshold: 0.05, intensity: 1.15 }), project, 0.84);
      // Over the buildings, as a sheet of colour: their height stays to be read through it.
      const sheet = scene.getObjectByName('kui-heatmap:heat') as Mesh<never, MeshBasicMaterial>;
      sheet.material.depthTest = false; sheet.renderOrder = 200;
      frame();
      return;
    }
    if (as === 'dots') put('dots', { points: [{ id: 'dots', at: dots(city, measure), symbol: { color: screen(rgb(RAMP[4])), size: 5, opacity: 0.9 } }] }, { sizeUnits: 'meters', minPixels: 2.6, maxPixels: 9 });
    if (as === 'columns' || as === 'bubbles') {
      const list = cells(city, measure, as === 'columns' ? COLUMN : BUBBLE), top = Math.max(...list.map((x) => x.value));
      if (as === 'columns') put(as, { shapes: list.map((x, i) => ({ id: String(i), value: x.value, shape: x.shape, symbol: { color: light(warm(x.value / top)), height: 6 + (330 * x.value) / top } })) });
      else {
        put(as, { points: list.map((x, i) => ({ id: String(i), value: x.value, at: [x.at], symbol: { color: screen(warm(x.value / top)), size: 280 * Math.sqrt(x.value / top), opacity: 0.72 } })) }, { sizeUnits: 'meters' });
        layersOf.setLayerStroke(as, { color: [1, 1, 1], width: 1 });
      }
    }
    if (as === 'areas') {
      const each = perHectare(city, measure), top = Math.max(...Object.values(each));
      put('areas', { shapes: city.districts.map((d) => ({ id: d.id, district: d.id, value: each[d.id], shape: d.shape, symbol: { color: light(warm(each[d.id] / top)), opacity: 0.7 } })) });
      put('edging', { lines: city.districts.map((d) => ({ id: d.id, paths: [[...d.shape, d.shape[0]]], symbol: { color: [1, 1, 1], size: 1.5 } })) }, PX);
    }
    renderer.shadowMap.needsUpdate = true;
    frame();
  }

  // What stands on the map as HTML: the names of the districts and the visitor's own stations.
  const mark = (at: P, className: string, text?: string, press?: () => void) => {
    const el = document.createElement(press ? 'button' : 'span');
    el.className = className;
    if (text) el.textContent = text;
    if (press) { (el as HTMLButtonElement).type = 'button'; el.addEventListener('click', (e) => { e.stopPropagation(); press(); }); } else el.setAttribute('aria-hidden', 'true');
    const object = new CSS2DObject(el);
    object.position.copy(to3(at));
    if (press) object.center.set(0.5, 1);
    scene.add(object);
    return { el, object };
  };
  const names = new Map(city.districts.map((d) => [d.id, mark(d.at, 'city-name', options.names[d.id], () => { if (!placing) options.onDistrict(d.id); }).el]));
  /** While the time runs a press is for what lies on the map; the names only say where that is. */
  const nameless = () => names.forEach((el) => { (el as HTMLButtonElement).disabled = Boolean(run ?? signal); });
  let own: Object3D[] = [];
  const tip = document.createElement('span');
  tip.className = 'city-tip'; tip.hidden = true; tip.setAttribute('role', 'status');
  box.append(tip);
  const onScreen = (at: Vector3) => { const p = at.clone().project(camera); return { x: ((p.x + 1) / 2) * box.clientWidth, y: ((1 - p.y) / 2) * box.clientHeight }; };
  /** Names never cover each other: the chosen district first, then in the order of the list. */
  const spread = () => {
    const kept: { x: number; y: number; w: number }[] = [];
    [...city.districts].sort((a, b) => Number(b.id === chosen) - Number(a.id === chosen)).forEach((d) => {
      const el = names.get(d.id)!;
      const at = onScreen(to3(d.at)), w = el.offsetWidth;
      const free = kept.every((k) => Math.abs(k.x - at.x) > (k.w + w) / 2 + 4 || Math.abs(k.y - at.y) > 28);
      el.style.visibility = free ? '' : 'hidden';
      if (free) kept.push({ x: at.x, y: at.y, w });
    });
  };

  // The vehicles: dots, each with a tail over the way it came. Tails lie over the lines, dots over the stops too.
  const moving = (n: number, size: number) => new BufferAttribute(new Float32Array(n * size), size).setUsage(DynamicDrawUsage);
  const dotAt = moving(FLEET + 1, 3), dotIn = moving(FLEET + 1, 3), dotOf = moving(FLEET + 1, 1), dotHole = moving(FLEET + 1, 1);
  const spots = new Points(new BufferGeometry().setAttribute('position', dotAt).setAttribute('tone', dotIn).setAttribute('across', dotOf).setAttribute('hole', dotHole), new ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, uniforms: { dpr: { value: 1 } },
    vertexShader: 'attribute vec3 tone; attribute float across; attribute float hole; uniform float dpr; varying vec3 vTone; varying float vSize; varying float vHole; void main() { vTone = tone; vHole = hole * dpr; vSize = across * dpr + 2.0; gl_PointSize = vSize; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec3 vTone; varying float vSize; varying float vHole; void main() { float edge = (0.5 - length(gl_PointCoord - 0.5)) * vSize; float a = clamp(edge, 0.0, 1.0); if (vHole > 0.0) a *= clamp(vHole + 1.0 - edge, 0.0, 1.0); if (a <= 0.0) discard; gl_FragColor = vec4(vTone, a); }',
  }));
  const tailAt = moving(FLEET * TAIL * 2, 3), tailIn = moving(FLEET * TAIL * 2, 4);
  const tails = new Mesh(new BufferGeometry().setAttribute('position', tailAt).setAttribute('color', tailIn), new MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, vertexColors: true, side: DoubleSide }));
  tails.geometry.setIndex(Array.from({ length: FLEET }, (_, v) => Array.from({ length: TAIL - 1 }, (_x, k) => { const a = (v * TAIL + k) * 2; return [a, a + 1, a + 2, a + 1, a + 3, a + 2]; })).flat(2));
  const wheels = [tails, spots];
  // The viewer draws its points at 500.
  wheels.forEach((o, i) => { o.frustumCulled = false; o.visible = false; o.renderOrder = i ? 510 : 150; scene.add(o); });
  const halts = roadsOf(data).flatMap((r) => r.stops.map((at, stop) => ({ line: r.id, kind: r.kind, stop, at })));
  let fleet: Vehicle[] = [], over: number | undefined, beat = 0;
  let paint: { ground: Rgb; text: Rgb; lines: Record<string, Rgb>; states: Rgb[] };
  const mixPaint = (c: Palette) => { paint = { ground: c.ground, text: token('text-primary'), lines: { M1: c.line.a, M2: c.line.b, tram: rgb(TINT.tram), bus: rgb(TINT.bus) }, states: STATES.map(rgb) }; };
  /** Metres that one pixel covers in the middle of the map. */
  const grain = () => (camera.position.distanceTo(controls.target) * 2 * Math.tan((FOV / 2) * RAD)) / Math.max(1, box.clientHeight);
  const tintOf = (v: Vehicle): Rgb => {
    const { kind, id } = run!.day.lines[v.line], tint = run!.tint;
    const c = tint === 'line' ? paint.lines[kind === 'metro' ? id : kind] : paint.states[tint === 'full' ? fullness(v.full) : lateness(v.late)];
    return run!.line === undefined || run!.line === v.line ? c : mix(c, paint.ground, 0.72);
  };
  function drive() {
    if (!run) return;
    const { day, clock } = run, minute = timeAt(clock, performance.now()), metre = grain();
    fleet = vehicles(day, minute).slice(0, FLEET);
    // The line that is looked at on top.
    if (run.line !== undefined) fleet.sort((a, b) => Number(a.line === run!.line) - Number(b.line === run!.line));
    tailIn.array.fill(0);
    fleet.forEach((v, n) => {
      const { kind, ways } = day.lines[v.line], tone = tintOf(v), colour = light(tone), quiet = run!.line !== undefined && run!.line !== v.line;
      dotAt.setXYZ(n, v.at[0], 1, -v.at[1]); dotIn.setXYZ(n, ...screen(tone)); dotOf.setX(n, DOT[kind]); dotHole.setX(n, 0);
      for (let k = 0; k < TAIL; k++) {
        // Further back in time, so what stands has no tail; on the first metres of the way it is short.
        const far = k ? farAt(day, day.trips[v.trip], minute - k * 0.13) ?? 0 : v.far, { at: [x, y], to: [dx, dy] } = pointAt(ways[v.way], far), w = DOT[kind] * 0.42 * metre * (1 - k / TAIL);
        const i = (n * TAIL + k) * 2, fade = (quiet ? 0.1 : 0.6) * (1 - k / (TAIL - 1));
        tailAt.setXYZ(i, x + dy * w, 1, -(y - dx * w)); tailAt.setXYZ(i + 1, x - dy * w, 1, -(y + dx * w));
        tailIn.setXYZW(i, ...colour, fade); tailIn.setXYZW(i + 1, ...colour, fade);
      }
    });
    // A ring around the vehicle or the stop that is looked at.
    const aimed = run.trip === undefined ? undefined : fleet.find((v) => v.trip === run!.trip);
    const halt = run.stop === undefined || run.line === undefined ? undefined : halts.find((h) => h.line === day.lines[run!.line!].id && h.stop === run!.stop);
    const marked = aimed?.at ?? halt?.at;
    if (marked) { const n = fleet.length; dotAt.setXYZ(n, marked[0], 1, -marked[1]); dotIn.setXYZ(n, ...screen(paint.text)); dotOf.setX(n, (halt ? RING[halt.kind] : DOT[day.lines[aimed!.line].kind]) + 11); dotHole.setX(n, 2.5); }
    (spots.material as ShaderMaterial).uniforms.dpr.value = renderer.getPixelRatio();
    spots.geometry.setDrawRange(0, fleet.length + (marked ? 1 : 0));
    tails.geometry.setDrawRange(0, fleet.length * (TAIL - 1) * 6);
    for (const a of [dotAt, dotIn, dotOf, dotHole, tailAt, tailIn]) a.needsUpdate = true;
    if (over !== undefined) follow();
    frame();
  }
  let grid: Squares | undefined, brightest = 0, painted = 0;
  /** The phones at this minute: every mast's count over its own ground, softened; the same colours at every hour. */
  function glow() {
    if (!signal) return;
    const { phones, clock, as } = signal, counts = countsAt(phones, timeAt(clock, performance.now()));
    painted = performance.now();
    if (as === 'areas') {
      heat.removeLayer('phones');
      const top = topDensity(phones);
      put('grounds', { shapes: phones.masts.map((m, i) => ({ id: String(i), shape: m.shape, symbol: { color: light(warm(counts[i] / m.hectares / top)), opacity: 0.88 } })) });
    } else {
      if (layersOf.hasLayer('grounds')) layersOf.removeLayer('grounds');
      const s = (grid ??= squares(phones, SQUARE, 480));
      const soft = (n: number[]) => blurKde({ width: s.width, height: s.height, minX: s.minX, minY: s.minY, texel: SQUARE, binned: spreadOf(s, n), totalWeight: 0 }, SOFT);
      if (!brightest) for (let q = 0; q < QUARTERS; q += 4) brightest = Math.max(brightest, soft(phones.counts[q]).peak);
      const kde = soft(counts);
      heat.apply('phones', kde.grid, colorizeDensity({ ...kde, peak: brightest }, { type: 'heatmap', radiusPixels: 1, colors: HEAT, threshold: 0.03, intensity: 1.05 }), project, 0.78);
      const sheet = scene.getObjectByName('kui-heatmap:phones') as Mesh<never, MeshBasicMaterial>;
      sheet.material.depthTest = false; sheet.renderOrder = 200;
    }
    if (said?.signal) said.signal();
    frame();
  }
  /** The ground of the mast that is looked at. */
  function drawMast(c: Palette) {
    const m = signal?.mast === undefined ? undefined : signal.phones.masts[signal.mast];
    put('ground-of', { lines: m ? [{ id: 'mast', paths: [[...m.shape, m.shape[0]]], symbol: { color: light(c.dark ? [255, 255, 255] : token('text-primary')), size: 3 } }] : [] }, PX);
    for (const o of scene.children) if (o.userData.dataLayerId === 'ground-of') o.renderOrder = 210;
  }
  const roll = () => {
    if (run) drive(); else if (signal && performance.now() - painted > (signal.as === 'heat' ? 90 : 280)) glow();
    beat = (run ?? signal)?.clock.rate ? requestAnimationFrame(roll) : 0;
  };
  type Spot = { x: number; y: number };
  /** The vehicle or the stop nearest to a point of the screen, if one is there. */
  const near = (at: Spot, within: number): { v?: Vehicle; h?: Halt & { at: P } } => {
    let best: { v?: Vehicle; h?: Halt & { at: P } } = {}, least = within;
    const off = (p: P) => { const s = onScreen(to3(p)); return Math.hypot(s.x - at.x, s.y - at.y); };
    for (const v of fleet) { const d = off(v.at) - (run?.line === v.line ? 5 : 2); if (d < least) { least = d; best = { v }; } }
    if (signal || show) return best;
    for (const h of halts) { if (!layers.includes(h.kind)) continue; const d = off(h.at) + (run?.line !== undefined && run.day.lines[run.line].id !== h.line ? 2 : 0); if (d < least) { least = d; best = { h }; } }
    return best;
  };
  let written = '';
  /** The small card at a point of the map. */
  const hang = (say: Say, at: Spot) => {
    const text = JSON.stringify(say);
    if (text !== written) {
      written = text;
      const row = (tag: string, words: string) => { const el = document.createElement(tag); el.textContent = words; return el; };
      tip.replaceChildren(row('strong', say.title), ...(say.lines ?? []).map((l) => row('span', l)), ...(say.press ? [row('em', say.press)] : []));
    }
    tip.hidden = false;
    // It stays clear of the buttons on the right.
    const half = tip.offsetWidth / 2 + 4, high = tip.offsetHeight + 16, below = at.y < high;
    tip.style.translate = `${Math.max(half, Math.min(box.clientWidth - half - 52, at.x))}px ${below ? at.y + high + 16 : at.y}px`;
  };
  /** What is said now, to say it again when the time has moved on. */
  let said: { signal?: () => void } | undefined;
  const hush = () => { tip.hidden = true; over = undefined; said = undefined; };
  /** What is said of a vehicle goes with it. */
  function follow() {
    const v = fleet.find((x) => x.trip === over);
    if (!v || !run) { hush(); return; }
    hang(options.sayVehicle(v, run.day, timeAt(run.clock, performance.now())), onScreen(to3(v.at)));
  }

  // The camera: a map is dragged with the first button or one finger, and turned with the second or two.
  const wide = () => box.clientWidth > 620;
  controls.mouseButtons = { LEFT: MOUSE.PAN, MIDDLE: MOUSE.DOLLY, RIGHT: MOUSE.ROTATE };
  controls.touches = { ONE: TOUCH.PAN, TWO: TOUCH.DOLLY_ROTATE };
  controls.screenSpacePanning = false; controls.zoomToCursor = true;
  // OrbitControls moves a tilted map only part of the way up and down; divided by the tilt, the ground stays under the pointer.
  const inner = controls as unknown as { _panUp(distance: number, matrix: Matrix4): void }, panUp = inner._panUp;
  inner._panUp = (distance, matrix) => panUp.call(controls, distance / Math.cos(Math.min(controls.getPolarAngle(), 72 * RAD)), matrix);
  controls.minPolarAngle = 0.02; controls.maxPolarAngle = 72 * RAD;
  /** The whole city in the frame, whatever its shape. */
  const home = (): Pose => {
    const zoom = Math.min(Math.log2(box.clientWidth / 1000) + 14.45, Math.log2(box.clientHeight / 667) + 14.55) + (wide() ? 0 : 0.35);
    return { target: to3(wide() ? [60, 20] : [40, 60]), distance: (box.clientHeight * 1.5 * 78271.5) / 2 ** zoom, pitch: wide() ? 56 : 48, bearing: -22 };
  };
  const pose = (): Pose => {
    const d = camera.position.clone().sub(controls.target);
    return { target: controls.target.clone(), distance: d.length(), pitch: Math.acos(d.y / d.length()) / RAD, bearing: Math.atan2(-d.x, d.z) / RAD };
  };
  const stand = ({ target, distance, pitch, bearing }: Pose) => {
    const flat = Math.sin(pitch * RAD) * distance;
    controls.target.copy(target);
    camera.position.set(target.x - Math.sin(bearing * RAD) * flat, target.y + Math.cos(pitch * RAD) * distance, target.z + Math.cos(bearing * RAD) * flat);
    controls.update(); frame();
  };
  let flight = 0, aim: Pose | undefined, untouched = true;
  /** Flies there; a second press during a flight starts from where the first one was going. */
  const go = (to: Partial<Pose>, ms = 900) => {
    untouched = false;
    cancelAnimationFrame(flight);
    const from = pose(), end = { ...(aim ?? from), ...to }, began = performance.now();
    end.distance = Math.min(controls.maxDistance, Math.max(controls.minDistance, end.distance));
    const turn = ((((end.bearing - from.bearing) % 360) + 540) % 360) - 180;
    aim = end;
    const step = () => {
      const t = still ? 1 : Math.min(1, (performance.now() - began) / ms), k = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
      stand({ target: from.target.clone().lerp(end.target, k), distance: from.distance * (end.distance / from.distance) ** k, pitch: from.pitch + (end.pitch - from.pitch) * k, bearing: from.bearing + turn * k });
      if (t < 1) flight = requestAnimationFrame(step); else aim = undefined;
    };
    step();
  };
  const stop = () => { cancelAnimationFrame(flight); aim = undefined; };
  const take = () => { untouched = false; stop(); };
  controls.addEventListener('change', () => {
    const t = controls.target, x = Math.max(-REACH, Math.min(REACH, t.x)) - t.x, z = Math.max(-REACH, Math.min(REACH, t.z)) - t.z;
    if (x || z) { t.x += x; t.z += z; camera.position.x += x; camera.position.z += z; }
    spread();
    // While they stand, a nearer or farther look still changes their size.
    if (run && !beat) drive();
    if (over === undefined) hush();
  });

  const ray = new Raycaster(), ground = new Plane(new Vector3(0, 1, 0), 0);
  ray.params.Line2 = { threshold: 8 };
  const cast = (e: MouseEvent) => {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera);
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const groundAt = (): P | undefined => { const p = ray.ray.intersectPlane(ground, new Vector3()); return p ? [p.x, -p.z] : undefined; };
  /** The mark under the pointer in the layers named, the last one named first. */
  const find = (ids: string[]) => {
    const meshes = scene.children.filter((o) => o.visible && ids.includes(o.userData.dataLayerId as string));
    const hits = ray.intersectObjects(meshes, false).map((h) => dataLayerRegistry.resolve(h)).filter((h) => h !== null);
    return hits.sort((a, b) => ids.indexOf(b.layerId) - ids.indexOf(a.layerId))[0];
  };
  /** Says what is at this point and gives what a press on it opens; nothing when nothing is there. */
  function tell(at: Spot, within: number): (() => void) | undefined {
    hush();
    if (signal) {
      const spot = groundAt();
      if (!spot || Math.hypot(spot[0] / RX, spot[1] / RY) > 1) return undefined;
      const mast = mastAt(signal.phones.masts, spot);
      const say = () => hang(options.sayMast(mast, signal!.phones, timeAt(signal!.clock, performance.now())), at);
      say(); said = { signal: say };
      return () => options.onMast(mast);
    }
    const { v, h } = near(at, within);
    if (v) { over = v.trip; follow(); const pick = { line: run!.day.lines[v.line].id, trip: v.trip }; return () => options.onPick(pick); }
    if (h) { hang(options.sayStop(h, run && { day: run.day, minute: timeAt(run.clock, performance.now()) }), onScreen(to3(h.at))); return () => options.onPick({ line: h.line, stop: h.stop }); }
    const on = show && show.as !== 'heat' && show.as !== 'dots' ? [show.as as string] : [];
    on.push(...(['traffic', 'bike', 'bus', 'tram', 'metro', ...PLACE_LAYERS] as Layer[]).filter((id) => layers.includes(id)));
    const hit = on.length ? find(on) : undefined, fact = hit && facts.get(hit.layerId)?.get(hit.featureId);
    if (!fact) return undefined;
    if (show && fact.value !== undefined) { hang(options.sayValue(fact.value, show, fact.district), at); return undefined; }
    const layer = fact.layer!, index = Number(hit.featureId);
    hang(options.say({ layer, name: fact.name, district: fact.district, index }), at);
    if (layer === 'mast') return () => options.onMast(index);
    if (fact.district) return () => options.onDistrict(fact.district!);
    return layer === 'traffic' || layer === 'bike' ? () => {} : () => options.onPick({ line: fact.name! });
  }
  const districtAt = (): DistrictId | undefined => {
    const hit = find(['buildings']);
    if (hit) return city.buildings[Number(hit.featureId)]?.district;
    const at = groundAt();
    return at && city.districts.find((d) => inside(at, d.shape))?.id;
  };
  let down: { x: number; y: number } | undefined, moved = 0;
  const onDown = (e: PointerEvent) => { down = { x: e.clientX, y: e.clientY }; take(); };
  const onMove = (e: PointerEvent) => {
    if (e.buttons || e.pointerType === 'touch') { if (e.buttons) hush(); return; }
    cancelAnimationFrame(moved);
    moved = requestAnimationFrame(() => {
      const at = cast(e);
      if (placing) { canvas.style.cursor = 'crosshair'; return; }
      const press = tell(at, 11);
      canvas.style.cursor = press || (!run && !signal && districtAt()) ? 'pointer' : '';
    });
  };
  const onClick = (e: MouseEvent) => {
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return;
    const at = cast(e);
    if (placing) { const spot = groundAt(); if (spot) options.onPlace(spot); return; }
    const finger = (e as PointerEvent).pointerType === 'touch', press = tell(at, finger ? 24 : 14);
    // A finger does not hover: what it pressed is said beside the map.
    if (finger) hush();
    if (press) { press(); return; }
    if (run) { options.onPick(undefined); return; }
    if (signal) { options.onMast(undefined); return; }
    const id = districtAt();
    if (id) options.onDistrict(id);
  };
  const onLeave = () => { cancelAnimationFrame(moved); hush(); };
  canvas.addEventListener('pointerdown', onDown); canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerleave', onLeave); canvas.addEventListener('click', onClick); canvas.addEventListener('wheel', take, { passive: true });

  const atlas = signs(options.icons);
  function dress() {
    const c = colours();
    scene.background = null;
    renderer.setClearColor(css(c.ground), 1);
    sky.intensity = c.dark ? 2.1 : 1.9; sun.intensity = c.dark ? 1.5 : 1.75;
    drawGround(c);
    // Coloured ground lies under the buildings: drawn after them it would be missing behind the faint ones.
    for (const id of ['areas', 'edging', 'grounds']) if (!order.has(id)) order.set(id, rank++);
    drawBuildings(c);
    if (order.has('metro')) { drawMetro(c); drawPicked(c); drawLines(c); drawMast(c); } else drawData(c);
    mixPaint(c);
    showLayers(); drive();
    options.onColours();
  }
  // The page around the frame changes the class and the tokens on this document's root.
  const watch = new MutationObserver(dress);
  dress();
  watch.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style'] });
  stand(home());
  renderer.shadowMap.needsUpdate = true;
  const off = viewer.loop.addStage('after-render', () => { off(); if (open) return; open = true; spread(); queueMicrotask(options.onReady); });
  // The first size and every later one: the whole city stays in the frame until the visitor moves it.
  const sized = new ResizeObserver(() => {
    layersOf.onResize(box.clientWidth, box.clientHeight);
    if (untouched) { stop(); stand(home()); } else spread();
  });
  sized.observe(box);

  return {
    setMode(next) { mode = next; drawBuildings(colours()); options.onColours(); frame(); },
    setLayers(next) { layers = next; hush(); showLayers(); },
    setShow(next) { show = next; hush(); void showData(); },
    setTransit(next) {
      const turned = Boolean(next) !== Boolean(run), picked = next?.line !== run?.line;
      run = next;
      cancelAnimationFrame(beat); beat = 0;
      nameless();
      for (const o of wheels) o.visible = Boolean(run);
      if (!run) { fleet = []; hush(); }
      if (turned) drawBuildings(colours());
      if (turned || picked) { const c = colours(); drawPicked(c); drawLines(c); drawMetro(c); showLayers(); }
      if (run ?? signal) roll(); else frame();
    },
    setSignal(next) {
      const turned = next?.as !== signal?.as;
      signal = next;
      nameless();
      cancelAnimationFrame(beat); beat = 0;
      if (!signal) { heat.removeLayer('phones'); if (layersOf.hasLayer('grounds')) layersOf.removeLayer('grounds'); hush(); }
      if (turned) { drawBuildings(colours()); renderer.shadowMap.needsUpdate = true; }
      drawMast(colours());
      if (signal) glow();
      if (run ?? signal) roll(); else frame();
    },
    setPlacing(on) { placing = on; hush(); canvas.style.cursor = on ? 'crosshair' : ''; },
    setStations(next) {
      added = next;
      own.forEach((o) => scene.remove(o));
      own = next.map((at) => mark(at, 'city-stop--own').object);
      drawBuildings(colours()); frame();
    },
    choose(id) {
      chosen = id;
      names.forEach((el, key) => el.setAttribute('aria-pressed', String(key === id)));
      drawChosen(colours()); spread(); frame();
      const at = city.districts.find((d) => d.id === id)?.at;
      if (at) go({ target: to3(at), distance: Math.min(pose().distance, home().distance / Math.SQRT2) });
    },
    look(at) { go({ target: to3(at), distance: Math.min(pose().distance, home().distance / 1.32) }); },
    home() { go(home()); untouched = true; },
    zoom(by) { go({ distance: (aim ?? pose()).distance / 2 ** by }, 300); },
    turn(by) { go({ bearing: (aim ?? pose()).bearing + by }, 500); },
    close() {
      run = undefined; signal = undefined; cancelAnimationFrame(beat); stop(); cancelAnimationFrame(moved); watch.disconnect(); sized.disconnect(); probe.remove(); tip.remove();
      canvas.removeEventListener('pointerdown', onDown); canvas.removeEventListener('pointermove', onMove); canvas.removeEventListener('pointerleave', onLeave); canvas.removeEventListener('click', onClick); canvas.removeEventListener('wheel', take);
      for (const o of wheels) { scene.remove(o); o.geometry.dispose(); (o.material as Material).dispose(); }
      layersOf.dispose(); heat.dispose(); atlas.texture.dispose();
      void viewer.dispose();
    },
  };
}

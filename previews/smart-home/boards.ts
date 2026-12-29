// The five boards of the preview, as a person would lay them out, and what the browser keeps of them.

import { importBoard, type BoardDocument, type BoardPlacement } from '@/modules/app/WidgetKit/settings/board';
import type { BuiltinKindSpec } from '@/modules/app/WidgetKit/kind';
import { W, type Lang } from './words';

export const BOARD_IDS = ['home', 'rooms', 'lights', 'energy', 'safety'] as const;
export type BoardId = (typeof BOARD_IDS)[number];

const OK = 'var(--success)';
const WARN = 'var(--warning)';
const BAD = 'var(--error)';
const SUN = 'var(--chart-4)';
const HOUSE = 'var(--chart-1)';

const P = (id: string, type: string, title: string, x: number, y: number, w: number, h: number, binding: Record<string, string>, settings: Record<string, unknown> = {}): BoardPlacement =>
  // On a phone a number card needs more height than its three rows, or the kit draws its label too small to read.
  ({ id, type, title, x, y, w, h, binding, settings: type === 'stat.value' ? { ...settings, $card: { mobileHeight: 156 } } : settings });

export function sampleBoards(lang: Lang): Record<BoardId, BoardDocument> {
  const { cards: c, boards: names, columns, words } = W[lang];
  const board = (id: BoardId, placements: BoardPlacement[]): BoardDocument =>
    ({ format: 'widgetkit.board', version: 1, templates: {}, board: { title: names[id], settings: {} }, placements });
  const kw = { $format: { unit: 'kW', decimals: 1 } };
  const washer = (id: string, x: number, y: number, w: number, h: number) => P(id, 'state', c.washer, x, y, w, h, { value: 'washer.state' }, {
    layout: 'big', showSince: false,
    states: [
      { match: 'waiting', label: c.washerWaits, color: WARN, icon: 'fas fa-cloud-sun' },
      { match: 'running', label: c.running, color: OK, icon: 'fas fa-rotate', pulse: true },
      { match: 'paused', label: c.paused, color: BAD, icon: 'fas fa-pause' },
      { match: 'done', label: c.done, color: OK, icon: 'fas fa-check' },
    ],
  });
  const leak = (id: string, x: number, y: number, w: number, h: number) => P(id, 'state', c.leak, x, y, w, h, { value: 'water.leak' }, {
    layout: 'big', showSince: false,
    states: [{ match: 'dry', label: c.dry, color: OK, icon: 'fas fa-circle-check' }, { match: 'wet', label: c.wet, color: BAD, icon: 'fas fa-droplet', pulse: true }],
  });
  const power = (y: number, w: number, h: number) => P('power', 'chart.area', c.power, 0, y, w, h, { series: 'series.power' }, {
    series: [{ key: W[lang].names.solar, color: SUN }, { key: W[lang].names.house, color: HOUSE }], stacked: false, fill: 'soft', legendValues: ['latest'], ...kw,
  });
  const battery = (x: number, y: number, w: number, h: number) => P('battery', 'gauge', c.battery, x, y, w, h, { value: 'battery.soc' }, {
    layout: 'donut', label: c.charge, $format: { unit: '%', decimals: 0 }, ranges: [{ to: 20, color: BAD }, { from: 20, to: 40, color: WARN }, { from: 40, color: OK }],
  });
  const feed = (x: number, y: number, w: number, h: number) => P('events', 'data.feed', c.events, x, y, w, h, { events: 'table.events' }, { layout: 'timeline', maxItems: 12, timeDisplay: 'time' });
  const setpoint = (id: string, title: string, x: number, y: number) => P(`t-${id}`, 'control.setpoint', title, x, y, 4, 4, { value: `target.${id}` }, {
    layout: 'stepper', label: c.wanted, min: 15, max: 26, step: 0.5, $format: { unit: '°C', decimals: 1 },
  });
  const light = (id: string, title: string, x: number, y: number, w = 4) => P(`l-${id}`, 'control.slider', title, x, y, w, 3, { value: `light.${id}` }, {
    label: c.brightness, startIcon: 'fas fa-lightbulb', mainColor: SUN, step: 5, $format: { unit: '%' },
  });
  const curtain = (id: string, title: string, x: number, y: number, w = 4) => P(`c-${id}`, 'control.slider', title, x, y, w, 3, { value: `curtain.${id}` }, {
    label: c.curtain, step: 10, $format: { unit: '%' },
  });
  const button = (id: string, title: string, run: string, label: string, icon: string, x: number, y: number, w: number, h: number, more: Record<string, unknown> = {}) =>
    P(id, 'control.button', title, x, y, w, h, { run }, { label, icon, fullWidth: true, ...more });

  return {
    home: board('home', [
      P('state', 'state', c.house, 0, 0, 3, 3, { value: 'house.state' }, {
        layout: 'big', showSince: false,
        states: [{ match: 'fine', label: c.fine, color: OK, icon: 'fas fa-circle-check' }, { match: 'alarm', label: c.alarm, color: BAD, icon: 'fas fa-triangle-exclamation', pulse: true }],
      }),
      P('solar', 'stat.value', c.solar, 3, 0, 3, 3, { value: 'power.solar' }, { layout: 'inline', label: c.nowFrom, icon: 'fas fa-solar-panel', iconColor: SUN, ...kw }),
      P('use', 'stat.value', c.use, 6, 0, 3, 3, { value: 'power.house' }, { layout: 'inline', label: c.nowIn, icon: 'fas fa-bolt', iconColor: HOUSE, ...kw }),
      washer('washer', 9, 0, 3, 3),
      power(3, 8, 7),
      battery(8, 3, 4, 7),
      light('living', c.living, 0, 10),
      button('evening', c.scenes, 'run.evening', c.evening, 'fas fa-moon', 4, 10, 2, 3),
      button('off', c.lightsOn, 'run.allOff', c.allOff, 'fas fa-power-off', 6, 10, 2, 3, { appearance: 'outlined' }),
      setpoint('living', c.living, 0, 13),
      P('outside', 'stat.value', c.outside, 4, 13, 4, 4, { value: 'outside.temp' }, { label: c.outsideNow, icon: 'fas fa-temperature-half', $format: { unit: '°C', decimals: 1 } }),
      feed(8, 10, 4, 7),
    ]),
    rooms: board('rooms', [
      P('table', 'data.table', c.rooms, 0, 0, 12, 11, { rows: 'table.rooms' }, {
        search: false, maxRows: 20,
        columns: [
          { key: 'room' },
          { key: 'temp', align: 'end', unit: '°C', decimals: 1 },
          { key: 'target', align: 'end', unit: '°C', decimals: 1, visible: 'desktop' },
          { key: 'humidity', align: 'end', unit: '%', decimals: 0, ranges: [{ from: 60, color: BAD }] },
          { key: 'co2', label: 'CO₂', align: 'end', unit: 'ppm', decimals: 0, ranges: [{ from: 1000, color: WARN }], visible: 'desktop' },
          { key: 'light', cell: 'progress', decimals: 0 },
          { key: 'curtain', align: 'end', visible: 'desktop' },
        ],
      }),
      P('temps', 'chart.line', c.temps, 0, 11, 12, 7, { series: 'series.temp' }, { legendValues: ['latest'], $format: { unit: '°C', decimals: 1 } }),
      setpoint('living', c.living, 0, 18), setpoint('bedroom', c.bedroom, 4, 18), setpoint('office', c.office, 8, 18),
    ]),
    lights: board('lights', [
      P('lit', 'stat.value', c.lightsOn, 0, 0, 3, 3, { value: 'lights.on' }, { layout: 'inline', label: c.roomsLit, icon: 'fas fa-lightbulb', iconColor: SUN }),
      button('evening', c.scenes, 'run.evening', c.evening, 'fas fa-moon', 3, 0, 3, 3),
      button('open', c.curtains, 'run.curtainsOpen', c.openAll, 'fas fa-sun', 6, 0, 3, 3, { appearance: 'outlined' }),
      button('closed', c.curtains, 'run.curtainsClosed', c.closeAll, 'fas fa-moon', 9, 0, 3, 3, { appearance: 'outlined' }),
      light('living', c.living, 0, 3), light('kitchen', c.kitchen, 4, 3), light('family', c.family, 8, 3),
      light('hall', c.hall, 0, 6), light('office', c.office, 4, 6), light('bedroom', c.bedroom, 8, 6),
      curtain('living', c.living, 0, 9), curtain('family', c.family, 4, 9), curtain('bedroom', c.bedroom, 8, 9),
    ]),
    energy: board('energy', [
      P('today', 'stat.value', c.solarToday, 0, 0, 3, 3, { value: 'energy.solar' }, { layout: 'inline', label: c.today, icon: 'fas fa-solar-panel', iconColor: SUN, $format: { unit: 'kWh', decimals: 1 } }),
      P('own', 'stat.value', c.own, 3, 0, 3, 3, { value: 'energy.own' }, { layout: 'inline', label: c.ownText, icon: 'fas fa-leaf', iconColor: OK, $format: { unit: '%', decimals: 0 } }),
      washer('washer', 6, 0, 3, 3),
      button('wash', c.washer, 'run.washNow', c.washNow, 'fas fa-play', 9, 0, 3, 3, { description: c.washNowText }),
      power(3, 8, 7),
      battery(8, 3, 4, 7),
      P('flows', 'chart.line', c.flows, 0, 10, 8, 7, { series: 'series.flows' }, { legendValues: ['latest'], thresholds: [{ value: 0, color: 'var(--border-strong)', style: 'solid', width: 1 }], ...kw }),
      P('uses', 'chart.pie', c.uses, 8, 10, 4, 7, { slices: 'table.use' }, { layout: 'donut-total', totalLabel: 'kWh', legendValue: 'percent' }),
      P('carsoc', 'progress', c.car, 0, 17, 6, 3, { value: 'car.soc' }, { label: c.carText, icon: 'fas fa-car-side', valueText: 'percent', $format: { unit: '%', decimals: 0 } }),
      P('carcharge', 'control.switch', c.car, 6, 17, 6, 3, { value: 'car.charging' }, { label: c.carCharge }),
    ]),
    safety: board('safety', [
      leak('leak', 0, 0, 4, 3),
      P('valve', 'control.switch', c.valve, 4, 0, 4, 3, { value: 'water.valve' }, { label: c.valveText, onLabel: c.valveOpen, offLabel: c.valveClosed }),
      P('lost', 'stat.value', c.lost, 8, 0, 4, 3, { value: 'water.lost' }, { layout: 'inline', label: c.lostText, icon: 'fas fa-droplet', iconColor: 'var(--info)', ranges: [{ from: 1, color: BAD }], $format: { unit: 'L', decimals: 0 } }),
      P('doors', 'data.table', c.doors, 0, 3, 8, 6, { rows: 'table.doors' }, {
        search: false,
        columns: [{ key: 'door' }, { key: 'state', label: columns.state, cell: 'badge', valueMap: [{ value: words.locked, color: OK }, { value: words.unlocked, color: WARN }] }],
      }),
      P('lock', 'control.switch', c.lock, 0, 9, 8, 3, { value: 'locks.front' }, { label: c.lockText, onLabel: words.locked, offLabel: words.unlocked }),
      feed(8, 3, 4, 9),
    ]),
  };
}

const keyOf = (lang: Lang) => `kui-preview-dashboard:1:${lang}`;

/** What this browser kept of the boards. A board that cannot be read any more is the sample again. */
export function loadBoards(lang: Lang, kinds: readonly BuiltinKindSpec[], store: Pick<Storage, 'getItem'> | null): Record<BoardId, BoardDocument> {
  const boards = sampleBoards(lang);
  let kept: Record<string, unknown> = {};
  try { kept = JSON.parse(store?.getItem(keyOf(lang)) ?? '{}') ?? {}; } catch { return boards; }
  for (const id of BOARD_IDS) {
    if (!kept[id]) continue;
    const read = importBoard(JSON.stringify(kept[id]), kinds);
    if (!('error' in read) && read.unknownTypes.length === 0) boards[id] = read.doc;
  }
  return boards;
}

/** Keeps only the boards that were changed. */
export function saveBoards(lang: Lang, boards: Partial<Record<BoardId, BoardDocument>>, store: Pick<Storage, 'setItem'> | null): void {
  try { store?.setItem(keyOf(lang), JSON.stringify(boards)); } catch { /* private mode or full: the changes last as long as the page */ }
}
export function forgetBoards(lang: Lang, store: Pick<Storage, 'removeItem'> | null): void {
  try { store?.removeItem(keyOf(lang)); } catch { /* nothing was kept */ }
}

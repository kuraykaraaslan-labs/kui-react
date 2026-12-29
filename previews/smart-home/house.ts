// The house behind the smart home preview: a small simulator, no React and no DOM. It is the demo house of
// kui-preview-viewer (the same rooms and device numbers), one October evening from 16:30. All values are made up.
// One step is one minute, and the same steps with the same answers always give the same evening.

import type { SlotData } from '@/modules/app/WidgetKit/kind';
import type { Lang } from './words';
import { W } from './words';

export interface Room { id: string; en: string; tr: string; area: number; curtain: boolean; warm: number }

export const ROOMS: readonly Room[] = [
  { id: 'living', en: 'Living room', tr: 'Oturma odası', area: 22.4, curtain: true, warm: 21.5 },
  { id: 'dining', en: 'Dining room', tr: 'Yemek odası', area: 19.7, curtain: true, warm: 21 },
  { id: 'kitchen', en: 'Kitchen', tr: 'Mutfak', area: 21.4, curtain: true, warm: 21 },
  { id: 'family', en: 'Family room', tr: 'Aile odası', area: 21.9, curtain: true, warm: 21.5 },
  { id: 'hall', en: 'Hall', tr: 'Hol', area: 19.4, curtain: false, warm: 20 },
  { id: 'laundry', en: 'Laundry', tr: 'Çamaşır odası', area: 6.7, curtain: false, warm: 19.5 },
  { id: 'bedroom', en: 'Main bedroom', tr: 'Ebeveyn yatak odası', area: 22.4, curtain: true, warm: 19 },
  { id: 'bedroom2', en: 'Bedroom 2', tr: '2. yatak odası', area: 21.4, curtain: true, warm: 20 },
  { id: 'bedroom3', en: 'Bedroom 3', tr: '3. yatak odası', area: 21.9, curtain: true, warm: 20 },
  { id: 'office', en: 'Office', tr: 'Çalışma odası', area: 16.5, curtain: true, warm: 21 },
  { id: 'studio', en: 'Studio', tr: 'Stüdyo', area: 66, curtain: true, warm: 20 },
];

/** Minutes after midnight. */
export const START = 16 * 60 + 30;
const DAY_START = 7 * 60;
const CLOUDS = 14 * 60 + 30;
export const SUN_BACK = 16 * 60 + 50;
export const SUNSET = 18 * 60 + 25;
const DINNER = 18 * 60 + 45;
const DINNER_END = 19 * 60 + 25;
export const LEAK = 19 * 60 + 40;
/** The evening ends here and the clock stands still. */
export const END = 23 * 60;

const BATTERY_KWH = 13.5;
const CAR_KWH = 77;
/** Long enough that it still runs when the hose gives way. */
const WASH_MINUTES = 185;
/** The surplus (kW) the washing machine waits for. */
const WASH_SURPLUS = 1.2;
const DRY_AFTER = 12;

export type Step = 'waiting' | 'washing' | 'sunset' | 'dinner' | 'leak' | 'answered' | 'night';
export const STEPS: readonly Step[] = ['waiting', 'washing', 'sunset', 'dinner', 'leak', 'answered', 'night'];

type EventKey = keyof (typeof W)['en']['events'];
interface HouseEvent { at: number; key: EventKey; tone: 'info' | 'success' | 'warning' | 'error' }
interface Sample { at: number; solar: number; house: number; battery: number; grid: number; soc: number; living: number; bedroom: number; outside: number }
interface RoomState { temp: number; target: number; humidity: number; co2: number; light: number; curtain: number }

export interface House {
  /** Minutes after midnight. */
  at: number;
  rooms: Record<string, RoomState>;
  soc: number;
  car: { soc: number; charging: boolean };
  washer: { state: 'waiting' | 'running' | 'paused' | 'done'; done: number };
  valve: boolean;
  water: { wet: boolean; flow: number; lost: number; happened: boolean; closedAt: number | null };
  alarm: { at: number; seen: boolean } | null;
  power: { solar: number; house: number; battery: number; grid: number };
  /** kWh since the day began. */
  energy: { solar: number; house: number; fromGrid: number; lights: number; washer: number; kitchen: number; car: number; base: number };
  step: Step;
  events: HouseEvent[];
  history: Sample[];
  locks: { front: boolean; side: boolean };
}

const round = (n: number, d = 1) => Math.round(n * 10 ** d) / 10 ** d;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const wave = (at: number, period: number, seed = 0) => Math.sin((at / period) * Math.PI * 2 + seed);

/** What the 16 panels give at a minute of the day, in kW. */
export function solarAt(at: number): number {
  const rise = 7 * 60 + 15;
  if (at <= rise || at >= SUNSET) return 0;
  const clear = 6.2 * Math.sin((Math.PI * (at - rise)) / (SUNSET - rise)) ** 1.3;
  const clouds = at >= CLOUDS && at < SUN_BACK ? 0.34 + 0.05 * wave(at, 70) : 0.98 + 0.02 * wave(at, 140);
  return clear * clouds;
}
const outsideAt = (at: number) => 14.5 + 4 * Math.sin(((at - 9 * 60) / (12 * 60)) * Math.PI);

function morning(): House {
  return {
    at: DAY_START,
    rooms: Object.fromEntries(ROOMS.map((r, i) => [r.id, { temp: r.warm - 0.6, target: r.warm, humidity: 48 + (i % 4), co2: 520 + i * 14, light: 0, curtain: r.curtain ? 100 : 0 }])),
    soc: 24,
    car: { soc: 62, charging: false },
    washer: { state: 'waiting', done: 0 },
    valve: true,
    water: { wet: false, flow: 0, lost: 0, happened: false, closedAt: null },
    alarm: null,
    power: { solar: 0, house: 0, battery: 0, grid: 0 },
    energy: { solar: 0, house: 0, fromGrid: 0, lights: 0, washer: 0, kitchen: 0, car: 0, base: 0 },
    step: 'waiting',
    events: [],
    history: [],
    locks: { front: true, side: true },
  };
}

function minute(h: House): House {
  const at = h.at + 1;
  const events = [...h.events];
  const say = (key: EventKey, tone: HouseEvent['tone']) => events.push({ at, key, tone });
  const { valve } = h;
  let { step, alarm, soc } = h;
  const washer = { ...h.washer };
  const water = { ...h.water };
  const car = { ...h.car };
  const rooms = Object.fromEntries(Object.entries(h.rooms).map(([id, r]) => [id, { ...r }]));

  const solar = solarAt(at);
  // The house itself: at sunset the curtains close and the lamps of the rooms in use go on.
  if (at === SUNSET) {
    for (const r of ROOMS) if (r.curtain) rooms[r.id].curtain = 0;
    for (const [id, level] of Object.entries(EVENING)) rooms[id].light = level;
    step = 'sunset';
    say('sunset', 'info');
  }
  if (at === DINNER) { step = 'dinner'; say('dinner', 'info'); }

  const lights = Object.values(rooms).reduce((sum, r) => sum + r.light * 0.0007, 0);
  const kitchen = at >= DINNER && at < DINNER_END ? 2.3 + 0.4 * wave(at, 9) : 0.12;
  const base = 0.38 + 0.06 * wave(at, 41) + (at > 20 * 60 ? 0.16 : 0);
  if (car.charging && car.soc >= 100) car.charging = false;
  const carPower = car.charging ? 3.7 : 0;
  if (washer.state === 'waiting' && at >= START && solar - base - lights - kitchen - carPower >= WASH_SURPLUS) {
    washer.state = 'running';
    if (step === 'waiting') step = 'washing';
    say('washing', 'success');
  }
  const washing = washer.state === 'running' ? (washer.done < 25 ? 1.7 : 0.35) : 0;
  if (washer.state === 'running') {
    washer.done += 1;
    if (washer.done >= WASH_MINUTES) { washer.state = 'done'; say('washed', 'success'); }
  }
  const house = base + lights + kitchen + washing + carPower;

  // The battery takes what is left and gives what is missing, the grid does the rest.
  const wish = clamp(solar - house, -5, 5);
  const room = wish > 0 ? ((100 - soc) / 100) * BATTERY_KWH * 60 : ((soc - 10) / 100) * BATTERY_KWH * 60;
  const battery = wish > 0 ? Math.min(wish, room) : -Math.min(-wish, Math.max(0, room));
  soc = clamp(soc + (battery / 60 / BATTERY_KWH) * 100, 0, 100);
  if (car.charging) car.soc = Math.min(100, car.soc + (carPower / 60 / CAR_KWH) * 100);
  const grid = house + battery - solar;

  // Water: a hose of the washing machine gives way. The sensor sees it, the visitor answers it.
  if (!water.happened && at >= LEAK && valve) {
    water.happened = true;
    water.wet = true;
    alarm = { at, seen: false };
    step = 'leak';
    say('leak', 'error');
  }
  if (water.wet && valve) water.lost += 6;
  if (!valve && washer.state === 'running') { washer.state = 'paused'; say('washerPaused', 'warning'); }
  if (water.wet && !valve && water.closedAt !== null && at - water.closedAt >= DRY_AFTER) {
    water.wet = false;
    alarm = null;
    step = 'answered';
    say('dry', 'success');
  }
  water.flow = !valve ? 0 : water.wet ? 6 : at >= DINNER && at < DINNER_END ? 3 : washing > 1 ? 4 : 0;
  if (at === END) { step = 'night'; say('night', 'info'); }

  const outside = outsideAt(at);
  ROOMS.forEach((r, i) => {
    const s = rooms[r.id];
    const goal = Math.max(s.target, outside);
    s.temp += clamp((goal - s.temp) * 0.03, -0.03, 0.05) + 0.012 * wave(at, 53, i);
    const people = at > 17 * 60 && ['living', 'kitchen', 'family', 'office'].includes(r.id) ? 1 : 0.2;
    s.co2 = clamp(s.co2 + people * 2.1 - (s.co2 - 420) * 0.0045 + 2 * wave(at, 31, i), 420, 1600);
    s.humidity = clamp(s.humidity + (r.id === 'laundry' && water.wet ? 0.9 : (50 - s.humidity) * 0.01) + 0.05 * wave(at, 67, i), 30, 92);
  });

  const add = (kw: number) => kw / 60;
  const energy = {
    solar: h.energy.solar + add(solar),
    house: h.energy.house + add(house),
    fromGrid: h.energy.fromGrid + add(Math.max(0, grid)),
    lights: h.energy.lights + add(lights),
    washer: h.energy.washer + add(washing),
    kitchen: h.energy.kitchen + add(kitchen),
    car: h.energy.car + add(carPower),
    base: h.energy.base + add(base),
  };
  const history = at % 10 === 0
    ? [...h.history, { at, solar, house, battery, grid, soc, living: rooms.living.temp, bedroom: rooms.bedroom.temp, outside }]
    : h.history;
  return { ...h, at, rooms, soc, car, washer, water, valve, alarm, step, events, history, energy, power: { solar, house, battery, grid } };
}

const EVENING: Record<string, number> = { living: 70, dining: 60, kitchen: 90, family: 45, hall: 50, office: 60 };

/** The house at 16:30, with its day so far. */
export function newHouse(): House {
  let h = morning();
  while (h.at < START) h = minute(h);
  return { ...h, events: [{ at: START - 95, key: 'clouds', tone: 'info' }, { at: START - 60, key: 'loaded', tone: 'info' }] };
}

/** `minutes` later; the clock stops at the end of the evening. */
export function pass(h: House, minutes: number): House {
  let out = h;
  for (let i = 0; i < minutes && out.at < END; i++) out = minute(out);
  return out;
}

/** On to the next part of the story. An open alarm is not skipped: it waits for an answer. */
export function toNextStep(h: House): House {
  let out = h;
  while (out.step === h.step && out.at < END && !(out.alarm && out.valve)) out = minute(out);
  return out;
}

/** The evening as far as `step`; a house already there or further stays as it is. */
export function atLeast(h: House, step: Step): House {
  let out = h;
  while (STEPS.indexOf(out.step) < STEPS.indexOf(step) && out.at < END && !(out.alarm && out.valve)) out = minute(out);
  return out;
}

/** Everything a control can set or run. An unknown key or value changes nothing and says so. */
export function command(h: House, key: string, value: unknown): House {
  const [kind, id, part] = key.split('.');
  const say = (event: EventKey, tone: HouseEvent['tone']) => [...h.events, { at: h.at, key: event, tone }];
  const num = typeof value === 'number' && Number.isFinite(value) ? value : null;
  const each = (change: (r: RoomState, room: Room) => Partial<RoomState>) =>
    Object.fromEntries(ROOMS.map((r) => [r.id, { ...h.rooms[r.id], ...change(h.rooms[r.id], r) }]));
  const inRoom = (change: Partial<RoomState>): House => ({ ...h, rooms: { ...h.rooms, [id]: { ...h.rooms[id], ...change } } });

  if (kind === 'light' && h.rooms[id]) {
    if (part === 'on' && typeof value === 'boolean') return inRoom({ light: value ? h.rooms[id].light || 70 : 0 });
    if (!part && num !== null) return inRoom({ light: clamp(Math.round(num), 0, 100) });
  }
  if (kind === 'curtain' && h.rooms[id] && num !== null) return inRoom({ curtain: clamp(Math.round(num), 0, 100) });
  if (kind === 'target' && h.rooms[id] && num !== null) return inRoom({ target: clamp(num, 5, 28) });
  if (key === 'car.charging' && typeof value === 'boolean') return { ...h, car: { ...h.car, charging: value }, events: say(value ? 'carOn' : 'carOff', 'info') };
  if (key === 'locks.front' && typeof value === 'boolean') return { ...h, locks: { ...h.locks, front: value }, events: say(value ? 'locked' : 'unlocked', 'info') };
  if (key === 'water.valve' && typeof value === 'boolean') {
    if (value === h.valve) return h;
    if (value) {
      // Water runs again: a paused wash goes on, and a leak that is still wet starts to run again.
      return { ...h, valve: true, water: { ...h.water, closedAt: null }, washer: h.washer.state === 'paused' ? { ...h.washer, state: 'running' } : h.washer, events: say('valveOpened', 'info') };
    }
    return {
      ...h, valve: false, water: { ...h.water, closedAt: h.at, flow: 0 },
      alarm: h.alarm && { ...h.alarm, seen: true }, events: say('valveClosed', 'success'),
    };
  }
  switch (key) {
    case 'run.evening': return { ...h, rooms: each((_, room) => ({ light: EVENING[room.id] ?? 0, curtain: 0 })), events: say('sceneEvening', 'info') };
    case 'run.allOff': return { ...h, rooms: each(() => ({ light: 0 })), events: say('sceneOff', 'info') };
    case 'run.curtainsOpen': return { ...h, rooms: each((_, room) => ({ curtain: room.curtain ? 100 : 0 })), events: say('curtainsOpen', 'info') };
    case 'run.curtainsClosed': return { ...h, rooms: each(() => ({ curtain: 0 })), events: say('curtainsClosed', 'info') };
    case 'run.washNow': return h.washer.state === 'waiting' ? { ...h, washer: { ...h.washer, state: 'running' }, step: h.step === 'waiting' ? 'washing' : h.step, events: say('washNow', 'info') } : h;
    case 'run.seen': return h.alarm && !h.alarm.seen ? { ...h, alarm: { ...h.alarm, seen: true }, events: say('seen', 'warning') } : h;
  }
  throw new Error(`unknown command ${key}`);
}

/** The simulated evening's own day: today's date, the house's time. */
export function clockOf(at: number, day = new Date()): Date {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), Math.floor(at / 60), at % 60);
}

export interface Source { key: string; label: string; data: SlotData; /** A control may set it. */ writable?: boolean }

/** Every value of the house a card can show, in the page's language. */
export function sources(h: House, lang: Lang, day = new Date()): Source[] {
  const w = W[lang];
  const s = w.sources;
  const iso = (at: number) => clockOf(at, day).toISOString();
  const now = iso(h.at);
  const scalar = (key: string, label: string, value: number | string | boolean, unit = '', decimals = 0, writable = false): Source => ({
    key, label, writable,
    data: { shape: 'scalar', value: typeof value === 'number' ? round(value, decimals) : value, fetchedAt: now, ...(typeof value === 'number' ? { meta: { label, unit, decimals, kind: 'number' as const } } : {}) },
  });
  const series = (key: string, label: string, lines: Array<[string, (x: Sample) => number]>, unit: string, decimals: number): Source => ({
    key, label,
    data: {
      shape: 'series', fetchedAt: now,
      series: lines.map(([name, of]) => ({ name, points: h.history.map((x) => ({ t: iso(x.at), v: round(of(x), 2) })), meta: { unit, decimals, kind: 'number' as const } })),
    },
  });
  const table = (key: string, label: string, columns: Array<[string, string, 'text' | 'number' | 'date' | 'badge']>, rows: Array<Record<string, unknown>>): Source => ({
    key, label, data: { shape: 'table', fetchedAt: now, columns: columns.map(([k, l, type]) => ({ key: k, label: l, type })), rows, total: rows.length },
  });
  const e = h.energy;
  const own = e.house > 0 ? clamp(100 - (e.fromGrid / e.house) * 100, 0, 100) : 100;
  const lit = ROOMS.filter((r) => h.rooms[r.id].light > 0).length;
  const openCurtains = ROOMS.filter((r) => r.curtain && h.rooms[r.id].curtain > 0).length;

  return [
    scalar('house.state', s.houseState, h.alarm ? 'alarm' : 'fine'),
    scalar('power.solar', s.solar, h.power.solar, 'kW', 1),
    scalar('power.house', s.house, h.power.house, 'kW', 1),
    scalar('power.grid', s.grid, h.power.grid, 'kW', 1),
    scalar('power.battery', s.batteryPower, h.power.battery, 'kW', 1),
    scalar('battery.soc', s.batterySoc, h.soc, '%'),
    scalar('energy.solar', s.solarToday, e.solar, 'kWh', 1),
    scalar('energy.house', s.houseToday, e.house, 'kWh', 1),
    scalar('energy.own', s.own, own, '%'),
    scalar('car.soc', s.carSoc, h.car.soc, '%'),
    scalar('car.charging', s.carCharging, h.car.charging, '', 0, true),
    scalar('washer.state', s.washerState, h.washer.state),
    scalar('washer.progress', s.washerProgress, (h.washer.done / WASH_MINUTES) * 100, '%'),
    scalar('water.leak', s.leak, h.water.wet ? 'wet' : 'dry'),
    scalar('water.valve', s.valve, h.valve, '', 0, true),
    scalar('water.flow', s.flow, h.water.flow, 'L/min'),
    scalar('water.lost', s.lost, h.water.lost, 'L'),
    scalar('locks.front', s.lockFront, h.locks.front, '', 0, true),
    scalar('lights.on', s.lightsOn, lit),
    scalar('curtains.open', s.curtainsOpen, openCurtains),
    scalar('outside.temp', s.outside, outsideAt(h.at), '°C', 1),
    ...ROOMS.flatMap((r) => {
      const x = h.rooms[r.id];
      const name = r[lang];
      return [
        scalar(`light.${r.id}.on`, `${name} · ${s.lightOn}`, x.light > 0, '', 0, true),
        scalar(`light.${r.id}`, `${name} · ${s.light}`, x.light, '%', 0, true),
        ...(r.curtain ? [scalar(`curtain.${r.id}`, `${name} · ${s.curtain}`, x.curtain, '%', 0, true)] : []),
        scalar(`target.${r.id}`, `${name} · ${s.target}`, x.target, '°C', 1, true),
        scalar(`temp.${r.id}`, `${name} · ${s.temp}`, x.temp, '°C', 1),
        scalar(`co2.${r.id}`, `${name} · CO₂`, x.co2, 'ppm'),
      ];
    }),
    series('series.power', s.powerSeries, [[w.names.solar, (x) => x.solar], [w.names.house, (x) => x.house]], 'kW', 1),
    series('series.flows', s.flowSeries, [[w.names.battery, (x) => x.battery], [w.names.grid, (x) => x.grid]], 'kW', 1),
    series('series.soc', s.socSeries, [[w.names.battery, (x) => x.soc]], '%', 0),
    series('series.temp', s.tempSeries, [[ROOMS[0][lang], (x) => x.living], [ROOMS[6][lang], (x) => x.bedroom], [w.names.outside, (x) => x.outside]], '°C', 1),
    table('table.rooms', s.rooms, [['room', w.columns.room, 'text'], ['temp', w.columns.temp, 'number'], ['target', w.columns.target, 'number'], ['humidity', w.columns.humidity, 'number'], ['co2', 'CO₂', 'number'], ['light', w.columns.light, 'number'], ['curtain', w.columns.curtain, 'text']],
      ROOMS.map((r) => {
        const x = h.rooms[r.id];
        return { id: r.id, room: r[lang], temp: round(x.temp), target: x.target, humidity: Math.round(x.humidity), co2: Math.round(x.co2), light: x.light, curtain: !r.curtain ? '–' : x.curtain === 0 ? w.words.closed : x.curtain === 100 ? w.words.open : `${x.curtain} %` };
      })),
    table('table.doors', s.doors, [['door', w.columns.door, 'text'], ['state', w.columns.state, 'text']],
      w.doors.map(([id, door]) => ({ id, door, state: id === 'DO-02' && !h.locks.front ? w.words.unlocked : w.words.locked }))),
    table('table.use', s.use, [['label', w.columns.use, 'text'], ['value', 'kWh', 'number']],
      ([['kitchen', e.kitchen], ['washer', e.washer], ['lights', e.lights], ['car', e.car], ['base', e.base]] as const).filter(([, v]) => v > 0.05).map(([k, v]) => ({ id: k, label: w.use[k], value: round(v, 1) }))),
    table('table.events', s.events, [['time', w.columns.time, 'date'], ['title', w.columns.event, 'text'], ['description', w.columns.what, 'text'], ['color', w.columns.kind, 'badge']],
      h.events.map((x, i) => ({ id: `e${i}`, time: iso(x.at), title: w.events[x.key][0], description: w.events[x.key][1], color: x.tone })).reverse()),
  ];
}

/** What a button card can run. */
export const RUNS = ['run.evening', 'run.allOff', 'run.curtainsOpen', 'run.curtainsClosed', 'run.washNow', 'run.seen'] as const;

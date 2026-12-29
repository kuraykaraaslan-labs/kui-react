// What the page around the map asks of it; map.ts answers with KUIviewer, a test with nothing.
import type { City, DistrictId, P } from './city';
import type { Display, Measure } from './measures';
import type { Data, Layer, PlaceLayer } from './layers';
import type { TimeBarClock } from '@/modules/ui/TimeBar';
import type { Day, Halt, Vehicle } from './transit';
import type { Phones } from './phones';

export type Mode = 'uses' | 'metro' | 'school' | 'density';
/** One measure in one display, or nothing. */
export type Show = { measure: Measure; as: Display };
export type Tint = 'line' | 'full' | 'late';
export const TINTS: Tint[] = ['line', 'full', 'late'];
/** The vehicles on their way: whose day, at what time, in which colours, and what is looked at: a line by its number, and on it a trip or a stop. */
export type Run = { day: Day; clock: TimeBarClock; tint: Tint; line?: number; trip?: number; stop?: number };
/** What is pressed: a line by its name, one of its vehicles or one of its stops. */
export type Pick = { line: string; trip?: number; stop?: number };
/** The phones the masts count, at what time, as heat or as the ground of each mast, and the mast that is looked at. */
export type Signal = { phones: Phones; clock: TimeBarClock; as: 'heat' | 'areas'; mast?: number };
/** The small card at the pointer: a name, a few facts, and what a press does. */
export type Say = { title: string; lines?: string[]; press?: string };
/** Fine, to watch, bad: of how full and how late. */
export const STATES = ['#16a34a', '#f59e0b', '#dc2626'] as const;
export type ViewOptions = {
  title: string;
  names: Record<DistrictId, string>;
  data: Data;
  /** What is under the pointer: a line, a place, a mast by its number. */
  say: (what: { layer: Layer; name?: string; district?: DistrictId; index?: number }) => Say;
  /** The value under the pointer, in words. */
  sayValue: (value: number, show: Show, district?: DistrictId) => Say;
  sayVehicle: (v: Vehicle, day: Day, minute: number) => Say;
  /** While the vehicles move, with what comes next. */
  sayStop: (halt: Halt, now?: { day: Day; minute: number }) => Say;
  sayMast: (mast: number, phones: Phones, minute: number) => Say;
  /** Pressed on any page; nothing for a press beside everything while the vehicles move. */
  onPick: (pick?: Pick) => void;
  onMast: (mast?: number) => void;
  icons: Record<PlaceLayer, { width: number; height: number; path: string }>;
  onReady: () => void;
  onFail: (error: unknown) => void;
  onColours: () => void;
  onDistrict: (id: DistrictId) => void;
  onPlace: (at: P) => void;
};
export type CityView = {
  setMode: (mode: Mode) => void;
  setLayers: (layers: Layer[]) => void;
  setShow: (show?: Show) => void;
  setTransit: (run?: Run) => void;
  setSignal: (signal?: Signal) => void;
  setPlacing: (on: boolean) => void;
  setStations: (at: P[]) => void;
  choose: (id?: DistrictId) => void;
  look: (at: P) => void;
  home: () => void;
  zoom: (by: number) => void;
  turn: (by: number) => void;
  close: () => void;
};
/** The colour of a layer, in the list beside the map and on it. */
export const TINT: Record<Layer, string> = { metro: '#dc2626', tram: '#7c3aed', bus: '#0891b2', bike: '#65a30d', traffic: '#ea580c', school: '#ca8a04', health: '#dc2626', mall: '#c026d3', culture: '#7c3aed', sport: '#15803d', mast: '#475569' };
export type Colours = { ramp: string[]; use: Record<'home' | 'work' | 'public', string> };
export type MapModule = { openMap: (box: HTMLElement, city: City, options: ViewOptions) => CityView; legendColours: () => Colours };

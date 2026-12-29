// What the page around the map asks of it; map.ts answers with KUIviewer, a test with nothing.
import type { City, DistrictId, P } from './city';
import type { Display, Measure } from './measures';
import type { Data, Layer, PlaceLayer } from './layers';

export type Mode = 'uses' | 'metro' | 'school' | 'density';
/** One measure in one display, or nothing. */
export type Show = { measure: Measure; as: Display };
export type ViewOptions = {
  title: string;
  names: Record<DistrictId, string>;
  data: Data;
  /** What is under the pointer: a line, a stop or a place. */
  say: (what: { layer: Layer; name?: string; stop?: boolean; district?: DistrictId }) => string;
  /** The value under the pointer, in words. */
  sayValue: (value: number, show: Show, district?: DistrictId) => string;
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
export const TINT: Record<Layer, string> = { metro: '#dc2626', tram: '#7c3aed', bus: '#0891b2', bike: '#65a30d', traffic: '#ea580c', school: '#ca8a04', health: '#dc2626', mall: '#c026d3', culture: '#7c3aed', sport: '#15803d' };
export type Colours = { ramp: string[]; use: Record<'home' | 'work' | 'public', string> };
export type MapModule = { openMap: (box: HTMLElement, city: City, options: ViewOptions) => CityView; legendColours: () => Colours };

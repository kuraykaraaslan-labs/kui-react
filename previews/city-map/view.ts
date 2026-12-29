// What the page around the map asks of it; map.ts answers with MapLibre, a test with nothing.
import type { City, DistrictId, P } from './city';

export type Mode = 'uses' | 'metro' | 'school' | 'density';
export type ViewOptions = {
  title: string;
  names: Record<DistrictId, string>;
  onReady: () => void;
  onFail: (error: unknown) => void;
  onColours: () => void;
  onDistrict: (id: DistrictId) => void;
  onPlace: (at: P) => void;
};
export type CityView = {
  setMode: (mode: Mode) => void;
  setPlacing: (on: boolean) => void;
  setStations: (at: P[]) => void;
  choose: (id?: DistrictId) => void;
  look: (at: P) => void;
  home: () => void;
  zoom: (by: number) => void;
  turn: (by: number) => void;
  close: () => void;
};
export type Colours = { ramp: string[]; use: Record<'home' | 'work' | 'public', string> };
export type MapModule = { openMap: (box: HTMLElement, city: City, options: ViewOptions) => CityView; legendColours: () => Colours };

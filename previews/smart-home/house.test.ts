import { describe, expect, it } from 'vitest';
import { exportBoard } from '@/modules/app/WidgetKit/settings/board';
import { prepareForSave } from '@/modules/app/WidgetKit/settings/engine';
import { BOARD_IDS, loadBoards, sampleBoards, saveBoards } from './boards';
import { command, END, LEAK, newHouse, pass, RUNS, solarAt, sources, STEPS, SUNSET, toNextStep, type House } from './house';
import { KINDS, VIEWS } from './kinds';
import { W, type Lang } from './words';

const LANGS: Lang[] = ['en', 'tr'];
const value = (h: House, key: string) => sources(h, 'en').find((s) => s.key === key)?.data.value;

describe('the evening', () => {
  it('starts with the washing machine waiting for the sun', () => {
    const h = newHouse();
    expect(h.washer.state).toBe('waiting');
    expect(h.step).toBe('waiting');
    expect(h.history.length).toBeGreaterThan(40);
    expect(h.soc).toBeGreaterThan(40);
  });

  it('goes through every part in order, and the alarm waits for its answer', () => {
    let h = newHouse();
    const seen = [h.step];
    for (let i = 0; i < 4; i++) { h = toNextStep(h); seen.push(h.step); }
    expect(seen).toEqual(STEPS.slice(0, 5));
    expect(h.at).toBe(LEAK);
    expect(toNextStep(h)).toBe(h);
    h = toNextStep(command(h, 'water.valve', false));
    expect(h.step).toBe('answered');
    expect(h.alarm).toBeNull();
    expect(toNextStep(h).step).toBe('night');
  });

  it('closes the curtains and lights the rooms at sunset', () => {
    const h = pass(newHouse(), SUNSET - newHouse().at);
    expect(value(h, 'curtains.open')).toBe(0);
    expect(value(h, 'lights.on')).toBeGreaterThan(3);
    expect(solarAt(SUNSET)).toBe(0);
  });

  it('water runs until the valve is closed, and the washing waits meanwhile', () => {
    let h = pass(newHouse(), LEAK - newHouse().at);
    expect(h.water.wet).toBe(true);
    const lost = pass(h, 5).water.lost;
    expect(lost).toBeGreaterThan(h.water.lost);
    h = { ...h, washer: { ...h.washer, state: 'running', done: 100 } };
    h = pass(command(h, 'water.valve', false), 5);
    expect(h.washer.state).toBe('paused');
    expect(pass(h, 3).water.lost).toBe(h.water.lost);
    expect(command(h, 'water.valve', true).washer.state).toBe('running');
  });

  it('stands still at the end, and what flows in flows out', () => {
    let h = newHouse();
    while (h.at < END) {
      h = pass(h, 1);
      if (h.alarm && h.valve) h = command(h, 'water.valve', false);
      const { solar, house, battery, grid } = h.power;
      expect(solar + grid).toBeCloseTo(house + battery, 6);
      expect(h.soc).toBeGreaterThanOrEqual(0);
      expect(h.soc).toBeLessThanOrEqual(100);
    }
    expect(pass(h, 60)).toBe(h);
  });

  it('refuses a command it does not know', () => {
    expect(() => command(newHouse(), 'light.cellar', 40)).toThrow();
    expect(() => command(newHouse(), 'light.living', '40')).toThrow();
  });

  it('runs every button and every value it calls writable', () => {
    const h = newHouse();
    for (const run of RUNS) expect(() => command(h, run, undefined)).not.toThrow();
    for (const s of sources(h, 'en').filter((x) => x.writable)) expect(() => command(h, s.key, s.data.value), s.key).not.toThrow();
  });
});

describe.each(LANGS)('the boards in %s', (lang) => {
  it('have settings the kit takes unchanged, bound to values and commands that exist', () => {
    const keys = new Map(sources(newHouse(), lang).map((s) => [s.key, s]));
    for (const id of BOARD_IDS) {
      for (const p of sampleBoards(lang)[id].placements) {
        const kind = KINDS.find((k) => k.type === p.type);
        expect(kind && VIEWS[p.type], `${id}/${p.id}`).toBeTruthy();
        const { format, ...rest } = { format: undefined, ...p.settings };
        expect(prepareForSave({ ...rest, ...(format ? { format } : {}) }, { type: kind!.template }).issues.filter((i) => !i.path.startsWith('$')), `${id}/${p.id}`).toEqual([]);
        expect(p.x + p.w).toBeLessThanOrEqual(12);
        for (const [slot, key] of Object.entries(p.binding as Record<string, string>)) {
          if (slot === 'run') expect(RUNS).toContain(key);
          else expect(keys.get(key)?.data.shape, `${id}/${p.id}`).toBe(kind!.slots.find((s) => s.key === slot)?.shape);
          if (p.type.startsWith('control.') && slot === 'value') expect(keys.get(key)?.writable, key).toBe(true);
        }
      }
    }
  });

  it('cards do not cover each other', () => {
    for (const id of BOARD_IDS) {
      const cells = new Set<string>();
      for (const p of sampleBoards(lang)[id].placements) for (let x = p.x; x < p.x + p.w; x++) for (let y = p.y; y < p.y + p.h; y++) {
        expect(cells.has(`${x},${y}`), `${id}/${p.id}`).toBe(false);
        cells.add(`${x},${y}`);
      }
    }
  });

  it('come back as they were saved, and as the sample when they are broken', () => {
    const kept: Record<string, string> = {};
    const store = { getItem: (k: string) => kept[k] ?? null, setItem: (k: string, v: string) => { kept[k] = v; } };
    const mine = sampleBoards(lang).home;
    mine.placements = mine.placements.slice(0, 2);
    saveBoards(lang, { home: exportBoard(mine, KINDS) }, store);
    expect(loadBoards(lang, KINDS, store).home.placements).toHaveLength(2);
    expect(loadBoards(lang, KINDS, store).energy).toEqual(sampleBoards(lang).energy);
    const [key] = Object.keys(kept);
    for (const broken of ['{', '[]', 'null', '{"home":{"format":"other"}}', '{"home":{"format":"widgetkit.board","version":1,"placements":[{"type":"map"}]}}']) {
      kept[key] = broken;
      expect(loadBoards(lang, KINDS, store).home, broken).toEqual(sampleBoards(lang).home);
    }
  });
});

it('both languages have the same words', () => {
  const shape = (o: unknown): unknown => (Array.isArray(o) ? o.length : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, shape(v)])) : typeof o);
  expect(shape(W.tr)).toEqual(shape(W.en));
});

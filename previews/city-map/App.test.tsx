import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { vehicles } from './transit';
import type { CityView, MapModule, ViewOptions } from './view';

/** A map that draws nothing and remembers what it was asked. */
function fake() {
  const view = Object.fromEntries(['setMode', 'setLayers', 'setShow', 'setTransit', 'setSignal', 'setPlacing', 'setStations', 'choose', 'look', 'home', 'zoom', 'turn', 'close'].map((n) => [n, vi.fn()])) as unknown as { [K in keyof CityView]: ReturnType<typeof vi.fn> };
  let options!: ViewOptions;
  const engine = async (): Promise<MapModule> => ({ openMap: (_box, _city, o) => { options = o; queueMicrotask(() => act(() => o.onReady())); return view as unknown as CityView; }, legendColours: () => ({ ramp: ['a', 'b', 'c', 'd'], use: { home: 'a', work: 'b', public: 'c' } }) });
  return { view, engine, options: () => options };
}
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const menu = (name: string | RegExp) => userEvent.click(within(screen.getByRole('navigation')).getByRole('button', { name }));

describe('the city map preview', () => {
  beforeEach(() => { vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('min-width'), media: query, addEventListener() {}, removeEventListener() {} })); });
  it('a new station raises the share of residents, and can be taken away', async () => {
    const f = fake();
    render(<App lang="en" engine={f.engine} />);
    await menu('New station');
    await waitFor(() => expect(button('Place a station')).toBeEnabled());
    expect(screen.queryByText(/more residents/)).toBeNull();
    await userEvent.click(button('Find the best place'));
    expect(screen.getByText(/^\+[\d,]+ more residents reach it$/)).toBeInTheDocument();
    expect(f.view.setMode).toHaveBeenLastCalledWith('metro');
    await userEvent.click(button('Remove the last'));
    expect(screen.queryByText(/more residents/)).toBeNull();
  });
  it('refuses a station outside the city and takes one inside it', async () => {
    const f = fake();
    render(<App lang="en" engine={f.engine} />);
    await menu('New station');
    await waitFor(() => expect(button('Place a station')).toBeEnabled());
    await userEvent.click(button('Place a station'));
    act(() => f.options().onPlace([9000, 0]));
    expect(screen.getByRole('alert')).toHaveTextContent('cannot stand there');
    act(() => f.options().onPlace([1300, -500]));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByText('With 1 new station')).toBeInTheDocument();
  });
  it('shows a district pressed on the map, and the view the page asks for', async () => {
    const f = fake();
    render(<App lang="tr" engine={f.engine} />);
    await waitFor(() => expect(button('Yakınlaştır')).toBeEnabled());
    act(() => f.options().onDistrict('docks'));
    expect(screen.getByRole('combobox', { name: 'Bölge' })).toHaveDisplayValue('Tersane');
    expect(screen.getByText('Kentsel doku')).toBeInTheDocument();
    act(() => { window.dispatchEvent(new CustomEvent('kui:look', { detail: 'scenario' })); });
    expect(screen.getByText('1 yeni istasyonla')).toBeInTheDocument();
  });
  it('turns layers of city data on and off, and says what is under the pointer', async () => {
    const f = fake();
    render(<App lang="en" engine={f.engine} />);
    await waitFor(() => expect(button('Closer')).toBeEnabled());
    await menu(/^City data/);
    expect(button('Traffic')).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(button('Traffic'));
    expect(f.view.setLayers.mock.lastCall![0]).toContain('traffic');
    await userEvent.click(button('None'));
    expect(f.view.setLayers).toHaveBeenLastCalledWith([]);
    await userEvent.click(button('All'));
    expect(f.view.setLayers.mock.lastCall![0]).toHaveLength(11);
    expect(f.options().say({ layer: 'tram', name: 'T1' })).toMatchObject({ title: 'Tram T1', press: 'Press for its vehicles' });
    expect(f.options().say({ layer: 'traffic' }).press).toBeUndefined();
    expect(f.options().say({ layer: 'mall', district: 'docks' })).toMatchObject({ title: 'Shopping centre', lines: ['Docks'] });
    expect(f.options().sayStop({ line: '14', stop: 0 }).lines).toEqual(['Bus stop · 14']);
    // A stop pressed here opens its departures on the page of the vehicles.
    act(() => f.options().onPick({ line: '14', stop: 2 }));
    expect(screen.getByRole('heading', { level: 1, name: 'Transit in motion' })).toBeInTheDocument();
    expect(screen.getByText('Next departures')).toBeInTheDocument();
  });
  it('shows a measure as heat, columns, dots, bubbles or districts, with its legend', async () => {
    const f = fake();
    render(<App lang="en" look="heat" engine={f.engine} />);
    await waitFor(() => expect(button('Closer')).toBeEnabled());
    expect(screen.getByRole('heading', { level: 1, name: 'Data on the map' })).toBeInTheDocument();
    expect(f.view.setShow).toHaveBeenLastCalledWith({ measure: 'people', as: 'heat' });
    expect(screen.getByText('Many')).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'What to show' }), 'Energy use');
    await userEvent.click(button('3D columns'));
    expect(f.view.setShow).toHaveBeenLastCalledWith({ measure: 'energy', as: 'columns' });
    await userEvent.click(button('Dots'));
    expect(screen.getByText('1 dot = 100 MWh a year')).toBeInTheDocument();
    expect(f.options().sayValue(204.6, { measure: 'people', as: 'areas' }, 'docks')).toMatchObject({ title: 'Docks', lines: ['205 residents per hectare'] });
    // The buildings' own colours come back with the display off.
    await menu('Buildings');
    expect(screen.getByRole('radio', { name: 'Use' })).not.toBeChecked();
    await userEvent.click(screen.getByRole('radio', { name: 'Use' }));
    expect(f.view.setShow).toHaveBeenLastCalledWith(undefined);
  });
  it('runs the vehicles of a day, and takes one line apart', async () => {
    const f = fake();
    render(<App lang="en" engine={f.engine} />);
    await waitFor(() => expect(button('Closer')).toBeEnabled());
    expect(f.view.setTransit.mock.lastCall?.[0]).toBeUndefined();
    await menu('Transit in motion');
    const run = () => f.view.setTransit.mock.lastCall![0]!;
    await waitFor(() => expect(run().clock.rate).toBeGreaterThan(0));
    expect(f.view.setLayers).toHaveBeenLastCalledWith(['metro', 'tram', 'bus']);
    await userEvent.click(button('Pause'));
    expect(run().clock.rate).toBe(0);
    fireEvent.change(screen.getByRole('slider', { name: 'Time of day' }), { target: { value: '1070' } });
    expect(run().clock.value).toBe(1070);
    expect(screen.getByText('17:50')).toBeInTheDocument();
    await userEvent.click(button('How full'));
    expect(run().tint).toBe('full');
    expect(screen.getByText('85% full or more')).toBeInTheDocument();
    act(() => f.options().onPick({ line: '14' }));
    expect(screen.getByRole('heading', { name: /^Bus 14/ })).toBeInTheDocument();
    expect(run().day.lines[run().line!].id).toBe('14');
    expect(screen.getByRole('img', { name: /Where its vehicles are/ })).toBeInTheDocument();
    // One of its vehicles: a short note at the pointer, its whole journey beside the map.
    const v = vehicles(run().day, 1070).find((x) => run().day.lines[x.line].id === '14')!;
    const card = f.options().sayVehicle({ ...v, load: 53, full: 0.62, late: 3.2 }, run().day, 1070);
    expect(card.title).toMatch(/^Bus 14 · To /); expect(card.lines!.slice(0, 2)).toEqual(['53 of 85 places taken, 62% full', '3 min late']); expect(card.lines![2]).toMatch(/^(Next|At the) stop/);
    act(() => f.options().onPick({ line: '14', trip: v.trip }));
    expect(run().trip).toBe(v.trip);
    expect(screen.getByText('Its journey').nextElementSibling!.children.length).toBe(run().day.lines[v.line].ways[0].at.length);
    await userEvent.click(button(/^The whole line/));
    expect(run().trip).toBeUndefined();
    act(() => f.options().onPick({ line: '14', stop: 1 }));
    await userEvent.click(screen.getAllByRole('button', { name: /in \d+ min$/ })[0]);
    expect(screen.getByText('Its journey')).toBeInTheDocument();
    // Another page of the menu: the vehicles leave the map and the visitor's own layers come back.
    await menu('Buildings');
    expect(f.view.setTransit).toHaveBeenLastCalledWith(undefined);
    expect(f.view.setLayers.mock.lastCall![0]).toContain('school');
  });
  it('shows where people are at any hour, from the counts of the masts', async () => {
    const f = fake();
    render(<App lang="en" engine={f.engine} />);
    await waitFor(() => expect(button('Closer')).toBeEnabled());
    await menu('People by hour');
    const signal = () => f.view.setSignal.mock.lastCall![0]!;
    expect(signal()).toMatchObject({ as: 'heat', mast: undefined });
    expect(f.view.setLayers).toHaveBeenLastCalledWith(['mast']);
    await userEvent.click(await screen.findByRole('button', { name: 'Pause' }));
    fireEvent.change(screen.getByRole('slider', { name: 'Time of day' }), { target: { value: '720' } });
    await userEvent.click(button('By mast'));
    expect(signal()).toMatchObject({ as: 'areas', clock: { value: 720, rate: 0 } });
    const card = f.options().sayMast(4, signal().phones, 720);
    expect(card.title).toMatch(/^Mast 5, /); expect(card.lines![0]).toMatch(/^[\d,]+ phones$/);
    act(() => f.options().onMast(4));
    expect(screen.getByRole('heading', { name: new RegExp(`^${card.title}`) })).toBeInTheDocument();
    expect(screen.getByRole('slider', { name: 'Phones at this mast through the day' })).toHaveValue('720');
    await menu('Buildings');
    expect(f.view.setSignal).toHaveBeenLastCalledWith(undefined);
  });
  it('without a map the figures still answer', async () => {
    render(<App lang="en" look="district" engine={() => Promise.reject(new Error('no WebGL'))} />);
    expect(await screen.findByText(/cannot draw the map/)).toBeInTheDocument();
    expect(screen.getByText('Urban structure')).toBeInTheDocument();
  });
});

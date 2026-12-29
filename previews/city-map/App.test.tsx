import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import type { CityView, MapModule, ViewOptions } from './view';

/** A map that draws nothing and remembers what it was asked. */
function fake() {
  const view = Object.fromEntries(['setMode', 'setLayers', 'setShow', 'setPlacing', 'setStations', 'choose', 'look', 'home', 'zoom', 'turn', 'close'].map((n) => [n, vi.fn()])) as unknown as { [K in keyof CityView]: ReturnType<typeof vi.fn> };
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
    expect(f.view.setLayers.mock.lastCall![0]).toHaveLength(10);
    expect(f.options().say({ layer: 'tram', name: 'T1', stop: true })).toBe('Tram T1 stop');
    expect(f.options().say({ layer: 'mall', district: 'docks' })).toBe('Shopping centre, Docks');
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
    expect(f.options().sayValue(204.6, { measure: 'people', as: 'areas' }, 'docks')).toBe('Docks: 205 residents per hectare');
    // The buildings' own colours come back with the display off.
    await menu('Buildings');
    expect(screen.getByRole('radio', { name: 'Use' })).not.toBeChecked();
    await userEvent.click(screen.getByRole('radio', { name: 'Use' }));
    expect(f.view.setShow).toHaveBeenLastCalledWith(undefined);
  });
  it('without a map the figures still answer', async () => {
    render(<App lang="en" look="district" engine={() => Promise.reject(new Error('no WebGL'))} />);
    expect(await screen.findByText(/cannot draw the map/)).toBeInTheDocument();
    expect(screen.getByText('Urban structure')).toBeInTheDocument();
  });
});

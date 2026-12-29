import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { App } from './App';
import type { CityView, MapModule, ViewOptions } from './view';

/** A map that draws nothing and remembers what it was asked. */
function fake() {
  const view = Object.fromEntries(['setMode', 'setPlacing', 'setStations', 'choose', 'look', 'home', 'zoom', 'turn', 'close'].map((n) => [n, vi.fn()])) as unknown as { [K in keyof CityView]: ReturnType<typeof vi.fn> };
  let options!: ViewOptions;
  const engine = async (): Promise<MapModule> => ({ openMap: (_box, _city, o) => { options = o; queueMicrotask(() => act(() => o.onReady())); return view as unknown as CityView; }, legendColours: () => ({ ramp: ['a', 'b', 'c', 'd'], use: { home: 'a', work: 'b', public: 'c' } }) });
  return { view, engine, options: () => options };
}
const button = (name: string | RegExp) => screen.getByRole('button', { name });

describe('the city map preview', () => {
  it('a new station raises the share of residents, and can be taken away', async () => {
    const f = fake();
    render(<App lang="en" engine={f.engine} />);
    await waitFor(() => expect(button('Place a station')).toBeEnabled());
    expect(screen.queryByText(/more residents/)).toBeNull();
    await userEvent.click(button('Find the best place'));
    expect(screen.getByText(/^\+[\d,]+ more residents reach it$/)).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Walk to metro' })).toBeChecked();
    await userEvent.click(button('Remove the last'));
    expect(screen.queryByText(/more residents/)).toBeNull();
  });
  it('refuses a station outside the city and takes one inside it', async () => {
    const f = fake();
    render(<App lang="en" engine={f.engine} />);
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
    await waitFor(() => expect(button('İstasyon yerleştir')).toBeEnabled());
    act(() => f.options().onDistrict('docks'));
    expect(screen.getByRole('combobox')).toHaveDisplayValue('Tersane');
    expect(screen.getByText('Kentsel doku')).toBeInTheDocument();
    act(() => { window.dispatchEvent(new CustomEvent('kui:look', { detail: 'scenario' })); });
    expect(screen.getByText('1 yeni istasyonla')).toBeInTheDocument();
  });
  it('without a map the figures still answer', async () => {
    render(<App lang="en" look="district" engine={() => Promise.reject(new Error('no WebGL'))} />);
    expect(await screen.findByText(/cannot draw the map/)).toBeInTheDocument();
    expect(screen.getByText('Urban structure')).toBeInTheDocument();
  });
});

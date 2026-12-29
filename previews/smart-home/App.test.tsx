import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from './App';

const cards = () => document.querySelectorAll('[data-placement]').length;
const button = (name: string) => screen.getByRole('button', { name });

describe('the dashboard', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('min-width'), media: query, addEventListener() {}, removeEventListener() {} }));
  });

  it('asks before it forgets the changes, and then the first state is back', async () => {
    const user = userEvent.setup();
    render(<App lang="en" />);
    const all = cards();
    await user.click(button('Edit'));
    await user.click(button('Remove Solar'));
    await user.click(button('Done'));
    expect(cards()).toBe(all - 1);

    await user.click(button('Reset'));
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Cancel' }));
    expect(cards()).toBe(all - 1);

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await user.click(button('Reset'));
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Reset' }));
    await waitFor(() => expect(cards()).toBe(all));
    expect(localStorage).toHaveLength(0);
  });

  it('the evening runs to the alarm, and closing the water answers it', async () => {
    const user = userEvent.setup();
    render(<App lang="en" />);
    for (let i = 0; i < 6 && !screen.queryByRole('alert'); i++) await user.click(button('Next'));
    const alarm = screen.getByRole('alert');
    await user.click(within(alarm).getAllByRole('button')[0]);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('opens at the view the page asks for, and goes to another one later', async () => {
    render(<App lang="en" look="edit" />);
    expect(button('Done')).toBeInTheDocument();
    const ask = (look: string) => act(() => { window.dispatchEvent(new CustomEvent('kui:look', { detail: look })); });
    ask('alarm');
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(button('Edit')).toBeInTheDocument();
    ask('energy');
    expect(screen.getByRole('heading', { name: 'Energy' })).toBeInTheDocument();
    ask('nonsense');
    expect(screen.getByRole('heading', { name: 'Energy' })).toBeInTheDocument();
  });
});

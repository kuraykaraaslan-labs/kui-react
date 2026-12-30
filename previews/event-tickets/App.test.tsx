import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { App } from './App';

const press = (name: string | RegExp) => userEvent.click(screen.getAllByRole('button', { name })[0]);

beforeAll(() => { vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} })); });
describe('the event tickets preview', () => {
  it('goes from a seat to the door, where the second scan is refused, and the office sees the order', async () => {
    render(<App lang="en" look="seats" />);
    expect(screen.getByRole('button', { name: 'Continue' })).toBeDisabled();
    await press(/^Stalls:/); await press('D4');
    expect(screen.getByRole('timer')).toHaveTextContent(/^5:00$|^4:5/);
    await press('Continue'); await press('Go to payment');
    await userEvent.click(screen.getByLabelText(/Press “Pay” twice/));
    await press(/^Pay \(demo\)/);
    expect(await screen.findByText('“Pay” arrived 2 times. The money moved once.')).toBeInTheDocument();
    expect(await screen.findByRole('img', { name: /^QR code of ticket / })).toBeInTheDocument();
    await press('Go to the door');
    const answer = () => screen.getByRole('status', { name: 'Answer' });
    await press(/^Your ticket/); expect(answer()).toHaveTextContent('Too early');
    await press('Go to the evening');
    await press(/^Your ticket/); expect(answer()).toHaveTextContent('Welcome');
    await press(/^Your ticket/); expect(answer()).toHaveTextContent('Already used');
    await press('Admin'); await press('Orders');
    expect(screen.getByText('you')).toBeInTheDocument();
  }, 20_000);
  it('says that the time ran out', async () => {
    render(<App lang="en" look="seats" />);
    await press(/^Stalls:/); await press('D4'); await press('Let the time run out');
    expect(screen.getByText('Your time ran out')).toBeInTheDocument();
  });
  it('sells standing places by number', async () => {
    render(<App lang="en" look="event" />);
    await press('Festivals'); await press(/Lake Festival/); await press('Buy tickets'); await press(/^Floor:/); await press('One more'); await press('One more');
    expect(within(screen.getByRole('group', { name: 'Floor' })).getByRole('status')).toHaveTextContent('2');
  });
  it('speaks Turkish throughout, and goes to a view the page asks for', () => {
    render(<App lang="tr" look="seats" />);
    expect(screen.getByRole('button', { name: /^Parter:/ })).toBeInTheDocument();
    for (const look of ['ticket', 'sales', 'hall', 'door', 'artist', 'posts', 'orders']) {
      act(() => { window.dispatchEvent(new CustomEvent('kui:look', { detail: look })); });
      expect(document.body.textContent).not.toMatch(/\b(Seat|Ticket|Row|Order|Venue|Search|Save|Stalls)\b/);
    }
  });
});

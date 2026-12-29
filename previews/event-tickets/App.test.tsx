import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from './App';

const press = (name: string | RegExp) => userEvent.click(screen.getByRole('button', { name }));

describe('the event tickets preview', () => {
  it('goes from a seat to the door, where the second scan is refused', async () => {
    render(<App lang="en" />);
    expect(screen.getByRole('button', { name: 'Continue' })).toBeDisabled();
    await press(/^Stalls:/);
    await press('D4');
    expect(screen.getByRole('timer')).toHaveTextContent(/^5:00$|^4:5/);
    await press('Continue');
    await press(/^Pay \(demo\)/);
    expect(await screen.findByRole('img', { name: /^QR code of ticket DEMO-/ })).toBeInTheDocument();
    await press('Go to the door');
    await press('Scan: Stalls, D4');
    expect(screen.getByRole('status')).toHaveTextContent('Welcome');
    await press('Scan: Stalls, D4');
    expect(screen.getByRole('status')).toHaveTextContent('Already used');
  });
  it('says that the time ran out', async () => {
    render(<App lang="en" look="hold" />);
    await press('Let the time run out');
    expect(screen.getByRole('alert')).toHaveTextContent('Your time ran out');
  });
  it('speaks Turkish throughout, and goes to a view the page asks for', () => {
    render(<App lang="tr" />);
    expect(screen.getByRole('button', { name: /^Parter:/ })).toBeInTheDocument();
    act(() => { window.dispatchEvent(new CustomEvent('kui:look', { detail: 'ticket' })); });
    expect(screen.getAllByText('BİLET')).toHaveLength(2);
    expect(document.body.textContent).not.toMatch(/Seat|Ticket|Row/);
  });
});

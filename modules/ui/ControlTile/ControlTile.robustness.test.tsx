import { describe, it, expect, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ControlButton, ControlSetpoint, ControlSlider } from './index';

// The controls under an impatient hand and live data (next-boilerplate phase 57, part 2): what is being typed or dragged
// is never replaced by a refresh, and the focus is never left on the page.

describe('ControlSetpoint while a number is typed', () => {
  it('keeps the typed text when the live value changes, and Escape takes the live value back into the field', () => {
    const onCommit = vi.fn(() => Promise.resolve());
    const { rerender } = render(<ControlSetpoint title="Set" value={40} onCommit={onCommit} />);
    const field = screen.getByRole('textbox', { name: 'Set' });
    fireEvent.change(field, { target: { value: '4' } });
    rerender(<ControlSetpoint title="Set" value={42.3} onCommit={onCommit} />);
    expect(field).toHaveValue('4');
    fireEvent.change(field, { target: { value: '45' } });
    fireEvent.submit(field.closest('form')!);
    expect(onCommit).toHaveBeenCalledWith(45);
    // after the Apply the field follows the data again
    rerender(<ControlSetpoint title="Set" value={45} onCommit={onCommit} />);
    rerender(<ControlSetpoint title="Set" value={44} onCommit={onCommit} />);
    expect(field).toHaveValue('44');
    fireEvent.change(field, { target: { value: '9' } });
    fireEvent.keyDown(field, { key: 'Escape' });
    expect(field).toHaveValue('44');
  });
});

describe('ControlSlider while it is dragged', () => {
  it('keeps the thumb on the dragged value when the live value changes, and writes that value', async () => {
    const onCommit = vi.fn(() => Promise.resolve());
    const { rerender } = render(<ControlSlider title="Speed" value={20} min={0} max={100} onCommit={onCommit} />);
    const slider = screen.getByRole('slider', { name: 'Speed' });
    fireEvent.change(slider, { target: { value: '70' } });
    rerender(<ControlSlider title="Speed" value={25} min={0} max={100} onCommit={onCommit} />);
    expect(slider).toHaveValue('70');
    fireEvent.pointerUp(slider);
    expect(onCommit).toHaveBeenCalledWith(70);
  });
});

describe('the focus of a control', () => {
  it('comes back to the button after its confirmation is answered (the button was swapped for the question)', async () => {
    const onCommit = vi.fn(() => Promise.resolve());
    render(<ControlButton title="Pump" label="Start" confirm="confirm" onCommit={onCommit} />);
    const start = screen.getByRole('button', { name: 'Start' });
    start.focus();
    fireEvent.click(start);
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Start' })));
  });

  it('is not taken back after the person clicked somewhere else', async () => {
    const onCommit = vi.fn(() => Promise.resolve());
    const { rerender } = render(<><button type="button">elsewhere</button><ControlButton title="Pump" label="Start" onCommit={onCommit} /></>);
    screen.getByRole('button', { name: 'Start' }).focus();
    fireEvent.pointerDown(document.body);
    (document.activeElement as HTMLElement).blur();
    rerender(<><button type="button">elsewhere</button><ControlButton title="Pump 2" label="Start" onCommit={onCommit} /></>);
    await act(async () => { await new Promise((r) => setTimeout(r, 60)); });
    expect(document.activeElement).toBe(document.body);
  });
});

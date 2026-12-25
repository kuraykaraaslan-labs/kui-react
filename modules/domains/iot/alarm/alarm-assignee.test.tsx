import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IotAdapterProvider } from '../api/IotAdapterProvider';
import { IotApiError } from '../api/adapter';
import { AlarmAssigneeControl } from './AlarmAssigneeControl';
import { AlarmEventTimeline } from './AlarmEventTimeline';

/* NB iot-alarm 04: who has an alarm, and the ways to change it. */

const wrap = (ui: React.ReactNode) => render(<IotAdapterProvider adapter={{}} locale="en" timeZone="UTC">{ui}</IotAdapterProvider>);

describe('AlarmAssigneeControl', () => {
  it('shows nobody, offers "Take it", and gives the alarm to the person looking', async () => {
    const onAssign = vi.fn(async () => undefined);
    wrap(<AlarmAssigneeControl title="Tank 2 is too warm" assigned={false} onAssign={onAssign} />);
    expect(screen.getByText('Unassigned')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Take it' }));
    expect(onAssign).toHaveBeenCalledWith('me');
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Alarm assigned'));
  });

  it('names the assignee, hides "Take it" from them, and asks before unassigning', async () => {
    const onAssign = vi.fn(async () => undefined);
    wrap(<AlarmAssigneeControl title="Tank 2 is too warm" assigned assignedToMe onAssign={onAssign} />);
    expect(screen.getByText('You')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Take it' })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Unassign' }));
    expect(await screen.findByText('Take "Tank 2 is too warm" from You?')).toBeInTheDocument();
    const confirm = screen.getAllByRole('button', { name: 'Unassign' }).at(-1)!;
    await userEvent.click(confirm);
    await waitFor(() => expect(onAssign).toHaveBeenCalledWith(null));
  });

  it('says the host\'s refusal instead of swallowing it', async () => {
    const onAssign = vi.fn(async () => { throw new IotApiError('validation', 'This person cannot see the alarm.'); });
    wrap(<AlarmAssigneeControl title="T" assigned={false} onAssign={onAssign} />);
    await userEvent.click(screen.getByRole('button', { name: 'Take it' }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('This person cannot see the alarm.'));
  });

  it('a former member is named so; without onAssign nothing can be changed', () => {
    wrap(<AlarmAssigneeControl title="T" assigned assigneeName={null} />);
    expect(screen.getByText('A former member')).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('AlarmEventTimeline assignment lines', () => {
  it('names the new assignee and the person an alarm was taken from', () => {
    wrap(<AlarmEventTimeline events={[
      { eventId: '1', kind: 'assigned', by: 'Ayşe', at: '2026-12-25T10:00:00Z', assignee: { userId: 'u1', name: 'Ali Saha' } },
      { eventId: '2', kind: 'unassigned', by: 'Ayşe', at: '2026-12-25T11:00:00Z', assignee: { userId: 'u1', name: null } },
    ]} />);
    expect(screen.getByText('Assigned to Ali Saha')).toBeInTheDocument();
    expect(screen.getByText('Taken from A former member')).toBeInTheDocument();
  });
});

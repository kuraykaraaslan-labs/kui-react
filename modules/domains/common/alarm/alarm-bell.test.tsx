import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AlarmAdapterProvider, type AlarmDeps } from './AlarmAdapterProvider';
import { AlarmBellMenu, useAlarmBellSource } from './AlarmBellMenu';
import { ALARM_BELL_REPAIR_MS, AlarmBellSync } from './alarm-bell-state';
import type { AlarmApi } from './adapter';
import type { Alarm, AlarmCounts } from './types';

/* NB docs/concepts/alarm 03.3: the platform's bell over every source. */

const NOW = new Date('2026-12-28T12:00:00Z').getTime();
const ago = (ms: number) => new Date(NOW - ms);
const counts: AlarmCounts = {
  open: 2, acknowledged: 0, bySeverity: { CRITICAL: 1, MAJOR: 1, MINOR: 0, WARNING: 0, INFO: 0 },
  openBySeverity: { CRITICAL: 1, MAJOR: 1, MINOR: 0, WARNING: 0, INFO: 0 },
};
const room: Alarm = {
  alarmId: 'a1', type: 't', severity: 'CRITICAL', status: 'OPEN', title: 'Cold room too warm', sourceType: 'iot.device', sourceId: 'd1',
  sourceName: 'Cold room 2', sourceContext: 'Hall A', openedAt: ago(60_000), occurrences: 1, flapping: false,
};
const line: Alarm = {
  alarmId: 'a2', type: 't', severity: 'MAJOR', status: 'OPEN', title: 'Line 2 stopped', sourceType: 'mes.work_centre', sourceId: 'w2',
  sourceName: 'Filling line 2', openedAt: ago(120_000), occurrences: 1, flapping: false,
};

function apiWith(patch: Partial<AlarmApi> = {}): AlarmApi {
  return {
    list: vi.fn().mockResolvedValue({ items: [room, line], total: 2 }),
    get: vi.fn(), events: vi.fn(), clear: vi.fn(), comment: vi.fn(),
    acknowledge: vi.fn(async (ids: string[]) => ids.map((alarmId) => ({ alarmId, ok: true }))),
    counts: vi.fn().mockResolvedValue(counts),
    ...patch,
  };
}

const hrefs = { alarms: '/alarms', alarm: (id: string) => `/alarms/${id}` };

afterEach(() => vi.useRealTimers());

describe('AlarmBellMenu over every source', () => {
  it('counts the OPEN alarms in the worst one\'s colour and lists each with its source and where it sits', async () => {
    const user = userEvent.setup();
    const api = apiWith();
    render(
      <AlarmAdapterProvider api={api} capabilities={{ canRead: true, canAcknowledge: true }} locale="en">
        <AlarmBellMenu hrefs={hrefs} now={NOW} />
      </AlarmAdapterProvider>,
    );
    const bell = await screen.findByRole('button', { name: 'Alarms: Open (2), most severe open: Critical' });
    expect(bell).toHaveAttribute('data-testid', 'alarm-bell');
    // no live topic: the first answer is asked at once, not after a snapshot
    expect(api.counts).toHaveBeenCalledWith();
    expect(api.list).toHaveBeenCalledWith({ page: 1, pageSize: 5, status: 'active' });
    await user.click(bell);
    expect(await screen.findByText(/Cold room 2 · Hall A · /)).toBeInTheDocument();
    expect(screen.getByText(/Filling line 2 · /)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Line 2 stopped' })).toHaveAttribute('href', '/alarms/a2');
  });

  it('shows nothing to a viewer who may not read alarms', async () => {
    const api = apiWith();
    const { container } = render(
      <AlarmAdapterProvider api={api} capabilities={{ canAcknowledge: true }} locale="en">
        <AlarmBellMenu hrefs={hrefs} now={NOW} />
      </AlarmAdapterProvider>,
    );
    await Promise.resolve();
    expect(container).toBeEmptyDOMElement();
    expect(api.counts).not.toHaveBeenCalled();
  });
});

function SourceProbe({ deps }: { deps: AlarmDeps }) {
  const source = useAlarmBellSource({ hrefs }, deps);
  return <p data-testid="items">{source ? source.items.map((i) => `${i.title} (${i.meta})`).join(' | ') : 'none'}</p>;
}

describe('useAlarmBellSource with its dependencies given', () => {
  it('works without a provider: a kit hands the adapter, live source, capabilities and notify over itself', async () => {
    const deps: AlarmDeps = {
      api: apiWith(), live: null, notify: () => undefined,
      capabilities: { canRead: true, canAcknowledge: false, canClear: false, canComment: false, ready: true, failed: false, retry: () => undefined },
    };
    render(<SourceProbe deps={deps} />);
    await waitFor(() => expect(screen.getByTestId('items')).toHaveTextContent('Cold room too warm (Cold room 2 · Hall A) | Line 2 stopped (Filling line 2)'));
  });
});

describe('AlarmBellSync with any adapter\'s errors', () => {
  it('reads the code of any error: a refusal is final, a 429 waits for its Retry-After', async () => {
    vi.useFakeTimers({ now: NOW });
    const refused = Object.assign(new Error('No'), { code: 'forbidden' });
    const api = { counts: vi.fn().mockRejectedValueOnce(refused).mockResolvedValue(counts), list: vi.fn().mockResolvedValue({ items: [] }) };
    const sync = new AlarmBellSync({ api, limit: 5, onChange: () => undefined });
    sync.start();
    await vi.advanceTimersByTimeAsync(ALARM_BELL_REPAIR_MS * 2);
    expect(api.counts).toHaveBeenCalledTimes(1);
    expect(sync.state.failed).toBe(true);
    sync.stop();

    const limited = { counts: vi.fn().mockRejectedValueOnce({ code: 'rate_limited', retryAfterMs: 90_000 }).mockResolvedValue(counts), list: vi.fn().mockResolvedValue({ items: [] }) };
    const again = new AlarmBellSync({ api: limited, limit: 5, onChange: () => undefined });
    again.start();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(limited.counts).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(31_000);
    expect(limited.counts).toHaveBeenCalledTimes(2);
    expect(again.state.counts?.open).toBe(2);
    again.stop();
  });
});

import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AlarmAdapterProvider } from './AlarmAdapterProvider';
import { AlarmListView } from './AlarmListView';
import { AlarmDetailView } from './AlarmDetailView';
import { acknowledgeAllOpen } from './acknowledgeAll';
import type { AlarmApi, AlarmListQuery } from './adapter';
import type { Alarm } from './types';

/* NB docs/concepts/alarm 03.2: the platform's alarm views over every source (an IoT device and a work centre here). */

const NOW = new Date('2026-12-28T12:00:00Z').getTime();
const ago = (ms: number) => new Date(NOW - ms);
const counts = { open: 2, acknowledged: 0, bySeverity: { CRITICAL: 1, MAJOR: 1, MINOR: 0, WARNING: 0, INFO: 0 } };

const pump: Alarm = {
  alarmId: 'a1', type: 'high_temperature', severity: 'CRITICAL', status: 'OPEN', title: 'Pump 4 too hot', sourceType: 'iot.device',
  sourceId: 'd1', sourceName: 'Pump 4', sourceHref: '/devices/d1', openedAt: ago(60_000), occurrences: 1, flapping: false,
};
const line: Alarm = {
  alarmId: 'a2', type: 'line_stopped', severity: 'MAJOR', status: 'OPEN', title: 'Line 2 stopped', sourceType: 'mes.work_centre',
  sourceId: 'w2', sourceName: 'Line 2', sourceHref: '/work-centres/w2', openedAt: ago(120_000), occurrences: 1, flapping: false,
  facts: [
    { id: 'shift', label: 'Shift', value: 'Night' },
    { id: 'order', label: 'Work order', value: 'WO-118', href: '/orders/118' },
    { id: 'code', label: 'Stop code', value: 'E-17', code: true },
  ],
};

function apiWith(patch: Partial<AlarmApi> = {}): AlarmApi {
  return {
    list: vi.fn(async (q: AlarmListQuery) => {
      const items = [pump, line].filter((a) => !q.sourceType || a.sourceType === q.sourceType);
      return { items: q.pageSize === 1 ? [] : items, total: items.length };
    }),
    get: vi.fn(async (id: string) => (id === 'a2' ? line : pump)),
    events: vi.fn().mockResolvedValue([]),
    acknowledge: vi.fn(async (ids: string[]) => ids.map((alarmId) => ({ alarmId, ok: true }))),
    clear: vi.fn(async (ids: string[]) => ids.map((alarmId) => ({ alarmId, ok: true }))),
    comment: vi.fn().mockResolvedValue(undefined),
    counts: vi.fn().mockResolvedValue(counts),
    sources: vi.fn().mockResolvedValue([{ sourceType: 'iot.device', label: 'Device' }, { sourceType: 'mes.work_centre', label: 'Work centre' }]),
    ...patch,
  };
}

function wrap(ui: React.ReactNode, api: AlarmApi) {
  return render(
    <AlarmAdapterProvider api={api} capabilities={{ canAcknowledge: true, canClear: true, canComment: true }} locale="en" timeZone="UTC">{ui}</AlarmAdapterProvider>,
  );
}

const lastList = (api: AlarmApi) => (api.list as ReturnType<typeof vi.fn>).mock.calls.filter(([q]) => (q as AlarmListQuery).pageSize !== 1).at(-1)?.[0];

describe('AlarmListView over several sources', () => {
  it('names each alarm\'s source and its kind, links it, and filters by the kind of source', async () => {
    const user = userEvent.setup();
    const api = apiWith();
    const onQueryChange = vi.fn();
    wrap(<AlarmListView hrefs={{ alarm: (id) => `/alarms/${id}` }} onQueryChange={onQueryChange} now={NOW} />, api);
    expect(await screen.findByRole('link', { name: 'Line 2' })).toHaveAttribute('href', '/work-centres/w2');
    expect(screen.getByRole('link', { name: 'Pump 4' })).toHaveAttribute('href', '/devices/d1');
    expect(screen.getByText('Work centre')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: /Source/ })).toBeInTheDocument();
    // no live topic: the list says it re-reads
    expect(screen.getByText('Updates every 30 s')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Filters/ }));
    const panel = screen.getByRole('form', { name: 'Filters' });
    await user.selectOptions(within(panel).getByLabelText('Source'), 'mes.work_centre');
    await user.click(within(panel).getByRole('button', { name: 'Apply' }));
    await waitFor(() => expect(lastList(api)).toEqual(expect.objectContaining({ sourceType: 'mes.work_centre', page: 1 })));
    expect(onQueryChange).toHaveBeenLastCalledWith(expect.objectContaining({ sourceType: 'mes.work_centre' }));
    await waitFor(() => expect(screen.queryByText('Pump 4 too hot')).toBeNull());
  });

  it('sorts only by the keys the host sorts by: the Source column is not sortable unless the host says so', async () => {
    wrap(<AlarmListView hrefs={{ alarm: (id) => id }} now={NOW} />, apiWith());
    await screen.findByText('Line 2 stopped');
    expect(within(screen.getByRole('columnheader', { name: /Source/ })).queryByRole('button')).toBeNull();
    expect(within(screen.getByRole('columnheader', { name: /Severity/ })).getByRole('button')).toBeInTheDocument();
  });

  it('with one kind of source offers no Source filter and names no kind', async () => {
    const user = userEvent.setup();
    wrap(<AlarmListView hrefs={{ alarm: (id) => id }} now={NOW} />, apiWith({ sources: vi.fn().mockResolvedValue([{ sourceType: 'iot.device', label: 'Device' }]) }));
    await screen.findByText('Line 2 stopped');
    expect(screen.queryByText('Work centre')).toBeNull();
    await user.click(screen.getByRole('button', { name: /Filters/ }));
    expect(within(screen.getByRole('form', { name: 'Filters' })).queryByLabelText('Source')).toBeNull();
  });

  it('scoped to one originator: no Source column, its own reads and counts, and "Acknowledge all" says it is this item\'s', async () => {
    const user = userEvent.setup();
    const api = apiWith({ list: vi.fn(async (q: AlarmListQuery) => ({ items: q.pageSize === 1 ? [] : [line], total: q.pageSize === 1 ? 3 : 1 })) });
    wrap(<AlarmListView hrefs={{ alarm: (id) => id }} scope={{ sourceType: 'mes.work_centre', sourceId: 'w2' }} embedded now={NOW} />, api);
    await screen.findByText('Line 2 stopped');
    expect(screen.queryByRole('columnheader', { name: /Source/ })).toBeNull();
    expect(lastList(api)).toEqual(expect.objectContaining({ sourceType: 'mes.work_centre', sourceId: 'w2' }));
    expect(api.counts).toHaveBeenCalledWith({ sourceType: 'mes.work_centre', sourceId: 'w2' });
    expect(api.sources).not.toHaveBeenCalled();
    await user.click(await screen.findByRole('button', { name: 'Acknowledge all (3)' }));
    expect(await screen.findByText(/Every alarm of this item open now is acknowledged/)).toBeInTheDocument();
  });
});

describe('acknowledgeAllOpen over a source', () => {
  it('reads the OPEN alarms of the kind of source and the originator it was given', async () => {
    const list = vi.fn().mockResolvedValueOnce({ items: [{ alarmId: 'x', openedAt: ago(1_000) }], total: 1 });
    const acknowledge = vi.fn(async (ids: string[]) => ids.map((alarmId) => ({ alarmId, ok: true })));
    expect(await acknowledgeAllOpen({ list, acknowledge }, { sourceType: 'mes.work_centre', sourceId: 'w2' })).toEqual({ done: 1, skipped: 0 });
    expect(list).toHaveBeenCalledWith({ page: 1, pageSize: 100, status: 'OPEN', sourceType: 'mes.work_centre', sourceId: 'w2' });
  });
});

describe('AlarmDetailView of any source', () => {
  it('shows what it is about and the source\'s facts, links them through the host, and offers no runbook the source does not keep', async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    wrap(<AlarmDetailView alarmId="a2" onNavigate={onNavigate} now={NOW} />, apiWith());
    expect(await screen.findByRole('heading', { name: 'Line 2 stopped' })).toBeInTheDocument();
    const related = screen.getByRole('complementary', { name: 'Related' });
    expect(within(related).getByText('Source')).toBeInTheDocument();
    expect(within(related).getByText('Night')).toBeInTheDocument();
    expect(within(related).getByText('E-17').tagName).toBe('CODE');
    await user.click(within(related).getByRole('link', { name: 'WO-118' }));
    expect(onNavigate).toHaveBeenCalledWith('/orders/118');
    await user.click(within(related).getByRole('link', { name: 'Line 2' }));
    expect(onNavigate).toHaveBeenLastCalledWith('/work-centres/w2');
    expect(screen.queryByRole('button', { name: 'Runbook' })).toBeNull();
  });

  it('a source that keeps runbooks: the button opens the text, else the general steps; the host may add header items', async () => {
    const user = userEvent.setup();
    wrap(
      <AlarmDetailView alarmId="a1" headerMeta={(a) => <div><dt>Kind</dt><dd>{a.sourceType}</dd></div>} now={NOW} />,
      apiWith({ get: vi.fn().mockResolvedValue({ ...pump, sourceLabel: 'Device', runbook: null }) }),
    );
    expect(await screen.findByText('iot.device')).toBeInTheDocument();
    expect(within(screen.getByRole('complementary', { name: 'Related' })).getByText('Device')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Runbook' }));
    expect(await screen.findByText(/No runbook text is set for this alarm/)).toBeInTheDocument();
  });
});

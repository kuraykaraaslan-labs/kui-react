import { describe, expect, it } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createDemoMgmtAdapter } from './demo-mgmt';
import { DeviceManagementPanel } from './DeviceManagementPanel';
import { MgmtApiError } from './mgmt-adapter';
import { MGMT_MESSAGES, flattenMgmtMessages, mgmtMessagesFrom } from './messages';
import { mgmtErrorText } from './MgmtText';
import { appendLogPage, flattenDiag, logSeverityOf, valueText } from './types';

const M = MGMT_MESSAGES;

describe('device management (NB phase 88 MQ1.9)', () => {
  it('flattens diagnostics, words values and keeps each log line once, oldest first', () => {
    expect(flattenDiag({ heap: 1, uplink: { kind: 'lte', rsrp: -98 }, list: [1, 2] })).toEqual([
      { key: 'heap', value: '1' }, { key: 'uplink.kind', value: 'lte' }, { key: 'uplink.rsrp', value: '-98' }, { key: 'list', value: '[1,2]' },
    ]);
    expect(valueText(false)).toBe('false');
    expect(valueText(null)).toBe('');
    expect(logSeverityOf('warn')).toBe('warn');
    expect(logSeverityOf('notice')).toBe('info');
    const a = [{ seq: 2, ts: 1, level: 'info', msg: 'b' }];
    const out = appendLogPage(a, [{ seq: 1, ts: 0, level: 'info', msg: 'a' }, { seq: 2, ts: 1, level: 'info', msg: 'b' }, { seq: 3, ts: 2, level: 'info', msg: 'c' }], 2);
    expect(out.map((l) => l.seq)).toEqual([2, 3]);
  });

  it('words a known reason with what the device said, and builds every text from a host dictionary', () => {
    expect(mgmtErrorText(M, new MgmtApiError('x', 409, 'device_offline'))).toBe(M.errors.device_offline);
    expect(mgmtErrorText(M, new MgmtApiError('x', 0, 'busy', 'cannot cancel now'))).toBe(`${M.errors.busy} (cannot cancel now)`);
    expect(mgmtErrorText(M, new MgmtApiError('boom', 500))).toContain('boom');
    expect(mgmtMessagesFrom((k) => `T:${k}`).status.cancelJob).toBe('T:status.cancelJob');
    expect(Object.keys(flattenMgmtMessages()).length).toBeGreaterThan(50);
  });

  it('says why a device without mgmt has nothing to show, naming what it lacks', async () => {
    render(<DeviceManagementPanel adapter={createDemoMgmtAdapter({ management: { state: 'missing', missing: ['secret.ref'] } })} deviceId="d-1" />);
    expect(await screen.findByText(/does not report secret\.ref/)).toBeTruthy();
    const { container } = render(<DeviceManagementPanel adapter={createDemoMgmtAdapter({ management: { state: 'none' } })} deviceId="d-2" />);
    await waitFor(() => expect(container.querySelector('[data-mgmt-state="none"]')).not.toBeNull());
  });

  it('reads the status when it opens: values, the alarm, the job; reads a job again and cancels it behind a confirmation', async () => {
    render(<DeviceManagementPanel adapter={createDemoMgmtAdapter()} deviceId="d-1" />);
    expect(await screen.findByText('ai1.value')).toBeTruthy();
    expect(screen.getByText('3.2')).toBeTruthy();
    expect(screen.getByText('ai1_open_loop')).toBeTruthy();
    const job = (await screen.findByText('esim.download')).closest('[data-mgmt-job]') as HTMLElement;
    expect(within(job).getByText('40 %')).toBeTruthy();
    await userEvent.click(within(job).getByRole('button', { name: new RegExp(M.status.refreshJob) }));
    expect(await within(job).findByText('50 %')).toBeTruthy();
    await userEvent.click(within(job).getByRole('button', { name: M.status.cancelJob }));
    await userEvent.click(await screen.findByRole('button', { name: M.status.cancelConfirm }));
    expect(await screen.findByText(M.status.cancelled)).toBeTruthy();
    expect(within(job).getByText(M.jobState.cancelled)).toBeTruthy();
    expect(within(job).queryByRole('button', { name: M.status.cancelJob })).toBeNull();
  });

  it('offers no cancel without the right, and shows a device error in words', async () => {
    render(<DeviceManagementPanel adapter={createDemoMgmtAdapter({ canCancel: false })} deviceId="d-1" />);
    const job = (await screen.findByText('esim.download')).closest('[data-mgmt-job]') as HTMLElement;
    expect(within(job).queryByRole('button', { name: M.status.cancelJob })).toBeNull();
    render(<DeviceManagementPanel adapter={createDemoMgmtAdapter({ offline: true })} deviceId="d-2" />);
    expect(await screen.findByText(M.errors.device_offline)).toBeTruthy();
  });

  it('reads the log page after page, and diagnostics as rows', async () => {
    render(<DeviceManagementPanel adapter={createDemoMgmtAdapter({ lines: 150 })} deviceId="d-1" defaultSection="logs" />);
    expect(await screen.findByText(M.logs.empty)).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: M.logs.read }));
    expect(await screen.findByText('100 lines')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: M.logs.more }));
    expect(await screen.findByText(new RegExp(`150 lines · ${M.logs.noMore}`))).toBeTruthy();
  });

  it('reads diagnostics when that section opens', async () => {
    render(<DeviceManagementPanel adapter={createDemoMgmtAdapter()} deviceId="d-1" defaultSection="diagnostics" />);
    expect(await screen.findByText('uplink.rsrp')).toBeTruthy();
    expect(screen.getByText('-98')).toBeTruthy();
  });
});

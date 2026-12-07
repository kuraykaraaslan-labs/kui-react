import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { SecurityActivitySchema, SecurityBackupsSchema, SecurityBlockingSchema, SecurityFirewallSchema, SecurityFleetSchema, SecurityScansSchema } from './types';
import { activityGroup, filterActivity, fleetCounts, fleetState, isIpv6, isNet, netsContain, parseAgents, parseNets, scanState, sortFleet } from './tools';
import { demoSecurityActivity, demoSecurityBackups, demoSecurityBlocking, demoSecurityFirewall, demoSecurityFleet, demoSecurityScans } from './toolsDemo';
import { SecurityBackupsView, formatBytes, snapshotDay } from './SecurityBackupsView';
import { DEFAULT_SECURITY_TOOLS_MESSAGES as M } from './toolsMessages';
import { SecurityActivityView } from './SecurityActivityView';
import { SecurityScansView } from './SecurityScansView';
import { SecurityBlockingView } from './SecurityBlockingView';
import { SecurityFleetView } from './SecurityFleetView';
import { SecurityFirewallView } from './SecurityFirewallView';

describe('contracts', () => {
  it('fill from defaults', () => {
    expect(SecurityActivitySchema.parse({})).toEqual({ keepDays: 90, items: [] });
    expect(SecurityScansSchema.parse({})).toEqual({ runs: [] });
    expect(SecurityBlockingSchema.parse({})).toEqual({ nets: [], agents: [], crawlers: true, countries: [], reputation: true, lists: [], today: { address: 0, agent: 0, 'fake-crawler': 0, country: 0, reputation: 0 }, selfIp: '' });
  });
  it('the demos parse and use documentation addresses only', () => {
    expect(SecurityActivitySchema.parse(demoSecurityActivity())).toEqual(demoSecurityActivity());
    expect(SecurityScansSchema.parse(demoSecurityScans())).toEqual(demoSecurityScans());
    expect(SecurityBlockingSchema.parse(demoSecurityBlocking())).toEqual(demoSecurityBlocking());
    const ips = JSON.stringify([demoSecurityActivity(), demoSecurityBlocking()]).match(/\d+\.\d+\.\d+\.\d+/g) ?? [];
    expect(ips.every((ip) => /^(203\.0\.113|198\.51\.100)\./.test(ip))).toBe(true);
  });
});

describe('helpers', () => {
  it('groups and filters the log, newest first', () => {
    expect(activityGroup('user.role')).toBe('user');
    expect(activityGroup('signin')).toBe('signin');
    const all = filterActivity(demoSecurityActivity().items, '');
    expect(all[0].at >= all[all.length - 1].at).toBe(true);
    expect(filterActivity(demoSecurityActivity().items, 'option').every((r) => r.action.startsWith('option.'))).toBe(true);
  });
  it('accepts addresses and ranges the host accepts, and names the rest', () => {
    for (const ok of ['203.0.113.7', '198.51.100.0/24', '2001:db8::/32', '::1', '2001:db8:0:0:0:0:0:1', '::ffff:203.0.113.7']) expect(isNet(ok)).toBe(true);
    for (const bad of ['203.0.113.256', '203.0.113.0/33', '2001:db8::/129', '1:2:3', '2001:::1', 'example.com', '10.0.0.0/8/1']) expect(isNet(bad)).toBe(false);
    expect(isIpv6('2001:db8::')).toBe(true);
    expect(parseNets(' 203.0.113.7, 203.0.113.7\nnope 2001:db8::/32 ')).toEqual({ nets: ['203.0.113.7', '2001:db8::/32'], invalid: ['nope'] });
  });
  it('cleans patterns like the host', () => {
    expect(parseAgents(' MJ12bot \n\nab\nPetalBot\nmj12bot\n' + 'x'.repeat(300))).toEqual(['mj12bot', 'petalbot']);
  });
  it('finds the viewer\'s own address in a list', () => {
    expect(netsContain('203.0.113.5', ['203.0.113.0/24'])).toBe(true);
    expect(netsContain('203.0.114.5', ['203.0.113.0/24'])).toBe(false);
    expect(netsContain('2001:db8::5', ['2001:DB8::5'])).toBe(true);
    expect(netsContain('', ['0.0.0.0/0'])).toBe(false);
  });
  it('scan states', () => {
    expect(scanState(undefined)).toBe('never');
    expect(scanState({ kind: 'db', at: null, checked: 0, findings: [] })).toBe('never');
    expect(scanState({ kind: 'db', at: '2026-11-30T00:00:00Z', checked: 1, findings: [] })).toBe('clean');
    expect(scanState(demoSecurityScans().runs[0])).toBe('findings');
  });
});

describe('SecurityActivityView', () => {
  it('lists the lines with who, action and address, and filters by group', () => {
    render(<SecurityActivityView activity={demoSecurityActivity()} locale="en-US" />);
    expect(screen.getByRole('region', { name: M.activityTitle })).toBeTruthy();
    expect(screen.getByText(/kept 90 days/)).toBeTruthy();
    expect(screen.getAllByText('support.cem').length).toBeGreaterThan(0);
    fireEvent.change(screen.getByLabelText(M.group), { target: { value: 'option' } });
    const table = screen.getByRole('table');
    expect(within(table).getAllByText('option.changed').length).toBe(2);
    expect(within(table).queryByText('user.role')).toBeNull();
  });
  it('says so when nothing is logged', () => {
    render(<SecurityActivityView activity={{ keepDays: 90, items: [] }} />);
    expect(screen.getByText(M.noActivity)).toBeTruthy();
  });
});

describe('SecurityScansView', () => {
  it('shows each scan\'s state in words and every finding with its rule in words', () => {
    render(<SecurityScansView scans={demoSecurityScans()} locale="en-US" />);
    expect(screen.getByText('3 findings')).toBeTruthy();
    expect(screen.getByText('1 finding')).toBeTruthy();
    expect(screen.getByText('Runs decoded, hidden code')).toBeTruthy();
    expect(screen.getByText('Changed WordPress file')).toBeTruthy();
    expect(screen.queryByRole('button', { name: M.scanNow })).toBeNull();
  });
  it('clean and never-run scans, and Scan now', () => {
    const onScan = vi.fn();
    const scans = demoSecurityScans({ findings: false });
    render(<SecurityScansView scans={{ runs: scans.runs.slice(0, 2) }} onScan={onScan} />);
    expect(screen.getAllByText(M.stateClean)).toHaveLength(2);
    expect(screen.getByText(M.stateNever)).toBeTruthy();
    expect(screen.getByText(M.noFindings)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: M.scanNow }));
    expect(onScan).toHaveBeenCalledTimes(1);
  });
});

describe('SecurityBlockingView', () => {
  it('saves the cleaned settings', () => {
    const onSave = vi.fn();
    render(<SecurityBlockingView blocking={demoSecurityBlocking()} onSave={onSave} locale="en-US" />);
    fireEvent.change(screen.getByLabelText(M.agents), { target: { value: 'MJ12bot\n  AhrefsBot \nmj12bot' } });
    fireEvent.click(screen.getByRole('button', { name: M.save }));
    fireEvent.change(screen.getByLabelText(M.countries), { target: { value: 'kp, ru xx RU' } });
    fireEvent.click(screen.getByRole('button', { name: M.save }));
    expect(onSave).toHaveBeenLastCalledWith({ nets: ['198.51.100.0/24', '2001:db8:dead::/48'], agents: ['mj12bot', 'ahrefsbot'], crawlers: true, countries: ['KP', 'RU'], reputation: true });
    fireEvent.click(screen.getByRole('switch', { name: new RegExp(`^${M.reputation}`) }));
    fireEvent.click(screen.getByRole('button', { name: M.save }));
    expect(onSave).toHaveBeenLastCalledWith(expect.objectContaining({ reputation: false }));
  });
  it('names invalid lines and refuses a list with the viewer\'s own address', () => {
    const onSave = vi.fn();
    render(<SecurityBlockingView blocking={demoSecurityBlocking()} onSave={onSave} />);
    const nets = screen.getByLabelText(M.nets);
    fireEvent.change(nets, { target: { value: '198.51.100.0/24\nnot-an-ip' } });
    expect(screen.getByText(/Not an address or range: not-an-ip/)).toBeTruthy();
    fireEvent.change(nets, { target: { value: '203.0.113.0/24' } });
    expect(screen.getByText(/your own address \(203\.0\.113\.5\)/)).toBeTruthy();
    const save = screen.getByRole('button', { name: M.save }) as HTMLButtonElement;
    expect(save.disabled).toBe(true);
    fireEvent.click(save);
    expect(onSave).not.toHaveBeenCalled();
  });
  it('is read-only without onSave and shows today\'s counts', () => {
    render(<SecurityBlockingView blocking={demoSecurityBlocking()} locale="en-US" />);
    expect(screen.queryByRole('button', { name: M.save })).toBeNull();
    expect(screen.getByText('27')).toBeTruthy();
    expect(screen.getByText(M.today_reputation)).toBeTruthy();
    expect(screen.getByText(/Spamhaus DROP: 1,560 ranges, updated/)).toBeTruthy();
  });
  it('says when a list was never downloaded, has expired or failed', () => {
    const b = { ...demoSecurityBlocking(), lists: [{ source: 'feed' as const, ranges: 3, updatedAt: '2026-11-01T00:00:00Z', expired: true, error: 'HTTP 503' }] };
    render(<SecurityBlockingView blocking={b} locale="en-US" />);
    expect(screen.getByText(/Spamhaus DROP: not downloaded yet/)).toBeTruthy();
    expect(screen.getByText(/expired, not used · last download failed: HTTP 503/)).toBeTruthy();
  });
});

describe('fleet', () => {
  it('the demo parses and holds no address', () => {
    expect(SecurityFleetSchema.parse(demoSecurityFleet())).toEqual(demoSecurityFleet());
    expect(JSON.stringify(demoSecurityFleet())).not.toMatch(/\d+\.\d+\.\d+\.\d+/);
  });
  it('states: unreachable first, findings make an ok site a warning, sorted by need', () => {
    const sites = demoSecurityFleet().sites;
    expect(sites.map(fleetState)).toEqual(['ok', 'warning', 'critical', 'off', 'unreachable']);
    expect(sortFleet(sites).map((s) => s.name)).toEqual(['Example Events', 'Example Blog', 'Example Docs', 'Example Shop (new)', 'Example Store']);
    expect(fleetCounts(sites)).toEqual({ ok: 1, off: 1, warning: 1, critical: 1, unreachable: 1 });
  });
  it('shows each site with its state in words, the error of one that does not answer, and the summary', () => {
    render(<SecurityFleetView fleet={demoSecurityFleet()} locale="en-US" />);
    const table = screen.getByRole('table');
    const rows = within(table).getAllByRole('row').slice(1);
    expect(within(rows[0]).getByText('Example Events')).toBeTruthy();
    expect(within(rows[0]).getByText(M.state_unreachable)).toBeTruthy();
    expect(within(rows[0]).getByText(/key was refused/)).toBeTruthy();
    expect(within(rows[1]).getByText(M.state_critical)).toBeTruthy();
    expect(screen.getByRole('list', { name: '5 sites' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Example Blog' }).getAttribute('href')).toBe('#');
  });
  it('says so with no sites', () => {
    render(<SecurityFleetView fleet={{ generatedAt: null, sites: [] }} />);
    expect(screen.getByText(M.noSites)).toBeTruthy();
  });
});

describe('firewall', () => {
  it('the contract fills from defaults and the demo parses', () => {
    expect(SecurityFirewallSchema.parse({}).mode).toBe('off');
    for (const mode of ['off', 'learn', 'block'] as const) {
      expect(SecurityFirewallSchema.parse(demoSecurityFirewall({ mode }))).toEqual(demoSecurityFirewall({ mode }));
    }
  });
  it('shows the mode in words, the learning end, the hits and Allow', () => {
    const onAllow = vi.fn();
    render(<SecurityFirewallView firewall={demoSecurityFirewall()} locale="en-US" onAllow={onAllow} />);
    expect(screen.getByText(M.modeShort_learn)).toBeTruthy();
    expect(screen.getByText(/Blocks by itself from/)).toBeTruthy();
    expect(screen.getAllByText(M.outcome_learned).length).toBe(3);
    fireEvent.click(screen.getAllByRole('button', { name: M.allowHit })[0]);
    expect(onAllow).toHaveBeenCalledWith({ rule: 'sqli-union', param: 'orderby', path: '/shop/' });
  });
  it('saves the rate limits and the challenge, cleaned', () => {
    const onRateSave = vi.fn();
    render(<SecurityFirewallView firewall={demoSecurityFirewall({ mode: 'block' })} onRateSave={onRateSave} />);
    fireEvent.change(screen.getByLabelText(M.rateAll), { target: { value: '-5' } });
    fireEvent.change(screen.getByLabelText(M.rateNotfound), { target: { value: '30' } });
    fireEvent.click(screen.getByRole('button', { name: M.save }));
    expect(onRateSave).toHaveBeenCalledWith({ all: 0, notfound: 30, action: 'throttle', challenge: true });
    expect(screen.getByText(M.exceptions)).toBeTruthy();
  });
  it('says so when the site cannot count requests cheaply, and is read-only without callbacks', () => {
    render(<SecurityFirewallView firewall={demoSecurityFirewall({ mode: 'off' })} />);
    expect(screen.getByText(M.noFastCounter)).toBeTruthy();
    expect(screen.queryByRole('button', { name: M.save })).toBeNull();
    expect(screen.getAllByText(M.modeShort_off).length).toBeGreaterThan(0);
    expect(screen.getByText(/The last check failed \(HTTP 503\)/)).toBeTruthy();
  });
  it('shows the rule feed: extra rules, switched-off ones, or none yet', () => {
    const { unmount } = render(<SecurityFirewallView firewall={demoSecurityFirewall({ mode: 'block' })} locale="en-US" />);
    expect(screen.getByText(/Rule updates: 7 extra rules, signed feed of/)).toBeTruthy();
    expect(screen.getByText(/Switched off by the feed: xss-tags/)).toBeTruthy();
    unmount();
    render(<SecurityFirewallView firewall={{ ...demoSecurityFirewall(), feed: { on: true, issuedAt: null, rules: 0, disabled: [], error: '' } }} />);
    expect(screen.getByText(/Rule updates: none received yet/)).toBeTruthy();
  });
});

describe('backups', () => {
  it('the contract fills from defaults and the demos parse', () => {
    const d = SecurityBackupsSchema.parse({});
    expect(d.configured).toBe(false);
    expect(d.storage.keepDays).toBe(30);
    for (const state of ['on', 'running', 'empty', 'failed'] as const) {
      expect(SecurityBackupsSchema.parse(demoSecurityBackups({ state }))).toEqual(demoSecurityBackups({ state }));
    }
  });
  it('formats sizes and snapshot days', () => {
    expect(formatBytes(0, 'en-US')).toBe('0 B');
    expect(formatBytes(48_234_496, 'en-US')).toBe('46 MB');
    expect(formatBytes(2_147_483_648, 'en-US')).toBe('2 GB');
    expect(snapshotDay('2026-11-30T00:17:02Z')).toBe('2026-11-30');
  });
  it('saves the storage cleaned; the secret is never shown back and is sent only when typed', () => {
    const onSave = vi.fn();
    render(<SecurityBackupsView backups={demoSecurityBackups()} locale="en-US" onSave={onSave} />);
    const secret = screen.getByLabelText(M.backupSecret) as HTMLInputElement;
    expect(secret.value).toBe('');
    expect(secret.placeholder).toBe(M.backupSecretSaved);
    fireEvent.change(screen.getByLabelText(M.backupKeep), { target: { value: '2' } });
    fireEvent.change(screen.getByLabelText(M.backupExclude), { target: { value: '/wp-content/uploads/videos/\n\n wp-content/cache2 ' } });
    fireEvent.click(screen.getByRole('button', { name: M.backupSaveTest }));
    expect(onSave).toHaveBeenLastCalledWith(expect.objectContaining({ secret: '', keepDays: 7, hour: 3, exclude: ['wp-content/uploads/videos', 'wp-content/cache2'], bucket: 'example-backups' }));
    fireEvent.change(secret, { target: { value: ' new-secret ' } });
    fireEvent.click(screen.getByRole('button', { name: M.backupSaveTest }));
    expect(onSave).toHaveBeenLastCalledWith(expect.objectContaining({ secret: 'new-secret' }));
  });
  it('refuses an endpoint that is not an http(s) address', () => {
    const onSave = vi.fn();
    render(<SecurityBackupsView backups={demoSecurityBackups({ state: 'empty' })} onSave={onSave} />);
    fireEvent.change(screen.getByLabelText(M.backupEndpoint), { target: { value: 'ftp://x' } });
    expect(screen.getByText(M.backupEndpointInvalid)).toBeTruthy();
    expect((screen.getByRole('button', { name: M.backupSaveTest }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText(M.backupNotSetUp)).toBeTruthy();
    expect(screen.queryByText(M.backupSnapshots)).toBeNull();
  });
  it('restores a database only once the snapshot\'s date is typed', () => {
    const onRestoreDatabase = vi.fn();
    const onRestoreFiles = vi.fn();
    render(<SecurityBackupsView backups={demoSecurityBackups()} locale="en-US" onRestoreDatabase={onRestoreDatabase} onRestoreFiles={onRestoreFiles} />);
    const restore = screen.getAllByRole('button', { name: M.backupRestoreDb })[0] as HTMLButtonElement;
    expect(restore.disabled).toBe(true);
    fireEvent.change(screen.getAllByLabelText(M.backupConfirmDate)[0], { target: { value: '2026-11-29' } });
    expect(restore.disabled).toBe(true);
    fireEvent.change(screen.getAllByLabelText(M.backupConfirmDate)[0], { target: { value: '2026-11-30' } });
    fireEvent.click(restore);
    expect(onRestoreDatabase).toHaveBeenCalledWith('store.example.com/snapshots/20261130-001702.kuib');
    fireEvent.click(screen.getAllByRole('button', { name: M.backupRestoreFiles })[1]);
    expect(onRestoreFiles).toHaveBeenCalledWith('store.example.com/snapshots/20261129-001705.kuib');
  });
  it('shows a run in progress, a failed last run, and the recovery key only on request', () => {
    const { unmount } = render(<SecurityBackupsView backups={demoSecurityBackups({ state: 'running' })} locale="en-US" onBackupNow={() => {}} />);
    expect(screen.getByText(/Backing up \(uploading\): 8,412 of 21,730 files, 96 uploaded/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: M.backupNow })).toBeNull();
    unmount();
    const { unmount: u2 } = render(<SecurityBackupsView backups={{ ...demoSecurityBackups(), queued: true }} onBackupNow={() => {}} />);
    expect(screen.getByText(M.backupQueued)).toBeTruthy();
    expect(screen.queryByRole('button', { name: M.backupNow })).toBeNull();
    u2();
    const onUse = vi.fn();
    render(<SecurityBackupsView backups={demoSecurityBackups({ state: 'failed' })} locale="en-US" onBackupNow={() => {}} onUseRecoveryKey={onUse} />);
    expect(screen.getByText(M.backupLastFailed)).toBeTruthy();
    expect(screen.getByText(/SignatureDoesNotMatch/)).toBeTruthy();
    expect(screen.getByText(M.backupRecoveryShow).closest('details')?.open).toBe(false);
    const field = screen.getByLabelText(M.backupRecoveryUse);
    fireEvent.change(field, { target: { value: 'nope' } });
    expect(screen.getByText(M.backupRecoveryInvalid)).toBeTruthy();
    fireEvent.change(field, { target: { value: 'kuib1-' + 'a'.repeat(43) } });
    fireEvent.click(screen.getByRole('button', { name: M.backupRecoveryUseButton }));
    expect(onUse).toHaveBeenCalledWith('kuib1-' + 'a'.repeat(43));
  });
});

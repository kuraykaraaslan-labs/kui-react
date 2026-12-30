import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { DeviceSettings, DeviceSettingsSchema, SettingsSchemaNode, SettingsSection } from '../types/settings';
import { DeviceSettingsView } from './DeviceSettingsView';
import { BaselineEditorDrawer } from './BaselineEditorDrawer';
import { NewJobDrawer } from './NewJobDrawer';
import { AssignmentsDrawer } from './AssignmentsDrawer';
import { JobsView } from './JobsView';
import { JobDetailView } from './JobDetailView';
import type { SettingsFleetAdapter } from './settings-adapter';
import type { SettingsBaseline, SettingsJobView } from '../types/settings';
import { SecretField } from './SecretField';
import { SettingsApiError, type DeviceSettingsAdapter } from './settings-adapter';
import { flattenSettingsMessages, SETTINGS_MESSAGES, settingsMessagesFrom } from './messages';
import { redirectExposesWan, ruleExposesWan, presetFor, sectionWarnings, zonesOf, fieldLabel, valueLabel } from './settings-presets';
import { differences, nodeKind, prepareForEdit, prepareForSave, validateValues } from './settings-schema';

/** The device settings views (next-boilerplate docs/concepts/iot-device-settings 05) over a small manifest shaped like the roltek-420 one. */
const port = { type: 'integer', minimum: 1, maximum: 65535, format: 'port' } as const;
const zone = { type: 'string', maxLength: 32, pattern: '^[a-z][a-z0-9_]{0,31}$' } as const;
const MANIFEST: DeviceSettingsSchema = {
  hash: 'h1', model: 'roltek-420', fw: '1.4.2', released: '2026-10-01', verified: true,
  sections: {
    firewall: { title: { en: 'Firewall', tr: 'Güvenlik duvarı' }, schema: { type: 'object', required: ['zones'], 'x-roltek': { class: 'admin', connectivity: true, restarts: 'service:firewall' }, properties: {
      zones: { type: 'array', maxItems: 16, items: { type: 'object', required: ['name', 'input', 'forward'], properties: { name: zone, networks: { type: 'array', items: zone }, input: { type: 'string', enum: ['ACCEPT', 'REJECT', 'DROP'] }, forward: { type: 'string', enum: ['ACCEPT', 'REJECT', 'DROP'] }, masquerade: { type: 'boolean', default: false } } } },
    } } },
    firewall_redirects: { title: { en: 'Port forwards' }, schema: { type: 'object', required: ['redirects'], 'x-roltek': { class: 'admin', connectivity: true }, properties: {
      redirects: { type: 'array', maxItems: 8, items: { type: 'object', additionalProperties: false, required: ['name', 'proto', 'srcDport', 'destIp', 'destPort'], properties: {
        name: { type: 'string', maxLength: 64 }, enabled: { type: 'boolean', default: true }, src: zone, proto: { type: 'string', enum: ['tcp', 'udp'] }, srcDport: port,
        destIp: { type: 'string', format: 'ipv4' }, destPort: port, exposesWan: { type: 'boolean', default: false, 'x-roltek': { class: 'dangerous' } },
      } } },
    } } },
    wifi: { title: { en: 'Wi-Fi' }, schema: { type: 'object', required: ['ssids'], 'x-roltek': { class: 'admin', restarts: 'network' }, properties: {
      country: { type: 'string', maxLength: 2, 'x-roltek': { remote: false } },
      radios: { type: 'array', maxItems: 3, items: { type: 'object', required: ['band', 'channel'], properties: { band: { type: 'string', enum: ['2g', '5g'] }, channel: { oneOf: [{ const: 'auto' }, { type: 'integer', minimum: 1, maximum: 233 }] } } } },
      ssids: { type: 'array', maxItems: 8, items: { type: 'object', additionalProperties: false, required: ['ssid', 'band', 'security'], properties: {
        ssid: { type: 'string', minLength: 1, maxLength: 32 }, band: { type: 'string', enum: ['2g', '5g'] }, security: { type: 'string', enum: ['open', 'wpa2-psk'] },
        key: { type: 'string', minLength: 8, maxLength: 63, 'x-roltek': { sensitive: true } }, hidden: { type: 'boolean', default: false },
      } } },
    } } },
    lte: { title: { en: 'LTE' }, schema: { type: 'object', required: ['apns', 'activeApn'], 'x-roltek': { class: 'admin', connectivity: true, confirmS: 300, restarts: 'network' }, properties: {
      apns: { type: 'array', maxItems: 8, items: { type: 'object', required: ['name', 'apn'], properties: { name: { type: 'string', maxLength: 32 }, apn: { type: 'string', maxLength: 64 } } } },
      activeApn: { type: 'string', maxLength: 32 },
      bands: { type: 'array', maxItems: 32, items: { type: 'integer', minimum: 1, maximum: 255 }, 'x-roltek': { class: 'dangerous' } },
      mode: { type: 'string', enum: ['auto', '4g', '5g'], 'x-roltek': { class: 'dangerous' } },
    } } },
  },
};
const wifi = MANIFEST.sections.wifi.schema;
const DOCS: Record<string, Record<string, unknown>> = {
  firewall: { zones: [{ name: 'lan', input: 'ACCEPT', forward: 'ACCEPT' }, { name: 'wan', networks: ['wan'], input: 'REJECT', forward: 'REJECT', masquerade: true }] },
  firewall_redirects: { redirects: [] },
  wifi: { country: 'TR', radios: [{ band: '2g', channel: 'auto' }], ssids: [{ ssid: 'Office', band: '2g', security: 'wpa2-psk', key: { set: true } }, { ssid: 'Guest', band: '2g', security: 'wpa2-psk', key: { set: true } }] },
  lte: { apns: [{ name: 'Internet', apn: 'internet' }], activeApn: 'Internet', bands: [1, 3], mode: 'auto' },
};
const section = (id: string, o: Partial<SettingsSection> = {}): SettingsSection => ({
  section: id, title: MANIFEST.sections[id].title ?? null, class: 'admin', manifestHash: 'h1', manifestCurrent: true, state: 'applied', desiredRev: 3,
  desired: structuredClone(DOCS[id]), reportedRev: 3, reported: structuredClone(DOCS[id]), reportedState: 'applied', origin: 'cloud', error: null,
  appliedAt: '2026-11-02T10:00:00Z', drift: false, pendingSince: null, expiresAt: null, ...o,
});
const settings = (o: Partial<DeviceSettings> = {}): DeviceSettings => ({
  deviceId: 'd1', model: 'roltek-420', fw: '1.4.2', supported: true, manifest: { hash: 'h1', verified: true, released: '2026-10-01' }, writable: true,
  sections: Object.keys(MANIFEST.sections).map((id) => section(id)), viewer: { classes: ['operate', 'admin', 'dangerous'] }, ...o,
});
function adapterOf(s: DeviceSettings, write?: DeviceSettingsAdapter['write']): DeviceSettingsAdapter & { write: ReturnType<typeof vi.fn> } {
  return {
    read: vi.fn(async () => structuredClone(s)),
    schema: vi.fn(async () => structuredClone(MANIFEST)),
    history: vi.fn(async () => ({ data: [], total: 0 })),
    write: vi.fn(write ?? (async (_d, id, input) => (input.dryRun
      ? { dryRun: true as const, section: id, rev: 4, class: 'admin' as const, paths: [{ path: 'ssids.0.ssid', before: 'Office', after: 'Shop' }], needsConfirm: false, secrets: 0, manifestHash: 'h1' }
      : { section: id, rev: 4, state: 'pending' as const, delivered: true, manifestHash: 'h1', manifestVerified: true }))),
    reapply: vi.fn(async (_d, id) => ({ section: id, rev: 4, state: 'pending' as const, delivered: true, manifestHash: 'h1', manifestVerified: true })),
  };
}

describe('settings-schema', () => {
  it('tells the kinds of control apart', () => {
    const p = wifi.properties!;
    expect(nodeKind(p.country)).toBe('fixed');
    expect(nodeKind(p.ssids)).toBe('object-list');
    expect(nodeKind(p.ssids.items!.properties!.key)).toBe('secret');
    expect(nodeKind(p.radios.items!.properties!.channel)).toBe('choice');
    expect(nodeKind(MANIFEST.sections.lte.schema.properties!.bands)).toBe('scalar-list');
    expect(nodeKind(p.ssids.items!.properties!.band)).toBe('scalar');
  });

  it('keeps a secret where it was read, finds one that moved and one left blank', () => {
    const edit = prepareForEdit(wifi, DOCS.wifi);
    expect((edit.ssids as Array<Record<string, unknown>>)[1].key).toEqual({ $keep: true, $at: 'ssids.1.key' });
    expect(prepareForSave(wifi, edit)).toMatchObject({ moved: [], blank: [] });
    expect((prepareForSave(wifi, edit).values.ssids as Array<Record<string, unknown>>)[0].key).toEqual({ $keep: true });
    // the first network removed: the second one's password moved to index 0 and cannot be kept by position
    const shifted = { ...edit, ssids: [(edit.ssids as unknown[])[1]] };
    expect(prepareForSave(wifi, shifted).moved).toEqual(['ssids.0.key']);
    const blank = { ...edit, ssids: [{ ...(edit.ssids as Array<Record<string, unknown>>)[0], key: '' }] };
    expect(prepareForSave(wifi, blank).blank).toEqual(['ssids.0.key']);
  });

  it('checks values against the manifest subset before the server does', () => {
    const r = MANIFEST.sections.firewall_redirects.schema;
    const issues = validateValues(r, { redirects: [{ name: 'Cam', proto: 'tcp', srcDport: 70000, destIp: '10.0.0.300', destPort: 80, extra: 1 }] });
    expect(issues.map((i) => `${i.path}:${i.code}`).sort()).toEqual(['redirects.0.destIp:format', 'redirects.0.extra:unknown', 'redirects.0.srcDport:maximum']);
    expect(validateValues(wifi, { ssids: [{ band: '2g', security: 'open' }], radios: [{ band: '2g', channel: 'fast' }] }).map((i) => i.code).sort()).toEqual(['required', 'type']);
    expect(validateValues(wifi, { ssids: [], radios: [{ band: '2g', channel: 36 }] })).toEqual([]);
  });

  it('says where desired and reported differ, a secret only by whether it is set', () => {
    const d = differences(wifi, DOCS.wifi, { ...DOCS.wifi, ssids: [{ ssid: 'Office-old', band: '2g', security: 'wpa2-psk', key: { set: false } }] });
    expect(d.map((x) => x.path)).toEqual(['ssids.0.key', 'ssids.0.ssid', 'ssids.1.band', 'ssids.1.key', 'ssids.1.security', 'ssids.1.ssid']);
    expect(d[0]).toMatchObject({ sensitive: true, desired: true, reported: false });
  });
});

describe('settings-presets', () => {
  const zones = zonesOf(DOCS.firewall);
  it('marks what opens a service to the internet', () => {
    expect(zones).toEqual([{ name: 'lan', wan: false }, { name: 'wan', wan: true }]);
    expect(ruleExposesWan({ src: 'wan', target: 'ACCEPT', proto: 'tcp', destPort: 22 }, zones)).toBe(true);
    expect(ruleExposesWan({ src: 'lan', dest: 'wan', target: 'ACCEPT' }, zones)).toBe(false);
    expect(ruleExposesWan({ src: 'wan', target: 'ACCEPT', enabled: false }, zones)).toBe(false);
    expect(redirectExposesWan({ name: 'Cam', destPort: 554 }, zones)).toBe(true);
    expect(redirectExposesWan({ name: 'Cam', src: 'lan' }, zones)).toBe(false);
    const ctx = { sections: { firewall: DOCS.firewall }, m: SETTINGS_MESSAGES };
    const derived = presetFor('firewall_redirects').lists!.redirects.derive!({ name: 'Cam', srcDport: 8554 }, ctx, MANIFEST.sections.firewall_redirects.schema.properties!.redirects.items!);
    expect(derived.exposesWan).toBe(true);
    expect(sectionWarnings('firewall_redirects', { redirects: [{ name: 'Cam', srcDport: 8554 }] }, ctx)).toEqual(['Cam: Opens port 8554 to the internet.']);
  });
  it('labels from the manifest first, then the kit, then the name', () => {
    expect(fieldLabel(SETTINGS_MESSAGES, 'wifi', 'ssids.ssid', 'ssid', { title: { en: 'SSID', tr: 'Ağ adı' } }, 'tr-TR')).toBe('Ağ adı');
    expect(fieldLabel(SETTINGS_MESSAGES, 'wifi', 'ssids.ssid', 'ssid', {})).toBe('Network name');
    expect(fieldLabel(SETTINGS_MESSAGES, 'x', 'fooBar', 'fooBar', {})).toBe('Foo bar');
    expect(valueLabel(SETTINGS_MESSAGES, 'lte', 'mode', '5g')).toBe('5G only');
    expect(valueLabel(SETTINGS_MESSAGES, 'wifi', 'ssids.band', '5g')).toBe('5 GHz');
  });
});

describe('messages', () => {
  it('translates every text through the host, fields keeping their dots', () => {
    const keys: string[] = [];
    const m = settingsMessagesFrom((k, en) => { keys.push(k); return `T:${en}`; });
    expect(m.fields['wifi.ssids.ssid']).toBe('T:Network name');
    expect(m.fleet.jobState.running).toBe('T:Running');
    expect(keys).toContain('fields.wifi.ssids.ssid');
    expect(keys.length).toBe(Object.keys(flattenSettingsMessages()).length);
  });
});

describe('SecretField', () => {
  it('never shows the value: Change, type, keep the current one', async () => {
    const onChange = vi.fn();
    const kept = { $keep: true, $at: 'ssids.0.key' };
    const { rerender } = render(<SecretField id="k" label="Password" value={kept} onChange={onChange} />);
    expect(screen.getByText('Set')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Change' }));
    expect(onChange).toHaveBeenLastCalledWith('');
    rerender(<SecretField id="k" label="Password" value="" onChange={onChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Keep the current one' }));
    expect(onChange).toHaveBeenLastCalledWith(kept);
  });
});

describe('DeviceSettingsView', () => {
  it('says why a device takes no settings', async () => {
    render(<DeviceSettingsView adapter={adapterOf(settings({ supported: false, reason: 'manifest_unknown', sections: [], model: 'x1', fw: '0.1' }))} deviceId="d1" pollMs={0} />);
    expect(await screen.findByText('The settings of this model are not known yet')).toBeTruthy();
    expect(screen.getByText(/Model x1 with firmware 0.1/)).toBeTruthy();
  });

  it('lists the sections of the manifest with their state, the unverified and read-only notices', async () => {
    const s = settings({ writable: false, manifest: { hash: 'h1', verified: false, released: '2024-01-01' } });
    s.sections[2] = section('wifi', { state: 'pending' });
    s.sections[3] = section('lte', { drift: true });
    render(<DeviceSettingsView adapter={adapterOf(s)} deviceId="d1" pollMs={0} />);
    expect(await screen.findByText('Wi-Fi')).toBeTruthy();
    expect(screen.getAllByText('Unverified settings list').length).toBeGreaterThan(0);
    expect(screen.getByText('Read only: update the firmware to change settings')).toBeTruthy();
    expect(screen.getByText('On its way')).toBeTruthy();
    expect(screen.getByText('Changed on the device')).toBeTruthy();
  });

  it('marks a section a baseline governs, and a detached one with the way back (W8bS-4)', async () => {
    const s = settings();
    s.sections[2] = section('wifi', { governedBy: { assignmentId: 'a1', baselineId: 'b1', baselineName: 'Shop Wi-Fi', detached: false } });
    s.sections[3] = section('lte', { governedBy: { assignmentId: 'a2', baselineId: 'b2', baselineName: 'Field LTE', detached: true } });
    render(<DeviceSettingsView adapter={adapterOf(s)} deviceId="d1" pollMs={0} />);
    expect(await screen.findByText('Baseline: Shop Wi-Fi')).toBeTruthy();
    const detached = screen.getByText('Detached from Field LTE');
    expect(detached.getAttribute('title')).toMatch(/Re-attach it from the profile's Assignments/);
  });

  it('changes an SSID: the row drawer, a dry run, the confirmation, then the write with If-Match and the kept password', async () => {
    const a = adapterOf(settings());
    render(<DeviceSettingsView adapter={a} deviceId="d1" pollMs={0} />);
    await userEvent.click(await screen.findByText('Wi-Fi'));
    const drawer = await screen.findByRole('dialog', { name: 'Wi-Fi settings' });
    expect(within(drawer).getByText(/Set on the device/)).toBeTruthy();
    await userEvent.click(within(drawer).getByText('Office'));
    const row = await screen.findByRole('dialog', { name: /Wi-Fi networks: Office/ });
    const name = within(row).getByLabelText(/Network name/);
    await userEvent.clear(name);
    await userEvent.type(name, 'Shop');
    await userEvent.click(within(row).getByRole('button', { name: 'Done' }));
    await userEvent.click(within(drawer).getByRole('button', { name: 'Save' }));
    const ask = await screen.findByRole('dialog', { name: 'Save these changes?' });
    expect(within(ask).getByText(/Office → Shop/)).toBeTruthy();
    expect(within(ask).getByText(/restarts the device's network/)).toBeTruthy();
    await userEvent.click(within(ask).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(a.write).toHaveBeenCalledTimes(2));
    const [, sectionId, input] = a.write.mock.calls[1];
    expect(sectionId).toBe('wifi');
    expect(input).toMatchObject({ ifMatch: 3 });
    expect(input.values.ssids[0]).toEqual({ ssid: 'Shop', band: '2g', security: 'wpa2-psk', key: { $keep: true } });
    expect(input.values.country).toBe('TR');
  });

  it('opens a section a workspace policy keeps the viewer off read only, with the notice; the others stay editable', async () => {
    const a = adapterOf(settings({ viewer: { classes: ['operate', 'admin', 'dangerous'], deniedSections: ['lte'] } }));
    render(<DeviceSettingsView adapter={a} deviceId="d1" pollMs={0} />);
    await userEvent.click(await screen.findByText('LTE'));
    const drawer = await screen.findByRole('dialog', { name: 'LTE settings' });
    expect(within(drawer).getByText(/Your access lets you see this section but not change it/)).toBeTruthy();
    expect(within(drawer).queryByRole('button', { name: 'Save' })).toBeNull();
  });

  it('asks for the section name typed before a change that can cut the device off', async () => {
    const a = adapterOf(settings(), async (_d, id, input) => (input.dryRun
      ? { dryRun: true, section: id, rev: 4, class: 'dangerous', paths: [{ path: 'mode', before: 'auto', after: '4g' }], needsConfirm: true, secrets: 0, manifestHash: 'h1' }
      : { section: id, rev: 4, state: 'pending', delivered: true, manifestHash: 'h1', manifestVerified: true }));
    render(<DeviceSettingsView adapter={a} deviceId="d1" pollMs={0} />);
    await userEvent.click(await screen.findByText('LTE'));
    const drawer = await screen.findByRole('dialog', { name: 'LTE settings' });
    await userEvent.selectOptions(within(drawer).getByLabelText(/Network mode/), '4g');
    await userEvent.click(within(drawer).getByRole('button', { name: 'Save' }));
    const ask = await screen.findByRole('dialog', { name: 'This change can cut the device off' });
    expect(within(ask).getByText(/undoes it by itself within 300 seconds/)).toBeTruthy();
    const go = within(ask).getByRole('button', { name: 'Save anyway' }) as HTMLButtonElement;
    expect(go.disabled).toBe(true);
    // the dialog takes the focus when it opens; typing before that would lose letters
    await waitFor(() => expect(ask.contains(document.activeElement)).toBe(true));
    await userEvent.type(within(ask).getByLabelText(/Type LTE to confirm/), 'LTE');
    await waitFor(() => expect(go.disabled).toBe(false));
    await userEvent.click(go);
    await waitFor(() => expect(a.write).toHaveBeenCalledTimes(2));
    expect(a.write.mock.calls[1][2]).toMatchObject({ confirm: true, values: { mode: '4g' } });
  });

  it('warns on a port forward that opens a service to the internet', async () => {
    render(<DeviceSettingsView adapter={adapterOf(settings())} deviceId="d1" pollMs={0} />);
    await userEvent.click(await screen.findByText('Port forwards'));
    const drawer = await screen.findByRole('dialog', { name: 'Port forwards settings' });
    await userEvent.click(within(drawer).getByRole('button', { name: /Add/ }));
    const row = await screen.findByRole('dialog', { name: /New entry: Port forwards/ });
    expect(within(row).getByText(/Opens every port to the internet/)).toBeTruthy();
  });

  it('puts the server\'s field paths under the fields', async () => {
    const a = adapterOf(settings(), async () => { throw new SettingsApiError('Some values do not fit the device.', 422, { reason: 'invalid_values', issues: [{ path: 'activeApn', code: 'maxLength' }] }); });
    render(<DeviceSettingsView adapter={a} deviceId="d1" pollMs={0} />);
    await userEvent.click(await screen.findByText('LTE'));
    const drawer = await screen.findByRole('dialog', { name: 'LTE settings' });
    await userEvent.selectOptions(within(drawer).getByLabelText(/Network mode/), '4g');
    await userEvent.click(within(drawer).getByRole('button', { name: 'Save' }));
    expect((await within(drawer).findAllByText('Profile in use: at most 32 characters')).length).toBeGreaterThan(0);
  });
});

function fleetOf(o: Partial<SettingsFleetAdapter> = {}): SettingsFleetAdapter {
  const job: SettingsJobView = {
    job: {
      jobId: 'j1', name: 'Shop Wi-Fi', baselineId: 'b1', sections: {}, selector: { models: ['roltek-420'] }, waveSizes: [1, 3, 21], gates: { minApplied: 0.95, maxReverted: 0.01 },
      onConflict: 'queue', offlineExpiryDays: 7, waveTimeoutMin: 30, confirmDangerous: false, state: 'paused', settling: false, pauseReason: 'gate_failed', currentWave: 1,
      waveStartedAt: 0, createdBy: 'u1', createdAt: 0, finishedAt: null,
    },
    waves: [
      { wave: 0, size: 1, counters: { queued: 0, sent: 0, applied: 1, reverted: 0, rejected: 0, skipped: 0, offline: 0, superseded: 0, total: 1 }, verdict: 'ok', overridden: false },
      { wave: 1, size: 3, counters: { queued: 0, sent: 0, applied: 2, reverted: 1, rejected: 0, skipped: 0, offline: 0, superseded: 0, total: 3 }, verdict: 'gate_failed', overridden: false },
      { wave: 2, size: 21, counters: { queued: 21, sent: 0, applied: 0, reverted: 0, rejected: 0, skipped: 0, offline: 0, superseded: 0, total: 21 }, verdict: null, overridden: false },
    ],
    totals: { queued: 21, sent: 0, applied: 3, reverted: 1, rejected: 0, skipped: 0, offline: 0, superseded: 0, total: 25 },
  };
  return {
    models: vi.fn(async () => [{ model: 'roltek-420', devices: 25, firmwares: ['1.4.2'], manifest: { hash: 'h1', fw: '1.4.2', released: '2026-10-01', verified: true } }]),
    modelSchema: vi.fn(async () => structuredClone(MANIFEST)),
    profiles: vi.fn(async () => []),
    devices: vi.fn(async () => ({ data: [], total: 0 })),
    baselines: { list: vi.fn(), get: vi.fn(), create: vi.fn(async (i) => ({ ...i, baselineId: 'b2', createdBy: null, createdAt: '', updatedAt: '' })), update: vi.fn(async (id, i) => ({ ...i, baselineId: id, createdBy: null, createdAt: '', updatedAt: '' })), remove: vi.fn() },
    jobs: {
      list: vi.fn(), get: vi.fn(async () => ({ ...structuredClone(job), canManage: true })), targets: vi.fn(async () => ({ data: [], total: 0 })), create: vi.fn(),
      pause: vi.fn(), resume: vi.fn(async () => job.job), cancel: vi.fn(),
    },
    ...o,
  } as SettingsFleetAdapter;
}

const MODE_LABEL = new RegExp(`^${SETTINGS_MESSAGES.fields['lte.mode']}`);
describe('SectionEditorDrawer unsaved values', () => {
  it('asks before Close, Escape or the backdrop drop a typed value, and asks the browser before the page goes', async () => {
    render(<DeviceSettingsView adapter={adapterOf(settings())} deviceId="d1" pollMs={0} />);
    await userEvent.click(await screen.findByText('LTE'));
    const drawer = await screen.findByRole('dialog', { name: 'LTE settings' });
    const unload = () => { const e = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(e); return e.defaultPrevented; };
    // nothing typed: Close closes at once
    expect(unload()).toBe(false);
    await userEvent.selectOptions(within(drawer).getByLabelText(MODE_LABEL), '5g');
    expect(unload()).toBe(true);
    await userEvent.keyboard('{Escape}');
    const ask = await screen.findByRole('dialog', { name: 'Discard your changes?' });
    await userEvent.click(within(ask).getByRole('button', { name: 'Keep editing' }));
    expect(screen.getByRole('dialog', { name: 'LTE settings' })).toBeTruthy();
    // the footer's Close (the header's corner button is named Close too)
    await userEvent.click(within(drawer).getAllByRole('button', { name: 'Close' }).at(-1)!);
    const again = await screen.findByRole('dialog', { name: 'Discard your changes?' });
    await userEvent.click(within(again).getByRole('button', { name: 'Discard changes' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'LTE settings' })).toBeNull());
    expect(unload()).toBe(false);
  });

  it('Load again after a conflict replaces the typed values with the section as it now is', async () => {
    const first = settings();
    const newer = settings();
    newer.sections[3] = section('lte', { desiredRev: 4, desired: { ...DOCS.lte, mode: '4g' } });
    let reads = 0;
    const a = adapterOf(first, async () => { throw new SettingsApiError('changed', 412, { reason: 'rev_mismatch', desiredRev: 4 }); });
    a.read = vi.fn(async () => structuredClone(reads++ === 0 ? first : newer));
    render(<DeviceSettingsView adapter={a} deviceId="d1" pollMs={0} />);
    await userEvent.click(await screen.findByText('LTE'));
    const drawer = await screen.findByRole('dialog', { name: 'LTE settings' });
    const mode = within(drawer).getByLabelText(MODE_LABEL) as HTMLSelectElement;
    await userEvent.selectOptions(mode, '5g');
    await userEvent.click(within(drawer).getByRole('button', { name: 'Save' }));
    await userEvent.click(await within(drawer).findByRole('button', { name: 'Load again' }));
    await waitFor(() => expect((within(screen.getByRole('dialog', { name: 'LTE settings' })).getByLabelText(MODE_LABEL) as HTMLSelectElement).value).toBe('4g'));
  });

  it('says why the device refused a change in words, never its raw code', async () => {
    for (const [code, words] of [['bad_params', 'The device refused this change (it cannot use one of the values).'], ['not_a_known_code', 'The device refused this change.']]) {
      const doc = settings();
      doc.sections[3] = section('lte', { state: 'rejected', error: { code } });
      const { unmount } = render(<DeviceSettingsView adapter={adapterOf(doc)} deviceId="d1" pollMs={0} />);
      await userEvent.click(await screen.findByText('LTE'));
      const drawer = await screen.findByRole('dialog', { name: 'LTE settings' });
      expect(within(drawer).getByText(words)).toBeTruthy();
      expect(drawer.textContent).not.toContain(code);
      unmount();
    }
  });
});

describe('BaselineEditorDrawer', () => {
  it('keeps only what is included, never a password', async () => {
    const b: SettingsBaseline = {
      baselineId: 'b1', name: 'Shop Wi-Fi', description: null, models: ['roltek-420'], sections: { wifi: { ssids: [{ ssid: 'Shop', band: '2g', security: 'open' }] } },
      driftPolicy: 'REPORT', offlineExpiryDays: 7, createdBy: null, createdAt: '', updatedAt: '',
    };
    const fleet = fleetOf();
    render(<BaselineEditorDrawer open adapter={fleet} baseline={b} canManage onClose={() => undefined} onSaved={() => undefined} />);
    const drawer = await screen.findByRole('dialog', { name: 'Shop Wi-Fi' });
    await screen.findAllByText('Wi-Fi networks');
    expect(within(drawer).getByText(/Passwords and keys you set here are stored sealed/)).toBeTruthy();
    await userEvent.click(within(drawer).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(fleet.baselines.update).toHaveBeenCalled());
    expect((fleet.baselines.update as ReturnType<typeof vi.fn>).mock.calls[0][1]).toMatchObject({ sections: { wifi: { ssids: [{ ssid: 'Shop', band: '2g', security: 'open' }] } }, models: ['roltek-420'] });
    expect((fleet.baselines.update as ReturnType<typeof vi.fn>).mock.calls[0][1].secrets).toBeUndefined();
    await userEvent.click(within(drawer).getByLabelText(/Include: Wi-Fi networks/));
    await userEvent.click(within(drawer).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(fleet.baselines.update).toHaveBeenCalledTimes(2));
    expect((fleet.baselines.update as ReturnType<typeof vi.fn>).mock.calls[1][1].sections).toEqual({});
  });
});

describe('BaselineEditorDrawer sealed passwords (W8bS-6)', () => {
  const b: SettingsBaseline = {
    baselineId: 'b1', name: 'Office Wi-Fi', description: null, models: ['roltek-420'], sections: { wifi: { ssids: [{ ssid: 'Office', band: '2g', security: 'wpa2-psk' }] } },
    driftPolicy: 'REPORT', offlineExpiryDays: 7, createdBy: null, createdAt: '', updatedAt: '', secrets: [{ section: 'wifi', path: 'ssids.0.key', updatedAt: '2026-11-22T00:00:00Z' }],
  };

  it('a sealed password stays as it is: never in the patch, nothing sent for it; a save that dropped one says which before closing', async () => {
    const fleet = fleetOf();
    const onSaved = vi.fn();
    (fleet.baselines.update as ReturnType<typeof vi.fn>).mockImplementation(async () => ({ ...b, secrets: [], secretsDropped: [{ section: 'wifi', path: 'ssids.0.key' }] }));
    render(<BaselineEditorDrawer open adapter={fleet} baseline={b} canManage onClose={() => undefined} onSaved={onSaved} />);
    const drawer = await screen.findByRole('dialog', { name: 'Office Wi-Fi' });
    await screen.findAllByText('Wi-Fi networks');
    await userEvent.click(within(drawer).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(fleet.baselines.update).toHaveBeenCalled());
    const sent = (fleet.baselines.update as ReturnType<typeof vi.fn>).mock.calls[0][1];
    expect(sent.sections).toEqual({ wifi: { ssids: [{ ssid: 'Office', band: '2g', security: 'wpa2-psk' }] } });
    expect(sent.secrets).toBeUndefined();
    expect(await within(drawer).findByText(/Enter these passwords again: .*wifi\.ssids\.0\.key/)).toBeTruthy();
    expect(onSaved).not.toHaveBeenCalled();
  });
});

describe('BaselineEditorDrawer a sealed password at the top of its section', () => {
  const schema = { hash: 'h2', model: 'roltek-420', fw: '1.4.2', released: '2026-10-01', verified: true, sections: {
    broker: { title: { en: 'Broker' }, schema: { type: 'object', 'x-roltek': { class: 'admin' }, properties: {
      host: { type: 'string', maxLength: 64 }, password: { type: 'string', minLength: 8, maxLength: 63, 'x-roltek': { sensitive: true } },
    } } },
  } } as unknown as DeviceSettingsSchema;
  const b: SettingsBaseline = {
    baselineId: 'b1', name: 'Broker', description: null, models: ['roltek-420'], sections: { broker: { host: 'mqtt.example' } },
    driftPolicy: 'REPORT', offlineExpiryDays: 7, createdBy: null, createdAt: '', updatedAt: '', secrets: [{ section: 'broker', path: 'password', updatedAt: '2026-11-22T00:00:00Z' }],
  };

  it('reopened, the password is still part of the baseline, and a save without touching it keeps it', async () => {
    const fleet = fleetOf({ modelSchema: vi.fn(async () => structuredClone(schema)) });
    render(<BaselineEditorDrawer open adapter={fleet} baseline={b} canManage onClose={() => undefined} onSaved={() => undefined} />);
    const drawer = await screen.findByRole('dialog', { name: 'Broker' });
    const include = await within(drawer).findByLabelText(/Include: Password/);
    expect((include as HTMLInputElement).checked).toBe(true);
    await userEvent.clear(within(drawer).getByLabelText(/^Name/));
    await userEvent.type(within(drawer).getByLabelText(/^Name/), 'Broker 2');
    await userEvent.click(within(drawer).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(fleet.baselines.update).toHaveBeenCalled());
    const sent = (fleet.baselines.update as ReturnType<typeof vi.fn>).mock.calls[0][1];
    expect(sent.sections).toEqual({ broker: { host: 'mqtt.example' } });
    expect(sent.secrets).toBeUndefined();
  });
});

describe('the fleet drawers keep what was typed', () => {
  const b: SettingsBaseline = {
    baselineId: 'b1', name: 'Shop Wi-Fi', description: null, models: ['roltek-420'], sections: { wifi: { ssids: [{ ssid: 'Shop', band: '2g', security: 'open' }] } },
    driftPolicy: 'REPORT', offlineExpiryDays: 7, createdBy: null, createdAt: '', updatedAt: '',
  };
  const fleetWith = () => {
    const f = fleetOf();
    (f.baselines.list as ReturnType<typeof vi.fn>).mockResolvedValue({ data: [b], total: 1, canManage: true });
    return f;
  };

  it('New job: closes at once untouched; after a change Escape and Cancel ask first', async () => {
    const onClose = vi.fn();
    const { unmount } = render(<NewJobDrawer open adapter={fleetWith()} onClose={onClose} onCreated={() => undefined} />);
    let drawer = await screen.findByRole('dialog', { name: 'New job' });
    await userEvent.click(within(drawer).getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    unmount();
    render(<NewJobDrawer open adapter={fleetWith()} onClose={onClose} onCreated={() => undefined} />);
    drawer = await screen.findByRole('dialog', { name: 'New job' });
    await waitFor(() => expect(within(drawer).getByLabelText('Baseline').querySelector('option[value="b1"]')).toBeTruthy());
    await userEvent.selectOptions(within(drawer).getByLabelText('Baseline'), 'b1');
    await userEvent.keyboard('{Escape}');
    const ask = await screen.findByRole('dialog', { name: 'Discard your changes?' });
    await userEvent.click(within(ask).getByRole('button', { name: 'Keep editing' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    await userEvent.click(within(drawer).getByRole('button', { name: 'Cancel' }));
    await userEvent.click(within(await screen.findByRole('dialog', { name: 'Discard your changes?' })).getByRole('button', { name: 'Discard changes' }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('New job: wave sizes "10,abc" and a 150 % gate are refused under their fields and Check stays closed', async () => {
    render(<NewJobDrawer open adapter={fleetWith()} baselineId="b1" onClose={() => undefined} onCreated={() => undefined} />);
    const drawer = await screen.findByRole('dialog', { name: 'New job' });
    await waitFor(() => expect((within(drawer).getByLabelText(/^Job name/) as HTMLInputElement).value).toBe('Shop Wi-Fi'));
    const check = within(drawer).getByRole('button', { name: 'Check' });
    await waitFor(() => expect((check as HTMLButtonElement).disabled).toBe(false));
    await userEvent.click(within(drawer).getByLabelText('My own sizes in percent', { selector: 'input[type="radio"]' }));
    const sizes = within(drawer).getByLabelText('My own sizes in percent', { selector: 'input:not([type="radio"])' });
    await userEvent.clear(sizes);
    await userEvent.type(sizes, '10,abc');
    expect(within(drawer).getByText('Use whole numbers from 1 to 100, separated by commas (at most 10).')).toBeTruthy();
    expect((check as HTMLButtonElement).disabled).toBe(true);
    await userEvent.clear(sizes);
    await userEvent.type(sizes, '10, 50');
    expect((check as HTMLButtonElement).disabled).toBe(false);
    const gate = within(drawer).getByLabelText(/at least this share applied/);
    await userEvent.clear(gate);
    await userEvent.type(gate, '150');
    expect(within(drawer).getByText('Use a number from 0 to 100.')).toBeTruthy();
    expect((check as HTMLButtonElement).disabled).toBe(true);
  });

  it('Baseline editor: after typing, Escape asks first; untouched, Cancel closes at once', async () => {
    const onClose = vi.fn();
    render(<BaselineEditorDrawer open adapter={fleetWith()} baseline={b} canManage onClose={onClose} onSaved={() => undefined} />);
    const drawer = await screen.findByRole('dialog', { name: 'Shop Wi-Fi' });
    await userEvent.click(within(drawer).getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    await userEvent.type(within(drawer).getByLabelText(/^Description/), 'typed');
    await userEvent.keyboard('{Escape}');
    const ask = await screen.findByRole('dialog', { name: 'Discard your changes?' });
    await userEvent.click(within(ask).getByRole('button', { name: 'Discard changes' }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});

describe('BaselineEditorDrawer drift policy', () => {
  it('offers Only show it / Send the baseline again and saves the choice', async () => {
    const b: SettingsBaseline = {
      baselineId: 'b1', name: 'Shop Wi-Fi', description: null, models: ['roltek-420'], sections: { wifi: { ssids: [{ ssid: 'Shop', band: '2g', security: 'open' }] } },
      driftPolicy: 'REPORT', offlineExpiryDays: 7, createdBy: null, createdAt: '', updatedAt: '',
    };
    const fleet = fleetOf();
    render(<BaselineEditorDrawer open adapter={fleet} baseline={b} canManage onClose={() => undefined} onSaved={() => undefined} />);
    const drawer = await screen.findByRole('dialog', { name: 'Shop Wi-Fi' });
    await screen.findAllByText('Wi-Fi networks');
    await userEvent.click(within(drawer).getByLabelText('Send the baseline again'));
    await userEvent.click(within(drawer).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(fleet.baselines.update).toHaveBeenCalled());
    expect((fleet.baselines.update as ReturnType<typeof vi.fn>).mock.calls[0][1]).toMatchObject({ driftPolicy: 'ENFORCE' });
  });
});

describe('AssignmentsDrawer', () => {
  const row = {
    assignmentId: 'a1', baselineId: 'b1', baselineName: 'Shop Wi-Fi', driftPolicy: 'ENFORCE' as const, targetType: 'PROFILE' as const, profileId: 'p1', profileName: 'Shops',
    createdAt: 0, createdBy: null, lastError: null, jobRunning: false, counts: { members: 12, governed: 12, detached: 2, drifting: 3, blocked: 1, enforcements: 4 },
  };
  const assignments = () => ({
    list: vi.fn(async () => ({ data: [structuredClone(row)], canManage: true })),
    create: vi.fn(async (_i: unknown, o: { dryRun?: boolean }) => (o.dryRun
      ? { dryRun: true as const, plan: { devices: 25, excludedByModel: 0, skipped: 0, waveSizes: [1, 3, 21], coverage: [], needsConfirm: false } }
      : { assignment: { assignmentId: 'a2' }, job: null })),
    remove: vi.fn(async () => undefined),
    reattach: vi.fn(async () => ({}) as never),
  });
  const baselines = { data: [{ baselineId: 'b1', name: 'Shop Wi-Fi' }], total: 1 };

  it('lists the assignments with their counts; Remove and Re-attach go through the ConfirmDialog', async () => {
    const api = assignments();
    const fleet = fleetOf({ assignments: api });
    (fleet.baselines.list as ReturnType<typeof vi.fn>).mockResolvedValue(baselines);
    render(<AssignmentsDrawer open adapter={fleet} onClose={() => undefined} />);
    const drawer = await screen.findByRole('dialog', { name: 'Baseline assignments' });
    await within(drawer).findByText('Shops');
    expect(within(drawer).getAllByText('Send again').length).toBeGreaterThan(0);
    await userEvent.click(within(drawer).getAllByRole('button', { name: /Row actions/ })[0]);
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Remove' }));
    const confirm = await screen.findByRole('dialog', { name: 'Remove this assignment?' });
    await userEvent.click(within(confirm).getByRole('button', { name: 'Remove' }));
    await waitFor(() => expect(api.remove).toHaveBeenCalledWith('a1'));
  });

  it('every device: Check first, then the number of devices typed back before anything is stored', async () => {
    const api = assignments();
    const fleet = fleetOf({ assignments: api });
    (fleet.baselines.list as ReturnType<typeof vi.fn>).mockResolvedValue(baselines);
    render(<AssignmentsDrawer open adapter={fleet} onClose={() => undefined} />);
    const drawer = await screen.findByRole('dialog', { name: 'Baseline assignments' });
    await within(drawer).findByRole('option', { name: 'Shop Wi-Fi' });
    await userEvent.selectOptions(within(drawer).getByLabelText('Baseline'), 'b1');
    await userEvent.click(within(drawer).getByLabelText('Every device'));
    expect((within(drawer).getByRole('button', { name: 'Assign' }) as HTMLButtonElement).disabled).toBe(true);
    await userEvent.click(within(drawer).getByRole('button', { name: 'Check' }));
    expect(await within(drawer).findByText(/25 devices get this baseline now/)).toBeTruthy();
    await userEvent.click(within(drawer).getByRole('button', { name: 'Assign' }));
    const confirm = await screen.findByRole('dialog', { name: 'Assign this baseline?' });
    const go = within(confirm).getByRole('button', { name: 'Assign' }) as HTMLButtonElement;
    expect(go.disabled).toBe(true);
    await userEvent.type(within(confirm).getByRole('textbox'), '25');
    await userEvent.click(go);
    await waitFor(() => expect(api.create).toHaveBeenCalledTimes(2));
    expect(api.create.mock.calls[1][0]).toEqual({ baselineId: 'b1', target: { type: 'ALL' }, confirmCount: 25 });
    expect(await within(drawer).findByText(/Devices that join later get the baseline/)).toBeTruthy();
  });

  it('every device with no device in it yet still asks, by name, with the number typed back (0)', async () => {
    const api = assignments();
    api.create.mockImplementation(async (_i: unknown, o: { dryRun?: boolean }) => (o.dryRun ? { dryRun: true as const, plan: null } : { assignment: { assignmentId: 'a2' }, job: null }) as never);
    const fleet = fleetOf({ assignments: api });
    (fleet.baselines.list as ReturnType<typeof vi.fn>).mockResolvedValue(baselines);
    render(<AssignmentsDrawer open adapter={fleet} onClose={() => undefined} />);
    const drawer = await screen.findByRole('dialog', { name: 'Baseline assignments' });
    await within(drawer).findByRole('option', { name: 'Shop Wi-Fi' });
    await userEvent.selectOptions(within(drawer).getByLabelText('Baseline'), 'b1');
    await userEvent.click(within(drawer).getByLabelText('Every device'));
    await userEvent.click(within(drawer).getByRole('button', { name: 'Check' }));
    await within(drawer).findByText(/No device is in this group yet/);
    await userEvent.click(within(drawer).getByRole('button', { name: 'Assign' }));
    const confirm = await screen.findByRole('dialog', { name: 'Assign this baseline?' });
    const go = within(confirm).getByRole('button', { name: 'Assign' }) as HTMLButtonElement;
    expect(go.disabled).toBe(true);
    await userEvent.type(within(confirm).getByRole('textbox'), '0');
    await userEvent.click(go);
    await waitFor(() => expect(api.create).toHaveBeenCalledTimes(2));
    expect(api.create.mock.calls[1][0]).toEqual({ baselineId: 'b1', target: { type: 'ALL' }, confirmCount: 0 });
  });
});

describe('Support by model', () => {
  const outcomes = [{ model: 'roltek-420', fw: '1.4.2', applied: 80, reverted: 20, rejected: 2, expired: 1, needsReview: 3, workspaces: 2, revertShare: 0.2 }];
  it('shows the button only to a host that passes supportModels and showSupport; the drawer lists the outcomes and changes the window', async () => {
    const fleet = fleetOf();
    fleet.jobs.list = vi.fn(async () => ({ data: [], total: 0, canManage: false }));
    const { unmount } = render(<JobsView adapter={fleet} jobHref={(id) => `/j/${id}`} showSupport />);
    expect(screen.queryByRole('button', { name: 'Support by model' })).toBeNull();
    unmount();
    const supportModels = vi.fn(async (days: number) => ({ days, data: outcomes }));
    render(<JobsView adapter={{ ...fleet, supportModels }} jobHref={(id) => `/j/${id}`} showSupport />);
    await userEvent.click(await screen.findByRole('button', { name: 'Support by model' }));
    const drawer = await screen.findByRole('dialog', { name: 'Settings outcomes by model' });
    expect(await within(drawer).findByText('roltek-420')).toBeTruthy();
    expect(within(drawer).getByText('20 %')).toBeTruthy();
    expect(supportModels).toHaveBeenCalledWith(7, expect.anything());
    await userEvent.selectOptions(within(drawer).getByLabelText('Period'), '30');
    await waitFor(() => expect(supportModels).toHaveBeenLastCalledWith(30, expect.anything()));
  });
});

describe('JobDetailView', () => {
  it('says why a job paused and asks before going on past a failed wave', async () => {
    const fleet = fleetOf();
    render(<JobDetailView adapter={fleet} jobId="j1" pollMs={0} />);
    expect(await screen.findByText(/wave 2 did not pass its check \(66.7 % applied, 33.3 % undone\)/)).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Go on anyway' }));
    const ask = await screen.findByRole('dialog', { name: 'Go on past a failed wave?' });
    expect(within(ask).getByText(/This is recorded/)).toBeTruthy();
    await userEvent.click(within(ask).getByRole('button', { name: 'Go on anyway' }));
    await waitFor(() => expect(fleet.jobs.resume).toHaveBeenCalledWith('j1'));
  });

  it('says a job paused because the person who started it left, and resumes it without the gate dialog', async () => {
    const fleet = fleetOf();
    const base = await fleetOf().jobs.get('j1');
    (fleet.jobs.get as ReturnType<typeof vi.fn>).mockImplementation(async () => ({ ...base, job: { ...base.job, pauseReason: 'creator_left' as const } }));
    render(<JobDetailView adapter={fleet} jobId="j1" pollMs={0} />);
    expect(await screen.findByText(/no longer a member of this workspace/)).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Resume' }));
    await waitFor(() => expect(fleet.jobs.resume).toHaveBeenCalledWith('j1'));
  });

  it('says a job paused because its creator\'s role changed, and resumes it without the gate dialog (W8bS-5)', async () => {
    const fleet = fleetOf();
    const base = await fleetOf().jobs.get('j1');
    (fleet.jobs.get as ReturnType<typeof vi.fn>).mockImplementation(async () => ({ ...base, job: { ...base.job, pauseReason: 'creator_rights_changed' as const } }));
    render(<JobDetailView adapter={fleet} jobId="j1" pollMs={0} />);
    expect(await screen.findByText(/role of the person who started this job changed/)).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Resume' }));
    await waitFor(() => expect(fleet.jobs.resume).toHaveBeenCalledWith('j1'));
  });
});

void (null as unknown as SettingsSchemaNode);

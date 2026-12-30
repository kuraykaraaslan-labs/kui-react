import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IotApiError } from '../api/adapter';
import { RpcSendPanel } from '../rpc/RpcSendPanel';
import { IOT_MESSAGES } from '../messages';
import type { DeviceSettings, DeviceSettingsSchema, SettingClass, SettingsSchemaNode } from '../types/settings';
import { SETTINGS_MESSAGES } from './messages';
import type { DeviceSettingsAdapter } from './settings-adapter';
import { formModelOf, type FormField } from './settings-form-model';
import { WriteValueForm } from './WriteValueForm';
import { searchWriteTargets, sectionWithValue, writeTargetsOf, writeValueIssues, writeValueOf } from './write-value-model';
import { WRITE_VALUE_MESSAGES_TR } from './write-value.messages.tr';

/*
 * "Write a value" (NB phase 88, owner 2026-12-14): the targets come from the settings-form contract fixtures (NB contract 13, MQ11.14,
 * the pinned copy beside the settings form model) with points added; the form writes a point through `writePoints` and a setting as a
 * desired change of its section (dry run, then the write with the section's rev), and the command panel offers it first.
 */

interface Fixture { name: string; locale: string; classes: SettingClass[] | null; manifest: DeviceSettingsSchema }
const doc = JSON.parse(readFileSync(join(__dirname, 'contracts', 'settings-form.fixtures.json'), 'utf8')) as { fixtures: Fixture[] };
const fixture = (name: string) => doc.fixtures.find((f) => f.name === name)!;
const RELAY: SettingsSchemaNode = { type: 'boolean', 'x-roltek': { remote: true, class: 'operate' } };

/** The meter of the `agent-meter` fixture, with three points: one it takes from the cloud, one dangerous, its own reading. */
function meterSchema(): DeviceSettingsSchema {
  const m = structuredClone(fixture('agent-meter').manifest);
  m.points = {
    ...(m.points ?? {}),
    'relay.out1': { title: { en: 'Output 1', tr: 'Çıkış 1' }, schema: RELAY },
    'pump.mode': { title: { en: 'Pump mode' }, schema: { type: 'string', enum: ['auto', 'manual'], 'x-roltek': { remote: true, class: 'dangerous' } } },
    'meter.secret': { schema: { type: 'string', 'x-roltek': { remote: true, sensitive: true } } },
  };
  return m;
}

function settingsOf(classes: SettingClass[] | null, over: Partial<DeviceSettings> = {}): DeviceSettings {
  return {
    deviceId: 'd1', model: 'modbus-energy-meter', fw: 'tpl-1.2', supported: true, writable: true,
    sections: [
      { section: 'meter', title: null, class: 'admin', manifestHash: null, manifestCurrent: true, state: 'applied', desiredRev: 3, desired: { modbus_address: 7, ct_ratio: 100, wiring: '3p4w' }, reportedRev: 3, reported: { modbus_address: 7, ct_ratio: 100, wiring: '3p4w', serial_number: 'SN1' }, reportedState: 'applied', origin: 'cloud', error: null, appliedAt: null, drift: false, pendingSince: null, expiresAt: null },
      { section: 'limits', title: null, class: 'operate', manifestHash: null, manifestCurrent: true, state: 'applied', desiredRev: 5, desired: { max_power: 50, alarm_on: true }, reportedRev: 5, reported: { max_power: 50, alarm_on: true }, reportedState: 'applied', origin: 'cloud', error: null, appliedAt: null, drift: false, pendingSince: null, expiresAt: null },
    ],
    ...(classes ? { viewer: { classes } } : {}),
    ...over,
  };
}

function adapterOf(schema: DeviceSettingsSchema, settings: DeviceSettings, o: { points?: boolean } = {}) {
  const a = {
    read: vi.fn(async () => structuredClone(settings)),
    schema: vi.fn(async () => structuredClone(schema)),
    history: vi.fn(async () => ({ data: [], total: 0 })),
    write: vi.fn(async (_d: string, section: string, input: { dryRun?: boolean }) => (input.dryRun
      ? { dryRun: true as const, section, rev: 6, class: 'operate' as const, paths: [], needsConfirm: false, secrets: 0, manifestHash: 'h' }
      : { section, rev: 6, state: 'pending' as const, delivered: true, manifestHash: 'h', manifestVerified: true })),
    reapply: vi.fn(),
    ...(o.points === false ? {} : { writePoints: vi.fn(async (_d: string, input: { values: Record<string, unknown> }) => ({ rpcId: 'r1', status: 'QUEUED', keys: Object.keys(input.values) })) }),
  };
  return a as unknown as DeviceSettingsAdapter & { write: ReturnType<typeof vi.fn>; writePoints?: ReturnType<typeof vi.fn> };
}

describe('write targets (the model)', () => {
  it('offers the writable points and the scalar settings, with the viewer\'s classes judged (agent-meter, operate)', () => {
    const f = fixture('agent-meter');
    const t = writeTargetsOf(meterSchema(), settingsOf(f.classes), { locale: 'en', canWritePoints: true });
    const byKey = Object.fromEntries(t.map((x) => [x.key, x]));
    // points first; meter.power (no remote: true) and the secret point are left out
    expect(t.filter((x) => x.kind === 'point').map((x) => x.key)).toEqual(['relay.out1', 'pump.mode']);
    expect(byKey['relay.out1']).toMatchObject({ widget: 'switch', class: 'operate', label: 'Output 1' });
    expect(byKey['pump.mode']).toMatchObject({ widget: 'select', class: 'dangerous', blocked: 'class', enum: ['auto', 'manual'] });
    // settings: the read-only serial number is left out; admin values are listed but blocked for an operator
    expect(t.filter((x) => x.kind === 'setting').map((x) => x.key)).toEqual([
      'meter.modbus_address', 'meter.ct_ratio', 'meter.nominal_voltage', 'meter.wiring', 'limits.max_power', 'limits.alarm_on', 'limits.note',
    ]);
    expect(byKey['meter.ct_ratio']).toMatchObject({ widget: 'number', unit: 'A/A', minimum: 1, maximum: 10000, step: 1, blocked: 'class', current: 100 });
    expect(byKey['limits.max_power']).toMatchObject({ widget: 'number', unit: 'kW', current: 50 });
    expect(byKey['limits.max_power'].blocked).toBeUndefined();
    expect(byKey['limits.alarm_on']).toMatchObject({ widget: 'switch', label: 'Alarm when exceeded', current: true });
    expect(byKey['limits.note']).toMatchObject({ widget: 'text', maxLength: 64, blocked: 'class' });
  });

  it('every setting target is a scalar field of the contract\'s form model, with its widget and class (all fixtures)', () => {
    for (const f of doc.fixtures) {
      const fields = new Map<string, FormField>();
      for (const s of formModelOf(f.manifest, { locale: f.locale, classes: f.classes }).sections) {
        const walk = (list: FormField[]) => { for (const x of list) { fields.set(`${s.section}.${x.path}`, x); if (x.widget === 'group') walk(x.fields ?? []); } };
        walk(s.fields);
      }
      for (const t of writeTargetsOf(f.manifest, settingsOf(f.classes, { sections: [] }), { locale: f.locale }).filter((x) => x.kind === 'setting')) {
        const field = fields.get(t.key);
        expect(field, `${f.name} ${t.key}`).toBeDefined();
        expect(field!.widget, `${f.name} ${t.key}`).toBe(t.widget);
        expect(field!.class).toBe(t.class);
        expect(field!.readOnly).toBeUndefined();
        expect(field!.writeOnly).toBeUndefined();
        expect(!!field!.locked, `${f.name} ${t.key}`).toBe(t.blocked === 'class');
      }
      // and every plain scalar field of the model is offered
      const offered = new Set(writeTargetsOf(f.manifest, null, { locale: f.locale }).map((t) => t.key));
      for (const [k, field] of fields) if (['text', 'number', 'switch', 'select'].includes(field.widget)) expect(offered.has(k), `${f.name} ${k}`).toBe(true);
    }
  });

  it('blocks points without a point API, a denied section and a firmware past its support window', () => {
    const schema = meterSchema();
    expect(writeTargetsOf(schema, settingsOf(null), {}).find((t) => t.key === 'relay.out1')!.blocked).toBe('points_unavailable');
    const denied = writeTargetsOf(schema, settingsOf(['operate'], { viewer: { classes: ['operate'], deniedSections: ['limits'] } }), { canWritePoints: true });
    expect(denied.find((t) => t.key === 'limits.max_power')!.blocked).toBe('section_denied');
    expect(writeTargetsOf(schema, settingsOf(null, { writable: false }), { canWritePoints: true }).find((t) => t.key === 'limits.max_power')!.blocked).toBe('not_writable');
  });

  it('searches keys, names and sections; reads typed values; pre-checks them; sets one path of a section', () => {
    const t = writeTargetsOf(meterSchema(), settingsOf(null), { locale: 'en', canWritePoints: true });
    expect(searchWriteTargets(t, 'POWER').map((x) => x.key)).toEqual(['limits.max_power']);
    expect(searchWriteTargets(t, 'limits').length).toBe(3);
    const max = t.find((x) => x.key === 'limits.max_power')!;
    expect(writeValueOf(max, '12,5')).toBe(12.5);
    expect(writeValueIssues(max, 2000)).toEqual([{ path: '', code: 'maximum', limit: 1000 }]);
    expect(writeValueIssues(max, writeValueOf(max, ''))).toEqual([{ path: '', code: 'required' }]);
    expect(writeValueOf(t.find((x) => x.key === 'relay.out1')!, true)).toBe(true);
    expect(sectionWithValue({ a: 1, g: { b: 2, c: 3 } }, 'g.b', 9)).toEqual({ a: 1, g: { b: 9, c: 3 } });
  });

  it('has a Turkish text for every "Write a value" text', () => {
    expect(Object.keys(WRITE_VALUE_MESSAGES_TR.settings.write).sort()).toEqual(Object.keys(SETTINGS_MESSAGES.write).sort());
    for (const k of Object.keys(WRITE_VALUE_MESSAGES_TR.rpc)) expect((IOT_MESSAGES.rpc as Record<string, string>)[k]).toBeTypeOf('string');
  });
});

describe('WriteValueForm', () => {
  it('writes a point through writePoints and reads the current values on request', async () => {
    const user = userEvent.setup();
    const adapter = adapterOf(meterSchema(), settingsOf(['operate']));
    const onWritten = vi.fn();
    render(<WriteValueForm deviceId="d1" adapter={adapter} onWritten={onWritten} readPoints={async () => ({ 'relay.out1': true })} />);
    await user.click(await screen.findByRole('button', { name: 'Read current values' }));
    // picked with the value read: the switch starts from it
    await waitFor(() => expect(screen.getByRole('button', { name: 'Read current values' })).toBeEnabled());
    await user.click(await screen.findByRole('button', { name: /Output 1/ }));
    expect(screen.getByText('Current value: On')).toBeInTheDocument();
    await user.click(screen.getByLabelText('Value'));
    await user.click(screen.getByRole('button', { name: 'Write' }));
    await waitFor(() => expect(adapter.writePoints).toHaveBeenCalledWith('d1', { values: { 'relay.out1': false } }));
    expect(await screen.findByText(SETTINGS_MESSAGES.write.writtenPoint)).toBeInTheDocument();
    expect(onWritten).toHaveBeenCalledWith({ kind: 'point', key: 'relay.out1', rpcId: 'r1' });
    expect(adapter.write).not.toHaveBeenCalled();
  });

  it('writes a setting as its section\'s desired change: a dry run, then the write with the rev; Open in Settings', async () => {
    const user = userEvent.setup();
    const adapter = adapterOf(meterSchema(), settingsOf(['operate']));
    render(<WriteValueForm deviceId="d1" adapter={adapter} settingsHref={(s) => `/settings#${s}`} />);
    await user.type(await screen.findByLabelText('Search keys'), 'max_power');
    await user.click(screen.getByRole('button', { name: /max_power/i }));
    expect(screen.getByRole('link', { name: 'Open in Settings' })).toHaveAttribute('href', '/settings#limits');
    const value = screen.getByLabelText('Value');
    await user.clear(value);
    await user.type(value, '2000');
    await user.click(screen.getByRole('button', { name: 'Write' }));
    expect(await screen.findByText('Max power: at most 1000')).toBeInTheDocument();
    expect(adapter.write).not.toHaveBeenCalled();
    await user.clear(value);
    await user.type(value, '75');
    await user.click(screen.getByRole('button', { name: 'Write' }));
    await waitFor(() => expect(adapter.write).toHaveBeenCalledTimes(2));
    expect(adapter.write.mock.calls[0]).toEqual(['d1', 'limits', { values: { max_power: 75, alarm_on: true }, ifMatch: 5, dryRun: true }]);
    expect(adapter.write.mock.calls[1]).toEqual(['d1', 'limits', { values: { max_power: 75, alarm_on: true }, ifMatch: 5 }]);
    expect(await screen.findByText(SETTINGS_MESSAGES.write.writtenSetting)).toBeInTheDocument();
  });

  it('a dangerous point asks for the typed key first; a blocked one is disabled with the reason', async () => {
    const user = userEvent.setup();
    const adapter = adapterOf(meterSchema(), settingsOf(null));
    render(<WriteValueForm deviceId="d1" adapter={adapter} />);
    await user.click(await screen.findByRole('button', { name: /Pump mode/ }));
    await user.selectOptions(screen.getByLabelText('Value'), 'manual');
    await user.click(screen.getByRole('button', { name: 'Write' }));
    const dialog = await screen.findByRole('dialog');
    expect(adapter.writePoints).not.toHaveBeenCalled();
    await user.type(within(dialog).getByLabelText('Type pump.mode to confirm'), 'pump.mode');
    await user.click(within(dialog).getByRole('button', { name: 'Write anyway' }));
    await waitFor(() => expect(adapter.writePoints).toHaveBeenCalledWith('d1', { values: { 'pump.mode': 'manual' }, confirm: true }));
  });

  it('lists what an operator may not write, disabled with the reason', async () => {
    render(<WriteValueForm deviceId="d1" adapter={adapterOf(meterSchema(), settingsOf(['operate']), { points: false })} />);
    const note = await screen.findByRole('button', { name: /Pump mode/ });
    expect(note).toBeDisabled();
    expect(within(note).getByText(SETTINGS_MESSAGES.write.blockedPoints)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /CT ratio|Ct ratio/ })).toBeDisabled();
  });
});

describe('RpcSendPanel with "Write a value"', () => {
  it('offers it first and opens on it; a raw refusal lists the writable keys and the settings keys', async () => {
    const user = userEvent.setup();
    const onSend = vi.fn(async () => {
      throw new IotApiError('forbidden', 'Not a writable point.', { details: { reason: 'point_not_writable', writable: ['relay.out1', 'fan.speed'], settingsKeys: ['limits.max_power'] } });
    });
    render(<RpcSendPanel commands={[]} canSendRaw onSend={onSend} writeValue={<p>the form</p>} />);
    const select = screen.getByLabelText('Command') as HTMLSelectElement;
    expect([...select.options].map((o) => o.value).slice(0, 2)).toEqual(['', '__write__']);
    expect(select.value).toBe('__write__');
    expect(screen.getByTestId('rpc-write-value')).toHaveTextContent('the form');
    expect(screen.queryByRole('button', { name: 'Send' })).toBeNull();
    await user.selectOptions(select, '__custom__');
    await user.click(screen.getByRole('button', { name: 'Send' }));
    const note = await screen.findByTestId('rpc-refusal-keys');
    expect(note).toHaveTextContent('Keys you can write on this device: relay.out1, fan.speed');
    expect(note).toHaveTextContent('limits.max_power: settings of this device.');
    await user.click(within(note).getByRole('button', { name: 'Write a value' }));
    expect(select.value).toBe('__write__');
  });

  it('without writeValue nothing changes: no such choice', () => {
    render(<RpcSendPanel commands={[]} canSendRaw onSend={vi.fn()} />);
    expect([...(screen.getByLabelText('Command') as HTMLSelectElement).options].map((o) => o.value)).not.toContain('__write__');
  });
});

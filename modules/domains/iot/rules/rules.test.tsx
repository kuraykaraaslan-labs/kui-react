import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import type { RuleDefinition, RuleItem, RuleMode, RuleScope } from '../types/rules';
import { ModeSwitch } from './ModeSwitch';
import { PlaceCommands } from './PlaceCommands';
import { RuleEditor } from './RuleEditor';
import { RuleHistory } from './RuleHistory';
import { RuleList } from './RuleList';
import { RuleStatusChip } from './RuleStatusChip';
import { countdown, ruleState, when } from './rule-format';
import { READY_KEYS, readyLabel, readyRule } from './rule-ready';
import { draftProblems, firstEquipmentAction, stepWords } from './rule-draft';
import { ActionList, severityLabel } from './RuleRows';
import { IOT_MESSAGES } from '../messages';

/** The Rules card's components (docs/concepts/iot-rules 05): sentences by name, Manual / Auto, the list, the commands. */
const NOW = new Date('2026-11-02T12:00:00Z').getTime();
const scope: RuleScope = {
  place: { type: 'asset', id: 'a1', name: 'Station 3', hasLocation: true },
  devices: [
    { deviceId: 'd1', name: 'Room 1', profileId: 'p1', values: [{ key: 'temperature', label: 'Temperature', sample: 29.4 }] },
    { deviceId: 'd2', name: 'Fan 1', profileId: 'p2', values: [] },
  ],
  deviceTypes: [
    { profileId: 'p1', name: 'Climate sensor', deviceCount: 1, commands: [] },
    { profileId: 'p2', name: 'Fan', deviceCount: 1, commands: [
      { method: 'fan.set', label: 'Fan on', tier: 'basic', highImpact: false, cardCanSend: true, paramsSchema: { speed: { label: 'Speed', type: 'number', required: true } } },
      { method: 'sys.reboot', label: 'Reboot', tier: 'critical', highImpact: true, cardCanSend: false, paramsSchema: {} },
    ] },
  ],
  roles: ['OWNER', 'ADMIN', 'USER'],
};
const rule = (o: Partial<RuleItem> = {}): RuleItem => ({
  ruleId: 'r1', home: { type: 'asset', id: 'a1' }, name: 'Fan on when hot', enabled: true, status: 'ok', statusReason: null, updatedAt: NOW,
  definition: { v: 1, when: [], then: [], options: { overlap: 'ignore' } }, ...o,
});

describe('rule-format', () => {
  it('countdown reads mm:ss and h:mm:ss', () => {
    expect(countdown(200_000)).toBe('3:20');
    expect(countdown(3_723_000)).toBe('1:02:03');
    expect(countdown(-5)).toBe('0:00');
  });
  it('ruleState takes the first that applies: attention, off, Manual, a guard, a hold, else idle', () => {
    const base = { enabled: true, status: 'ok' as const };
    expect(ruleState({ ...base, status: 'needs_attention' }, NOW)).toBe('attention');
    expect(ruleState({ ...base, enabled: false }, NOW)).toBe('off');
    expect(ruleState({ ...base, stoppedByManual: true, pausedByGuard: true }, NOW)).toBe('manual');
    expect(ruleState({ ...base, pausedByGuard: true }, NOW)).toBe('paused');
    expect(ruleState({ ...base, waitingUntil: NOW + 5000 }, NOW)).toBe('waiting');
    expect(ruleState({ ...base, waitingUntil: NOW - 5000 }, NOW)).toBe('idle');
  });
  it('when says the time today and the day otherwise', () => {
    expect(when(NOW, NOW, 'en')).toMatch(/\d{2}:\d{2}/);
    expect(when(NOW - 2 * 86_400_000, NOW, 'en')).toMatch(/Oct|Nov/);
  });
});

describe('RuleStatusChip', () => {
  it('says what the rule is doing, with a countdown for a hold', () => {
    const { rerender } = render(<RuleStatusChip rule={{ enabled: true, status: 'ok', waitingUntil: NOW + 200_000 }} now={NOW} />);
    expect(screen.getByText('Waiting 3:20')).toBeInTheDocument();
    rerender(<RuleStatusChip rule={{ enabled: true, status: 'ok', stoppedByManual: true }} now={NOW} />);
    expect(screen.getByText('Stopped: Manual')).toBeInTheDocument();
    rerender(<RuleStatusChip rule={{ enabled: false, status: 'ok' }} now={NOW} />);
    expect(screen.getByText('Off')).toBeInTheDocument();
  });

  it('a last run that failed is red on the card itself, not "Idle" (next-boilerplate CP-5); one that went through is idle again', () => {
    const { rerender } = render(<RuleStatusChip rule={{ enabled: true, status: 'ok', lastRun: { at: NOW - 1_000, text: 'did not reach Pump', ok: false } }} now={NOW} />);
    expect(screen.getByText('Last run failed')).toHaveAttribute('data-state', 'failed');
    rerender(<RuleStatusChip rule={{ enabled: true, status: 'ok', lastRun: { at: NOW - 1_000, text: 'sent', ok: true } }} now={NOW} />);
    expect(screen.getByText('Idle')).toBeInTheDocument();
  });
});

describe('RuleList', () => {
  const handlers = () => ({ onToggle: vi.fn(), onRun: vi.fn(), onEdit: vi.fn(), onDuplicate: vi.fn(), onHistory: vi.fn(), onDelete: vi.fn(async () => undefined) });

  it('lists each rule with its status, last run and a reason when it needs attention', () => {
    render(<RuleList rules={[
      rule({ lastRun: { at: NOW - 60_000, text: 'sent Fan on to Fan 1 ✓', ok: true } }),
      rule({ ruleId: 'r2', name: 'Door open', status: 'needs_attention', statusReason: 'A device was deleted.', enabled: false }),
    ]} now={NOW} canManage canRun {...handlers()} />);
    expect(screen.getByText('Fan on when hot')).toBeInTheDocument();
    expect(screen.getByText(/sent Fan on to Fan 1/)).toBeInTheDocument();
    expect(screen.getByText('Needs attention')).toBeInTheDocument();
    expect(screen.getByText('A device was deleted.')).toBeInTheDocument();
    expect(screen.getByText('Has not run yet')).toBeInTheDocument();
  });

  it('a last run that failed reads in red with its words, and the chip says so (next-boilerplate CP-5)', () => {
    render(<RuleList rules={[rule({ lastRun: { at: NOW - 60_000, text: 'Step 1 did not go through on Pump', ok: false } })]} now={NOW} canManage canRun {...handlers()} />);
    const line = screen.getByText(/Step 1 did not go through on Pump/);
    expect(line).toHaveAttribute('data-last-run', 'failed');
    expect(line.className).toContain('text-error-fg');
    expect(screen.getByText('Last run failed')).toBeInTheDocument();
  });

  it('the switch asks the host; a viewer without manage cannot use it and has no edit or delete', async () => {
    const h = handlers();
    const user = userEvent.setup();
    const { rerender } = render(<RuleList rules={[rule()]} now={NOW} canManage canRun {...h} />);
    await user.click(screen.getByRole('switch', { name: 'Switch Fan on when hot on or off' }));
    expect(h.onToggle).toHaveBeenCalledWith(expect.objectContaining({ ruleId: 'r1' }), false);
    rerender(<RuleList rules={[rule()]} now={NOW} canManage={false} canRun {...h} />);
    expect(screen.getByRole('switch', { name: 'Switch Fan on when hot on or off' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'More for Fan on when hot' }));
    expect(screen.queryByRole('menuitem', { name: 'Edit' })).toBeNull();
    expect(screen.queryByRole('menuitem', { name: 'Delete' })).toBeNull();
    expect(screen.getByRole('menuitem', { name: 'Run now' })).toBeInTheDocument();
  });

  it('Run now is off for a rule that is switched off; delete goes through the one confirmation', async () => {
    const h = handlers();
    const user = userEvent.setup();
    render(<RuleList rules={[rule({ enabled: false })]} now={NOW} canManage canRun {...h} />);
    await user.click(screen.getByRole('button', { name: 'More for Fan on when hot' }));
    expect(screen.getByRole('menuitem', { name: 'Run now' })).toBeDisabled();
    await user.click(screen.getByRole('menuitem', { name: 'Delete' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Delete Fan on when hot?')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Delete rule' }));
    await waitFor(() => expect(h.onDelete).toHaveBeenCalledWith(expect.objectContaining({ ruleId: 'r1' })));
  });

  it('a rule stopped by Manual is dimmed and says so; an empty place offers adding', async () => {
    const onAdd = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(<RuleList rules={[rule({ stoppedByManual: true })]} now={NOW} canManage canRun {...handlers()} />);
    expect(screen.getByText('Stopped: Manual')).toBeInTheDocument();
    rerender(<RuleList rules={[]} now={NOW} canManage canRun onAdd={onAdd} {...handlers()} />);
    expect(screen.getByText('No rules here yet')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Add rule/ }));
    expect(onAdd).toHaveBeenCalled();
  });
});

describe('ModeSwitch', () => {
  const auto: RuleMode = { mode: 'auto', effective: 'auto' };
  const manual: RuleMode = { mode: 'manual', effective: 'manual', setAt: NOW - 3_600_000, setByName: 'Ayşe K.', until: NOW + 3_600_000, reason: 'valve check' };

  it('going to Manual asks first, with an end and a reason, and hands both to the host', async () => {
    const onManual = vi.fn(async () => undefined);
    const user = userEvent.setup();
    render(<ModeSwitch placeName="Station 3" mode={auto} canSwitch now={NOW} onManual={onManual} onAuto={vi.fn()} />);
    await user.click(screen.getByRole('radio', { name: 'Manual' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/its rules do nothing and no rule sends it a command/)).toBeInTheDocument();
    await user.selectOptions(within(dialog).getByLabelText('Manual until'), '60');
    await user.type(within(dialog).getByLabelText('Why (optional)'), 'valve check');
    await user.click(within(dialog).getByRole('button', { name: 'Switch to Manual' }));
    await waitFor(() => expect(onManual).toHaveBeenCalledWith({ until: NOW + 3_600_000, reason: 'valve check' }));
  });

  it('Manual shows the banner (since, by whom, until, why); back to Auto lists what would run and applies now by default', async () => {
    const onAuto = vi.fn(async () => undefined);
    const user = userEvent.setup();
    render(<ModeSwitch placeName="Station 3" mode={manual} canSwitch now={NOW} onManual={vi.fn()} onAuto={onAuto} loadHolding={async () => ['Fan on: Room 1 is 30, above 28']} locale="en" />);
    expect(screen.getByText(/Manual since/)).toHaveTextContent(/by Ayşe K\./);
    expect(screen.getByText(/valve check/)).toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: 'Auto' }));
    const dialog = await screen.findByRole('dialog');
    expect(await within(dialog).findByText('Fan on: Room 1 is 30, above 28')).toBeInTheDocument();
    expect(within(dialog).getByLabelText('Apply the rules now')).toBeChecked();
    await user.click(within(dialog).getByRole('button', { name: 'Switch to Auto' }));
    await waitFor(() => expect(onAuto).toHaveBeenCalledWith({ applyNow: true }));
  });

  it('"apply now" can be turned off', async () => {
    const onAuto = vi.fn(async () => undefined);
    const user = userEvent.setup();
    render(<ModeSwitch placeName="Station 3" mode={manual} canSwitch now={NOW} onManual={vi.fn()} onAuto={onAuto} />);
    await user.click(screen.getByRole('radio', { name: 'Auto' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByLabelText('Apply the rules now'));
    await user.click(within(dialog).getByRole('button', { name: 'Switch to Auto' }));
    await waitFor(() => expect(onAuto).toHaveBeenCalledWith({ applyNow: false }));
  });

  it('a place under a Manual asset names it and cannot go to Auto itself (RL-E21)', () => {
    render(<ModeSwitch placeName="Pump 2" mode={{ mode: 'auto', effective: 'manual', setOn: { type: 'asset', id: 'a1', name: 'Station 3' } }} canSwitch now={NOW} onManual={vi.fn()} onAuto={vi.fn()} />);
    expect(screen.getByText(/Manual \(set on Station 3\)/)).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Auto' })).toBeDisabled();
  });

  it('without the right to switch it only shows the mode; a failed switch keeps the dialog open with the reason', async () => {
    const { rerender } = render(<ModeSwitch placeName="Station 3" mode={auto} canSwitch={false} now={NOW} onManual={vi.fn()} onAuto={vi.fn()} />);
    expect(screen.getByRole('radio', { name: 'Manual' })).toBeDisabled();
    const onManual = vi.fn(async () => { throw new Error('Choose an end in the future.'); });
    const user = userEvent.setup();
    rerender(<ModeSwitch placeName="Station 3" mode={auto} canSwitch now={NOW} onManual={onManual} onAuto={vi.fn()} />);
    await user.click(screen.getByRole('radio', { name: 'Manual' }));
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Switch to Manual' }));
    expect(await screen.findByText('Choose an end in the future.')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});

describe('PlaceCommands', () => {
  it('lists only devices with a command the card may send, sends the picked one with its values, and says how it went', async () => {
    const onSend = vi.fn(async () => undefined);
    const user = userEvent.setup();
    render(<PlaceCommands scope={scope} canSend onSend={onSend} />);
    const device = screen.getByLabelText('Device') as HTMLSelectElement;
    expect([...device.options].map((o) => o.text)).toEqual(['Pick a device', 'Fan 1']);
    await user.selectOptions(device, 'd2');
    const command = screen.getByLabelText('Command') as HTMLSelectElement;
    expect([...command.options].map((o) => o.text)).toEqual(['Choose a command', 'Fan on']);
    await user.selectOptions(command, 'fan.set');
    await user.type(await screen.findByLabelText(/Speed/), '3');
    await user.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(onSend).toHaveBeenCalledWith({ deviceId: 'd2', method: 'fan.set', params: { speed: 3 } }));
    expect(await screen.findByText('Fan on sent to Fan 1')).toBeInTheDocument();
  });

  it('a refused send shows the reason; without any sendable command there is a sentence, not a form', async () => {
    const user = userEvent.setup();
    const onSend = vi.fn(async () => { throw new Error('Too many commands.'); });
    const { rerender } = render(<PlaceCommands scope={scope} canSend onSend={onSend} />);
    await user.selectOptions(screen.getByLabelText('Device'), 'd2');
    await user.selectOptions(screen.getByLabelText('Command'), 'fan.set');
    await user.type(await screen.findByLabelText(/Speed/), '1');
    await user.click(screen.getByRole('button', { name: 'Send' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Too many commands.');
    rerender(<PlaceCommands scope={{ devices: scope.devices, deviceTypes: scope.deviceTypes.map((t) => ({ ...t, commands: t.commands.filter((c) => !c.cardCanSend) })) }} canSend onSend={onSend} />);
    expect(screen.getByText(/No device here has a command/)).toBeInTheDocument();
  });
});

describe('RuleEditor', () => {
  const finished: RuleDefinition = {
    v: 1, options: { overlap: 'ignore' },
    when: [{ id: 't1', kind: 'value', target: { device: 'd1' }, key: 'temperature', change: 'above', value: 28 }],
    then: [{ id: 'a1', kind: 'notify', recipients: [{ kind: 'role', role: 'ADMIN' }], text: 'Hot' }],
  };

  it('a new rule starts with one unfinished row each; Save lists what is unfinished and does not call the host', async () => {
    const onSave = vi.fn(async () => undefined);
    const user = userEvent.setup();
    render(<RuleEditor scope={scope} onSave={onSave} onTest={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getByRole('heading', { name: 'When' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Only if' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Then' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Save rule' }));
    expect(onSave).not.toHaveBeenCalled();
    expect(await screen.findByText('Fix these before saving')).toBeInTheDocument();
    expect(screen.getAllByRole('alert').length).toBeGreaterThan(0);
  });

  it('builds a rule by picking names: device, value, how it changes, a number, a command; saving a rule that acts on devices asks for the author’s tick', async () => {
    const onSave = vi.fn(async (_input: unknown) => undefined);
    const user = userEvent.setup();
    render(<RuleEditor scope={scope} onSave={onSave} onTest={vi.fn()} onCancel={vi.fn()} />);
    await user.type(screen.getByLabelText('Name'), 'Fan on when hot');
    await user.selectOptions(screen.getByLabelText('Device', { selector: '#trigger-t1-device' }), 'd:d1');
    await user.selectOptions(screen.getByLabelText('Value', { selector: '#trigger-t1-key' }), 'temperature');
    await user.type(screen.getByLabelText('Value', { selector: '#trigger-t1-value' }), '28');
    await user.selectOptions(screen.getByLabelText('Device', { selector: '#action-a1-device' }), 'd:d2');
    await user.selectOptions(screen.getByLabelText('Command', { selector: '#action-a1-command' }), 'fan.set');
    await user.type(await screen.findByLabelText(/Speed/), '2');
    await user.click(screen.getByRole('button', { name: 'Save rule' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('This rule acts on its own')).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
    await user.click(within(dialog).getByLabelText('Yes, let this rule act on its own'));
    await user.click(within(dialog).getByRole('button', { name: 'Save rule' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    const saved = onSave.mock.calls[0]![0] as { name: string; confirmed: boolean; definition: RuleDefinition };
    expect(saved).toMatchObject({ name: 'Fan on when hot', confirmed: true });
    expect(saved.definition.when[0]).toMatchObject({ kind: 'value', target: { device: 'd1' }, key: 'temperature', change: 'above', value: 28 });
    expect(saved.definition.then[0]).toMatchObject({ kind: 'command', target: { device: 'd2' }, command: 'fan.set', params: { speed: 2 } });
  });

  it('a rule that only waits saves at once; one that notifies people asks for the author’s tick like one that sends commands', async () => {
    const onSave = vi.fn(async () => undefined);
    const user = userEvent.setup();
    const quiet: RuleDefinition = { ...finished, then: [{ id: 'a1', kind: 'wait', sec: 5 }] };
    const { unmount } = render(<RuleEditor scope={scope} initial={{ name: 'Quiet', definition: quiet }} onSave={onSave} onTest={vi.fn()} onCancel={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: 'Save rule' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledWith({ name: 'Quiet', definition: quiet, confirmed: false }));
    expect(screen.queryByRole('dialog')).toBeNull();
    unmount();
    render(<RuleEditor scope={scope} initial={{ name: 'Tell me', definition: finished }} onSave={onSave} onTest={vi.fn()} onCancel={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: 'Save rule' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('This rule acts on its own')).toBeInTheDocument();
  });


  it('shows the server’s problem under the row it names, and the first ones in the list', () => {
    render(<RuleEditor scope={scope} initial={{ name: 'Tell me', definition: finished }} problems={[{ path: ['when', 0, 'target'], code: 'device_out_of_scope', message: 'This device is not part of Station 3.' }]} onSave={vi.fn()} onTest={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getByText('This device is not part of Station 3.')).toBeInTheDocument();
  });

  it('more than one condition become a group with its own all / any / none choice; groups can be added', async () => {
    const user = userEvent.setup();
    render(<RuleEditor scope={scope} initial={{ name: 'x', definition: finished }} onSave={vi.fn()} onTest={vi.fn()} onCancel={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: 'Add a condition' }));
    expect(screen.queryByLabelText('Group')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Add a condition' }));
    expect(await screen.findByLabelText('Group')).toHaveValue('all');
    await user.selectOptions(screen.getByLabelText('Group'), 'any');
    expect(screen.getByLabelText('Group')).toHaveValue('any');
  });

  it('Test now hands the draft to the host and shows its answer in words', async () => {
    const onTest = vi.fn(async () => undefined);
    const user = userEvent.setup();
    const result = { triggers: [{ id: 't1', holds: true, why: 'Room 1 · temperature is 29.4, which matches' }], conditions: { ok: false, why: 'Room 1 · humidity is 54, not below 50' }, actions: ['Send “Fan on” to Fan 1'], mode: { effective: 'auto' as const, stops: false }, wouldRun: false, summary: 'Would not run: Room 1 · humidity is 54, not below 50.' };
    const { rerender } = render(<RuleEditor scope={scope} initial={{ name: 'Tell me', definition: finished }} onSave={vi.fn()} onTest={onTest} onCancel={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: 'Test now' }));
    await waitFor(() => expect(onTest).toHaveBeenCalledWith({ name: 'Tell me', definition: finished }));
    rerender(<RuleEditor scope={scope} initial={{ name: 'Tell me', definition: finished }} testResult={result} onSave={vi.fn()} onTest={onTest} onCancel={vi.fn()} />);
    const out = screen.getByRole('region', { name: 'Result' });
    expect(within(out).getByText('Would not run: Room 1 · humidity is 54, not below 50.')).toBeInTheDocument();
    expect(within(out).getByText(/Holds now: Room 1 · temperature is 29.4/)).toBeInTheDocument();
    expect(within(out).getByText('Send “Fan on” to Fan 1')).toBeInTheDocument();
  });

  it('"Also runs in Manual" is not offered to a rule that acts on devices', () => {
    render(<RuleEditor scope={scope} onSave={vi.fn()} onTest={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getByLabelText('Also runs in Manual')).toBeDisabled();
  });
});

describe('ready-made rules', () => {
  const m = IOT_MESSAGES.rules;

  it('every ready rule is a sound starting point: only the devices, values and commands are left to pick, never a number or a structure', () => {
    for (const key of READY_KEYS) {
      const r = readyRule(key, m);
      expect(r.name.length, key).toBeGreaterThan(0);
      const left = new Set(draftProblems(r.name, r.definition, m).map((p) => String(p.path.at(-1))));
      for (const p of left) expect(['target', 'key', 'command', 'value'], `${key}: ${p}`).toContain(p);
      expect(readyLabel(m, key).length, key).toBeGreaterThan(0);
    }
  });

  it('their ids are unique and the structure is the sentence it names', () => {
    const offline = readyRule('offline', m).definition;
    expect(offline.when[0]).toMatchObject({ kind: 'status', to: 'offline' });
    expect(offline.then.map((a) => a.kind)).toEqual(['wait', 'choose']);
    expect(readyRule('every', m).definition.onlyIf).toMatchObject({ kind: 'time', after: '08:00', before: '20:00' });
    expect(readyRule('onHigh', m).definition.when[0]).toMatchObject({ kind: 'value', change: 'above', forSec: 300 });
    expect(readyRule('afterOn', m).definition.then.map((a) => a.kind)).toEqual(['wait', 'command']);
    for (const key of READY_KEYS) {
      const ids: string[] = [];
      const def = readyRule(key, m).definition;
      def.when.forEach((t) => ids.push(t.id));
      const walk = (list: typeof def.then) => list.forEach((a) => { ids.push(a.id); if (a.kind === 'choose') a.branches.forEach((b) => walk(b.then)); });
      walk(def.then);
      expect(new Set(ids).size, key).toBe(ids.length);
    }
  });

  it('a new rule offers them; picking one fills the draft and the name, a typed name is kept, and an edited rule has no picker', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<RuleEditor scope={scope} onSave={vi.fn()} onTest={vi.fn()} onCancel={vi.fn()} />);
    await user.type(screen.getByLabelText('Name'), 'My own name');
    await user.selectOptions(screen.getByLabelText('Start from a ready rule'), 'sunset');
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('My own name');
    expect(screen.getByLabelText('What', { selector: '#trigger-t1-kind' })).toHaveValue('sun');
    unmount();
    render(<RuleEditor scope={scope} onSave={vi.fn()} onTest={vi.fn()} onCancel={vi.fn()} />);
    await user.selectOptions(screen.getByLabelText('Start from a ready rule'), 'onHigh');
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('Turn on when high');
  });

  it('is not offered when a rule is being edited', () => {
    render(<RuleEditor scope={scope} initial={{ name: 'x', definition: readyRule('sunset', m).definition }} onSave={vi.fn()} onTest={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.queryByLabelText('Start from a ready rule')).toBeNull();
  });
});

describe('calendar rows in the editor', () => {
  const base = (over: Partial<RuleDefinition>): RuleDefinition => ({
    v: 1, when: [{ id: 't1', kind: 'date', at: '09:00', daysOfMonth: [1] }], then: [{ id: 'a1', kind: 'wait', sec: 5 }], options: { overlap: 'ignore' }, ...over,
  });

  it('a date trigger picks days of the month and months; choosing a day of the month drops the weekdays', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<RuleEditor scope={scope} initial={{ name: 'Monthly', definition: base({ when: [{ id: 't1', kind: 'date', at: '09:00', days: [1, 2], daysOfMonth: [1], months: [1] }] }) }} onSave={onSave} onTest={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getByLabelText('What', { selector: '#trigger-t1-kind' })).toHaveValue('date');
    await user.click(document.querySelector('#trigger-t1-dom-15')!);
    await user.click(document.querySelector('#trigger-t1-months-6')!);
    await user.click(document.querySelector('#trigger-t1-months-1')!);
    await user.click(screen.getByRole('button', { name: 'Save rule' }));
    await waitFor(() => expect(onSave).toHaveBeenCalled());
    const t = onSave.mock.calls[0]![0].definition.when[0];
    expect(t).toMatchObject({ kind: 'date', at: '09:00', daysOfMonth: [1, 15], months: [6] });
    expect(t.days).toBeUndefined();
  });

  it('next-boilerplate phase 53.2.4 (re-run 4 #5): with every day lit, a click on one day turns that day off and the other six stay', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<RuleEditor scope={scope} initial={{ name: 'Weekdays', definition: base({ when: [{ id: 't1', kind: 'time', at: '22:30' }] }) }} onSave={onSave} onTest={vi.fn()} onCancel={vi.fn()} />);
    const sat = document.querySelector('#trigger-t1-days-6')!;
    const sun = document.querySelector('#trigger-t1-days-7')!;
    // every day lit, "Every day" said
    expect(sat).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('Every day')).toBeInTheDocument();
    await user.click(sat);
    expect(sat).toHaveAttribute('aria-pressed', 'false');
    expect(document.querySelector('#trigger-t1-days-1')).toHaveAttribute('aria-pressed', 'true');
    expect(sun).toHaveAttribute('aria-pressed', 'true');
    await user.click(sun);
    await user.click(screen.getByRole('button', { name: 'Save rule' }));
    await waitFor(() => expect(onSave).toHaveBeenCalled());
    expect(onSave.mock.calls[0]![0].definition.when[0]).toMatchObject({ kind: 'time', at: '22:30', days: [1, 2, 3, 4, 5] });
  });

  it('turning the one day off again lights every day: no filter, never an empty set', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<RuleEditor scope={scope} initial={{ name: 'Weekdays', definition: base({ when: [{ id: 't1', kind: 'time', at: '22:30' }] }) }} onSave={onSave} onTest={vi.fn()} onCancel={vi.fn()} />);
    const sat = document.querySelector('#trigger-t1-days-6')!;
    await user.click(sat);
    await user.click(sat);
    expect(sat).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('Every day')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Save rule' }));
    await waitFor(() => expect(onSave).toHaveBeenCalled());
    expect(onSave.mock.calls[0]![0].definition.when[0].days).toBeUndefined();
  });

  it('a date condition holds a window of two dates; a holiday condition says working day or holiday', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<RuleEditor scope={scope} initial={{ name: 'Summer', definition: base({ onlyIf: { all: [{ kind: 'date', from: '06-01', to: '09-30' }, { kind: 'holiday', is: false }] } }) }} onSave={onSave} onTest={vi.fn()} onCancel={vi.fn()} />);
    expect(document.querySelector('#cond-onlyIf-all-0-from-month')).toHaveValue('06');
    expect(document.querySelector('#cond-onlyIf-all-0-to-day')).toHaveValue('30');
    await user.selectOptions(document.querySelector('#cond-onlyIf-all-1-is')!, 'true');
    await user.click(screen.getByRole('button', { name: 'Save rule' }));
    await waitFor(() => expect(onSave).toHaveBeenCalled());
    expect(onSave.mock.calls[0]![0].definition.onlyIf).toEqual({ all: [{ kind: 'date', from: '06-01', to: '09-30' }, { kind: 'holiday', is: true }] });
  });
});

describe('RuleHistory', () => {
  it('lists the runs as given, each with its mark, its words and its time', () => {
    render(<RuleHistory now={NOW} runs={[{ at: NOW - 60_000, text: 'sent Fan on to Fan 1 ✓', ok: true }, { at: NOW - 3_600_000, text: 'Fan 1 did not answer', ok: false }]} />);
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(within(items[0]!).getByText('Done')).toBeInTheDocument();
    expect(within(items[0]!).getByText('sent Fan on to Fan 1 ✓')).toBeInTheDocument();
    expect(within(items[1]!).getByText('Failed')).toBeInTheDocument();
    expect(items[1]).toHaveAttribute('data-ok', 'false');
  });
  it('says so while loading and when there is nothing yet', () => {
    const { rerender } = render(<RuleHistory now={NOW} runs={[]} loading />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading the history');
    rerender(<RuleHistory now={NOW} runs={[]} />);
    expect(screen.getByText('It has not run yet.')).toBeInTheDocument();
  });
});

describe('starting another rule', () => {
  it('the rule action offers Start it beside Switch on and off, and keeps the choice', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);
    const def: RuleDefinition = { v: 1, when: [{ id: 't1', kind: 'manual' }], then: [{ id: 'a1', kind: 'rule', op: 'enable', rule: 'r2' }], options: { overlap: 'ignore' } };
    render(<RuleEditor scope={scope} initial={{ name: 'Chain', definition: def }} otherRules={[{ ruleId: 'r2', name: 'Night mode' }]} onSave={onSave} onTest={vi.fn()} onCancel={vi.fn()} />);
    await user.selectOptions(document.querySelector('#action-a1-op')!, 'run');
    await user.click(screen.getByRole('button', { name: 'Save rule' }));
    await waitFor(() => expect(onSave).toHaveBeenCalled());
    expect(onSave.mock.calls[0]![0].definition.then[0]).toMatchObject({ kind: 'rule', op: 'run', rule: 'r2' });
  });
});

describe('overlap: start over', () => {
  it('is offered with the others and saved as restart', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);
    const def: RuleDefinition = { v: 1, when: [{ id: 't1', kind: 'manual' }], then: [{ id: 'a1', kind: 'wait', sec: 5 }], options: { overlap: 'ignore' } };
    render(<RuleEditor scope={scope} initial={{ name: 'Again', definition: def }} onSave={onSave} onTest={vi.fn()} onCancel={vi.fn()} />);
    await user.selectOptions(document.querySelector('#rule-overlap')!, 'restart');
    await user.click(screen.getByRole('button', { name: 'Save rule' }));
    await waitFor(() => expect(onSave).toHaveBeenCalled());
    expect(onSave.mock.calls[0]![0].definition.options.overlap).toBe('restart');
  });
});

describe('formula condition', () => {
  it('a picked device and value are written into the formula as [Device].[key]', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);
    const def: RuleDefinition = { v: 1, when: [{ id: 't1', kind: 'manual' }], onlyIf: { kind: 'expr', expr: '' }, then: [{ id: 'a1', kind: 'wait', sec: 5 }], options: { overlap: 'ignore' } };
    render(<RuleEditor scope={scope} initial={{ name: 'Formula', definition: def }} onSave={onSave} onTest={vi.fn()} onCancel={vi.fn()} />);
    await user.selectOptions(document.querySelector('#cond-onlyIf-0-ref-device')!, 'd:d1');
    await user.selectOptions(document.querySelector('#cond-onlyIf-0-ref-key')!, 'temperature');
    await user.click(screen.getByRole('button', { name: 'Add this value' }));
    const box = document.querySelector('#cond-onlyIf-all-0-expr') as HTMLInputElement;
    expect(box.value).toBe('[Room 1].[temperature]');
    await user.type(box, ' > 28');
    await user.click(screen.getByRole('button', { name: 'Save rule' }));
    await waitFor(() => expect(onSave).toHaveBeenCalled());
    expect(onSave.mock.calls[0]![0].definition.onlyIf).toEqual({ all: [{ kind: 'expr', expr: '[Room 1].[temperature] > 28' }] });
  });
});

describe('RuleEditor: next-boilerplate run 3', () => {
  const m = IOT_MESSAGES;
  const alarmy: RuleDefinition = {
    v: 1, options: { overlap: 'ignore' },
    when: [{ id: 't1', kind: 'alarm', target: { device: 'd1' }, event: 'raised', minSeverity: 'major' }],
    then: [{ id: 'a1', kind: 'alarm', op: 'raise', target: { device: 'd2' }, alarmType: 'Hot', severity: 'warning' }],
  };
  it('note 127: the severities read the kit\'s severity words, the English for a word not given', () => {
    render(<RuleEditor scope={scope} initial={{ name: 'Escalate', definition: alarmy }} messages={{ severity: { MAJOR: 'Büyük', WARNING: 'Uyarı' } }} onSave={vi.fn()} onTest={vi.fn()} onCancel={vi.fn()} />);
    const from = screen.getByLabelText(m.rules.alarmFrom, { selector: '#trigger-t1-severity' }) as HTMLSelectElement;
    expect([...from.options].map((o) => o.textContent)).toEqual([m.rules.alarmAnySeverity, 'Critical', 'Büyük', 'Minor', 'Uyarı', 'Info']);
    const level = screen.getByLabelText(m.rules.alarmSeverityLabel, { selector: '#action-a1-severity' }) as HTMLSelectElement;
    expect([...level.options].map((o) => o.textContent)).toEqual(['Critical', 'Büyük', 'Minor', 'Uyarı', 'Info']);
  });
  it('severityLabel: the kit\'s word, the English when none is given', () => {
    expect(severityLabel('major', { MAJOR: 'Büyük' })).toBe('Büyük');
    expect(severityLabel('warning', { MAJOR: 'Büyük' })).toBe('Warning');
    expect(severityLabel('critical')).toBe('Critical');
  });
  it('note 157: reports every state of the draft, the first as it opens, so a host that closes the editor itself can ask first', async () => {
    const onDraftChange = vi.fn();
    const user = userEvent.setup();
    render(<RuleEditor scope={scope} initial={{ name: 'Escalate', definition: alarmy }} onDraftChange={onDraftChange} onSave={vi.fn()} onTest={vi.fn()} onCancel={vi.fn()} />);
    expect(onDraftChange).toHaveBeenCalledWith({ name: 'Escalate', definition: alarmy });
    await user.type(screen.getByLabelText('Name'), '!');
    expect(onDraftChange).toHaveBeenLastCalledWith(expect.objectContaining({ name: 'Escalate!' }));
  });
});

/**
 * next-boilerplate UI test 3, scenario 25 (#213, #214, #85): a command row over a catalog command whose control is a required select with one
 * option and whose value is typed by that control. The control showed but was never held ("The params do not match the command."), and the
 * value was a raw "{ }" box. Now the control is picked like any choice and the value is the control's own: Açık / Kapalı, a number, nothing.
 */
describe('RuleEditor: a command of one control, its value typed by the control (UI test 3)', () => {
  const setValue = (controls: Array<{ key: string; label: string; value: Record<string, unknown> | null }>) => ({
    key: { label: 'Control', type: 'select', required: true, options: controls.map((c) => ({ value: c.key, label: c.label })) },
    value: { label: 'Value', type: 'json', variants: { by: 'key', cases: Object.fromEntries(controls.map((c) => [c.key, c.value])) } },
  });
  const factory: RuleScope = {
    place: { type: 'asset', id: 'f1', name: 'Çınaraltı fabrikası', hasLocation: true },
    devices: [
      { deviceId: 'co2', name: 'CO2 tankı', profileId: 'co2_tanki', values: [{ key: 'tank.value', label: 'CO2 tankı · value', sample: 24 }] },
      { deviceId: 'dk', name: 'Dolum-kapama', profileId: 'dolum_kapama', values: [] },
      { deviceId: 'cip', name: 'CIP istasyonu', profileId: 'cip', values: [] },
    ],
    deviceTypes: [
      { profileId: 'co2_tanki', name: 'CO2 tankı', deviceCount: 1, commands: [] },
      { profileId: 'dolum_kapama', name: 'Dolum-kapama monobloğu', deviceCount: 1, commands: [
        { method: 'scada.set_value', label: 'Hat kumandası', tier: 'basic', highImpact: false, cardCanSend: true,
          paramsSchema: setValue([{ key: 'calistir', label: 'Hattı çalıştır', value: { label: 'Hattı çalıştır', type: 'boolean', required: true } }]) },
      ] },
      { profileId: 'cip', name: 'CIP istasyonu', deviceCount: 1, commands: [
        { method: 'scada.set_value', label: 'CIP kumandası', tier: 'basic', highImpact: false, cardCanSend: true,
          paramsSchema: setValue([{ key: 'baslat', label: 'CIP başlat', value: null }]) },
      ] },
    ],
    roles: ['OWNER', 'ADMIN', 'USER'],
  };
  const tr = { rules: { on: 'Açık', off: 'Kapalı' } };
  const co2Low: RuleDefinition = {
    v: 1, options: { overlap: 'ignore' },
    when: [{ id: 't1', kind: 'value', target: { device: 'co2' }, key: 'tank.value', change: 'below', value: 20 }],
    then: [{ id: 'a1', kind: 'command', target: { device: 'dk' }, command: 'scada.set_value' }],
  };
  const saveConfirmed = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.click(screen.getByRole('button', { name: 'Save rule' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByLabelText('Yes, let this rule act on its own'));
    await user.click(within(dialog).getByRole('button', { name: 'Save rule' }));
  };

  it('"CO2 tankı below 20 → Hat kumandası on Dolum-kapama, Hattı çalıştır off" saves { key, value: false }', async () => {
    const onSave = vi.fn(async (_input: unknown) => undefined);
    const user = userEvent.setup();
    render(<RuleEditor scope={factory} initial={{ name: 'CO2 %20 altında dolumu durdur', definition: co2Low }} messages={tr} onSave={onSave} onTest={vi.fn()} onCancel={vi.fn()} />);
    const control = screen.getByLabelText(/Control/) as HTMLSelectElement;
    expect(control.value).toBe('');
    expect(screen.queryByPlaceholderText('{ }')).toBeNull();
    await user.selectOptions(control, 'calistir');
    await user.click(screen.getByRole('radio', { name: 'Kapalı' }));
    await saveConfirmed(user);
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    const saved = onSave.mock.calls[0]![0] as { definition: RuleDefinition };
    expect(saved.definition.then[0]).toMatchObject({ kind: 'command', target: { device: 'dk' }, command: 'scada.set_value', params: { key: 'calistir', value: false } });
  });

  it('"every weekday 22:30 → CIP kumandası, CIP başlat" saves the control alone: a button takes no value', async () => {
    const onSave = vi.fn(async (_input: unknown) => undefined);
    const user = userEvent.setup();
    const cip: RuleDefinition = {
      v: 1, options: { overlap: 'ignore' },
      when: [{ id: 't1', kind: 'time', at: '22:30', days: [1, 2, 3, 4, 5] }],
      then: [{ id: 'a1', kind: 'command', target: { device: 'cip' }, command: 'scada.set_value' }],
    };
    render(<RuleEditor scope={factory} initial={{ name: 'CIP her iş günü', definition: cip }} messages={tr} onSave={onSave} onTest={vi.fn()} onCancel={vi.fn()} />);
    await user.selectOptions(screen.getByLabelText(/Control/), 'baslat');
    expect(screen.queryByText('Value')).toBeNull();
    await saveConfirmed(user);
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect((onSave.mock.calls[0]![0] as { definition: RuleDefinition }).definition.then[0]).toMatchObject({ params: { key: 'baslat' } });
  });

  it('a problem the server found in one value shows under that value, not a second time under the row', () => {
    const problem = { path: ['then', 0, 'params', 'key'], code: 'bad_param', message: '“Control” boş: değerini seçin.' };
    render(<RuleEditor scope={factory} initial={{ name: 'x', definition: co2Low }} problems={[problem]} onSave={vi.fn()} onTest={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getAllByText('“Control” boş: değerini seçin.')).toHaveLength(1);
    const field = document.querySelector('#action-a1-params [data-field="key"]')!;
    expect(within(field as HTMLElement).getByRole('alert')).toHaveTextContent('“Control” boş: değerini seçin.');
  });
});

/**
 * next-boilerplate D580 and UI test 3 #215: Run now asks first when the rule moves equipment (a command, a setting or another rule), naming
 * the rule and its first such step; a rule that only notifies people or raises alarms runs at once. A ready rule picked over a draft
 * whose rows the author changed asks before it replaces them.
 */
describe('asking before acting (D580, UI test 3 #215)', () => {
  const handlers = () => ({ onToggle: vi.fn(), onRun: vi.fn(), onEdit: vi.fn(), onDuplicate: vi.fn(), onHistory: vi.fn(), onDelete: vi.fn(async () => undefined) });
  const stopFiller: RuleDefinition = {
    v: 1, options: { overlap: 'ignore' },
    when: [{ id: 't1', kind: 'value', target: { device: 'd1' }, key: 'temperature', change: 'above', value: 28 }],
    then: [
      { id: 'a1', kind: 'notify', recipients: [{ kind: 'role', role: 'ADMIN' }], text: 'Hot' },
      { id: 'a2', kind: 'choose', branches: [{ if: { kind: 'sun', is: 'day' }, then: [{ id: 'a3', kind: 'command', target: { device: 'd2' }, command: 'fan.set', params: { speed: 3 } }] }] },
    ],
  };
  const notifyOnly: RuleDefinition = { ...stopFiller, then: [{ id: 'a1', kind: 'notify', recipients: [{ kind: 'role', role: 'ADMIN' }], text: 'Hot' }] };

  it('Run now on a rule that sends a command asks first, naming the rule and its first such step, and runs on Run now', async () => {
    const h = handlers();
    const user = userEvent.setup();
    render(<RuleList rules={[rule({ definition: stopFiller })]} scope={scope} now={NOW} canManage canRun {...h} />);
    await user.click(screen.getByRole('button', { name: 'More for Fan on when hot' }));
    await user.click(screen.getByRole('menuitem', { name: 'Run now' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Run Fan on when hot now?')).toBeInTheDocument();
    expect(within(dialog).getByText('It moves equipment at once. Its first step: Fan 1: Fan on · 3.')).toBeInTheDocument();
    expect(h.onRun).not.toHaveBeenCalled();
    await user.click(within(dialog).getByRole('button', { name: 'Run now' }));
    expect(h.onRun).toHaveBeenCalledWith(expect.objectContaining({ ruleId: 'r1' }));
  });

  it('Cancel runs nothing; a rule that only tells people runs at once', async () => {
    const h = handlers();
    const user = userEvent.setup();
    const { rerender } = render(<RuleList rules={[rule({ definition: stopFiller })]} scope={scope} now={NOW} canManage canRun {...h} />);
    await user.click(screen.getByRole('button', { name: 'More for Fan on when hot' }));
    await user.click(screen.getByRole('menuitem', { name: 'Run now' }));
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Cancel' }));
    expect(h.onRun).not.toHaveBeenCalled();
    rerender(<RuleList rules={[rule({ definition: notifyOnly })]} scope={scope} now={NOW} canManage canRun {...h} />);
    await user.click(screen.getByRole('button', { name: 'More for Fan on when hot' }));
    await user.click(screen.getByRole('menuitem', { name: 'Run now' }));
    expect(h.onRun).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('names a setting, another rule, a kind of device and an on / off value by their words, never an id', () => {
    const m = IOT_MESSAGES.rules;
    const others = [{ ruleId: 'r9', name: 'Night mode' }];
    expect(stepWords({ id: 'a', kind: 'rule', op: 'disable', rule: 'r9' }, scope, others, m)).toBe('Switch off Night mode');
    expect(stepWords({ id: 'a', kind: 'rule', op: 'run', rule: 'r9' }, scope, others, m)).toBe('Start Night mode');
    expect(stepWords({ id: 'a', kind: 'setting', target: { device: 'd2' }, key: 'eco', value: true }, scope, others, m)).toBe('Fan 1: eco to On');
    expect(stepWords({ id: 'a', kind: 'command', target: { deviceType: 'p2' }, command: 'fan.set' }, scope, others, m)).toBe('Every Fan: Fan on');
    expect(firstEquipmentAction(notifyOnly)).toBeNull();
    expect(firstEquipmentAction(stopFiller)?.id).toBe('a3');
  });

  it('a ready rule over changed rows asks first; Cancel keeps the draft, Replace takes the ready rule and keeps the name', async () => {
    const user = userEvent.setup();
    render(<RuleEditor scope={scope} onSave={vi.fn()} onTest={vi.fn()} onCancel={vi.fn()} />);
    await user.type(screen.getByLabelText('Name'), 'Mine');
    await user.selectOptions(screen.getByLabelText('Device', { selector: '#trigger-t1-device' }), 'd:d1');
    await user.selectOptions(screen.getByLabelText('Start from a ready rule'), 'sunset');
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Start from “Do something at sunset”?')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.getByLabelText('What', { selector: '#trigger-t1-kind' })).toHaveValue('value');
    expect(screen.getByLabelText('Device', { selector: '#trigger-t1-device' })).toHaveValue('d:d1');
    expect(screen.getByLabelText('Start from a ready rule')).toHaveValue('');
    await user.selectOptions(screen.getByLabelText('Start from a ready rule'), 'sunset');
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Replace' }));
    expect(screen.getByLabelText('What', { selector: '#trigger-t1-kind' })).toHaveValue('sun');
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('Mine');
    // the ready rule as it was left is no change: another ready rule replaces it without a question
    await user.selectOptions(screen.getByLabelText('Start from a ready rule'), 'onHigh');
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('the device that triggered it (RL-E13)', () => {
  const opts = (sel: string) => [...(screen.getByLabelText('Device', { selector: sel }) as HTMLSelectElement).options].map((o) => o.value);
  const startedByFan: RuleDefinition = {
    v: 1, options: { overlap: 'ignore' },
    when: [{ id: 't1', kind: 'status', target: { device: 'd2' }, to: 'online' }],
    then: [{ id: 'a1', kind: 'wait', sec: 60 }],
  };

  it('a rule a device starts offers it to a command, a setting and an alarm, and saves { trigger: true } with the commands of the triggering device', async () => {
    const onSave = vi.fn(async (_input: unknown) => undefined);
    const user = userEvent.setup();
    render(<RuleEditor scope={scope} initial={{ name: 'Fan 1 acts on itself', definition: startedByFan }} onSave={onSave} onTest={vi.fn()} onCancel={vi.fn()} />);
    await user.selectOptions(screen.getByLabelText('What', { selector: '#action-a1-kind' }), 'command');
    expect(opts('#action-a1-device')).toEqual(['', 'trigger', 'd:d1', 'd:d2']);
    expect(screen.getByRole('option', { name: 'The device that triggered it' })).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Device', { selector: '#action-a1-device' }), 'trigger');
    expect([...(screen.getByLabelText('Command', { selector: '#action-a1-command' }) as HTMLSelectElement).options].map((o) => o.value)).toEqual(['', 'fan.set', 'sys.reboot']);
    await user.selectOptions(screen.getByLabelText('Command', { selector: '#action-a1-command' }), 'fan.set');
    await user.type(await screen.findByLabelText(/Speed/), '2');
    await user.click(screen.getByRole('button', { name: 'Add an action' }));
    await user.selectOptions(screen.getByLabelText('What', { selector: '#action-a2-kind' }), 'alarm');
    expect(opts('#action-a2-device')).toEqual(['', 'trigger', 'd:d1', 'd:d2']);
    await user.selectOptions(screen.getByLabelText('Device', { selector: '#action-a2-device' }), 'trigger');
    await user.type(screen.getByLabelText('Alarm type', { selector: '#action-a2-type' }), 'Overheat');
    await user.click(screen.getByRole('button', { name: 'Add an action' }));
    await user.selectOptions(screen.getByLabelText('What', { selector: '#action-a3-kind' }), 'setting');
    expect(opts('#action-a3-device')).toContain('trigger');
    await user.selectOptions(screen.getByLabelText('Device', { selector: '#action-a3-device' }), 'trigger');
    await user.type(screen.getByLabelText('Setting', { selector: '#action-a3-key' }), 'eco');
    await user.type(screen.getByLabelText('to', { selector: '#action-a3-value' }), '1');
    await user.click(screen.getByRole('button', { name: 'Save rule' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByLabelText('Yes, let this rule act on its own'));
    await user.click(within(dialog).getByRole('button', { name: 'Save rule' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    const saved = (onSave.mock.calls[0]![0] as { definition: RuleDefinition }).definition;
    expect(saved.then).toEqual([
      { id: 'a1', kind: 'command', target: { trigger: true }, command: 'fan.set', params: { speed: 2 } },
      { id: 'a2', kind: 'alarm', op: 'raise', target: { trigger: true }, alarmType: 'Overheat' },
      { id: 'a3', kind: 'setting', target: { trigger: true }, key: 'eco', value: 1 },
    ]);
  });

  it('a rule no device starts does not offer it; triggers and conditions never do', async () => {
    const user = userEvent.setup();
    const timed: RuleDefinition = { ...startedByFan, when: [{ id: 't1', kind: 'time', at: '08:00' }], then: [{ id: 'a1', kind: 'command', target: { device: '' }, command: '' }] };
    render(<RuleEditor scope={scope} initial={{ name: 'Morning', definition: timed }} onSave={vi.fn()} onTest={vi.fn()} onCancel={vi.fn()} />);
    expect(opts('#action-a1-device')).not.toContain('trigger');
    await user.selectOptions(screen.getByLabelText('What', { selector: '#trigger-t1-kind' }), 'value');
    expect(opts('#action-a1-device')).toContain('trigger');
    expect(opts('#trigger-t1-device')).not.toContain('trigger');
    await user.click(screen.getByRole('button', { name: 'Add a condition' }));
    expect(screen.getAllByLabelText('Device').flatMap((s) => [...(s as HTMLSelectElement).options].map((o) => o.value)).filter((v) => v === 'trigger')).toHaveLength(1);
  });

  it('a row that names it keeps it when the last device trigger goes; Save and Test now say why and ask nothing of the host', async () => {
    const onSave = vi.fn(async () => undefined);
    const onTest = vi.fn(async () => undefined);
    const user = userEvent.setup();
    const aimed: RuleDefinition = { ...startedByFan, then: [{ id: 'a1', kind: 'command', target: { trigger: true }, command: 'fan.set', params: { speed: 1 } }] };
    render(<RuleEditor scope={scope} initial={{ name: 'Fan 1 acts on itself', definition: aimed }} onSave={onSave} onTest={onTest} onCancel={vi.fn()} />);
    await user.selectOptions(screen.getByLabelText('What', { selector: '#trigger-t1-kind' }), 'every');
    expect(screen.getByLabelText('Device', { selector: '#action-a1-device' })).toHaveValue('trigger');
    await user.click(screen.getByRole('button', { name: 'Save rule' }));
    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getAllByText(IOT_MESSAGES.rules.targetTriggerNone)).toHaveLength(2);
    await user.click(screen.getByRole('button', { name: 'Test now' }));
    expect(onTest).not.toHaveBeenCalled();
  });

  it('Run now’s question names it in words', () => {
    const m = IOT_MESSAGES.rules;
    const step = { id: 'a', kind: 'command' as const, target: { trigger: true as const }, command: 'fan.set' };
    expect(stepWords(step, scope, [], m, [{ id: 't1', kind: 'status', target: { device: 'd2' }, to: 'offline' }])).toBe('The device that triggered it: Fan on');
    expect(stepWords({ id: 'a', kind: 'setting', target: { trigger: true }, key: 'eco', value: false }, scope, [], m)).toBe('The device that triggered it: eco to Off');
  });
});

describe('the wait step: its unit is the person\'s choice', () => {
  // next-boilerplate e2e 2026-12-27: on a new wait (60 s) choosing seconds snapped back to minutes, and the 20 typed next became 20 minutes
  function Waits({ initial, seen }: { initial: RuleDefinition['then']; seen: (v: RuleDefinition['then']) => void }) {
    const [items, setItems] = useState(initial);
    return <ActionList items={items} path={['then']} ctx={{ scope, m: IOT_MESSAGES.rules, problems: [] }} takenIds={new Set(['w'])} onChange={(v) => { setItems(v); seen(v); }} />;
  }
  const secOf = (v: RuleDefinition['then'] | undefined) => (v?.[0] as { sec: number } | undefined)?.sec;

  it('a new wait shows 1 minute; seconds then 20 stores 20 s; minutes then stores 20 min', async () => {
    const user = userEvent.setup();
    let last: RuleDefinition['then'] | undefined;
    const { container } = render(<Waits initial={[{ id: 'w', kind: 'wait', sec: 60 }]} seen={(v) => { last = v; }} />);
    const num = container.querySelector('#action-w-sec') as HTMLInputElement;
    const unit = container.querySelector('#action-w-unit') as HTMLSelectElement;
    expect(num.value).toBe('1');
    expect(unit.value).toBe('min');
    await user.selectOptions(unit, 'sec');
    expect(unit.value).toBe('sec');
    expect(secOf(last)).toBe(1);
    await user.clear(num);
    await user.type(num, '60');
    expect(secOf(last)).toBe(60);
    // a whole minute typed in seconds stays seconds
    expect(unit.value).toBe('sec');
    expect(num.value).toBe('60');
    await user.clear(num);
    await user.type(num, '20');
    expect(secOf(last)).toBe(20);
    await user.selectOptions(unit, 'min');
    expect(secOf(last)).toBe(1200);
    expect(num.value).toBe('20');
  });

  it('a stored wait opens in minutes when it is whole minutes, else in seconds', () => {
    const { container, unmount } = render(<Waits initial={[{ id: 'w', kind: 'wait', sec: 300 }]} seen={() => {}} />);
    expect((container.querySelector('#action-w-sec') as HTMLInputElement).value).toBe('5');
    expect((container.querySelector('#action-w-unit') as HTMLSelectElement).value).toBe('min');
    unmount();
    const again = render(<Waits initial={[{ id: 'w', kind: 'wait', sec: 90 }]} seen={() => {}} />);
    expect((again.container.querySelector('#action-w-sec') as HTMLInputElement).value).toBe('90');
    expect((again.container.querySelector('#action-w-unit') as HTMLSelectElement).value).toBe('sec');
  });
});

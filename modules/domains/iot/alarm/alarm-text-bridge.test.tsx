import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { IotAdapterProvider } from '../api/IotAdapterProvider';
import type { IotAdapter } from '../api/adapter';
import { IOT_MESSAGES, type IotMessages } from '../messages';
import { ALARM_MESSAGES } from '../../common/alarm/messages';
import { AlarmEventTimeline } from './AlarmEventTimeline';
import { AlarmStatusPill } from './AlarmStatusPill';
import { AlarmListView } from './AlarmListView';
import { IOT_DEVICE_SOURCE, alarmFromIot, alarmQueryOf, alarmTextsFromIot, iotQueryOf } from './iot-alarm-bridge';

/*
 * The IoT kit's alarm components are the platform's (`domains/common/alarm`, NB docs/concepts/alarm 03). Inside `IotAdapterProvider` they read
 * the IoT texts as given: the kit's own English (which names a device) and the host's translations of its alarm groups, so the IoT screens
 * read exactly as before.
 */
const resolvedByDeletion = [{ eventId: '1', kind: 'resolved', by: 'The platform', at: '2026-12-27T10:00:00Z', reason: 'originator_deleted' }];

describe('the IoT texts in the platform\'s alarm components', () => {
  it('have the IoT kit\'s alarm groups and keys, so the IoT texts fit them as they are', () => {
    for (const group of ['severity', 'status', 'event', 'bell'] as const) {
      expect(Object.keys(ALARM_MESSAGES[group]).sort()).toEqual(Object.keys(IOT_MESSAGES[group]).sort());
    }
    // the platform names the source where the IoT kit names the device; every other key is the same
    const without = (keys: string[], drop: string[]) => keys.filter((k) => !drop.includes(k)).sort();
    expect(without(Object.keys(ALARM_MESSAGES.alarm), ['source'])).toEqual(without(Object.keys(IOT_MESSAGES.alarm), ['device']));
    expect(without(Object.keys(ALARM_MESSAGES.alarms), ['source', 'sourceAny', 'acknowledgeAllHint_source']))
      .toEqual(without(Object.keys(IOT_MESSAGES.alarms), ['device', 'acknowledgeAllHint_device']));
    for (const k of Object.keys(ALARM_MESSAGES.common)) expect(IOT_MESSAGES.common).toHaveProperty(k);
    expect(Object.keys(ALARM_MESSAGES.runbook).sort()).toEqual(Object.keys(IOT_MESSAGES.runbook).sort());
    for (const k of Object.keys(ALARM_MESSAGES.related)) expect(IOT_MESSAGES.related).toHaveProperty(k);
  });

  it('hands the IoT device words over where the platform names the source, translated ones too', () => {
    const texts = alarmTextsFromIot({ alarms: { device: 'Cihaz', acknowledgeAllHint_device: 'Bu cihazın…' }, alarm: { device: 'Cihaz' } });
    expect(texts.alarms).toEqual(expect.objectContaining({ source: 'Cihaz', acknowledgeAllHint_source: 'Bu cihazın…' }));
    expect(texts.alarm?.source).toBe('Cihaz');
    expect(alarmTextsFromIot(IOT_MESSAGES as unknown as IotMessages).alarms?.source).toBe('Device');
  });

  it('a translated IoT list names its Device column in the host\'s words', async () => {
    const adapter: IotAdapter = {
      alarms: {
        list: vi.fn().mockResolvedValue({ items: [], total: 0 }), get: vi.fn(), events: vi.fn(), acknowledge: vi.fn(), clear: vi.fn(), comment: vi.fn(),
        counts: vi.fn().mockResolvedValue({ open: 0, acknowledged: 0, bySeverity: { CRITICAL: 0, MAJOR: 0, MINOR: 0, WARNING: 0, INFO: 0 } }),
      },
    };
    render(
      <IotAdapterProvider adapter={adapter} capabilities={{ canReadAlarms: true }} messages={{ alarms: { device: 'Cihaz' } }} locale="tr">
        <AlarmListView hrefs={{ alarm: (id) => id }} />
      </IotAdapterProvider>,
    );
    expect(await screen.findByRole('columnheader', { name: /Cihaz/ })).toBeInTheDocument();
  });

  it('inside the IoT kit: its own English (a device) and the host\'s translations of its alarm groups', () => {
    render(
      <IotAdapterProvider adapter={{}} messages={{ status: { OPEN: 'Açık' } }}>
        <AlarmStatusPill status="OPEN" />
        <AlarmEventTimeline events={resolvedByDeletion} />
      </IotAdapterProvider>,
    );
    expect(screen.getByText('Açık')).toBeInTheDocument();
    expect(screen.getByText(/its device was deleted/)).toBeInTheDocument();
  });
});

describe('the IoT alarms as the platform\'s', () => {
  const m = IOT_MESSAGES as unknown as IotMessages;

  it('an IoT alarm: its device is the source, what raised it and its topic are facts, its runbook comes along', () => {
    const a = alarmFromIot({
      alarmId: 'a1', type: 't', severity: 'MAJOR', status: 'OPEN', title: 'Hot', deviceId: 'd1', deviceName: 'Pump 4', openedAt: new Date(0),
      occurrences: 2, flapping: false, origin: { kind: 'profileRule', profileId: 'p1', ruleId: 'r1', ruleName: 'Too hot' }, topic: 'v1/x', runbook: undefined, siteName: 'Hall A',
    }, { m, hrefs: { device: (id) => `/d/${id}`, rule: (p, r) => `/p/${p}/r/${r}` } });
    expect(a).toEqual(expect.objectContaining({ sourceType: IOT_DEVICE_SOURCE, sourceId: 'd1', sourceName: 'Pump 4', sourceHref: '/d/d1', sourceContext: 'Hall A', runbook: null, occurrences: 2 }));
    expect(a.facts).toEqual([
      { id: 'raisedBy', label: 'Raised by', value: 'Profile rule Too hot (default flow, alarm evaluation)', href: '/p/p1/r/r1' },
      { id: 'topic', label: 'Topic', value: 'v1/x', code: true },
    ]);
  });

  it('list queries both ways: the scope is the device, the Source column\'s sort the device\'s', () => {
    expect(iotQueryOf({ page: 2, pageSize: 20, sourceType: IOT_DEVICE_SOURCE, sourceId: 'd1', sort: { key: 'source', dir: 'asc' }, status: 'OPEN' }))
      .toEqual({ page: 2, pageSize: 20, deviceId: 'd1', sort: { key: 'device', dir: 'asc' }, status: 'OPEN' });
    expect(alarmQueryOf({ page: 1, sort: { key: 'device', dir: 'desc' }, deviceId: 'd1' }))
      .toEqual({ page: 1, sort: { key: 'source', dir: 'desc' }, sourceType: IOT_DEVICE_SOURCE, sourceId: 'd1' });
  });
});

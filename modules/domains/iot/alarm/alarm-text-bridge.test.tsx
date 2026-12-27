import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { IotAdapterProvider } from '../api/IotAdapterProvider';
import { IOT_MESSAGES } from '../messages';
import { ALARM_MESSAGES } from '../../common/alarm/messages';
import { AlarmEventTimeline } from './AlarmEventTimeline';
import { AlarmStatusPill } from './AlarmStatusPill';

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

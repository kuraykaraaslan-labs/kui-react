import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AlarmTextProvider } from './AlarmText';
import { AlarmEventTimeline } from './AlarmEventTimeline';
import { AlarmStatusPill } from './AlarmStatusPill';
import { AlarmSeverityBadge } from './AlarmSeverityBadge';
import { mergeAlarmMessages } from './messages';

/*
 * The platform's alarm components (NB docs/concepts/alarm 03): one set for every source. Without a host they speak the platform's English;
 * a host's `AlarmTextProvider` translates them. (Inside the IoT kit they read the IoT texts: `domains/iot/alarm/alarm-text-bridge.test.tsx`.)
 */
const resolvedByDeletion = [{ eventId: '1', kind: 'resolved', by: 'The platform', at: '2026-12-27T10:00:00Z', reason: 'originator_deleted' }];

describe('the platform\'s alarm texts', () => {
  it('without a host: the platform\'s English, naming no device', () => {
    render(<><AlarmStatusPill status="OPEN" /><AlarmEventTimeline events={resolvedByDeletion} /></>);
    expect(screen.getByText('Open')).toBeInTheDocument();
    expect(screen.getByText(/what it was about was deleted/)).toBeInTheDocument();
  });

  it('a host\'s translations, an inner provider\'s over the outer one\'s', () => {
    render(
      <AlarmTextProvider messages={{ status: { OPEN: 'Açık' }, severity: { MAJOR: 'Büyük' } }}>
        <AlarmTextProvider messages={{ severity: { MAJOR: 'Önemli' } }}>
          <AlarmStatusPill status="OPEN" />
          <AlarmSeverityBadge severity="MAJOR" />
        </AlarmTextProvider>
      </AlarmTextProvider>,
    );
    expect(screen.getByText('Açık')).toBeInTheDocument();
    expect(screen.getByText('Önemli')).toBeInTheDocument();
  });

  it('a key the texts do not know is kept and harmless; a group they do not have is left out', () => {
    const m = mergeAlarmMessages({ alarm: { device: 'Cihaz' } as never, rules: { title: 'x' } } as never);
    expect((m.alarm as Record<string, string>).device).toBe('Cihaz');
    expect(m).not.toHaveProperty('rules');
  });
});

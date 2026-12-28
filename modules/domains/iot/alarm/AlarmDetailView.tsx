'use client';
import { faMicrochip } from '@fortawesome/free-solid-svg-icons';
import type { Alarm } from '../types/alarm';
import { AlarmDetailView as PlatformAlarmDetailView } from '../../common/alarm/AlarmDetailView';
import { IotAlarmScope, iotTopicMeta } from './IotAlarmScope';
import type { IotAlarmHrefs } from './iot-alarm-bridge';

/**
 * AlarmDetailView — one IoT alarm (phase 03 §3.1): the platform's alarm page (`domains/common/alarm/AlarmDetailView`, NB
 * docs/concepts/alarm 03) over the IoT adapter, its device being the source. The header with real actions (acknowledge and clear, with an
 * optional note; optimistic, rolled back with a toast when the server refuses or the alarm changed meanwhile) and the triggering topic, the
 * assignee, the timeline with a note box, a runbook drawer (the rule's text, else generic steps) and a "Related" panel (the device, what
 * raised it with a link to the rule or the flow block, the topic). It follows the alarm live (its device's or the tenant's alarm topic) and
 * re-reads every 30 s without a live source. `onNavigate` opens the device, rule and flow links in the host's router.
 */

/**
 * An IoT alarm after a live event: the event's fields over what is held, but never what an event does not carry (runbook, origin, message,
 * names). The view keeps the platform's alarm the same way (`mergeLiveAlarm` of `domains/common/alarm`).
 */
export function mergeLiveAlarm(cur: Alarm, live: Alarm): Alarm {
  return {
    ...cur,
    ...live,
    runbook: live.runbook ?? cur.runbook,
    origin: cur.origin ?? live.origin,
    message: live.message ?? cur.message,
    deviceName: live.deviceName ?? cur.deviceName,
    siteName: live.siteName ?? cur.siteName,
  };
}

export type AlarmDetailViewProps = {
  alarmId: string;
  hrefs?: IotAlarmHrefs;
  /** Opens a link (device, rule, flow) in the host's router on a plain click; without it the links navigate as links. */
  onNavigate?: (href: string) => void;
  now?: number;
  className?: string;
};

export function AlarmDetailView({ alarmId, hrefs = {}, onNavigate, now, className }: AlarmDetailViewProps) {
  return (
    <IotAlarmScope hrefs={hrefs}>
      <PlatformAlarmDetailView
        alarmId={alarmId}
        onNavigate={onNavigate}
        sourceIcon={faMicrochip}
        headerMeta={iotTopicMeta}
        now={now}
        className={className}
      />
    </IotAlarmScope>
  );
}

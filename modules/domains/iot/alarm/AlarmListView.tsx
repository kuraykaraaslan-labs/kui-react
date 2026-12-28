'use client';
import type { AlarmListQuery } from '../api/adapter';
import type { Alarm } from '../types/alarm';
import { AlarmListView as PlatformAlarmListView } from '../../common/alarm/AlarmListView';
import { matchesAlarm } from '../../common/alarm/adapter';
import { IotAlarmScope } from './IotAlarmScope';
import { IOT_DEVICE_SOURCE, alarmQueryOf, iotQueryOf } from './iot-alarm-bridge';

export { ALARM_SEARCH_MAX, ALARM_LIVE_REREAD_MS } from '../../common/alarm/AlarmListView';

/**
 * AlarmListView — the IoT alarm list (phase 03 §3.2): the platform's alarm list (`domains/common/alarm/AlarmListView`, NB
 * docs/concepts/alarm 03) over the IoT adapter, a device being the source. Everything it does is the platform's list's: count chips, the
 * status choice, severity and assignee filters, search, sortable columns (the device's too), server paging, bulk acknowledge / assign /
 * clear with one note, "Acknowledge all", live arrivals and the 30 s re-read without a live source. With `deviceId` it is a device's
 * Alarms tab. The column choice stays saved under the kit's table ids (`iot.alarms`, `iot.device.alarms`), the Device column under
 * `device`; queries go to and from the host in the kit's shape (`deviceId`, the `device` sort).
 */
export type AlarmListViewProps = {
  hrefs: { alarm: (alarmId: string) => string; device?: (deviceId: string) => string };
  /** Initial filters (e.g. from the URL). */
  initialQuery?: Partial<Omit<AlarmListQuery, 'deviceId'>>;
  /** Called with every filter or page change (to keep them in the URL). */
  onQueryChange?: (query: AlarmListQuery) => void;
  deviceId?: string;
  pageSize?: number;
  /** Hide the page title (inside a tab). */
  embedded?: boolean;
  /** Opens a link (an alarm, a device) in the host's router on a plain click; without it the links are plain links. */
  onOpen?: (href: string) => void;
  now?: number;
  className?: string;
};

/** An IoT alarm the IoT list query takes (the platform's rule, on the device as the source). */
export function matches(a: Alarm, q: AlarmListQuery): boolean {
  return matchesAlarm(
    { ...a, sourceType: IOT_DEVICE_SOURCE, sourceId: a.deviceId, sourceName: a.deviceName },
    { ...alarmQueryOf(q), page: q.page, pageSize: q.pageSize },
  );
}

export function AlarmListView({
  hrefs, initialQuery, onQueryChange, deviceId, pageSize, embedded, onOpen, now, className,
}: AlarmListViewProps) {
  return (
    <IotAlarmScope hrefs={{ device: hrefs.device }}>
      <PlatformAlarmListView
        hrefs={{ alarm: hrefs.alarm }}
        initialQuery={initialQuery ? alarmQueryOf(initialQuery) : undefined}
        onQueryChange={onQueryChange ? (q) => onQueryChange(iotQueryOf(q)) : undefined}
        scope={deviceId ? { sourceType: IOT_DEVICE_SOURCE, sourceId: deviceId } : undefined}
        pageSize={pageSize}
        embedded={embedded}
        onOpen={onOpen}
        tableId={deviceId ? 'iot.device.alarms' : 'iot.alarms'}
        sourceColumnKey="device"
        now={now}
        className={className}
      />
    </IotAlarmScope>
  );
}

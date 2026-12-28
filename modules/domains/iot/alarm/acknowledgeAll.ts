import type { AlarmListQuery, IotAlarmsApi } from '../api/adapter';
import { acknowledgeAllOpen as acknowledgeAllOpenAlarms, type AcknowledgeAllResult } from '../../common/alarm/acknowledgeAll';
import { iotQueryOf } from './iot-alarm-bridge';

export { ACKNOWLEDGE_ALL_MAX_ROUNDS, type AcknowledgeAllResult } from '../../common/alarm/acknowledgeAll';

/** What "Acknowledge all" acts on: the list's scope and filters (its status is always OPEN). */
export type AcknowledgeAllScope = Pick<AlarmListQuery, 'deviceId' | 'severity' | 'search'>;

/**
 * "Acknowledge all" over the IoT adapter (the device, the severities, the search): the platform's (`domains/common/alarm/acknowledgeAll`),
 * which says which alarms it acknowledges, how it pages and when it stops; it never throws.
 */
export function acknowledgeAllOpen(
  api: Pick<IotAlarmsApi, 'list' | 'acknowledge'>,
  scope: AcknowledgeAllScope = {},
  note?: string,
  startedAt?: number,
): Promise<AcknowledgeAllResult> {
  return acknowledgeAllOpenAlarms(
    { list: (q) => api.list(iotQueryOf(q)), acknowledge: (ids, n) => api.acknowledge(ids, n) },
    { sourceId: scope.deviceId, severity: scope.severity, search: scope.search },
    note,
    startedAt,
  );
}

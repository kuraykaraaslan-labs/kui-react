'use client';
import { useLayoutEffect, useMemo, useRef } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTowerBroadcast } from '@fortawesome/free-solid-svg-icons';
import { useIotAdapter, useIotCapabilities, useIotLive, useIotNotify, useIotText } from '../api/IotAdapterProvider';
import { AlarmAdapterProvider } from '../../common/alarm/AlarmAdapterProvider';
import type { Alarm } from '../../common/alarm/types';
import { alarmApiFromIot, type IotAlarmBridgeOptions, type IotAlarmHrefs } from './iot-alarm-bridge';

/**
 * The platform's alarm views over the IoT kit (NB docs/concepts/alarm 03): inside an `IotAdapterProvider`, gives its alarm API (mapped onto
 * the platform's adapter), live source, capabilities and `notify` to the platform's `AlarmAdapterProvider`; the texts are already the IoT
 * kit's (`IotAdapterProvider` hands them over). Renders nothing when the host provides no alarm API, as the IoT views always did.
 */
export function IotAlarmScope({ hrefs, children }: { hrefs: IotAlarmHrefs; children: React.ReactNode }) {
  const iot = useIotAdapter().alarms;
  const caps = useIotCapabilities();
  const notify = useIotNotify();
  const live = useIotLive();
  const { m } = useIotText();
  // the texts and links of the moment, read at every call: the adapter stays the same object while the host's IoT API does
  const options = useRef<IotAlarmBridgeOptions>({ m, hrefs });
  useLayoutEffect(() => { options.current = { m, hrefs }; });
  // the adapter reads the latest options when it is called (an adapter call, never during render)
  // eslint-disable-next-line react-hooks/refs
  const api = useMemo(() => (iot ? alarmApiFromIot(iot, () => options.current) : null), [iot]);
  if (!api) return null;
  return <AlarmAdapterProvider api={api} live={live} capabilities={caps} notify={notify}>{children}</AlarmAdapterProvider>;
}

/** The topic an IoT alarm came on, as a header item (the `topic` fact). */
export function IotAlarmTopic({ topic, label }: { topic: string; label: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <FontAwesomeIcon icon={faTowerBroadcast} className="h-3.5 w-3.5" aria-hidden="true" />
      <dt className="sr-only">{label}</dt>
      <dd><code className="font-mono">{topic}</code></dd>
    </div>
  );
}

/** The header item of an alarm's `topic` fact, if it has one. */
export function iotTopicMeta(alarm: Alarm): React.ReactNode {
  const fact = alarm.facts?.find((f) => f.id === 'topic');
  return fact ? <IotAlarmTopic topic={fact.value} label={fact.label} /> : undefined;
}

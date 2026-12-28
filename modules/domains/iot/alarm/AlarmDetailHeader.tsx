'use client';
import { useMemo } from 'react';
import { faMicrochip } from '@fortawesome/free-solid-svg-icons';
import { useIotText } from '../api/IotAdapterProvider';
import type { TimeInput } from '../format';
import type { AlarmAssigneeOption, AlarmSeverity, AlarmStatus } from '../types/alarm';
import type { IotMessagesInput } from '../messages';
import { AlarmDetailHeader as PlatformAlarmDetailHeader } from '../../common/alarm/AlarmDetailHeader';
import { IotAlarmTopic } from './IotAlarmScope';
import { alarmTextsFromIot } from './iot-alarm-bridge';

/**
 * AlarmDetailHeader — an IoT alarm page's header (phase 03 §3.1): the platform's alarm header (`domains/common/alarm/AlarmDetailHeader`)
 * with the device as what the alarm is about and the triggering topic among its items, in the IoT kit's words. Severity and status, title
 * and message, device link, opened time, occurrences, flapping and the topic, the assignee and the actions: `onAcknowledge(note?)` /
 * `onClear(note?)` may return a promise (pending state, every action disabled while one runs, the result announced); "…with a note" opens a
 * note dialog first; Acknowledge shows only while OPEN, Clear unless RESOLVED, each only with its handler. Clear asks first, naming the
 * alarm and saying a rule whose condition still holds will not open it again until the condition has been false once. Renamed under OD-9
 * (the old name is a deprecated alias in `index.ts`); `onResolve` is its old name for `onClear`. `onNavigate` opens the device in the host's
 * router on a plain click.
 */
export type AlarmDetailHeaderProps = {
  title: string;
  message?: string;
  severity: AlarmSeverity;
  status: AlarmStatus;
  deviceName?: string | null;
  deviceHref?: string;
  openedAt: TimeInput;
  occurrences?: number;
  flapping?: boolean;
  /** Opened from late readings (after an outage): a neutral mark beside the status. */
  backfilled?: boolean;
  type?: string;
  topic?: string | null;
  /** May answer the words to announce (what the host did); without them the action's own success words. */
  onAcknowledge?: (note?: string) => Promise<void | string> | void;
  onClear?: (note?: string) => Promise<void | string> | void;
  /** @deprecated the pre-OD-9 name of `onClear`. */
  onResolve?: (note?: string) => Promise<void | string> | void;
  onOpenRunbook?: () => void;
  /** NB iot-alarm 04: whether someone has the alarm, their name, and whether it is the person looking. */
  assigned?: boolean;
  assigneeName?: string | null;
  assignedToMe?: boolean;
  /** Gives the alarm to a person, to the person looking (`me`) or to nobody; absent: the assignee is shown, not changed. */
  onAssign?: (userId: string | 'me' | null) => Promise<void | string> | void;
  /** The people the alarm may be given to, by name (absent: no "Assign…"). */
  searchAssignees?: (text: string, signal?: AbortSignal) => Promise<AlarmAssigneeOption[]>;
  /** Opens a link (the device) in the host's router on a plain click; without it the link navigates as a link. */
  onNavigate?: (href: string) => void;
  timeZone?: string;
  locale?: string;
  now?: number;
  messages?: IotMessagesInput;
  className?: string;
};

export function AlarmDetailHeader({ deviceName, deviceHref, topic, onClear, onResolve, messages, locale, ...rest }: AlarmDetailHeaderProps) {
  // the IoT kit's words (its provider's and this header's own), handed to the platform's header as its texts
  const { m } = useIotText(messages, locale);
  const texts = useMemo(() => alarmTextsFromIot(m), [m]);
  return (
    <PlatformAlarmDetailHeader
      {...rest}
      locale={locale}
      messages={texts}
      sourceName={deviceName}
      sourceHref={deviceHref}
      sourceIcon={faMicrochip}
      onClear={onClear ?? onResolve}
      meta={topic ? <IotAlarmTopic topic={topic} label={m.alarm.topic} /> : undefined}
    />
  );
}

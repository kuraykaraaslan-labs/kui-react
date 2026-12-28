'use client';
import {
  AlarmBellMenu as PlatformAlarmBellMenu, AlarmBellPanel as PlatformAlarmBellPanel, AlarmBellSection as PlatformAlarmBellSection,
  AlarmBellSource as PlatformAlarmBellSource, useAlarmBell as usePlatformAlarmBell, useAlarmBellSource as usePlatformAlarmBellSource,
  type AlarmBell, type AlarmBellSourceOptions, type AlarmNotificationSource,
} from '../../common/alarm/AlarmBellMenu';
import { useIotAlarmDeps } from './IotAlarmScope';

export { worstOpen, type AlarmBell, type AlarmBellItem, type AlarmBellSourceOptions, type AlarmNotificationSource } from '../../common/alarm/AlarmBellMenu';

/**
 * AlarmBellMenu — the IoT shell's bell (phase 03 §3.3): the platform's alarm bell (`domains/common/alarm/AlarmBellMenu`, NB docs/concepts/alarm
 * 03.3) over the IoT adapter, a device being the source and its site where it sits. Its badge counts the alarms still OPEN, its dot takes the
 * colour of the worst one, and its panel lists the latest open alarms with an inline "Acknowledge", "Acknowledge all" (behind a confirmation)
 * and "View all"; counts and list follow the tenant's alarm topic live (`alarm-bell-state.ts`). Renders nothing for a viewer who may not read
 * alarms. A host that already has a bell puts the alarms into its one list instead (`useAlarmBellSource`, the headless `AlarmBellSource`), or
 * above it (`AlarmBellSection`). The test ids stay the kit's (`iot-alarm-bell`, `iot-alarm-bell-panel`).
 */
export type AlarmBellMenuProps = {
  hrefs: { alarms: string; alarm: (alarmId: string) => string };
  limit?: number;
  now?: number;
  /** Opens a page inside the host app (a plain click on a link); without it the links navigate as links. */
  onNavigate?: (href: string) => void;
  className?: string;
};

const TEST_ID = 'iot-alarm-bell';

/** The bell's state: counts, the latest alarms not resolved and the acknowledge actions. */
export function useAlarmBell(limit = 5): AlarmBell {
  return usePlatformAlarmBell(limit, useIotAlarmDeps());
}

/** The bell's panel: the counts with "Acknowledge all", the latest open alarms, "View all". */
export function AlarmBellPanel(props: { bell: AlarmBell; hrefs: AlarmBellMenuProps['hrefs']; now?: number; onNavigate?: (href: string) => void; className?: string }) {
  return <PlatformAlarmBellPanel {...props} testId={TEST_ID} />;
}

/** The alarms as items of a host's one notification list (D40-16), or null while the viewer may not read alarms. */
export function useAlarmBellSource(opts: AlarmBellSourceOptions): AlarmNotificationSource | null {
  return usePlatformAlarmBellSource(opts, useIotAlarmDeps());
}

/** {@link useAlarmBellSource} handed up through `onSource` (NB's `notification_inapp.bell` slot); draws nothing. */
export function AlarmBellSource(props: AlarmBellSourceOptions & { onSource: (source: AlarmNotificationSource | null) => void }) {
  return <PlatformAlarmBellSource {...props} deps={useIotAlarmDeps()} />;
}

/** The alarms as a section of another bell, above its list; `onCount` gets the number of OPEN alarms for that bell's badge. */
export function AlarmBellSection(props: AlarmBellMenuProps & { onCount?: (open: number) => void }) {
  return <PlatformAlarmBellSection {...props} testId={TEST_ID} deps={useIotAlarmDeps()} />;
}

export function AlarmBellMenu(props: AlarmBellMenuProps) {
  return <PlatformAlarmBellMenu {...props} testId={TEST_ID} deps={useIotAlarmDeps()} />;
}

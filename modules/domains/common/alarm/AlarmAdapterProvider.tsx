'use client';
import { createContext, useContext, useMemo } from 'react';
import type { LiveSource, LiveState } from '../live/live';
import { useLiveOrPoll, type LiveOrPollOptions } from '../live/useLiveOrPoll';
import { NO_ALARM_CAPABILITIES, type AlarmApi, type AlarmCapabilities, type AlarmNotify } from './adapter';
import { AlarmTextProvider } from './AlarmText';
import type { AlarmMessagesInput } from './messages';

/*
 * AlarmAdapterProvider (NB docs/concepts/alarm 03): gives the platform's alarm views (`AlarmListView`, `AlarmDetailView`) their adapter,
 * live source, capabilities and a `notify` for results, and their texts (`AlarmTextProvider`). The IoT kit renders it inside its own
 * provider with its alarm API mapped onto this one, so its alarm screens are these views.
 */

/** The viewer's capabilities, `ready` once known; `failed`: they could not be read, so every action is off because it is unknown, not denied. */
export type AlarmCapabilitiesState = AlarmCapabilities & { ready: boolean; failed: boolean; retry: () => void };

/**
 * What the views read from the provider. A kit whose own provider already holds these (the IoT kit) can hand them to the bell's hooks
 * directly (`useAlarmBell(limit, deps)`), since a hook cannot render a provider.
 */
export type AlarmDeps = { api: AlarmApi; live: LiveSource | null; capabilities: AlarmCapabilitiesState; notify: AlarmNotify };
type AlarmContextValue = AlarmDeps;

const AlarmContext = createContext<AlarmContextValue | null>(null);

const silent: AlarmNotify = () => undefined;
const noRetry = () => undefined;

export type AlarmAdapterProviderProps = {
  api: AlarmApi;
  /** The live source the adapter's `liveTopic` is on; `null`/absent: the views re-read every 30 s. */
  live?: LiveSource | null;
  /**
   * What the viewer may do (fail closed: an action not named is off). `ready: false` while the host still asks; `failed: true` with a
   * `retry` when it could not tell (the views say so instead of "you may not change this").
   */
  capabilities?: Partial<AlarmCapabilitiesState>;
  notify?: AlarmNotify;
  /** Translated texts (any subset); laid over an outer `AlarmTextProvider`'s. */
  messages?: AlarmMessagesInput;
  /** BCP 47 tag for dates, relative times and plurals. */
  locale?: string;
  /** IANA zone the times are shown in (the viewer's setting); absent: the browser's. */
  timeZone?: string;
  children: React.ReactNode;
};

export function AlarmAdapterProvider({ api, live, capabilities, notify, messages, locale, timeZone, children }: AlarmAdapterProviderProps) {
  const { canRead, canAcknowledge, canClear, canComment, ready, failed, retry } = capabilities ?? {};
  const value = useMemo<AlarmContextValue>(() => ({
    api,
    live: live ?? null,
    capabilities: {
      canRead: canRead ?? NO_ALARM_CAPABILITIES.canRead,
      canAcknowledge: canAcknowledge ?? NO_ALARM_CAPABILITIES.canAcknowledge,
      canClear: canClear ?? NO_ALARM_CAPABILITIES.canClear,
      canComment: canComment ?? NO_ALARM_CAPABILITIES.canComment,
      ready: ready ?? true,
      failed: failed ?? false,
      retry: retry ?? noRetry,
    },
    notify: notify ?? silent,
  }), [api, live, canRead, canAcknowledge, canClear, canComment, ready, failed, retry, notify]);
  return (
    <AlarmContext.Provider value={value}>
      <AlarmTextProvider messages={messages} locale={locale} timeZone={timeZone}>{children}</AlarmTextProvider>
    </AlarmContext.Provider>
  );
}

function useAlarmContext(): AlarmContextValue {
  const ctx = useContext(AlarmContext);
  if (!ctx) throw new Error('An alarm view was rendered without an <AlarmAdapterProvider>: wrap it in one with the host adapter.');
  return ctx;
}

/** The provider's dependencies, or null outside one. */
export function useAlarmDeps(): AlarmDeps | null {
  return useContext(AlarmContext);
}

export function useAlarmApi(): AlarmApi {
  return useAlarmContext().api;
}

export function useAlarmCapabilities(): AlarmCapabilitiesState {
  return useAlarmContext().capabilities;
}

export function useAlarmNotify(): AlarmNotify {
  return useAlarmContext().notify;
}

/** Live with a polling fallback on the provider's live source (`domains/common/live/useLiveOrPoll.ts`). */
export function useAlarmLiveOrPoll(opts: LiveOrPollOptions): LiveState | 'none' {
  return useLiveOrPoll(useAlarmContext().live, opts);
}

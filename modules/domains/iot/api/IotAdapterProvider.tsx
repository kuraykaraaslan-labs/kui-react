'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { NO_CAPABILITIES, type IotAdapter, type IotCapabilities } from './adapter';
import type { IotLive, IotLiveState } from './live';
import { useLiveOrPoll as useLiveOrPollOn, useLiveState, type LiveOrPollOptions } from '../../common/live/useLiveOrPoll';
import { mergeIotMessages, type IotMessages, type IotMessagesInput } from '../messages';
import { AlarmTextProvider } from '../../common/alarm/AlarmText';
import { alarmTextsFromIot } from '../alarm/iot-alarm-bridge';

/*
 * IotAdapterProvider (docs/concepts/iot-platform/phases/00 §0.4): gives the IoT views their adapter, live source,
 * capabilities and a `notify` for results. Providers nest: an inner one adds its sub-APIs and capabilities to the outer
 * one's (a host whose device page and alarm tab come from different modules provides each part where it is rendered).
 */

export type IotNotice = { tone: 'success' | 'error' | 'info'; message: string };
export type IotNotify = (notice: IotNotice) => void;

type IotContextValue = {
  adapter: IotAdapter;
  live: IotLive | null;
  capabilities: IotCapabilities;
  capabilitiesReady: boolean;
  /** The adapter's capabilities could not be read: they are unknown (not denied); `retryCapabilities` asks again. */
  capabilitiesFailed: boolean;
  retryCapabilities: () => void;
  notify: IotNotify;
  messages: IotMessagesInput | undefined;
  locale: string | undefined;
  timeZone: string | undefined;
};

const IotContext = createContext<IotContextValue | null>(null);

const silent: IotNotify = () => undefined;

export type IotAdapterProviderProps = {
  adapter: IotAdapter;
  /** The live source; `null`/absent = no live data (views poll every 30 s). An inner provider inherits the outer one's. */
  live?: IotLive | null;
  /**
   * Known capabilities; otherwise `adapter.capabilities()` is asked once (fail closed until it answers). A failed answer leaves every
   * capability off and says so (`useIotCapabilities().failed`, with `retry`): unknown is not the same as denied.
   */
  capabilities?: Partial<IotCapabilities>;
  notify?: IotNotify;
  /** Translated texts (any subset); an inner provider's win over the outer one's. */
  messages?: IotMessagesInput;
  /** BCP 47 tag for dates and relative times. */
  locale?: string;
  /** IANA zone the times are shown in (the viewer's setting); absent: the browser's. Every time names its zone either way. */
  timeZone?: string;
  children: React.ReactNode;
};

export function IotAdapterProvider({ adapter, live, capabilities, notify, messages, locale, timeZone, children }: IotAdapterProviderProps) {
  const parent = useContext(IotContext);
  const [asked, setAsked] = useState<Partial<IotCapabilities> | null>(null);
  const [askFailed, setAskFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const needsAsk = capabilities === undefined && typeof adapter.capabilities === 'function';

  useEffect(() => {
    if (!needsAsk) return;
    const ctrl = new AbortController();
    adapter.capabilities!(ctrl.signal)
      .then((c) => { if (!ctrl.signal.aborted) { setAsked(c); setAskFailed(false); } })
      .catch(() => { if (!ctrl.signal.aborted) { setAsked({}); setAskFailed(true); } });
    return () => ctrl.abort();
  }, [adapter, needsAsk, attempt]);

  const parentRetry = parent?.retryCapabilities;
  const retryCapabilities = useCallback(() => {
    parentRetry?.();
    if (!needsAsk) return;
    setAsked(null);
    setAskFailed(false);
    setAttempt((n) => n + 1);
  }, [needsAsk, parentRetry]);

  const value = useMemo<IotContextValue>(() => {
    const own = capabilities ?? asked ?? {};
    return {
      adapter: { ...(parent?.adapter ?? {}), ...adapter },
      live: live === undefined ? (parent?.live ?? null) : live,
      capabilities: { ...NO_CAPABILITIES, ...(parent?.capabilities ?? {}), ...own },
      capabilitiesReady: (parent?.capabilitiesReady ?? true) && (!needsAsk || asked !== null),
      capabilitiesFailed: (parent?.capabilitiesFailed ?? false) || (needsAsk && askFailed),
      retryCapabilities,
      notify: notify ?? parent?.notify ?? silent,
      messages: messages ? mergeLayers(parent?.messages, messages) : parent?.messages,
      locale: locale ?? parent?.locale,
      timeZone: timeZone ?? parent?.timeZone,
    };
  }, [adapter, asked, askFailed, capabilities, live, locale, messages, needsAsk, notify, parent, retryCapabilities, timeZone]);

  // the platform's alarm components (the views, badges, the timeline, assignment) read the IoT texts as given: the kit's own English
  // wording and the host's translations of its alarm groups, its device words where they name the source (NB docs/concepts/alarm 03)
  const alarmTexts = useMemo(() => alarmTextsFromIot(mergeIotMessages(value.messages)), [value.messages]);
  return (
    <IotContext.Provider value={value}>
      <AlarmTextProvider messages={alarmTexts} locale={value.locale} timeZone={value.timeZone}>{children}</AlarmTextProvider>
    </IotContext.Provider>
  );
}

function mergeLayers(a: IotMessagesInput | undefined, b: IotMessagesInput): IotMessagesInput {
  if (!a) return b;
  const out: Record<string, Record<string, string>> = {};
  for (const layer of [a, b]) {
    for (const [group, texts] of Object.entries(layer)) out[group] = { ...(out[group] ?? {}), ...(texts as Record<string, string>) };
  }
  return out as IotMessagesInput;
}

/**
 * The texts and locale for a component: the provider's (when there is one) under the component's own `messages` prop.
 * Works without a provider, so the leaf components (badges, tables) render anywhere.
 */
export function useIotText(own?: IotMessagesInput, ownLocale?: string): { m: IotMessages; locale: string | undefined; timeZone: string | undefined } {
  const ctx = useContext(IotContext);
  const fromCtx = ctx?.messages;
  const m = useMemo(() => mergeIotMessages(fromCtx, own), [fromCtx, own]);
  return { m, locale: ownLocale ?? ctx?.locale, timeZone: ctx?.timeZone };
}

function useIotContext(): IotContextValue {
  const ctx = useContext(IotContext);
  if (!ctx) throw new Error('An IoT view was rendered without an <IotAdapterProvider>: wrap it in one with the host adapter.');
  return ctx;
}

export function useIotAdapter(): IotAdapter {
  return useIotContext().adapter;
}

export function useIotLive(): IotLive | null {
  return useIotContext().live;
}

/**
 * The viewer's capabilities, `ready` once answered. `failed`: the answer could not be read, so every capability is off because it is
 * unknown, not denied; a view says so (with `retry`) instead of "you may not change this".
 */
export function useIotCapabilities(): IotCapabilities & { ready: boolean; failed: boolean; retry: () => void } {
  const ctx = useIotContext();
  const { capabilities, capabilitiesReady, capabilitiesFailed, retryCapabilities } = ctx;
  // One object while the context holds the same answer: callers put it in hook dependency lists (the alarm bell's `retry`), and a
  // fresh object per render made every such hook new on every render, which looped through a host that stores what it is handed.
  return useMemo(
    () => ({ ...capabilities, ready: capabilitiesReady, failed: capabilitiesFailed, retry: retryCapabilities }),
    [capabilities, capabilitiesReady, capabilitiesFailed, retryCapabilities],
  );
}

export function useIotNotify(): IotNotify {
  return useIotContext().notify;
}

/** The live source's state, kept current (`idle` without a source). */
export function useIotLiveState(live: IotLive | null): IotLiveState | 'none' {
  return useLiveState(live);
}

/**
 * Live with a polling fallback (NB 05 §5.4) on the provider's live source: the domain views' `useLiveOrPoll`
 * (`domains/common/live/useLiveOrPoll.ts`), which says how a refused subscription is polled and when it reads as live again.
 */
export function useLiveOrPoll(opts: LiveOrPollOptions): IotLiveState | 'none' {
  return useLiveOrPollOn(useIotLive(), opts);
}

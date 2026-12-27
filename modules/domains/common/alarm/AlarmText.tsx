'use client';
import { createContext, useContext, useMemo } from 'react';
import { mergeAlarmMessages, type AlarmMessages, type AlarmMessagesInput } from './messages';

/*
 * The texts, locale and time zone of the platform's alarm components. A host (or the IoT kit's `IotAdapterProvider`, with the IoT texts it
 * was given) provides them once; a component's own `messages` prop wins over them. Providers nest: an inner one's texts lay over the outer
 * one's. Works without a provider (English, the browser's locale and zone), so the leaf components (badges, pills) render anywhere.
 */
type AlarmTextValue = { messages: AlarmMessagesInput | undefined; locale: string | undefined; timeZone: string | undefined };

const AlarmTextContext = createContext<AlarmTextValue | null>(null);

export type AlarmTextProviderProps = {
  /** Translated texts (any subset of the groups and keys). */
  messages?: AlarmMessagesInput;
  /** BCP 47 tag for dates, relative times and plurals. */
  locale?: string;
  /** IANA zone the times are shown in (the viewer's setting); absent: the browser's. */
  timeZone?: string;
  children: React.ReactNode;
};

function layer(a: AlarmMessagesInput | undefined, b: AlarmMessagesInput | undefined): AlarmMessagesInput | undefined {
  if (!a) return b;
  if (!b) return a;
  const out: Record<string, Record<string, string>> = {};
  for (const l of [a, b]) for (const [group, texts] of Object.entries(l)) out[group] = { ...(out[group] ?? {}), ...(texts as Record<string, string>) };
  return out as AlarmMessagesInput;
}

export function AlarmTextProvider({ messages, locale, timeZone, children }: AlarmTextProviderProps) {
  const parent = useContext(AlarmTextContext);
  const value = useMemo<AlarmTextValue>(() => ({
    messages: layer(parent?.messages, messages),
    locale: locale ?? parent?.locale,
    timeZone: timeZone ?? parent?.timeZone,
  }), [locale, messages, parent, timeZone]);
  return <AlarmTextContext.Provider value={value}>{children}</AlarmTextContext.Provider>;
}

/** The texts and locale for a component: the provider's (when there is one) under the component's own `messages` prop. */
export function useAlarmText(own?: AlarmMessagesInput, ownLocale?: string): { m: AlarmMessages; locale: string | undefined; timeZone: string | undefined } {
  const ctx = useContext(AlarmTextContext);
  const fromCtx = ctx?.messages;
  const m = useMemo(() => mergeAlarmMessages(fromCtx, own), [fromCtx, own]);
  return { m, locale: ownLocale ?? ctx?.locale, timeZone: ctx?.timeZone };
}

'use client';
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { fill } from '../format';
import { isMgmtApiError } from './mgmt-adapter';
import { mergeMgmtMessages, type MgmtMessages, type MgmtMessagesInput } from './messages';

const MgmtTextContext = createContext<{ messages?: MgmtMessagesInput; locale?: string } | null>(null);

/** The device management views' texts and language for every view under it (a view's own `messages` / `locale` props win). */
export function MgmtTextProvider({ messages, locale, children }: { messages?: MgmtMessagesInput; locale?: string; children: ReactNode }) {
  const value = useMemo(() => ({ messages, locale }), [messages, locale]);
  return <MgmtTextContext.Provider value={value}>{children}</MgmtTextContext.Provider>;
}

export function useMgmtText(own?: MgmtMessagesInput, ownLocale?: string): { m: MgmtMessages; locale: string | undefined } {
  const ctx = useContext(MgmtTextContext);
  const fromCtx = ctx?.messages;
  const m = useMemo(() => mergeMgmtMessages(fromCtx, own), [fromCtx, own]);
  return { m, locale: ownLocale ?? ctx?.locale };
}

/** A refusal or device error in plain words: the reason when the texts know it (with what the device said), else the message. */
export function mgmtErrorText(m: MgmtMessages, e: unknown): string {
  if (isMgmtApiError(e)) {
    const known = e.reason ? (m.errors as Record<string, string>)[e.reason] : undefined;
    if (known) return e.detail ? `${known} (${e.detail})` : known;
    return fill(m.common.unknownError, { message: e.detail ?? e.message });
  }
  return fill(m.common.unknownError, { message: e instanceof Error ? e.message : String(e) });
}

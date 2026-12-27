'use client';
import { createContext, useContext, useMemo, type ReactNode } from 'react';

/**
 * The words the primitives write themselves (Label, Input, Textarea, Select, DatePicker, DateRangePicker, a Callout's default heading): a host app
 * translates them once for every field with `<UiMessagesProvider>`. Without one they stay English. A component's own
 * `messages` prop still wins over the provider (automation e2e E20, IoT I2: "(required)" and "Show password" in a Turkish form).
 */
export type UiMessages = {
  /** screen-reader suffix of a required field's label */
  required: string;
  showPassword: string;
  hidePassword: string;
  /** the number field's step buttons */
  increment: string;
  decrement: string;
  /** a Callout's heading when none is given, by its variant ("Note", "Danger" …) */
  calloutNote: string;
  calloutTip: string;
  calloutInfo: string;
  calloutWarning: string;
  calloutDanger: string;
};

export const DEFAULT_UI_MESSAGES: UiMessages = {
  required: '(required)',
  showPassword: 'Show password',
  hidePassword: 'Hide password',
  increment: 'Increment',
  decrement: 'Decrement',
  calloutNote: 'Note',
  calloutTip: 'Tip',
  calloutInfo: 'Info',
  calloutWarning: 'Warning',
  calloutDanger: 'Danger',
};

/* one context for every copy of the kit in a page: an app that bundles the primitives more than once (vendored copies,
   two package versions) still translates them all with one provider */
const CONTEXT_KEY = Symbol.for('kui.uiMessages');
type Holder = { [CONTEXT_KEY]?: React.Context<Partial<UiMessages> | null> };
const holder = globalThis as Holder;
const UiMessagesContext = holder[CONTEXT_KEY] ?? (holder[CONTEXT_KEY] = createContext<Partial<UiMessages> | null>(null));

export function UiMessagesProvider({ messages, children }: { messages: Partial<UiMessages>; children?: ReactNode }) {
  const outer = useContext(UiMessagesContext);
  const value = useMemo(() => ({ ...outer, ...messages }), [outer, messages]);
  return <UiMessagesContext.Provider value={value}>{children}</UiMessagesContext.Provider>;
}

/** The provider's words over the English defaults. */
export function useUiMessages(): UiMessages {
  const given = useContext(UiMessagesContext);
  return useMemo(() => ({ ...DEFAULT_UI_MESSAGES, ...given }), [given]);
}

/** The screen-reader "(required)" of a field's label, in the provider's words. */
export function RequiredText() {
  return <span className="sr-only">{useUiMessages().required}</span>;
}

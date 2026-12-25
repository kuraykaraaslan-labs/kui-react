'use client';
import { createContext, useContext, useMemo, type ReactNode } from 'react';

/**
 * The words the form primitives write themselves (Label, Input, Textarea, Select, DatePicker, DateRangePicker): a host app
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
};

export const DEFAULT_UI_MESSAGES: UiMessages = {
  required: '(required)',
  showPassword: 'Show password',
  hidePassword: 'Hide password',
  increment: 'Increment',
  decrement: 'Decrement',
};

const UiMessagesContext = createContext<Partial<UiMessages> | null>(null);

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

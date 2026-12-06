import type { RequestField, RequestFormValues } from './types';
import { fillRequestText } from './requestStatus';

export type RequestValidationMessages = {
  /** `{label}` */
  required: string;
  /** `{label}` */
  consent: string;
  email: string;
  country: string;
  number: string;
};

export const DEFAULT_REQUEST_VALIDATION_MESSAGES: RequestValidationMessages = {
  required: '{label} is required.',
  consent: 'Please confirm: {label}',
  email: 'Enter an e-mail address like name@example.com.',
  country: 'Use the two-letter country code, e.g. DE.',
  number: 'Enter a number.',
};

/** Problems by field key; empty when the values can be sent. Same rules as the host checks on its side. */
export function validateRequest(
  fields: RequestField[],
  values: RequestFormValues,
  messages: RequestValidationMessages = DEFAULT_REQUEST_VALIDATION_MESSAGES,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of fields) {
    const v = values[f.key];
    if (f.type === 'checkbox') {
      if (f.required && v !== true) out[f.key] = fillRequestText(messages.consent, { label: f.label });
      continue;
    }
    const s = typeof v === 'string' ? v.trim() : '';
    if (s === '') {
      if (f.required) out[f.key] = fillRequestText(messages.required, { label: f.label });
      continue;
    }
    if (f.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) out[f.key] = messages.email;
    else if (f.type === 'country' && !/^[A-Za-z]{2}$/.test(s)) out[f.key] = messages.country;
    else if (f.type === 'number' && !Number.isFinite(Number(s))) out[f.key] = messages.number;
  }
  return out;
}

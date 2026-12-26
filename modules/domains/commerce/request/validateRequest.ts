import type { RequestField, RequestFormValues } from './types';
import { fillRequestText } from './requestStatus';

export type RequestValidationMessages = {
  /** `{label}` */
  required: string;
  /** `{label}` */
  consent: string;
  email: string;
  tel: string;
  country: string;
  number: string;
};

export const DEFAULT_REQUEST_VALIDATION_MESSAGES: RequestValidationMessages = {
  required: '{label} is required.',
  consent: 'Please confirm: {label}',
  email: 'Enter an e-mail address like name@example.com.',
  tel: 'Enter a phone number, with the country code if it is abroad.',
  country: 'Use the two-letter country code, e.g. DE.',
  number: 'Enter a number.',
};

/** Digits with an optional leading +, spaces, brackets, dots, slashes or dashes; 6 to 15 digits in all. */
function isPhone(s: string): boolean {
  const digits = s.replace(/\D/g, '').length;
  return /^\+?[\d\s().\/-]+$/.test(s) && digits >= 6 && digits <= 15;
}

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
    else if (f.type === 'tel' && !isPhone(s)) out[f.key] = messages.tel;
    else if (f.type === 'country' && !/^[A-Za-z]{2}$/.test(s)) out[f.key] = messages.country;
    else if (f.type === 'number' && !Number.isFinite(Number(s))) out[f.key] = messages.number;
  }
  return out;
}

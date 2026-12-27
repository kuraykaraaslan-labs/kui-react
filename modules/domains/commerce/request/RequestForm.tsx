'use client';
import type React from 'react';
import { useId, useRef, useState } from 'react';
import { cn } from '@/libs/utils/cn';
import { Button } from '@/modules/ui/Button';
import { Checkbox } from '@/modules/ui/Checkbox';
import { Input } from '@/modules/ui/Input';
import { Textarea } from '@/modules/ui/Textarea';
import { CountrySelector } from '@/modules/domains/common/location/CountrySelector';
import { PhoneInput } from '@/modules/domains/common/location/PhoneInput';
import { fillRequestText } from './requestStatus';
import type { RequestField, RequestFormValues } from './types';
import { DEFAULT_REQUEST_VALIDATION_MESSAGES, validateRequest, type RequestValidationMessages } from './validateRequest';

export type RequestFormMessages = RequestValidationMessages & {
  /** `{kind}` */
  title: string;
  send: string;
  sending: string;
  /** `{count}` problems. */
  errorSummary: string;
  /** `{count}` products in the basket. */
  includeBasket: string;
  /** Shown in a country field until one is chosen. */
  chooseCountry: string;
};

export const DEFAULT_REQUEST_FORM_MESSAGES: RequestFormMessages = {
  ...DEFAULT_REQUEST_VALIDATION_MESSAGES,
  title: 'New: {kind}',
  send: 'Send',
  sending: 'Sending…',
  errorSummary: 'Please check {count} field(s) below.',
  includeBasket: 'Add the products in my quote basket ({count})',
  chooseCountry: 'Choose a country',
};

export type RequestFormSubmit = { values: RequestFormValues; includeBasket: boolean };

type RequestFormProps = {
  /** The kind's name in the heading. */
  kindLabel: string;
  fields: RequestField[];
  /** Products in the person's quote basket; offers to add them when > 0. */
  basketCount?: number;
  errors?: Record<string, string>;
  onSubmit?: (value: RequestFormSubmit) => void | Promise<void>;
  submitting?: boolean;
  /** Where phone fields start (ISO 3166-1 alpha-2), for example the visitor's country. */
  country?: string;
  messages?: Partial<RequestFormMessages>;
  className?: string;
} & Omit<React.FormHTMLAttributes<HTMLFormElement>, 'onSubmit' | 'children'>;

/** A new request of one kind: the kind's fields (text, long text, e-mail, phone, country, number, consent) and Send. */
export function RequestForm({
  kindLabel,
  fields,
  basketCount = 0,
  errors: serverErrors,
  onSubmit,
  submitting = false,
  country,
  messages,
  className,
  ...rest
}: RequestFormProps) {
  const m = { ...DEFAULT_REQUEST_FORM_MESSAGES, ...messages };
  const uid = useId();
  const summaryRef = useRef<HTMLDivElement>(null);
  const [values, setValues] = useState<RequestFormValues>({});
  const [includeBasket, setIncludeBasket] = useState(true);
  const [local, setLocal] = useState<Record<string, string>>({});
  const [tried, setTried] = useState(false);
  const errors = { ...serverErrors, ...local };
  const count = Object.keys(errors).length;

  function set(key: string, v: string | boolean) {
    setValues((prev) => ({ ...prev, [key]: v }));
    if (tried && key in local) {
      setLocal((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setTried(true);
    const found = validateRequest(fields, values, m);
    setLocal(found);
    if (Object.keys(found).length > 0) {
      summaryRef.current?.focus();
      return;
    }
    await onSubmit?.({ values, includeBasket: basketCount > 0 && includeBasket });
  }

  const headingId = `${uid}-title`;
  return (
    <form noValidate onSubmit={handleSubmit} aria-labelledby={headingId} aria-busy={submitting || undefined} className={cn('space-y-4', className)} {...rest}>
      <h3 id={headingId} className="text-lg font-semibold text-text-primary">
        {fillRequestText(m.title, { kind: kindLabel })}
      </h3>
      <div
        ref={summaryRef}
        tabIndex={-1}
        role={tried && count > 0 ? 'alert' : undefined}
        className={cn(
          'rounded-md text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus',
          tried && count > 0 ? 'border border-error bg-error-subtle px-3 py-2 text-error-fg' : 'sr-only',
        )}
      >
        {tried && count > 0 ? fillRequestText(m.errorSummary, { count }) : ''}
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {fields.map((f) => {
          const id = `${uid}-${f.key}`;
          const common = { id, label: f.label, hint: f.hint, error: errors[f.key], required: f.required, disabled: submitting };
          const v = typeof values[f.key] === 'string' ? (values[f.key] as string) : '';
          if (f.type === 'checkbox') {
            return (
              <div key={f.key} className="sm:col-span-2">
                <Checkbox {...common} checked={values[f.key] === true} onChange={(e) => set(f.key, e.target.checked)} />
              </div>
            );
          }
          if (f.type === 'textarea') {
            return (
              <div key={f.key} className="sm:col-span-2">
                <Textarea {...common} rows={4} maxLength={5000} value={v} onChange={(e) => set(f.key, e.target.value)} />
              </div>
            );
          }
          if (f.type === 'country') {
            return (
              <CountrySelector key={f.key} {...common} placeholder={m.chooseCountry} value={v} onChange={(iso2) => set(f.key, iso2)} />
            );
          }
          if (f.type === 'tel') {
            return <PhoneInput key={f.key} {...common} country={country} maxLength={40} value={v} onChange={(phone) => set(f.key, phone)} />;
          }
          return (
            <div key={f.key}>
              <Input
                {...common}
                type={f.type === 'email' || f.type === 'number' ? f.type : 'text'}
                maxLength={300}
                value={v}
                onChange={(e) => set(f.key, e.target.value)}
              />
            </div>
          );
        })}
      </div>
      {basketCount > 0 && (
        <Checkbox
          id={`${uid}-basket`}
          label={fillRequestText(m.includeBasket, { count: basketCount })}
          checked={includeBasket}
          disabled={submitting}
          onChange={(e) => setIncludeBasket(e.target.checked)}
        />
      )}
      <Button type="submit" variant="primary" loading={submitting} disabled={submitting}>
        {submitting ? m.sending : m.send}
      </Button>
    </form>
  );
}

'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { cn } from '@/libs/utils/cn';
import { Button } from '@/modules/ui/Button';
import { Input } from '@/modules/ui/Input';
import type { KanbanQuickField } from '../types';

type InlineFormProps = {
  /** Accessible name of the form. */
  label: string;
  fields: KanbanQuickField[];
  initial?: Record<string, string>;
  submitLabel: string;
  cancelLabel: string;
  /** Resolves to the words of a refusal (shown in the form), or `null` when it is done (the board closes the form). */
  onSubmit: (values: Record<string, string>) => Promise<string | null>;
  onCancel: () => void;
  className?: string;
};

/** The small form the board opens in a column: a quick add, or a column's name. Escape and Cancel close it. */
export function InlineForm({ label, fields, initial, submitLabel, cancelLabel, onSubmit, onCancel, className }: InlineFormProps) {
  const uid = useId();
  const firstRef = useRef<HTMLInputElement>(null);
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(fields.map((f) => [f.name, initial?.[f.name] ?? ''])),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // After the menu that opened the form has put focus back on its button.
  useEffect(() => {
    const t = window.setTimeout(() => {
      firstRef.current?.focus();
      firstRef.current?.select();
    }, 0);
    return () => window.clearTimeout(t);
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    const refusal = await onSubmit(Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v.trim()])));
    setBusy(false);
    setError(refusal);
  }

  return (
    <form
      noValidate
      aria-label={label}
      onSubmit={submit}
      onKeyDown={(e) => {
        if (e.key !== 'Escape') return;
        e.stopPropagation();
        onCancel();
      }}
      className={cn('grid min-h-0 gap-2 overflow-y-auto rounded-lg border border-primary bg-surface-base p-3', className)}
      data-part="inline-form"
    >
      {fields.map((f, i) => (
        <Input
          key={f.name}
          ref={i === 0 ? firstRef : undefined}
          id={`${uid}-${f.name}`}
          name={f.name}
          label={f.label}
          hideLabel
          placeholder={f.label}
          type={f.type ?? 'text'}
          inputMode={f.inputMode}
          maxLength={f.maxLength ?? 200}
          autoComplete="off"
          value={values[f.name]}
          onChange={(e) => setValues((all) => ({ ...all, [f.name]: e.target.value }))}
        />
      ))}
      {error && <p role="alert" className="text-xs text-error">{error}</p>}
      <div className="flex items-center gap-2">
        <Button type="submit" size="sm" loading={busy}>{submitLabel}</Button>
        <Button variant="ghost" size="sm" onClick={onCancel}>{cancelLabel}</Button>
      </div>
    </form>
  );
}

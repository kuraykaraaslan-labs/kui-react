'use client';
import { useId, useRef, useState } from 'react';
import type React from 'react';
import { cn } from '@/libs/utils/cn';
import { Button } from '@/modules/ui/Button';
import { Checkbox } from '@/modules/ui/Checkbox';
import { FileInput } from '@/modules/ui/FileInput';
import { Input } from '@/modules/ui/Input';
import { RadioGroup } from '@/modules/ui/RadioGroup';
import { Select } from '@/modules/ui/Select';
import { Textarea } from '@/modules/ui/Textarea';
import {
  APPLYING_AS_FIELD,
  DEFAULT_APPLICATION_VALIDATION_MESSAGES,
  questionsFor,
  validateApplication,
  type ApplicationValidationMessages,
} from './validateApplication';
import { fillPartnerText } from '../format';
import type { ApplicationAnswer, ApplicationAnswers, ApplicationQuestion, PartnerApplyingAs } from '../types';

export type ApplicationFormValue = {
  applyingAs: PartnerApplyingAs | undefined;
  answers: ApplicationAnswers;
  /** Files chosen for `file` questions, by question id (their names are also in `answers`). */
  files: Record<string, File[]>;
};

export type ApplyingAsOption = { value: PartnerApplyingAs; label: string; hint?: string };

export type ApplicationFormMessages = ApplicationValidationMessages & {
  applyingAsLegend: string;
  submit: string;
  submitting: string;
  saveDraft: string;
  savingDraft: string;
  /** Summary above the form after a failed submit: `{count}` problems. */
  errorSummary: string;
  /** The empty first entry of a select. */
  selectPlaceholder: string;
};

export const DEFAULT_APPLICATION_FORM_MESSAGES: ApplicationFormMessages = {
  ...DEFAULT_APPLICATION_VALIDATION_MESSAGES,
  applyingAsLegend: 'Apply as',
  submit: 'Send application',
  submitting: 'Sending…',
  saveDraft: 'Save draft',
  savingDraft: 'Saving…',
  errorSummary: 'Please check {count} field(s) below.',
  selectPlaceholder: 'Choose…',
};

export const DEFAULT_APPLYING_AS_OPTIONS: ApplyingAsOption[] = [
  { value: 'integrator', label: 'Integrator', hint: 'You sell, install and support for your own customers.' },
  { value: 'distributor', label: 'Distributor', hint: 'You serve integrators in your region and pass a discount on to them.' },
];

type ApplicationFormProps = {
  questions: ApplicationQuestion[];
  applyingAsOptions?: ApplyingAsOption[];
  /** Hides the applying-as choice (the host already knows it); `initialApplyingAs` is then used. */
  hideApplyingAs?: boolean;
  initialApplyingAs?: PartnerApplyingAs;
  initialAnswers?: ApplicationAnswers;
  /** Errors from the server, by question id (or `applyingAs`); shown beside the local ones. */
  errors?: Record<string, string>;
  /** Called with a valid value. */
  onSubmit?: (value: ApplicationFormValue) => void | Promise<void>;
  /** Saves as is, without validation. */
  onSaveDraft?: (value: ApplicationFormValue) => void | Promise<void>;
  submitting?: boolean;
  savingDraft?: boolean;
  disabled?: boolean;
  messages?: Partial<ApplicationFormMessages>;
  className?: string;
} & Omit<React.FormHTMLAttributes<HTMLFormElement>, 'onSubmit' | 'children'>;

function asString(v: ApplicationAnswer | undefined): string {
  return typeof v === 'string' ? v : '';
}

/**
 * The partner application: how the company applies (e.g. integrator or distributor) and the programme's questions
 * (text, textarea, select, checkbox, file), with validation messages, a draft save and a submit.
 */
export function ApplicationForm({
  questions,
  applyingAsOptions = DEFAULT_APPLYING_AS_OPTIONS,
  hideApplyingAs = false,
  initialApplyingAs,
  initialAnswers,
  errors: serverErrors,
  onSubmit,
  onSaveDraft,
  submitting = false,
  savingDraft = false,
  disabled = false,
  messages,
  className,
  ...rest
}: ApplicationFormProps) {
  const m = { ...DEFAULT_APPLICATION_FORM_MESSAGES, ...messages };
  const uid = useId();
  const summaryRef = useRef<HTMLDivElement>(null);
  const [applyingAs, setApplyingAs] = useState<PartnerApplyingAs | undefined>(initialApplyingAs);
  const [answers, setAnswers] = useState<ApplicationAnswers>(initialAnswers ?? {});
  const [files, setFiles] = useState<Record<string, File[]>>({});
  const [localErrors, setLocalErrors] = useState<Record<string, string>>({});
  const [triedSubmit, setTriedSubmit] = useState(false);

  const busy = submitting || savingDraft;
  const locked = disabled || busy;
  const visible = questionsFor(questions, applyingAs);
  const errors = { ...serverErrors, ...localErrors };
  const errorCount = Object.keys(errors).length;
  const fieldId = (qid: string) => `${uid}-${qid}`;

  function setAnswer(id: string, value: ApplicationAnswer) {
    setAnswers((prev) => ({ ...prev, [id]: value }));
    if (triedSubmit) {
      setLocalErrors((prev) => {
        if (!(id in prev)) return prev;
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
  }

  function value(): ApplicationFormValue {
    // Only the answers to questions this company sees.
    const visibleIds = new Set(visible.map((q) => q.id));
    const kept: ApplicationAnswers = {};
    for (const [k, v] of Object.entries(answers)) if (visibleIds.has(k)) kept[k] = v;
    const keptFiles: Record<string, File[]> = {};
    for (const [k, v] of Object.entries(files)) if (visibleIds.has(k)) keptFiles[k] = v;
    return { applyingAs, answers: kept, files: keptFiles };
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (locked) return;
    setTriedSubmit(true);
    const found = validateApplication(questions, answers, applyingAs, m, { requireApplyingAs: !hideApplyingAs });
    setLocalErrors(found);
    if (Object.keys(found).length > 0) {
      summaryRef.current?.focus();
      return;
    }
    await onSubmit?.(value());
  }

  function renderQuestion(q: ApplicationQuestion) {
    const id = fieldId(q.id);
    const error = errors[q.id];
    const common = { id, label: q.label, hint: q.hint, error, required: q.required, disabled: locked };
    switch (q.type) {
      case 'textarea':
        return (
          <Textarea
            {...common}
            rows={4}
            maxLength={q.maxLength}
            placeholder={q.placeholder}
            value={asString(answers[q.id])}
            onChange={(e) => setAnswer(q.id, e.target.value)}
          />
        );
      case 'select':
        return (
          <Select
            {...common}
            options={q.options ?? []}
            placeholder={q.placeholder ?? m.selectPlaceholder}
            value={asString(answers[q.id])}
            onChange={(e) => setAnswer(q.id, e.target.value)}
          />
        );
      case 'checkbox':
        return (
          <Checkbox
            id={id}
            label={q.label}
            hint={q.hint}
            error={error}
            required={q.required}
            disabled={locked}
            checked={answers[q.id] === true}
            onChange={(e) => setAnswer(q.id, e.target.checked)}
          />
        );
      case 'file':
        return (
          <div className="space-y-1">
            <FileInput
              id={id}
              label={q.label}
              hint={q.hint}
              accept={q.accept}
              multiple={q.multiple}
              required={q.required}
              disabled={locked}
              onFiles={(chosen) => {
                setFiles((prev) => ({ ...prev, [q.id]: chosen }));
                setAnswer(q.id, chosen.map((f) => f.name));
              }}
            />
            {error && <p id={`${id}-error`} className="text-sm text-error">{error}</p>}
          </div>
        );
      default:
        return (
          <Input
            {...common}
            type="text"
            maxLength={q.maxLength}
            placeholder={q.placeholder}
            value={asString(answers[q.id])}
            onChange={(e) => setAnswer(q.id, e.target.value)}
          />
        );
    }
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      aria-busy={busy || undefined}
      className={cn('space-y-5', className)}
      {...rest}
    >
      <div
        ref={summaryRef}
        tabIndex={-1}
        className={cn(
          'rounded-md text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus',
          triedSubmit && errorCount > 0 ? 'border border-error bg-error-subtle px-3 py-2 text-error-fg' : 'sr-only',
        )}
      >
        {triedSubmit && errorCount > 0 ? fillPartnerText(m.errorSummary, { count: errorCount }) : ''}
      </div>

      {!hideApplyingAs && (
        <RadioGroup
          name={`${uid}-applying-as`}
          legend={m.applyingAsLegend}
          variant="card"
          columns={applyingAsOptions.length >= 2 ? 2 : 1}
          options={applyingAsOptions.map((o) => ({ value: o.value, label: o.label, hint: o.hint }))}
          value={applyingAs}
          onChange={(v) => {
            setApplyingAs(v as PartnerApplyingAs);
            if (triedSubmit) {
              setLocalErrors((prev) => {
                const next = { ...prev };
                delete next[APPLYING_AS_FIELD];
                return next;
              });
            }
          }}
          error={errors[APPLYING_AS_FIELD]}
          disabled={locked}
        />
      )}

      {visible.map((q) => (
        <div key={q.id}>{renderQuestion(q)}</div>
      ))}

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <Button type="submit" variant="primary" loading={submitting} disabled={locked}>
          {submitting ? m.submitting : m.submit}
        </Button>
        {onSaveDraft && (
          <Button type="button" variant="outline" loading={savingDraft} disabled={locked} onClick={() => onSaveDraft(value())}>
            {savingDraft ? m.savingDraft : m.saveDraft}
          </Button>
        )}
      </div>
    </form>
  );
}

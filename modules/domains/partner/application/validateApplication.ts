import type { ApplicationAnswer, ApplicationAnswers, ApplicationQuestion, PartnerApplyingAs } from '../types';
import { fillPartnerText as fill } from '../format';

export type ApplicationValidationMessages = {
  /** A required question left empty: `{label}`. */
  required: string;
  /** A required checkbox (a consent) not ticked: `{label}`. */
  mustAccept: string;
  /** Text longer than `maxLength`: `{max}`. */
  tooLong: string;
  /** A select answer that is not one of its options. */
  invalidOption: string;
  /** No applying-as choice. */
  applyingAsRequired: string;
};

export const DEFAULT_APPLICATION_VALIDATION_MESSAGES: ApplicationValidationMessages = {
  required: '{label} is required.',
  mustAccept: 'Please confirm: {label}',
  tooLong: 'Use at most {max} characters.',
  invalidOption: 'Choose one of the options.',
  applyingAsRequired: 'Choose how you apply.',
};

/** Key of the applying-as error in the result of `validateApplication`. */
export const APPLYING_AS_FIELD = 'applyingAs';

/** The questions shown to a company applying as `applyingAs` (questions without `appliesTo` go to everyone). */
export function questionsFor(questions: readonly ApplicationQuestion[], applyingAs: PartnerApplyingAs | undefined): ApplicationQuestion[] {
  return questions.filter((q) => !q.appliesTo || q.appliesTo.length === 0 || (applyingAs !== undefined && q.appliesTo.includes(applyingAs)));
}

function isEmpty(answer: ApplicationAnswer | undefined): boolean {
  if (answer === undefined) return true;
  if (typeof answer === 'string') return answer.trim() === '';
  if (Array.isArray(answer)) return answer.length === 0;
  return answer === false;
}

/**
 * Validates the answers to the questions a company applying as `applyingAs` sees. Returns an error message per
 * question id (and `applyingAs` when no choice was made); an empty object means valid.
 */
export function validateApplication(
  questions: readonly ApplicationQuestion[],
  answers: ApplicationAnswers,
  applyingAs: PartnerApplyingAs | undefined,
  messages: Partial<ApplicationValidationMessages> = {},
  options: { requireApplyingAs?: boolean } = {},
): Record<string, string> {
  const m = { ...DEFAULT_APPLICATION_VALIDATION_MESSAGES, ...messages };
  const errors: Record<string, string> = {};
  if ((options.requireApplyingAs ?? true) && !applyingAs) errors[APPLYING_AS_FIELD] = m.applyingAsRequired;

  for (const q of questionsFor(questions, applyingAs)) {
    const answer = answers[q.id];
    if (q.required && isEmpty(answer)) {
      errors[q.id] = fill(q.type === 'checkbox' ? m.mustAccept : m.required, { label: q.label });
      continue;
    }
    if (typeof answer === 'string' && q.maxLength !== undefined && answer.length > q.maxLength) {
      errors[q.id] = fill(m.tooLong, { max: q.maxLength });
      continue;
    }
    if (q.type === 'select' && typeof answer === 'string' && answer !== '' && q.options && !q.options.some((o) => o.value === answer)) {
      errors[q.id] = m.invalidOption;
    }
  }
  return errors;
}

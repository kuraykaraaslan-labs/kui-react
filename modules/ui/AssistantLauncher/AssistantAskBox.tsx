'use client';
import { useId, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faWandMagicSparkles } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { Button } from '@/modules/ui/Button';

export type AssistantAskBoxMessages = {
  label: string;
  placeholder: string;
  submit: string;
  hint: string;
  examples: string;
};

export const DEFAULT_ASSISTANT_ASK_BOX_MESSAGES: AssistantAskBoxMessages = {
  label: 'Describe what you need',
  placeholder: 'Describe the job in your own words…',
  submit: 'Suggest a solution',
  hint: 'Plain words are fine.',
  examples: 'Others asked',
};

export type AssistantAskBoxProps = {
  /** Called with the trimmed text. The page hands it to the assistant (AssistantLauncher opens with it). */
  onAsk: (text: string) => void;
  /** Questions a visitor can pick to fill the box. */
  examples?: string[];
  /** A line under the box ("Our team sees the suggestion too"). */
  note?: ReactNode;
  /**
   * The answer column beside the box (a ChatThread with the reply, its sources and a quote link). When given, the
   * conversation stays in the page: box and examples left, answer right on a wide container, stacked on a phone.
   */
  answer?: ReactNode;
  maxLength?: number;
  disabled?: boolean;
  messages?: Partial<AssistantAskBoxMessages>;
  className?: string;
};

/**
 * The assistant's composer on the page itself: a large box where a visitor describes their problem in plain words,
 * with example questions that fill it. Without `answer`, sending hands the text to the page's AssistantLauncher;
 * with `answer`, the reply is drawn beside the box and the conversation stays in the page. Enter sends,
 * Shift+Enter breaks the line.
 */
export function AssistantAskBox({ onAsk, examples = [], note, answer, maxLength = 1000, disabled = false, messages, className }: AssistantAskBoxProps) {
  const msgs = { ...DEFAULT_ASSISTANT_ASK_BOX_MESSAGES, ...messages };
  const [text, setText] = useState('');
  const id = useId();
  const ready = text.trim().length > 0 && !disabled;

  function send(e?: FormEvent) {
    e?.preventDefault();
    if (ready) onAsk(text.trim());
  }
  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) send(e);
  }

  const ask = (
    <div className={cn(answer != null && '@4xl:border-r @4xl:border-border @4xl:p-6')}>
      <form onSubmit={send} className="rounded-2xl border-2 border-primary bg-surface-raised p-4 ring-4 ring-primary-subtle">
        <label htmlFor={id} className="sr-only">{msgs.label}</label>
        <textarea
          id={id}
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, maxLength))}
          onKeyDown={onKeyDown}
          rows={4}
          maxLength={maxLength}
          disabled={disabled}
          placeholder={msgs.placeholder}
          enterKeyHint="send"
          className="block w-full resize-none bg-transparent text-lg leading-relaxed text-text-primary placeholder:text-text-disabled focus:outline-none"
        />
        <div className="mt-2 flex items-center justify-between gap-3">
          <span className="text-xs text-text-secondary">{msgs.hint}</span>
          <Button type="submit" variant="primary" size="sm" disabled={!ready}>
            <FontAwesomeIcon icon={faWandMagicSparkles} className="mr-1.5 h-3.5 w-3.5" />
            {msgs.submit}
          </Button>
        </div>
      </form>
      {examples.length > 0 && (
        <div className="mt-5">
          <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-text-secondary">{msgs.examples}</p>
          <ul className="grid gap-2">
            {examples.slice(0, 5).map((ex) => (
              <li key={ex}>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => setText(ex.slice(0, maxLength))}
                  className="w-full rounded-lg border border-border bg-surface-sunken px-3 py-2.5 text-left text-sm text-text-primary hover:border-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                >
                  <span aria-hidden="true" className="mr-1 font-bold text-primary">“</span>
                  {ex}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {note && <p className="mt-4 text-xs text-text-secondary">{note}</p>}
    </div>
  );
  if (answer == null) return <div className={cn('w-full', className)}>{ask}</div>;
  return (
    <div className={cn('@container w-full', className)}>
      <div className="grid gap-6 @4xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] @4xl:gap-0 @4xl:overflow-hidden @4xl:rounded-[1.25rem] @4xl:border @4xl:border-border @4xl:bg-surface-raised @4xl:shadow-xl">
        {ask}
        <div className="flex max-h-[36rem] min-h-[22rem] flex-col rounded-2xl bg-surface-sunken p-6 @4xl:rounded-none" data-ask-answer aria-live="polite">
          {answer}
        </div>
      </div>
    </div>
  );
}

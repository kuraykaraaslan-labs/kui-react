'use client';
import { useEffect, useState } from 'react';
import { cn } from '@/libs/utils/cn';
import { usePrefersReducedMotion } from '@/libs/hooks/usePrefersReducedMotion';

export type TypingTextProps = {
  /** the phrases typed one after another; the first is what screen readers, search engines and reduced motion get */
  words: string[];
  /** the still part of the line before the typed words, with its own space at the end */
  before?: string;
  /** the still part after them */
  after?: string;
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'div' | 'span';
  /** ms per typed letter */
  typeMs?: number;
  /** ms per erased letter */
  eraseMs?: number;
  /** ms a finished phrase stays */
  holdMs?: number;
  /** false: stop at the last phrase */
  loop?: boolean;
  /** stop where it is, e.g. from the page's own pause button; pointing at the line pauses it too */
  paused?: boolean;
  /** class of the typed words (default the primary colour) */
  wordClassName?: string;
} & Omit<React.HTMLAttributes<HTMLElement>, 'children'>;

const NEXT_WORD_MS = 300;

type Step = { word: number; length: number; erasing: boolean };

export function TypingText({
  words, before = '', after = '', as: Tag = 'span', typeMs = 80, eraseMs = 30, holdMs = 1400, loop = true, paused = false,
  wordClassName, className, onMouseEnter, onMouseLeave, ...rest
}: TypingTextProps) {
  const still = usePrefersReducedMotion() || words.length < 2;
  const [step, setStep] = useState<Step | null>(null);
  const [over, setOver] = useState(false);

  // letters as people count them: an accent or an emoji is never cut in half by code units
  const at = step && step.word < words.length ? step : { word: 0, length: Array.from(words[0] ?? '').length, erasing: false };
  const letters = Array.from(words[at.word] ?? '');
  const full = !at.erasing && at.length >= letters.length;
  const done = full && !loop && at.word === words.length - 1;
  const running = !still && !paused && !over && !done;
  const { word, length, erasing } = at;
  const count = words.length;

  useEffect(() => {
    if (!running) return;
    let next: Step;
    let wait: number;
    if (full) { next = { word, length: Math.max(0, length - 1), erasing: true }; wait = holdMs; }
    else if (erasing && length === 0) { next = { word: (word + 1) % count, length: 0, erasing: false }; wait = NEXT_WORD_MS; }
    else if (erasing) { next = { word, length: length - 1, erasing: true }; wait = eraseMs; }
    else { next = { word, length: length + 1, erasing: false }; wait = typeMs; }
    const timer = setTimeout(() => setStep(next), wait);
    return () => clearTimeout(timer);
  }, [running, full, word, length, erasing, count, typeMs, eraseMs, holdMs]);

  return (
    <Tag
      className={cn('grid', className)}
      onMouseEnter={(e: React.MouseEvent<HTMLElement>) => { setOver(true); onMouseEnter?.(e); }}
      onMouseLeave={(e: React.MouseEvent<HTMLElement>) => { setOver(false); onMouseLeave?.(e); }}
      {...rest}
    >
      {/* every phrase, unseen, in the same cell: the tallest one sets the height, so nothing below moves. The text is
          drawn from an attribute, so it is not in the page's text. */}
      {!still && words.map((w, i) => (
        <span
          key={i}
          aria-hidden="true"
          data-line={`${before}${w}${after}`}
          className="pointer-events-none invisible col-start-1 row-start-1 min-w-0 before:content-[attr(data-line)]"
        />
      ))}
      <span className="col-start-1 row-start-1 min-w-0">
        {before}
        {still ? (
          <span className={cn('text-primary', wordClassName)}>{words[0]}</span>
        ) : (
          <>
            <span className="sr-only">{words[0]}</span>
            <span aria-hidden="true" data-part="typed" className={cn('text-primary', wordClassName)}>
              {letters.slice(0, length).join('')}
              <span className="ms-[0.06em] inline-block h-[1em] w-[0.08em] animate-[kui-caret_1s_steps(1)_infinite] bg-current align-[-0.12em]" />
            </span>
          </>
        )}
        {after}
      </span>
    </Tag>
  );
}

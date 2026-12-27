'use client';
import { useEffect, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { cn } from '@/libs/utils/cn';
import { usePrefersReducedMotion } from '@/libs/hooks/usePrefersReducedMotion';

export type FlipTileTone = 'primary' | 'secondary' | 'accent';
export type FlipTilesSize = 'sm' | 'lg' | 'card';

export type FlipTileItem = {
  /** default: the title */
  id?: string;
  icon: IconDefinition;
  title: string;
  text?: string;
  /** colour of the side with the words */
  tone?: FlipTileTone;
};

export type FlipTilesProps = {
  items: FlipTileItem[];
  /** lg: a 10rem mark; sm: a small mark, six to a row; card: icon and title in front, the text behind */
  size?: FlipTilesSize;
  /** turn each tile once, one after another, the first time the group comes into view, to show that they turn */
  introduce?: boolean;
} & Omit<React.HTMLAttributes<HTMLDivElement>, 'children'>;

// the hover shades: small text on the plain ones is under 4.5:1 in light mode
const toneClasses: Record<FlipTileTone, string> = {
  primary:   'bg-primary-hover text-primary-fg',
  secondary: 'bg-secondary-hover text-secondary-fg',
  accent:    'bg-accent-hover text-accent-fg',
};

// by the width of the group's own place, not of the window
const gridClasses: Record<FlipTilesSize, string> = {
  lg:   'grid-cols-[repeat(2,minmax(0,10rem))] gap-4 @2xl:grid-cols-[repeat(4,minmax(0,10rem))] @2xl:gap-8',
  sm:   'grid-cols-[repeat(3,minmax(0,7rem))] gap-2 @2xl:grid-cols-[repeat(6,minmax(0,7rem))] @2xl:gap-4 @4xl:gap-x-8',
  card: 'grid-cols-1 gap-8 @2xl:grid-cols-3',
};

const tileClasses: Record<FlipTilesSize, string> = { lg: 'h-40', sm: 'h-24', card: 'h-64' };

const frontIconClasses: Record<FlipTilesSize, string> = {
  lg:   'h-24 w-24',
  sm:   'h-6 w-6',
  card: 'box-border h-14 w-14 rounded-full bg-primary-subtle p-4 text-primary',
};

const INTRO_START_MS = 250;
const INTRO_STEP_MS = 110;
const INTRO_HOLD_MS = 900;

export function FlipTiles({ items, size = 'lg', introduce = true, className, ...rest }: FlipTilesProps) {
  const list = useRef<HTMLUListElement>(null);
  const still = usePrefersReducedMotion();
  const [tapped, setTapped] = useState<string | null>(null);
  const [shown, setShown] = useState<ReadonlySet<number>>(new Set());
  const count = items.length;

  useEffect(() => {
    const el = list.current;
    if (!introduce || still || !el || typeof IntersectionObserver === 'undefined') return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const turn = (i: number, on: boolean) =>
      setShown((was) => { const now = new Set(was); if (on) now.add(i); else now.delete(i); return now; });
    const seen = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      seen.disconnect();
      for (let i = 0; i < count; i++) {
        const start = INTRO_START_MS + i * INTRO_STEP_MS;
        timers.push(setTimeout(() => turn(i, true), start), setTimeout(() => turn(i, false), start + INTRO_HOLD_MS));
      }
    }, { threshold: 0.25 });
    seen.observe(el);
    return () => { seen.disconnect(); timers.forEach(clearTimeout); setShown(new Set()); };
  }, [introduce, still, count]);

  const side = cn(
    'absolute inset-0 flex flex-col items-center justify-center p-2 text-center shadow-lg backface-hidden',
    size === 'card' ? 'gap-4 border-t-4 border-primary p-8' : 'gap-1'
  );

  return (
    <div className={cn('@container w-full', className)} {...rest}>
      <ul ref={list} className={cn('m-0 grid list-none justify-center p-0', gridClasses[size])}>
        {items.map((item, i) => {
          const id = item.id ?? item.title;
          const turned = tapped === id || shown.has(i);
          return (
            <li
              key={id}
              // focusable so that a keyboard can turn it too; it is text, not a control: the words are always there for a screen reader
              tabIndex={0}
              data-turned={turned || undefined}
              onPointerUp={(e) => { if (e.pointerType === 'touch') setTapped((was) => (was === id ? null : id)); }}
              className={cn(
                'group relative cursor-default select-none perspective-[62rem] [-webkit-tap-highlight-color:transparent]',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface-base',
                tileClasses[size]
              )}
            >
              <div
                className={cn(
                  'absolute inset-0 transform-3d transition-transform duration-[550ms] ease-in-out motion-reduce:transition-none',
                  'group-hover:rotate-y-180 group-focus-visible:rotate-y-180 group-data-turned:rotate-y-180'
                )}
              >
                <div
                  aria-hidden="true"
                  className={cn(side, 'text-text-primary', size === 'card' ? 'bg-surface-base' : 'bg-linear-to-b from-surface-base to-surface-sunken')}
                >
                  <FontAwesomeIcon icon={item.icon} className={cn(frontIconClasses[size])} />
                  {size === 'card' && <span className="text-xl font-bold">{item.title}</span>}
                </div>
                <div className={cn(side, 'rotate-y-180', toneClasses[item.tone ?? 'primary'])}>
                  {size === 'lg' && <FontAwesomeIcon icon={item.icon} aria-hidden="true" className="mb-2 h-9 w-9" />}
                  <strong className={cn('max-w-full wrap-anywhere', size === 'sm' && Array.from(item.title).length > 10 ? 'text-[0.8125rem]' : 'text-lg', 'leading-tight')}>
                    {item.title}
                  </strong>
                  {item.text && <span className={cn(size === 'card' ? 'text-[0.9375rem]' : 'text-[0.8125rem]', 'leading-snug')}>{item.text}</span>}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

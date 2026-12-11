'use client';
import type { MouseEvent } from 'react';
import { cn } from '@/libs/utils/cn';

export type PickerTopic = {
  id: string;
  title: string;
  /** One short line under the title ("Level, pumps, flow"). */
  hint?: string;
  href: string;
  image?: string | null;
};

export type PickerLink = { label: string; href: string };

type TopicPickerProps = {
  topics: PickerTopic[];
  /** The chosen topic, drawn selected and marked `aria-current`. */
  activeId?: string | null;
  /** Smaller topics as a row of chips under the tiles. */
  more?: PickerLink[];
  moreLabel?: string;
  /** Called on a plain click; the link still works without script, so a server-rendered page filters by address. */
  onSelect?: (id: string, e: MouseEvent<HTMLAnchorElement>) => void;
  /** Accessible name of the list ("Topics"). */
  label?: string;
  className?: string;
};

/**
 * Picture tiles a visitor recognises their own work in ("Water, pumps and tanks", "Meters", "Production line"), each
 * a link that filters the list below by its topic. Six tiles in a row on a wide container, two on a phone; smaller
 * topics follow as chips. The same tiles work as a home-page "what do you want to monitor?" grid.
 */
export function TopicPicker({ topics, activeId, more = [], moreLabel = 'More', onSelect, label = 'Topics', className }: TopicPickerProps) {
  if (topics.length === 0) return null;
  return (
    <nav aria-label={label} className={cn('@container w-full', className)}>
      <ul className="grid grid-cols-2 gap-3 @2xl:grid-cols-3 @5xl:grid-cols-6">
        {topics.map((t) => {
          const on = t.id === activeId;
          return (
            <li key={t.id}>
              <a
                href={t.href}
                aria-current={on ? 'true' : undefined}
                onClick={onSelect ? (e) => onSelect(t.id, e) : undefined}
                className={cn(
                  'group block h-full overflow-hidden rounded-xl border bg-surface-raised transition-shadow',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus',
                  on ? 'border-primary ring-4 ring-primary-subtle' : 'border-border hover:shadow-md',
                )}
              >
                <span className="block aspect-[40/21] overflow-hidden bg-surface-sunken">
                  {t.image && <img src={t.image} alt="" loading="lazy" className="h-full w-full object-cover transition-transform group-hover:scale-[1.03]" />}
                </span>
                <span className="block px-3 pb-3 pt-2.5">
                  <span className={cn('block text-sm font-semibold', on ? 'text-primary' : 'text-text-primary')}>{t.title}</span>
                  {t.hint && <span className="mt-0.5 block text-xs text-text-secondary">{t.hint}</span>}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
      {more.length > 0 && (
        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-text-secondary">{moreLabel}</span>
          {more.map((m) => (
            <a
              key={m.href}
              href={m.href}
              className="inline-flex h-8 items-center rounded-full border border-border bg-surface-raised px-3 text-sm text-text-primary hover:border-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              {m.label}
            </a>
          ))}
        </div>
      )}
    </nav>
  );
}

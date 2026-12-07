'use client';
import { useEffect, useState } from 'react';
import { cn } from '@/libs/utils/cn';

/**
 * ProductSectionNav — the in-page menu of a long product page (Overview, Specifications, Downloads, Ordering,
 * Certifications). Plain anchor links to sections that are all on the page — nothing is hidden behind tabs, so the
 * page reads, prints and indexes as one document — and the link of the section in view is marked as it scrolls.
 * Sticks under the site header (`top` in pixels); on a phone the row scrolls sideways.
 */
export type ProductSection = { id: string; label: string };

type ProductSectionNavProps = {
  sections: ProductSection[];
  /** Distance from the top of the viewport when stuck (the site header's height). */
  top?: number;
  label?: string;
  className?: string;
} & React.HTMLAttributes<HTMLElement>;

export function ProductSectionNav({ sections, top = 0, label = 'On this page', className, style, ...rest }: ProductSectionNavProps) {
  const [active, setActive] = useState<string | undefined>(sections[0]?.id);

  useEffect(() => {
    const els = sections.map((s) => document.getElementById(s.id)).filter((e): e is HTMLElement => e !== null);
    if (els.length === 0 || typeof IntersectionObserver === 'undefined') return;
    const seen = new Map<string, boolean>();
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => seen.set(e.target.id, e.isIntersecting));
        const first = sections.find((s) => seen.get(s.id));
        if (first) setActive(first.id);
      },
      { rootMargin: `-${top + 56}px 0px -55% 0px` },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [sections, top]);

  if (sections.length < 2) return null;
  return (
    <nav
      aria-label={label}
      className={cn('sticky z-10 border-b border-border bg-surface-base/95 backdrop-blur', className)}
      style={{ top, ...style }}
      {...rest}
    >
      <ul className="flex gap-1 overflow-x-auto [scrollbar-width:none]">
        {sections.map((s) => {
          const on = s.id === active;
          return (
            <li key={s.id} className="shrink-0">
              <a
                href={`#${s.id}`}
                aria-current={on ? 'location' : undefined}
                className={cn(
                  'inline-block border-b-2 px-3 py-3 text-sm font-medium transition-colors',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-border-focus',
                  on ? 'border-primary text-text-primary' : 'border-transparent text-text-secondary hover:text-text-primary',
                )}
              >
                {s.label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

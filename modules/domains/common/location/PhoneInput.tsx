'use client';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import * as Flags from 'country-flag-icons/react/3x2';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronDown, faMagnifyingGlass } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { countryOfPhone, DIAL_COUNTRIES, dialPlan, internationalPhone } from '@/libs/utils/phone';
import { RequiredText } from '@/modules/ui/UiMessages';

/** Built-in strings, overridable per instance through `messages` (to translate them). */
export type PhoneInputMessages = {
  /** Accessible name of the country button and list. */
  country: string;
  search: string;
  noResults: string;
};

export const DEFAULT_PHONE_INPUT_MESSAGES: PhoneInputMessages = {
  country: 'Country',
  search: 'Search…',
  noResults: 'No results found.',
};

type PhoneInputProps = {
  id?: string;
  label: string;
  /** The whole number: "+90 532 123 45 67", or ''. */
  value?: string;
  /** While typing: the text as typed. On leaving the field, on Enter and when a country is chosen: the international number. */
  onChange?: (value: string) => void;
  /** Where an empty field starts (ISO 3166-1 alpha-2), for example the visitor's country from the server's GeoIP; it may arrive later. */
  country?: string;
  onCountryChange?: (country: string) => void;
  /** Language of the country names. Default: the page's language, else English. */
  locale?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  messages?: Partial<PhoneInputMessages>;
  className?: string;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'id' | 'type' | 'value' | 'defaultValue' | 'onChange' | 'required' | 'className'>;

const FALLBACK = 'US';

function Flag({ country }: { country: string }) {
  const Art = Flags[country as keyof typeof Flags] as React.ComponentType<React.SVGProps<SVGSVGElement>> | undefined;
  return Art ? <Art aria-hidden="true" className="h-4 w-6 shrink-0 rounded-[2px] shadow-sm" /> : <span aria-hidden="true" className="h-4 w-6 shrink-0" />;
}

/** Lower case without accents, so "turk" finds "Türkiye". */
function plain(text: string) {
  return text.toLocaleLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
}

/**
 * A phone number with its country in front: a flag to choose the country (with a search), and one field that keeps the whole
 * international number. National numbers get the country's code on leaving the field; a number typed with + moves the flag.
 * The focus ring belongs to the whole field.
 */
export function PhoneInput({
  id: idProp,
  label,
  value,
  onChange,
  country: startCountry,
  onCountryChange,
  locale,
  hint,
  error,
  required,
  disabled,
  readOnly,
  placeholder,
  messages,
  className,
  onBlur,
  onKeyDown,
  ...rest
}: PhoneInputProps) {
  const uid = useId();
  const id = idProp ?? uid;
  const m = { ...DEFAULT_PHONE_INPUT_MESSAGES, ...messages };
  const [internal, setInternal] = useState(value ?? '');
  const [picked, setPicked] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const edited = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const text = value !== undefined ? value : internal;
  const start = dialPlan(startCountry) ? startCountry! : FALLBACK;
  const written = /^\s*(\+|00)\s*\d/.test(text) ? text.replace(/^\s*00/, '+') : '';
  const country = (written && countryOfPhone(written, picked ?? start)) || (picked ?? start);
  const code = dialPlan(country)!.code;

  const names = useMemo(() => {
    let of = (c: string) => c;
    try {
      const display = new Intl.DisplayNames([locale || 'en'], { type: 'region' });
      of = (c) => display.of(c) ?? c;
    } catch {
      /* the codes */
    }
    return DIAL_COUNTRIES.map((c) => ({ code: c, name: of(c), dial: `+${dialPlan(c)!.code}` })).sort((a, b) => a.name.localeCompare(b.name, locale));
  }, [locale]);
  const found = useMemo(() => {
    const q = plain(search.trim());
    return q ? names.filter((n) => plain(`${n.name} ${n.code} ${n.dial}`).includes(q)) : names;
  }, [names, search]);
  const countryName = names.find((n) => n.code === country)?.name ?? country;

  function set(next: string) {
    if (value === undefined) setInternal(next);
    onChange?.(next);
  }

  /** Only what somebody typed is rewritten: a stored value is left as it is. */
  function tidy() {
    if (!edited.current) return;
    edited.current = false;
    const next = internationalPhone(text, country);
    if (next !== text) set(next);
  }

  function choose(next: string) {
    const national = text.trim().startsWith('+') ? text.trim().slice(1).replace(new RegExp(`^\\s*${code}`), '') : text;
    setPicked(next);
    setOpen(false);
    edited.current = true;
    set(`+${dialPlan(next)!.code} ${national.trim()}`);
    if (next !== country) onCountryChange?.(next);
    // After the new value is drawn: the caret belongs behind it.
    setTimeout(() => {
      const el = inputRef.current;
      el?.focus();
      el?.setSelectionRange(el.value.length, el.value.length);
    }, 0);
  }

  // Closing the list clears its search.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (!open) setSearch('');
  }

  useEffect(() => {
    if (!open) return;
    searchRef.current?.focus();
    const list = listRef.current;
    const on = list?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (list && on) list.scrollTop = on.offsetTop - 60;
    function onOutside(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [open]);

  function onListKey(e: React.KeyboardEvent) {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation(); // an open Modal around it stays open
      setOpen(false);
      buttonRef.current?.focus();
      return;
    }
    const options = [...(listRef.current?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])];
    const at = options.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'Enter' && at < 0) {
      e.preventDefault();
      if (found[0]) choose(found[0].code);
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const to = at + (e.key === 'ArrowDown' ? 1 : -1);
      if (to < 0) searchRef.current?.focus();
      else options[to]?.focus();
    }
  }

  const hintId = hint && !error ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const listId = `${id}-countries`;

  return (
    <div
      ref={rootRef}
      className={cn('space-y-1', className)}
      onBlur={(e) => {
        if (open && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <label htmlFor={id} className="block text-sm font-medium text-text-primary">
        {label}
        {required && (
          <>
            <span className="text-error ms-1" aria-hidden="true">*</span>
            <RequiredText />
          </>
        )}
      </label>

      <div className="relative">
        {/* A phone number reads left to right on every page, and its country stands before it. */}
        <div
          dir="ltr"
          className={cn(
            'flex h-10 w-full items-stretch rounded-md border transition-colors',
            'focus-within:ring-2 focus-within:ring-border-focus',
            open && 'ring-2 ring-border-focus',
            error ? 'border-error ring-1 ring-error bg-error-subtle' : 'border-border bg-surface-base',
            (disabled || readOnly) && 'bg-surface-sunken',
            disabled && 'opacity-50 cursor-not-allowed',
          )}
        >
          <button
            ref={buttonRef}
            type="button"
            disabled={disabled || readOnly}
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-controls={open ? listId : undefined}
            aria-label={`${m.country}: ${countryName} +${code}`}
            onClick={() => setOpen((o) => !o)}
            className={cn(
              'group my-1.5 flex shrink-0 items-center gap-2 border-e border-border ps-3 pe-2.5',
              'focus-visible:outline-none disabled:cursor-not-allowed',
            )}
          >
            <span className="rounded-[2px] group-focus-visible:ring-2 group-focus-visible:ring-border-focus">
              <Flag country={country} />
            </span>
            <FontAwesomeIcon icon={faChevronDown} aria-hidden="true" className={cn('h-2.5 w-2.5 text-text-disabled transition-transform', open && 'rotate-180')} />
          </button>
          <input
            {...rest}
            ref={inputRef}
            id={id}
            type="tel"
            inputMode="tel"
            autoComplete={rest.autoComplete ?? 'tel'}
            value={text}
            required={required}
            disabled={disabled}
            readOnly={readOnly}
            placeholder={placeholder ?? `+${code}`}
            aria-invalid={!!error}
            aria-describedby={[hintId, errorId].filter(Boolean).join(' ') || undefined}
            onChange={(e) => {
              edited.current = true;
              const next = e.target.value;
              if (/^\s*(\+|00)\s*\d/.test(next)) {
                const c = countryOfPhone(next.replace(/^\s*00/, '+'), country);
                if (c && c !== country) {
                  setPicked(c);
                  onCountryChange?.(c);
                }
              }
              set(next);
            }}
            onBlur={(e) => {
              tidy();
              onBlur?.(e);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') tidy();
              onKeyDown?.(e);
            }}
            className="min-w-0 flex-1 rounded-e-md bg-transparent px-3 text-sm text-text-primary placeholder:text-text-disabled focus-visible:outline-none disabled:cursor-not-allowed"
          />
        </div>

        {open && (
          <div
            onKeyDown={onListKey}
            className="absolute inset-s-0 top-full z-20 mt-1 w-full max-w-sm overflow-hidden rounded-md border border-border bg-surface-raised shadow-lg"
          >
            <div className="relative border-b border-border p-2">
              <FontAwesomeIcon icon={faMagnifyingGlass} aria-hidden="true" className="pointer-events-none absolute inset-s-4 top-1/2 h-3 w-3 -translate-y-1/2 text-text-disabled" />
              <input
                ref={searchRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={m.search}
                aria-label={m.search}
                aria-controls={listId}
                autoComplete="off"
                className={cn(
                  'block w-full rounded-md border border-border bg-surface-base py-1.5 ps-7 pe-3 text-sm',
                  'text-text-primary placeholder:text-text-disabled',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus',
                )}
              />
            </div>
            <ul ref={listRef} id={listId} role="listbox" aria-label={m.country} className="relative max-h-64 overflow-y-auto py-1">
              {found.length === 0 && <li className="px-3 py-4 text-center text-sm text-text-secondary">{m.noResults}</li>}
              {found.map((c) => (
                <li
                  key={c.code}
                  role="option"
                  tabIndex={-1}
                  aria-selected={c.code === country}
                  onClick={() => choose(c.code)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      choose(c.code);
                    }
                  }}
                  className={cn(
                    'flex cursor-pointer select-none items-center gap-2.5 px-3 py-2 text-sm text-text-primary transition-colors',
                    'hover:bg-surface-overlay focus-visible:bg-surface-overlay focus-visible:outline-none',
                    c.code === country && 'font-medium text-primary',
                  )}
                >
                  <Flag country={c.code} />
                  <span className="min-w-0 flex-1 truncate">{c.name}</span>
                  <span dir="ltr" className="text-xs tabular-nums text-text-secondary">{c.dial}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {hint && !error && <p id={hintId} className="text-xs text-text-secondary">{hint}</p>}
      {error && <p id={errorId} className="text-xs text-error" role="alert">{error}</p>}
    </div>
  );
}

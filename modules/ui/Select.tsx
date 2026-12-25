'use client';
import { cn } from '@/libs/utils/cn';
import { forwardRef, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronUp, faChevronDown, faCheck } from '@fortawesome/free-solid-svg-icons';
import { useUiMessages } from './UiMessages';
import { foldText } from './_shared/format';

export type SelectOption = {
  value: string;
  label: string;
  icon?: React.ReactNode;
  /** A second line under the label (custom list only), also matched by the search box and by type-ahead. */
  description?: string;
  /** Listed but cannot be chosen. */
  disabled?: boolean;
  /** The language the label is written in (a language's own name in a language list): set as `lang` on the label. */
  lang?: string;
  /** Text direction of the label. The label keeps to the row's start edge whatever its own direction. */
  dir?: 'ltr' | 'rtl';
  /** Content at the row's end, before the check mark (a badge). Custom list only. */
  trailing?: React.ReactNode;
};

/** Built-in strings, overridable per instance through `messages` (to translate them). */
export type SelectMessages = {
  /** Shown in the custom list when the search matches nothing. */
  noResults: string;
  /** Placeholder and accessible name of the search box (`searchable`). */
  search: string;
  /** Shown in the custom trigger when nothing is selected and no `placeholder` is given. */
  placeholder: string;
  /** Screen-reader suffix of a `required` label. */
  required: string;
};

export const DEFAULT_SELECT_MESSAGES: SelectMessages = {
  noResults: 'No results found.',
  search: 'Search…',
  placeholder: 'Select…',
  required: '(required)',
};

type BaseProps = {
  id: string;
  label: string;
  /**
   * Keep the label for screen readers only (it stays the control's accessible name): an editable table cell, a
   * toolbar control whose column heading or neighbours already say what it is.
   */
  hideLabel?: boolean;
  options: SelectOption[];
  placeholder?: string;
  hint?: string;
  error?: string;
  disabled?: boolean;
  required?: boolean;
  searchable?: boolean;
  /**
   * The open list hangs over what follows the control (as wide as the control, at most 18rem tall, capped to the room
   * left in the window; opened upwards when fewer than 160 px are left below and there is more room above) instead of
   * pushing it down. Always the custom
   * list, with or without icons. The list stays inside the control's own element, so in a Modal it stays inside the
   * focus trap; it needs an ancestor that does not clip (a Modal without `scrollable`).
   */
  floating?: boolean;
  className?: string;
  /** Overrides for the built-in English strings. */
  messages?: Partial<SelectMessages>;
};

type NativeProps = BaseProps & Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'id'>;

/** Gap between the control and a floating list, and the least room kept to the window's edge (px). */
const FLOAT_GAP = 4;
const FLOAT_EDGE = 8;
/** A floating list is never squeezed under this height (px): it runs past the window's edge instead. */
const FLOAT_MIN = 96;
/** With at least this much room under the control (about three rows) a floating list opens downwards, capped, even when it is longer. */
const FLOAT_ROOM = 160;
/** Keys typed within this time build one type-ahead word (ms, by the key events' own time stamps). */
const TYPE_AHEAD_MS = 500;

const OPTION = '[role="option"]:not([aria-disabled="true"])';

const enabledIn = (list: Element | null) => [...(list?.querySelectorAll<HTMLElement>(OPTION) ?? [])];

function CustomSelect({
  id, label, hideLabel, options, placeholder, hint, error, disabled, required, searchable, floating, autoFocus, className, messages,
  value, onChange,
}: BaseProps & { value?: string; onChange?: (v: string) => void; autoFocus?: boolean }) {
  const ui = useUiMessages();
  const m = { ...DEFAULT_SELECT_MESSAGES, required: ui.required, ...messages };
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: '', at: -Infinity });
  // A type-ahead key pressed on the closed control: the list opens on the match instead of on the selected option.
  const openOn = useRef<string | null>(null);

  const hintId  = hint && !error ? `${id}-hint` : undefined; // the hint is not rendered once an error replaces it
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  const selected = options.find((o) => o.value === value);
  const needle = searchable ? foldText(search.trim()) : '';
  const filtered = needle
    ? options.filter((o) => foldText(o.label).includes(needle) || (o.description !== undefined && foldText(o.description).includes(needle)))
    : options;

  // Closing the menu clears the search box.
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (!open) setSearch('');
  }

  const enabledOptions = () => enabledIn(listRef.current);

  useEffect(() => {
    if (!open) return;
    function onOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [open]);

  // The open list takes the focus: the search box when there is one, else the selected option (the first one that can be
  // chosen when nothing is selected), so the arrow keys start from it and a screen reader announces it.
  useEffect(() => {
    if (!open) return;
    if (searchable) {
      const t = setTimeout(() => searchRef.current?.focus(), 30);
      return () => clearTimeout(t);
    }
    const items = enabledIn(listRef.current);
    const wanted = openOn.current;
    openOn.current = null;
    const target =
      (wanted !== null ? items.find((el) => el.dataset.value === wanted) : undefined)
      ?? items.find((el) => el.getAttribute('aria-selected') === 'true')
      ?? items[0];
    target?.focus();
  }, [open, searchable]);

  // A floating list is measured once it is drawn: capped to the room under the control, or lifted above it when there is
  // too little room there and more above. It follows the window (resize, scroll) and the list's own length (search).
  useLayoutEffect(() => {
    if (!open || !floating) return;
    const popup = popupRef.current;
    const trigger = triggerRef.current;
    if (!popup || !trigger || typeof window === 'undefined') return;
    const place = () => {
      popup.style.maxHeight = '';
      popup.removeAttribute('data-placement');
      const rect = trigger.getBoundingClientRect();
      const need = popup.offsetHeight;
      if (need === 0) return; // not laid out
      const viewport = window.visualViewport?.height ?? document.documentElement.clientHeight;
      const below = viewport - rect.bottom - FLOAT_GAP - FLOAT_EDGE;
      const above = rect.top - FLOAT_GAP - FLOAT_EDGE;
      const up = need > below && below < FLOAT_ROOM && above > below;
      popup.setAttribute('data-placement', up ? 'top' : 'bottom');
      if (need > (up ? above : below)) popup.style.maxHeight = `${Math.max(FLOAT_MIN, Math.floor(up ? above : below))}px`;
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open, floating, filtered.length]);

  // `autoFocus`: the control takes the focus when it mounts. A tick later, so an overlay that opens with it (a Modal) has
  // already noted where the focus was, to give it back on close; the overlay's own first focus reads `data-autofocus`.
  useEffect(() => {
    if (!autoFocus) return;
    const t = setTimeout(() => triggerRef.current?.focus(), 0);
    return () => clearTimeout(t);
  }, [autoFocus]);

  function close(refocus = true) {
    setOpen(false);
    if (refocus) triggerRef.current?.focus();
  }

  function select(v: string) {
    onChange?.(v);
    close();
  }

  /** The option a type-ahead key lands on: a label (else a description) that starts with what was typed, from after `from` when one letter is repeated. */
  function typeAhead(key: string, from: string | undefined, now: number): string | undefined {
    const word = now - typed.current.at > TYPE_AHEAD_MS ? key : typed.current.text + key;
    typed.current = { text: word, at: now };
    const folded = foldText(word);
    const cycling = folded.length > 1 && [...folded].every((c) => c === folded[0]);
    const term = cycling ? folded[0] : folded;
    const pool = options.filter((o) => !o.disabled);
    const at = from === undefined ? -1 : pool.findIndex((o) => o.value === from);
    // one letter (also one letter pressed again and again) moves on from the current option; a longer word may stay on it
    const first = folded.length === 1 || cycling ? at + 1 : Math.max(0, at);
    const order = [...pool.slice(first), ...pool.slice(0, first)];
    const hit =
      order.find((o) => foldText(o.label).startsWith(term))
      ?? order.find((o) => o.description !== undefined && foldText(o.description).startsWith(term));
    return hit?.value;
  }

  const isTypeAheadKey = (e: React.KeyboardEvent) =>
    e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && (e.key !== ' ' || (typed.current.text !== '' && e.timeStamp - typed.current.at <= TYPE_AHEAD_MS));

  function onTriggerKeyDown(e: React.KeyboardEvent) {
    if (disabled) return;
    if (!open && isTypeAheadKey(e)) {
      const hit = typeAhead(e.key, value, e.timeStamp);
      if (hit !== undefined) { e.preventDefault(); openOn.current = hit; setOpen(true); }
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen((o) => !o); return; }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' && e.key !== 'Home' && e.key !== 'End') return;
    e.preventDefault();
    if (!open) { setOpen(true); return; }
    // the list is open with the focus still on the control (it was opened by a press): the key enters the list
    const items = enabledOptions();
    (e.key === 'ArrowUp' || e.key === 'End' ? items[items.length - 1] : (searchRef.current ?? items[0]))?.focus();
  }

  // Keys inside the open list. Arrow keys move between the options that can be chosen (wrapping), Home / End jump to the
  // ends, a typed letter jumps to the next match, Tab closes the list and moves on from the control.
  function onListKeyDown(e: React.KeyboardEvent) {
    const items = enabledOptions();
    const inSearch = e.target === searchRef.current;
    const i = items.indexOf(e.target as HTMLElement);
    if (e.key === 'Tab') { close(); return; }
    if (inSearch) {
      if (e.key === 'ArrowDown' && items.length) { e.preventDefault(); items[0].focus(); }
      else if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); const first = items[0]?.dataset.value; if (first !== undefined) select(first); }
      return;
    }
    if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length]?.focus(); return; }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (i <= 0 && searchRef.current) searchRef.current.focus();
      else items[(i - 1 + items.length) % items.length]?.focus();
      return;
    }
    if (e.key === 'Home') { e.preventDefault(); items[0]?.focus(); return; }
    if (e.key === 'End') { e.preventDefault(); items[items.length - 1]?.focus(); return; }
    if (isTypeAheadKey(e)) {
      e.preventDefault();
      const hit = typeAhead(e.key, items[i]?.dataset.value, e.timeStamp);
      if (hit !== undefined) items.find((el) => el.dataset.value === hit)?.focus();
    }
  }

  // Escape anywhere in an open list (trigger, search box, an option) closes the
  // list only: it is marked handled so an enclosing Modal / Drawer stays open.
  // With the list closed, Escape passes through to the overlay as usual.
  function onRootKeyDown(e: React.KeyboardEvent) {
    if (e.key !== 'Escape' || !open) return;
    e.preventDefault();
    e.stopPropagation();
    close();
  }

  // Focus that leaves the whole control (a press elsewhere is handled above) closes the list without pulling it back.
  function onRootBlur(e: React.FocusEvent) {
    if (!open || !e.relatedTarget || containerRef.current?.contains(e.relatedTarget as Node)) return;
    close(false);
  }

  const optionKeyDown = (v: string, off?: boolean) => (e: React.KeyboardEvent) => {
    if (e.key !== 'Enter' && (e.key !== ' ' || isTypeAheadKey(e))) return;
    e.preventDefault();
    e.stopPropagation();
    if (!off) select(v);
  };

  return (
    <div ref={containerRef} className={cn('space-y-1', className)} onKeyDown={onRootKeyDown} onBlur={onRootBlur}>
      <label id={`${id}-label`} className={cn(hideLabel ? 'sr-only' : 'block text-sm font-medium text-text-primary')}>
        {label}
        {required && <><span className="text-error ms-1" aria-hidden="true">*</span><span className="sr-only">{m.required}</span></>}
      </label>

      {/* The control and its list: the box a floating list hangs from. */}
      <div className={cn(floating && 'relative')}>
        <div
          ref={triggerRef}
          role="combobox"
          tabIndex={disabled ? -1 : 0}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={`${id}-listbox`}
          aria-labelledby={`${id}-label`}
          aria-describedby={describedBy}
          aria-disabled={disabled}
          aria-required={required}
          id={id}
          data-autofocus={autoFocus ? '' : undefined}
          onClick={() => !disabled && setOpen((o) => !o)}
          onKeyDown={onTriggerKeyDown}
          className={cn(
            'flex items-center gap-2 w-full rounded-md border px-3 py-2 text-sm text-text-primary transition-colors cursor-pointer',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus',
            error   ? 'border-error ring-1 ring-error bg-error-subtle'
                    : 'border-border bg-surface-base',
            disabled && 'opacity-50 cursor-not-allowed bg-surface-sunken'
          )}
        >
          {selected?.icon && <span className="shrink-0" aria-hidden="true">{selected.icon}</span>}
          <span className={cn('flex-1 min-w-0 truncate', !selected && 'text-text-disabled')}>
            {selected
              ? (selected.lang || selected.dir ? <span lang={selected.lang} dir={selected.dir}>{selected.label}</span> : selected.label)
              : (placeholder ?? m.placeholder)}
          </span>
          <FontAwesomeIcon icon={open ? faChevronUp : faChevronDown} className="w-3 h-3 shrink-0 text-text-disabled" aria-hidden="true" />
        </div>

        {open && (
          <div
            ref={popupRef}
            data-part="list"
            onKeyDown={onListKeyDown}
            className={cn(
              'z-20 w-full rounded-md border border-border bg-surface-raised text-text-primary shadow-lg overflow-hidden',
              floating
                ? 'absolute inset-x-0 top-full mt-1 flex flex-col data-[placement=top]:top-auto data-[placement=top]:bottom-full data-[placement=top]:mt-0 data-[placement=top]:mb-1'
                : 'mt-1',
            )}
          >
            {searchable && (
              <div className="p-2 border-b border-border shrink-0">
                <input
                  ref={searchRef}
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={m.search}
                  aria-label={m.search}
                  aria-controls={`${id}-listbox`}
                  autoComplete="off"
                  className={cn(
                    // 16 px on phones: smaller makes iOS zoom in on focus
                    'block w-full rounded-md border border-border bg-surface-base px-3 py-1.5 text-sm max-sm:text-base',
                    'text-text-primary placeholder:text-text-disabled',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus'
                  )}
                />
              </div>
            )}
            <ul
              ref={listRef}
              id={`${id}-listbox`}
              role="listbox"
              aria-labelledby={`${id}-label`}
              className={cn('py-1 overflow-y-auto', floating ? 'max-h-72 min-h-0 flex-1' : 'max-h-48')}
            >
              {placeholder && !search && (
                <li
                  role="option"
                  aria-selected={!value}
                  data-value=""
                  onClick={() => select('')}
                  tabIndex={-1}
                  onKeyDown={optionKeyDown('')}
                  className={cn(
                    'flex items-center gap-2 px-3 py-2 text-sm cursor-pointer text-text-disabled select-none',
                    'hover:bg-surface-overlay focus-visible:outline-none focus-visible:bg-surface-overlay'
                  )}
                >
                  {placeholder}
                </li>
              )}
              {filtered.length === 0 ? (
                <li className="px-3 py-2 text-sm text-text-secondary">{m.noResults}</li>
              ) : (
                filtered.map((opt) => {
                  const active = opt.value === value;
                  const rich = opt.description !== undefined || opt.lang !== undefined || opt.dir !== undefined;
                  return (
                    <li
                      key={opt.value}
                      role="option"
                      aria-selected={active}
                      aria-disabled={opt.disabled || undefined}
                      data-value={opt.value}
                      onClick={() => { if (!opt.disabled) select(opt.value); }}
                      tabIndex={-1}
                      onKeyDown={optionKeyDown(opt.value, opt.disabled)}
                      className={cn(
                        'flex items-center gap-2 px-3 py-2 text-sm select-none',
                        'transition-colors motion-reduce:transition-none',
                        'focus-visible:outline-none focus-visible:bg-surface-overlay',
                        opt.disabled ? 'cursor-not-allowed' : 'cursor-pointer hover:bg-surface-overlay',
                        active && 'text-primary font-medium'
                      )}
                    >
                      {opt.icon && <span className={cn('shrink-0', opt.disabled && 'opacity-50')} aria-hidden="true">{opt.icon}</span>}
                      {rich ? (
                        <span className={cn('flex min-w-0 flex-1 flex-col', opt.disabled && 'opacity-50')}>
                          {/* self-start: the label keeps to the row's start edge whatever its own direction */}
                          <span lang={opt.lang} dir={opt.dir} className="max-w-full self-start truncate">{opt.label}</span>
                          {opt.description !== undefined && (
                            <span className="truncate text-xs font-normal text-text-secondary">{opt.description}</span>
                          )}
                        </span>
                      ) : (
                        opt.disabled ? <span className="opacity-50">{opt.label}</span> : opt.label
                      )}
                      {opt.trailing !== undefined && <span className={cn('shrink-0', !rich && 'ms-auto')}>{opt.trailing}</span>}
                      {active && <FontAwesomeIcon icon={faCheck} className={cn('w-3 h-3 shrink-0 text-primary', !rich && opt.trailing === undefined && 'ms-auto')} aria-hidden="true" />}
                    </li>
                  );
                })
              )}
            </ul>
          </div>
        )}
      </div>

      {hint && !error && <p id={hintId} className="text-xs text-text-secondary">{hint}</p>}
      {error && <p id={errorId} className="text-xs text-error" role="alert">{error}</p>}
    </div>
  );
}

export const Select = forwardRef<HTMLSelectElement, NativeProps>(function Select({ id, label, hideLabel, options, placeholder, hint, error, disabled, required, searchable, floating, className, messages, ...props }, ref) {
  const ui = useUiMessages();
  // The custom list: whatever the native <select> cannot draw (an icon, a second line, a badge), a search box, or a floating list.
  const custom = searchable || floating || options.some((o) => o.icon || o.description !== undefined || o.trailing !== undefined);

  if (custom) {
    const { value, onChange, autoFocus } = props as { value?: string; onChange?: React.ChangeEventHandler<HTMLSelectElement>; autoFocus?: boolean };
    return (
      <CustomSelect
        id={id} label={label} hideLabel={hideLabel} options={options} placeholder={placeholder}
        hint={hint} error={error} disabled={disabled} required={required}
        searchable={searchable} floating={floating} autoFocus={autoFocus} className={className} messages={messages}
        value={value as string | undefined}
        onChange={(v) => onChange?.({ target: { value: v } } as React.ChangeEvent<HTMLSelectElement>)}
      />
    );
  }

  const hintId  = hint && !error ? `${id}-hint` : undefined; // the hint is not rendered once an error replaces it
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={cn('space-y-1', className)}>
      <label htmlFor={id} className={cn(hideLabel ? 'sr-only' : 'block text-sm font-medium text-text-primary')}>
        {label}
        {required && (
          <>
            <span className="text-error ms-1" aria-hidden="true">*</span>
            <span className="sr-only">{messages?.required ?? ui.required}</span>
          </>
        )}
      </label>
      {/* `appearance-none` drops the native arrow, so draw the chevron CustomSelect and MultiSelect use. */}
      <div className="relative">
        <select
          ref={ref}
          id={id}
          disabled={disabled}
          required={required}
          aria-describedby={describedBy}
          aria-invalid={!!error}
          data-testid={`select-${id}`}
          className={cn(
            'block w-full rounded-md border ps-3 pe-8 py-2 text-sm transition-colors appearance-none',
            'bg-surface-base text-text-primary',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:border-border-focus',
            'disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-surface-sunken',
            error ? 'border-error ring-1 ring-error bg-error-subtle' : 'border-border'
          )}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} disabled={opt.disabled} lang={opt.lang}>{opt.label}</option>
          ))}
        </select>
        <FontAwesomeIcon
          icon={faChevronDown}
          className="pointer-events-none absolute inset-e-3 top-1/2 -translate-y-1/2 w-3 h-3 text-text-disabled"
          aria-hidden="true"
        />
      </div>
      {hint && !error && <p id={hintId} className="text-xs text-text-secondary">{hint}</p>}
      {error && <p id={errorId} className="text-xs text-error" role="alert">{error}</p>}
    </div>
  );
});

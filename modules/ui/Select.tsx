'use client';
import { cn } from '@/libs/utils/cn';
import { forwardRef, useEffect, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronUp, faChevronDown, faCheck } from '@fortawesome/free-solid-svg-icons';
import { useUiMessages } from './UiMessages';

export type SelectOption = { value: string; label: string; icon?: React.ReactNode };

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
  className?: string;
  /** Overrides for the built-in English strings. */
  messages?: Partial<SelectMessages>;
};

type NativeProps = BaseProps & Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'id'>;

function CustomSelect({
  id, label, hideLabel, options, placeholder, hint, error, disabled, required, searchable, className, messages,
  value, onChange,
}: BaseProps & { value?: string; onChange?: (v: string) => void }) {
  const ui = useUiMessages();
  const m = { ...DEFAULT_SELECT_MESSAGES, required: ui.required, ...messages };
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const hintId  = hint && !error ? `${id}-hint` : undefined; // the hint is not rendered once an error replaces it
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  const selected = options.find((o) => o.value === value);
  const filtered = searchable && search
    ? options.filter((o) => o.label.toLowerCase().includes(search.toLowerCase()))
    : options;

  // Closing the menu clears the search box.
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (!open) setSearch('');
  }

  useEffect(() => {
    if (!open) return;
    if (searchable) setTimeout(() => searchRef.current?.focus(), 30);
    function onOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [open, searchable]);

  function select(v: string) {
    onChange?.(v);
    setOpen(false);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen((o) => !o); }
  }

  // Escape anywhere in an open list (trigger, search box, an option) closes the
  // list only: it is marked handled so an enclosing Modal / Drawer stays open.
  // With the list closed, Escape passes through to the overlay as usual.
  function onRootKeyDown(e: React.KeyboardEvent) {
    if (e.key !== 'Escape' || !open) return;
    e.preventDefault();
    e.stopPropagation();
    setOpen(false);
    triggerRef.current?.focus();
  }

  return (
    <div ref={containerRef} className={cn('space-y-1', className)} onKeyDown={onRootKeyDown}>
      <label id={`${id}-label`} className={cn(hideLabel ? 'sr-only' : 'block text-sm font-medium text-text-primary')}>
        {label}
        {required && <><span className="text-error ms-1" aria-hidden="true">*</span><span className="sr-only">{m.required}</span></>}
      </label>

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
        onClick={() => !disabled && setOpen((o) => !o)}
        onKeyDown={onKeyDown}
        className={cn(
          'flex items-center gap-2 w-full rounded-md border px-3 py-2 text-sm transition-colors cursor-pointer',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus',
          error   ? 'border-error ring-1 ring-error bg-error-subtle'
                  : 'border-border bg-surface-base',
          disabled && 'opacity-50 cursor-not-allowed bg-surface-sunken'
        )}
      >
        {selected?.icon && <span className="shrink-0">{selected.icon}</span>}
        <span className={cn('flex-1', !selected && 'text-text-disabled')}>
          {selected ? selected.label : (placeholder ?? m.placeholder)}
        </span>
        <FontAwesomeIcon icon={open ? faChevronUp : faChevronDown} className="w-3 h-3 text-text-disabled" aria-hidden="true" />
      </div>

      {open && (
        <div className="z-20 w-full rounded-md border border-border bg-surface-raised shadow-lg overflow-hidden">
          {searchable && (
            <div className="p-2 border-b border-border">
              <input
                ref={searchRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={m.search}
                aria-label={m.search}
                className={cn(
                  'block w-full rounded-md border border-border bg-surface-base px-3 py-1.5 text-sm',
                  'text-text-primary placeholder:text-text-disabled',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus'
                )}
              />
            </div>
          )}
          <ul id={`${id}-listbox`} role="listbox" aria-labelledby={`${id}-label`} className="py-1 max-h-48 overflow-y-auto">
            {placeholder && !search && (
              <li
                role="option"
                aria-selected={!value}
                onClick={() => select('')}
                tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(''); } }}
                className={cn(
                  'flex items-center gap-2 px-3 py-2 text-sm cursor-pointer text-text-disabled select-none',
                  'hover:bg-surface-overlay focus-visible:outline-none focus-visible:bg-surface-overlay'
                )}
              >
                {placeholder}
              </li>
            )}
            {filtered.length === 0 ? (
              <li className="px-3 py-4 text-sm text-center text-text-secondary">{m.noResults}</li>
            ) : (
              filtered.map((opt) => {
                const active = opt.value === value;
                return (
                  <li
                    key={opt.value}
                    role="option"
                    aria-selected={active}
                    onClick={() => select(opt.value)}
                    tabIndex={0}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(opt.value); } }}
                    className={cn(
                      'flex items-center gap-2 px-3 py-2 text-sm cursor-pointer select-none',
                      'hover:bg-surface-overlay transition-colors',
                      'focus-visible:outline-none focus-visible:bg-surface-overlay',
                      active && 'text-primary font-medium'
                    )}
                  >
                    {opt.icon && <span className="shrink-0" aria-hidden="true">{opt.icon}</span>}
                    {opt.label}
                    {active && <FontAwesomeIcon icon={faCheck} className="ms-auto w-3 h-3 text-primary" aria-hidden="true" />}
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}

      {hint && !error && <p id={hintId} className="text-xs text-text-secondary">{hint}</p>}
      {error && <p id={errorId} className="text-xs text-error" role="alert">{error}</p>}
    </div>
  );
}

export const Select = forwardRef<HTMLSelectElement, NativeProps>(function Select({ id, label, hideLabel, options, placeholder, hint, error, disabled, required, searchable, className, messages, ...props }, ref) {
  const ui = useUiMessages();
  const hasIcons = options.some((o) => o.icon);

  if (hasIcons || searchable) {
    const { value, onChange, ...rest } = props as { value?: string; onChange?: React.ChangeEventHandler<HTMLSelectElement> };
    return (
      <CustomSelect
        id={id} label={label} hideLabel={hideLabel} options={options} placeholder={placeholder}
        hint={hint} error={error} disabled={disabled} required={required}
        searchable={searchable} className={className} messages={messages}
        value={value as string | undefined}
        onChange={(v) => onChange?.({ target: { value: v } } as React.ChangeEvent<HTMLSelectElement>)}
        {...rest}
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
            <option key={opt.value} value={opt.value}>{opt.label}</option>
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

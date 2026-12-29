'use client';
// modules/ui/LocaleSwitcher/index.tsx
//
// LocaleSwitcher — a language picker for public pages. Options are links when they have an `href` (they work with no
// JavaScript: the menu is a native <details>), or buttons when they do not. Names are shown in their own language
// with `lang` and `dir` set, the current locale is marked in text, and a locale whose page is only available in a
// fallback language says so. Logical CSS properties keep it right in right-to-left pages.
//
// Three presentations: `menu` (the disclosure above), `inline` (every option in a row) and `modal`, for a header that
// has no room for a list or a site with many languages: a trigger button opens the library's Modal (focus trap, scroll
// lock, Escape, backdrop press, focus back on the trigger) holding ONE dropdown (the library's Select: flag, own name,
// second name, a check on the selected one) and a footer with Cancel and Continue. Choosing in the dropdown only
// changes the selection; Continue switches to it.
//
// The trigger of `menu` and `modal` shows the current language's flag (`LocaleFlag`, twenty-one drawings in `./flags`;
// `LocaleOption.icon` overrides, `flags={false}` turns them off), and the globe when the language has none.
//
// No JavaScript: the `menu` and `inline` variants of links work without it. The `modal` variant does not: its trigger
// is a button that opens a portaled dialog, so before hydration (or with scripts off) it offers no language, and its
// languages are not links in the page. A page that must offer its languages without JavaScript, or to a crawler, keeps
// a plain list of the same links elsewhere (the footer's `inline` variant is the usual place), or uses `menu`.
//
// Not the same as `LanguageSwitcher` in `domains/common` (a flag dropdown wired to the demo's i18n config): this one
// has no i18n dependency and draws its own few flags, so an app can vendor it as is.

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCheck, faChevronDown, faGlobe, faTriangleExclamation } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { Modal } from '../Overlays/Modal';
import { Select, type SelectOption } from '../Select';
import { Button } from '../Button';
import { fillMessage } from '../_shared/format';
import { activeElement, addOutsideListener, isRtlElement } from '../_shared/dom';
import { LocaleFlag, hasLocaleFlag } from './flags';

export { LocaleFlag, hasLocaleFlag, localeFlagKey, LOCALE_FLAGS } from './flags';
export type { LocaleFlagProps } from './flags';

export type LocaleOption = {
  /** BCP 47 code: `en`, `pt-BR`, `ar`. Becomes the link's `hreflang` and the name's `lang`. */
  code: string;
  /** The language's own name: `Türkçe`, `العربية`. */
  name: string;
  /** A second, familiar name (`Turkish`), shown small. */
  englishName?: string;
  /** Makes this option a link (good for SEO and for no-JS). */
  href?: string;
  /** Text direction of the name. Default = from the language (Arabic, Hebrew, Persian and Urdu are right to left). */
  dir?: 'ltr' | 'rtl';
  /**
   * This page has no translation in this locale, so the fallback language is shown. `menu` and `inline` still list it
   * (as a link to the fallback page) with the badge; the `modal` variant's dropdown lists it disabled with the badge.
   */
  fallback?: boolean;
  /**
   * The leading visual of this language, in place of the built-in flag (`LocaleFlag`): on the `menu` / `modal` trigger
   * when it is the current one, and in the `modal` variant's dropdown. About 24 x 16 px, in a 1.5rem slot. Decorative:
   * it is hidden from assistive technology, the name is the label.
   */
  icon?: React.ReactNode;
};

export type LocaleSwitcherMessages = {
  label: string;
  current: string;
  fallback: string;
  fallbackHint: string;
  /** `{name}` */
  triggerAria: string;
  /** Title of the `modal` variant's dialog. */
  dialogTitle: string;
  /** One line under the dialog's title. Empty = none. */
  dialogDescription: string;
  /** Accessible name of the dialog's close button. */
  close: string;
  /** The dialog's primary button: switches to the language selected in the dropdown. */
  continue: string;
  /** The dialog's other button: closes it without switching. */
  cancel: string;
  /** Placeholder and accessible name of the dropdown's search box (`searchable`). */
  searchPlaceholder: string;
  noResults: string;
};

export const DEFAULT_LOCALE_SWITCHER_MESSAGES: LocaleSwitcherMessages = {
  label: 'Language',
  current: 'current',
  fallback: 'fallback shown',
  fallbackHint: 'This page is not translated into this language yet; the fallback language is shown.',
  triggerAria: 'Language: {name}',
  dialogTitle: 'Choose a language',
  dialogDescription: '',
  close: 'Close',
  continue: 'Continue',
  cancel: 'Cancel',
  searchPlaceholder: 'Search languages',
  noResults: 'No language matches',
};

/** Above this many locales the `modal` variant's dropdown has a search box (`searchable="auto"`). */
export const LOCALE_SEARCH_THRESHOLD = 9;

export type LocaleSwitcherProps = {
  locales: LocaleOption[];
  /** Code of the current locale. */
  current: string;
  /** Called when an option is chosen (before a link navigates; call `event.preventDefault()` to handle navigation yourself). */
  onChange?: (code: string, option: LocaleOption, event: React.SyntheticEvent) => void;
  /**
   * `menu`: a disclosure (default). `inline`: every option visible in a row. `modal`: a button that opens a dialog
   * with one dropdown and Cancel / Continue (needs JavaScript; see the note at the top of the file). In `modal`,
   * `onChange` runs when Continue is pressed, not when the dropdown's selection changes.
   */
  variant?: 'menu' | 'inline' | 'modal';
  size?: 'sm' | 'md';
  /** `modal` only: the trigger shows the flag and the upper-case language code (`TR`) instead of the name, for a tight header. */
  compact?: boolean;
  /** `modal` only: a search box in the open dropdown. `auto` (default) = when there are more than 9 locales. Type-ahead works either way. */
  searchable?: boolean | 'auto';
  /**
   * Draw the built-in flag of each language (`LocaleFlag`) where none is given as `LocaleOption.icon`: on the `menu`
   * and `modal` trigger for the current language, and in the `modal` dropdown. Default = true. `false` = the globe on
   * the trigger and no leading visual in the dropdown (an option's own `icon` is still shown).
   */
  flags?: boolean;
  /** Show `englishName` beside each name. Default = true when given. */
  showEnglishName?: boolean;
  /** Align the open menu to the end instead of the start. */
  alignEnd?: boolean;
  /** Force a text direction for the whole control. Default = inherited. */
  dir?: 'ltr' | 'rtl';
  messages?: Partial<LocaleSwitcherMessages>;
  className?: string;
};

const RTL_LANGS = new Set(['ar', 'he', 'fa', 'ur', 'ps', 'sd', 'ug', 'yi', 'dv', 'ckb']);

/** The text direction of a language code (`ar`, `ar-EG`, `he` are right to left). */
export function localeDirection(code: string): 'ltr' | 'rtl' {
  return RTL_LANGS.has(code.toLowerCase().split('-')[0]) ? 'rtl' : 'ltr';
}

export function LocaleSwitcher({
  locales, current, onChange, variant = 'menu', size = 'md', compact = false, searchable = 'auto', flags = true, showEnglishName, alignEnd = false, dir, messages, className,
}: LocaleSwitcherProps) {
  const msg = useMemo(() => ({ ...DEFAULT_LOCALE_SWITCHER_MESSAGES, ...messages }), [messages]);
  const uid = useId();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const summaryRef = useRef<HTMLElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState(false);
  // `modal`: the language selected in the dropdown, which Continue switches to.
  const [selected, setSelected] = useState(current);
  // The dialog is portaled to <body>, outside a right-to-left ancestor of the trigger: it takes the trigger's direction when it opens.
  const [dialogDir, setDialogDir] = useState<'ltr' | 'rtl'>(dir ?? 'ltr');
  const setPanelDir = useCallback((panel: HTMLDivElement | null) => { if (panel) panel.dir = dialogDir; }, [dialogDir]);
  const currentOption = locales.find((l) => l.code === current) ?? locales[0];
  const withEnglish = showEnglishName ?? locales.some((l) => l.englishName);

  // Outside click and focus leaving close the menu (the native <details> only closes on its own summary).
  useEffect(() => {
    if (!open || variant !== 'menu') return;
    return addOutsideListener(rootRef.current, () => setOpen(false));
  }, [open, variant]);

  /** A language's leading visual: its own `icon`, else the built-in flag, else nothing. */
  const visual = (opt: LocaleOption): React.ReactNode => opt.icon ?? (flags && hasLocaleFlag(opt.code) ? <LocaleFlag code={opt.code} /> : null);
  /** The start of a trigger: the current language's flag in the 1.5rem slot, or the globe when it has none. */
  const triggerVisual = (opt: LocaleOption) => {
    const own = visual(opt);
    return own != null
      ? <span data-part="flag" aria-hidden="true" className="flex w-6 shrink-0 items-center justify-center">{own}</span>
      : <FontAwesomeIcon icon={faGlobe} aria-hidden="true" className="h-3.5 w-3.5 text-text-secondary" />;
  };
  const fallbackBadge = (
    <span title={msg.fallbackHint} className="inline-flex shrink-0 items-center gap-1 rounded-full bg-warning-subtle px-1.5 py-0.5 text-[10px] font-medium text-warning-fg">
      <FontAwesomeIcon icon={faTriangleExclamation} aria-hidden="true" className="h-2.5 w-2.5" />
      {msg.fallback}
    </span>
  );

  const choose = (opt: LocaleOption, e: React.SyntheticEvent) => {
    onChange?.(opt.code, opt, e);
    setOpen(false);
  };

  const onMenuKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    const items = [...(rootRef.current?.querySelectorAll<HTMLElement>('[data-locale]') ?? [])];
    const i = items.indexOf(activeElement() as HTMLElement);
    if (e.key === 'Escape') { setOpen(false); summaryRef.current?.focus(); e.preventDefault(); return; }
    if (e.key === 'ArrowDown') items[Math.min(items.length - 1, i + 1)]?.focus();
    else if (e.key === 'ArrowUp') items[Math.max(0, i - 1)]?.focus();
    else if (e.key === 'Home') items[0]?.focus();
    else if (e.key === 'End') items[items.length - 1]?.focus();
    else return;
    e.preventDefault();
  };

  const itemClasses = (isCurrent: boolean) => cn(
    'flex w-full items-center gap-2 rounded px-2.5 text-start text-sm transition-colors',
    size === 'sm' ? 'py-1' : 'py-1.5',
    'hover:bg-surface-overlay focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus',
    isCurrent ? 'font-semibold text-text-primary' : 'text-text-primary',
  );

  const renderOption = (opt: LocaleOption) => {
    const isCurrent = opt.code === currentOption?.code;
    const optDir = opt.dir ?? localeDirection(opt.code);
    const inner = (
      <>
        <span className="flex w-4 shrink-0 justify-center" aria-hidden="true">
          {isCurrent && <FontAwesomeIcon icon={faCheck} className="h-3 w-3 text-primary" />}
        </span>
        <span lang={opt.code} dir={optDir} className="min-w-0 flex-1 truncate">{opt.name}</span>
        {withEnglish && opt.englishName && <span className="text-xs text-text-secondary">{opt.englishName}</span>}
        {opt.fallback && (
          <span title={msg.fallbackHint} className="inline-flex shrink-0 items-center gap-1 rounded-full bg-warning-subtle px-1.5 py-0.5 text-[10px] font-medium text-warning-fg">
            <FontAwesomeIcon icon={faTriangleExclamation} aria-hidden="true" className="h-2.5 w-2.5" />
            {msg.fallback}
          </span>
        )}
        {isCurrent && <span className="sr-only">({msg.current})</span>}
      </>
    );
    return opt.href ? (
      <a
        href={opt.href}
        hrefLang={opt.code}
        data-locale={opt.code}
        aria-current={isCurrent ? 'true' : undefined}
        onClick={(e) => choose(opt, e)}
        className={itemClasses(isCurrent)}
      >
        {inner}
      </a>
    ) : (
      <button
        type="button"
        data-locale={opt.code}
        aria-pressed={isCurrent}
        onClick={(e) => choose(opt, e)}
        className={itemClasses(isCurrent)}
      >
        {inner}
      </button>
    );
  };

  if (!currentOption) return null;

  if (variant === 'inline') {
    return (
      <nav aria-label={msg.label} dir={dir} className={className}>
        <ul className="flex flex-wrap items-center gap-1">
          {locales.map((opt) => <li key={opt.code}>{renderOption(opt)}</li>)}
        </ul>
      </nav>
    );
  }

  if (variant === 'modal') {
    const withSearch = searchable === 'auto' ? locales.length > LOCALE_SEARCH_THRESHOLD : searchable;
    // One leading column for the whole list: every row keeps it once any language has a visual.
    const withIcons = flags || locales.some((l) => l.icon != null);
    const currentDir = currentOption.dir ?? localeDirection(currentOption.code);
    // `TR`; the whole code (`ZH-HANT`) only when two locales share the language part.
    const language = (code: string) => code.split('-')[0].toLowerCase();
    const shortCode = (locales.filter((l) => language(l.code) === language(currentOption.code)).length > 1
      ? currentOption.code
      : currentOption.code.split('-')[0]).toUpperCase();
    const chosen = locales.find((l) => l.code === selected) ?? currentOption;
    const changed = chosen.code !== currentOption.code;

    const openDialog = () => {
      setDialogDir(dir ?? (isRtlElement(triggerRef.current) ? 'rtl' : 'ltr'));
      setSelected(currentOption.code);
      setOpen(true);
    };
    const closeDialog = () => setOpen(false);
    // Continue: the app hears of it first (and may take the navigation over), a link then navigates by itself.
    const go = (e: React.SyntheticEvent) => {
      onChange?.(chosen.code, chosen, e);
      closeDialog();
    };

    const options: SelectOption[] = locales.map((l) => ({
      value: l.code,
      label: l.name,
      lang: l.code,
      dir: l.dir ?? localeDirection(l.code),
      description: withEnglish && l.englishName && l.englishName !== l.name ? l.englishName : undefined,
      // a language this page does not exist in cannot be switched to
      disabled: l.fallback || undefined,
      icon: withIcons ? (
        <span data-part="icon" className="flex w-6 items-center justify-center">
          {visual(l) ?? (flags ? <FontAwesomeIcon icon={faGlobe} className="h-4 w-4 text-text-secondary" /> : null)}
        </span>
      ) : undefined,
      trailing: l.fallback ? fallbackBadge : undefined,
    }));

    return (
      <div dir={dir} className={cn('inline-block text-sm', className)}>
        <button
          ref={triggerRef}
          type="button"
          data-part="trigger"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-label={fillMessage(msg.triggerAria, { name: currentOption.name })}
          onClick={openDialog}
          className={cn(
            'flex cursor-pointer items-center gap-2 rounded-md border border-border bg-surface-base text-text-primary transition-colors',
            size === 'sm' ? 'px-2 py-1' : 'px-3 py-1.5',
            'hover:bg-surface-overlay focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus',
          )}
        >
          {triggerVisual(currentOption)}
          {compact
            ? <span data-part="code" className="font-medium">{shortCode}</span>
            : <span lang={currentOption.code} dir={currentDir}>{currentOption.name}</span>}
          {currentOption.fallback && (
            <span title={msg.fallbackHint} data-part="fallback" className="inline-flex items-center gap-1 rounded-full bg-warning-subtle px-1.5 py-0.5 text-[10px] font-medium text-warning-fg">
              <FontAwesomeIcon icon={faTriangleExclamation} aria-hidden="true" className="h-2.5 w-2.5" />
              <span className={cn(compact && 'sr-only')}>{msg.fallback}</span>
            </span>
          )}
        </button>
        <Modal
          ref={setPanelDir}
          open={open}
          onClose={closeDialog}
          title={msg.dialogTitle}
          description={msg.dialogDescription || undefined}
          closeLabel={msg.close}
          size="md"
          // The body does not scroll or clip: the open list hangs over the footer and past the panel's edge.
          // The panel's scale-in is dropped for reduced motion (the Modal's own fade stays).
          className="motion-reduce:transition-none"
          footer={
            <>
              <Button variant="ghost" data-part="cancel" onClick={closeDialog}>{msg.cancel}</Button>
              {/* Disabled until another language is selected (the library's rule for a dialog with nothing to apply);
                  then a link when the language has an address (it navigates by itself), else a button. */}
              {changed && chosen.href ? (
                <Button as="a" href={chosen.href} hrefLang={chosen.code} data-part="continue" onClick={go}>{msg.continue}</Button>
              ) : (
                <Button data-part="continue" disabled={!changed} onClick={go}>{msg.continue}</Button>
              )}
            </>
          }
        >
          <Select
            id={`${uid}-language`}
            label={msg.label}
            floating
            autoFocus
            searchable={withSearch}
            options={options}
            value={chosen.code}
            onChange={(e) => setSelected(e.target.value)}
            messages={{ search: msg.searchPlaceholder, noResults: msg.noResults }}
          />
        </Modal>
      </div>
    );
  }

  const currentDir = currentOption.dir ?? localeDirection(currentOption.code);
  return (
    <div ref={rootRef} dir={dir} className={cn('relative inline-block text-sm', className)} onKeyDown={onMenuKeyDown}>
      <details
        open={open}
        onToggle={(e) => setOpen((e.currentTarget as HTMLDetailsElement).open)}
        className="group"
      >
        <summary
          ref={summaryRef}
          aria-label={fillMessage(msg.triggerAria, { name: currentOption.name })}
          className={cn(
            'flex cursor-pointer list-none items-center gap-2 rounded-md border border-border bg-surface-base text-text-primary transition-colors [&::-webkit-details-marker]:hidden',
            size === 'sm' ? 'px-2 py-1' : 'px-3 py-1.5',
            'hover:bg-surface-overlay focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus',
          )}
        >
          {triggerVisual(currentOption)}
          <span lang={currentOption.code} dir={currentDir}>{currentOption.name}</span>
          {currentOption.fallback && (
            <span title={msg.fallbackHint} data-part="fallback" className="inline-flex items-center gap-1 rounded-full bg-warning-subtle px-1.5 py-0.5 text-[10px] font-medium text-warning-fg">
              <FontAwesomeIcon icon={faTriangleExclamation} aria-hidden="true" className="h-2.5 w-2.5" />
              {msg.fallback}
            </span>
          )}
          <FontAwesomeIcon icon={faChevronDown} aria-hidden="true" className="h-3 w-3 text-text-disabled transition-transform group-open:rotate-180 motion-reduce:transition-none" />
        </summary>
        <ul
          id={`${uid}-menu`}
          aria-label={msg.label}
          className={cn(
            'absolute top-full z-20 mt-1 min-w-48 max-w-xs rounded-md border border-border bg-surface-raised p-1 shadow-lg',
            alignEnd ? 'inset-e-0' : 'inset-s-0',
          )}
        >
          {locales.map((opt) => <li key={opt.code}>{renderOption(opt)}</li>)}
        </ul>
      </details>
    </div>
  );
}

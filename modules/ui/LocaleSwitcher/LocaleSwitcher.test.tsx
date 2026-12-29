import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { LocaleSwitcher, LocaleFlag, LOCALE_FLAGS, hasLocaleFlag, localeFlagKey, localeDirection, type LocaleOption } from './index';
import { foldText } from '../_shared/format';

const locales: LocaleOption[] = [
  { code: 'en', name: 'English', englishName: 'English', href: '/en/status' },
  { code: 'tr', name: 'Türkçe', englishName: 'Turkish', href: '/tr/status', fallback: true },
  { code: 'ar', name: 'العربية', englishName: 'Arabic', href: '/ar/status' },
];
const buttonLocales: LocaleOption[] = locales.map(({ href: _href, ...rest }) => { void _href; return rest; });

const details = () => document.querySelector('details') as HTMLDetailsElement;
const summary = () => document.querySelector('summary') as HTMLElement;
const open = () => { details().open = true; fireEvent(details(), new Event('toggle')); };

describe('localeDirection', () => {
  it('knows right-to-left languages, with or without a region', () => {
    expect(localeDirection('ar')).toBe('rtl');
    expect(localeDirection('ar-EG')).toBe('rtl');
    expect(localeDirection('he')).toBe('rtl');
    expect(localeDirection('fa')).toBe('rtl');
    expect(localeDirection('en')).toBe('ltr');
    expect(localeDirection('pt-BR')).toBe('ltr');
  });
});

describe('LocaleSwitcher', () => {
  it('renders as a native disclosure whose trigger names the current language', () => {
    render(<LocaleSwitcher locales={locales} current="en" />);
    expect(details().tagName).toBe('DETAILS');
    expect(summary()).toHaveAccessibleName('Language: English');
    expect(details().open).toBe(false);
  });

  it('lists options as links with hreflang, own-language lang and the right dir', () => {
    render(<LocaleSwitcher locales={locales} current="en" />);
    const ar = screen.getByRole('link', { name: /العربية/ });
    expect(ar).toHaveAttribute('href', '/ar/status');
    expect(ar).toHaveAttribute('hreflang', 'ar');
    const name = ar.querySelector('[lang="ar"]')!;
    expect(name).toHaveAttribute('dir', 'rtl');
    expect(screen.getByRole('link', { name: /Türkçe/ }).querySelector('[lang="tr"]')).toHaveAttribute('dir', 'ltr');
  });

  it('marks the current locale in text and with aria-current', () => {
    render(<LocaleSwitcher locales={locales} current="tr" />);
    const cur = screen.getByRole('link', { name: /Türkçe/ });
    expect(cur).toHaveAttribute('aria-current', 'true');
    expect(cur).toHaveTextContent('(current)');
    expect(screen.getByRole('link', { name: /English/ })).not.toHaveAttribute('aria-current');
  });

  it('says when the page is shown in a fallback language, on the option and on the trigger', () => {
    const { container } = render(<LocaleSwitcher locales={locales} current="tr" />);
    expect(container.querySelector('[data-part="fallback"]')).toHaveTextContent('fallback shown');
    expect(screen.getByRole('link', { name: /Türkçe/ })).toHaveTextContent('fallback shown');
    expect(screen.getByRole('link', { name: /English/ })).not.toHaveTextContent('fallback shown');
  });

  it('shows no fallback indicator on the trigger when the current page is translated', () => {
    const { container } = render(<LocaleSwitcher locales={locales} current="en" />);
    expect(container.querySelector('[data-part="fallback"]')).toBeNull();
  });

  it('shows the secondary name when given, and can hide it', () => {
    const { rerender } = render(<LocaleSwitcher locales={locales} current="en" />);
    expect(screen.getByRole('link', { name: /Türkçe/ })).toHaveTextContent('Turkish');
    rerender(<LocaleSwitcher locales={locales} current="en" showEnglishName={false} />);
    expect(screen.getByRole('link', { name: /Türkçe/ })).not.toHaveTextContent('Turkish');
  });

  it('works as buttons without hrefs: pressed state and onChange', () => {
    const onChange = vi.fn();
    render(<LocaleSwitcher locales={buttonLocales} current="en" onChange={onChange} />);
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.getByRole('button', { name: /English/ })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: /Türkçe/ }));
    expect(onChange).toHaveBeenCalledWith('tr', expect.objectContaining({ code: 'tr' }), expect.anything());
  });

  it('calls onChange for a link and lets the app take over navigation', () => {
    const onChange = vi.fn((_c: string, _o: LocaleOption, e: React.SyntheticEvent) => e.preventDefault());
    render(<LocaleSwitcher locales={locales} current="en" onChange={onChange} />);
    const link = screen.getByRole('link', { name: /Türkçe/ });
    const notPrevented = fireEvent.click(link);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(notPrevented).toBe(false);
  });

  it('closes after a choice, on Escape (returning focus to the trigger) and on an outside press', () => {
    render(<LocaleSwitcher locales={locales} current="en" />);
    open();
    expect(details().open).toBe(true);
    fireEvent.click(screen.getByRole('link', { name: /Türkçe/ }));
    expect(details().open).toBe(false);

    open();
    fireEvent.keyDown(screen.getByRole('link', { name: /English/ }), { key: 'Escape' });
    expect(details().open).toBe(false);
    expect(document.activeElement).toBe(summary());

    open();
    fireEvent.mouseDown(document.body);
    expect(details().open).toBe(false);
  });

  it('moves between options with the arrow keys, Home and End', () => {
    render(<LocaleSwitcher locales={locales} current="en" />);
    open();
    const [en, tr, ar] = screen.getAllByRole('link');
    en.focus();
    fireEvent.keyDown(en, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(tr);
    fireEvent.keyDown(tr, { key: 'End' });
    expect(document.activeElement).toBe(ar);
    fireEvent.keyDown(ar, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(tr);
    fireEvent.keyDown(tr, { key: 'Home' });
    expect(document.activeElement).toBe(en);
  });

  it('renders the inline variant as a nav of links', () => {
    render(<LocaleSwitcher locales={locales} current="ar" variant="inline" />);
    expect(screen.getByRole('navigation', { name: 'Language' })).toBeInTheDocument();
    expect(document.querySelector('details')).toBeNull();
    expect(screen.getAllByRole('link')).toHaveLength(3);
    expect(screen.getByRole('link', { name: /العربية/ })).toHaveAttribute('aria-current', 'true');
  });

  it('can be forced right to left and takes its text from messages', () => {
    const { container } = render(<LocaleSwitcher locales={locales} current="ar" dir="rtl" messages={{ label: 'Langue', current: 'actuelle', triggerAria: 'Langue : {name}' }} />);
    expect(container.firstElementChild).toHaveAttribute('dir', 'rtl');
    expect(summary()).toHaveAccessibleName('Langue : العربية');
    expect(screen.getByRole('link', { name: /العربية/ })).toHaveTextContent('(actuelle)');
  });

  it('renders nothing for an empty list', () => {
    const { container } = render(<LocaleSwitcher locales={[]} current="en" />);
    expect(container).toBeEmptyDOMElement();
  });
});

// ── Flags ───────────────────────────────────────────────────────────────────────────────────

describe('LocaleFlag', () => {
  it('draws the twenty-one languages it knows, by the language part of the code, as a decorative 60 x 40 SVG', () => {
    expect(Object.keys(LOCALE_FLAGS).sort()).toEqual(['ar', 'az', 'de', 'el', 'en', 'es', 'fr', 'it', 'ja', 'kk', 'ko', 'ky', 'nl', 'pl', 'pt', 'ru', 'sv', 'tk', 'tr', 'uz', 'zh']);
    expect(localeFlagKey('pt-BR')).toBe('pt');
    expect(localeFlagKey('ZH-Hans')).toBe('zh');
    expect(hasLocaleFlag('en-GB')).toBe(true);
    expect(hasLocaleFlag('eo')).toBe(false);
    expect(hasLocaleFlag('constructor')).toBe(false);
    const { container } = render(<LocaleFlag code="pt-BR" />);
    const svg = container.querySelector('svg')!;
    expect(svg).toHaveAttribute('viewBox', '0 0 60 40');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('data-flag', 'pt');
    expect(svg.getAttribute('class')!.split(/\s+/)).toEqual(expect.arrayContaining(['h-4', 'w-6']));
    expect(svg.children.length).toBeGreaterThan(0);
  });

  it('renders nothing for a language without a drawing', () => {
    const { container } = render(<LocaleFlag code="eo" />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('LocaleSwitcher, the flag on the trigger', () => {
  const flagOf = (el: Element) => el.querySelector('[data-part="flag"] svg')?.getAttribute('data-flag');
  const globe = (el: Element) => el.querySelector('svg[data-icon="globe"]');

  it('menu: the summary shows the current language\'s flag in place of the globe', () => {
    const { rerender } = render(<LocaleSwitcher locales={locales} current="tr" />);
    expect(flagOf(summary())).toBe('tr');
    expect(summary().querySelector('[data-part="flag"]')).toHaveAttribute('aria-hidden', 'true');
    expect(globe(summary())).toBeNull();
    rerender(<LocaleSwitcher locales={locales} current="en" />);
    expect(flagOf(summary())).toBe('en');
  });

  it('keeps the globe for a language without a flag, and when flags are turned off', () => {
    const withEo = [...locales, { code: 'eo', name: 'Esperanto' }];
    const { rerender } = render(<LocaleSwitcher locales={withEo} current="eo" />);
    expect(summary().querySelector('[data-part="flag"]')).toBeNull();
    expect(globe(summary())).not.toBeNull();
    rerender(<LocaleSwitcher locales={withEo} current="tr" flags={false} />);
    expect(summary().querySelector('[data-part="flag"]')).toBeNull();
    expect(globe(summary())).not.toBeNull();
  });

  it('an option\'s own icon overrides the flag, also with flags off', () => {
    const own = locales.map((l) => (l.code === 'tr' ? { ...l, icon: <svg data-testid="own-tr" /> } : l));
    const { rerender } = render(<LocaleSwitcher locales={own} current="tr" />);
    expect(within(summary()).getByTestId('own-tr')).toBeInTheDocument();
    expect(summary().querySelector('[data-flag]')).toBeNull();
    rerender(<LocaleSwitcher locales={own} current="tr" flags={false} />);
    expect(within(summary()).getByTestId('own-tr')).toBeInTheDocument();
  });

  it('modal: the trigger shows the flag before the name, and before the code when compact', () => {
    const { rerender } = render(<LocaleSwitcher variant="modal" locales={nine} current="tr" />);
    expect(flagOf(trigger())).toBe('tr');
    expect(trigger().firstElementChild).toHaveAttribute('data-part', 'flag');
    expect(trigger()).toHaveTextContent('Türkçe');
    rerender(<LocaleSwitcher variant="modal" compact locales={nine} current="de" />);
    expect(flagOf(trigger())).toBe('de');
    expect(trigger().firstElementChild).toHaveAttribute('data-part', 'flag');
    expect(trigger().querySelector('[data-part="code"]')).toHaveTextContent('DE');
    expect(globe(trigger())).toBeNull();
    rerender(<LocaleSwitcher variant="modal" compact flags={false} locales={nine} current="de" />);
    expect(trigger().querySelector('[data-part="flag"]')).toBeNull();
    expect(globe(trigger())).not.toBeNull();
  });
});

// ── The modal variant ───────────────────────────────────────────────────────────────────────
// The dialog is the library's Modal: portaled to <body>, and its first focus is deferred by a tick (useFocusTrap), so
// focus assertions wait. Its body is the library's Select (the custom list, floating), its footer Cancel and Continue.

const nine: LocaleOption[] = [
  { code: 'tr', name: 'Türkçe', englishName: 'Turkish', href: '/tr' },
  { code: 'en', name: 'English', englishName: 'English', href: '/en' },
  { code: 'de', name: 'Deutsch', englishName: 'German', href: '/de' },
  { code: 'fr', name: 'Français', englishName: 'French', href: '/fr', fallback: true },
  { code: 'es', name: 'Español', englishName: 'Spanish', href: '/es' },
  { code: 'it', name: 'Italiano', englishName: 'Italian', href: '/it' },
  { code: 'pt-BR', name: 'Português (Brasil)', englishName: 'Portuguese (Brazil)', href: '/pt-br' },
  { code: 'ja', name: '日本語', englishName: 'Japanese', href: '/ja' },
  { code: 'ko', name: '한국어', englishName: 'Korean', href: '/ko' },
];
const ten: LocaleOption[] = [...nine, { code: 'ar', name: 'العربية', englishName: 'Arabic', href: '/ar' }];
const nineButtons: LocaleOption[] = nine.map(({ href: _href, ...rest }) => { void _href; return rest; });

const trigger = () => document.querySelector('[data-part="trigger"]') as HTMLButtonElement;
const dialog = () => screen.getByRole('dialog');
const combo = () => within(dialog()).getByRole('combobox');
const option = (code: string) => dialog().querySelector(`[role="option"][data-value="${code}"]`) as HTMLElement;
const continueButton = () => dialog().querySelector('[data-part="continue"]') as HTMLElement;
const cancelButton = () => dialog().querySelector('[data-part="cancel"]') as HTMLElement;
const openDialog = () => { trigger().focus(); fireEvent.click(trigger()); };
const openList = () => fireEvent.click(combo());
const pick = (code: string) => { openList(); fireEvent.click(option(code)); };
const press = (key: string) => fireEvent.keyDown(document.activeElement!, { key });

describe('foldText', () => {
  it('folds case, accents and the Turkish dotted and dotless I', () => {
    expect(foldText('Türkçe')).toBe('turkce');
    expect(foldText('FRANÇAIS')).toBe('francais');
    expect(foldText('İstanbul')).toBe('istanbul');
    expect(foldText('ılık')).toBe('ilik');
  });
});

describe('LocaleSwitcher, modal variant', () => {
  afterEach(() => { document.documentElement.removeAttribute('dir'); });

  it('renders a dialog trigger that names the current language, and no dialog until it is pressed', () => {
    render(<LocaleSwitcher variant="modal" locales={nine} current="tr" />);
    expect(document.querySelector('details')).toBeNull();
    expect(trigger()).toHaveAccessibleName('Language: Türkçe');
    expect(trigger()).toHaveAttribute('aria-haspopup', 'dialog');
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(trigger()).toHaveTextContent('Türkçe');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('opens a titled dialog holding one labelled dropdown, Cancel and Continue, with the focus on the dropdown', async () => {
    render(<LocaleSwitcher variant="modal" locales={nine} current="de" />);
    openDialog();
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    expect(dialog()).toHaveAttribute('aria-modal', 'true');
    expect(dialog()).toHaveAccessibleName('Choose a language');
    expect(within(dialog()).getAllByRole('combobox')).toHaveLength(1);
    expect(combo()).toHaveAccessibleName('Language');
    expect(combo()).toHaveAttribute('aria-haspopup', 'listbox');
    expect(combo()).toHaveAttribute('aria-expanded', 'false');
    expect(within(dialog()).getByRole('button', { name: 'Close' })).toBeInTheDocument();
    expect(cancelButton()).toHaveTextContent('Cancel');
    expect(continueButton()).toHaveTextContent('Continue');
    // no tile grid, no filter field, no list until the dropdown is opened
    expect(dialog().querySelector('[data-locale]')).toBeNull();
    expect(within(dialog()).queryByRole('searchbox')).toBeNull();
    expect(within(dialog()).queryByRole('listbox')).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(combo()));
  });

  it('the closed dropdown shows the current language: its flag and its own name with lang and dir', () => {
    render(<LocaleSwitcher variant="modal" locales={ten} current="ar" />);
    openDialog();
    expect(combo()).toHaveTextContent('العربية');
    expect(combo().querySelector('[data-part="icon"] svg')).toHaveAttribute('data-flag', 'ar');
    expect(combo().querySelector('[lang="ar"]')).toHaveAttribute('dir', 'rtl');
    expect(combo().querySelector('[data-part="icon"]')!.parentElement).toHaveAttribute('aria-hidden', 'true');
  });

  it('the open list has every language with its flag, own name (lang, dir), second name, and marks the selected one', () => {
    render(<LocaleSwitcher variant="modal" locales={ten} current="ja" searchable={false} />);
    openDialog();
    openList();
    expect(combo()).toHaveAttribute('aria-expanded', 'true');
    const list = within(dialog()).getByRole('listbox', { name: 'Language' });
    const options = within(list).getAllByRole('option');
    expect(options.map((o) => o.getAttribute('data-value'))).toEqual(ten.map((l) => l.code));
    expect(option('pt-BR').querySelector('[data-part="icon"] svg')).toHaveAttribute('data-flag', 'pt');
    expect(option('pt-BR').querySelector('[lang="pt-BR"]')).toHaveTextContent('Português (Brasil)');
    expect(option('pt-BR')).toHaveTextContent('Portuguese (Brazil)');
    expect(option('ar').querySelector('[lang="ar"]')).toHaveAttribute('dir', 'rtl');
    expect(option('ja').querySelector('[lang="ja"]')).toHaveAttribute('dir', 'ltr');
    // a name whose direction differs from the page's still sits at the row's start edge
    expect(option('ar').querySelector('[lang="ar"]')!.className.split(/\s+/)).toEqual(expect.arrayContaining(['self-start', 'max-w-full']));
    expect(option('ja')).toHaveAttribute('aria-selected', 'true');
    expect(option('ja').querySelector('svg[data-icon="check"]')).not.toBeNull();
    expect(option('ko')).toHaveAttribute('aria-selected', 'false');
    expect(option('ko').querySelector('svg[data-icon="check"]')).toBeNull();
  });

  it('shows the second name under the own name, unless they are the same or it is turned off', () => {
    const { rerender } = render(<LocaleSwitcher variant="modal" locales={nine} current="tr" />);
    openDialog();
    openList();
    expect(option('de')).toHaveTextContent('German');
    expect(option('en').textContent).toBe('English');
    rerender(<LocaleSwitcher variant="modal" locales={nine} current="tr" showEnglishName={false} />);
    expect(option('de')).not.toHaveTextContent('German');
  });

  it('opening the list puts the focus on the selected option; arrows, Home, End and a typed letter move it', async () => {
    render(<LocaleSwitcher variant="modal" locales={nineButtons} current="de" />);
    openDialog();
    await waitFor(() => expect(document.activeElement).toBe(combo()));
    press('ArrowDown');
    expect(combo()).toHaveAttribute('aria-expanded', 'true');
    expect(document.activeElement).toBe(option('de'));
    // fr is a fallback language (disabled): the arrows step over it
    press('ArrowDown'); expect(document.activeElement).toBe(option('es'));
    press('ArrowUp'); expect(document.activeElement).toBe(option('de'));
    press('Home'); expect(document.activeElement).toBe(option('tr'));
    press('ArrowUp'); expect(document.activeElement).toBe(option('ko'));
    press('ArrowDown'); expect(document.activeElement).toBe(option('tr'));
    press('End'); expect(document.activeElement).toBe(option('ko'));
    press('i'); expect(document.activeElement).toBe(option('it'));
    // the second name is matched too: "j" for Japanese
    await new Promise((r) => setTimeout(r, 550));
    press('j'); expect(document.activeElement).toBe(option('ja'));
  });

  it('choosing in the dropdown only changes the selection: no onChange, the dialog stays, Continue wakes up', () => {
    const onChange = vi.fn();
    render(<LocaleSwitcher variant="modal" locales={nineButtons} current="tr" onChange={onChange} />);
    openDialog();
    expect(continueButton()).toBeDisabled();
    pick('ko');
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(combo()).toHaveAttribute('aria-expanded', 'false');
    expect(combo()).toHaveTextContent('한국어');
    expect(combo().querySelector('[data-part="icon"] svg')).toHaveAttribute('data-flag', 'ko');
    expect(document.activeElement).toBe(combo());
    expect(continueButton()).toBeEnabled();
    // the trigger still shows the language of the page
    expect(trigger()).toHaveAccessibleName('Language: Türkçe');
    // back to the current language: nothing to continue to
    pick('tr');
    expect(continueButton()).toBeDisabled();
  });

  it('Continue without hrefs: a button that fires onChange, closes, and returns the focus to the trigger', async () => {
    const onChange = vi.fn();
    render(<LocaleSwitcher variant="modal" locales={nineButtons} current="tr" onChange={onChange} />);
    openDialog();
    pick('ja');
    expect(continueButton().tagName).toBe('BUTTON');
    fireEvent.click(continueButton());
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith('ja', expect.objectContaining({ code: 'ja' }), expect.anything());
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    await waitFor(() => expect(document.activeElement).toBe(trigger()));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('Continue with hrefs: a link to the selected language with hreflang; onChange runs first and may take navigation over', () => {
    const onChange = vi.fn();
    const { rerender } = render(<LocaleSwitcher variant="modal" locales={nine} current="tr" onChange={onChange} />);
    openDialog();
    // nothing selected yet: a disabled button, not a link to the page one is on
    expect(continueButton().tagName).toBe('BUTTON');
    expect(continueButton()).toBeDisabled();
    expect(within(dialog()).queryByRole('link')).toBeNull();
    pick('pt-BR');
    expect(continueButton().tagName).toBe('A');
    expect(continueButton()).toHaveAttribute('href', '/pt-br');
    expect(continueButton()).toHaveAttribute('hreflang', 'pt-BR');
    const notPrevented = fireEvent.click(continueButton());
    expect(notPrevented).toBe(true);
    expect(onChange).toHaveBeenCalledWith('pt-BR', expect.objectContaining({ code: 'pt-BR' }), expect.anything());
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');

    const takeOver = vi.fn((_c: string, _o: LocaleOption, e: React.SyntheticEvent) => e.preventDefault());
    rerender(<LocaleSwitcher variant="modal" locales={nine} current="tr" onChange={takeOver} />);
    openDialog();
    pick('ko');
    expect(fireEvent.click(continueButton())).toBe(false);
    expect(takeOver).toHaveBeenCalledTimes(1);
  });

  it('Cancel, the close button and Escape close without switching, return the focus, and forget the selection', async () => {
    const onChange = vi.fn();
    render(<LocaleSwitcher variant="modal" locales={nineButtons} current="tr" onChange={onChange} />);
    openDialog();
    pick('ko');
    fireEvent.click(cancelButton());
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    await waitFor(() => expect(document.activeElement).toBe(trigger()));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    openDialog();
    expect(combo()).toHaveTextContent('Türkçe');
    expect(continueButton()).toBeDisabled();
    pick('de');
    fireEvent.click(within(dialog()).getByRole('button', { name: 'Close' }));
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    openDialog();
    await waitFor(() => expect(document.activeElement).toBe(combo()));
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    await waitFor(() => expect(document.activeElement).toBe(trigger()));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('Escape closes the open list first and the dialog second', async () => {
    render(<LocaleSwitcher variant="modal" locales={nineButtons} current="tr" />);
    openDialog();
    await waitFor(() => expect(document.activeElement).toBe(combo()));
    press('ArrowDown');
    expect(document.activeElement).toBe(option('tr'));
    press('Escape');
    expect(combo()).toHaveAttribute('aria-expanded', 'false');
    expect(document.activeElement).toBe(combo());
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    press('Escape');
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
  });

  it('Enter and Space choose the focused option; Tab closes the list and leaves the selection alone', async () => {
    render(<LocaleSwitcher variant="modal" locales={nineButtons} current="tr" />);
    openDialog();
    await waitFor(() => expect(document.activeElement).toBe(combo()));
    press('Enter');
    expect(document.activeElement).toBe(option('tr'));
    press('ArrowDown');
    press('Enter');
    expect(combo()).toHaveTextContent('English');
    expect(document.activeElement).toBe(combo());
    press(' ');
    press('ArrowDown');
    press(' ');
    expect(combo()).toHaveTextContent('Deutsch');
    press('ArrowDown');
    press('ArrowDown');
    press('Tab');
    expect(combo()).toHaveAttribute('aria-expanded', 'false');
    expect(combo()).toHaveTextContent('Deutsch');
  });

  it('a language without a page is listed disabled with its badge and cannot be selected; the trigger keeps its badge', () => {
    const { rerender } = render(<LocaleSwitcher variant="modal" locales={nineButtons} current="tr" />);
    openDialog();
    openList();
    expect(option('fr')).toHaveAttribute('aria-disabled', 'true');
    expect(option('fr')).toHaveTextContent('fallback shown');
    expect(option('de')).not.toHaveAttribute('aria-disabled');
    expect(option('de')).not.toHaveTextContent('fallback shown');
    fireEvent.click(option('fr'));
    expect(combo()).toHaveAttribute('aria-expanded', 'true');
    expect(combo()).toHaveTextContent('Türkçe');
    fireEvent.keyDown(option('fr'), { key: 'Enter' });
    expect(combo()).toHaveTextContent('Türkçe');
    expect(continueButton()).toBeDisabled();
    rerender(<LocaleSwitcher variant="modal" locales={nineButtons} current="fr" messages={{ fallback: 'Soon' }} />);
    expect(trigger().querySelector('[data-part="fallback"]')).toHaveTextContent('Soon');
  });

  it('takes the direction of a right-to-left page, and a forced dir reaches the trigger and the portaled dialog', () => {
    document.documentElement.setAttribute('dir', 'rtl');
    const { rerender, container } = render(<LocaleSwitcher variant="modal" locales={ten} current="ar" />);
    openDialog();
    expect(combo().closest('[dir="rtl"]')).not.toBeNull();
    fireEvent.click(cancelButton());
    document.documentElement.removeAttribute('dir');
    rerender(<LocaleSwitcher variant="modal" locales={ten} current="ar" dir="rtl" />);
    expect(container.firstElementChild).toHaveAttribute('dir', 'rtl');
    openDialog();
    expect(combo().closest('[dir="rtl"]')).not.toBeNull();
  });

  it('has no search box with nine locales or fewer; above nine the open list has one, which takes the focus and filters', async () => {
    const { rerender } = render(<LocaleSwitcher variant="modal" locales={nine} current="tr" />);
    openDialog();
    openList();
    expect(within(dialog()).queryByRole('textbox')).toBeNull();
    fireEvent.click(cancelButton());

    rerender(<LocaleSwitcher variant="modal" locales={ten} current="tr" />);
    openDialog();
    expect(within(dialog()).queryByRole('textbox')).toBeNull();
    openList();
    const box = within(dialog()).getByRole('textbox', { name: 'Search languages' });
    await waitFor(() => expect(document.activeElement).toBe(box));
    const codes = () => [...dialog().querySelectorAll('[role="option"]')].map((el) => el.getAttribute('data-value'));
    expect(codes()).toHaveLength(10);
    fireEvent.change(box, { target: { value: 'turkce' } });
    expect(codes()).toEqual(['tr']);
    fireEvent.change(box, { target: { value: 'FRANC' } });
    expect(codes()).toEqual(['fr']);
    fireEvent.change(box, { target: { value: 'japan' } });
    expect(codes()).toEqual(['ja']);
    fireEvent.change(box, { target: { value: 'an' } });
    expect(codes()).toEqual(['de', 'fr', 'es', 'it', 'ja', 'ko']);
    fireEvent.change(box, { target: { value: 'klingon' } });
    expect(codes()).toEqual([]);
    expect(dialog()).toHaveTextContent('No language matches');
    // Down from the box enters the list, Enter in the box takes the first match
    fireEvent.change(box, { target: { value: 'ital' } });
    fireEvent.keyDown(box, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(option('it'));
    fireEvent.keyDown(option('it'), { key: 'ArrowUp' });
    expect(document.activeElement).toBe(box);
    fireEvent.keyDown(box, { key: 'Enter' });
    expect(combo()).toHaveTextContent('Italiano');
    expect(combo()).toHaveAttribute('aria-expanded', 'false');
  });

  it('searchable forces the search box on or off', () => {
    const { rerender } = render(<LocaleSwitcher variant="modal" locales={nine} current="tr" searchable />);
    openDialog();
    openList();
    expect(within(dialog()).getByRole('textbox', { name: 'Search languages' })).toBeInTheDocument();
    rerender(<LocaleSwitcher variant="modal" locales={ten} current="tr" searchable={false} />);
    expect(within(dialog()).queryByRole('textbox')).toBeNull();
  });

  it('compact shows the upper-case language code, the whole code only when two locales share the language', () => {
    const { rerender } = render(<LocaleSwitcher variant="modal" compact locales={nine} current="pt-BR" />);
    expect(trigger().querySelector('[data-part="code"]')).toHaveTextContent('PT');
    expect(trigger()).toHaveAccessibleName('Language: Português (Brasil)');
    rerender(<LocaleSwitcher variant="modal" compact locales={[...nine, { code: 'pt-PT', name: 'Português (Portugal)' }]} current="pt-BR" />);
    expect(trigger().querySelector('[data-part="code"]')).toHaveTextContent('PT-BR');
  });

  it('leading visuals: the app\'s icon wins over the flag, a language without either gets the globe, and the column is kept', () => {
    const mixed: LocaleOption[] = [
      { code: 'tr', name: 'Türkçe', icon: <svg data-testid="own-tr" /> },
      { code: 'de', name: 'Deutsch' },
      { code: 'eo', name: 'Esperanto' },
    ];
    render(<LocaleSwitcher variant="modal" locales={mixed} current="tr" />);
    expect(within(trigger()).getByTestId('own-tr')).toBeInTheDocument();
    openDialog();
    openList();
    expect(within(option('tr')).getByTestId('own-tr')).toBeInTheDocument();
    expect(option('tr').querySelector('[data-flag]')).toBeNull();
    expect(option('de').querySelector('[data-part="icon"] svg')).toHaveAttribute('data-flag', 'de');
    expect(option('eo').querySelector('[data-part="icon"] svg')).toHaveAttribute('data-icon', 'globe');
    expect(dialog().querySelectorAll('[role="option"] [data-part="icon"]')).toHaveLength(3);
    expect(option('de').querySelector('[data-part="icon"]')!.parentElement).toHaveAttribute('aria-hidden', 'true');
  });

  it('flags off: no leading column at all, unless the app gives icons (then every row keeps the column)', () => {
    const { rerender } = render(<LocaleSwitcher variant="modal" flags={false} locales={nineButtons} current="tr" />);
    openDialog();
    expect(combo().querySelector('[data-part="icon"]')).toBeNull();
    openList();
    expect(dialog().querySelector('[data-part="icon"]')).toBeNull();
    expect(dialog().querySelector('[data-flag]')).toBeNull();
    const withIcons = nineButtons.map((l) => (l.code === 'ko' ? l : { ...l, icon: <svg data-testid={`own-${l.code}`} /> }));
    rerender(<LocaleSwitcher variant="modal" flags={false} locales={withIcons} current="tr" />);
    expect(within(option('de')).getByTestId('own-de')).toBeInTheDocument();
    expect(option('ko').querySelector('[data-part="icon"]')).toBeEmptyDOMElement();
  });

  it('takes its dialog text from messages', () => {
    render(<LocaleSwitcher variant="modal" locales={ten} current="tr" messages={{ label: 'Dil', dialogTitle: 'Dil seçin', dialogDescription: 'Site bu dilde açılır.', close: 'Kapat', continue: 'Devam', cancel: 'Vazgeç', searchPlaceholder: 'Dil ara', noResults: 'Eşleşen dil yok' }} />);
    openDialog();
    expect(dialog()).toHaveAccessibleName('Dil seçin');
    expect(dialog()).toHaveAccessibleDescription('Site bu dilde açılır.');
    expect(within(dialog()).getByRole('button', { name: 'Kapat' })).toBeInTheDocument();
    expect(combo()).toHaveAccessibleName('Dil');
    expect(continueButton()).toHaveTextContent('Devam');
    expect(cancelButton()).toHaveTextContent('Vazgeç');
    openList();
    const box = within(dialog()).getByRole('textbox', { name: 'Dil ara' });
    fireEvent.change(box, { target: { value: 'zzz' } });
    expect(dialog()).toHaveTextContent('Eşleşen dil yok');
  });
});

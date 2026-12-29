# LocaleSwitcher

- **id:** `locale-switcher`
- **layer:** ui
- **category:** Molecule
- **filePath:** `modules/ui/LocaleSwitcher/index.tsx`
- **status:** beta
- **since:** 2026-10

A language picker for public pages. Options are links when they have an href (a native details menu, so it works without JavaScript) or buttons when they do not. Names are shown in their own language with lang and dir set, the current locale is marked in text, and a locale whose page falls back to another language says so. Three presentations: `menu` (default), `inline`, and `modal` for a tight header or a long language list: a trigger button opens the Modal with ONE dropdown (the Select: flag, own name, second name, a check on the selected one; a search box above nine locales, type-ahead always) and a footer with Cancel and Continue. Choosing in the dropdown only changes the selection; Continue switches to it (a link to the language when it has an href, else `onChange`) and is disabled while the selection is the current language; Cancel, the close button, Escape and the backdrop close without switching. A language without a page (`fallback`) is listed disabled with its badge. The `menu` and `modal` trigger shows the current language's flag (`LocaleFlag`: twenty-one SVG drawings shared with kui-ejs and the KUI WordPress theme; `LocaleOption.icon` overrides, `flags={false}` turns them off) followed by the name, or by the upper-case code with `compact`; the globe stays for a language without a flag. The modal variant needs JavaScript and its languages are not links in the page: a page that must offer them without it keeps an `inline` list of the same links (in the footer, say). Not the flag dropdown LanguageSwitcher of the common domain: no i18n dependency.

## Depends on

- `modal`
- `select`
- `button`

## Accessibility

- WCAG: AA
- ARIA patterns: disclosure, link, dialog (modal), combobox (select-only) with listbox
- Keyboard:
  - `ArrowUp / ArrowDown / Home / End` — Menu: move between options. Modal: open the dropdown; in the open list move between the languages that can be chosen (wrapping), Home / End to the ends
  - `A letter or a word` — Modal: type-ahead to the next language whose own or second name starts with it (accents and case ignored)
  - `Enter / Space` — Menu: choose the focused language. Modal: open the dropdown, choose the focused option; on Continue, switch
  - `Tab` — Modal: dropdown, Cancel, Continue, Close (trapped in the dialog); from the open list it closes the list and moves on
  - `Escape` — Close the open list first, the dialog (or menu) second, and return to the trigger

## Design tokens consumed

- `--surface-base`
- `--surface-raised`
- `--surface-overlay`
- `--border`
- `--border-focus`
- `--primary`
- `--primary-fg`
- `--primary-hover`
- `--warning-subtle`
- `--warning-fg`
- `--text-primary`
- `--text-secondary`
- `--text-disabled`

## Variants

### Menu of links (the trigger shows the current flag)

```tsx
<LocaleSwitcher locales={locales} current="en" />
```

### Inline buttons

```tsx
<LocaleSwitcher variant="inline" locales={localesWithoutHref} current="en" onChange={(code) => setLocale(code)} />
```

### Right to left

```tsx
<div dir="rtl"><LocaleSwitcher locales={locales} current="ar" /></div>
```

### Modal, three languages (full and compact trigger)

```tsx
<LocaleSwitcher variant="modal" locales={locales} current="tr" />
<LocaleSwitcher variant="modal" compact locales={locales} current="tr" />   {/* flag + TR, for a tight header */}
```

### Modal, nine languages

```tsx
<LocaleSwitcher variant="modal" compact locales={nineLocales} current="tr" />
```

### Modal, fifteen languages (the dropdown gets a search box above nine)

```tsx
<LocaleSwitcher variant="modal" compact locales={fifteenLocales} current="tr" messages={{ dialogDescription: 'The site opens in the language you choose.' }} />
```

### Modal, right to left

```tsx
<div dir="rtl"><LocaleSwitcher variant="modal" locales={locales} current="ar" /></div>
```

### Modal, one language without a page (disabled, with its badge)

```tsx
<LocaleSwitcher variant="modal" compact current="tr" messages={{ fallback: 'Soon' }}
  locales={locales.map((l) => (l.code === 'ja' ? { ...l, fallback: true } : l))} />
```

### Modal, flags off (globe on the trigger, no leading visual in the list)

```tsx
<LocaleSwitcher variant="modal" flags={false} locales={locales} current="tr" />
```

### Modal with the app's own visual per language

```tsx
<LocaleSwitcher variant="modal" compact current="tr" locales={locales.map((l) => ({ ...l, icon: <MyFlag code={l.code} /> }))} />
```

### The built-in flags (LocaleFlag)

```tsx
import { LocaleFlag, hasLocaleFlag } from '@/modules/ui/LocaleSwitcher';

<LocaleFlag code="tr" />   {/* 24 x 16 px; en = United Kingdom, pt = Brazil, ar = Saudi Arabia, zh = China */}
```

## Full source

```tsx
import { LocaleSwitcher } from '@/modules/ui/LocaleSwitcher';

<LocaleSwitcher current="en" locales={[{ code: 'en', name: 'English', href: '/en' }, { code: 'tr', name: 'Türkçe', href: '/tr', fallback: true }]} />

// A tight header or many languages: flag + code, a dialog with one dropdown and Cancel / Continue
<LocaleSwitcher variant="modal" compact current="tr" locales={locales} />

// The flag alone
import { LocaleFlag } from '@/modules/ui/LocaleSwitcher';
<LocaleFlag code="pt-BR" />
```

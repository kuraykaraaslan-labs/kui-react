# CodeTabs

- **id:** `code-tabs`
- **layer:** ui
- **category:** Molecule
- **filePath:** `modules/ui/CodeBlock/CodeTabs.tsx`
- **status:** stable

The same example in several languages, one at a time, on the CodeBlock panel: language tabs in the title bar, Copy for the shown one. The choice is remembered (localStorage) and every CodeTabs on the page follows it, so a reader picks a language once. Keyboard: the tablist pattern (arrows, Home, End).

## Design tokens consumed

- `--border`
- `--border-focus`

## Variants

### C | Python | Go

```tsx
<CodeTabs tabs={[{ language: 'c', label: 'C', code: c }, { language: 'python', label: 'Python', code: py }, { language: 'go', label: 'Go', code: go }]} />
```

### Two shells, not remembered, no Copy

```tsx
<CodeTabs syncKey="" copyable={false} tabs={[{ language: 'bash', label: 'Linux', code: sh }, { language: 'powershell', label: 'Windows', code: ps }]} />
```

## Full source

```tsx
'use client';
import { useId, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent } from 'react';
import { cn } from '@/libs/utils/cn';
import { tokenize } from './highlight';

// The same example in several languages (C | Python | Go), one at a time, on CodeBlock's dark panel: the tabs sit in
// its title bar, the Copy button copies the shown one. The choice is remembered (localStorage `syncKey`) and every
// CodeTabs on the page with that language follows it (a `kui-code-lang` window event), so a reader picks a language
// once. Keyboard: the tablist pattern (arrow keys, Home, End). Shares the tokenizer and colours with CodeBlock.

export type CodeTab = {
  /** tokenizer language, e.g. 'c', 'python', 'go'; also the key the choice is remembered by */
  language: string;
  /** the tab's text (default: the language) */
  label?: string;
  code: string;
};

type CodeTabsProps = {
  tabs: CodeTab[];
  /** storage key and event scope of the remembered language (default 'kui-code-lang'); '' = not remembered */
  syncKey?: string;
  /** show the Copy button (default true) */
  copyable?: boolean;
  className?: string;
};

const EVENT = 'kui-code-lang';

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

function read(key: string): string | null {
  try {
    return key ? window.localStorage.getItem(key) : null;
  } catch {
    return null; // storage blocked
  }
}

export function CodeTabs({ tabs, syncKey = 'kui-code-lang', copyable = true, className }: CodeTabsProps) {
  const base = useId();
  const remembered = useSyncExternalStore(subscribe, () => read(syncKey), () => null);
  const [local, setLocal] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const indexOf = (lang: string | null) => (lang ? tabs.findIndex((t) => t.language === lang) : -1);
  // the page-wide remembered language wins; this group's own click when storage is off or the language is not here
  const found = indexOf(remembered) >= 0 ? indexOf(remembered) : indexOf(local);
  const active = found >= 0 ? found : 0;

  function choose(i: number, focus = false) {
    const language = tabs[i]?.language ?? null;
    setLocal(language);
    if (focus) refs.current[i]?.focus();
    if (!syncKey || !language) return;
    try {
      window.localStorage.setItem(syncKey, language);
    } catch {
      /* storage blocked: this group still switches */
    }
    window.dispatchEvent(new CustomEvent(EVENT, { detail: { key: syncKey, language } }));
  }

  function onKey(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    const n = tabs.length;
    const to = e.key === 'ArrowRight' ? (i + 1) % n : e.key === 'ArrowLeft' ? (i - 1 + n) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    choose(to, true);
  }

  const current = tabs[active];
  const tokens = useMemo(() => (current ? tokenize(current.code, current.language) : []), [current]);
  if (!current) return null;

  async function copy() {
    try {
      await navigator.clipboard.writeText(current.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard refused */
    }
  }

  return (
    <div className={cn('kui-code group relative mb-5 overflow-hidden rounded-[0.625rem] border border-border bg-[#0b1020] text-[#e5e7eb]', className)}>
      <div className="flex items-center justify-between gap-3 border-b border-white/10 px-[1.125rem] py-1.5 text-xs text-[#9ca3af]">
        <div role="tablist" aria-label="Language" className="-ms-2 flex flex-wrap items-center gap-1">
          {tabs.map((t, i) => (
            <button
              key={t.language + i}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${base}-tab-${i}`}
              aria-selected={i === active}
              aria-controls={`${base}-panel`}
              tabIndex={i === active ? 0 : -1}
              onClick={() => choose(i)}
              onKeyDown={(e) => onKey(e, i)}
              className={cn(
                'rounded-md px-2 py-0.5 font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus',
                i === active ? 'bg-white/10 text-[#e5e7eb]' : 'hover:text-[#e5e7eb]'
              )}
            >
              {t.label ?? t.language}
            </button>
          ))}
        </div>
        {copyable && (
          <button
            type="button"
            onClick={copy}
            aria-label={copied ? 'Copied' : 'Copy code'}
            className="kui-code__copy rounded-md border border-white/20 bg-white/[0.08] px-2 py-[0.1875rem] text-[0.6875rem] font-semibold leading-[1.4] text-[#e5e7eb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            {copied ? 'Copied' : 'Copy'}
          </button>
        )}
      </div>
      <pre
        id={`${base}-panel`}
        role="tabpanel"
        aria-labelledby={`${base}-tab-${active}`}
        tabIndex={0}
        className="m-0 overflow-x-auto px-[1.125rem] py-4 font-mono text-[0.8125rem] leading-[1.6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-border-focus"
        data-language={current.language}
      >
        <code>
          {tokens.map((t, i) => (t.type ? <span key={i} className={cn(`kui-tok-${t.type}`)}>{t.text}</span> : t.text))}
        </code>
      </pre>
    </div>
  );
}

```

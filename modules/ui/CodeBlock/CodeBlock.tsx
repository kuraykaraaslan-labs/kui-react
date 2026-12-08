'use client';
import { useMemo, useState } from 'react';
import { cn } from '@/libs/utils/cn';
import { tokenize } from './highlight';

// Read-only code with syntax colours (a docs example, an API response). A dark panel in both themes, a Copy button
// that shows on hover or focus, an optional title bar (a file name) with the language. Colours come from the
// `.kui-tok-*` classes in app/globals.css; the tokenizer (./highlight) is shared, rule for rule, with
// kui-wordpress-saas (kui-saas-core CodeHighlight) so WordPress docs look the same.
// Languages: ts/js, json, bash, python, php, yaml, sql, css, html/xml; anything else is shown plain.

type CodeBlockProps = {
  code: string;
  /** e.g. 'ts', 'json', 'bash'; unknown or empty = plain text */
  language?: string;
  /** a title bar above the code, e.g. a file name */
  title?: string;
  /** show the Copy button (default true) */
  copyable?: boolean;
  className?: string;
};

export function CodeBlock({ code, language, title, copyable = true, className }: CodeBlockProps) {
  const tokens = useMemo(() => tokenize(code, language), [code, language]);
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard refused: nothing to do */
    }
  }

  const button = copyable ? (
    <button
      type="button"
      onClick={copy}
      aria-label={copied ? 'Copied' : 'Copy code'}
      className={cn(
        'kui-code__copy rounded-md border border-white/20 bg-white/[0.08] px-2 py-[0.1875rem] text-[0.6875rem] font-semibold leading-[1.4] text-[#e5e7eb] transition-opacity duration-150',
        'focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus',
        title ? 'opacity-100' : 'absolute end-2 top-2 opacity-0 group-hover:opacity-100'
      )}
    >
      {copied ? 'Copied' : 'Copy'}
    </button>
  ) : null;

  return (
    <div className={cn('kui-code group relative mb-5 overflow-hidden rounded-[0.625rem] border border-border bg-[#0b1020] text-[#e5e7eb]', className)}>
      {title && (
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-[1.125rem] py-1.5 text-xs text-[#9ca3af]">
          <span className="truncate font-mono">{title}</span>
          <span className="flex items-center gap-2">
            {language && <span className="uppercase tracking-wide">{language}</span>}
            {button}
          </span>
        </div>
      )}
      <pre className="m-0 overflow-x-auto px-[1.125rem] py-4 font-mono text-[0.8125rem] leading-[1.6]" data-language={language || undefined}>
        <code>
          {tokens.map((t, i) => (t.type ? <span key={i} className={cn(`kui-tok-${t.type}`)}>{t.text}</span> : t.text))}
        </code>
      </pre>
      {!title && button}
    </div>
  );
}

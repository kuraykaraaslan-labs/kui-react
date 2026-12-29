'use client';
import { Callout } from '@/modules/ui/Callout';
import { TableOfContents, type TocItem } from '@/modules/ui/TableOfContents';
import { DocPager } from '@/modules/ui/DocPager';
import { RestrictedMark } from '@/modules/ui/RestrictedMark';
import { CodeBlock, CodeTabs } from '@/modules/ui/CodeBlock';
import { ShareBar } from '@/modules/ui/ShareBar';
import { CookieConsent } from '@/modules/ui/CookieConsent';
import type { ShowcaseComponent } from '../showcase.types';

// Long-form documentation pieces: admonitions, "On this page" navigation and
// previous/next pager. Consumed by @kuraykaraaslan/docs.

const TOC_ITEMS: TocItem[] = [
  { id: 'toc-demo-install', text: 'Installation', depth: 2 },
  { id: 'toc-demo-npm', text: 'With npm', depth: 3 },
  { id: 'toc-demo-git', text: 'From a git commit', depth: 3 },
  { id: 'toc-demo-config', text: 'Configuration', depth: 2 },
  { id: 'toc-demo-sidebars', text: 'Sidebars', depth: 3 },
];

export function buildDocsData(): ShowcaseComponent[] {
  return [
    {
      id: 'callout',
      title: 'Callout',
      category: 'Organism',
      abbr: 'Ad',
      description: 'Docs-style admonition (note, tip, info, warning, danger) for authored content. A labelled <aside>, never a live region — use AlertBanner for system feedback.',
      filePath: 'modules/ui/Callout.tsx',
      sourceCode: `'use client';
import { cn } from '@/libs/utils/cn';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCircleInfo,
  faLightbulb,
  faNoteSticky,
  faTriangleExclamation,
  faCircleExclamation,
} from '@fortawesome/free-solid-svg-icons';

// Authored, static emphasis inside long-form content (docs, lessons, articles) —
// a Docusaurus-style admonition. Deliberately NOT AlertBanner: that one is a
// role="alert" live region for system feedback and takes a plain-string message;
// a callout is part of the page's prose, is never announced, and holds rich
// children (paragraphs, lists, code).

export type CalloutVariant = 'note' | 'tip' | 'info' | 'warning' | 'danger';

export const CALLOUT_VARIANTS: CalloutVariant[] = ['note', 'tip', 'info', 'warning', 'danger'];

const variantMap: Record<CalloutVariant, { container: string; icon: typeof faCircleInfo; label: string }> = {
  note:    { container: 'bg-surface-sunken border-border-strong text-text-primary', icon: faNoteSticky,          label: 'Note' },
  tip:     { container: 'bg-success-subtle border-success text-success-fg',        icon: faLightbulb,           label: 'Tip' },
  info:    { container: 'bg-info-subtle border-info text-info-fg',                 icon: faCircleInfo,          label: 'Info' },
  warning: { container: 'bg-warning-subtle border-warning text-warning-fg',        icon: faTriangleExclamation, label: 'Warning' },
  danger:  { container: 'bg-error-subtle border-error text-error-fg',              icon: faCircleExclamation,   label: 'Danger' },
};

type CalloutProps = {
  variant?: CalloutVariant;
  /** Heading text. Defaults to the variant's label ("Note", "Tip", ...); pass \`null\` for no heading. */
  title?: React.ReactNode | null;
  /** Replaces the variant's default icon; pass \`null\` for no icon. */
  icon?: React.ReactNode | null;
  children?: React.ReactNode;
  className?: string;
} & Omit<React.HTMLAttributes<HTMLElement>, 'title'>;

export function Callout({ variant = 'note', title, icon, children, className, ...rest }: CalloutProps) {
  const v = variantMap[variant];
  const heading = title === undefined ? v.label : title;
  const glyph = icon === undefined ? <FontAwesomeIcon icon={v.icon} className="w-3.5 h-3.5" /> : icon;

  return (
    <aside
      data-callout={variant}
      aria-label={typeof heading === 'string' ? heading : v.label}
      className={cn('my-4 rounded-lg border border-s-4 px-4 py-3 text-sm', v.container, className)}
      {...rest}
    >
      {(heading !== null || glyph !== null) && (
        <p className="mb-1 flex items-center gap-2 font-semibold">
          {glyph !== null && <span aria-hidden="true" className="shrink-0">{glyph}</span>}
          {heading}
        </p>
      )}
      <div className="leading-relaxed [&>:first-child]:mt-0 [&>:last-child]:mb-0">{children}</div>
    </aside>
  );
}
`,
      variants: [
        {
          title: 'Variants',
          layout: 'stack',
          preview: (
            <div className="w-full max-w-xl">
              <Callout variant="note">Sidebars are generated from the folder tree unless you list them.</Callout>
              <Callout variant="tip">Set <code>sidebar_position</code> in frontmatter to reorder a page.</Callout>
              <Callout variant="info">Drafts are skipped in production builds.</Callout>
              <Callout variant="warning">Changing a slug breaks existing links.</Callout>
              <Callout variant="danger">Never commit the npm token.</Callout>
            </div>
          ),
          code: `<Callout variant="note">…</Callout>
<Callout variant="tip">…</Callout>
<Callout variant="info">…</Callout>
<Callout variant="warning">…</Callout>
<Callout variant="danger">…</Callout>`,
        },
        {
          title: 'Custom title, no icon',
          preview: (
            <div className="w-full max-w-xl">
              <Callout variant="tip" title="Faster builds" icon={null}>
                <p>Content is parsed once at build time.</p>
                <ul className="list-disc ps-5"><li>No runtime markdown parser</li><li>No client JS for prose</li></ul>
              </Callout>
            </div>
          ),
          code: `<Callout variant="tip" title="Faster builds" icon={null}>
  <p>Content is parsed once at build time.</p>
</Callout>`,
        },
      ],
    },
    {
      id: 'table-of-contents',
      title: 'TableOfContents',
      category: 'Organism',
      abbr: 'Toc',
      description: '"On this page" heading navigation with built-in scroll-spy (IntersectionObserver) or a controlled activeId. Filters by heading depth.',
      filePath: 'modules/ui/TableOfContents.tsx',
      sourceCode: `'use client';
import { cn } from '@/libs/utils/cn';
import { useScrollSpy } from '@/libs/hooks/useScrollSpy';

// "On this page" navigation for long-form content. Items are the page's own
// headings (id + text + depth); the active one is tracked with an
// IntersectionObserver unless the caller controls \`activeId\`.

export type TocItem = { id: string; text: string; depth: number };

type TableOfContentsProps = {
  items: TocItem[];
  title?: React.ReactNode;
  /** Shallowest heading depth to show. Default 2 (h2). */
  minDepth?: number;
  /** Deepest heading depth to show. Default 3 (h3). */
  maxDepth?: number;
  /** Controlled active heading id. When omitted the component scroll-spies the headings itself. */
  activeId?: string;
  /** Distance in px from the viewport top at which a heading counts as current (sticky header height). Default 80. */
  offset?: number;
  /** Accessible name of the nav landmark. Default "Table of contents". */
  ariaLabel?: string;
  className?: string;
} & Omit<React.HTMLAttributes<HTMLElement>, 'title'>;

export function TableOfContents({
  items,
  title = 'On this page',
  minDepth = 2,
  maxDepth = 3,
  activeId,
  offset = 80,
  ariaLabel = 'Table of contents',
  className,
  ...rest
}: TableOfContentsProps) {
  const visible = items.filter((i) => i.depth >= minDepth && i.depth <= maxDepth);
  const spyActive = useScrollSpy(activeId === undefined ? visible.map((i) => i.id) : [], offset);
  const current = activeId ?? spyActive;

  if (visible.length === 0) return null;

  return (
    <nav aria-label={ariaLabel} className={cn('text-sm', className)} {...rest}>
      {title && <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-secondary">{title}</p>}
      <ul className="space-y-1 border-s border-border">
        {visible.map((item) => {
          const isActive = item.id === current;
          return (
            <li key={item.id}>
              <a
                href={\`#\${item.id}\`}
                aria-current={isActive ? 'location' : undefined}
                style={{ paddingLeft: \`\${0.75 + (item.depth - minDepth) * 0.75}rem\` }}
                className={cn(
                  '-ms-px block border-s py-0.5 pe-2 transition-colors',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded-e',
                  isActive
                    ? 'border-primary font-medium text-primary'
                    : 'border-transparent text-text-secondary hover:text-text-primary hover:border-border-strong'
                )}
              >
                {item.text}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
`,
      variants: [
        {
          title: 'Controlled active heading',
          preview: <TableOfContents items={TOC_ITEMS} activeId="toc-demo-git" className="w-56" />,
          code: `<TableOfContents items={headings} activeId="from-a-git-commit" />`,
        },
        {
          title: 'Top level only',
          preview: <TableOfContents items={TOC_ITEMS} maxDepth={2} activeId="toc-demo-config" title="Contents" className="w-56" />,
          code: `<TableOfContents items={headings} maxDepth={2} title="Contents" />`,
        },
      ],
    },
    {
      id: 'doc-pager',
      title: 'DocPager',
      category: 'Organism',
      abbr: 'Pv',
      description: 'Previous / next page cards for the foot of a document. Each side names its neighbour; renderLink plugs in a router Link.',
      filePath: 'modules/ui/DocPager.tsx',
      sourceCode: `'use client';
import { cn } from '@/libs/utils/cn';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronLeft, faChevronRight } from '@fortawesome/free-solid-svg-icons';

// Previous / next page cards at the foot of a document. Unlike Pagination
// (numbered pages of one list), each side names the neighbouring page.

export type DocPagerLink = { title: string; href: string };

type DocPagerProps = {
  prev?: DocPagerLink | null;
  next?: DocPagerLink | null;
  labels?: { previous?: string; next?: string };
  /** Render a link yourself (a router \`Link\` for client-side navigation); defaults to a plain anchor. */
  renderLink?: (link: DocPagerLink, className: string, children: React.ReactNode) => React.ReactNode;
  /** Accessible name of the nav landmark. Default "Docs pages". */
  ariaLabel?: string;
  className?: string;
} & React.HTMLAttributes<HTMLElement>;

const cardClass = cn(
  'group flex flex-col gap-0.5 rounded-lg border border-border bg-surface-raised px-4 py-3 transition-colors',
  'hover:border-primary',
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus'
);

export function DocPager({
  prev,
  next,
  labels,
  renderLink,
  ariaLabel = 'Docs pages',
  className,
  ...rest
}: DocPagerProps) {
  if (!prev && !next) return null;

  const link = (target: DocPagerLink, align: 'start' | 'end', label: string) => {
    const cls = cn(cardClass, align === 'end' && 'items-end text-end');
    const body = (
      <>
        <span className="flex items-center gap-1.5 text-xs text-text-secondary">
          {align === 'start' && <FontAwesomeIcon icon={faChevronLeft} className="w-2.5 h-2.5" aria-hidden="true" />}
          {label}
          {align === 'end' && <FontAwesomeIcon icon={faChevronRight} className="w-2.5 h-2.5" aria-hidden="true" />}
        </span>
        <span className="text-sm font-medium text-text-primary group-hover:text-primary">{target.title}</span>
      </>
    );
    return renderLink ? renderLink(target, cls, body) : <a href={target.href} rel={align === 'start' ? 'prev' : 'next'} className={cls}>{body}</a>;
  };

  return (
    <nav aria-label={ariaLabel} className={cn('grid gap-3 sm:grid-cols-2', className)} {...rest}>
      {prev ? link(prev, 'start', labels?.previous ?? 'Previous') : <span aria-hidden="true" />}
      {next ? link(next, 'end', labels?.next ?? 'Next') : null}
    </nav>
  );
}
`,
      variants: [
        {
          title: 'Both neighbours',
          layout: 'stack',
          preview: (
            <DocPager className="w-full max-w-2xl" prev={{ title: 'Installation', href: '#' }} next={{ title: 'Configuration', href: '#' }} />
          ),
          code: `<DocPager prev={{ title: 'Installation', href: '/docs/install' }} next={{ title: 'Configuration', href: '/docs/config' }} />`,
        },
        {
          title: 'First page (next only)',
          layout: 'stack',
          preview: <DocPager className="w-full max-w-2xl" next={{ title: 'Getting started', href: '#' }} labels={{ next: 'Start here' }} />,
          code: `<DocPager next={{ title: 'Getting started', href: '/docs/intro' }} labels={{ next: 'Start here' }} />`,
        },
      ],
    },
    {
      id: 'restricted-mark',
      title: 'RestrictedMark',
      category: 'Atom',
      abbr: 'Rm',
      description: 'A lock that marks something only some people may see: overlay on the corner of a picture or cover (a docs section card), or inline after a title (a forum, a doc in a menu). Its label is the tooltip and what a screen reader hears.',
      filePath: 'modules/ui/RestrictedMark.tsx',
      sourceCode: `'use client';
import { cn } from '@/libs/utils/cn';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faLock } from '@fortawesome/free-solid-svg-icons';

// A lock that marks something only some people may see (a doc section for partners, a members-only forum).
// 'overlay' sits on the top-right corner of a picture or cover (its parent must be \`relative\`); 'inline' follows a
// title. The label is what a screen reader hears and the tooltip shows, e.g. "Only for partners". It marks
// visibility, not a closed topic: TopicStatusBadge's "locked" means no more replies.

type RestrictedMarkProps = {
  /** What the lock means, e.g. "Only for partners". Read by screen readers and shown as the tooltip. */
  label?: string;
  /** 'overlay' (on a picture) or 'inline' (after a title). Default 'inline'. */
  variant?: 'overlay' | 'inline';
  /** Overlay only: also print the label beside the lock. Default false (the lock alone). */
  showLabel?: boolean;
  className?: string;
};

export function RestrictedMark({ label = 'Restricted', variant = 'inline', showLabel = false, className }: RestrictedMarkProps) {
  if (variant === 'overlay') {
    return (
      <span
        title={label}
        className={cn(
          'absolute inset-e-3 top-3 z-[1] inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-base/90 text-text-primary shadow-sm backdrop-blur-sm',
          showLabel ? 'h-8 px-3 text-xs font-semibold' : 'h-8 w-8 justify-center',
          className
        )}
      >
        <FontAwesomeIcon icon={faLock} className="h-3.5 w-3.5" aria-hidden="true" />
        {showLabel ? <span>{label}</span> : <span className="sr-only">{label}</span>}
      </span>
    );
  }
  return (
    <span title={label} className={cn('inline-flex shrink-0 items-center text-text-secondary', className)}>
      <FontAwesomeIcon icon={faLock} className="h-3 w-3" aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </span>
  );
}
`,
      variants: [
        {
          title: 'Overlay on a cover',
          preview: (
            <div className="w-72 overflow-hidden rounded-2xl border border-border bg-surface-base">
              <div className="relative aspect-video bg-primary-subtle">
                <RestrictedMark variant="overlay" label="Only for partners" />
              </div>
              <div className="p-4 text-sm font-semibold text-text-primary">Remote Control</div>
            </div>
          ),
          code: `<div className="relative aspect-video">
  <img src={cover} alt="" className="h-full w-full object-cover" />
  <RestrictedMark variant="overlay" label="Only for partners" />
</div>`,
        },
        {
          title: 'Overlay with its label',
          preview: (
            <div className="relative aspect-video w-72 rounded-2xl bg-primary-subtle">
              <RestrictedMark variant="overlay" label="Partners" showLabel />
            </div>
          ),
          code: `<RestrictedMark variant="overlay" label="Partners" showLabel />`,
        },
        {
          title: 'Inline after a title',
          preview: (
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-text-primary">
              Pairing <RestrictedMark label="Only for partners" />
            </span>
          ),
          code: `<a href="/docs/remote-control/pairing/">Pairing <RestrictedMark label="Only for partners" /></a>`,
        },
      ],
    },
    {
      id: 'code-block',
      title: 'CodeBlock',
      category: 'Molecule',
      abbr: 'Kc',
      description: 'Read-only code with syntax colours on a dark panel: docs examples, API requests and responses. Copy button on hover, optional title bar (a file name) with the language. ts/js, json, bash, python, php, yaml, sql, css and html; other languages show plain. The tokenizer has no dependency and is shared rule for rule with the WordPress docs plugin.',
      filePath: 'modules/ui/CodeBlock/CodeBlock.tsx',
      sourceCode: `'use client';
import { useMemo, useState } from 'react';
import { cn } from '@/libs/utils/cn';
import { tokenize } from './highlight';

// Read-only code with syntax colours (a docs example, an API response). A dark panel in both themes, a Copy button
// that shows on hover or focus, an optional title bar (a file name) with the language. Colours come from the
// \`.kui-tok-*\` classes in app/globals.css; the tokenizer (./highlight) is shared, rule for rule, with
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
        title ? 'opacity-100' : 'absolute inset-e-2 top-2 opacity-0 group-hover:opacity-100'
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
          {tokens.map((t, i) => (t.type ? <span key={i} className={cn(\`kui-tok-\${t.type}\`)}>{t.text}</span> : t.text))}
        </code>
      </pre>
      {!title && button}
    </div>
  );
}
`,
      variants: [
        {
          title: 'TypeScript',
          preview: <CodeBlock language="ts" code={"const hits = await probeAddresses(['192.168.1.50', '192.168.1.1:8780']);\nfor (const { baseUrl, hello } of hits) {\n  // pair once, then keep the pairing\n  const dev = new RtprotoClient({ baseUrl, source: 'tool' });\n  console.log(hello.type, await dev.statusGet());\n}"} />,
          code: `<CodeBlock language="ts" code={source} />`,
        },
        {
          title: 'With a title bar',
          preview: <CodeBlock language="bash" title="install.sh" code={"# install and start\ncurl -fsSL \"$BASE/install.sh\" | sudo bash -s -- --role edge\nsystemctl status ${SERVICE}"} />,
          code: `<CodeBlock language="bash" title="install.sh" code={script} />`,
        },
        {
          title: 'JSON response',
          preview: <CodeBlock language="json" code={'{\n  "ok": true,\n  "rev": 42,\n  "reboot_required": [],\n  "trial": null\n}'} />,
          code: `<CodeBlock language="json" code={JSON.stringify(reply, null, 2)} />`,
        },
      ],
    },
    {
      id: 'code-tabs',
      title: 'CodeTabs',
      category: 'Molecule',
      abbr: 'Xt',
      description: 'The same example in several languages, one at a time, on the CodeBlock panel: language tabs in the title bar, Copy for the shown one. The choice is remembered (localStorage) and every CodeTabs on the page follows it, so a reader picks a language once. Keyboard: the tablist pattern (arrows, Home, End).',
      filePath: 'modules/ui/CodeBlock/CodeTabs.tsx',
      sourceCode: `'use client';
import { useId, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent } from 'react';
import { cn } from '@/libs/utils/cn';
import { tokenize } from './highlight';

// The same example in several languages (C | Python | Go), one at a time, on CodeBlock's dark panel: the tabs sit in
// its title bar, the Copy button copies the shown one. The choice is remembered (localStorage \`syncKey\`) and every
// CodeTabs on the page with that language follows it (a \`kui-code-lang\` window event), so a reader picks a language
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
              id={\`\${base}-tab-\${i}\`}
              aria-selected={i === active}
              aria-controls={\`\${base}-panel\`}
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
        id={\`\${base}-panel\`}
        role="tabpanel"
        aria-labelledby={\`\${base}-tab-\${active}\`}
        tabIndex={0}
        className="m-0 overflow-x-auto px-[1.125rem] py-4 font-mono text-[0.8125rem] leading-[1.6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-border-focus"
        data-language={current.language}
      >
        <code>
          {tokens.map((t, i) => (t.type ? <span key={i} className={cn(\`kui-tok-\${t.type}\`)}>{t.text}</span> : t.text))}
        </code>
      </pre>
    </div>
  );
}
`,
      variants: [
        {
          title: 'C | Python | Go',
          preview: (
            <CodeTabs
              tabs={[
                { language: 'c', label: 'C', code: "#include <mbedtls/md.h>\n\n/* The request MAC: HMAC-SHA256 over the request line and body. */\nstatic int rt_request_mac(const uint8_t key[32], const uint8_t *msg, size_t len, uint8_t out[32]) {\n  const mbedtls_md_info_t *md = mbedtls_md_info_from_type(MBEDTLS_MD_SHA256);\n  return mbedtls_md_hmac(md, key, 32, msg, len, out);\n}" },
                { language: 'python', label: 'Python', code: "import hashlib, hmac\n\n# The request MAC: HMAC-SHA256 over the request line and body.\ndef request_mac(key: bytes, msg: bytes) -> bytes:\n    return hmac.new(key, msg, hashlib.sha256).digest()" },
                { language: 'go', label: 'Go', code: "package rt\n\nimport (\n\t\"crypto/hmac\"\n\t\"crypto/sha256\"\n)\n\n// RequestMAC is HMAC-SHA256 over the request line and body.\nfunc RequestMAC(key, msg []byte) []byte {\n\tm := hmac.New(sha256.New, key)\n\tm.Write(msg)\n\treturn m.Sum(nil)\n}" },
              ]}
            />
          ),
          code: `<CodeTabs tabs={[{ language: 'c', label: 'C', code: c }, { language: 'python', label: 'Python', code: py }, { language: 'go', label: 'Go', code: go }]} />`,
        },
        {
          title: 'Two shells, not remembered, no Copy',
          layout: 'stack' as const,
          preview: (
            <CodeTabs
              syncKey=""
              copyable={false}
              tabs={[
                { language: 'bash', label: 'Linux', code: 'export API_KEY=demo\ncurl https://example.com/api/devices' },
                { language: 'powershell', label: 'Windows', code: "$env:API_KEY = 'demo'\nInvoke-RestMethod https://example.com/api/devices" },
              ]}
            />
          ),
          code: `<CodeTabs syncKey="" copyable={false} tabs={[{ language: 'bash', label: 'Linux', code: sh }, { language: 'powershell', label: 'Windows', code: ps }]} />`,
        },
      ],
    },
    {
      id: 'share-bar',
      title: 'ShareBar',
      category: 'Molecule',
      abbr: 'Sh',
      description: 'Share the current page: networks inline and a … button that opens a window with every network, e-mail, copy link and the device share sheet. Plain links, no third-party scripts.',
      filePath: 'modules/ui/ShareBar.tsx',
      sourceCode: `'use client';
import { useEffect, useId, useState } from 'react';
import { cn } from '@/libs/utils/cn';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { faEllipsis, faEnvelope, faLink } from '@fortawesome/free-solid-svg-icons';
import { faFacebookF, faLinkedinIn, faRedditAlien, faTelegram, faWhatsapp, faXTwitter } from '@fortawesome/free-brands-svg-icons';
import { Modal } from './Modal';

// Share the current page: a few networks inline and a "…" button that opens a
// window with every network, e-mail, copy link and the device's own share sheet.
// Plain links to each network's share address: no third-party scripts, no tracking.

export type ShareNetwork = 'linkedin' | 'x' | 'whatsapp' | 'facebook' | 'telegram' | 'reddit' | 'email';

type ShareBarLabels = {
  share?: string;
  more?: string;
  dialogTitle?: string;
  address?: string;
  copy?: string;
  copied?: string;
  moreApps?: string;
  /** "Share on %s"; %s is the network name. */
  shareOn?: string;
  email?: string;
};

type ShareBarProps = {
  /** Address to share. */
  url: string;
  /** Page title, sent where the network takes one. */
  title?: string;
  /** Networks shown as buttons in the bar. Default LinkedIn, X, WhatsApp. */
  inline?: ShareNetwork[];
  /** Networks in the window. Default all seven. */
  networks?: ShareNetwork[];
  /** Hide the "Share" label before the buttons. */
  hideLabel?: boolean;
  labels?: ShareBarLabels;
  onShare?: (network: ShareNetwork | 'copy' | 'native') => void;
  className?: string;
} & Omit<React.HTMLAttributes<HTMLDivElement>, 'title'>;

const NETWORKS: Record<ShareNetwork, { name: string; icon: IconDefinition; href: (u: string, t: string) => string }> = {
  linkedin: { name: 'LinkedIn', icon: faLinkedinIn, href: (u) => \`https://www.linkedin.com/sharing/share-offsite/?url=\${u}\` },
  x: { name: 'X', icon: faXTwitter, href: (u, t) => \`https://x.com/intent/post?url=\${u}&text=\${t}\` },
  whatsapp: { name: 'WhatsApp', icon: faWhatsapp, href: (u, t) => \`https://wa.me/?text=\${t}%20\${u}\` },
  facebook: { name: 'Facebook', icon: faFacebookF, href: (u) => \`https://www.facebook.com/sharer/sharer.php?u=\${u}\` },
  telegram: { name: 'Telegram', icon: faTelegram, href: (u, t) => \`https://t.me/share/url?url=\${u}&text=\${t}\` },
  reddit: { name: 'Reddit', icon: faRedditAlien, href: (u, t) => \`https://www.reddit.com/submit?url=\${u}&title=\${t}\` },
  email: { name: 'E-mail', icon: faEnvelope, href: (u, t) => \`mailto:?subject=\${t}&body=\${u}\` },
};

const ALL: ShareNetwork[] = ['linkedin', 'x', 'whatsapp', 'facebook', 'telegram', 'reddit', 'email'];

const buttonClass = cn(
  'inline-grid h-9 w-9 place-items-center rounded-lg border border-border bg-surface-base text-text-secondary transition-colors',
  'hover:bg-surface-overlay hover:text-text-primary',
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus'
);

const tileClass = cn(
  'grid justify-items-center gap-1.5 rounded-[0.625rem] border border-border bg-surface-base px-1 py-3 text-xs text-text-primary transition-colors',
  'hover:border-primary hover:text-primary',
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus'
);

export function ShareBar({
  url,
  title = '',
  inline = ['linkedin', 'x', 'whatsapp'],
  networks = ALL,
  hideLabel = false,
  labels,
  onShare,
  className,
  ...rest
}: ShareBarProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const inputId = useId();
  const l = {
    share: 'Share',
    more: 'More ways to share',
    dialogTitle: 'Share this page',
    address: 'Page address',
    copy: 'Copy',
    copied: 'Copied',
    moreApps: 'More apps',
    shareOn: 'Share on %s',
    email: 'E-mail',
    ...labels,
  };
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  // The window only renders after a click, on the client, so the device share sheet can be checked here.
  const canNative = open && typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  const name = (n: ShareNetwork) => (n === 'email' ? l.email : NETWORKS[n].name);

  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), 1500);
    return () => window.clearTimeout(id);
  }, [copied]);

  const link = (n: ShareNetwork, cls: string, withName: boolean) => {
    const external = n !== 'email';
    return (
      <a
        key={n}
        href={NETWORKS[n].href(u, t)}
        className={cls}
        aria-label={l.shareOn.replace('%s', name(n))}
        onClick={() => onShare?.(n)}
        {...(external ? { target: '_blank', rel: 'noopener nofollow' } : {})}
      >
        <FontAwesomeIcon icon={NETWORKS[n].icon} className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
        {withName ? <span>{name(n)}</span> : <span className="sr-only">{name(n)}</span>}
      </a>
    );
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      onShare?.('copy');
    } catch {
      (document.getElementById(inputId) as HTMLInputElement | null)?.select();
    }
  };

  const native = () => {
    navigator.share?.({ title, url }).then(() => onShare?.('native')).catch(() => {});
  };

  return (
    <div className={cn('flex flex-wrap items-center gap-2.5', className)} {...rest}>
      {!hideLabel && <span className="text-xs font-bold uppercase tracking-[0.06em] text-text-secondary">{l.share}</span>}
      <div className="flex gap-1.5">
        {inline.map((n) => link(n, buttonClass, false))}
        <button type="button" className={buttonClass} aria-haspopup="dialog" aria-expanded={open} aria-label={l.more} onClick={() => setOpen(true)}>
          <FontAwesomeIcon icon={faEllipsis} className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
        </button>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={l.dialogTitle} size="sm">
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-border bg-surface-base py-1.5 ps-3 pe-1.5 text-text-secondary">
          <FontAwesomeIcon icon={faLink} className="h-4 w-4 shrink-0" aria-hidden="true" />
          <input
            id={inputId}
            type="text"
            readOnly
            value={url}
            aria-label={l.address}
            onFocus={(e) => e.currentTarget.select()}
            className="min-w-0 flex-1 border-0 bg-transparent text-sm text-text-primary outline-none"
          />
          <button
            type="button"
            onClick={copy}
            className="rounded-md bg-primary px-3 py-1.5 text-[0.8125rem] font-semibold text-primary-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            {copied ? l.copied : l.copy}
          </button>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {networks.map((n) => link(n, tileClass, true))}
          {canNative && (
            <button type="button" className={tileClass} onClick={native}>
              <FontAwesomeIcon icon={faEllipsis} className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
              <span>{l.moreApps}</span>
            </button>
          )}
        </div>
      </Modal>
    </div>
  );
}
`,
      variants: [
        {
          title: 'Default: LinkedIn, X, WhatsApp and more',
          preview: <ShareBar url="https://example.com/docs/getting-started/" title="Getting started" />,
          code: `<ShareBar url={pageUrl} title={pageTitle} />`,
        },
        {
          title: 'Without label, custom inline networks, translated labels',
          preview: (
            <ShareBar
              url="https://example.com/blog/release-notes/"
              title="Release notes"
              hideLabel
              inline={['linkedin', 'email']}
              labels={{ share: 'Teilen', more: 'Weitere Optionen', dialogTitle: 'Diese Seite teilen', address: 'Seitenadresse', copy: 'Kopieren', copied: 'Kopiert', moreApps: 'Weitere Apps', email: 'E-Mail', shareOn: 'Auf %s teilen' }}
            />
          ),
          code: `<ShareBar url={pageUrl} title={pageTitle} hideLabel inline={['linkedin', 'email']} labels={{ copy: 'Kopieren', copied: 'Kopiert' }} />`,
        },
      ],
    },
    {
      id: 'cookie-consent',
      title: 'CookieConsent',
      category: 'Molecule',
      abbr: 'Cn',
      description: 'Cookie consent for KVKK and GDPR: a banner until the visitor decides, with an outlined Reject all beside a coloured Accept all, and a settings window with one switch per category. The choice is kept per policy version in a first-party cookie; other code checks hasConsent() or listens for the kui:consent event before loading analytics.',
      filePath: 'modules/ui/CookieConsent.tsx',
      sourceCode: `'use client';
import { useEffect, useId, useMemo, useState, useSyncExternalStore } from 'react';
import { cn } from '@/libs/utils/cn';
import { Button } from './Button';
import { Modal } from './Modal';
import { Toggle } from './Toggle';
import {
  CONSENT_COOKIE,
  CONSENT_MAX_AGE_DAYS,
  DEFAULT_CATEGORIES,
  allChoices,
  onConsentOpen,
  parseConsent,
  rawConsentCookie,
  saveConsent,
  subscribeConsent,
  type ConsentCategory,
  type ConsentChoices,
  type ConsentState,
} from './CookieConsent.store';

// Cookie consent (KVKK / GDPR): a banner until the visitor decides, and a settings window with one switch per
// category. "Reject all" is outlined beside a coloured "Accept all"; optional categories start off; the choice is kept for
// a policy version and asked again when the version changes. Nothing is loaded here: other code reads the
// choice with hasConsent() or listens for the \`kui:consent\` event before it loads analytics or marketing tags.

export type CookieConsentLabels = {
  title?: string;
  text?: string;
  policy?: string;
  acceptAll?: string;
  rejectAll?: string;
  settings?: string;
  dialogTitle?: string;
  dialogText?: string;
  save?: string;
  alwaysOn?: string;
};

export type CookieConsentProps = {
  /** Policy version. Change it when the cookie policy changes and every visitor is asked again. */
  version: string;
  categories?: ConsentCategory[];
  /** Address of the cookie policy page. */
  policyUrl?: string;
  /** Cookie name. Default \`kui_consent\`. */
  cookieName?: string;
  /** How long a choice is kept. Default 180 days. */
  maxAgeDays?: number;
  /** Cookie domain, to share one choice across subdomains (".example.com"). */
  domain?: string;
  labels?: CookieConsentLabels;
  /** Called after every saved choice. */
  onChange?: (state: ConsentState) => void;
  /** Banner position. */
  position?: 'bottom' | 'bottom-start';
  /** Render the banner in the page flow instead of fixed to the window (documentation, previews). */
  inline?: boolean;
  /** Show the banner even when a choice is stored (documentation, previews). */
  forceShow?: boolean;
  className?: string;
};

const L: Required<CookieConsentLabels> = {
  title: 'Cookies on this site',
  text: 'We use necessary cookies to run the site. With your permission we also use analytics and marketing cookies. You can change your choice at any time.',
  policy: 'Cookie policy',
  acceptAll: 'Accept all',
  rejectAll: 'Reject all',
  settings: 'Settings',
  dialogTitle: 'Cookie settings',
  dialogText: 'Choose which cookies we may use. Necessary cookies are always on.',
  save: 'Save choices',
  alwaysOn: 'Always on',
};

export function CookieConsent({
  version,
  categories = DEFAULT_CATEGORIES,
  policyUrl,
  cookieName = CONSENT_COOKIE,
  maxAgeDays = CONSENT_MAX_AGE_DAYS,
  domain,
  labels,
  onChange,
  position = 'bottom',
  inline = false,
  forceShow = false,
  className,
}: CookieConsentProps) {
  const t = { ...L, ...labels };
  const titleId = useId();
  // The raw cookie as an external store: null on the server and during hydration, so nothing renders until the
  // browser knows the choice (no flash for visitors who already decided, no hydration mismatch).
  const raw = useSyncExternalStore(subscribeConsent, () => rawConsentCookie(cookieName), () => null);
  const state = useMemo(() => (raw === null ? undefined : parseConsent(raw, version, categories)), [raw, version, categories]);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<ConsentChoices>(() => allChoices(categories, false));

  useEffect(
    () =>
      onConsentOpen(() => {
        setDraft(parseConsent(rawConsentCookie(cookieName), version, categories)?.choices ?? allChoices(categories, false));
        setOpen(true);
      }),
    [categories, cookieName, version]
  );

  const decide = (choices: ConsentChoices) => {
    const next: ConsentState = { version, decidedAt: Math.floor(Date.now() / 1000), choices };
    saveConsent(next, { name: cookieName, maxAgeDays, domain });
    setOpen(false);
    onChange?.(next);
  };

  const openSettings = () => {
    setDraft(state?.choices ?? allChoices(categories, false));
    setOpen(true);
  };

  const showBanner = state === null || (forceShow && state !== undefined); // undefined = not known yet (server / hydration)

  return (
    <>
      {showBanner && (
        <section
          role="region"
          aria-labelledby={titleId}
          className={cn(
            'max-w-2xl rounded-2xl border border-border bg-surface-raised p-5 shadow-xl',
            !inline && 'fixed inset-x-4 bottom-4 z-[60] mx-auto',
            !inline && position === 'bottom-start' && 'sm:inset-e-auto sm:mx-0 sm:max-w-md',
            className
          )}
        >
          <h2 id={titleId} className="text-base font-semibold text-text-primary">{t.title}</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">
            {t.text}{' '}
            {policyUrl && <a href={policyUrl} className="font-medium text-primary underline-offset-2 hover:underline">{t.policy}</a>}
          </p>
          <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
            <Button variant="ghost" onClick={openSettings} className="sm:me-auto">{t.settings}</Button>
            {/* Only accept is coloured. Reject stays beside it, outlined: one click, same size. */}
            <Button variant="outline" onClick={() => decide(allChoices(categories, false))}>{t.rejectAll}</Button>
            <Button variant="primary" onClick={() => decide(allChoices(categories, true))}>{t.acceptAll}</Button>
          </div>
        </section>
      )}
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={t.dialogTitle}
        description={t.dialogText}
        size="md"
        footer={
          <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={() => decide(allChoices(categories, false))}>{t.rejectAll}</Button>
            <Button variant="outline" onClick={() => decide({ ...draft, ...Object.fromEntries(categories.filter((c) => c.required).map((c) => [c.id, true])) })}>{t.save}</Button>
            <Button variant="primary" onClick={() => decide(allChoices(categories, true))}>{t.acceptAll}</Button>
          </div>
        }
      >
        <ul className="divide-y divide-border">
          {categories.map((c) => (
            <li key={c.id} className="flex items-start justify-between gap-4 py-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-text-primary">{c.label}</p>
                {c.description && <p className="mt-0.5 text-sm text-text-secondary">{c.description}</p>}
              </div>
              {c.required ? (
                <span className="shrink-0 rounded-full bg-surface-overlay px-2.5 py-1 text-xs font-medium text-text-secondary">{t.alwaysOn}</span>
              ) : (
                <Toggle
                  id={\`kui-consent-\${c.id}\`}
                  label=""
                  ariaLabel={c.label}
                  checked={draft[c.id] === true}
                  onChange={(v) => setDraft((d) => ({ ...d, [c.id]: v }))}
                  className="shrink-0"
                />
              )}
            </li>
          ))}
        </ul>
      </Modal>
    </>
  );
}
`,
      variants: [
        {
          title: 'Banner (in the page flow for this preview; fixed to the bottom of the window by default)',
          preview: <CookieConsent version="showcase" policyUrl="#cookie-policy" inline forceShow cookieName="kui_consent_showcase" />,
          code: `<CookieConsent version="2026-11" policyUrl="/cookie-policy/" />`,
        },
        {
          title: 'Custom categories and translated labels; a footer link reopens the settings',
          preview: (
            <CookieConsent
              version="showcase-de"
              inline
              forceShow
              cookieName="kui_consent_showcase_de"
              policyUrl="#cookie-richtlinie"
              categories={[
                { id: 'necessary', label: 'Notwendig', description: 'Anmeldung, Sicherheit und Sprachwahl.', required: true },
                { id: 'analytics', label: 'Statistik', description: 'Anonyme Zahlen dazu, welche Seiten besucht werden.' },
              ]}
              labels={{ title: 'Cookie-Einstellungen', text: 'Wir verwenden notwendige Cookies für den Betrieb der Website. Mit Ihrer Erlaubnis auch Statistik-Cookies.', policy: 'Cookie-Richtlinie', acceptAll: 'Alle akzeptieren', rejectAll: 'Alle ablehnen', settings: 'Einstellungen', dialogTitle: 'Cookie-Einstellungen', dialogText: 'Wählen Sie, welche Cookies wir verwenden dürfen. Notwendige Cookies sind immer aktiv.', save: 'Auswahl speichern', alwaysOn: 'Immer aktiv' }}
            />
          ),
          code: `<CookieConsent version="2026-11" categories={categories} labels={deLabels} />
<button onClick={openConsentSettings}>Cookie settings</button>
// before loading analytics:
if (hasConsent('analytics', '2026-11')) loadAnalytics();
window.addEventListener('kui:consent', (e) => { if (e.detail?.choices.analytics) loadAnalytics(); });`,
        },
      ],
    },
  ];
}

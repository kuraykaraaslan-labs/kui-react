'use client';
import { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCheck, faCopy } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import type { ProductOrderCode } from '../types';
import { ProductLifecycleBadge, type ProductLifecycleMessages } from './ProductLifecycleBadge';

/**
 * ProductOrderingTable — the order codes of a product family and what differs between them (network, interfaces,
 * housing…). Each code has a copy button, because buyers paste it into a quote or a purchase order. The variant the
 * page is about can be marked, and a variant past its active life shows its lifecycle.
 */
export type ProductOrderingColumn = { id: string; label: string };

export type ProductOrderingMessages = {
  code: string;
  description: string;
  copy: string;
  copied: string;
  thisVariant: string;
  lifecycle?: Partial<ProductLifecycleMessages>;
};

const DEFAULT_MESSAGES: ProductOrderingMessages = {
  code: 'Order code',
  description: 'Description',
  copy: 'Copy order code',
  copied: 'Copied',
  thisVariant: 'This product',
};

type ProductOrderingTableProps = {
  variants: ProductOrderCode[];
  /** The attribute columns, in order (ids are the keys of each variant's `attributes`). */
  columns?: ProductOrderingColumn[];
  /** The order code this page is about. */
  current?: string;
  /** Text under the table, e.g. where to ask for a custom variant. */
  note?: React.ReactNode;
  messages?: Partial<ProductOrderingMessages>;
  className?: string;
} & React.HTMLAttributes<HTMLDivElement>;

export function ProductOrderingTable({
  variants,
  columns = [],
  current,
  note,
  messages,
  className,
  ...rest
}: ProductOrderingTableProps) {
  const m = { ...DEFAULT_MESSAGES, ...messages };
  const [copied, setCopied] = useState<string | null>(null);
  const hasDescription = variants.some((v) => v.description);

  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(code);
      window.setTimeout(() => setCopied((c) => (c === code ? null : c)), 1500);
    } catch {
      /* the code stays selectable */
    }
  };

  if (variants.length === 0) return null;
  return (
    <div className={cn('space-y-3', className)} {...rest}>
      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full min-w-[32rem] border-collapse text-sm">
          <thead className="bg-surface-raised text-start text-xs uppercase tracking-wide text-text-secondary">
            <tr>
              <th scope="col" className="px-4 py-2.5 text-start font-semibold">{m.code}</th>
              {hasDescription && <th scope="col" className="px-4 py-2.5 text-start font-semibold">{m.description}</th>}
              {columns.map((c) => (
                <th key={c.id} scope="col" className="px-4 py-2.5 text-start font-semibold">{c.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {variants.map((v) => {
              const isCurrent = v.code === current;
              return (
                <tr
                  key={v.code}
                  aria-current={isCurrent ? 'true' : undefined}
                  className={cn('border-t border-border', isCurrent && 'bg-primary-subtle')}
                >
                  <th scope="row" className="px-4 py-2.5 text-start font-normal">
                    <span className="flex items-center gap-2">
                      <code className="font-mono text-sm font-semibold text-text-primary">{v.code}</code>
                      <button
                        type="button"
                        onClick={() => copy(v.code)}
                        aria-label={`${m.copy}: ${v.code}`}
                        title={copied === v.code ? m.copied : m.copy}
                        className={cn(
                          'rounded-md p-1 text-text-secondary transition-colors hover:bg-surface-overlay hover:text-text-primary',
                          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus',
                        )}
                      >
                        <FontAwesomeIcon icon={copied === v.code ? faCheck : faCopy} className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <span className="sr-only" aria-live="polite">{copied === v.code ? m.copied : ''}</span>
                    </span>
                    {isCurrent && <span className="mt-0.5 block text-xs font-medium text-primary">{m.thisVariant}</span>}
                    {v.lifecycle && v.lifecycle !== 'ACTIVE' && (
                      <ProductLifecycleBadge status={v.lifecycle} compact messages={m.lifecycle} className="mt-1" />
                    )}
                  </th>
                  {hasDescription && <td className="px-4 py-2.5 align-top text-text-secondary">{v.description}</td>}
                  {columns.map((c) => (
                    <td key={c.id} className="px-4 py-2.5 align-top text-text-primary">{v.attributes[c.id] ?? '—'}</td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {note && <p className="text-xs text-text-secondary">{note}</p>}
    </div>
  );
}

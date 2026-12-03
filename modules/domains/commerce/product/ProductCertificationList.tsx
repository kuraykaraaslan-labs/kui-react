'use client';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowUpRightFromSquare } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import type { ProductCertification } from '../types';

/**
 * ProductCertificationList — the marks and approvals a product carries (CE, RoHS, FCC, operator approvals…), each with
 * what it covers, who issued it and when, and a link to the certificate or declaration. `variant="badges"` is the
 * one-line strip for the top of the page; `variant="cards"` is the full section.
 */
export type ProductCertificationMessages = {
  issued: string;
  issuer: string;
  view: string;
};

const DEFAULT_MESSAGES: ProductCertificationMessages = {
  issued: 'Issued',
  issuer: 'Issued by',
  view: 'View certificate',
};

type ProductCertificationListProps = {
  certifications: ProductCertification[];
  variant?: 'cards' | 'badges';
  messages?: Partial<ProductCertificationMessages>;
  className?: string;
} & React.HTMLAttributes<HTMLUListElement>;

export function ProductCertificationList({
  certifications,
  variant = 'cards',
  messages,
  className,
  ...rest
}: ProductCertificationListProps) {
  const m = { ...DEFAULT_MESSAGES, ...messages };
  if (certifications.length === 0) return null;

  if (variant === 'badges') {
    return (
      <ul className={cn('flex flex-wrap gap-1.5', className)} {...rest}>
        {certifications.map((c) => (
          <li key={c.id}>
            <span
              title={c.scope ? `${c.name} — ${c.scope}` : c.name}
              className="inline-flex items-center rounded-md border border-border-strong px-2 py-0.5 text-xs font-semibold tracking-wide text-text-primary"
            >
              {c.mark}
            </span>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <ul className={cn('grid gap-3 sm:grid-cols-2 lg:grid-cols-3', className)} {...rest}>
      {certifications.map((c) => (
        <li key={c.id} className="flex gap-3 rounded-xl border border-border bg-surface-base p-4">
          <span
            aria-hidden="true"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border-strong text-xs font-bold tracking-wide text-text-primary"
          >
            {c.mark}
          </span>
          <div className="min-w-0 space-y-1 text-sm">
            <p className="font-semibold text-text-primary">{c.name}</p>
            {c.scope && <p className="text-text-secondary">{c.scope}</p>}
            {(c.issuer || c.issued) && (
              <p className="text-xs text-text-secondary">
                {c.issuer && <>{m.issuer} {c.issuer}</>}
                {c.issuer && c.issued && ' · '}
                {c.issued && <>{m.issued} <time dateTime={c.issued}>{c.issued}</time></>}
              </p>
            )}
            {c.href && (
              <a
                href={c.href}
                className="inline-flex items-center gap-1.5 rounded-sm text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              >
                {m.view}
                <FontAwesomeIcon icon={faArrowUpRightFromSquare} className="h-3 w-3" aria-hidden="true" />
              </a>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

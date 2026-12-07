'use client';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faFilePdf,
  faFileZipper,
  faFileCode,
  faFileLines,
  faDownload,
  faCompassDrafting,
  faCertificate,
  faMicrochip,
} from '@fortawesome/free-solid-svg-icons';
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { cn } from '@/libs/utils/cn';
import type { ProductDocument, ProductDocumentKind } from '../types';

/**
 * ProductDownloadList — a product's documents in one list: datasheet, quick start guide, manual, firmware, software,
 * drawings and certificates. Each row says what the file is, its format, size, version, language and date before the
 * buyer clicks, and the whole row is the download link. `grouped` puts the rows under their kind's heading.
 */
export type ProductDownloadMessages = Record<ProductDocumentKind, string> & {
  download: string;
  updated: string;
  version: string;
  empty: string;
};

const DEFAULT_MESSAGES: ProductDownloadMessages = {
  DATASHEET: 'Datasheet',
  QUICK_START: 'Quick start guide',
  MANUAL: 'User manual',
  FIRMWARE: 'Firmware',
  SOFTWARE: 'Software',
  DRAWING: 'Drawings',
  CERTIFICATE: 'Certificates',
  OTHER: 'Other documents',
  download: 'Download',
  updated: 'Updated',
  version: 'Version',
  empty: 'No documents yet.',
};

const ORDER: ProductDocumentKind[] = ['DATASHEET', 'QUICK_START', 'MANUAL', 'FIRMWARE', 'SOFTWARE', 'DRAWING', 'CERTIFICATE', 'OTHER'];

const ICON: Record<ProductDocumentKind, IconDefinition> = {
  DATASHEET: faFilePdf,
  QUICK_START: faFileLines,
  MANUAL: faFileLines,
  FIRMWARE: faMicrochip,
  SOFTWARE: faFileCode,
  DRAWING: faCompassDrafting,
  CERTIFICATE: faCertificate,
  OTHER: faFileZipper,
};

type ProductDownloadListProps = {
  documents: ProductDocument[];
  /** Headings per kind (Datasheet, Firmware…) instead of one list. */
  grouped?: boolean;
  messages?: Partial<ProductDownloadMessages>;
  className?: string;
} & React.HTMLAttributes<HTMLDivElement>;

export function ProductDownloadList({ documents, grouped = false, messages, className, ...rest }: ProductDownloadListProps) {
  const m = { ...DEFAULT_MESSAGES, ...messages };
  if (documents.length === 0) {
    return (
      <div className={cn('text-sm text-text-secondary', className)} {...rest}>
        {m.empty}
      </div>
    );
  }
  const sorted = [...documents].sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind));
  const groups = grouped
    ? ORDER.map((k) => ({ kind: k as ProductDocumentKind | null, docs: sorted.filter((d) => d.kind === k) })).filter((g) => g.docs.length > 0)
    : [{ kind: null, docs: sorted }];

  return (
    <div className={cn('space-y-6', className)} {...rest}>
      {groups.map((g) => (
        <section key={g.kind ?? 'all'} aria-label={g.kind ? m[g.kind] : undefined}>
          {g.kind && (
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-secondary">{m[g.kind]}</h3>
          )}
          <ul className="divide-y divide-border rounded-xl border border-border bg-surface-base">
            {g.docs.map((d) => {
              const meta = [
                d.format,
                d.size,
                d.version ? `${m.version} ${d.version}` : null,
                d.language,
                d.updated ? `${m.updated} ${d.updated}` : null,
              ].filter(Boolean);
              return (
                <li key={d.id}>
                  <a
                    href={d.href}
                    className={cn(
                      'group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-raised',
                      'first:rounded-t-xl last:rounded-b-xl',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-border-focus',
                    )}
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-overlay text-text-secondary">
                      <FontAwesomeIcon icon={ICON[d.kind]} className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-text-primary">{d.title}</span>
                      <span className="block truncate text-xs text-text-secondary">
                        {!grouped && <>{m[d.kind]} · </>}
                        {meta.join(' · ')}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1.5 text-xs font-medium text-primary">
                      <FontAwesomeIcon icon={faDownload} className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="hidden sm:inline">{m.download}</span>
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

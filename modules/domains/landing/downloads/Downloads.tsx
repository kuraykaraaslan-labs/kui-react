'use client';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faFilePdf, faFileWord, faFileExcel, faFileImage, faFileZipper, faFile, faDownload, faLink, faArrowUpRightFromSquare, faLock,
} from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';

export type DownloadFile = {
  title: string;
  href: string;
  size?: string;
  description?: string;
  /** 'link' opens the address in a new tab instead of downloading it. Default 'file'. */
  kind?: 'file' | 'link';
  /** A preview image (http(s) or a site path); an unsafe address is dropped. */
  thumbnail?: string;
  thumbnailAlt?: string;
  /** A small pill with a lock, e.g. "Employees": the item is restricted. */
  badge?: string;
  /** Items are grouped under this heading, groups in the order they first appear. */
  group?: string;
};

type DownloadsLabels = { download: string; open: string; opensInNewTab: string; link: string };

type DownloadsProps = {
  title?: string;
  subtitle?: string;
  files: DownloadFile[];
  labels?: Partial<DownloadsLabels>;
  /** 'list' (default) is a row per file; 'cards' is a grid of cards with a cover image. */
  layout?: 'list' | 'cards';
  /** Cards layout only: the most columns the grid grows to (default 3). */
  columns?: 1 | 2 | 3;
  className?: string;
};

/** The file's kind from its address ("pdf", "docx"…), lower case; '' when it has none. */
export const fileKind = (href: string): string => /\.([a-z0-9]{2,5})(?:[?#]|$)/i.exec(href)?.[1]?.toLowerCase() ?? '';
const ICON: Record<string, typeof faFile> = { pdf: faFilePdf, doc: faFileWord, docx: faFileWord, xls: faFileExcel, xlsx: faFileExcel, csv: faFileExcel, png: faFileImage, jpg: faFileImage, jpeg: faFileImage, webp: faFileImage, zip: faFileZipper };
const SAFE = /^(https?:\/\/|\/)/i;
const isSafe = (url?: string) => SAFE.test(url?.trim() ?? '');

const CARD_COLUMNS: Record<1 | 2 | 3, string> = { 1: 'grid-cols-1', 2: 'grid-cols-1 @xl:grid-cols-2', 3: 'grid-cols-1 @xl:grid-cols-2 @3xl:grid-cols-3' };
const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus';

/** Groups in the order they first appear; items without a group form an unnamed group where the first one appears. */
export function groupDownloads(files: DownloadFile[]): { group: string; files: DownloadFile[] }[] {
  const groups: { group: string; files: DownloadFile[] }[] = [];
  for (const f of files) {
    const name = f.group?.trim() ?? '';
    const g = groups.find((x) => x.group === name);
    if (g) g.files.push(f);
    else groups.push({ group: name, files: [f] });
  }
  return groups;
}

function Badge({ text }: { text: string }) {
  return (
    <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-surface-overlay px-2 py-0.5 text-[11px] font-semibold text-text-secondary">
      <FontAwesomeIcon icon={faLock} className="h-2.5 w-2.5" aria-hidden="true" />
      {text}
    </span>
  );
}

/**
 * Downloads for a website: a brochure, a catalogue, a price list, a form. Each file has an icon for its kind, its
 * kind and size, and a download link a screen reader hears as "Download: Catalogue, PDF". Only http(s) and site paths
 * are linked. An item of kind 'link' opens in a new tab ("Open: Catalogue"); items can carry a thumbnail, a
 * restricted badge and a group heading, and `layout="cards"` shows them as cards with a cover. Mirrors
 * next-boilerplate's dynamic_page Downloads block.
 */
export function Downloads({ title, subtitle, files, labels, layout = 'list', columns = 3, className }: DownloadsProps) {
  const list = files.filter((f) => f.title?.trim() && isSafe(f.href));
  if (list.length === 0) return null;
  const l: DownloadsLabels = { download: 'Download', open: 'Open', opensInNewTab: 'Opens in a new tab', link: 'Link', ...labels };
  const groups = groupDownloads(list);
  const grouped = groups.some((g) => g.group);
  const cards = layout === 'cards';
  const ulClass = cards ? cn('grid gap-4', CARD_COLUMNS[columns]) : 'grid gap-3 @xl:grid-cols-2';
  const width = cards ? 'max-w-6xl' : 'max-w-4xl';
  const Heading = title ? 'h3' : 'h2';

  const renderItem = (f: DownloadFile, i: number) => {
    const isLink = f.kind === 'link';
    const kind = isLink ? '' : fileKind(f.href);
    const chip = isLink ? l.link.toUpperCase() : kind.toUpperCase();
    const meta = (isLink ? [l.opensInNewTab, f.description] : [kind.toUpperCase(), f.size, f.description]).filter(Boolean).join(' · ');
    const thumb = isSafe(f.thumbnail) ? f.thumbnail!.trim() : '';
    const srText = isLink ? `${l.open}: ${f.title}` : `${l.download}: ${f.title}${kind ? `, ${kind.toUpperCase()}` : ''}`;
    const linkProps = { href: f.href, target: '_blank', rel: 'noopener noreferrer', ...(isLink ? {} : { download: true }) };
    const typeIcon = isLink ? faLink : (ICON[kind] ?? faFile);
    const actionIcon = isLink ? faArrowUpRightFromSquare : faDownload;

    if (cards) {
      return (
        <li key={i}>
          <a {...linkProps} aria-label={srText}
            className={cn('group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-surface-raised hover:border-primary', FOCUS)}>
            <span className="relative block aspect-video bg-surface-overlay">
              {thumb
                ? <img src={thumb} alt={f.thumbnailAlt ?? ''} className="h-full w-full object-cover" />
                : <span className="flex h-full w-full items-center justify-center text-text-secondary"><FontAwesomeIcon icon={typeIcon} className="h-12 w-12" aria-hidden="true" /></span>}
              {chip && (
                <span className={cn('absolute bottom-3 left-3 rounded-md px-2 py-0.5 text-[11px] font-bold tracking-wide shadow-sm',
                  isLink ? 'bg-secondary-subtle text-secondary' : 'bg-surface-base text-text-primary')}>{chip}</span>
              )}
            </span>
            <span className="flex flex-1 items-start gap-3 p-4">
              <span className="min-w-0 flex-1">
                <span className="block font-semibold [overflow-wrap:anywhere]">{f.title}</span>
                {meta && <span className="block text-xs text-text-secondary">{meta}</span>}
                {f.badge && <Badge text={f.badge} />}
              </span>
              <FontAwesomeIcon icon={actionIcon} className="mt-1 h-4 w-4 shrink-0 text-text-secondary group-hover:text-primary" aria-hidden="true" />
            </span>
          </a>
        </li>
      );
    }

    return (
      <li key={i} className="flex items-center gap-4 rounded-xl border border-border bg-surface-raised p-4">
        {thumb
          ? <img src={thumb} alt={f.thumbnailAlt ?? ''} className="aspect-[16/10] w-18 shrink-0 rounded-md border border-border object-cover" />
          : (
            <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-lg', isLink ? 'bg-secondary-subtle text-secondary' : 'bg-primary-subtle text-primary')}>
              <FontAwesomeIcon icon={typeIcon} className="h-5 w-5" aria-hidden="true" />
            </span>
          )}
        <div className="min-w-0 flex-1">
          <p className="font-semibold [overflow-wrap:anywhere]">{f.title}</p>
          <p className="text-xs text-text-secondary">{meta}</p>
          {f.badge && <Badge text={f.badge} />}
        </div>
        <a {...linkProps}
          className={cn('inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-semibold hover:border-primary hover:text-primary', FOCUS)}>
          <FontAwesomeIcon icon={actionIcon} className="h-3.5 w-3.5" aria-hidden="true" />
          {isLink ? l.open : l.download}<span className="sr-only">: {isLink ? f.title : `${f.title}${kind ? `, ${kind.toUpperCase()}` : ''}`}</span>
        </a>
      </li>
    );
  };

  return (
    <section className={cn('@container w-full text-text-primary', className)}>
      {(title || subtitle) && (
        <div className="mx-auto mb-10 max-w-2xl text-center">
          {title && <h2 className="text-3xl font-bold">{title}</h2>}
          {subtitle && <p className="mt-3 text-text-secondary">{subtitle}</p>}
        </div>
      )}
      {grouped ? (
        <div className={cn('mx-auto space-y-8', width)}>
          {groups.map((g, gi) => (
            <div key={gi}>
              {g.group && <Heading className="mb-3 text-xs font-bold uppercase tracking-wider text-text-secondary">{g.group}</Heading>}
              <ul className={ulClass}>{g.files.map(renderItem)}</ul>
            </div>
          ))}
        </div>
      ) : (
        <ul className={cn('mx-auto', width, ulClass)}>{list.map(renderItem)}</ul>
      )}
    </section>
  );
}

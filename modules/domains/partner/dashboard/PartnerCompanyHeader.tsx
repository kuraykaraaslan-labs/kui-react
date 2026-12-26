'use client';
import type React from 'react';
import { useId, useState } from 'react';
import { cn } from '@/libs/utils/cn';
import { Badge } from '@/modules/ui/Badge';
import { Button } from '@/modules/ui/Button';
import { FileInput } from '@/modules/ui/FileInput';
import { PartnerStatusBadge } from '../membership/PartnerStatusBadge';
import type { PartnerCompany, PartnerMembershipStatus } from '../types';

export type PartnerCompanyHeaderMessages = {
  addLogo: string;
  changeLogo: string;
  logo: string;
  logoHint: string;
  save: string;
  saving: string;
  remove: string;
};

export const DEFAULT_PARTNER_COMPANY_HEADER_MESSAGES: PartnerCompanyHeaderMessages = {
  addLogo: 'Add your logo',
  changeLogo: 'Change logo',
  logo: 'Company logo',
  logoHint: 'JPEG, PNG or WebP, up to 5 MB. A wide logo on a transparent or white background looks best.',
  save: 'Save logo',
  saving: 'Saving…',
  remove: 'Remove logo',
};

/** SVG is left out on purpose: it can carry scripts. */
const LOGO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const LOGO_MAX_BYTES = 5 * 1024 * 1024;

type PartnerCompanyHeaderProps = {
  company: PartnerCompany;
  /** Saves the picked picture. Without it the logo cannot be changed (a member who is not the partner admin). */
  onLogoSave?: (file: File) => void | Promise<void>;
  onLogoRemove?: () => void | Promise<void>;
  /** At the end of the head, e.g. a link to the partner portal. */
  action?: React.ReactNode;
  statusLabels?: Partial<Record<PartnerMembershipStatus, string>>;
  messages?: Partial<PartnerCompanyHeaderMessages>;
  className?: string;
} & Omit<React.HTMLAttributes<HTMLElement>, 'children'>;

/** "https://www.example.com/x" → "www.example.com"; '' when it is not a web address. */
function websiteHost(website: string | undefined): string {
  if (!website) return '';
  try {
    const url = new URL(website);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.host : '';
  } catch {
    return '';
  }
}

/** Who the partner is: logo (or initial), name, type, status, country and website; the partner admin changes the logo. */
export function PartnerCompanyHeader({
  company,
  onLogoSave,
  onLogoRemove,
  action,
  statusLabels,
  messages,
  className,
  ...rest
}: PartnerCompanyHeaderProps) {
  const m = { ...DEFAULT_PARTNER_COMPANY_HEADER_MESSAGES, ...messages };
  const uid = useId();
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const host = websiteHost(company.website);

  async function run(job: () => void | Promise<void>) {
    setBusy(true);
    try {
      await job();
      setOpen(false);
      setFile(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-label={company.name} className={cn('rounded-xl border border-border bg-surface-raised p-5 space-y-4', className)} {...rest}>
      <div className="flex flex-wrap items-center gap-5">
        {company.logo ? (
          // Logos are drawn for white paper: the plate stays white in dark mode.
          <span className="flex h-18 w-36 shrink-0 items-center justify-center rounded-lg border border-border bg-white p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={company.logo} alt={company.name} className="max-h-full max-w-full object-contain" />
          </span>
        ) : (
          <span
            aria-hidden="true"
            className="flex h-18 w-18 shrink-0 items-center justify-center rounded-lg bg-primary-subtle text-2xl font-semibold text-primary"
          >
            {company.name.trim().charAt(0).toUpperCase()}
          </span>
        )}
        <div className="min-w-0 flex-1 space-y-1.5">
          <p className="text-xl font-semibold text-text-primary">{company.name}</p>
          <p className="flex flex-wrap items-center gap-2">
            {company.typeLabel && <Badge variant="primary">{company.typeLabel}</Badge>}
            <PartnerStatusBadge status={company.status} labels={statusLabels} />
          </p>
          {(company.country || host) && (
            <p className="text-xs text-text-secondary">
              {company.country}
              {company.country && host && ' · '}
              {host && (
                <a
                  href={company.website}
                  rel="noopener"
                  className="rounded text-primary underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                >
                  {host}
                </a>
              )}
            </p>
          )}
        </div>
        {action}
      </div>
      {onLogoSave && (
        <div className="space-y-4">
          <Button variant="outline" size="sm" aria-expanded={open} aria-controls={open ? `${uid}-logo` : undefined} onClick={() => setOpen((o) => !o)}>
            {company.logo ? m.changeLogo : m.addLogo}
          </Button>
          {open && (
            <div id={`${uid}-logo`} className="space-y-3">
              <FileInput
                id={`${uid}-file`}
                label={m.logo}
                hint={m.logoHint}
                accept={LOGO_TYPES.join(',')}
                allowedTypes={LOGO_TYPES}
                maxSizeBytes={LOGO_MAX_BYTES}
                disabled={busy}
                onFiles={(files) => setFile(files[0] ?? null)}
              />
              <div className="flex flex-wrap gap-2">
                <Button variant="primary" size="sm" disabled={!file || busy} loading={busy} onClick={() => file && run(() => onLogoSave(file))}>
                  {busy ? m.saving : m.save}
                </Button>
                {company.logo && onLogoRemove && (
                  <Button variant="outline" size="sm" disabled={busy} onClick={() => run(onLogoRemove)}>
                    {m.remove}
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

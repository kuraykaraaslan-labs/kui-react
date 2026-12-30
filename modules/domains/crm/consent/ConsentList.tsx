'use client';
import { useState } from 'react';
import type React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircleCheck, faCircleMinus, faCircleXmark, faEnvelope, faMessage, faPhone } from '@fortawesome/free-solid-svg-icons';
import { faWhatsapp } from '@fortawesome/free-brands-svg-icons';
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { cn } from '@/libs/utils/cn';
import { Badge } from '@/modules/ui/Badge';
import { Button } from '@/modules/ui/Button';
import { ConfirmDialog } from '@/modules/ui/ConfirmDialog';
import { DataTable } from '@/modules/ui/Table/DataTable';
import type { Column, DataTableFilterField } from '@/modules/ui/Table/types';
import { fillCrmText, formatCrmDateTime, toCrmDate } from '../format';
import { CRM_CONSENT_CHANNELS, CRM_CONSENT_PURPOSES, consentState } from './consent';
import type { CrmConsentChannel, CrmConsentPurpose, CrmConsentRow, CrmConsentSource } from '../types';

export type ConsentListMessages = {
  title: string;
  current: string;
  history: string;
  email: string;
  sms: string;
  call: string;
  whatsapp: string;
  marketing: string;
  service: string;
  /** `{channel}`, `{purpose}` */
  stateLabel: string;
  yes: string;
  no: string;
  never: string;
  /** `{date}`, `{source}` */
  since: string;
  form: string;
  checkout: string;
  newsletter: string;
  staff: string;
  import: string;
  unsubscribe: string;
  platform: string;
  at: string;
  channel: string;
  purpose: string;
  answer: string;
  source: string;
  text: string;
  by: string;
  iys: string;
  iysReady: string;
  recordYes: string;
  recordNo: string;
  /** `{answer}`, `{channel}`, `{purpose}` */
  recordTitle: string;
  recordMessage: string;
  recordInput: string;
  record: string;
  cancel: string;
  exportProof: string;
  empty: string;
};

export const DEFAULT_CONSENT_LIST_MESSAGES: ConsentListMessages = {
  title: 'Consent',
  current: 'Current state',
  history: 'Ledger',
  email: 'E-mail',
  sms: 'SMS',
  call: 'Phone call',
  whatsapp: 'WhatsApp',
  marketing: 'Marketing',
  service: 'Service',
  stateLabel: '{purpose} by {channel}',
  yes: 'Yes',
  no: 'No',
  never: 'Never asked',
  since: 'Since {date} · {source}',
  form: 'Form',
  checkout: 'Checkout',
  newsletter: 'Newsletter',
  staff: 'Staff',
  import: 'Import',
  unsubscribe: 'Unsubscribe link',
  platform: 'Mailing platform',
  at: 'Time',
  channel: 'Channel',
  purpose: 'Purpose',
  answer: 'Answer',
  source: 'Source',
  text: 'Text shown',
  by: 'Page or staff',
  iys: 'İYS',
  iysReady: 'Fit for İYS',
  recordYes: 'Record yes',
  recordNo: 'Record no',
  recordTitle: 'Record “{answer}” for {purpose} by {channel}',
  recordMessage: 'A new row is added to the ledger; earlier rows stay as proof.',
  recordInput: 'How the person said it (call, letter, in person)',
  record: 'Record',
  cancel: 'Cancel',
  exportProof: 'Export proof',
  empty: 'No consent recorded yet.',
};

const CHANNEL_ICON: Record<CrmConsentChannel, IconDefinition> = { email: faEnvelope, sms: faMessage, call: faPhone, whatsapp: faWhatsapp };

type Row = CrmConsentRow & Record<string, unknown>;

export type ConsentListProps = {
  /** The person's ledger rows (append-only), any order. */
  rows: CrmConsentRow[];
  channels?: CrmConsentChannel[];
  purposes?: CrmConsentPurpose[];
  /**
   * Staff records a yes or no heard outside the site; asked in the ConfirmDialog with the required "how" text. A
   * rejected promise keeps the dialog open with the error.
   */
  onRecord?: (entry: { channel: CrmConsentChannel; purpose: CrmConsentPurpose; granted: boolean; note: string }) => void | Promise<void>;
  /** "Export proof" (the person's history as a file). */
  onExport?: () => void;
  /** Shows the İYS column (Turkish commercial messages). */
  showIys?: boolean;
  locale?: string;
  timeZone?: string;
  hideTitle?: boolean;
  messages?: Partial<ConsentListMessages>;
  className?: string;
} & Omit<React.HTMLAttributes<HTMLElement>, 'children'>;

/**
 * ConsentList — a person's consent per channel (e-mail, SMS, call, WhatsApp) and purpose (marketing, service) as the
 * latest row of the append-only ledger, and the ledger itself in a DataTable (time, answer, source, the text shown,
 * page or staff, İYS). Staff can record a yes or no with how it was given; nothing is ever edited or deleted.
 */
export function ConsentList({
  rows,
  channels = CRM_CONSENT_CHANNELS,
  purposes = CRM_CONSENT_PURPOSES,
  onRecord,
  onExport,
  showIys = false,
  locale = 'en-US',
  timeZone,
  hideTitle = false,
  messages,
  className,
  ...rest
}: ConsentListProps) {
  const m = { ...DEFAULT_CONSENT_LIST_MESSAGES, ...messages };
  const [asking, setAsking] = useState<{ channel: CrmConsentChannel; purpose: CrmConsentPurpose; granted: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const states = consentState(rows, channels, purposes);
  const sourceLabel = (s: CrmConsentSource) => m[s];

  async function record(note: string) {
    if (!asking || !onRecord) return;
    setBusy(true);
    setError(undefined);
    try {
      await onRecord({ ...asking, note });
      setAsking(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  const columns: Column<Row>[] = [
    {
      key: 'at',
      header: m.at,
      sortable: true,
      searchable: false,
      sortValue: (r) => toCrmDate(r.at)?.getTime() ?? null,
      render: (r) => <time dateTime={r.at} className="text-sm tabular-nums text-text-primary">{formatCrmDateTime(r.at, locale, timeZone)}</time>,
    },
    {
      key: 'channel',
      header: m.channel,
      sortable: true,
      searchValue: (r) => m[r.channel],
      render: (r) => (
        <span className="inline-flex items-center gap-1.5 text-sm text-text-primary">
          <FontAwesomeIcon icon={CHANNEL_ICON[r.channel]} className="h-3 w-3 text-text-secondary" aria-hidden="true" />
          {m[r.channel]}
        </span>
      ),
    },
    { key: 'purpose', header: m.purpose, sortable: true, searchValue: (r) => m[r.purpose], render: (r) => m[r.purpose] },
    {
      key: 'granted',
      header: m.answer,
      sortable: true,
      searchValue: (r) => (r.granted ? m.yes : m.no),
      sortValue: (r) => (r.granted ? 1 : 0),
      render: (r) => <Badge variant={r.granted ? 'success' : 'neutral'} size="sm">{r.granted ? m.yes : m.no}</Badge>,
    },
    { key: 'source', header: m.source, sortable: true, searchValue: (r) => sourceLabel(r.source), render: (r) => sourceLabel(r.source) },
    {
      key: 'text',
      header: m.text,
      hideBelow: 'md',
      render: (r) => <span className="line-clamp-2 text-xs text-text-secondary">{r.text}{r.language ? ` (${r.language})` : ''}</span>,
    },
    { key: 'by', header: m.by, hideBelow: 'lg', render: (r) => <span className="text-xs text-text-secondary">{r.by}</span> },
  ];
  if (showIys) {
    columns.push({
      key: 'iysReady',
      header: m.iys,
      sortable: true,
      searchable: false,
      sortValue: (r) => (r.iysReady ? 1 : 0),
      render: (r) => (r.iysReady ? <Badge variant="info" size="sm">{m.iysReady}</Badge> : null),
    });
  }

  const filterFields: DataTableFilterField<Row>[] = [
    { id: 'channel', label: m.channel, type: 'select', options: channels.map((c) => ({ value: c, label: m[c] })) },
    { id: 'purpose', label: m.purpose, type: 'select', options: purposes.map((p) => ({ value: p, label: m[p] })) },
    {
      id: 'granted',
      label: m.answer,
      type: 'select',
      options: [{ value: 'yes', label: m.yes }, { value: 'no', label: m.no }],
      match: (r, v) => !v || (v === 'yes') === r.granted,
    },
    {
      id: 'source',
      label: m.source,
      type: 'select',
      options: Array.from(new Set(rows.map((r) => r.source))).map((s) => ({ value: s, label: sourceLabel(s) })),
    },
  ];

  return (
    <section aria-label={m.title} className={cn('crm-consent-list space-y-4', className)} {...rest}>
      {(!hideTitle || onExport) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {!hideTitle ? <h3 className="text-base font-semibold text-text-primary">{m.title}</h3> : <span />}
          {onExport && <Button variant="outline" size="sm" onClick={onExport}>{m.exportProof}</Button>}
        </div>
      )}

      <div>
        <h4 className="mb-2 text-sm font-medium text-text-secondary">{m.current}</h4>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3" data-part="states">
          {states.map(({ channel, purpose, latest }) => {
            const label = fillCrmText(m.stateLabel, { channel: m[channel].toLowerCase(), purpose: m[purpose] });
            const state = latest ? (latest.granted ? 'yes' : 'no') : 'never';
            return (
              <li
                key={`${channel}-${purpose}`}
                className="rounded-lg border border-border bg-surface-raised p-3 space-y-2"
                data-channel={channel}
                data-purpose={purpose}
                data-state={state}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-sm font-medium text-text-primary">
                    <FontAwesomeIcon icon={CHANNEL_ICON[channel]} className="h-3.5 w-3.5 text-text-secondary" aria-hidden="true" />
                    {label}
                  </span>
                  <Badge variant={state === 'yes' ? 'success' : 'neutral'} size="md" className="gap-1">
                    <FontAwesomeIcon icon={state === 'yes' ? faCircleCheck : state === 'no' ? faCircleXmark : faCircleMinus} className="h-3 w-3" aria-hidden="true" />
                    {state === 'yes' ? m.yes : state === 'no' ? m.no : m.never}
                  </Badge>
                </div>
                {latest && (
                  <p className="text-xs text-text-secondary">
                    {fillCrmText(m.since, { date: formatCrmDateTime(latest.at, locale, timeZone), source: sourceLabel(latest.source) })}
                  </p>
                )}
                {onRecord && (
                  <Button
                    variant="ghost"
                    size="xs"
                    onClick={() => setAsking({ channel, purpose, granted: state !== 'yes' })}
                    aria-label={`${state === 'yes' ? m.recordNo : m.recordYes}: ${label}`}
                  >
                    {state === 'yes' ? m.recordNo : m.recordYes}
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      <DataTable<Row>
        mode="paginated"
        title={m.history}
        columns={columns}
        rows={rows as Row[]}
        rowId={(r) => r.id}
        searchable
        filterFields={filterFields}
        defaultSort={[{ key: 'at', dir: 'desc' }]}
        emptyMessage={m.empty}
        pageSize={10}
      />

      <ConfirmDialog
        open={asking !== null}
        title={asking ? fillCrmText(m.recordTitle, { answer: asking.granted ? m.yes : m.no, channel: m[asking.channel].toLowerCase(), purpose: m[asking.purpose] }) : ''}
        message={m.recordMessage}
        tone={asking && !asking.granted ? 'warning' : 'default'}
        input={{ kind: 'textarea', label: m.recordInput, required: true, minLength: 3 }}
        confirmLabel={m.record}
        cancelLabel={m.cancel}
        busy={busy}
        error={error}
        onConfirm={({ value }) => void record(value)}
        onCancel={() => { setAsking(null); setError(undefined); }}
      />
    </section>
  );
}

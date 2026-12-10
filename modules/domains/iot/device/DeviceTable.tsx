'use client';
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { cn } from '@/libs/utils/cn';
import { DataTable } from '@/modules/ui/Table/DataTable';
import type { Column, DataTableFilterField } from '@/modules/ui/Table/types';
import { LIST_PAGE_SIZES } from '../api/list-table';
import { useIotText } from '../api/IotAdapterProvider';
import { formatRelative } from '../format';
import type { DeviceOnlineState, DeviceRegistryStatus } from '../types/device';
import type { IotMessagesInput } from '../messages';
import { DeviceAddress } from './DeviceAddress';
import { DeviceConnectionBadge } from './DeviceConnectionBadge';
import { DeviceOnlineDot } from './DeviceOnlineDot';

/**
 * DeviceTable — the body of a dashboard's device table (`iot.device-table`, phase 07 §7.1; NB `iot.device_table`): the rows
 * a host delivers (no fetching here), an online dot with "last seen" and a stale threshold computed from `lastSeenAt`,
 * optional telemetry key columns (unit, decimals) merged by row id, and a row click (keyboard too) the host turns into an
 * action (narrow a board, open the device). Loading, error and empty states; columns drop below `md` so it fits 360 px.
 *
 * `variant="full"` (default): a full list on the DataTable's own toolbar, in the browser (the rows are the host's): search (name,
 * label, profile, type), the Filters panel (connection, profile), sortable columns (the key columns too), rows per page and paging.
 *
 * `variant="plain"`: the look of a dashboard's standard table card (WidgetKit `DataTableView`, `data.table`): no toolbar and no
 * pager, every row in a region that scrolls inside the card under a sticky header (12 px secondary text on a subtle band), 36 px
 * rows split by hairlines, 13 px text, a light row hover. Header sorting, the connection column, key columns, the row click and the
 * loading and error states stay; no rows draw the faded header under a "no data" pill, as the table card does.
 */
export type DeviceTableRow = {
  id: string;
  deviceId?: string;
  name: string;
  label?: string | null;
  type?: string | null;
  profile?: string | null;
  status?: DeviceRegistryStatus;
  state?: DeviceOnlineState;
  online?: boolean | null;
  lastSeenAt?: string | number | Date | null;
  /**
   * False when the row carries no connection field at all (a source of values, not of devices): its connection is not known, which is
   * never "never connected" (run 3 notes 13 and 75).
   */
  connectionKnown?: boolean;
  /** The client address of the newest connect (iot-device 03 §3.6), for the `address` column. */
  remoteIp?: string | null;
  /** Latest telemetry values by key (from a latest-values source), shown in `keyColumns`. */
  values?: Record<string, unknown>;
  [extra: string]: unknown;
};

export type DeviceTableKeyColumn = { key: string; label?: string; unit?: string; decimals?: number };

export type DeviceTableColumnId = 'name' | 'connection' | 'profile' | 'type' | 'lastSeen' | 'address';

export type DeviceTableProps = {
  rows: readonly DeviceTableRow[];
  columns?: readonly DeviceTableColumnId[];
  keyColumns?: readonly DeviceTableKeyColumn[];
  /** An online device with no data for longer than this shows as stale. */
  staleAfterSeconds?: number;
  onRowClick?: (row: DeviceTableRow) => void;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  emptyText?: string;
  /** Refresh relative times every this many ms (default 30 s; 0 = never). */
  tickMs?: number;
  locale?: string;
  now?: number;
  messages?: IotMessagesInput;
  /** `full` (default): toolbar (search, filters, rows per page) and paging. `plain`: the dashboard table card's look, no toolbar or pager. */
  variant?: DeviceTableVariant;
  className?: string;
};

export type DeviceTableVariant = 'full' | 'plain';

// The plain variant's look, kept in step with WidgetKit's table model (`views/table-logic.ts`, density `normal`, grid lines `rows`).
const BAND = 'color-mix(in srgb, var(--text-primary) 5%, transparent)';
const PLAIN_HEAD_STYLE: CSSProperties = { backgroundColor: 'var(--surface-raised)', backgroundImage: `linear-gradient(${BAND}, ${BAND})` };
const PLAIN_HEAD = 'sticky top-0 z-10 h-8 whitespace-nowrap px-2 text-xs font-medium text-text-secondary first:rounded-l-md last:rounded-r-md';
const PLAIN_CELL = 'h-9 border-b border-border px-2 py-0.5';
const PLAIN_ROW = 'group/row [&:last-child>td]:border-b-0 hover:bg-[color-mix(in_srgb,var(--text-primary)_4%,transparent)]';
const PLAIN_ROW_CLICKABLE = 'cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-border-focus';

const DEFAULT_COLUMNS: readonly DeviceTableColumnId[] = ['name', 'connection', 'profile', 'lastSeen'];

function stateOf(row: DeviceTableRow): DeviceOnlineState {
  if (row.state) return row.state;
  if (row.online === null || row.online === undefined) return 'LAST_SEEN';
  return row.online ? 'ONLINE' : 'OFFLINE';
}

export function formatKeyValue(v: unknown, col: DeviceTableKeyColumn, locale?: string): string {
  if (v === null || v === undefined || v === '') return '—';
  if (typeof v === 'number') {
    const text = col.decimals !== undefined
      ? new Intl.NumberFormat(locale, { minimumFractionDigits: col.decimals, maximumFractionDigits: col.decimals }).format(v)
      : new Intl.NumberFormat(locale).format(v);
    return col.unit ? `${text} ${col.unit}` : text;
  }
  if (typeof v === 'boolean') return v ? '1' : '0';
  return typeof v === 'string' ? v : JSON.stringify(v);
}

export function DeviceTable({
  rows, columns = DEFAULT_COLUMNS, keyColumns = [], staleAfterSeconds, onRowClick, loading = false, error, onRetry, emptyText,
  tickMs = 30_000, locale, now, messages, variant = 'full', className,
}: DeviceTableProps) {
  const { m, locale: lang } = useIotText(messages, locale);
  // a tick re-renders the relative times; the value itself is not read
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!tickMs || now !== undefined) return;
    const id = setInterval(() => setTick((t) => t + 1), tickMs);
    return () => clearInterval(id);
  }, [tickMs, now]);
  const at = now;

  const defs: Record<DeviceTableColumnId, Column<DeviceTableRow>> = {
    name: {
      key: 'name',
      header: m.devices.name,
      sortable: true,
      searchValue: (r) => `${r.name} ${r.label ?? ''}`,
      render: (r) => (
        <span className="flex min-w-0 flex-col">
          <span className="truncate font-medium">{r.name}</span>
          {r.label && <span className="truncate text-xs text-text-secondary">{r.label}</span>}
        </span>
      ),
    },
    connection: {
      key: 'connection',
      header: m.devices.connection,
      sortable: true,
      searchable: false,
      sortValue: (r) => ({ ONLINE: 0, LAST_SEEN: 1, OFFLINE: 2 } as Record<string, number>)[stateOf(r)] ?? 3,
      render: (r) => (r.connectionKnown === false
        ? <span className="text-xs text-text-secondary" title={m.device.connectionUnknownHint} data-state="UNKNOWN">{m.device.connectionUnknown}</span>
        : r.status && r.status !== 'ACTIVE'
        ? <DeviceConnectionBadge online={r.online ?? null} status={r.status} size="sm" locale={lang} messages={messages} />
        : <DeviceOnlineDot state={stateOf(r)} lastSeenAt={r.lastSeenAt} staleAfterSeconds={staleAfterSeconds} locale={lang} now={at} messages={messages} />),
    },
    profile: { key: 'profile', header: m.devices.profile, sortable: true, hideBelow: 'md', render: (r) => r.profile ?? '—' },
    type: { key: 'type', header: m.device.type, sortable: true, hideBelow: 'lg', render: (r) => r.type ?? '—' },
    lastSeen: {
      key: 'lastSeen',
      header: m.devices.lastSeen,
      hideBelow: 'sm',
      sortable: true,
      searchable: false,
      sortValue: (r) => (r.lastSeenAt ? new Date(r.lastSeenAt).getTime() : null),
      render: (r) => <span className="text-xs text-text-secondary">{r.connectionKnown === false ? '—' : formatRelative(r.lastSeenAt, { locale: lang, now: at })}</span>,
    },
    address: { key: 'address', header: m.devices.address, sortable: true, searchValue: (r) => r.remoteIp ?? '', sortValue: (r) => r.remoteIp ?? null, hideBelow: 'md', render: (r) => <DeviceAddress ip={r.remoteIp} compact locale={lang} messages={messages} /> },
  };

  const cols: Column<DeviceTableRow>[] = [
    ...columns.map((id) => defs[id]).filter(Boolean),
    ...keyColumns.map((kc): Column<DeviceTableRow> => ({
      key: `value:${kc.key}`,
      header: kc.label ?? kc.key,
      align: 'right',
      sortable: true,
      searchable: false,
      sortValue: (r) => {
        const v = r.values?.[kc.key] ?? r[kc.key];
        return typeof v === 'number' || typeof v === 'string' ? v : v === null || v === undefined ? null : String(v);
      },
      render: (r) => <span className="tabular-nums">{formatKeyValue(r.values?.[kc.key] ?? r[kc.key], kc, lang)}</span>,
    })),
  ];

  const profiles = useMemo(() => [...new Set(rows.map((r) => r.profile).filter((p): p is string => !!p))].sort(), [rows]);
  const filterFields = useMemo((): DataTableFilterField<DeviceTableRow>[] => [
    {
      id: 'connection', label: m.devices.connection, type: 'checkboxes',
      options: [{ value: 'ONLINE', label: m.device.online }, { value: 'OFFLINE', label: m.device.offline }, { value: 'LAST_SEEN', label: m.devices.lastSeenOnly }],
      match: (r, v) => !Array.isArray(v) || !v.length || (v as string[]).includes(stateOf(r)),
    },
    ...(profiles.length > 1 ? [{ id: 'profile', label: m.devices.profile, type: 'checkboxes' as const, options: profiles.map((p) => ({ value: p, label: p })) }] : []),
  ], [m, profiles]);

  const state = error ? 'error' as const : loading && !rows.length ? 'loading' as const : undefined;

  if (variant === 'plain') {
    const plainCols = cols.map((c): Column<DeviceTableRow> => ({
      ...c,
      thClass: PLAIN_HEAD,
      thStyle: PLAIN_HEAD_STYLE,
      tdClass: PLAIN_CELL,
    }));
    const table = (empty: boolean) => (
      <DataTable<DeviceTableRow>
        mode="static"
        unstyled
        searchable={false}
        className="flex min-h-0 flex-1 flex-col"
        scrollClassName="min-h-0 flex-1 overflow-auto"
        tableClassName="border-separate border-spacing-0 text-[13px] text-text-primary"
        caption={m.deviceTable.caption}
        columns={plainCols}
        rows={empty ? [] : rows as DeviceTableRow[]}
        rowId={(r) => r.id}
        onRowClick={onRowClick && !empty ? (r) => onRowClick(r) : undefined}
        rowClassName={() => cn(PLAIN_ROW, onRowClick && PLAIN_ROW_CLICKABLE)}
        state={empty ? 'ready' : state}
        errorMessage={error || undefined}
        onRetry={onRetry}
        emptyMessage={emptyText ?? m.deviceTable.empty}
        messages={{ loading: m.common.loading, retry: m.common.retry }}
        keyboardNavigation={!!onRowClick && !empty}
      />
    );
    return (
      <div className={cn('flex h-full min-h-0 flex-col', className)} data-variant="plain">
        {!state && rows.length === 0 ? (
          // The table card's empty look: the headers faded under a pill.
          <div className="relative flex h-full min-h-16 flex-col">
            <div aria-hidden="true" inert className="pointer-events-none flex h-full min-h-0 flex-1 select-none flex-col opacity-40">{table(true)}</div>
            <div className="absolute inset-0 flex items-center justify-center p-2">
              <p className="rounded-full border border-border bg-surface-raised px-3 py-1 text-center text-xs text-text-secondary shadow-sm">
                {emptyText ?? m.deviceTable.empty}
              </p>
            </div>
          </div>
        ) : table(false)}
      </div>
    );
  }

  return (
    <DataTable<DeviceTableRow>
      mode="paginated"
      variant="plain"
      bordered={false}
      className={className}
      caption={m.deviceTable.caption}
      columns={cols}
      rows={rows as DeviceTableRow[]}
      rowId={(r) => r.id}
      onRowClick={onRowClick ? (r) => onRowClick(r) : undefined}
      state={state}
      errorMessage={error || undefined}
      onRetry={onRetry}
      emptyMessage={emptyText ?? m.deviceTable.empty}
      messages={{ loading: m.common.loading, retry: m.common.retry }}
      density="compact"
      searchPlaceholder={m.deviceTable.search}
      filterFields={filterFields}
      pageSize={10}
      pageSizeOptions={LIST_PAGE_SIZES}
      keyboardNavigation
    />
  );
}

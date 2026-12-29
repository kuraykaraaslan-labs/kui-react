'use client';
import { useEffect, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faLock, faPen, faPlus, faTrash } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { Button } from '@/modules/ui/Button';
import { DataTable } from '@/modules/ui/Table/DataTable';
import type { Column, DataTableFilterField } from '@/modules/ui/Table/types';
import { LIST_PAGE_SIZES } from '../api/list-table';
import { confirmDialog } from '@/modules/ui/ConfirmDialog';
import { TabGroup } from '@/modules/ui/TabGroup';
import { useIotText } from '../api/IotAdapterProvider';
import { fill, formatDateTime, formatRelative } from '../format';
import { ATTRIBUTE_SCOPES, DESIRED_REPORTED_STATES, type AttributeEntry, type AttributeScope } from '../types/device';
import type { IotMessagesInput } from '../messages';
import { DesiredReportedBadge } from './DesiredReportedBadge';
import { valueToText } from './attribute-values';
import { AttributeAddDrawer, type AttributeAddMode, type AttributeWriteScope } from './AttributeAddDrawer';

export { ATTRIBUTE_KEY, SHARED_KEY_MAX, MAX_VALUE_DEPTH, attributeKeyProblem, jsonDepth, parseValue, valueToText } from './attribute-values';

/**
 * DeviceAttributeTable — a device's attributes in three scope tabs: Server (platform-only), Shared (sent to the device, with
 * the desired/reported sync badge per key when the host sends one) and Client (reported by the device, read-only). Server and
 * Shared values are added, edited and deleted when `canWrite`; a secret key is write-only and never shown.
 *
 * "Add attribute" and a row's pencil open `AttributeAddDrawer` (NB, owner 2026-12-14): a side drawer with the scope (preselected from the
 * open tab) and three ways to add, Single, Multiple (rows of key and value) and From JSON (a pasted object); the pencil opens it in Single
 * mode with the key read only. All keys of one save go in ONE request through `onSaveMany(scope, values)`; a host that gives only the
 * one-key `onSave` gets Single mode only. After a save to the other scope its tab is opened.
 *
 * Each scope is a full list on the DataTable's own toolbar, in the browser (the host holds the scope's keys): search (key, value),
 * sortable key, sync and updated columns, the Shared tab's sync filter, rows per page and paging. The sync column and filter show only
 * when some key of the scope has a sync state; "Updated" carries the exact time as its title.
 *
 * A new key is checked in the drawer against the host's key rules (`attributeKeyProblem`) before any request, and a key the scope already
 * holds asks before its value is replaced (a shared one is sent to the device). A save that fails says why, or that it failed, in the
 * drawer (NB 41-ui-fixes/22 2.4, 4.3, 6.4, 6.6).
 */
export type DeviceAttributeTableProps = {
  entries: Partial<Record<AttributeScope, readonly AttributeEntry[]>>;
  loading?: Partial<Record<AttributeScope, boolean>>;
  errors?: Partial<Record<AttributeScope, string | null>>;
  canWrite?: boolean;
  /** Saves one key (the drawer then offers Single mode only). Prefer `onSaveMany`. */
  onSave?: (scope: Exclude<AttributeScope, 'CLIENT'>, key: string, value: unknown) => Promise<void>;
  /** Saves every key of one drawer save in one request (a map of key to value). Used over `onSave` when both are given. */
  onSaveMany?: (scope: Exclude<AttributeScope, 'CLIENT'>, values: Record<string, unknown>) => Promise<void>;
  onDelete?: (scope: Exclude<AttributeScope, 'CLIENT'>, key: string) => Promise<void>;
  /** Called when a scope tab is opened (load it lazily). */
  onScopeOpen?: (scope: AttributeScope) => void;
  onRetry?: (scope: AttributeScope) => void;
  /** A scope whose newest re-read failed while rows were shown: the rows stay, with this line above them (NB 41-ui-fixes/22 C3). */
  stale?: Partial<Record<AttributeScope, string | null>>;
  defaultScope?: AttributeScope;
  locale?: string;
  now?: number;
  messages?: IotMessagesInput;
  className?: string;
};

export function DeviceAttributeTable({
  entries, loading = {}, errors = {}, canWrite = false, onSave, onSaveMany, onDelete, onScopeOpen, onRetry, stale = {}, defaultScope = 'SERVER',
  locale, now, messages, className,
}: DeviceAttributeTableProps) {
  const { m } = useIotText(messages, locale);
  const [openScope, setOpenScope] = useState<AttributeScope>(defaultScope);
  const [drawer, setDrawer] = useState<{ open: boolean; scope: AttributeWriteScope; edit: AttributeEntry | null }>({ open: false, scope: 'SERVER', edit: null });
  // all keys in one request when the host can; a one-key host saves Single mode only
  const save = onSaveMany ?? (onSave ? (scope: AttributeWriteScope, values: Record<string, unknown>) => {
    const [key, value] = Object.entries(values)[0];
    return onSave(scope, key, value);
  } : undefined);
  const modes: readonly AttributeAddMode[] | undefined = onSaveMany ? undefined : ['single'];
  const writable = canWrite && !!save;
  const held = { SERVER: (entries.SERVER ?? []).map((e) => e.key), SHARED: (entries.SHARED ?? []).map((e) => e.key) };
  return (
    <div className={cn('space-y-3', className)}>
      <TabGroup
        label={m.detail.attributes}
        activeTab={openScope}
        onTabChange={(id) => setOpenScope(id as AttributeScope)}
        lazy
        tabs={ATTRIBUTE_SCOPES.map((scope) => ({
          id: scope,
          label: m.attribute[scope],
          badge: entries[scope] ? <span className="text-xs text-text-secondary">{entries[scope]!.length}</span> : undefined,
          content: (
            <ScopePanel
              scope={scope}
              rows={entries[scope] ?? []}
              loading={!!loading[scope]}
              error={errors[scope] ?? null}
              stale={stale[scope] ?? null}
              canWrite={writable && scope !== 'CLIENT'}
              onAdd={(s) => setDrawer({ open: true, scope: s, edit: null })}
              onEdit={(s, e) => setDrawer({ open: true, scope: s, edit: e })}
              onDelete={onDelete}
              onOpen={onScopeOpen}
              onRetry={onRetry}
              locale={locale}
              now={now}
              messages={messages}
            />
          ),
        }))}
      />
      {writable && save && (
        <AttributeAddDrawer
          open={drawer.open}
          scope={drawer.scope}
          edit={drawer.edit ? { key: drawer.edit.key, value: drawer.edit.value, secret: drawer.edit.secret } : null}
          held={held}
          modes={modes}
          onSave={async (scope, values) => {
            await save(scope, values);
            // the saved scope is the one shown afterwards
            setOpenScope(scope);
          }}
          onClose={() => setDrawer((d) => ({ ...d, open: false }))}
          messages={messages}
          locale={locale}
        />
      )}
    </div>
  );
}

function ScopePanel({ scope, rows, loading, error, stale, canWrite, onAdd, onEdit, onDelete, onOpen, onRetry, locale, now, messages }: {
  scope: AttributeScope;
  rows: readonly AttributeEntry[];
  loading: boolean;
  error: string | null;
  stale: string | null;
  canWrite: boolean;
  onAdd: (scope: AttributeWriteScope) => void;
  onEdit: (scope: AttributeWriteScope, entry: AttributeEntry) => void;
  onDelete?: DeviceAttributeTableProps['onDelete'];
  onOpen?: (scope: AttributeScope) => void;
  onRetry?: (scope: AttributeScope) => void;
  locale?: string;
  now?: number;
  messages?: IotMessagesInput;
}) {
  const { m, locale: lang, timeZone } = useIotText(messages, locale);
  const writable = scope === 'CLIENT' ? null : scope;

  // the tabs mount lazily, so mounting a panel is opening its scope (once)
  const openRef = useRef(onOpen);
  useEffect(() => { openRef.current?.(scope); }, [scope]);

  // the sync column and filter only when the host sends a sync state for some key of the scope
  const hasSync = scope === 'SHARED' && rows.some((r) => !!r.sync);
  const columns: Column<AttributeEntry>[] = [
    { key: 'key', header: m.attribute.key, sortable: true, render: (e) => <code className="break-all font-mono text-xs">{e.key}</code> },
    {
      key: 'value',
      header: m.attribute.value,
      // a secret is never searched by its value
      searchValue: (e) => (e.secret ? '' : valueToText(e.value)),
      render: (e) => (e.secret ? (
        <span className="inline-flex items-center gap-1 text-xs text-text-secondary">
          <FontAwesomeIcon icon={faLock} className="h-3 w-3" aria-hidden="true" />{m.attribute.secret}
        </span>
      ) : (
        <code className="block max-w-xs truncate font-mono text-xs sm:max-w-md" title={valueToText(e.value)}>{valueToText(e.value)}</code>
      )),
    },
    ...(hasSync ? [{
      key: 'sync',
      header: m.attribute.device,
      sortable: true,
      searchable: false,
      render: (e: AttributeEntry) => (e.sync ? <DesiredReportedBadge state={e.sync} reason={e.syncReason} messages={messages} /> : null),
    }] : []),
    {
      key: 'updated', header: m.attribute.updated, hideBelow: 'md', sortable: true, searchable: false, sortValue: (e) => (e.updatedAt ? new Date(e.updatedAt).getTime() : null),
      render: (e) => (
        <span className="text-xs text-text-secondary" title={e.updatedAt ? formatDateTime(e.updatedAt, { locale: lang, timeZone }) : undefined}>
          {formatRelative(e.updatedAt, { locale: lang, now })}
        </span>
      ),
    },
    ...(canWrite ? [{
      key: 'actions',
      header: <span className="sr-only">{m.attribute.actions}</span>,
      align: 'right' as const,
      searchable: false,
      render: (e: AttributeEntry) => (!writable ? null : (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="xs" iconOnly aria-label={`${m.attribute.edit} ${e.key}`} onClick={() => onEdit(writable, e)}>
            <FontAwesomeIcon icon={faPen} className="h-3 w-3" aria-hidden="true" />
          </Button>
          {onDelete && (
            <Button onClick={() => { void confirmDialog({ title: fill(m.attribute.deleteConfirm, { key: e.key }), tone: 'danger', confirmLabel: m.attribute.delete, cancelLabel: m.common.cancel }).then((ok) => { if (ok) void onDelete(writable, e.key); }); }} variant="ghost" size="xs" iconOnly aria-label={`${m.attribute.delete} ${e.key}`}>
                  <FontAwesomeIcon icon={faTrash} className="h-3 w-3" aria-hidden="true" />
                </Button>
          )}
        </div>
      )),
    }] : []),
  ];

  const filterFields: DataTableFilterField<AttributeEntry>[] = hasSync
    ? [{ id: 'sync', label: m.attribute.device, type: 'checkboxes', options: DESIRED_REPORTED_STATES.map((st) => ({ value: st, label: m.sync[st] })) }]
    : [];

  return (
    <div className="space-y-3 pt-3">
      <p className="text-xs text-text-secondary">
        {scope === 'CLIENT' ? m.attribute.clientReadOnly : scope === 'SHARED' ? m.attribute.sharedHint : m.attribute.serverHint}
      </p>
      {stale && !error && (
        <p role="status" className="flex flex-wrap items-center gap-2 text-xs text-warning-fg">
          {stale}
          {onRetry && <Button variant="outline" size="xs" onClick={() => onRetry(scope)}>{m.common.retry}</Button>}
        </p>
      )}
      <DataTable<AttributeEntry>
        mode="paginated"
        variant="plain"
        caption={m.attribute[scope]}
        columns={columns}
        rows={rows as AttributeEntry[]}
        rowId={(e) => e.key}
        state={error ? 'error' : loading && !rows.length ? 'loading' : undefined}
        errorMessage={error || undefined}
        onRetry={onRetry ? () => onRetry(scope) : undefined}
        emptyMessage={m.attribute.empty}
        messages={{ loading: m.common.loading, retry: m.common.retry }}
        density="compact"
        searchPlaceholder={m.attribute.search}
        filterFields={filterFields}
        pageSize={20}
        pageSizeOptions={LIST_PAGE_SIZES}
        keyboardNavigation
      />
      {canWrite && writable && (
        <Button variant="outline" size="sm" onClick={() => onAdd(writable)} iconLeft={<FontAwesomeIcon icon={faPlus} className="h-3 w-3" aria-hidden="true" />}>
          {m.attribute.add}
        </Button>
      )}
    </div>
  );
}

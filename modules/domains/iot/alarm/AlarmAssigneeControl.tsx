'use client';
import { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faUser, faUserCheck, faUserMinus, faUserPlus } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { Button } from '@/modules/ui/Button';
import { ComboBox, type ComboBoxOption } from '@/modules/ui/ComboBox';
import { confirmDialog } from '@/modules/ui/ConfirmDialog';
import { Modal } from '@/modules/ui/Modal';
import { errorMessage } from '../api/adapter';
import { useIotText } from '../api/IotAdapterProvider';
import { fill } from '../format';
import type { AlarmAssigneeOption } from '../types/alarm';
import type { IotMessagesInput } from '../messages';

export type AlarmAssigneeControlProps = {
  /** The alarm's title (the unassign confirmation names it). */
  title: string;
  /** Who has it now: a name, or null when nobody does (or the host no longer knows the person: `assigned` says which). */
  assigneeName?: string | null;
  assigned: boolean;
  /** The person looking has it (the host says so). */
  assignedToMe?: boolean;
  /** Gives the alarm to a person, to the person looking (`me`) or to nobody. Absent: the assignee is shown, not changed. */
  onAssign?: (userId: string | 'me' | null) => Promise<void | string> | void;
  /** The people the alarm may be given to, by name (the host lists only those who can see it). Absent: no "Assign…". */
  searchAssignees?: (text: string, signal?: AbortSignal) => Promise<AlarmAssigneeOption[]>;
  disabled?: boolean;
  locale?: string;
  messages?: IotMessagesInput;
  className?: string;
};

/**
 * AlarmAssigneeControl — who an alarm is assigned to, and the ways to change it (NB iot-alarm 04): "Take it" for the person looking,
 * "Assign…" (a name search of the people who may see the alarm, the host's answer), and "Unassign" behind a confirmation. Every change
 * is the host's call; a refusal (the person cannot see the alarm's device, for one) is said in the live region, never swallowed.
 */
export function AlarmAssigneeControl({
  title, assigneeName, assigned, assignedToMe = false, onAssign, searchAssignees, disabled = false, locale, messages, className,
}: AlarmAssigneeControlProps) {
  const { m } = useIotText(messages, locale);
  const [busy, setBusy] = useState(false);
  const [picking, setPicking] = useState(false);
  const [announce, setAnnounce] = useState('');

  const who = !assigned ? m.alarm.unassigned : assignedToMe ? m.alarm.assignedToYou : (assigneeName || m.alarm.formerMember);

  async function give(userId: string | 'me' | null) {
    if (!onAssign) return;
    setBusy(true);
    setAnnounce('');
    try {
      const said = await onAssign(userId);
      setAnnounce(typeof said === 'string' && said ? said : userId === null ? m.alarm.unassignedDone : m.alarm.assigned);
      setPicking(false);
    } catch (e) {
      setAnnounce(fill(m.alarm.failed, { message: errorMessage(e, m.alarm.assignFailed) }));
    } finally {
      setBusy(false);
    }
  }

  function askUnassign() {
    void confirmDialog({
      title: fill(m.alarm.unassignConfirm, { title, name: who }),
      message: m.alarm.unassignHint,
      tone: 'warning',
      confirmLabel: m.alarm.unassign,
      cancelLabel: m.common.cancel,
      closeLabel: m.common.close,
    }).then((ok) => { if (ok) void give(null); });
  }

  const search = searchAssignees
    ? async (text: string, signal?: AbortSignal): Promise<ComboBoxOption[]> => (await searchAssignees(text, signal))
      .map((p) => ({ value: p.userId, label: p.name || p.userId }))
    : undefined;

  return (
    <div className={cn('flex flex-wrap items-center gap-2', className)}>
      <span className="flex items-center gap-1.5 text-xs text-text-secondary">
        <FontAwesomeIcon icon={faUser} className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{m.alarm.assignee}:</span>
        <span className={cn('font-medium', assigned ? 'text-text-primary' : 'text-text-secondary')}>{who}</span>
      </span>
      {onAssign && (
        <>
          {!assignedToMe && (
            <Button variant="outline" size="xs" loading={busy} disabled={busy || disabled} onClick={() => void give('me')}
              iconLeft={<FontAwesomeIcon icon={faUserCheck} className="h-3 w-3" aria-hidden="true" />}>
              {m.alarm.takeIt}
            </Button>
          )}
          {search && (
            <Button variant="ghost" size="xs" disabled={busy || disabled} onClick={() => setPicking(true)}
              iconLeft={<FontAwesomeIcon icon={faUserPlus} className="h-3 w-3" aria-hidden="true" />}>
              {m.alarm.assign}
            </Button>
          )}
          {assigned && (
            <Button variant="ghost" size="xs" disabled={busy || disabled} onClick={askUnassign}
              iconLeft={<FontAwesomeIcon icon={faUserMinus} className="h-3 w-3" aria-hidden="true" />}>
              {m.alarm.unassign}
            </Button>
          )}
        </>
      )}
      <p role="status" aria-live="polite" className="sr-only">{busy ? m.alarm.working : announce}</p>

      {search && (
        <Modal open={picking} onClose={() => setPicking(false)} title={m.alarm.assignTitle} closeLabel={m.common.close}
          footer={<div className="flex justify-end"><Button variant="ghost" size="sm" onClick={() => setPicking(false)}>{m.common.cancel}</Button></div>}>
          <ComboBox
            id="alarm-assignee"
            label={m.alarm.assignSearch}
            options={[]}
            onSearch={search}
            onChange={(value) => { if (value) void give(value); }}
            placeholder={m.alarm.assignPlaceholder}
            hint={m.alarm.assignHint}
            noResultsText={m.alarm.assignNoResults}
            disabled={busy}
          />
        </Modal>
      )}
    </div>
  );
}

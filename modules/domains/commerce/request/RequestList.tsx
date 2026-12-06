'use client';
import type React from 'react';
import { cn } from '@/libs/utils/cn';
import { Button } from '@/modules/ui/Button';
import { RequestCard, type RequestCardMessages } from './RequestCard';
import type { MemberRequest } from './types';

export type RequestListMessages = Partial<RequestCardMessages> & {
  title: string;
  empty: string;
  waitingTitle: string;
  confirm: string;
  reject: string;
  /** Accessible names with the request's title: `{title}`. */
  confirmLabel: string;
  rejectLabel: string;
};

export const DEFAULT_REQUEST_LIST_MESSAGES: RequestListMessages = {
  title: 'Your requests',
  empty: 'You have not sent a request yet.',
  waitingTitle: 'Waiting for your confirmation',
  confirm: 'Confirm',
  reject: 'Reject',
  confirmLabel: 'Confirm {title}',
  rejectLabel: 'Reject {title}',
};

type RequestListProps = {
  /** The person's own requests (and their company's, when the kind shares them). */
  requests: MemberRequest[];
  /** Requests this person confirms first (a distributor and its integrators' deal registrations). */
  waiting?: MemberRequest[];
  onConfirm?: (request: MemberRequest) => void;
  onReject?: (request: MemberRequest) => void;
  /** The request being confirmed or rejected (its buttons show a spinner). */
  busyId?: string;
  locale?: string;
  statusLabels?: Partial<Record<string, string>>;
  messages?: Partial<RequestListMessages>;
  className?: string;
} & Omit<React.HTMLAttributes<HTMLDivElement>, 'children'>;

const fill = (t: string, title: string) => t.replace('{title}', title);

/** "Waiting for your confirmation" (with confirm / reject) and "Your requests", each a list of request cards. */
export function RequestList({
  requests,
  waiting = [],
  onConfirm,
  onReject,
  busyId,
  locale,
  statusLabels,
  messages,
  className,
  ...rest
}: RequestListProps) {
  const m = { ...DEFAULT_REQUEST_LIST_MESSAGES, ...messages };
  return (
    <div className={cn('space-y-6', className)} {...rest}>
      {waiting.length > 0 && (
        <section aria-labelledby="req-waiting" className="space-y-3">
          <h3 id="req-waiting" className="text-lg font-semibold text-text-primary">
            {m.waitingTitle}
          </h3>
          <ul className="space-y-3">
            {waiting.map((r) => (
              <li key={r.id}>
                <RequestCard
                  request={r}
                  locale={locale}
                  showHistory={false}
                  statusLabels={statusLabels}
                  messages={m}
                  actions={
                    <>
                      <Button
                        size="sm"
                        variant="primary"
                        loading={busyId === r.id}
                        disabled={busyId !== undefined}
                        aria-label={fill(m.confirmLabel, r.title)}
                        onClick={() => onConfirm?.(r)}
                      >
                        {m.confirm}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyId !== undefined}
                        aria-label={fill(m.rejectLabel, r.title)}
                        onClick={() => onReject?.(r)}
                      >
                        {m.reject}
                      </Button>
                    </>
                  }
                />
              </li>
            ))}
          </ul>
        </section>
      )}
      <section aria-labelledby="req-own" className="space-y-3">
        <h3 id="req-own" className="text-lg font-semibold text-text-primary">
          {m.title}
        </h3>
        {requests.length > 0 ? (
          <ul className="space-y-3">
            {requests.map((r) => (
              <li key={r.id}>
                <RequestCard request={r} locale={locale} statusLabels={statusLabels} messages={m} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-text-secondary">{m.empty}</p>
        )}
      </section>
    </div>
  );
}

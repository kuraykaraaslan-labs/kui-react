'use client';
import { cn } from '@/libs/utils/cn';
import type { ReactNode } from 'react';
import type { IssuedTicket, TicketStatus } from './types';

type EventInfo = {
  title: string;
  startAt: Date;
  venueName?: string;
  venueCity?: string;
};

type SectionInfo = {
  sectionName: string;
  seatLabel?: string;
};

type Props = {
  ticket: IssuedTicket;
  event: EventInfo;
  section?: SectionInfo;
  orientation?: 'horizontal' | 'vertical';
  className?: string;
  /** Texts to change; the defaults are Turkish. */
  messages?: Partial<TicketCardMessages>;
  /** The language of the date and the time. */
  locale?: string;
  /** A code a scanner can read, in place of the drawn pattern. */
  code?: ReactNode;
};

export type TicketCardMessages = {
  ticket: string; event: string; date: string; time: string; venue: string; city: string; section: string; seat: string; attendee: string;
  status: Record<TicketStatus, string>;
};

const MESSAGES: TicketCardMessages = {
  ticket: 'BILET', event: 'Etkinlik', date: 'Tarih', time: 'Saat', venue: 'Mekan', city: 'Şehir', section: 'Kategori', seat: 'Koltuk', attendee: 'Katılımcı',
  status: { VALID: 'Geçerli', USED: 'Kullanıldı', CANCELLED: 'İptal', REFUNDED: 'İade', TRANSFERRED: 'Transfer' },
};

function QRPattern({ value }: { value: string }) {
  const size = 21;
  const seed = value.split('').reduce((acc, c, i) => acc + c.charCodeAt(0) * (i + 7), 0);
  const cells = Array.from({ length: size * size }, (_, i) => {
    const row = Math.floor(i / size);
    const col = i % size;
    // Always fill corner markers (top-left, top-right, bottom-left)
    const inTL = row < 7 && col < 7;
    const inTR = row < 7 && col >= size - 7;
    const inBL = row >= size - 7 && col < 7;
    if (inTL || inTR || inBL) {
      const r = inTL ? row : (inTR ? row : row - (size - 7));
      const c = inTL || inBL ? col : col - (size - 7);
      return (r === 0 || r === 6 || c === 0 || c === 6) || (r >= 2 && r <= 4 && c >= 2 && c <= 4);
    }
    return ((seed * (i + 1) * 2654435761) >>> 0) % 3 !== 0;
  });

  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full" aria-hidden="true">
      {cells.map((filled, i) => filled ? (
        <rect
          key={i}
          x={i % size}
          y={Math.floor(i / size)}
          width={1}
          height={1}
          fill="currentColor"
        />
      ) : null)}
    </svg>
  );
}

export function TicketCard({ ticket, event, section, orientation = 'horizontal', className, messages, locale = 'tr-TR', code }: Props) {
  const m = { ...MESSAGES, ...messages };
  const date = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(event.startAt);
  const time = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(event.startAt);
  const isVertical = orientation === 'vertical';
  const statusColors: Record<string, string> = {
    VALID:       'text-success bg-success-subtle border-success/30',
    USED:        'text-text-secondary bg-surface-overlay border-border',
    CANCELLED:   'text-error bg-error-subtle border-error/30',
    REFUNDED:    'text-warning bg-warning-subtle border-warning/30',
    TRANSFERRED: 'text-info bg-info-subtle border-info/30',
  };

  return (
    <div
      className={cn(
        'rounded-2xl border border-border bg-surface-raised overflow-hidden shadow-sm',
        'print:shadow-none print:border-2',
        className,
      )}
    >
      {/* top strip */}
      <div className="bg-primary px-5 py-3 flex items-center justify-between">
        <span className="text-primary-fg font-bold text-sm tracking-wider">{m.ticket}</span>
        <span
          className={cn(
            'text-xs font-semibold px-2 py-0.5 rounded-full border',
            statusColors[ticket.status] ?? statusColors['VALID'],
          )}
        >
          {m.status[ticket.status] ?? ticket.status}
        </span>
      </div>

      {/* body */}
      <div className={cn('flex', isVertical ? 'flex-col' : 'flex-col sm:flex-row')}>
        {/* info side */}
        <div className="flex-1 p-5 space-y-3">
          <div>
            <p className="text-xs text-text-secondary font-medium uppercase tracking-wide">{m.event}</p>
            <h3 className="text-base font-bold text-text-primary mt-0.5">{event.title}</h3>
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-xs text-text-secondary">{m.date}</p>
              <p className="font-semibold text-text-primary">{date}</p>
            </div>
            <div>
              <p className="text-xs text-text-secondary">{m.time}</p>
              <p className="font-semibold text-text-primary">{time}</p>
            </div>
            {event.venueName && (
              <div>
                <p className="text-xs text-text-secondary">{m.venue}</p>
                <p className="font-semibold text-text-primary">{event.venueName}</p>
              </div>
            )}
            {event.venueCity && (
              <div>
                <p className="text-xs text-text-secondary">{m.city}</p>
                <p className="font-semibold text-text-primary">{event.venueCity}</p>
              </div>
            )}
            {section && (
              <>
                <div>
                  <p className="text-xs text-text-secondary">{m.section}</p>
                  <p className="font-semibold text-text-primary">{section.sectionName}</p>
                </div>
                {section.seatLabel && (
                  <div>
                    <p className="text-xs text-text-secondary">{m.seat}</p>
                    <p className="font-semibold text-text-primary">{section.seatLabel}</p>
                  </div>
                )}
              </>
            )}
            {ticket.attendeeName && (
              <div className="col-span-2">
                <p className="text-xs text-text-secondary">{m.attendee}</p>
                <p className="font-semibold text-text-primary">{ticket.attendeeName}</p>
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-border">
            <p className="text-xs text-text-disabled font-mono"># {ticket.ticketId}</p>
          </div>
        </div>

        {/* dashed divider */}
        <div className={cn(
          'relative bg-transparent',
          isVertical
            ? 'h-px mx-5 my-0'
            : 'sm:w-px sm:my-5 h-px sm:h-auto mx-5 sm:mx-0 my-0',
        )}>
          <div className={cn(
            'absolute inset-0 border-dashed border-border',
            isVertical ? 'border-t' : 'sm:border-s sm:border-t-0 border-t',
          )} />
          <div className={cn(
            'absolute h-6 w-6 rounded-full bg-surface-base border border-border',
            isVertical
              ? '-top-3 left-1/2 -translate-x-1/2 -translate-y-0'
              : '-inset-s-8 sm:inset-s-auto sm:-top-3 top-1/2 sm:top-auto -translate-y-1/2 sm:translate-y-0 sm:-translate-x-1/2 sm:rtl:translate-x-1/2',
          )} />
          <div className={cn(
            'absolute h-6 w-6 rounded-full bg-surface-base border border-border',
            isVertical
              ? '-bottom-3 left-1/2 -translate-x-1/2 translate-y-0'
              : '-inset-e-8 sm:inset-e-auto sm:-bottom-3 bottom-1/2 translate-y-1/2 sm:translate-y-0 sm:-translate-x-1/2 sm:rtl:translate-x-1/2',
          )} />
        </div>

        {/* QR side */}
        <div className={cn(
          'flex flex-col items-center justify-center p-5 gap-2',
          isVertical ? 'w-full' : 'sm:w-36',
        )}>
          <div className={cn('text-text-primary', isVertical ? 'h-36 w-36' : 'h-28 w-28')}>
            {code ?? <QRPattern value={ticket.qrCode} />}
          </div>
          <p className="text-[10px] text-text-disabled font-mono text-center break-all">
            {ticket.qrCode.length > 12 ? `${ticket.qrCode.slice(0, 12)}...` : ticket.qrCode}
          </p>
        </div>
      </div>
    </div>
  );
}

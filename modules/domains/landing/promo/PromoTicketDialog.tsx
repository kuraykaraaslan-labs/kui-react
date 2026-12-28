'use client';
import { useId } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faXmark } from '@fortawesome/free-solid-svg-icons';
import { PromoDialogFrame } from './PromoDialogFrame';
import { PromoTicket } from './PromoTicket';
import type { PromoTicketProps } from './PromoTicket';
import type { TicketPromo } from '../types';

/*
 * A PromoTicket as a popup: the Modal's overlay (PromoDialogFrame: backdrop, focus trap, Escape, scroll lock, portal, the double-click
 * grace on the backdrop) with the ticket as its panel and the close button on the stub. The focus starts on the ticket
 * itself, not on its first button, so nothing shows a focus ring the visitor did not ask for; Tab goes on from there.
 * When to open it (once per visitor, after a cookie banner) is the host's decision.
 */

export type PromoTicketDialogProps = {
  open: boolean;
  onClose: () => void;
  ticket: TicketPromo;
  logo?: React.ReactNode;
  /** Accessible name of the close button. Default "Close". */
  closeLabel?: string;
  closeOnBackdropClick?: boolean;
  onAddToCalendar?: PromoTicketProps['onAddToCalendar'];
  /** A link of the ticket was followed. A link that opens another tab also closes the dialog. */
  onLinkClick?: (href: string) => void;
  /** Portal mount target, default document.body. */
  portalTarget?: Element | string | null;
  className?: string;
};

export function PromoTicketDialog({
  open,
  onClose,
  ticket,
  logo,
  closeLabel = 'Close',
  closeOnBackdropClick = true,
  onAddToCalendar,
  onLinkClick,
  portalTarget,
  className,
}: PromoTicketDialogProps) {
  const uid = useId();
  const titleId = `${uid}-title`;
  const bodyId = `${uid}-body`;

  const follow = (href: string) => {
    onLinkClick?.(href);
    const external = [ticket.cta, ticket.secondaryCta, ticket.stub?.link].some((c) => c && c.href === href && c.external);
    if (external) onClose();
  };

  return (
    <PromoDialogFrame
      open={open}
      onClose={onClose}
      labelledBy={titleId}
      describedBy={ticket.body ? bodyId : undefined}
      closeOnBackdropClick={closeOnBackdropClick}
      portalTarget={portalTarget}
      className={className}
    >
      <PromoTicket
        ticket={ticket}
        logo={logo}
        headingId={titleId}
        bodyId={bodyId}
        onAddToCalendar={onAddToCalendar}
        onLinkClick={follow}
        // the first focus lands here (useFocusTrap's data-autofocus): the ticket, not its first button
        tabIndex={-1}
        data-autofocus=""
        className="max-h-[calc(100dvh-1.5rem)] focus-visible:outline-none sm:max-h-[calc(100dvh-2rem)]"
        closeButton={
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-primary-fg/80 transition-colors hover:bg-primary-fg/10 hover:text-primary-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-fg"
            data-part="close"
          >
            <FontAwesomeIcon icon={faXmark} className="h-4 w-4" aria-hidden="true" />
          </button>
        }
      />
    </PromoDialogFrame>
  );
}

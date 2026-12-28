'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { cn } from '@/libs/utils/cn';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowRight, faXmark } from '@fortawesome/free-solid-svg-icons';
import { Button } from '@/modules/ui/Button';
import { PromoDialogFrame } from './PromoDialogFrame';
import { noWidow } from './PromoTicket';
import type { ImagePromo } from '../types';

/*
 * A picture as a popup, as large as the screen allows, with the text and buttons under it when there are any. The
 * headline names the dialog; without a body or a button it is not drawn, the picture speaks for itself. It opens once the
 * picture has loaded and not at all when it cannot be, so nobody meets an empty window. When to open it is the host's
 * decision. Ported to KUI WordPress as the "Image" look of kui-campaigns' popup.
 */

const PHONE = '(max-width: 639px)';

export type PromoImageDialogProps = {
  open: boolean;
  onClose: () => void;
  promo: ImagePromo;
  /** Accessible name of the close button. Default "Close". */
  closeLabel?: string;
  closeOnBackdropClick?: boolean;
  /** A link was followed. A link that opens another tab also closes the dialog. */
  onLinkClick?: (href: string) => void;
  /** The picture could not be loaded: the dialog stays shut. */
  onImageError?: () => void;
  /** Portal mount target, default document.body. */
  portalTarget?: Element | string | null;
  className?: string;
};

export function PromoImageDialog({
  open,
  onClose,
  promo,
  closeLabel = 'Close',
  closeOnBackdropClick = true,
  onLinkClick,
  onImageError,
  portalTarget,
  className,
}: PromoImageDialogProps) {
  const uid = useId();
  const titleId = `${uid}-title`;
  const bodyId = `${uid}-body`;
  const { src, mobileSrc } = promo.image;
  const [loaded, setLoaded] = useState<string | null>(null);
  const failed = useRef(onImageError);
  useEffect(() => { failed.current = onImageError; });

  const key = `${src}|${mobileSrc ?? ''}`;
  useEffect(() => {
    if (!open) return;
    const img = new Image();
    img.onload = () => setLoaded(key);
    img.onerror = () => failed.current?.();
    img.src = mobileSrc && window.matchMedia?.(PHONE).matches ? mobileSrc : src;
    return () => { img.onload = null; img.onerror = null; };
  }, [open, key, src, mobileSrc]);

  const follow = (link: { href: string; external?: boolean }) => () => {
    onLinkClick?.(link.href);
    if (link.external) onClose();
  };
  const target = (link: { external?: boolean }) => (link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {});

  const hasText = !!(promo.body || promo.cta || promo.secondaryCta);
  const picture = (
    <picture className="block min-h-0 leading-none">
      {mobileSrc && <source media={PHONE} srcSet={mobileSrc} />}
      <img
        src={src}
        alt={promo.image.alt ?? promo.headline}
        decoding="async"
        className={cn('mx-auto block h-auto w-auto max-w-full', hasText ? 'max-h-[60dvh]' : 'max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-2rem)]')}
        data-part="image"
      />
    </picture>
  );

  return (
    <PromoDialogFrame
      open={open && loaded === key}
      onClose={onClose}
      labelledBy={titleId}
      describedBy={promo.body ? bodyId : undefined}
      closeOnBackdropClick={closeOnBackdropClick}
      portalTarget={portalTarget}
      className={cn('w-fit max-w-5xl', className)}
    >
      <div
        // the first focus lands here (useFocusTrap's data-autofocus): the panel, not its first button
        tabIndex={-1}
        data-autofocus=""
        className="relative flex max-h-[calc(100dvh-1.5rem)] flex-col overflow-hidden rounded-[0.875rem] bg-surface-raised text-text-primary focus-visible:outline-none sm:max-h-[calc(100dvh-2rem)]"
        data-part="image-promo"
      >
        {promo.link && !promo.cta ? (
          <a
            href={promo.link.href}
            onClick={follow(promo.link)}
            className="block min-h-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-border-focus"
            data-part="image-link"
            {...target(promo.link)}
          >
            {picture}
          </a>
        ) : picture}
        {hasText ? (
          <div className="overflow-y-auto px-6 pt-5 pb-6" data-part="text">
            <h2 id={titleId} className="text-xl font-semibold leading-tight tracking-tight sm:text-2xl" data-part="headline">{noWidow(promo.headline)}</h2>
            {promo.body && <p id={bodyId} className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-text-secondary sm:text-[0.9375rem]" data-part="body">{promo.body}</p>}
            {(promo.cta || promo.secondaryCta) && (
              <div className="mt-5 flex flex-col items-stretch gap-2 sm:flex-row sm:flex-wrap sm:items-center" data-part="actions">
                {promo.cta && (
                  <Button as="a" href={promo.cta.href} variant="primary" size="md" onClick={follow(promo.cta)} data-part="cta" {...target(promo.cta)}>
                    {promo.cta.label}
                    <FontAwesomeIcon icon={faArrowRight} className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                )}
                {promo.secondaryCta && (
                  <Button as="a" href={promo.secondaryCta.href} variant="outline" size="md" className="bg-surface-base" onClick={follow(promo.secondaryCta)} data-part="secondary-cta" {...target(promo.secondaryCta)}>
                    {promo.secondaryCta.label}
                  </Button>
                )}
              </div>
            )}
          </div>
        ) : <h2 id={titleId} className="sr-only">{promo.headline}</h2>}
        <button
          type="button"
          onClick={onClose}
          aria-label={closeLabel}
          className="absolute inset-e-2.5 top-2.5 z-10 inline-flex h-8 w-8 items-center justify-center rounded-md bg-black/55 text-white transition-colors hover:bg-black/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          data-part="close"
        >
          <FontAwesomeIcon icon={faXmark} className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </PromoDialogFrame>
  );
}

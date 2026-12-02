'use client';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faLock } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';

type DownloadsSignInProps = {
  title?: string;
  heading: string;
  text: string;
  signInLabel: string;
  signInHref: string;
  className?: string;
};

const SAFE = /^(https?:\/\/|\/)/i;

/**
 * What a signed-out visitor sees instead of a restricted Downloads list: a lock, a heading, a line of text and a
 * sign-in link. It names no files. The button sits right of the text and moves under it in a narrow container. Only
 * an http(s) or site-path sign-in address is linked.
 */
export function DownloadsSignIn({ title, heading, text, signInLabel, signInHref, className }: DownloadsSignInProps) {
  const href = SAFE.test(signInHref?.trim() ?? '') ? signInHref.trim() : '';
  return (
    <section className={cn('@container w-full text-text-primary', className)}>
      {title && <h2 className="mx-auto mb-10 max-w-2xl text-center text-3xl font-bold">{title}</h2>}
      <div className="mx-auto flex max-w-4xl flex-col gap-4 rounded-xl border border-dashed border-border bg-surface-raised p-5 @md:flex-row @md:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-primary">
            <FontAwesomeIcon icon={faLock} className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="font-semibold">{heading}</p>
            <p className="mt-0.5 text-sm text-text-secondary">{text}</p>
          </div>
        </div>
        {href && (
          <a href={href}
            className="inline-flex shrink-0 items-center justify-center self-start rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-fg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus @md:self-auto">
            {signInLabel}
          </a>
        )}
      </div>
    </section>
  );
}

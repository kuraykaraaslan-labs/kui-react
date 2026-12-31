'use client';
import { cn } from '@/libs/utils/cn';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faLinkedin, faXTwitter, faGithub } from '@fortawesome/free-brands-svg-icons';
import type { TeamMember } from '../types';

const PLATFORM_ICONS: Record<string, typeof faLinkedin> = {
  linkedin: faLinkedin,
  twitter: faXTwitter,
  x: faXTwitter,
  github: faGithub,
};

type TeamMemberCardProps = {
  member: TeamMember;
  /** `avatar`: a round photo above the text. `top`: the photo across the card's top, the text below it on the card. `full`: the photo fills the card and the text lies on it. */
  variant?: 'avatar' | 'top' | 'full';
  /** What stands in for a missing photo: the first letter of the name, or a head and shoulders. */
  fallback?: 'initial' | 'silhouette';
  className?: string;
};

/** Head and shoulders in the brand colour; the WordPress theme draws the same shape in CSS. */
function Silhouette({ full }: { full: boolean }) {
  return (
    <svg viewBox={full ? '0 0 100 125' : '0 0 100 100'} preserveAspectRatio="xMidYMax slice" aria-hidden="true" className="h-full w-full fill-primary">
      <ellipse cx="50" cy={full ? 36 : 40} rx="16" ry="20" />
      <ellipse cx="50" cy="100" rx="36" ry="33" />
      {full && <rect x="14" y="100" width="72" height="25" />}
    </svg>
  );
}

export function TeamMemberCard({ member, variant = 'avatar', fallback = 'initial', className }: TeamMemberCardProps) {
  const full = variant === 'full';
  const top = variant === 'top';
  const socialLinks = (member.socialLinks ?? []).filter((link) => PLATFORM_ICONS[link.platform.toLowerCase()]);

  return (
    <div
      className={cn(
        'group flex h-full flex-col rounded-2xl border border-border hover:shadow-md transition-shadow',
        full && 'relative aspect-[4/5] w-full justify-end overflow-hidden bg-primary-subtle text-start',
        top && 'overflow-hidden bg-surface-raised text-start',
        variant === 'avatar' && 'items-center text-center bg-surface-raised p-6',
        className,
      )}
    >
      {member.avatar ? (
        <img
          src={member.avatar}
          alt={member.name}
          className={cn(
            'object-cover',
            full && 'absolute inset-0 h-full w-full object-[50%_20%] transition-transform duration-300 motion-safe:group-hover:scale-105',
            top && 'aspect-square w-full object-[50%_20%]',
            variant === 'avatar' && 'w-20 h-20 rounded-full ring-2 ring-border mb-4',
          )}
        />
      ) : (
        <div
          aria-hidden={variant !== 'avatar' || undefined}
          className={cn(
            'flex items-center justify-center bg-primary-subtle font-bold text-primary',
            full && 'absolute inset-0 text-7xl',
            top && 'aspect-square w-full text-7xl',
            variant === 'avatar' && 'w-20 h-20 overflow-hidden rounded-full text-2xl ring-2 ring-border mb-4',
          )}
        >
          {fallback === 'silhouette' ? <Silhouette full={full} /> : member.name.charAt(0)}
        </div>
      )}

      <div
        className={cn(
          'flex flex-col',
          full && 'relative bg-gradient-to-t from-black/85 via-black/65 to-transparent px-5 pt-14 pb-5',
          top && 'flex-1 p-5',
          variant === 'avatar' && 'items-center',
        )}
      >
        <h3 className={cn('font-semibold', full || top ? 'text-base' : 'text-sm', full ? 'text-white' : 'text-text-primary')}>{member.name}</h3>
        <p className={cn('mt-0.5 font-medium', full || top ? 'text-sm' : 'text-xs', full ? 'text-white/85' : 'text-primary')}>{member.role}</p>

        {member.bio && (
          <p className={cn('mt-2 text-xs leading-relaxed', full ? 'text-white/85 line-clamp-2' : 'text-text-secondary line-clamp-3')}>{member.bio}</p>
        )}

        {socialLinks.length > 0 && (
          <div className={cn('flex items-center gap-2', full && 'mt-3', top && 'mt-auto pt-3', variant === 'avatar' && 'mt-4')}>
            {socialLinks.map((link) => (
              <a
                key={link.platform}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${member.name} on ${link.platform}`}
                className={cn(
                  'flex items-center justify-center w-7 h-7 rounded-full transition-colors',
                  full ? 'text-white hover:bg-white/20' : 'text-text-secondary hover:text-primary hover:bg-primary-subtle',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus',
                )}
              >
                <FontAwesomeIcon icon={PLATFORM_ICONS[link.platform.toLowerCase()]} className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

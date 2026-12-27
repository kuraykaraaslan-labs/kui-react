'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faGauge, faFileSignature, faLayerGroup, faUsers, faNetworkWired, faHandshake, faArrowLeft } from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { SkipLink } from '@/modules/ui/SkipLink';
import { COMPANY_NAME } from './partner.data';

const NAV = [
  { label: 'Overview',          href: '/theme/partner',             icon: faGauge },
  { label: 'Partner programme', href: '/theme/partner/programme',   icon: faFileSignature },
  { label: 'Levels and benefits', href: '/theme/partner/levels',    icon: faLayerGroup },
  { label: 'Team',              href: '/theme/partner/team',        icon: faUsers },
  { label: 'Integrators',       href: '/theme/partner/integrators', icon: faNetworkWired },
  { label: 'Deal registration', href: '/theme/partner/deals',       icon: faHandshake },
];

/** The partner member area: an account-style side menu (as in /theme/common/account) and the section on the right. */
export default function PartnerThemeLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-surface-base">
      <SkipLink href="#main-content" />
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10">
        <div className="mb-8">
          <Link
            href="/"
            className="inline-flex items-center gap-1 rounded text-xs text-text-secondary hover:text-text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            <FontAwesomeIcon icon={faArrowLeft} className="h-3 w-3" aria-hidden="true" /> Showcase
          </Link>
          <h1 className="mt-1 text-2xl font-bold text-text-primary">Partner portal</h1>
          <p className="text-sm text-text-secondary">{COMPANY_NAME}</p>
        </div>

        <div className="flex flex-col md:flex-row gap-6 items-start">
          <nav className="w-full md:w-56 shrink-0" aria-label="Partner portal">
            <ul className="space-y-1">
              {NAV.map((item) => {
                const active = pathname === item.href;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus',
                        active
                          ? 'bg-primary-subtle text-primary'
                          : 'text-text-secondary hover:text-text-primary hover:bg-surface-overlay',
                      )}
                    >
                      <FontAwesomeIcon icon={item.icon} className="w-4 h-4" aria-hidden="true" />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <main id="main-content" className="w-full min-w-0 flex-1 space-y-6">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}

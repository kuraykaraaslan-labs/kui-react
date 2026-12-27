'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowLeft, faBuilding, faChartColumn, faClipboardCheck, faFilter, faHandshake, faHeadset, faInbox, faListCheck, faUsers,
} from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/libs/utils/cn';
import { SkipLink } from '@/modules/ui/SkipLink';

const NAV = [
  { label: 'Reports',       href: '/theme/crm',          icon: faChartColumn },
  { label: 'Pipeline',      href: '/theme/crm/pipeline', icon: faHandshake },
  { label: 'Leads',         href: '/theme/crm/leads',    icon: faInbox },
  { label: 'Company record', href: '/theme/crm/record',  icon: faBuilding },
  { label: 'Tasks',         href: '/theme/crm/tasks',    icon: faListCheck },
  { label: 'Segments',      href: '/theme/crm/segments', icon: faFilter },
  { label: 'Service cases', href: '/theme/crm/cases',    icon: faHeadset },
  { label: 'Code cases',    href: '/theme/crm/code-cases', icon: faClipboardCheck },
];

const PARTNER_NAV = [{ label: 'My customers', href: '/theme/crm/partner', icon: faUsers }];

/** The CRM admin demo: a side menu (staff screens, then the partner portal's view) and the screen on the right. */
export default function CrmThemeLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const link = (item: (typeof NAV)[number]) => {
    const active = pathname === item.href;
    return (
      <li key={item.href}>
        <Link
          href={item.href}
          aria-current={active ? 'page' : undefined}
          className={cn(
            'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus',
            active ? 'bg-primary-subtle text-primary-hover' : 'text-text-secondary hover:text-text-primary hover:bg-surface-overlay',
          )}
        >
          <FontAwesomeIcon icon={item.icon} className="w-4 h-4" aria-hidden="true" />
          {item.label}
        </Link>
      </li>
    );
  };

  return (
    <div className="min-h-screen bg-surface-base">
      <SkipLink href="#main-content" />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
        <div className="mb-8">
          <Link
            href="/"
            className="inline-flex items-center gap-1 rounded text-xs text-text-secondary hover:text-text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            <FontAwesomeIcon icon={faArrowLeft} className="h-3 w-3" aria-hidden="true" /> Showcase
          </Link>
          <h1 className="mt-1 text-2xl font-bold text-text-primary">CRM</h1>
          <p className="text-sm text-text-secondary">Customers, leads, deals and service. Sample data only.</p>
        </div>

        <div className="flex flex-col md:flex-row gap-6 items-start">
          <nav className="w-full md:w-56 shrink-0 space-y-4" aria-label="CRM">
            <ul className="space-y-1">{NAV.map(link)}</ul>
            <div>
              <p className="px-3 pb-1 text-xs font-medium uppercase tracking-wide text-text-secondary">Partner portal</p>
              <ul className="space-y-1">{PARTNER_NAV.map(link)}</ul>
            </div>
          </nav>

          <main id="main-content" className="w-full min-w-0 flex-1 space-y-6">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}

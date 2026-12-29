'use client';
import { cn } from '@/libs/utils/cn';
import { Drawer } from '@/modules/ui/Drawer';
import { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBars } from '@fortawesome/free-solid-svg-icons';

type AppShellProps = {
  logo?: React.ReactNode;
  compactLogo?: React.ReactNode;
  sidebarCollapsed?: boolean;
  mobileSidebarTitle?: string;
  /** Accessible names of the button that opens the mobile drawer and of the drawer's close button. */
  openSidebarLabel?: string;
  closeSidebarLabel?: string;
  /** For a sidebar that switches the view without a route: the shown view's id. The mobile drawer closes when it changes. */
  activeView?: string;
  /** Custom content for the mobile drawer's h-14 header bar (e.g. the brand
   *  lockup). Defaults to the plain `mobileSidebarTitle` row. */
  mobileSidebarHeader?: React.ReactNode;
  sidebar?: React.ReactNode;
  topbar?: React.ReactNode;
  asideClassName?: string;
  headerClassName?: string;
  mainClassName?: string;
  children?: React.ReactNode;
  className?: string;
} & React.HTMLAttributes<HTMLDivElement>;

export function AppShell({
  logo,
  compactLogo,
  sidebarCollapsed = false,
  mobileSidebarTitle = 'Navigation',
  openSidebarLabel = 'Open sidebar',
  closeSidebarLabel,
  activeView,
  mobileSidebarHeader,
  sidebar,
  topbar,
  asideClassName,
  headerClassName,
  mainClassName,
  children,
  className,
  ...rest
}: AppShellProps) {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [shownView, setShownView] = useState(activeView);
  if (activeView !== shownView) { setShownView(activeView); setMobileSidebarOpen(false); }
  const logoContent = sidebarCollapsed && compactLogo ? compactLogo : (logo ?? compactLogo);

  // `relative`: an absolutely placed element with no positioned ancestor (an sr-only label in a scrolling table) is
  // clipped here instead of widening the page, which on a phone shifted every fixed menu.
  // Printing prints the page, not the app around it: the side menu, the top bar and the mobile drawer stay on screen, and the height and
  // scroll limits are lifted so a long page runs over several sheets instead of being cut at one.
  return (
    <div className={cn('relative flex h-screen overflow-hidden bg-surface-base print:block print:h-auto print:overflow-visible print:bg-transparent', className)} {...rest}>
      {sidebar && (
        <aside className={cn('relative hidden lg:flex flex-col h-full min-h-0 shrink-0 border-e border-border bg-surface-raised print:hidden', asideClassName)}>
          {logoContent && (
            <div className={cn(
              'absolute inset-x-0 top-0 z-10 flex items-center h-14 border-b border-border bg-surface-raised overflow-hidden',
              sidebarCollapsed && compactLogo ? 'justify-center px-2' : 'px-4'
            )}>
              {logoContent}
            </div>
          )}
          <div className={cn('flex min-h-0 flex-1', logoContent && 'pt-14')}>
            {sidebar}
          </div>
        </aside>
      )}
      <div className="flex flex-1 flex-col min-w-0 min-h-0 print:block">
        {topbar && (
          <header className={cn('sticky top-0 z-30 flex items-center h-14 px-4 border-b border-border bg-surface-raised/90 backdrop-blur shrink-0 print:hidden', headerClassName)}>
            {sidebar && (
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(true)}
                aria-label={openSidebarLabel}
                className="inline-flex lg:hidden items-center justify-center w-9 h-9 rounded-md text-text-secondary hover:text-text-primary hover:bg-surface-overlay transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              >
                <FontAwesomeIcon icon={faBars} className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
            <div className="flex min-w-0 flex-1">{topbar}</div>
          </header>
        )}
        <main id="main-content" className={cn('flex-1 overflow-y-auto p-4 sm:p-6 print:overflow-visible print:p-0', mainClassName)}>
          {children}
        </main>
      </div>

      {sidebar && (
        <div className="lg:hidden print:hidden">
          <Drawer
            open={mobileSidebarOpen}
            onClose={() => setMobileSidebarOpen(false)}
            title={mobileSidebarTitle}
            closeLabel={closeSidebarLabel}
            header={mobileSidebarHeader}
            side="left"
            className="w-72"
            // A sidebar link that navigates client-side (AppSidebar renderLink) leaves the page
            // mounted, so the drawer closes on the route change instead of a reload.
            closeOnRouteChange
          >
            <div className="-mx-4 -my-4 h-[calc(100%+2rem)] flex flex-col">{sidebar}</div>
          </Drawer>
        </div>
      )}
    </div>
  );
}

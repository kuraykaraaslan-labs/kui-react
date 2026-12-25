'use client';
import { useCallback, useEffect, useRef } from 'react';

/**
 * While `active`, leaving the page inside the app asks first (`confirm` answers true to leave). It covers the two ways out
 * that the browser's own prompt (`beforeunload`) does not see, because the app does not unload:
 *
 * - a plain click on a link to another page of the app (the side menu, a breadcrumb, the header). A capture listener on the
 *   document runs before the host's router; a click another guard already stopped is left alone. After "Leave" the same link is
 *   clicked again past this guard (a host guard of its own still has its say); a link gone from the page meanwhile is followed by
 *   the browser. Links in the same page (another `?tab=`) and new tabs are never asked about.
 * - the browser's Back (or Forward) to another page of the app. A listener on the window that was added before the router's
 *   (`installNavigationGuardRoot`, called by the host when the app loads) keeps the router from seeing the step; the browser is sent back to this page while the viewer is asked, and
 *   after "Leave" the step is taken again for the router. A step within the page (only the query or hash changes) is not asked
 *   about. A jump of more than one entry (the long-press history list) cannot be undone exactly: when the return does not land
 *   on this page, the router gets the step as it is.
 *
 * Programmatic navigation (`router.push`) is the caller's to guard. Answers whether the viewer chose to leave by a full page load
 * (a `beforeunload` prompt then would ask twice); stable, so it can sit in an effect's dependencies.
 */
type PopHandler = (e: PopStateEvent) => void;
/* the one window listener every guard shares, keyed globally so every bundled copy of the kit finds the same */
const ROOT_KEY = Symbol.for('kui.navigationGuard.root');
type RootHolder = { [ROOT_KEY]?: Set<PopHandler> };

/**
 * Call once, as early as the app loads (at module scope of a client file the root layout imports), so Back is caught before the app's
 * router sees it. On the window itself the browser calls `popstate` listeners in the order they were added, whatever their capture flag,
 * and a router (Next's app router) adds its listener when the app starts: a guard mounted later with a page adds its own after it, too
 * late to stop the step (automation e2e E29, traced on the demo 2026-12-25). Installed, every guard hands its Back handler to this
 * listener, which was added before the router's. Without it a guard listens on its own, which works only where the router listens later.
 */
export function installNavigationGuardRoot(): void {
  if (typeof window === 'undefined') return;
  const holder = window as unknown as RootHolder;
  if (holder[ROOT_KEY]) return;
  const handlers = new Set<PopHandler>();
  holder[ROOT_KEY] = handlers;
  window.addEventListener('popstate', (e) => { for (const h of [...handlers]) h(e); }, true);
}

export function useNavigationGuard(active: boolean, confirm: () => Promise<boolean>): () => boolean {
  const activeRef = useRef(active);
  const confirmRef = useRef(confirm);
  const leavingRef = useRef(false);
  /* the page this guard stands on. Read after every render, not once at mount: a router may mount the new page before it writes
     its address (Next's app router does), and a path read then is the page being left, so a Back to it looked like a step within
     the page and was let through (automation e2e E29, measured on the demo 2026-12-25) */
  const hereRef = useRef<string | null>(null);
  /* the browser is on its way back to this page after a caught step: the address is the other page's until it arrives */
  const returningRef = useRef(false);
  useEffect(() => {
    activeRef.current = active;
    confirmRef.current = confirm;
    if (typeof window !== 'undefined' && !returningRef.current) hereRef.current = window.location.pathname;
  });

  /* links */
  useEffect(() => {
    if (typeof document === 'undefined') return;
    let replaying: Element | null = null;
    const onClick = (e: MouseEvent) => {
      if (!activeRef.current || leavingRef.current || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const anchor = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!anchor || anchor === replaying || (anchor.target && anchor.target !== '_self') || anchor.hasAttribute('download')) return;
      const to = new URL(anchor.href, window.location.href);
      if (to.origin !== window.location.origin || to.pathname === window.location.pathname) return;
      e.preventDefault();
      e.stopPropagation();
      void confirmRef.current().then((ok) => {
        if (!ok) return;
        if (anchor.isConnected) {
          replaying = anchor;
          try { anchor.click(); } finally { replaying = null; }
        } else {
          leavingRef.current = true;
          window.location.assign(to.href);
        }
      });
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  /* Back and Forward */
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (hereRef.current === null) hereRef.current = window.location.pathname;
    /* "Leave" retakes the step: let it through once */
    let passing = false;
    let asking = false;
    const onPopState = (e: PopStateEvent) => {
      const now = window.location.pathname;
      if (returningRef.current) {
        returningRef.current = false;
        // the return to this page is not the router's step either
        if (now === hereRef.current) { e.stopImmediatePropagation(); return; }
        hereRef.current = now; // a jump of several entries did not come back here: the router takes it as it is
        return;
      }
      if (passing) { passing = false; hereRef.current = now; return; }
      if (now === hereRef.current) return; // within the page
      if (!activeRef.current || leavingRef.current) { hereRef.current = now; return; }
      e.stopImmediatePropagation();
      returningRef.current = true;
      window.history.go(1);
      if (asking) return;
      asking = true;
      void confirmRef.current().then((ok) => {
        asking = false;
        if (!ok) return;
        passing = true;
        window.history.go(-1);
      });
    };
    // the shared listener added before the router's (installNavigationGuardRoot), else one of its own
    const root = (window as unknown as RootHolder)[ROOT_KEY];
    if (root) {
      root.add(onPopState);
      return () => { root.delete(onPopState); };
    }
    window.addEventListener('popstate', onPopState, true);
    return () => window.removeEventListener('popstate', onPopState, true);
  }, []);

  return useCallback(() => leavingRef.current, []);
}

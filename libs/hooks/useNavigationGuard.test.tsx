/**
 * The root listener of the navigation guard (automation e2e E29, traced on the demo 2026-12-25): on the window the browser calls
 * `popstate` listeners in the order they were added, and a router adds its own when the app starts, before any page's guard. The
 * router here listens in the capture phase so jsdom keeps that order too (jsdom calls capture listeners at the target first).
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import { installNavigationGuardRoot, useNavigationGuard } from './useNavigationGuard';

function Page({ confirm }: { confirm: () => Promise<boolean> }) {
  useNavigationGuard(true, confirm);
  return null;
}

const router = vi.fn();
afterEach(() => { cleanup(); window.removeEventListener('popstate', router, true); router.mockClear(); });

const start = () => {
  window.history.replaceState({}, '', '/admin/automation');
  window.history.pushState({}, '', '/admin/automation/f1');
};
const back = () => act(async () => { window.history.back(); await new Promise((r) => setTimeout(r, 50)); });

describe('useNavigationGuard and a router that listened first', () => {
  it('without the root the router sees the step before the guard can stop it (the limit the root lifts)', async () => {
    start();
    window.addEventListener('popstate', router, true);
    const confirm = vi.fn(async () => false);
    render(<Page confirm={confirm} />);
    await back();
    expect(router).toHaveBeenCalled();
  });

  it('with the root installed when the app loads, the router never sees a caught step and the viewer is asked', async () => {
    installNavigationGuardRoot();
    installNavigationGuardRoot(); // twice is once
    start();
    window.addEventListener('popstate', router, true);
    const confirm = vi.fn(async () => false);
    render(<Page confirm={confirm} />);
    await back();
    expect(confirm).toHaveBeenCalledTimes(1);
    await act(async () => { await new Promise((r) => setTimeout(r, 50)); });
    expect(window.location.pathname).toBe('/admin/automation/f1');
    expect(router).not.toHaveBeenCalled();
  });
});

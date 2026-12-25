/**
 * E11 and E29 of the next-boilerplate automation editor's e2e matrix (docs/audits/2026-12-23-automation-editor-matrix.md), pinned
 * with `it.fails` first and fixed 2026-12-24 (`libs/hooks/useNavigationGuard.ts`).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useLeaveGuard } from './useLeaveGuard';

/* stands for the host's router: it listens for `popstate` like any router does (bubbling, on the window) */
const router = vi.fn();
beforeEach(() => {
  window.history.replaceState({}, '', '/admin/automation');
  window.history.pushState({}, '', '/admin/automation/f1');
  router.mockClear();
  window.addEventListener('popstate', router);
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); window.removeEventListener('popstate', router); });

function Page({ active, onNav }: { active: boolean; onNav?: () => void }) {
  useLeaveGuard(active, 'Leave without saving?');
  // a link of the app around the editor (the side menu), not one of the editor's own
  return (
    <nav>
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a plain link stands for any link of the host app */}
      <a href="/admin/settings" onClick={(e) => { e.preventDefault(); onNav?.(); }}>Settings</a>
    </nav>
  );
}

const back = () => act(() => { window.history.back(); });

describe('useLeaveGuard: browser Back with an unsaved change (was E29)', () => {
  it('asks, keeps the router from seeing the step and returns to the page', async () => {
    render(<Page active />);
    back();
    expect(await screen.findByText('Leave without saving?', {}, { timeout: 1000 })).toBeInTheDocument();
    await waitFor(() => expect(window.location.pathname).toBe('/admin/automation/f1'));
    expect(router).not.toHaveBeenCalled();
  });

  it('"Stay" stays on the page; "Leave" takes the step for the router', async () => {
    const user = userEvent.setup();
    render(<Page active />);
    back();
    await user.click(await screen.findByRole('button', { name: 'Stay' }));
    await waitFor(() => expect(window.location.pathname).toBe('/admin/automation/f1'));
    expect(router).not.toHaveBeenCalled();
    back();
    await user.click(await screen.findByRole('button', { name: 'Leave' }));
    await waitFor(() => expect(window.location.pathname).toBe('/admin/automation'));
    expect(router).toHaveBeenCalledTimes(1);
  });

  it('asks also when the page mounted before the router wrote its address (Next mounts first; E29 on the demo)', async () => {
    // the list is on screen; the router mounts the editor, then writes the editor's address
    window.history.replaceState({}, '', '/admin/automation');
    const { rerender } = render(<Page active={false} />);
    window.history.pushState({}, '', '/admin/automation/f1');
    // the first edit turns the guard on
    rerender(<Page active />);
    back();
    expect(await screen.findByText('Leave without saving?', {}, { timeout: 1000 })).toBeInTheDocument();
    await waitFor(() => expect(window.location.pathname).toBe('/admin/automation/f1'));
    expect(router).not.toHaveBeenCalled();
  });

  it('does not ask when nothing is unsaved, nor for a step within the page', async () => {
    const { rerender } = render(<Page active={false} />);
    back();
    await waitFor(() => expect(router).toHaveBeenCalledTimes(1));
    expect(window.location.pathname).toBe('/admin/automation');
    window.history.pushState({}, '', '/admin/automation?tab=a');
    window.history.pushState({}, '', '/admin/automation?tab=b');
    rerender(<Page active />);
    back();
    await waitFor(() => expect(router).toHaveBeenCalledTimes(2));
    expect(window.location.search).toBe('?tab=a');
    expect(screen.queryByText('Leave without saving?')).toBeNull();
  });
});

describe('useLeaveGuard: a link of the app around the editor (was E11)', () => {
  it('asks before the link leaves, and follows it after "Leave"', async () => {
    const user = userEvent.setup();
    const onNav = vi.fn();
    render(<Page active onNav={onNav} />);
    const ev = fireEvent.click(screen.getByRole('link', { name: 'Settings' }));
    expect(ev, 'the click went through').toBe(false);
    expect(onNav, 'the host saw the click').not.toHaveBeenCalled();
    await user.click(await screen.findByRole('button', { name: 'Leave' }));
    expect(onNav).toHaveBeenCalledTimes(1);
  });

  it('lets the link go at once when nothing is unsaved', () => {
    const onNav = vi.fn();
    render(<Page active={false} onNav={onNav} />);
    fireEvent.click(screen.getByRole('link', { name: 'Settings' }));
    expect(onNav).toHaveBeenCalledTimes(1);
  });
});

import { describe, it, expect } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AppShell } from './AppShell';

describe('AppShell', () => {
  it('printing prints the page alone: the side menu and the top bar are print-hidden and the height and scroll limits are lifted', () => {
    const { container } = render(
      <AppShell sidebar={<nav>side</nav>} topbar={<div>top</div>} logo={<span>Logo</span>}>body</AppShell>,
    );
    expect(container.querySelector('aside')).toHaveClass('print:hidden');
    expect(container.querySelector('header')).toHaveClass('print:hidden');
    expect(container.firstElementChild).toHaveClass('print:h-auto', 'print:overflow-visible');
    expect(screen.getByRole('main')).toHaveClass('print:overflow-visible');
    expect(screen.getByRole('main')).toHaveTextContent('body');
  });

  it('names the menu button in the host\'s language', () => {
    render(<AppShell sidebar={<nav>side</nav>} topbar={<div>top</div>} openSidebarLabel="Menüyü aç">body</AppShell>);
    expect(screen.getByRole('button', { name: 'Menüyü aç' })).toBeInTheDocument();
  });

  it('closes the mobile drawer when the shown view changes without a route', async () => {
    const shell = (view: string) => <AppShell activeView={view} sidebar={<nav>side</nav>} topbar={<div>top</div>}>body</AppShell>;
    const { rerender } = render(shell('home'));
    fireEvent.click(screen.getByRole('button', { name: 'Open sidebar' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    rerender(shell('rooms'));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { PartnerCompany, PartnerYearFigures } from '../types';
import { PartnerCompanyHeader } from './PartnerCompanyHeader';
import { PartnerFigures } from './PartnerFigures';
import { PartnerProjectList } from './PartnerProjectList';
import { PartnerRenewalList } from './PartnerRenewalList';

const company: PartnerCompany = { name: 'Northwind Automation', status: 'active', typeLabel: 'Distributor', country: 'Netherlands', website: 'https://northwind.example/about' };
const figures: PartnerYearFigures = { completed: { year: 2, total: 5 }, open: { count: 1, registered: 7 } };

describe('PartnerFigures', () => {
  it('shows only the figures the host gives', () => {
    render(<PartnerFigures figures={figures} />);
    expect(screen.getAllByRole('term').map((t) => t.textContent)).toEqual(['Projects completed this year', 'Open projects']);
    expect(screen.queryByText(/Estimated gain/)).not.toBeInTheDocument();
  });

  it('keeps currencies apart and explains the gain', () => {
    render(
      <PartnerFigures
        figures={{
          ...figures,
          renewals: { year: 1, ending: 3, days: 90 },
          gain: { year: [{ amount: 720, currency: 'EUR' }, { amount: 1500, currency: 'USD' }], total: [] },
          level: { name: 'Distributor', discount: 0 },
          memberSince: '2026-12-26',
          nextReviewAt: '2027-12-26',
        }}
      />,
    );
    expect(screen.getByText('€720 + $1,500')).toBeInTheDocument();
    expect(screen.getByText('Since you joined: 0')).toBeInTheDocument();
    expect(screen.getByText('Ending in the next 90 days: 3')).toBeInTheDocument();
    expect(screen.getByText('0 %')).toBeInTheDocument();
    expect(screen.getByText('Next review: Dec 26, 2027')).toBeInTheDocument();
    expect(screen.getByText(/the list price of the codes/)).toBeInTheDocument();
  });
});

describe('PartnerCompanyHeader', () => {
  it('shows the company, and no logo form without onLogoSave', () => {
    render(<PartnerCompanyHeader company={company} />);
    expect(screen.getByRole('link', { name: 'northwind.example' })).toHaveAttribute('href', company.website);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('never links a website that is not http(s)', () => {
    render(<PartnerCompanyHeader company={{ ...company, website: 'javascript:alert(1)' }} />);
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('saves the picked logo and closes the form', async () => {
    const save = vi.fn().mockResolvedValue(undefined);
    render(<PartnerCompanyHeader company={company} onLogoSave={save} onLogoRemove={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Add your logo' }));
    expect(screen.getByRole('button', { name: 'Save logo' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Remove logo' })).not.toBeInTheDocument();
    const file = new File(['x'], 'logo.png', { type: 'image/png' });
    await userEvent.upload(screen.getByLabelText(/Company logo/), file);
    await userEvent.click(screen.getByRole('button', { name: 'Save logo' }));
    expect(save).toHaveBeenCalledWith(file);
    expect(screen.queryByRole('button', { name: 'Save logo' })).not.toBeInTheDocument();
  });

  it('refuses an SVG', async () => {
    render(<PartnerCompanyHeader company={company} onLogoSave={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Add your logo' }));
    await userEvent.upload(screen.getByLabelText(/Company logo/), new File(['<svg/>'], 'logo.svg', { type: 'image/svg+xml' }), { applyAccept: false });
    expect(screen.getByRole('button', { name: 'Save logo' })).toBeDisabled();
  });

  it('removes a logo it has', async () => {
    const remove = vi.fn();
    render(<PartnerCompanyHeader company={{ ...company, logo: '/logo.png' }} onLogoSave={vi.fn()} onLogoRemove={remove} />);
    expect(screen.getByRole('img', { name: company.name })).toHaveAttribute('src', '/logo.png');
    await userEvent.click(screen.getByRole('button', { name: 'Change logo' }));
    await userEvent.click(screen.getByRole('button', { name: 'Remove logo' }));
    expect(remove).toHaveBeenCalledOnce();
  });
});

describe('the lists', () => {
  it('names the integrator that registered a project', async () => {
    const register = vi.fn();
    render(
      <PartnerProjectList
        onRegister={register}
        projects={[{ id: '1', customer: 'Lyon Cold Store', country: 'France', statusLabel: 'Won', tone: 'success', date: '2026-12-26', registeredBy: 'Delta Controls' }]}
      />,
    );
    const table = screen.getByRole('table');
    expect(within(table).getByText('Delta Controls')).toBeInTheDocument();
    expect(within(table).getByText('Dec 26, 2026')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Register a deal' }));
    expect(register).toHaveBeenCalledOnce();
  });

  it('shows only the end of a code, and says how far it looked when nothing ends', () => {
    const { rerender } = render(<PartnerRenewalList renewals={[{ id: '1', packageName: 'Pro, 12 months', codeHint: '7KA1', endsAt: '2027-01-20' }]} />);
    expect(screen.getByText('…7KA1')).toBeInTheDocument();
    rerender(<PartnerRenewalList renewals={[]} days={30} />);
    expect(screen.getByText('No customer package ends in the next 30 days.')).toBeInTheDocument();
  });
});

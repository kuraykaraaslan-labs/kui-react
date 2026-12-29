import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { PricingGrid } from './PricingGrid';
import type { PricingPlan } from '../types';

afterEach(cleanup);

const plan = (planId: string, extra: Partial<PricingPlan> = {}): PricingPlan => ({
  planId, name: planId, price: 10, currency: 'USD', interval: 'MONTHLY', features: ['A feature'], ...extra,
});

const cardOf = (name: string) => screen.getByRole('heading', { name }).closest('[data-variant]');

describe('PricingGrid', () => {
  it('shows a single contact-sales plan as a full-width band when there are more than four plans', () => {
    render(<PricingGrid title="Pricing" showIntervalToggle={false}
      plans={[plan('free', { price: 0 }), plan('mini'), plan('starter'), plan('pro'), plan('enterprise', { contactSales: true })]} />);
    expect(cardOf('enterprise')).toHaveAttribute('data-variant', 'band');
    expect(cardOf('enterprise')).toHaveClass('sm:col-span-full');
    expect(cardOf('pro')).toHaveAttribute('data-variant', 'card');
    expect(cardOf('enterprise')?.parentElement).toHaveClass('lg:grid-cols-4');
    expect(screen.getByText('Custom')).toBeInTheDocument();
  });

  it('keeps every plan a card when four plans fit one row', () => {
    render(<PricingGrid title="Pricing" showIntervalToggle={false}
      plans={[plan('mini'), plan('starter'), plan('pro'), plan('enterprise', { contactSales: true })]} />);
    expect(cardOf('enterprise')).toHaveAttribute('data-variant', 'card');
  });

  it('keeps cards when more than one plan is priced by the sales team', () => {
    render(<PricingGrid title="Pricing" showIntervalToggle={false}
      plans={[plan('a'), plan('b'), plan('c'), plan('d', { contactSales: true }), plan('e', { contactSales: true })]} />);
    expect(cardOf('d')).toHaveAttribute('data-variant', 'card');
    expect(cardOf('e')).toHaveAttribute('data-variant', 'card');
  });

  it('speaks another language and writes its prices', () => {
    render(<PricingGrid title="Fiyatlar" locale="tr-TR" labels={{ popular: 'En çok seçilen', monthly: '/ ay', custom: 'Teklif' }}
      plans={[plan('a', { isPopular: true, currency: 'TRY', price: 1200 }), plan('b', { contactSales: true })]} />);
    expect(screen.getByText('En çok seçilen')).toBeInTheDocument();
    expect(screen.getByText('/ ay')).toBeInTheDocument();
    expect(screen.getByText('Teklif')).toBeInTheDocument();
    expect(screen.getByText('₺1.200')).toBeInTheDocument();
  });
});

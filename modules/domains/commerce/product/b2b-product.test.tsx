import type { ComponentProps } from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { ProductSpecTable } from './ProductSpecTable';
import { ProductDownloadList } from './ProductDownloadList';
import { ProductOrderingTable } from './ProductOrderingTable';
import { ProductLifecycleBadge } from './ProductLifecycleBadge';
import { ProductCertificationList } from './ProductCertificationList';
import { ProductKeyFacts } from './ProductKeyFacts';
import { ProductSectionNav } from './ProductSectionNav';
import type { ProductDocument } from '../types';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('ProductSpecTable', () => {
  it('renders one table per group with row headers and drops empty groups', () => {
    render(
      <ProductSpecTable
        groups={[
          { title: 'Power', rows: [{ label: 'Input', value: '9–36 V DC', hint: 'Reverse polarity protection' }] },
          { title: 'Empty', rows: [] },
        ]}
      />,
    );
    const tables = screen.getAllByRole('table');
    expect(tables).toHaveLength(1);
    expect(within(tables[0]).getByRole('rowheader', { name: 'Input' })).toBeTruthy();
    expect(screen.getByText('Reverse polarity protection')).toBeTruthy();
    expect(screen.queryByText('Empty')).toBeNull();
  });

  it('renders nothing without rows', () => {
    const { container } = render(<ProductSpecTable groups={[{ rows: [] }]} />);
    expect(container.firstChild).toBeNull();
  });
});

describe('ProductDownloadList', () => {
  const docs: ProductDocument[] = [
    { id: 'fw', kind: 'FIRMWARE', title: 'Firmware 3.2.0', href: '/fw.zip', format: 'ZIP', size: '18 MB', version: '3.2.0' },
    { id: 'ds', kind: 'DATASHEET', title: 'Datasheet', href: '/ds.pdf', format: 'PDF', size: '1.2 MB', language: 'EN' },
  ];

  it('puts the datasheet first and shows format, size and version before the click', () => {
    render(<ProductDownloadList documents={docs} />);
    const links = screen.getAllByRole('link');
    expect(links[0].getAttribute('href')).toBe('/ds.pdf');
    expect(links[0].textContent).toContain('PDF · 1.2 MB · EN');
    expect(links[1].textContent).toContain('Version 3.2.0');
  });

  it('groups by kind under headings', () => {
    render(<ProductDownloadList documents={docs} grouped />);
    expect(screen.getByRole('heading', { name: 'Datasheet' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Firmware' })).toBeTruthy();
  });

  it('says so when there are no documents', () => {
    render(<ProductDownloadList documents={[]} messages={{ empty: 'Nothing yet' }} />);
    expect(screen.getByText('Nothing yet')).toBeTruthy();
  });
});

describe('ProductOrderingTable', () => {
  const variants: ComponentProps<typeof ProductOrderingTable>['variants'] = [
    { code: 'EG-4210-L1-R', description: 'Standard', attributes: { wifi: '—' } },
    { code: 'EG-4210-L1-RW', description: 'With Wi-Fi', attributes: { wifi: '2.4 GHz' } },
    { code: 'EG-4200-L1-R', attributes: {}, lifecycle: 'NRND' },
  ];

  it('marks the current variant and shows a lifecycle only for non-active variants', () => {
    render(<ProductOrderingTable variants={variants} columns={[{ id: 'wifi', label: 'Wi-Fi' }]} current="EG-4210-L1-R" />);
    const rows = screen.getAllByRole('row');
    expect(rows[1].getAttribute('aria-current')).toBe('true');
    expect(rows[2].getAttribute('aria-current')).toBeNull();
    expect(screen.getByText('Not recommended for new designs')).toBeTruthy();
    expect(within(rows[3]).getByText('—')).toBeTruthy(); // missing attribute
  });

  it('copies an order code to the clipboard', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    render(<ProductOrderingTable variants={variants} />);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copy order code: EG-4210-L1-RW' }));
    });
    expect(writeText).toHaveBeenCalledWith('EG-4210-L1-RW');
  });
});

describe('ProductLifecycleBadge', () => {
  it('names the replacement and dates for an end-of-life product', () => {
    render(<ProductLifecycleBadge status="EOL" replacement={{ label: 'EG-4210', href: '/eg-4210' }} lastOrder="2026-12-31" />);
    expect(screen.getByText('End of life')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'EG-4210' }).getAttribute('href')).toBe('/eg-4210');
    expect(screen.getByText('2026-12-31')).toBeTruthy();
  });

  it('keeps an active product to the badge', () => {
    render(<ProductLifecycleBadge status="ACTIVE" replacement={{ label: 'X', href: '/x' }} />);
    expect(screen.queryByRole('link')).toBeNull();
  });
});

describe('ProductCertificationList and ProductKeyFacts', () => {
  const certs = [{ id: 'ce', mark: 'CE', name: 'CE marking', scope: 'RED', href: '/ce.pdf' }];

  it('shows a certificate link on cards but not on badges', () => {
    const { rerender } = render(<ProductCertificationList certifications={certs} />);
    expect(screen.getByRole('link', { name: /View certificate/ }).getAttribute('href')).toBe('/ce.pdf');
    rerender(<ProductCertificationList certifications={certs} variant="badges" />);
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.getByText('CE')).toBeTruthy();
  });

  it('pairs each value with its label', () => {
    render(<ProductKeyFacts facts={[{ label: 'Serial', value: 'RS485' }]} />);
    expect(screen.getByText('Serial').tagName).toBe('DT');
    expect(screen.getByText('RS485').tagName).toBe('DD');
  });
});

describe('ProductSectionNav', () => {
  it('links every section and marks the first as current before scrolling', () => {
    render(<ProductSectionNav sections={[{ id: 'a', label: 'Overview' }, { id: 'b', label: 'Specifications' }]} />);
    const links = screen.getAllByRole('link');
    expect(links.map((l) => l.getAttribute('href'))).toEqual(['#a', '#b']);
    expect(links[0].getAttribute('aria-current')).toBe('location');
  });

  it('renders nothing for a single section', () => {
    const { container } = render(<ProductSectionNav sections={[{ id: 'a', label: 'Overview' }]} />);
    expect(container.firstChild).toBeNull();
  });
});

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SeatMapPicker, buildSectionTree } from './index';

const tree = buildSectionTree(
  [{ sectionId: 's', venueId: 'v', name: 'Stalls', sortOrder: 0 }],
  [{ status: 'AVAILABLE', seat: { seatId: 'a1', sectionId: 's', row: 'A', number: '1', accessible: false, companionSeat: false } }],
  [{ eventSectionPricingId: 'p', eventId: 'e', sectionId: 's', name: 'Stalls', price: 1200, currency: 'EUR', soldCount: 0, active: true }],
);
const props = { sections: tree, selectedSeatIds: [], onSeatToggle() {}, mapShapes: [{ sectionId: 's', points: '0,0 9,0 9,9', labelX: 5, labelY: 5 }] };

describe('SeatMapPicker texts', () => {
  it('stays Turkish with lira when nothing is passed', () => {
    render(<SeatMapPicker {...props} />);
    expect(screen.getByText('Koltuk Haritası')).toBeInTheDocument();
    expect(screen.getByText('₺1.200')).toBeInTheDocument();
  });
  it('takes other texts and prices, and the space key opens a section', () => {
    render(<SeatMapPicker {...props} messages={{ title: 'Seats', leftShort: (n) => `${n} free`, back: 'Back' }} formatPrice={(n, c) => `${n} ${c}`} />);
    expect(screen.getByText('1200 EUR')).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole('button', { name: 'Stalls: 1 free' }), { key: ' ' });
    expect(screen.getByRole('button', { name: 'Back' })).toBeInTheDocument();
  });
  it('counts a standing area on the map and opens what the page gives for it', () => {
    const standing = [{ ...tree[0], seats: [], standing: { left: 40, total: 100 } }];
    render(<SeatMapPicker {...props} sections={standing} renderStanding={(n) => <p>How many for {n.section.name}?</p>} messages={{ leftShort: (n) => `${n} free` }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Stalls: 40 free' }));
    expect(screen.getByText('How many for Stalls?')).toBeInTheDocument();
  });
});

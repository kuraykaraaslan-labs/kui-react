'use client';
import { createContext, useContext } from 'react';

/** Every text of the seat map. The defaults are Turkish; pass the ones to change as `messages`. */
export type SeatMapMessages = {
  empty: string;
  emptySection: string;
  title: string;
  hint: string;
  map: string;
  back: string;
  stage: string;
  available: string;
  selected: string;
  held: string;
  sold: string;
  accessible: string;
  companion: string;
  free: string;
  perSeat: string;
  seat: (row: string, number: string) => string;
  /** Seats left, of how many when the section says so. */
  left: (available: number, total?: number) => string;
  /** The same on the map, where there is little room. */
  leftShort: (available: number, total: number) => string;
  count: (selected: number) => string;
  max: (max: number) => string;
};

export const SEAT_MAP_MESSAGES: SeatMapMessages = {
  empty: 'Koltuk verisi bulunamadı.',
  emptySection: 'Bu bölümde koltuk tanımlanmamış.',
  title: 'Koltuk Haritası',
  hint: 'Bölüme tıklayın → koltuk seçin',
  map: 'Mekan koltuk haritası',
  back: 'Haritaya dön',
  stage: 'Sahne / Saha',
  available: 'Müsait',
  selected: 'Seçili',
  held: 'Rezerve',
  sold: 'Dolu',
  accessible: 'Engelsiz',
  companion: 'Refakatçi',
  free: 'Ücretsiz',
  perSeat: 'koltuk başı',
  seat: (row, number) => `Sıra ${row} · Koltuk ${number}`,
  left: (available, total) => (total == null ? `${available} koltuk müsait` : `${available} / ${total} koltuk müsait`),
  leftShort: (available, total) => `${available}/${total} müsait`,
  count: (selected) => `${selected} koltuk seçili`,
  max: (max) => `/ ${max} max`,
};

export type SeatMapText = { m: SeatMapMessages; price: (price: number, currency: string) => string };

export const seatMapText = (messages?: Partial<SeatMapMessages>, formatPrice?: SeatMapText['price']): SeatMapText => {
  const m = { ...SEAT_MAP_MESSAGES, ...messages };
  const format = formatPrice ?? ((price: number) => `₺${price.toLocaleString('tr-TR')}`);
  return { m, price: (price, currency) => (price === 0 ? m.free : format(price, currency)) };
};

export const SeatMapTextContext = createContext<SeatMapText>(seatMapText());
export const useSeatMapText = () => useContext(SeatMapTextContext);

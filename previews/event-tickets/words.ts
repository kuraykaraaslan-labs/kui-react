// Every word of the preview, in both languages. The event, the hall and the visitor are made up.
import type { SeatMapMessages } from '@/modules/domains/event/SeatMapPicker';
import type { TicketCardMessages } from '@/modules/domains/event/TicketCard';
import type { Answer, SectionId } from './hall';

export type Lang = 'en' | 'tr';

const en = {
  title: 'Event tickets', event: 'Night of Strings', hall: 'Harbour Hall', city: 'Sample City', visitor: 'Sample visitor',
  sample: 'A demo: the event, the hall and the other buyers are made up.',
  back: 'Back to the page', reset: 'Start again', full: 'Full screen',
  steps: ['Seats', 'Payment', 'Tickets', 'Door'],
  sections: { stalls: 'Stalls', left: 'Left side', right: 'Right side', balcony: 'Balcony' } as Record<SectionId, string>,
  yours: 'Your seats', none: 'Choose a section on the map, then up to four seats. Other buyers are choosing too.',
  seat: (section: string, place: string) => `${section}, ${place}`,
  remove: (seat: string) => `Remove ${seat}`,
  total: 'Total', held: 'Held for you', heldText: 'Nobody else can take these seats while the clock runs.',
  expired: 'Your time ran out', expiredText: 'The seats went back on sale. Choose again.',
  skip: 'Let the time run out', review: 'Continue', change: 'Change seats',
  payTitle: 'Payment', payText: 'In a real shop the payment page opens here. This demo asks for nothing and sends nothing.', pay: 'Pay (demo)',
  ready: 'Your tickets are ready', readyText: 'Every ticket has a code of its own. The next step is the door.', toDoor: 'Go to the door',
  doorTitle: 'At the door', doorText: 'Scan a ticket. Then scan the same one again.', scan: 'Scan', toTickets: 'Back to the tickets',
  otherNight: 'A ticket for another evening',
  answers: {
    in: ['Welcome', 'The ticket is valid and is now marked as used.'],
    used: ['Already used', 'This ticket opened the door at'],
    other: ['Not for tonight', 'This ticket belongs to another evening.'],
  } as Record<Answer['result'], [string, string]>,
  qr: (code: string) => `QR code of ticket ${code}`,
  map: {
    title: 'Choose your seats', hint: 'Press a section, then a seat', map: 'Map of the hall', back: 'Back to the map', stage: 'STAGE',
    available: 'Free', selected: 'Yours', held: 'Someone is buying', sold: 'Sold', accessible: 'Wheelchair place', companion: 'Companion', free: 'Free of charge', perSeat: 'per seat',
    empty: 'No seats.', emptySection: 'No seats in this section.',
    seat: (row, number) => `Row ${row}, seat ${number}`,
    left: (n, total) => (total == null ? `${n} seats free` : `${n} of ${total} seats free`),
    leftShort: (n) => `${n} free`, count: (n) => (n === 1 ? '1 seat chosen' : `${n} seats chosen`), max: (n) => `of at most ${n}`,
  } as Partial<SeatMapMessages>,
  card: {
    ticket: 'TICKET', event: 'Event', date: 'Date', time: 'Time', venue: 'Venue', city: 'City', section: 'Section', seat: 'Seat', attendee: 'Name',
    status: { VALID: 'Valid', USED: 'Used', CANCELLED: 'Cancelled', REFUNDED: 'Refunded', TRANSFERRED: 'Transferred' },
  } as TicketCardMessages,
};

const tr: typeof en = {
  title: 'Etkinlik biletleri', event: 'Yaylılar Gecesi', hall: 'Liman Salonu', city: 'Örnek Şehir', visitor: 'Örnek ziyaretçi',
  sample: 'Bu bir demo: etkinlik, salon ve diğer alıcılar kurgudur.',
  back: 'Sayfaya dön', reset: 'Baştan başla', full: 'Tam ekran',
  steps: ['Koltuk', 'Ödeme', 'Bilet', 'Kapı'],
  sections: { stalls: 'Parter', left: 'Sol yan', right: 'Sağ yan', balcony: 'Balkon' },
  yours: 'Koltuklarınız', none: 'Haritadan bir bölüm, sonra en fazla dört koltuk seçin. Diğer alıcılar da seçim yapıyor.',
  seat: (section, place) => `${section}, ${place}`,
  remove: (seat) => `${seat} koltuğunu bırak`,
  total: 'Toplam', held: 'Sizin için ayrıldı', heldText: 'Süre işlerken bu koltukları başkası alamaz.',
  expired: 'Süreniz doldu', expiredText: 'Koltuklar yeniden satışa açıldı. Tekrar seçebilirsiniz.',
  skip: 'Süreyi doldur', review: 'Devam et', change: 'Koltukları değiştir',
  payTitle: 'Ödeme', payText: 'Gerçek bir mağazada burada ödeme sayfası açılır. Bu demo hiçbir bilgi istemez ve göndermez.', pay: 'Öde (demo)',
  ready: 'Biletleriniz hazır', readyText: 'Her biletin kendi kodu vardır. Sırada kapı var.', toDoor: 'Kapıya git',
  doorTitle: 'Kapıda', doorText: 'Bir bileti okutun. Sonra aynısını bir kez daha okutun.', scan: 'Okut', toTickets: 'Biletlere dön',
  otherNight: 'Başka bir akşamın bileti',
  answers: {
    in: ['Hoş geldiniz', 'Bilet geçerli; artık kullanıldı olarak işaretlendi.'],
    used: ['Daha önce kullanıldı', 'Bu biletle kapıdan geçiş saati:'],
    other: ['Bu akşam için değil', 'Bu bilet başka bir akşama ait.'],
  },
  qr: (code) => `${code} biletinin karekodu`,
  map: {
    title: 'Koltuklarınızı seçin', hint: 'Önce bölüme, sonra koltuğa basın', map: 'Salonun haritası', back: 'Haritaya dön', stage: 'SAHNE',
    available: 'Boş', selected: 'Sizin', held: 'Biri satın alıyor', sold: 'Satıldı', accessible: 'Tekerlekli sandalye yeri', companion: 'Refakatçi', free: 'Ücretsiz', perSeat: 'koltuk başı',
    empty: 'Koltuk yok.', emptySection: 'Bu bölümde koltuk yok.',
    seat: (row, number) => `${row} sırası, ${number} numara`,
    left: (n, total) => (total == null ? `${n} boş koltuk` : `${total} koltuğun ${n} tanesi boş`),
    leftShort: (n) => `${n} boş`, count: (n) => `${n} koltuk seçildi`, max: (n) => `(en fazla ${n})`,
  },
  card: {
    ticket: 'BİLET', event: 'Etkinlik', date: 'Tarih', time: 'Saat', venue: 'Mekân', city: 'Şehir', section: 'Bölüm', seat: 'Koltuk', attendee: 'Ad',
    status: { VALID: 'Geçerli', USED: 'Kullanıldı', CANCELLED: 'İptal', REFUNDED: 'İade', TRANSFERRED: 'Devredildi' },
  },
};

export const W = { en, tr };

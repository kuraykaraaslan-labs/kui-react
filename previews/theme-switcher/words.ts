// Every word of the preview in both languages. The shop, its people and its numbers are made up.
import type { PresetName, Theme } from './theme';

export type Lang = 'en' | 'tr';
export const SCREENS = ['panel', 'shop', 'form', 'chat'] as const;
export type Screen = (typeof SCREENS)[number];

const en = {
  locale: 'en-GB', currency: 'EUR',
  title: 'Theme switcher', back: 'Back to the page', full: 'Full screen', light: 'Light', dark: 'Dark', mode: 'Light or dark', surprise: 'Surprise me',
  sample: 'A demo: the shop and its numbers are made up, and nothing is saved or sent.',
  views: { theme: 'Try it', compare: 'Side by side', code: 'Code' }, view: 'View', controls: 'The theme',
  presets: 'Ready themes', names: { kui: 'KUI', forest: 'Forest', press: 'Press', candy: 'Candy', terminal: 'Terminal', clay: 'Clay', sea: 'Sea', grape: 'Grape' } as Record<PresetName, string>,
  brand: 'Your colour', pick: 'Choose a colour', hex: 'Colour code', wrong: 'Six digits, such as #0e7490',
  moved: (from: string, to: string) => `${from} is hard to read here, so text and buttons use ${to}.`, kept: 'Used as it is: it reads well.',
  tone: 'Greys', tones: { cool: 'Cool', plain: 'Plain', warm: 'Warm', brand: 'Tinted' } as Record<Theme['tone'], string>,
  corner: 'Corners', room: 'Room', rooms: { tight: 'Tight', normal: 'Normal', airy: 'Airy' } as Record<Theme['room'], string>,
  letters: 'Letters', letter: { page: 'Page', serif: 'Serif', mono: 'Mono', soft: 'Soft' } as Record<Theme['letters'], string>,
  reads: (n: number, low: string) => `All ${n} pairs of text and ground read well: the weakest is ${low}:1, and 4.5:1 is asked for.`,
  screens: { panel: 'Dashboard', shop: 'Shop', form: 'Settings', chat: 'Chat' } as Record<Screen, string>, screen: 'Sample screen',
  compareText: 'One card, eight themes, one page. Each theme is a set of values on one element, so they can even stand inside each other. Press one to use it.', use: (n: string) => `Use the theme ${n}`,
  codeText: 'This is the whole theme. No component changes: they read these values.', copy: 'Copy', copied: 'Copied', codeLabel: 'The theme as CSS',
  panel: { stats: [['Orders today', '128'], ['Sales', '€4,310'], ['New customers', '37'], ['Returns', '2']], sales: 'Sales this week', series: ['This week', 'Last week'], days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], goal: 'Goal of the month', goalText: '€62,400 of €80,000', orders: 'Latest orders', add: 'New order',
    rows: [['Mila Berg', 'Reading lamp', '€64', 'success', 'Delivered'], ['Jonas Keller', 'Oak shelf', '€180', 'info', 'On its way'], ['Ada Yalın', 'Wool blanket', '€92', 'warning', 'Being packed'], ['Noor Haddad', 'Desk clock', '€38', 'error', 'Payment failed']] as [string, string, string, 'success' | 'info' | 'warning' | 'error', string][] },
  shop: { small: 'Membership', title: 'Choose what fits you', text: 'Change or stop at any time.', labels: { popular: 'Most chosen', monthly: '/ month' }, plans: [['Friend', 'For now and then', 0, 'Orders in the app|Free pick-up', 'Start'], ['Regular', 'For every month', 9, 'Free delivery|Early access|One gift a year', 'Become a regular'], ['Studio', 'For a whole team', 29, 'Five people|One invoice|A contact of your own', 'Ask us']] as [string, string, number, string, string][],
    ticket: { ticket: 'TICKET', event: 'Event', date: 'Date', time: 'Time', venue: 'Hall', city: 'City', section: 'Section', seat: 'Seat', attendee: 'Guest', status: { VALID: 'Valid', USED: 'Used', CANCELLED: 'Cancelled', REFUNDED: 'Refunded', TRANSFERRED: 'Passed on' } }, event: 'An evening by the harbour', hall: 'Old Boathouse', city: 'Harbour town', section: 'Stalls', guest: 'Mila Berg' },
  form: { title: 'Your shop', text: 'What customers see.', name: 'Name of the shop', nameIs: 'Lamp & Oak', mail: 'E-mail', mailIs: 'hello@example', mailWrong: 'An ending is missing, such as .com', country: 'Country', countries: ['Germany', 'Türkiye', 'France'], open: 'Take orders', openText: 'Off means the shop shows a note.', news: 'Tell me about every order', pay: 'Payment', pays: ['Card', 'Invoice', 'Cash at pick-up'], stock: 'Warn me when less than this is left', ok: 'Saved', okText: 'The new opening hours are live.', warn: 'Two products have no picture.', save: 'Save', cancel: 'Cancel', remove: 'Close the shop' },
  chat: { title: 'Help', me: 'Mila', other: 'Jonas', status: 'usually answers in five minutes', write: 'Write a message', send: 'Send', lines: [['other', 'Hello Mila, how can I help?'], ['me', 'The lamp arrived, thank you! Can I still change the shade?'], ['other', 'Of course. Which colour would you like?'], ['me', 'The dark green one.'], ['other', 'It leaves today and is with you on Friday. Keep the old one.']] as ['me' | 'other', string][], reply: 'Noted! This is a demo, so nobody else reads it.' },
  card: { title: 'Oak shelf', text: 'Made to order in ten days.', badge: 'In stock', buy: 'Add', more: 'Details' },
};
const tr: typeof en = {
  locale: 'tr-TR', currency: 'TRY',
  title: 'Tema değiştirici', back: 'Sayfaya dön', full: 'Tam ekran', light: 'Açık', dark: 'Koyu', mode: 'Açık ya da koyu', surprise: 'Beni şaşırt',
  sample: 'Bu bir demo: dükkân ve sayıları kurgudur, hiçbir şey kaydedilmez ve gönderilmez.',
  views: { theme: 'Deneyin', compare: 'Yan yana', code: 'Kod' }, view: 'Görünüm', controls: 'Tema',
  presets: 'Hazır temalar', names: { kui: 'KUI', forest: 'Orman', press: 'Gazete', candy: 'Şeker', terminal: 'Terminal', clay: 'Kil', sea: 'Deniz', grape: 'Üzüm' },
  brand: 'Sizin renginiz', pick: 'Renk seçin', hex: 'Renk kodu', wrong: 'Altı hane yazın, örneğin #0e7490',
  moved: (from, to) => `${from} burada zor okunuyor; yazılar ve düğmeler ${to} kullanıyor.`, kept: 'Olduğu gibi kullanılıyor: rahat okunuyor.',
  tone: 'Griler', tones: { cool: 'Soğuk', plain: 'Yalın', warm: 'Sıcak', brand: 'Renkli' },
  corner: 'Köşeler', room: 'Boşluk', rooms: { tight: 'Dar', normal: 'Normal', airy: 'Ferah' },
  letters: 'Yazı tipi', letter: { page: 'Sayfanın', serif: 'Tırnaklı', mono: 'Daktilo', soft: 'Yumuşak' },
  reads: (n, low) => `Yazı ve zeminden oluşan ${n} çiftin hepsi rahat okunuyor: en zayıfı ${low}:1, istenen 4,5:1.`,
  screens: { panel: 'Pano', shop: 'Mağaza', form: 'Ayarlar', chat: 'Sohbet' }, screen: 'Örnek ekran',
  compareText: 'Tek kart, sekiz tema, tek sayfa. Her tema tek bir öğeye verilen değerlerdir; bu yüzden iç içe bile durabilirler. Kullanmak için birine basın.', use: (n) => `${n} temasını kullan`,
  codeText: 'Temanın tamamı bu. Hiçbir bileşen değişmez; hepsi bu değerleri okur.', copy: 'Kopyala', copied: 'Kopyalandı', codeLabel: 'CSS olarak tema',
  panel: { stats: [['Bugünkü siparişler', '128'], ['Satış', '₺86.200'], ['Yeni müşteriler', '37'], ['İadeler', '2']], sales: 'Bu haftanın satışları', series: ['Bu hafta', 'Geçen hafta'], days: ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'], goal: 'Ayın hedefi', goalText: '₺1.600.000 hedefin ₺1.248.000’ı', orders: 'Son siparişler', add: 'Yeni sipariş',
    rows: [['Mila Berk', 'Okuma lambası', '₺1.280', 'success', 'Teslim edildi'], ['Can Keskin', 'Meşe raf', '₺3.600', 'info', 'Yolda'], ['Ada Yalın', 'Yün battaniye', '₺1.840', 'warning', 'Hazırlanıyor'], ['Nur Haddad', 'Masa saati', '₺760', 'error', 'Ödeme alınamadı']] },
  shop: { small: 'Üyelik', title: 'Size uyanı seçin', text: 'İstediğiniz zaman değiştirin ya da bırakın.', labels: { popular: 'En çok seçilen', monthly: '/ ay' }, plans: [['Dost', 'Arada bir uğrayanlara', 0, 'Uygulamadan sipariş|Ücretsiz teslim alma', 'Başla'], ['Müdavim', 'Her ay gelenlere', 180, 'Ücretsiz teslimat|Erken erişim|Yılda bir hediye', 'Müdavim ol'], ['Stüdyo', 'Bütün ekibe', 580, 'Beş kişi|Tek fatura|Size özel yetkili', 'Bize sorun']],
    ticket: { ticket: 'BİLET', event: 'Etkinlik', date: 'Tarih', time: 'Saat', venue: 'Salon', city: 'Şehir', section: 'Bölüm', seat: 'Koltuk', attendee: 'Konuk', status: { VALID: 'Geçerli', USED: 'Kullanıldı', CANCELLED: 'İptal', REFUNDED: 'İade', TRANSFERRED: 'Devredildi' } }, event: 'Limanda bir akşam', hall: 'Eski Kayıkhane', city: 'Liman kenti', section: 'Parter', guest: 'Mila Berk' },
  form: { title: 'Dükkânınız', text: 'Müşterilerin gördükleri.', name: 'Dükkânın adı', nameIs: 'Lamba ve Meşe', mail: 'E-posta', mailIs: 'merhaba@ornek', mailWrong: 'Sonu eksik, örneğin .com', country: 'Ülke', countries: ['Türkiye', 'Almanya', 'Fransa'], open: 'Sipariş al', openText: 'Kapalıyken dükkânda bir not görünür.', news: 'Her siparişte bana haber ver', pay: 'Ödeme', pays: ['Kart', 'Fatura', 'Teslim alırken nakit'], stock: 'Stok bunun altına inince uyar', ok: 'Kaydedildi', okText: 'Yeni çalışma saatleri yayında.', warn: 'İki ürünün resmi yok.', save: 'Kaydet', cancel: 'Vazgeç', remove: 'Dükkânı kapat' },
  chat: { title: 'Yardım', me: 'Mila', other: 'Can', status: 'genellikle beş dakikada yanıtlar', write: 'Bir mesaj yazın', send: 'Gönder', lines: [['other', 'Merhaba Mila, nasıl yardımcı olabilirim?'], ['me', 'Lamba geldi, teşekkürler! Başlığını hâlâ değiştirebilir miyim?'], ['other', 'Elbette. Hangi rengi istersiniz?'], ['me', 'Koyu yeşil olanı.'], ['other', 'Bugün yola çıkıyor, cuma günü sizde. Eskisi de sizde kalsın.']], reply: 'Not aldım! Bu bir demo, başka kimse okumuyor.' },
  card: { title: 'Meşe raf', text: 'Siparişle on günde yapılır.', badge: 'Stokta', buy: 'Ekle', more: 'Ayrıntılar' },
};
export const W = { en, tr };

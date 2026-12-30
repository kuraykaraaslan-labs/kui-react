// The made-up country the demo sells tickets in: its cities, halls, artists, events and texts, in both languages.
import type { Section } from './world';

export type Lang = 'en' | 'tr';
type T = { en: string; tr: string };
const t = (en: string, tr: string): T => ({ en, tr });

export const CATEGORIES = ['concert', 'theatre', 'standup', 'festival', 'sport', 'conference'] as const;
export type Category = (typeof CATEGORIES)[number];

/** Each city keeps its own clock: a night starts at the hall's time, wherever the visitor sits. */
export const CITIES = [
  { id: 'harbour', name: t('Harbour City', 'Limanşehir'), country: 'coast', zone: 'Europe/Istanbul' },
  { id: 'lake', name: t('Lake Town', 'Göl Kasabası'), country: 'coast', zone: 'Europe/Istanbul' },
  { id: 'far', name: t('Far Shore', 'Uzakkıyı'), country: 'west', zone: 'America/New_York' },
];
export const COUNTRIES = [{ id: 'coast', name: t('Sample Coast', 'Örnek Kıyı') }, { id: 'west', name: t('Sample West', 'Örnek Batı') }];

type Drawn = Omit<Section, 'name'> & { name: T };
const seats = (id: string, name: T, box: [number, number, number, number], rows: number, cols: number, more: Partial<Omit<Section, 'name'>> = {}): Drawn => ({ id, name, kind: 'seats', x: box[0], y: box[1], w: box[2], h: box[3], turn: 0, form: 'box', rows, cols, capacity: 0, ...more });
const floor = (id: string, name: T, box: [number, number, number, number], capacity: number, more: Partial<Omit<Section, 'name'>> = {}): Drawn => ({ ...seats(id, name, box, 0, 0, more), kind: 'standing', capacity });
const STALLS = t('Stalls', 'Parter'), LEFT = t('Left side', 'Sol yan'), RIGHT = t('Right side', 'Sağ yan'), BALCONY = t('Balcony', 'Balkon'), FLOOR = t('Floor', 'Ayakta alan');
export const VENUES: { id: string; name: T; city: string; street: T; about: T; sections: Drawn[]; loose: { section: string; seats: number }[] }[] = [
  {
    id: 'hall', name: t('Harbour Hall', 'Liman Salonu'), city: 'harbour', street: t('1 Quay Street', 'Rıhtım Sokağı 1'), about: t('An old customs house by the water, with a wooden floor and a balcony.', 'Su kenarında eski bir gümrük binası; ahşap zemini ve bir balkonu var.'), loose: [],
    sections: [seats('stalls', STALLS, [110, 78, 240, 158], 8, 9, { form: 'fan' }), seats('left', LEFT, [10, 82, 88, 150], 6, 5, { turn: -6 }), seats('right', RIGHT, [362, 82, 88, 150], 6, 5, { turn: 6 }), seats('balcony', BALCONY, [24, 266, 412, 106], 5, 9, { form: 'fan' })],
  },
  {
    id: 'arena', name: t('Lake Stage', 'Göl Sahnesi'), city: 'lake', street: t('Shore Road 40', 'Sahil Yolu 40'), about: t('An open-air stage on the lake. The floor is standing, the two stands have seats.', 'Göl kıyısında açık hava sahnesi. Alan ayakta, iki tribün koltuklu.'), loose: [{ section: 'east-old', seats: 18 }],
    sections: [floor('floor', FLOOR, [130, 82, 200, 170], 420, { form: 'round' }), seats('west', t('West stand', 'Batı tribünü'), [14, 92, 96, 190], 7, 6, { turn: 4 }), seats('east', t('East stand', 'Doğu tribünü'), [350, 92, 96, 190], 7, 6, { turn: -4 }), seats('north', t('North stand', 'Kuzey tribünü'), [130, 290, 200, 76], 0, 0, { off: true })],
  },
  {
    id: 'club', name: t('Pier Club', 'İskele Kulüp'), city: 'far', street: t('Pier 7', 'İskele 7'), about: t('A small room for late sets. Most of the evening is spent standing.', 'Gece konserleri için küçük bir mekân. Akşamın çoğu ayakta geçer.'), loose: [],
    sections: [floor('room', t('Room', 'Salon'), [70, 84, 320, 160], 160), seats('gallery', t('Gallery', 'Galeri'), [70, 270, 320, 90], 3, 10)],
  },
];

export const ARTISTS: { id: string; name: T; about: T; hue: number }[] = [
  { id: 'strings', name: t('Harbour Strings', 'Liman Yaylıları'), about: t('Fourteen players, no conductor. They began by playing for the ferries.', 'On dört müzisyen, şef yok. İlk konserlerini vapurlar için verdiler.'), hue: 250 },
  { id: 'boats', name: t('The Paper Boats', 'Kâğıt Gemiler'), about: t('Four friends, two guitars and a drum kit that has seen better days.', 'Dört arkadaş, iki gitar ve daha iyi günler görmüş bir davul.'), hue: 200 },
  { id: 'lamp', name: t('Lamp Theatre', 'Lamba Tiyatrosu'), about: t('A small company that builds its sets in front of the audience.', 'Dekorunu seyircinin önünde kuran küçük bir topluluk.'), hue: 35 },
  { id: 'engine', name: t('Quiet Engine', 'Sessiz Motor'), about: t('Slow electronic music, made on machines that hum.', 'Uğuldayan makinelerle yapılan ağır elektronik müzik.'), hue: 310 },
  { id: 'mic', name: t('One Microphone', 'Tek Mikrofon'), about: t('Three comedians, ten minutes each, one microphone.', 'Üç komedyen, onar dakika, tek mikrofon.'), hue: 10 },
];

export const EVENTS: { id: string; name: T; category: Category; artists: string[]; about: T; hue: number }[] = [
  { id: 'strings', name: t('Night of Strings', 'Yaylılar Gecesi'), category: 'concert', artists: ['strings'], hue: 250, about: t('Two hours of strings, from slow to very fast. The hall lights stay off until the last note.', 'Ağırdan çok hızlıya iki saat yaylı müziği. Salonun ışıkları son notaya kadar kapalı.') },
  { id: 'boats', name: t('Songs for Low Water', 'Sığ Su Şarkıları'), category: 'concert', artists: ['boats', 'engine'], hue: 200, about: t('The new record from beginning to end, then the old songs everyone came for.', 'Yeni albüm baştan sona, ardından herkesin beklediği eski şarkılar.') },
  { id: 'lamp', name: t('The Lamp Keeper', 'Fenerci'), category: 'theatre', artists: ['lamp'], hue: 35, about: t('One keeper, one storm and a visitor who should not be there. Ninety minutes, no interval.', 'Bir fenerci, bir fırtına ve orada olmaması gereken bir misafir. Doksan dakika, arasız.') },
  { id: 'fest', name: t('Lake Festival', 'Göl Festivali'), category: 'festival', artists: ['boats', 'strings', 'engine'], hue: 160, about: t('Three bands, food by the water and the last bus at one.', 'Üç grup, su kenarında yemek ve gece birde son otobüs.') },
  { id: 'mic', name: t('One Microphone', 'Tek Mikrofon'), category: 'standup', artists: ['mic'], hue: 10, about: t('New jokes, tried on you first.', 'Yeni espriler; ilk siz duyuyorsunuz.') },
  { id: 'engine', name: t('Late Set', 'Gece Seti'), category: 'concert', artists: ['engine'], hue: 310, about: t('One long piece in the dark. Come in quietly, leave quietly.', 'Karanlıkta tek uzun parça. Sessizce gelin, sessizce çıkın.') },
  { id: 'cup', name: t('Lake Cup Final', 'Göl Kupası Finali'), category: 'sport', artists: [], hue: 125, about: t('Two teams, one cup, and a pitch laid over the open-air floor.', 'İki takım, bir kupa ve açık hava alanına serilen bir saha.') },
  { id: 'systems', name: t('Small Systems Day', 'Küçük Sistemler Günü'), category: 'conference', artists: [], hue: 225, about: t('Six talks about software that fits in one head.', 'Tek bir akla sığan yazılımlar üzerine altı konuşma.') },
];

/** Days from now, the hall's own hour, prices in whole units (euro; lira is written beside it) and how full it is. */
export const SESSIONS: { event: string; venue: string; day: number; hour: number; minute: number; prices: Record<string, [number, number]>; full: number; paused?: boolean; opens?: number }[] = [
  { event: 'strings', venue: 'hall', day: 3, hour: 20, minute: 30, prices: { stalls: [48, 1200], left: [36, 900], right: [36, 900], balcony: [22, 550] }, full: 0.42 },
  { event: 'strings', venue: 'hall', day: 4, hour: 20, minute: 30, prices: { stalls: [48, 1200], left: [36, 900], right: [36, 900], balcony: [22, 550] }, full: 0.27 },
  { event: 'strings', venue: 'hall', day: 5, hour: 15, minute: 0, prices: { stalls: [40, 1000], left: [30, 750], right: [30, 750], balcony: [18, 450] }, full: 0.15 },
  { event: 'boats', venue: 'arena', day: 9, hour: 21, minute: 0, prices: { floor: [29, 750], west: [44, 1100], east: [44, 1100] }, full: 0.61 },
  { event: 'boats', venue: 'club', day: 16, hour: 20, minute: 0, prices: { room: [24, 600], gallery: [34, 850] }, full: 0.33 },
  { event: 'lamp', venue: 'hall', day: 7, hour: 19, minute: 30, prices: { stalls: [30, 700], left: [24, 550], right: [24, 550], balcony: [14, 350] }, full: 0.5 },
  { event: 'lamp', venue: 'hall', day: 8, hour: 19, minute: 30, prices: { stalls: [30, 700], left: [24, 550], right: [24, 550], balcony: [14, 350] }, full: 0.18, paused: true },
  { event: 'fest', venue: 'arena', day: 24, hour: 14, minute: 0, prices: { floor: [55, 1400], west: [70, 1800], east: [70, 1800] }, full: 0.38 },
  { event: 'mic', venue: 'club', day: 2, hour: 21, minute: 30, prices: { room: [12, 300], gallery: [16, 400] }, full: 1 },
  { event: 'mic', venue: 'club', day: 11, hour: 21, minute: 30, prices: { room: [12, 300], gallery: [16, 400] }, full: 0.35 },
  { event: 'engine', venue: 'club', day: 13, hour: 23, minute: 0, prices: { room: [18, 450], gallery: [26, 650] }, full: 0.24 },
  { event: 'cup', venue: 'arena', day: 30, hour: 18, minute: 0, prices: { floor: [15, 380], west: [28, 700], east: [28, 700] }, full: 0, opens: 6 },
  { event: 'systems', venue: 'hall', day: 19, hour: 9, minute: 30, prices: { stalls: [90, 2200], left: [90, 2200], right: [90, 2200], balcony: [60, 1500] }, full: 0.2 },
];

export const POSTS: { id: string; title: T; text: T; category: 'news' | 'guide'; hue: number; draft?: boolean }[] = [
  { id: 'doors', category: 'guide', hue: 250, title: t('When do the doors open?', 'Kapılar ne zaman açılıyor?'), text: t('Entry starts one hour before the show. Your ticket carries the hall’s own time, so nothing changes when you travel from another time zone.\n\nHave the code ready on your phone. A ticket opens the door once.', 'Giriş, gösteriden bir saat önce başlar. Biletinizde salonun kendi saati yazar; başka bir saat diliminden gelseniz de değişmez.\n\nKodu telefonunuzda hazır tutun. Bir bilet kapıyı bir kez açar.') },
  { id: 'lake', category: 'news', hue: 160, title: t('Lake Festival: three bands, one afternoon', 'Göl Festivali: bir öğleden sonra, üç grup'), text: t('The floor opens at two. The last bus back to town leaves at one in the morning.\n\nThe stands are numbered, the floor is not: come early if you want to be in front.', 'Alan saat ikide açılıyor. Kasabaya son otobüs gece birde.\n\nTribünler numaralı, alan değil: önde durmak isterseniz erken gelin.') },
  { id: 'cup', category: 'news', hue: 125, title: t('Cup final tickets go on sale next week', 'Final biletleri haftaya satışta'), text: t('The sale opens for everyone at the same minute.', 'Satış herkes için aynı dakikada açılıyor.'), draft: true },
];

export const PEOPLE = ['Ada K.', 'Bora T.', 'Cem A.', 'Dana R.', 'Eli M.', 'Finn O.', 'Gül S.', 'Hana V.', 'Ivo P.', 'Jale D.', 'Kaya N.', 'Lena B.', 'Mert Y.', 'Nora E.', 'Ozan U.', 'Pia L.', 'Ren H.', 'Selin G.', 'Tomas W.', 'Umut Z.'];
/** How the platform's sample users sign in; the real one has eight such providers. */
export const SIGN_IN = ['Google', 'Apple', 'GitHub', 'e-mail'];

// Every word of the preview in both languages, with the form and the first content of each block. The bakery and the workshop are made up.
import type { FieldSchema } from '@/modules/app/SchemaForm/types';
import type { SchemaFormMessages } from '@/modules/app/SchemaForm/messages';
import type { OpeningHoursRow } from '@/modules/domains/landing/hours/OpeningHours';
import type { BlockType, Problem, Props, Registry } from './page';

export type Lang = 'en' | 'tr';
export const ICONS = ['bread-slice', 'mug-hot', 'cake-candles', 'wheat-awn', 'clock', 'truck', 'leaf', 'heart', 'bicycle', 'wrench', 'bolt', 'star', 'store', 'phone', 'calendar-check', 'hand-holding-heart'] as const;
export const PICTURES = ['shop', 'bread', 'harbour', 'bike', 'mask'] as const;
export const DEVICES = { desktop: 1200, tablet: 768, phone: 390 } as const;
export type Device = keyof typeof DEVICES;
export type Start = 'bakery' | 'workshop' | 'solidarity' | 'empty';

const field = {
  text: (label: string, more: Partial<FieldSchema> = {}): FieldSchema => ({ label, type: 'text', maxLength: 160, ...more }),
  long: (label: string): FieldSchema => ({ label, type: 'textarea', maxLength: 600 }),
  choice: (label: string, options: [string, string][], value = options[0][0]): FieldSchema => ({ label, type: 'select', display: 'segmented', value, options: options.map(([v, l]) => ({ value: v, label: l })) }),
  icon: (label: string): FieldSchema => ({ label, type: 'icon', value: 'star', options: [...ICONS] }),
  list: (label: string, fields: Record<string, FieldSchema>): FieldSchema => ({ label, type: 'repeater', fields }),
};
const f = {
  en: { title: 'Title', small: 'Line above', text: 'Text', button: 'Button', second: 'Second button', picture: 'Picture', none: 'None', items: 'Items', icon: 'Icon', columns: 'Columns', layout: 'Layout', side: 'Side by side', under: 'One under another',
    align: 'Position', left: 'Left', centre: 'Centre', caption: 'Caption', wide: 'Width', full: 'Full', page: 'Page', value: 'Value', label: 'Label', look: 'Look', band: 'Band', cards: 'Cards', quote: 'Quote', name: 'Name', role: 'Who it is',
    price: 'Price', every: 'Paid', month: 'Monthly', once: 'Once', points: 'What it includes, one a line', popular: 'Stands out', question: 'Question', answer: 'Answer', status: 'Say whether it is open now', note: 'Note', from: 'Weekdays from', to: 'Weekdays until', sunday: 'Open on Sunday', tone: 'Colour', brand: 'Brand', quiet: 'Quiet', cardsLook: 'Cards', lines: 'Lines' },
  tr: { title: 'Başlık', small: 'Üst satır', text: 'Metin', button: 'Düğme', second: 'İkinci düğme', picture: 'Resim', none: 'Yok', items: 'Öğeler', icon: 'Simge', columns: 'Sütun', layout: 'Yerleşim', side: 'Yan yana', under: 'Alt alta',
    align: 'Konum', left: 'Sol', centre: 'Orta', caption: 'Alt yazı', wide: 'Genişlik', full: 'Tam', page: 'Sayfa', value: 'Değer', label: 'Etiket', look: 'Görünüm', band: 'Şerit', cards: 'Kartlar', quote: 'Söz', name: 'Ad', role: 'Kim olduğu',
    price: 'Fiyat', every: 'Ödeme', month: 'Aylık', once: 'Tek sefer', points: 'İçindekiler, her satıra bir tane', popular: 'Öne çıkar', question: 'Soru', answer: 'Yanıt', status: 'Şu an açık mı göster', note: 'Not', from: 'Hafta içi açılış', to: 'Hafta içi kapanış', sunday: 'Pazar açık', tone: 'Renk', brand: 'Marka', quiet: 'Sakin', cardsLook: 'Kartlar', lines: 'Satırlar' },
};
const HOURS: [string, string][] = ['06:00', '07:00', '08:00', '09:00', '10:00', '16:00', '17:00', '18:00', '19:00', '20:00', '22:00'].map((t) => [t, t]);

function schemas(l: typeof f.en, pictures: string[]): Record<BlockType, Record<string, FieldSchema>> {
  const { text, long, choice, icon, list } = field;
  const picture = (none: boolean): FieldSchema => ({ label: l.picture, type: 'img', value: none ? 'none' : 'shop', options: [...(none ? [{ value: 'none', label: l.none }] : []), ...PICTURES.map((p, i) => ({ value: p, label: pictures[i] }))] });
  const head = { small: text(l.small), title: text(l.title), text: long(l.text) };
  return {
    hero: { ...head, button: text(l.button), second: text(l.second), picture: picture(true) },
    text: { title: text(l.title), text: long(l.text), align: choice(l.align, [['left', l.left], ['centre', l.centre]]) },
    image: { picture: picture(false), caption: text(l.caption), width: choice(l.wide, [['page', l.page], ['full', l.full]]) },
    features: { ...head, columns: choice(l.columns, [['2', '2'], ['3', '3'], ['4', '4']], '3'), layout: choice(l.look, [['card', l.cardsLook], ['inline', l.lines]]), items: list(l.items, { title: text(l.title), text: long(l.text), icon: icon(l.icon) }) },
    steps: { ...head, layout: choice(l.layout, [['horizontal', l.side], ['vertical', l.under]]), items: list(l.items, { title: text(l.title), text: long(l.text) }) },
    stats: { look: choice(l.look, [['band', l.band], ['cards', l.cards]]), items: list(l.items, { value: text(l.value), label: text(l.label) }) },
    voices: { ...head, items: list(l.items, { name: text(l.name), role: text(l.role), quote: long(l.quote) }) },
    prices: { ...head, items: list(l.items, { name: text(l.name), text: text(l.text), price: { label: l.price, type: 'number', value: 0, min: 0, max: 100000 }, every: choice(l.every, [['MONTHLY', l.month], ['ONCE', l.once]]), points: long(l.points), button: text(l.button), popular: { label: l.popular, type: 'boolean', value: false, placeholder: ' ' } }) },
    questions: { ...head, items: list(l.items, { question: text(l.question), answer: long(l.answer) }) },
    hours: { title: text(l.title), from: { ...choice(l.from, HOURS, '07:00'), display: 'dropdown', required: true }, to: { ...choice(l.to, HOURS, '18:00'), display: 'dropdown', required: true }, sunday: { label: l.sunday, type: 'boolean', value: false, placeholder: ' ' }, status: { label: l.status, type: 'boolean', value: true, placeholder: ' ' }, note: text(l.note) },
    call: { title: text(l.title), text: long(l.text), button: text(l.button), tone: choice(l.tone, [['brand', l.brand], ['quiet', l.quiet]]) },
    newsletter: { title: text(l.title), text: long(l.text), button: text(l.button) },
  };
}

const firstEn: Record<BlockType, Props> = {
  hero: { small: 'Open since six this morning', title: 'Bread worth getting up for', text: 'Sourdough, rolls and cakes from our own oven, baked through the night and on the shelf by seven.', button: 'Order for tomorrow', second: 'See the shop', picture: 'shop' },
  text: { title: 'Flour, water, salt and time', text: 'Our dough rests for a day and a half before it goes into the oven. That is the whole secret, and you can taste it.', align: 'centre' },
  image: { picture: 'bread', caption: 'The first tray of the morning', width: 'page' },
  features: { small: 'What we bake', title: 'Something for every table', text: 'Four ovens, one small team, and a counter that is empty by the evening.', columns: '3', layout: 'card', items: [
    { title: 'Sourdough', text: 'Rested for 36 hours, with a dark crust and a soft middle.', icon: 'bread-slice' }, { title: 'Cakes to order', text: 'For birthdays and long weekends. Two days ahead is enough.', icon: 'cake-candles' }, { title: 'Coffee at the window', text: 'For the way to work, together with a warm roll.', icon: 'mug-hot' }] },
  steps: { small: '', title: 'From the oven to your door', text: '', layout: 'horizontal', items: [{ title: 'Choose by 6 pm', text: 'Put your bread together for the next morning.' }, { title: 'We bake at night', text: 'Your order goes into the oven at four.' }, { title: 'Warm at your door', text: 'Delivered by bicycle between seven and nine.' }] },
  stats: { look: 'band', items: [{ value: '36 h', label: 'Rest for every dough' }, { value: '14', label: 'Kinds of bread' }, { value: '4 am', label: 'First oven' }, { value: '0', label: 'Additives' }] },
  voices: { small: '', title: 'What our regulars say', text: '', items: [{ name: 'Mila', role: 'Lives next door', quote: 'I stopped setting an alarm. The smell wakes me up.' }, { name: 'Jonas', role: 'Runs the café on the corner', quote: 'My guests ask for the bread before they ask for the menu.' }, { name: 'Ada', role: 'Orders every Friday', quote: 'The rolls are still warm when they arrive.' }] },
  prices: { small: '', title: 'A bread box for every week', text: 'Pause it or stop it whenever you like.', items: [{ name: 'Small', text: 'For one or two', price: 18, every: 'MONTHLY', points: 'One loaf a week\nPick up at the shop', button: 'Choose small', popular: false }, { name: 'Family', text: 'For a full table', price: 34, every: 'MONTHLY', points: 'Two loaves a week\nSix rolls on Saturday\nDelivered to your door', button: 'Choose family', popular: true }, { name: 'Office', text: 'For the whole floor', price: 95, every: 'MONTHLY', points: 'Rolls twice a week\nCake once a month\nOne invoice', button: 'Choose office', popular: false }] },
  questions: { small: '', title: 'Good to know', text: '', items: [{ question: 'Do you bake without gluten?', answer: 'Yes, on Wednesdays, in an oven of its own. Please order the day before.' }, { question: 'How long does the bread keep?', answer: 'Three to four days in a cloth bag. After that it makes the best toast.' }, { question: 'Can I order a birthday cake?', answer: 'Gladly. Tell us two days ahead, and how many candles.' }] },
  hours: { title: 'Opening hours', from: '07:00', to: '18:00', sunday: false, status: true, note: 'On Saturday until two, or until the shelf is empty.' },
  call: { title: 'Tomorrow’s bread, today', text: 'Order by six in the evening and it is ready at seven.', button: 'Order now', tone: 'brand' },
  newsletter: { title: 'What is in the oven', text: 'One letter a month, with the bread of the season.', button: 'Sign me up' },
};
const firstTr: Record<BlockType, Props> = {
  hero: { small: 'Sabah altıdan beri açığız', title: 'Uğruna erken kalkılan ekmek', text: 'Ekşi maya, poğaça ve pastalar kendi fırınımızdan çıkıyor. Gece pişiriyoruz, yedide rafta.', button: 'Yarına sipariş ver', second: 'Dükkânı gör', picture: 'shop' },
  text: { title: 'Un, su, tuz ve zaman', text: 'Hamurumuz fırına girmeden önce bir buçuk gün dinleniyor. Bütün sırrımız bu, tadında da belli oluyor.', align: 'centre' },
  image: { picture: 'bread', caption: 'Sabahın ilk tepsisi', width: 'page' },
  features: { small: 'Neler pişiriyoruz', title: 'Her sofraya bir şey', text: 'Dört fırın, küçük bir ekip ve akşama boşalan bir tezgâh.', columns: '3', layout: 'card', items: [
    { title: 'Ekşi mayalı ekmek', text: '36 saat dinlenir; kabuğu koyu, içi yumuşaktır.', icon: 'bread-slice' }, { title: 'Siparişle pasta', text: 'Doğum günleri ve uzun hafta sonları için. İki gün önceden haber vermeniz yeter.', icon: 'cake-candles' }, { title: 'Pencereden kahve', text: 'İşe giderken, yanında sıcak bir poğaçayla.', icon: 'mug-hot' }] },
  steps: { small: '', title: 'Fırından kapınıza', text: '', layout: 'horizontal', items: [{ title: 'Akşam altıya kadar seçin', text: 'Ertesi sabahın ekmeklerini belirleyin.' }, { title: 'Gece pişirelim', text: 'Siparişiniz dörtte fırına girer.' }, { title: 'Sıcak sıcak kapınızda', text: 'Yedi ile dokuz arasında bisikletle getiririz.' }] },
  stats: { look: 'band', items: [{ value: '36 saat', label: 'Hamurun dinlenmesi' }, { value: '14', label: 'Ekmek çeşidi' }, { value: '04.00', label: 'İlk fırın' }, { value: '0', label: 'Katkı maddesi' }] },
  voices: { small: '', title: 'Müdavimlerimiz ne diyor', text: '', items: [{ name: 'Mila', role: 'Yan komşumuz', quote: 'Artık saat kurmuyorum. Ekmek kokusuna uyanıyorum.' }, { name: 'Can', role: 'Köşedeki kafenin sahibi', quote: 'Misafirlerim menüden önce ekmeği soruyor.' }, { name: 'Ada', role: 'Her cuma sipariş veriyor', quote: 'Poğaçalar geldiğinde hâlâ sıcak oluyor.' }] },
  prices: { small: '', title: 'Her haftaya bir ekmek kutusu', text: 'İstediğiniz zaman ara verin veya bırakın.', items: [{ name: 'Küçük', text: 'Bir iki kişilik', price: 480, every: 'MONTHLY', points: 'Haftada bir ekmek\nDükkândan teslim', button: 'Küçüğü seç', popular: false }, { name: 'Aile', text: 'Kalabalık sofralara', price: 890, every: 'MONTHLY', points: 'Haftada iki ekmek\nCumartesi altı poğaça\nKapınıza teslim', button: 'Aileyi seç', popular: true }, { name: 'Ofis', text: 'Bütün kata yeter', price: 2400, every: 'MONTHLY', points: 'Haftada iki kez poğaça\nAyda bir pasta\nTek fatura', button: 'Ofisi seç', popular: false }] },
  questions: { small: '', title: 'Merak edilenler', text: '', items: [{ question: 'Glütensiz ekmek yapıyor musunuz?', answer: 'Evet, çarşamba günleri ayrı bir fırında. Lütfen bir gün önceden sipariş verin.' }, { question: 'Ekmek kaç gün dayanır?', answer: 'Bez torbada üç dört gün. Sonrasında da en güzel kızarmış ekmek olur.' }, { question: 'Doğum günü pastası sipariş edebilir miyim?', answer: 'Elbette. İki gün önceden söyleyin, mum sayısını da unutmayın.' }] },
  hours: { title: 'Çalışma saatleri', from: '07:00', to: '18:00', sunday: false, status: true, note: 'Cumartesi ikiye ya da raf boşalana kadar.' },
  call: { title: 'Yarının ekmeği bugünden', text: 'Akşam altıya kadar sipariş verin, sabah yedide hazır olsun.', button: 'Şimdi sipariş ver', tone: 'brand' },
  newsletter: { title: 'Fırında ne var?', text: 'Ayda bir mektup, içinde mevsimin ekmeği.', button: 'Beni de ekle' },
};
type Content = { type: BlockType; props: Props }[];
const bakery = (first: Record<BlockType, Props>): Content => (['hero', 'stats', 'features', 'prices', 'questions', 'call'] as const).map((type) => ({ type, props: structuredClone(first[type]) }));

export const STARTS: Record<Lang, Record<Start, Content>> = {
  en: { bakery: bakery(firstEn), empty: [], workshop: [
    { type: 'hero', props: { small: 'Bicycle workshop', title: 'Back on the road by tonight', text: 'Bring it in before ten and ride it home after work. No appointment for small repairs.', button: 'Book a repair', second: '', picture: 'bike' } },
    { type: 'steps', props: { small: '', title: 'How a repair goes', text: '', layout: 'horizontal', items: [{ title: 'We look at it together', text: 'You hear the price before we start.' }, { title: 'We repair it', text: 'With parts we have on the shelf.' }, { title: 'You try it out', text: 'Once around the block, then you pay.' }] } },
    { type: 'prices', props: { small: '', title: 'Fixed prices', text: 'Parts are extra, and we say how much first.', items: [{ name: 'Flat tyre', text: 'While you wait', price: 15, every: 'ONCE', points: 'New tube\nTyre checked', button: 'Book', popular: false }, { name: 'Big service', text: 'Once a year', price: 79, every: 'ONCE', points: 'Brakes and gears set\nWheels trued\nChain cleaned', button: 'Book', popular: true }] } },
    { type: 'hours', props: { title: 'When we are here', from: '09:00', to: '19:00', sunday: false, status: true, note: 'Late? Use the key box beside the door.' } },
    { type: 'call', props: { title: 'Is something rattling?', text: 'Tell us what it does and we tell you what it takes.', button: 'Ask us', tone: 'quiet' } }], solidarity: [
    { type: 'hero', props: { small: 'East Turkestan', title: 'The Uyghur Turks are not alone', text: 'A hand over the mouth does not end a voice. We hear it, and we pass it on.', button: '', second: '', picture: 'mask' } },
    { type: 'call', props: { title: 'East Turkestan is not alone', text: 'Not today, not tomorrow.', button: '', tone: 'brand' } }] },
  tr: { bakery: bakery(firstTr), empty: [], workshop: [
    { type: 'hero', props: { small: 'Bisiklet atölyesi', title: 'Bu akşam yine yoldasınız', text: 'Sabah ondan önce bırakın, iş çıkışı binip gidin. Küçük onarımlar için randevu gerekmez.', button: 'Onarım randevusu al', second: '', picture: 'bike' } },
    { type: 'steps', props: { small: '', title: 'Onarım nasıl ilerler', text: '', layout: 'horizontal', items: [{ title: 'Birlikte bakarız', text: 'Fiyatı işe başlamadan söyleriz.' }, { title: 'Onarırız', text: 'Raftaki parçalarımızla.' }, { title: 'Siz denersiniz', text: 'Bir tur atın, sonra ödeyin.' }] } },
    { type: 'prices', props: { small: '', title: 'Sabit fiyatlar', text: 'Parça ücreti ayrıdır, tutarını önceden söyleriz.', items: [{ name: 'Patlak lastik', text: 'Siz beklerken', price: 350, every: 'ONCE', points: 'Yeni iç lastik\nDış lastik kontrolü', button: 'Randevu al', popular: false }, { name: 'Büyük bakım', text: 'Yılda bir kez', price: 1900, every: 'ONCE', points: 'Fren ve vites ayarı\nJant ayarı\nZincir temizliği', button: 'Randevu al', popular: true }] } },
    { type: 'hours', props: { title: 'Ne zaman buradayız', from: '09:00', to: '19:00', sunday: false, status: true, note: 'Geç mi kaldınız? Kapının yanındaki anahtar kutusunu kullanın.' } },
    { type: 'call', props: { title: 'Bir yerden ses mi geliyor?', text: 'Nasıl bir ses olduğunu anlatın, ne gerektiğini söyleyelim.', button: 'Bize sorun', tone: 'quiet' } }], solidarity: [
    { type: 'hero', props: { small: 'Doğu Türkistan', title: 'Uygur Türkleri yalnız değildir', text: 'Ağzı kapatan bir el, sesi susturamaz. Duyuyoruz ve duyuruyoruz.', button: '', second: '', picture: 'mask' } },
    { type: 'call', props: { title: 'Doğu Türkistan yalnız değildir', text: 'Bugün de, yarın da.', button: '', tone: 'brand' } }] },
};

/** The week the hours block shows: weekdays as set, Saturday until two, Sunday when asked for. */
export const week = (from: string, to: string, sunday: boolean): OpeningHoursRow[] => [
  ...(['mo', 'tu', 'we', 'th', 'fr'] as const).map((day) => ({ day, open: from, close: to })), { day: 'sa', open: from, close: '14:00' }, sunday ? { day: 'su', open: from, close: '14:00' } : { day: 'su', closed: true },
];

const kinds = (schema: Record<BlockType, Record<string, FieldSchema>>, first: Record<BlockType, Props>) =>
  Object.fromEntries(Object.entries(schema).map(([t, s]) => [t, { schema: s, start: first[t as BlockType] }])) as Registry;

const picturesEn = ['The shop', 'Fresh bread', 'The harbour', 'A bicycle', 'Uyghur mask'];
const en = {
  title: 'Page builder', back: 'Back to the page', full: 'Full screen', undo: 'Undo', redo: 'Redo', preview: 'Preview', editAgain: 'Back to editing',
  sample: 'A demo: the businesses are made up, and nothing is saved or sent.',
  tabs: { blocks: 'Blocks', list: 'Layers', data: 'Data', edit: 'Settings' }, tools: 'Tools of the builder',
  hint: 'Drag a block onto the page, or press it.', hintTouch: 'Press a block to add it.', full24: (n: number) => `A page holds up to ${n} blocks here.`,
  types: { hero: 'Opening', text: 'Text', image: 'Picture', features: 'Features', steps: 'Steps', stats: 'Figures', voices: 'Voices', prices: 'Prices', questions: 'Questions', hours: 'Opening hours', call: 'Call to action', newsletter: 'Newsletter' } as Record<BlockType, string>,
  kinds: kinds(schemas(f.en, picturesEn), firstEn), pictures: picturesEn,
  devices: { desktop: 'Computer', tablet: 'Tablet', phone: 'Phone' } as Record<Device, string>, screen: 'Screen size', size: (w: number, p: number) => `${w} px wide, shown at ${p}%`,
  starts: { solidarity: 'Uyghur Turks', bakery: 'Bakery', workshop: 'Bicycles', empty: 'Empty' } as Record<Start, string>, startFrom: 'Start from a sample page',
  slugs: { solidarity: 'east-turkestan', bakery: 'bakery', workshop: 'bicycles', empty: 'new-page' } as Record<Start, string>, pages: 'Pages', pageName: 'Name of the page', pageSlug: 'Address of the page', published: 'Published', draft: 'Draft', unsaved: 'Unsaved', save: 'Save', publish: 'Publish', savedNow: 'Saved. In this demo only until the page is closed.', publishedNow: 'Published, in this demo only.',
  page: 'The page', drag: 'Drag', up: 'Move up', down: 'Move down', copy: 'Duplicate', remove: 'Remove', of: (name: string, tool: string) => `${tool}: ${name}`,
  nothing: 'Nothing chosen', nothingText: 'Press a block on the page. Press one of its texts to go straight to its field.', emptyPage: 'The page is empty. Drag a block here.', emptyList: 'No blocks yet.',
  settings: (n: number) => (n === 1 ? '1 setting' : `${n} settings`),
  dataText: 'This is all that is stored of the page. Change it here and the page follows.', dataLabel: 'The page as JSON', copyData: 'Copy', copied: 'Copied', good: (n: number, size: string) => `${n === 1 ? '1 block' : `${n} blocks`}, ${size}`,
  problem: ({ what, block, name }: Problem) => ({ json: 'This is not complete JSON yet.', list: 'A page is a list of blocks: [ … ]', many: `A page holds up to 24 blocks here.`, type: `Block ${block}: there is no type ${name ? `“${name}”` : 'given'}.`, field: `Block ${block}: “${name}” does not fit its field.` })[what] + ' The page stays as it was.',
  said: { added: (n: string, at: number) => `${n} added, block ${at}`, moved: (n: string, at: number) => `${n} is now block ${at}`, removed: (n: string) => `${n} removed` },
  draw: { locale: 'en-GB', currency: 'EUR', popular: 'Most chosen', monthly: '/ month', once: 'once', hours: {}, news: { success: 'Thank you! This is a demo, so nothing was sent.' } as Record<string, string> },
  form: {} as Partial<SchemaFormMessages>, broken: 'This block could not be drawn.',
};
const picturesTr = ['Dükkân', 'Taze ekmek', 'Liman', 'Bisiklet', 'Uygur maskesi'];
const tr: typeof en = {
  title: 'Sayfa oluşturucu', back: 'Sayfaya dön', full: 'Tam ekran', undo: 'Geri al', redo: 'Yinele', preview: 'Önizle', editAgain: 'Düzenlemeye dön',
  sample: 'Bu bir demo: işletmeler kurgudur, hiçbir şey kaydedilmez ve gönderilmez.',
  tabs: { blocks: 'Bloklar', list: 'Katmanlar', data: 'Veri', edit: 'Ayarlar' }, tools: 'Oluşturucunun araçları',
  hint: 'Bir bloğu sayfaya sürükleyin ya da üzerine basın.', hintTouch: 'Eklemek için bir bloğa dokunun.', full24: (n) => `Burada bir sayfa en fazla ${n} blok alır.`,
  types: { hero: 'Açılış', text: 'Metin', image: 'Resim', features: 'Özellikler', steps: 'Adımlar', stats: 'Rakamlar', voices: 'Yorumlar', prices: 'Fiyatlar', questions: 'Sorular', hours: 'Çalışma saatleri', call: 'Çağrı', newsletter: 'Bülten' },
  kinds: kinds(schemas(f.tr, picturesTr), firstTr), pictures: picturesTr,
  devices: { desktop: 'Bilgisayar', tablet: 'Tablet', phone: 'Telefon' }, screen: 'Ekran boyutu', size: (w, p) => `${w} px genişlik, %${p} ölçekte`,
  starts: { solidarity: 'Uygur Türkleri', bakery: 'Fırın', workshop: 'Bisiklet', empty: 'Boş' }, startFrom: 'Hazır sayfa',
  slugs: { solidarity: 'dogu-turkistan', bakery: 'firin', workshop: 'bisiklet', empty: 'yeni-sayfa' }, pages: 'Sayfalar', pageName: 'Sayfanın adı', pageSlug: 'Sayfanın adresi', published: 'Yayında', draft: 'Taslak', unsaved: 'Kaydedilmedi', save: 'Kaydet', publish: 'Yayımla', savedNow: 'Kaydedildi. Bu demoda yalnızca sayfa açık kaldıkça.', publishedNow: 'Yayımlandı, yalnızca bu demoda.',
  page: 'Sayfa', drag: 'Sürükle', up: 'Yukarı taşı', down: 'Aşağı taşı', copy: 'Çoğalt', remove: 'Kaldır', of: (name, tool) => `${tool}: ${name}`,
  nothing: 'Seçili blok yok', nothingText: 'Sayfada bir bloğa basın. Bir metnin üzerine basarsanız doğrudan alanı açılır.', emptyPage: 'Sayfa boş. Bir bloğu buraya sürükleyin.', emptyList: 'Henüz blok yok.',
  settings: (n) => `${n} ayar`,
  dataText: 'Sayfadan saklanan tek şey budur. Burada değiştirin, sayfa da değişsin.', dataLabel: 'JSON olarak sayfa', copyData: 'Kopyala', copied: 'Kopyalandı', good: (n, size) => `${n} blok, ${size}`,
  problem: ({ what, block, name }) => ({ json: 'Bu henüz tam bir JSON değil.', list: 'Sayfa, blokların listesidir: [ … ]', many: 'Burada bir sayfa en fazla 24 blok alır.', type: name ? `${block}. blok: “${name}” diye bir tür yok.` : `${block}. blok: türü yazılmamış.`, field: `${block}. blok: “${name}” alanına bu değer uymuyor.` })[what] + ' Sayfa olduğu gibi kaldı.',
  said: { added: (n, at) => `${n} eklendi, ${at}. blok`, moved: (n, at) => `${n} artık ${at}. blok`, removed: (n) => `${n} kaldırıldı` },
  draw: { locale: 'tr-TR', currency: 'TRY', popular: 'En çok seçilen', monthly: '/ ay', once: 'tek sefer',
    hours: { closed: 'Kapalı', openNow: 'Şu an açık', closedNow: 'Şu an kapalı', mo: 'Pazartesi', tu: 'Salı', we: 'Çarşamba', th: 'Perşembe', fr: 'Cuma', sa: 'Cumartesi', su: 'Pazar' },
    news: { email: 'E-posta adresi', placeholder: 'siz@ornek.com', consent: 'Bülteni almayı kabul ediyorum, istediğim zaman ayrılabilirim.', success: 'Teşekkürler! Bu bir demo, hiçbir şey gönderilmedi.', invalid: 'Geçerli bir e-posta adresi yazın ve kutuyu işaretleyin.' } },
  form: { modified: 'Değiştirildi', reset: 'Sıfırla', resetLabel: (l) => `${l} alanını sıfırla`, enabled: 'Açık', moveUp: 'Yukarı taşı', up: 'Yukarı', moveDown: 'Aşağı taşı', down: 'Aşağı', removeItem: 'Öğeyi kaldır', remove: 'Kaldır', item: (n) => `Öğe ${n}`, addItem: 'Öğe ekle' },
  broken: 'Bu blok çizilemedi.',
};
export const W: Record<Lang, typeof en> = { en, tr };

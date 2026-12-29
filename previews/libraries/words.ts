export type Lang = 'en' | 'tr';
export const LOOKS = {
  player: ['film', 'dress', 'transcript', 'study'],
  calendar: ['month', 'week', 'day', 'agenda', 'resource'],
  gantt: ['plan', 'late', 'crew'],
  native: ['today', 'orders', 'oven', 'chat'],
} as const;
export type Library = keyof typeof LOOKS;
export type Look<L extends Library> = (typeof LOOKS)[L][number];
export const isLook = <L extends Library>(library: L, name: unknown): name is Look<L> => (LOOKS[library] as readonly unknown[]).includes(name);

const en = {
  back: 'Back', dark: 'Dark colours', light: 'Light colours', full: 'Full screen', reset: 'Start over', controls: 'Settings', made: 'Everything here is made up. Nothing is saved or sent.',
  player: {
    title: 'KUIplayer', film: 'A morning in a small town',
    modes: 'What to look at', mode: { film: 'Player', dress: 'Own video', transcript: 'Podcast', study: 'Study' },
    about: {
      film: 'Chapters, subtitles, speed, picture in picture and keyboard: press the gear or a key.',
      dress: 'An ordinary <video> of the page. Put the controls on it and take them off again: the video itself is not touched.',
      transcript: 'The same file as sound only, with its text beside it. Press a line to go there.',
      study: 'Notes with the time they belong to, and a strip that shows what was really watched.',
    },
    dressed: 'Dressed by KUIplayer', theme: 'Look', themes: { default: 'Standard', minimal: 'Minimal', broadcast: 'Broadcast', cinema: 'Cinema' },
    colour: 'Colour', colours: ['Blue', 'Orange', 'Green', 'Rose'], language: 'Language of the controls', keys: 'Keys',
    keyList: [['Space', 'Play or pause'], ['← →', 'Ten seconds'], ['↑ ↓', 'Volume'], ['M', 'Mute'], ['F', 'Full screen']],
    outside: 'Requests to other addresses', chapters: ['Before sunrise', 'The town wakes', 'Fire at the bakery', 'Another morning'],
  },
  calendar: {
    title: 'KUIcalendar', tasks: 'Try this', legend: 'Calendars', books: { team: 'Team', clients: 'Clients', build: 'Workshop' } as Record<string, string>,
    rooms: { studio: 'Studio', meeting: 'Meeting room', workshop: 'Workshop' } as Record<string, string>,
    events: { standup: 'Morning round', sprint: 'Sprint planning', brief: 'New client: briefing', model: 'Build the model', review: 'Design review', pitch: 'Pitch: river café', colour: 'Choose the colours', print: '3D printing', call: 'Call with the printer', paint: 'Paint the model', handover: 'Handover: bookshop', retro: 'Look back at the week', fair: 'Design fair' } as Record<string, string>,
    hints: ['Week view: drag over an empty place to book it.', 'Drag a booking to another hour or day, or pull its lower edge.', 'Press a booking for its details.', 'Rooms: one column for each room.'],
    twice: (room: string, a: string, b: string) => `${room} is booked twice: “${a}” and “${b}”.`, move: (hour: string) => `Move the second to ${hour}`, none: 'No room is booked twice.',
    added: 'New booking', name: 'Name', edit: 'Booking', save: 'Done', count: (n: number) => `${n} bookings`,
  },
  gantt: {
    title: 'KUIgantt', project: 'A timber cabin', what: 'What if?',
    cases: { late: 'The permit takes 8 days longer', crew: 'A second timber crew comes' }, base: 'Show the first plan',
    end: 'Handover', early: (n: number) => `${n} working days before the first plan`, later: (n: number) => `${n} working days after the first plan`, same: 'As in the first plan',
    clash: (who: string, a: string, b: string) => `${who}: “${a}” and “${b}” at the same time.`, noClash: 'No crew is in two places at once.', loop: 'That link would make a step wait for itself, so it was not added.',
    hints: ['Drag a bar to move it, pull its end to make it longer.', 'What hangs on it moves along.', 'Drag from the dot at the end of a bar to another bar to link them.'],
    steps: { prepare: 'Preparation', permit: 'Drawings and permit', clearing: 'Clear the site', shell: 'Shell', base: 'Foundation', frame: 'Timber frame', roof: 'Roof', windows: 'Windows and doors', inside: 'Inside and outside', pipes: 'Electricity and water', floors: 'Floors and paint', terrace: 'Terrace', handover: 'Handover' } as Record<string, string>,
    roles: { architect: 'Architect', ground: 'Ground crew', timber: 'Timber crew', second: 'Second crew', pipes: 'Installers', finish: 'Finishers' },
    messages: { today: 'Today', scaleDay: 'Day', scaleWeek: 'Week', scaleMonth: 'Month', scaleQuarter: 'Quarter', scaleYear: 'Year', taskColumn: 'Step', ownerColumn: 'Crew', progressColumn: '%', criticalPath: 'Critical path', export: 'Export', exportPng: 'PNG picture', exportPdf: 'PDF', exportCsv: 'CSV table' },
  },
  native: {
    title: 'KUInative', app: 'A bakery\'s app', sizes: 'Device', size: { phone: 'Phone', two: 'Light and dark', tablet: 'Tablet' },
    about: 'An Expo app for iOS and Android, running here as its web version. The same screens fit the phone and the tablet.',
    dark: 'Dark colours', rtl: 'Right to left', colour: 'Brand colour', colours: { clay: 'Clay', blue: 'Blue', green: 'Green', plum: 'Plum' },
    tasks: 'Try this', hints: ['Orders: press one and move it a step on.', 'Take a new order with the plus.', 'Oven: change the temperature and watch it follow.', 'Messages: write to the café.'],
  },
};
const tr: typeof en = {
  back: 'Geri', dark: 'Koyu renkler', light: 'Açık renkler', full: 'Tam ekran', reset: 'Baştan başla', controls: 'Ayarlar', made: 'Buradaki her şey uydurmadır. Hiçbir şey kaydedilmez, gönderilmez.',
  player: {
    title: 'KUIplayer', film: 'Küçük bir kasabada sabah',
    modes: 'Neye bakılsın', mode: { film: 'Oynatıcı', dress: 'Sayfanın videosu', transcript: 'Podcast', study: 'Ders' },
    about: {
      film: 'Bölümler, altyazı, hız, resim içinde resim ve klavye: dişliye ya da bir tuşa basın.',
      dress: 'Sayfanın sıradan bir <video> öğesi. Kontrolleri giydirin, sonra çıkarın: videoya hiç dokunulmaz.',
      transcript: 'Aynı dosya yalnızca ses olarak, metni yanında. Bir satıra basınca oraya gider.',
      study: 'Ait olduğu anla birlikte notlar ve gerçekten izlenen yerleri gösteren bir şerit.',
    },
    dressed: 'KUIplayer giydirilmiş', theme: 'Görünüm', themes: { default: 'Standart', minimal: 'Sade', broadcast: 'Yayın', cinema: 'Sinema' },
    colour: 'Renk', colours: ['Mavi', 'Turuncu', 'Yeşil', 'Gül'], language: 'Kontrollerin dili', keys: 'Tuşlar',
    keyList: [['Boşluk', 'Oynat ya da duraklat'], ['← →', 'On saniye'], ['↑ ↓', 'Ses'], ['M', 'Sesi kapat'], ['F', 'Tam ekran']],
    outside: 'Başka adreslere giden istek', chapters: ['Gün doğmadan', 'Kasaba uyanıyor', 'Fırında yangın', 'Başka bir sabah'],
  },
  calendar: {
    title: 'KUIcalendar', tasks: 'Deneyin', legend: 'Takvimler', books: { team: 'Ekip', clients: 'Müşteriler', build: 'Atölye' },
    rooms: { studio: 'Stüdyo', meeting: 'Toplantı odası', workshop: 'Atölye' },
    events: { standup: 'Sabah turu', sprint: 'Sprint planı', brief: 'Yeni müşteri: ilk görüşme', model: 'Maketin yapımı', review: 'Tasarım değerlendirmesi', pitch: 'Sunum: nehir kafesi', colour: 'Renk seçimi', print: '3B baskı', call: 'Matbaayla görüşme', paint: 'Maketin boyanması', handover: 'Teslim: kitapçı', retro: 'Haftaya bakış', fair: 'Tasarım fuarı' },
    hints: ['Hafta görünümünde boş bir yeri sürükleyerek ayırın.', 'Bir kaydı başka saate ya da güne sürükleyin, alt kenarından uzatın.', 'Ayrıntısı için bir kayda basın.', 'Kaynak görünümünde her odanın bir sütunu var.'],
    twice: (room, a, b) => `${room} iki kez ayrılmış: “${a}” ve “${b}”.`, move: (hour) => `İkincisini ${hour} saatine al`, none: 'İki kez ayrılmış oda yok.',
    added: 'Yeni kayıt', name: 'Ad', edit: 'Kayıt', save: 'Tamam', count: (n) => `${n} kayıt`,
  },
  gantt: {
    title: 'KUIgantt', project: 'Ahşap bir kulübe', what: 'Ya şöyle olursa?',
    cases: { late: 'Ruhsat 8 gün gecikirse', crew: 'İkinci bir ahşap ekibi gelirse' }, base: 'İlk planı göster',
    end: 'Teslim', early: (n) => `İlk plandan ${n} iş günü önce`, later: (n) => `İlk plandan ${n} iş günü sonra`, same: 'İlk plandaki gibi',
    clash: (who, a, b) => `${who}: “${a}” ve “${b}” aynı anda.`, noClash: 'Hiçbir ekip aynı anda iki yerde değil.', loop: 'Bu bağ bir işi kendisini bekler hale getirirdi, eklenmedi.',
    hints: ['Bir çubuğu sürükleyerek taşıyın, ucundan çekerek uzatın.', 'Ona bağlı işler de birlikte kayar.', 'Çubuğun ucundaki noktadan başka bir çubuğa sürükleyerek bağlayın.'],
    steps: { prepare: 'Hazırlık', permit: 'Çizim ve ruhsat', clearing: 'Arsanın temizliği', shell: 'Kaba yapı', base: 'Temel', frame: 'Ahşap iskelet', roof: 'Çatı', windows: 'Pencere ve kapılar', inside: 'İç ve dış işler', pipes: 'Elektrik ve su', floors: 'Zemin ve boya', terrace: 'Teras', handover: 'Teslim' },
    roles: { architect: 'Mimar', ground: 'Zemin ekibi', timber: 'Ahşap ekibi', second: 'İkinci ekip', pipes: 'Tesisatçılar', finish: 'Boya ekibi' },
    messages: { today: 'Bugün', scaleDay: 'Gün', scaleWeek: 'Hafta', scaleMonth: 'Ay', scaleQuarter: 'Çeyrek', scaleYear: 'Yıl', taskColumn: 'İş', ownerColumn: 'Ekip', progressColumn: '%', criticalPath: 'Kritik yol', export: 'Dışa aktar', exportPng: 'PNG resmi', exportPdf: 'PDF', exportCsv: 'CSV tablosu' },
  },
  native: {
    title: 'KUInative', app: 'Bir fırının uygulaması', sizes: 'Cihaz', size: { phone: 'Telefon', two: 'Açık ve koyu', tablet: 'Tablet' },
    about: 'iOS ve Android için bir Expo uygulaması; burada web sürümü çalışıyor. Aynı ekranlar telefona da tablete de uyuyor.',
    dark: 'Koyu renkler', rtl: 'Sağdan sola', colour: 'Marka rengi', colours: { clay: 'Kiremit', blue: 'Mavi', green: 'Yeşil', plum: 'Mor' },
    tasks: 'Deneyin', hints: ['Siparişler: birine basın, bir adım ilerletin.', 'Artı ile yeni sipariş alın.', 'Fırın: sıcaklığı değiştirin, nasıl izlediğine bakın.', 'Mesajlar: kafeye yazın.'],
  },
};
export const W: Record<Lang, typeof en> = { en, tr };

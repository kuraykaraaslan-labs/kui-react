export type Lang = 'en' | 'tr';
export const LOOKS = {
  player: ['film', 'dress', 'transcript', 'study'],
  calendar: ['month', 'week', 'day', 'agenda', 'resource'],
  gantt: ['plan', 'late', 'crew'],
  native: ['today', 'orders', 'oven', 'chat'],
  docs: ['write', 'boxes', 'menu'],
  deployer: ['overview', 'push', 'queue', 'broken', 'back', 'project', 'databases', 'redis', 'errors'],
  vpn: ['overview', 'connected', 'gateways', 'servers', 'subnets', 'dhcp', 'firewall', 'filter', 'travel', 'companies'],
} as const;
export type Library = keyof typeof LOOKS;
export type Look<L extends Library> = (typeof LOOKS)[L][number];
export const isLook = <L extends Library>(library: L, name: unknown): name is Look<L> => (LOOKS[library] as readonly unknown[]).includes(name);

const en = {
  back: 'Back', dark: 'Dark colours', light: 'Light colours', full: 'Full screen', reset: 'Start over', fold: 'Fold the panel', unfold: 'Unfold the panel', controls: 'Settings', made: 'Everything here is made up. Nothing is saved or sent.',
  player: {
    panel: 'Library', title: 'KUIplayer', film: 'A morning in a small town',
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
    panel: 'Calendar', view: 'Views', views: { month: 'Month', week: 'Week', day: 'Day', agenda: 'Agenda', resource: 'Rooms' }, clash: 'A room is booked twice', title: 'KUIcalendar', tasks: 'Try this', legend: 'Calendars', books: { team: 'Team', clients: 'Clients', build: 'Workshop' } as Record<string, string>,
    rooms: { studio: 'Studio', meeting: 'Meeting room', workshop: 'Workshop' } as Record<string, string>,
    events: { standup: 'Morning round', sprint: 'Sprint planning', brief: 'New client: briefing', model: 'Build the model', review: 'Design review', pitch: 'Pitch: river café', colour: 'Choose the colours', print: '3D printing', call: 'Call with the printer', paint: 'Paint the model', handover: 'Handover: bookshop', retro: 'Look back at the week', fair: 'Design fair' } as Record<string, string>,
    hints: ['Week view: drag over an empty place to book it.', 'Drag a booking to another hour or day, or pull its lower edge.', 'Press a booking for its details.', 'Rooms: one column for each room.'],
    twice: (room: string, a: string, b: string) => `${room} is booked twice: “${a}” and “${b}”.`, move: (hour: string) => `Move the second to ${hour}`, none: 'No room is booked twice.',
    added: 'New booking', name: 'Name', edit: 'Booking', save: 'Done', count: (n: number) => `${n} bookings`,
  },
  gantt: {
    panel: 'Project', count: (n: number) => `${n} steps`, busy: 'A crew is in two places at once', done: (n: number) => `${n}% complete`, sum: 'Summary', sums: ['Steps', 'Links', 'Milestones', 'Progress'], title: 'KUIgantt', project: 'A timber cabin', what: 'What if?',
    cases: { late: 'The permit takes 8 days longer', crew: 'A second timber crew comes' }, base: 'Show the first plan',
    end: 'Handover', early: (n: number) => `${n} working days before the first plan`, later: (n: number) => `${n} working days after the first plan`, same: 'As in the first plan',
    clash: (who: string, a: string, b: string) => `${who}: “${a}” and “${b}” at the same time.`, noClash: 'No crew is in two places at once.', loop: 'That link would make a step wait for itself, so it was not added.',
    hints: ['Drag a bar to move it, pull its end to make it longer.', 'What hangs on it moves along.', 'Drag from the dot at the end of a bar to another bar to link them.'],
    steps: { prepare: 'Preparation', permit: 'Drawings and permit', clearing: 'Clear the site', shell: 'Shell', base: 'Foundation', frame: 'Timber frame', roof: 'Roof', windows: 'Windows and doors', inside: 'Inside and outside', pipes: 'Electricity and water', floors: 'Floors and paint', terrace: 'Terrace', handover: 'Handover' } as Record<string, string>,
    roles: { architect: 'Architect', ground: 'Ground crew', timber: 'Timber crew', second: 'Second crew', pipes: 'Installers', finish: 'Finishers' },
    messages: { today: 'Today', scaleDay: 'Day', scaleWeek: 'Week', scaleMonth: 'Month', scaleQuarter: 'Quarter', scaleYear: 'Year', taskColumn: 'Step', ownerColumn: 'Crew', progressColumn: '%', criticalPath: 'Critical path', export: 'Export', exportPng: 'PNG picture', exportPdf: 'PDF', exportCsv: 'CSV table' },
  },
  native: {
    running: 'The app runs', title: 'KUInative', app: 'A bakery\'s app', sizes: 'Device', size: { phone: 'Phone', two: 'Light and dark', tablet: 'Tablet' },
    about: 'An Expo app for iOS and Android, running here as its web version. The same screens fit the phone and the tablet.',
    dark: 'Dark colours', rtl: 'Right to left', colour: 'Brand colour', colours: { clay: 'Clay', blue: 'Blue', green: 'Green', plum: 'Plum' },
    tasks: 'Try this', hints: ['Orders: press one and move it a step on.', 'Take a new order with the plus.', 'Oven: change the temperature and watch it follow.', 'Messages: write to the café.'],
  },
  docs: {
    built: 'Site built', stopped: 'Not built', handbook: 'Handbook', rights: '© 2026 Weather station', title: 'docs-engine', views: 'What to look at', view: { write: 'Write', read: 'Read' }, files: 'Files', file: 'Text of the page', page: 'The page', add: 'New page', up: (n: string) => `Move ${n} up`, down: (n: string) => `Move ${n} down`,
    insert: 'Insert', parts: { box: 'Note', code: 'Code', table: 'Table' }, broken: 'The engine stops here, so a broken page never goes online:',
    fresh: 'New page', freshText: 'Write something here.',
    snippets: { box: '\n:::tip Good to know\nWrite the note here.\n:::\n', code: '\n```js title="hello.js"\nconsole.log("Hello");\n```\n', table: '\n| Day | Rain |\n|---|---|\n| Monday | 4 mm |\n' },
    hints: ['Write on the left; the page follows with every letter.', 'Move a file up or down: its number changes, and with it the menu.', 'In 01-values.md, delete the last quotation mark of the second line and see what the engine says.'],
  },
};
const tr: typeof en = {
  back: 'Geri', dark: 'Koyu renkler', light: 'Açık renkler', full: 'Tam ekran', reset: 'Baştan başla', fold: 'Paneli kapat', unfold: 'Paneli aç', controls: 'Ayarlar', made: 'Buradaki her şey uydurmadır. Hiçbir şey kaydedilmez, gönderilmez.',
  player: {
    panel: 'Kitaplık', title: 'KUIplayer', film: 'Küçük bir kasabada sabah',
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
    panel: 'Takvim', view: 'Görünümler', views: { month: 'Ay', week: 'Hafta', day: 'Gün', agenda: 'Ajanda', resource: 'Odalar' }, clash: 'Bir oda iki kez ayrılmış', title: 'KUIcalendar', tasks: 'Deneyin', legend: 'Takvimler', books: { team: 'Ekip', clients: 'Müşteriler', build: 'Atölye' },
    rooms: { studio: 'Stüdyo', meeting: 'Toplantı odası', workshop: 'Atölye' },
    events: { standup: 'Sabah turu', sprint: 'Sprint planı', brief: 'Yeni müşteri: ilk görüşme', model: 'Maketin yapımı', review: 'Tasarım değerlendirmesi', pitch: 'Sunum: nehir kafesi', colour: 'Renk seçimi', print: '3B baskı', call: 'Matbaayla görüşme', paint: 'Maketin boyanması', handover: 'Teslim: kitapçı', retro: 'Haftaya bakış', fair: 'Tasarım fuarı' },
    hints: ['Hafta görünümünde boş bir yeri sürükleyerek ayırın.', 'Bir kaydı başka saate ya da güne sürükleyin, alt kenarından uzatın.', 'Ayrıntısı için bir kayda basın.', 'Kaynak görünümünde her odanın bir sütunu var.'],
    twice: (room, a, b) => `${room} iki kez ayrılmış: “${a}” ve “${b}”.`, move: (hour) => `İkincisini ${hour} saatine al`, none: 'İki kez ayrılmış oda yok.',
    added: 'Yeni kayıt', name: 'Ad', edit: 'Kayıt', save: 'Tamam', count: (n) => `${n} kayıt`,
  },
  gantt: {
    panel: 'Proje', count: (n) => `${n} adım`, busy: 'Bir ekip aynı anda iki yerde', done: (n) => `%${n} tamamlandı`, sum: 'Özet', sums: ['Adım', 'Bağ', 'Dönüm noktası', 'İlerleme'], title: 'KUIgantt', project: 'Ahşap bir kulübe', what: 'Ya şöyle olursa?',
    cases: { late: 'Ruhsat 8 gün gecikirse', crew: 'İkinci bir ahşap ekibi gelirse' }, base: 'İlk planı göster',
    end: 'Teslim', early: (n) => `İlk plandan ${n} iş günü önce`, later: (n) => `İlk plandan ${n} iş günü sonra`, same: 'İlk plandaki gibi',
    clash: (who, a, b) => `${who}: “${a}” ve “${b}” aynı anda.`, noClash: 'Hiçbir ekip aynı anda iki yerde değil.', loop: 'Bu bağ bir işi kendisini bekler hale getirirdi, eklenmedi.',
    hints: ['Bir çubuğu sürükleyerek taşıyın, ucundan çekerek uzatın.', 'Ona bağlı işler de birlikte kayar.', 'Çubuğun ucundaki noktadan başka bir çubuğa sürükleyerek bağlayın.'],
    steps: { prepare: 'Hazırlık', permit: 'Çizim ve ruhsat', clearing: 'Arsanın temizliği', shell: 'Kaba yapı', base: 'Temel', frame: 'Ahşap iskelet', roof: 'Çatı', windows: 'Pencere ve kapılar', inside: 'İç ve dış işler', pipes: 'Elektrik ve su', floors: 'Zemin ve boya', terrace: 'Teras', handover: 'Teslim' },
    roles: { architect: 'Mimar', ground: 'Zemin ekibi', timber: 'Ahşap ekibi', second: 'İkinci ekip', pipes: 'Tesisatçılar', finish: 'Boya ekibi' },
    messages: { today: 'Bugün', scaleDay: 'Gün', scaleWeek: 'Hafta', scaleMonth: 'Ay', scaleQuarter: 'Çeyrek', scaleYear: 'Yıl', taskColumn: 'İş', ownerColumn: 'Ekip', progressColumn: '%', criticalPath: 'Kritik yol', export: 'Dışa aktar', exportPng: 'PNG resmi', exportPdf: 'PDF', exportCsv: 'CSV tablosu' },
  },
  native: {
    running: 'Uygulama çalışıyor', title: 'KUInative', app: 'Bir fırının uygulaması', sizes: 'Cihaz', size: { phone: 'Telefon', two: 'Açık ve koyu', tablet: 'Tablet' },
    about: 'iOS ve Android için bir Expo uygulaması; burada web sürümü çalışıyor. Aynı ekranlar telefona da tablete de uyuyor.',
    dark: 'Koyu renkler', rtl: 'Sağdan sola', colour: 'Marka rengi', colours: { clay: 'Kiremit', blue: 'Mavi', green: 'Yeşil', plum: 'Mor' },
    tasks: 'Deneyin', hints: ['Siparişler: birine basın, bir adım ilerletin.', 'Artı ile yeni sipariş alın.', 'Fırın: sıcaklığı değiştirin, nasıl izlediğine bakın.', 'Mesajlar: kafeye yazın.'],
  },
  docs: {
    built: 'Site kuruldu', stopped: 'Kurulmadı', handbook: 'El kitabı', rights: '© 2026 Hava istasyonu', title: 'docs-engine', views: 'Neye bakılsın', view: { write: 'Yaz', read: 'Oku' }, files: 'Dosyalar', file: 'Sayfanın metni', page: 'Sayfa', add: 'Yeni sayfa', up: (n) => `${n} dosyasını yukarı al`, down: (n) => `${n} dosyasını aşağı al`,
    insert: 'Ekle', parts: { box: 'Not', code: 'Kod', table: 'Tablo' }, broken: 'Motor burada durur, böylece bozuk bir sayfa hiç yayına çıkmaz:',
    fresh: 'Yeni sayfa', freshText: 'Buraya bir şeyler yazın.',
    snippets: { box: '\n:::tip Bilmekte yarar var\nNotu buraya yazın.\n:::\n', code: '\n```js title="merhaba.js"\nconsole.log("Merhaba");\n```\n', table: '\n| Gün | Yağış |\n|---|---|\n| Pazartesi | 4 mm |\n' },
    hints: ['Solda yazın; sayfa her harfte güncellenir.', 'Bir dosyayı yukarı ya da aşağı alın: numarası, onunla birlikte menü de değişir.', '01-values.md dosyasında ikinci satırın son tırnağını silin, motorun ne dediğine bakın.'],
  },
};
export const W: Record<Lang, typeof en> = { en, tr };

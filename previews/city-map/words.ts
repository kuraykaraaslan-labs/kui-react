// Every word of the preview, in both languages. The city and all its numbers are made up.
import type { Dimension, DistrictId, Use } from './city';
import type { Layer, PlaceLayer } from './layers';
import type { Display, Measure } from './measures';
import type { Mode } from './view';

export type Lang = 'en' | 'tr';
/** The menu: what the application is asked for, in two groups. */
export type Page = 'buildings' | 'data' | 'show' | 'scenario' | 'district';
export const PAGES: ['map' | 'plan', Page[]][] = [['map', ['buildings', 'data', 'show']], ['plan', ['scenario', 'district']]];

const en = {
  title: 'City map', city: 'Sample City', about: (n: string, p: string) => `${n} buildings, ${p} residents`,
  sample: 'A made-up city. Every score is computed from what stands on the map.',
  made: 'Interface: KUIreact. Map: KUIviewer.', nav: 'Menu', openNav: 'Open the menu', closeNav: 'Close the menu',
  menu: { map: 'Map', plan: 'Planning' }, pages: { buildings: 'Buildings', data: 'City data', show: 'Data on the map', scenario: 'New station', district: 'Districts' } as Record<Page, string>,
  back: 'Back to the page', reset: 'Start again', full: 'Full screen', map: 'Map of the city in 3D', opening: 'Building the city…', failed: 'This browser cannot draw the map (WebGL is off). The figures beside it still work.',
  closer: 'Closer', farther: 'Farther', turn: 'Turn', whole: 'The whole city',
  colour: 'Colour the buildings by',
  modes: { uses: 'Use', metro: 'Walk to metro', school: 'Walk to school', density: 'Density' } as Record<Mode, string>,
  use: { home: 'Homes', work: 'Offices and shops', public: 'Public' } as Record<Use, string>,
  minutes: ['Up to 5 min', '5 to 10 min', '10 to 15 min', 'Over 15 min'],
  people: ['Over 240 people per hectare', '180 to 240', '120 to 180', 'Up to 120'],
  ofBuildings: 'Share of the buildings', ofResidents: 'Share of the residents', most: (unit: string) => `The five highest districts, ${unit}`,
  show: 'Data on the map', showAs: 'Show it as', off: 'Off', what: 'What to show', few: 'Few', many: 'Many',
  displays: { heat: 'Heat map', columns: '3D columns', dots: 'Dots', bubbles: 'Bubbles', areas: 'Districts' } as Record<Display, string>,
  measures: { people: 'Population', jobs: 'Jobs', energy: 'Energy use', trips: 'Daily journeys' } as Record<Measure, string>,
  units: { people: 'residents', jobs: 'jobs', energy: 'MWh a year', trips: 'journeys a day' } as Record<Measure, string>,
  dot: (n: string, unit: string) => `1 dot = ${n} ${unit}`, hectare: (unit: string) => `${unit} per hectare`,
  data: 'City data', dataText: 'Turn layers on and off. Press a line, a stop or a sign on the map for its name.', all: 'All', none: 'None',
  groups: { move: 'Getting around', places: 'Places' },
  layers: { metro: 'Metro', tram: 'Tram', bus: 'Bus', bike: 'Cycle routes', traffic: 'Traffic', school: 'Schools', health: 'Health', mall: 'Shopping centres', culture: 'Culture', sport: 'Sports' } as Record<Layer, string>,
  one: { school: 'School', health: 'Health centre', mall: 'Shopping centre', culture: 'Culture centre', sport: 'Sports centre' } as Record<PlaceLayer, string>,
  stopOf: (line: string) => `${line} stop`, has: 'In this district', stops: 'Tram and bus stops',
  scenario: 'What if there were a new station?', scenarioText: 'Residents within 10 minutes on foot of the metro',
  place: 'Place a station', placing: 'Press a place on the map', stop: 'Cancel', best: 'Find the best place', undo: 'Remove the last', noPlace: 'A station cannot stand there. Choose a place on land, inside the city.',
  now: 'Today', then: (n: number) => (n === 1 ? 'With 1 new station' : `With ${n} new stations`), more: (n: string) => `${n} more residents reach it`, enough: 'Three new stations are the most this demo takes.',
  district: 'District', choose: 'Choose a district', pick: 'Press a district on the map, or choose one here, to see its scores.', total: 'Overall', average: 'City', close: 'Close the scores',
  dimensions: { structure: 'Urban structure', transport: 'Transport', livelihood: 'Livelihood', education: 'Education', community: 'Community' } as Record<Dimension, string>,
  means: {
    structure: 'floor area on the ground it stands on', transport: 'residents within 10 minutes of the metro', livelihood: 'jobs for each resident',
    education: 'residents within 10 minutes of a school', community: 'residents within 6 minutes of a park',
  } as Record<Dimension, string>,
  facts: { people: 'Residents', jobs: 'Jobs', density: 'People per hectare', floors: 'Average floors' }, land: 'What the floors are used for',
  names: { market: 'Market', quay: 'Old Quay', station: 'Central Station', hill: 'Castle Hill', north: 'Northfield', west: 'Westbrook', campus: 'Campus', mills: 'The Mills', south: 'Southbank', gardens: 'Gardens', docks: 'Docks', east: 'Eastwood' } as Record<DistrictId, string>,
};

const tr: typeof en = {
  title: 'Şehir haritası', city: 'Örnek Şehir', about: (n, p) => `${n} bina, ${p} kişi`,
  sample: 'Kurgu bir şehir. Her puan haritada duranlardan hesaplanır.',
  made: 'Arayüz: KUIreact. Harita: KUIviewer.', nav: 'Menü', openNav: 'Menüyü aç', closeNav: 'Menüyü kapat',
  menu: { map: 'Harita', plan: 'Planlama' }, pages: { buildings: 'Binalar', data: 'Şehir verileri', show: 'Harita üzerinde veri', scenario: 'Yeni istasyon', district: 'Bölgeler' },
  back: 'Sayfaya dön', reset: 'Baştan başla', full: 'Tam ekran', map: 'Şehrin 3B haritası', opening: 'Şehir kuruluyor…', failed: 'Bu tarayıcı haritayı çizemiyor (WebGL kapalı). Yanındaki değerler yine de çalışır.',
  closer: 'Yakınlaştır', farther: 'Uzaklaştır', turn: 'Döndür', whole: 'Bütün şehir',
  colour: 'Binaları şuna göre renklendir',
  modes: { uses: 'Kullanım', metro: 'Metroya yürüme', school: 'Okula yürüme', density: 'Yoğunluk' },
  use: { home: 'Konut', work: 'Ofis ve dükkân', public: 'Kamu' },
  minutes: ['En çok 5 dk', '5-10 dk', '10-15 dk', '15 dk üstü'],
  people: ['Hektarda 240 kişiden çok', '180-240', '120-180', 'En çok 120'],
  ofBuildings: 'Binalardaki payı', ofResidents: 'Nüfustaki payı', most: (unit) => `En yüksek beş bölge, ${unit}`,
  show: 'Harita üzerinde veri', showAs: 'Gösterim', off: 'Kapalı', what: 'Gösterilecek veri', few: 'Az', many: 'Çok',
  displays: { heat: 'Isı haritası', columns: '3B sütun', dots: 'Nokta', bubbles: 'Balon', areas: 'Bölge' },
  measures: { people: 'Nüfus', jobs: 'İş', energy: 'Enerji tüketimi', trips: 'Günlük yolculuk' },
  units: { people: 'kişi', jobs: 'iş', energy: 'MWh/yıl', trips: 'yolculuk/gün' },
  dot: (n, unit) => `1 nokta = ${n} ${unit}`, hectare: (unit) => `hektarda ${unit}`,
  data: 'Şehir verileri', dataText: 'Katmanları açıp kapatın. Adını görmek için haritada bir hatta, durağa ya da işarete basın.', all: 'Tümü', none: 'Hiçbiri',
  groups: { move: 'Ulaşım', places: 'Yerler' },
  layers: { metro: 'Metro', tram: 'Tramvay', bus: 'Otobüs', bike: 'Bisiklet yolu', traffic: 'Trafik', school: 'Okullar', health: 'Sağlık', mall: 'AVM’ler', culture: 'Kültür', sport: 'Spor' },
  one: { school: 'Okul', health: 'Sağlık merkezi', mall: 'Alışveriş merkezi', culture: 'Kültür merkezi', sport: 'Spor merkezi' },
  stopOf: (line) => `${line} durağı`, has: 'Bu bölgede', stops: 'Tramvay ve otobüs durağı',
  scenario: 'Yeni bir istasyon olsaydı?', scenarioText: 'Metroya yürüyerek 10 dakika içinde ulaşan kişiler',
  place: 'İstasyon yerleştir', placing: 'Haritada bir yere basın', stop: 'Vazgeç', best: 'En iyi yeri bul', undo: 'Son ekleneni kaldır', noPlace: 'İstasyon oraya kurulamaz. Şehrin içinde, karada bir yer seçin.',
  now: 'Bugün', then: (n) => `${n} yeni istasyonla`, more: (n) => `${n} kişi daha ulaşıyor`, enough: 'Bu demo en fazla üç yeni istasyon alır.',
  district: 'Bölge', choose: 'Bölge seçin', pick: 'Puanlarını görmek için haritada bir bölgeye basın ya da buradan seçin.', total: 'Genel', average: 'Şehir', close: 'Puanları kapat',
  dimensions: { structure: 'Kentsel doku', transport: 'Ulaşım', livelihood: 'Geçim', education: 'Eğitim', community: 'Ortak yaşam' },
  means: {
    structure: 'zemine göre toplam kat alanı', transport: 'metroya 10 dakika içindeki kişiler', livelihood: 'kişi başına iş',
    education: 'bir okula 10 dakika içindeki kişiler', community: 'bir parka 6 dakika içindeki kişiler',
  },
  facts: { people: 'Nüfus', jobs: 'İş', density: 'Hektarda kişi', floors: 'Ortalama kat' }, land: 'Katların kullanımı',
  names: { market: 'Çarşı', quay: 'Eski Rıhtım', station: 'Merkez İstasyon', hill: 'Kale Tepesi', north: 'Kuzeytarla', west: 'Batıdere', campus: 'Kampüs', mills: 'Değirmenler', south: 'Güney Kıyı', gardens: 'Bahçeler', docks: 'Tersane', east: 'Doğukoru' },
};

export const W = { en, tr };

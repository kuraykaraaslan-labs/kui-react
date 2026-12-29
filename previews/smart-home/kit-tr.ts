// WidgetKit's own texts in Turkish: the buttons and notices here, the settings editor's labels in kit-tr.texts.json
// (English text → Turkish). What is left out there is the same in both: codes, sizes, patterns and icon names.

import type { WidgetKitHost } from '@/modules/app/WidgetKit/WidgetKitContext';
import texts from './kit-tr.texts.json';

const TEXTS: Readonly<Record<string, string>> = texts;
const text = ({ english }: { english: string }) => (Object.hasOwn(TEXTS, english) ? TEXTS[english] : undefined);

export const KIT_TR: Pick<WidgetKitHost, 'messages' | 'templateText' | 'kindText'> = {
  templateText: text,
  kindText: text,
  messages: {
    card: {
      about: (title) => `${title} hakkında`, oldData: 'Eski veri', refresh: 'Yenile', download: 'Veriyi indir (CSV)', downloadXlsx: 'Veriyi indir (Excel)',
      fullscreen: 'Tam ekran', loading: 'Yükleniyor', noData: 'Veri yok', unconfigured: 'Henüz ayarlanmadı.', error: 'Bu kart verisini yükleyemedi.', retry: 'Yeniden dene',
      updated: (when) => `Güncellendi: ${when}`, bindData: 'Ayarlardaki Veri sekmesinden bu karta bir değer seçin.', closeFullscreen: 'Kapat',
      zoom: 'Yakınlaştırma', zoomIn: 'Yakınlaştır', zoomOut: 'Uzaklaştır', zoomFit: 'Ekrana sığdır', zoomLevel: (percent) => `Yakınlaştırma %${percent}`,
      zoomHint: 'Yakınlaştırmak için Ctrl ve tekerlek ya da iki parmak; gezmek için kaydırın ya da sürükleyin.',
      failedTitle: 'Bu kart', failedLabel: 'Yüklenemedi', failedDetail: 'Kart çizilirken bir sorun çıktı. Sayfayı yenileyip tekrar deneyin.',
    },
    board: {
      export: 'Dışa aktar', import: 'İçe aktar', importFile: 'Pano dosyası içe aktar', settings: 'Pano ayarları', addWidget: 'Kart ekle', edit: 'Düzenle', done: 'Bitti',
      settingsOf: (title) => `${title}: ayarlar`, moveLeft: 'Sola taşı', moveRight: 'Sağa taşı', moveUp: 'Yukarı taşı', moveDown: 'Aşağı taşı', duplicate: 'Çoğalt',
      remove: (title) => `${title}: kaldır`, empty: 'Pano boş.', emptyEditable: 'Pano boş. Önce Düzenle’ye, sonra Kart ekle’ye basın.',
      placementSettings: (title) => `Ayarlar: ${title}`, boardTitle: 'Pano başlığı', positionSize: 'Konum ve boyut', column: 'Sütun', row: 'Satır', width: 'Genişlik', height: 'Yükseklik',
      searchWidgets: 'Kart ara', searchWidgetsPlaceholder: 'Kart ara…', replaceConfirm: (title, count) => `Bu pano "${title}" ile değiştirilsin mi? (${count} kart)`,
      replaceTitle: 'Panoyu değiştir', replaceAction: 'Değiştir', replaceCancel: 'Vazgeç', skippedTypes: (types) => `Tanınmayan kart türleri atlandı: ${types}`,
      invalidJson: 'Dosya geçerli bir JSON değil.', notBoard: 'Bu dosya dışa aktarılmış bir pano değil.',
      newerFormat: (version) => `Bu pano daha yeni bir sürümden dışa aktarılmış (biçim ${version}).`, newerTemplates: (templates) => `Bu pano daha yeni kart ayarları kullanıyor (${templates}).`,
      defaultTitle: 'Pano', closeDrawer: 'Kapat', gridCols: 'Izgara sütunları', gridColsOption: (count) => `${count} sütun`,
      gridColsHint: 'Değiştirince her kart genişlikteki payını korur; 12 sütuna geçerken dar komşular bir satır aşağı inebilir.',
    },
    editor: {
      tabDisplay: 'Görünüm', tabData: 'Veri', tabCard: 'Kart', tabActions: 'İşlemler', tabLook: 'Biçim', tabToolbar: 'Araç çubuğu', tabBehaviour: 'Davranış', title: 'Başlık',
      advancedOn: 'Gelişmiş ayarlar: açık', advancedOff: 'Gelişmiş ayarlar: kapalı', tabsLabel: 'Kart ayarları', noSettings: 'Ayar yok.',
      newerVersion: 'Bu ayarlar kartın daha yeni bir sürümüyle kaydedilmiş, burada düzenlenemez.', retired: 'Artık kullanılmayanlar',
      retiredNote: (removeIn, replacedBy) => `Artık kullanılmıyor; ${removeIn}. sürümde kalkacak.${replacedBy ? ` Yerine: ${replacedBy}.` : ''}`,
    },
    form: {
      empty: 'Ayar yok.', modified: 'Varsayılandan farklı', reset: 'Sıfırla', resetLabel: (label) => `${label}: varsayılana dön`, searchLabel: 'Ayarlarda ara', searchPlaceholder: 'Ayarlarda ara…',
      commaSeparated: 'Virgülle ayırın', dataKeyChoose: 'Seçin…', dataKeyOther: 'Başka bir değer…', dataKeyAdd: 'Ekle', dataKeyColumns: 'Verideki değerler', dataKeyParams: 'Pano parametreleri',
      dataKeyMissing: (key) => `"${key}" şu anda veride yok. Adı denetleyin ya da olanlardan birini seçin.`, enabled: 'Açık', on: 'Açık', off: 'Kapalı',
      themeColours: (label) => `${label}: tema renkleri`, pickColour: (label) => `${label}: renk seç`, colourDefault: 'Varsayılan', colourCustom: 'Özel…', clear: 'Temizle', clearLabel: (label) => `${label}: temizle`,
      colorPrimary: 'Ana renk', colorSecondary: 'İkinci renk', colorSuccess: 'Başarı', colorInfo: 'Bilgi', colorWarning: 'Uyarı', colorError: 'Hata', colorText: 'Yazı', colorMutedText: 'Soluk yazı',
      colorStrongBorder: 'Koyu çerçeve', colorRaisedSurface: 'Kabarık yüzey', colorSunkenSurface: 'Çökük yüzey',
      fontSize: (label) => `${label}: boyut`, fontSizePlaceholder: 'Boyut', fontUnit: (label) => `${label}: birim`, fontWeight: (label) => `${label}: kalınlık`, fontWeightPlaceholder: 'Kalınlık',
      fontFamily: (label) => `${label}: yazı ailesi`, fontFamilyPlaceholder: 'Yazı tipi', fontSans: 'Düz', fontSerif: 'Tırnaklı', fontMono: 'Eş aralıklı', fontItalic: 'İtalik',
      invalidJson: 'Geçersiz JSON', moveUp: 'Yukarı taşı', up: 'Yukarı', moveDown: 'Aşağı taşı', down: 'Aşağı', removeItem: 'Öğeyi kaldır', remove: 'Kaldır', item: (n) => `${n}. öğe`, addItem: 'Öğe ekle',
      required: (label) => `${label} gerekli`,
    },
    controls: {
      notConnected: 'Bağlı değil: bu kumandaya bir işlem seçilmedi.', stale: 'Ölçüm eski, kumanda bu yüzden kapalı.', unknown: 'Şu anki durum bilinmiyor, kumanda bu yüzden kapalı.',
      pending: 'Gönderiliyor…', confirmed: 'Tamam', mismatch: 'Cihaz farklı bir değer bildiriyor.', failed: 'Değişiklik yapılamadı.', readOnly: 'Bu kumandayı kullanma izniniz yok.', retry: 'Yeniden dene',
      confirmPrompt: 'Emin misiniz?', confirm: 'Onayla', cancel: 'Vazgeç', typeToConfirm: 'Onaylamak için "{text}" yazın', run: 'Çalıştır', apply: 'Uygula', enterNumber: 'Bir sayı girin.',
      outOfRange: '{min} ile {max} arasında bir değer girin.', current: 'Şu an: {value}', decrease: 'Azalt', increase: 'Artır', on: 'Açık', off: 'Kapalı', unknownLabel: 'Bilinmiyor',
      reported: (value) => `Bildirilen: ${value}`, value: 'Değer', setpoint: 'Ayar değeri', now: 'Şimdi', save: 'Kaydet', reset: 'Sıfırla',
    },
    table: {
      search: 'Ara', clearSearch: 'Temizle', columns: 'Sütunlar', actions: 'İşlemler', noMatches: 'Uyan satır yok.', rowsShown: (shown, total) => `${total} satırdan ${shown} tanesi gösteriliyor`,
      pageOf: (page, pages) => (pages === null ? `Sayfa ${page}` : `Sayfa ${page} / ${pages}`), rowCount: (count) => `${count} satır`, range: (from, to, total) => `${from}–${to} / ${total}`,
      previous: 'Önceki', next: 'Sonraki', pager: 'Tablo sayfaları', rowNumber: 'Satır', table: 'Tablo',
    },
    feed: { unknownDay: 'Zamanı bilinmiyor' },
    charts: {
      lineChart: 'Çizgi grafik', areaChart: 'Alan grafiği', barChart: 'Çubuk grafik', pieChart: 'Pasta grafik', scatterChart: 'Dağılım grafiği', histogram: 'Histogram', heatmap: 'Isı haritası', gauge: 'Kadran',
      total: 'Toplam', other: 'Diğer', series: 'Seri', count: 'Adet', mean: (value) => `Ortalama ${value}`, median: (value) => `Ortanca ${value}`, all: 'Hepsi', value: 'Değer', resetZoom: 'Yakınlaştırmayı sıfırla',
      aboveScale: 'Ölçeğin üstünde', belowScale: 'Ölçeğin altında', scaleHint: 'Ölçeğin çok dışında: kart ayarlarından en az ve en çok değeri belirleyin.',
    },
    stat: {
      justNow: 'az önce', forMinutes: (n) => `${n} dakikadır`, forHours: (n) => `${n} saattir`, forDays: (n) => `${n} gündür`, spanMinutes: (n) => `${n} dk`, spanHours: (n) => `${n} sa`, spanDays: (n) => `${n} gün`,
      unknown: 'Bilinmiyor', on: 'Açık', off: 'Kapalı', stale: '(eski)',
      trend: (span, points, from, to) => `Eğilim${span ? `, ${span}` : ''}: ${points} nokta, ${from} değerinden ${to} değerine`,
      min: (value) => `En az ${value}`, max: (value) => `En çok ${value}`, latest: (value) => `Son ${value}`, of: (target) => `/ ${target}`,
      progress: (value, target, percent) => `${value}${target !== null ? ` / ${target}` : ''}${percent ? `, ${percent}` : ''}`,
    },
    issues: {
      boolean: (label) => `${label}: açık ya da kapalı olmalı`, number: (label) => `${label}: sayı olmalı`, min: (label, p) => `${label}: en az ${p.min} olmalı`, max: (label, p) => `${label}: en çok ${p.max} olmalı`,
      option: (label) => `${label}: seçeneklerden biri olmalı`, notOption: (label) => `${label}: seçenekler arasında yok`, optionList: (label) => `${label}: seçenek listesi olmalı`,
      unknownOption: (label, p) => `${label}: "${p.option}" seçenekler arasında yok`, color: (label) => `${label}: bir renk değil (#hex, rgb(), hsl() ya da tema rengi kullanın)`, icon: (label) => `${label}: bir simge adı değil`,
      font: (label) => `${label}: bir yazı tipi değil`, list: (label) => `${label}: liste olmalı`, maxItems: (label, p) => `${label}: en fazla ${p.max} öğe`, text: (label) => `${label}: yazı olmalı`,
      maxLength: (label, p) => `${label}: en fazla ${p.max} karakter`, required: (label) => `${label} gerekli`, minBelowMax: () => 'En çok, en azdan büyük olmalı', positiveStep: () => 'Adım 0’dan büyük olmalı',
      linkTarget: (label) => `${label}: site içi bir yol (/…) ya da https, http veya mailto adresi olmalı`, url: (label) => `${label}: https/http adresi ya da site içi yol olmalı`,
    },
    common: { yes: 'Evet', no: 'Hayır' },
  },
};

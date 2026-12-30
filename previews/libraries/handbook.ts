// The sample site: the handbook of a made-up weather station, as the files its author would keep.
import type { Lang } from './words';
const en = {
  'index.md': `# Weather station

A small station for the garden: it measures rain, wind and temperature, and this is its handbook.

:::tip Where to begin
Put it together first. It takes about half an hour.
:::

## What is in the box

- the post, in two parts
- the rain cup
- the wind wheel
- a bag with **six** screws

## When something is missing

Write to us, with a picture of the box.
`,
  '01-start/_category_.json': '{ "label": "First steps", "collapsed": false }',
  '01-start/01-build.md': `# Put it together

You need a screwdriver and somebody to hold the post.

1. Push the two parts of the post together.
2. Screw the rain cup on, **not too tight**.
3. Put the wind wheel on top and let it spin once.

> [!WARNING] Mind the wheel
> Its edges are thin. Hold it in the middle.
`,
  '01-start/02-place.md': `# Find a place

The best place is open to the sky and away from walls.

| Place | Rain | Wind |
|---|---|---|
| Lawn | good | good |
| Balcony | poor | fair |
| Roof | good | very good |

## How high?

Two metres above the ground is enough.
`,
  '02-use/_category_.json': '{ "label": "Every day", "collapsed": false }',
  '02-use/01-values.md': `---
title: "Read the values"
description: "Three numbers and what they mean."
---

The station sends a line every minute:

\`\`\`json title="station.json"
{ "rain": 1.2, "wind": 14, "temperature": 8.5 }
\`\`\`

## Rain

Millimetres in the last hour. Above **10** it is time to bring the washing in.

:::info How it counts
The cup tips over at 0.2 mm. The station counts how often.
:::

## Wind

Kilometres per hour, as an average of ten minutes.

:::danger Above 90
Take the wheel down. It is not made for a storm.
:::

## By program

\`\`\`js
const { rain } = await station.read();
if (rain > 10) console.log("Bring the washing in!");
\`\`\`
`,
  '02-use/02-care.md': `# Look after it

- [x] Empty the cup of leaves
- [ ] Wipe the wheel once a month
- [ ] Change the battery in autumn
`,
};
const tr: typeof en = {
  'index.md': `# Hava istasyonu

Bahçe için küçük bir istasyon: yağmuru, rüzgârı ve sıcaklığı ölçer. Bu da onun el kitabı.

:::tip Nereden başlamalı
Önce parçaları birleştirin. Yarım saat kadar sürer.
:::

## Kutudan çıkanlar

- iki parçalı direk
- yağmur kabı
- rüzgâr çarkı
- içinde **altı** vida olan bir torba

## Eksik bir şey varsa

Kutunun bir fotoğrafıyla bize yazın.
`,
  '01-start/_category_.json': '{ "label": "İlk adımlar", "collapsed": false }',
  '01-start/01-build.md': `# Birleştirmek

Bir tornavida ve direği tutacak biri gerekiyor.

1. Direğin iki parçasını birbirine geçirin.
2. Yağmur kabını vidalayın, **çok sıkmayın**.
3. Rüzgâr çarkını tepeye takın ve bir kez döndürün.

> [!WARNING] Çarka dikkat
> Kenarları incedir. Ortasından tutun.
`,
  '01-start/02-place.md': `# Yer seçmek

En iyi yer, üstü açık ve duvarlardan uzak olandır.

| Yer | Yağmur | Rüzgâr |
|---|---|---|
| Çimenlik | iyi | iyi |
| Balkon | zayıf | orta |
| Çatı | iyi | çok iyi |

## Ne kadar yüksek?

Yerden iki metre yeterlidir.
`,
  '02-use/_category_.json': '{ "label": "Her gün", "collapsed": false }',
  '02-use/01-values.md': `---
title: "Değerleri okumak"
description: "Üç sayı ve anlamları."
---

İstasyon dakikada bir satır gönderir:

\`\`\`json title="istasyon.json"
{ "rain": 1.2, "wind": 14, "temperature": 8.5 }
\`\`\`

## Yağmur

Son bir saatte düşen milimetre. **10** üstündeyse çamaşırları toplama zamanıdır.

:::info Nasıl sayar
Kap 0,2 mm'de devrilir. İstasyon kaç kez devrildiğini sayar.
:::

## Rüzgâr

Saatte kilometre, on dakikanın ortalaması.

:::danger 90 üstünde
Çarkı indirin. Fırtına için yapılmadı.
:::

## Programla

\`\`\`js
const { rain } = await station.read();
if (rain > 10) console.log("Çamaşırları toplayın!");
\`\`\`
`,
  '02-use/02-care.md': `# Bakım

- [x] Kaptaki yaprakları boşaltın
- [ ] Çarkı ayda bir silin
- [ ] Pili sonbaharda değiştirin
`,
};
export type Handbook = Record<string, string>;
export const HANDBOOK: Record<Lang, Handbook> = { en, tr };

const NUMBER = /^(\d+)-/;
const split = (path: string) => { const cut = path.lastIndexOf('/') + 1; return [path.slice(0, cut), path.slice(cut)] as const; };
/** The pages of the same folder that carry a number, in their order. */
export const beside = (files: Handbook, path: string) => { const [dir] = split(path); return Object.keys(files).filter((f) => split(f)[0] === dir && NUMBER.test(split(f)[1]) && f.endsWith('.md')).sort(); };
/** Changes places with the neighbour above (-1) or below (1): the two numbers are exchanged. Returns the files and the page's new path. */
export function moved(files: Handbook, path: string, by: -1 | 1): [Handbook, string] {
  const row = beside(files, path), other = row[row.indexOf(path) + by];
  if (!row.includes(path) || !other) return [files, path];
  const [dir, a] = split(path), b = split(other)[1], na = NUMBER.exec(a)![1], nb = NUMBER.exec(b)![1];
  const to = `${dir}${a.replace(NUMBER, `${nb}-`)}`, from = `${dir}${b.replace(NUMBER, `${na}-`)}`;
  return [Object.fromEntries(Object.entries(files).map(([f, text]) => [f === path ? to : f === other ? from : f, text])), to];
}
/** One more page at the end of the second folder. */
export function added(files: Handbook, title: string, text: string): [Handbook, string] {
  const row = beside(files, '02-use/01-x.md'), n = Math.max(0, ...row.map((f) => Number(NUMBER.exec(split(f)[1])![1]))) + 1, path = `02-use/${String(n).padStart(2, '0')}-page-${n}.md`;
  return [{ ...files, [path]: `# ${title} ${n}\n\n${text}\n` }, path];
}

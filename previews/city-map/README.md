# City map preview

A made-up city in 3D: colour the buildings by use, density or the walk to the metro and to a school, turn its data on and off (metro, tram, bus,
cycle routes, traffic, schools, health, shopping centres, culture, sports), show population, jobs,
energy use or journeys as a heat map, 3D columns, dots, bubbles or districts, place a new metro station and see how many more
residents reach one within ten minutes, and compare the scores of the districts. No tiles, no fonts, no requests to other hosts.

- `city.ts`: the city and everything counted from it (pure; the same city every time). `city.test.ts` holds its rules.
- `layers.ts`: the city's data; lines find their way through the streets and over the bridges. `layers.test.ts` checks that.
- `measures.ts`: what can be counted, and the shapes it is shown in; its test checks that no display loses or doubles anything.
- `map.ts`: the city on MapLibre GL, in the page's own colour tokens. `view.ts`: what the page asks of it, so the tests need no WebGL.
- `words.ts`: English and Turkish. `App.tsx`, `main.tsx`: the page. `index.html?lang=tr&back=/tr` sets the language and the way back;
  `#city`, `#layers`, `#heat`, `#columns`, `#metro`, `#scenario` or `#district` the first view, and the window event `kui:look` another one later.

`map.ts` and `main.tsx` need that library, so the repo's own type check leaves them out: `npx tsc -p previews/city-map` checks them.

`npm run build:preview-city` installs MapLibre in this folder only (the library itself does not need it) and writes `dist-preview/city-map`;
`OUT=<folder>` puts it elsewhere. The page that frames it sets the `dark` class, the colour tokens, `--kui-corner` and `--kui-font` on the
frame's document.

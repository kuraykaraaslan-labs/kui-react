# City map preview

A made-up city in 3D: colour the buildings by use, density or the walk to the metro and to a school, turn its data on and off (metro, tram, bus,
cycle routes, traffic, schools, health, shopping centres, culture, sports), show population, jobs,
energy use or journeys as a heat map, 3D columns, dots, bubbles or districts, watch the buses,
trams and metro of a simulated day move and see how full and how late they are, see hour by hour where people are from what the phone masts count,
place a new metro station and see how many more
residents reach one within ten minutes, and compare the scores of the districts. No tiles, no fonts, no requests to other hosts.

- `city.ts`: the city and everything counted from it (pure; the same city every time). `city.test.ts` holds its rules.
- `layers.ts`: the city's data; lines find their way through the streets and over the bridges. `layers.test.ts` checks that.
- `measures.ts`: what can be counted, and the shapes it is shown in; its test checks that no display loses or doubles anything.
- `transit.ts`: a weekday of public transport: every trip with its passengers, its delay and the traffic it meets. `Transit.tsx` is its panel: figures, lines, one vehicle's journey, one stop's departures, and time against distance.
- `phones.ts`: phones connected to each of 36 masts through the day, from homes, jobs, schools, shops, evenings out and full roads; the heat map is drawn from the masts' totals alone. `Phones.tsx` is its panel.
- The clock and the time bar of both are KUIreact's `TimeBar` (`useTimeBar`; the map reads it in every frame with `timeAt`).
- `App.tsx`: the page, in KUIreact's `AppShell`, `AppSidebar` and `AppTopBar`; each entry of the menu opens its panel beside the map.
- `map.ts`: the city on KUIviewer (its viewer, its layer drawing, its heat map and its picking), in the page's own colour tokens. `view.ts`: what the page asks of it, so the tests need no WebGL.
- `words.ts`: English and Turkish. `main.tsx` starts the page. `index.html?lang=tr&back=/tr` sets the language and the way back;
  `#city`, `#layers`, `#heat`, `#columns`, `#transit`, `#phones`, `#metro`, `#scenario` or `#district` the first view, and the window event `kui:look` another one later.

Pointing at a vehicle, a stop, a line, a place or a mast opens a small card; pressing it opens its details on the page it belongs to.

KUIviewer comes from its source, because the npm package does not export the drawing of data layers and would bring in the whole viewer: a
checkout with its packages installed is expected beside this repo (`../kui-viewer`), or where `KUIVIEWER_ROOT` says. So the repo's own type
check leaves `map.ts` and `main.tsx` out: `npx tsc -p previews/city-map` checks them.

`npm run build:preview-city` writes `dist-preview/city-map`; `OUT=<folder>` puts it elsewhere. The page that frames it sets the `dark` class,
the colour tokens, `--kui-corner` and `--kui-font` on the frame's document.

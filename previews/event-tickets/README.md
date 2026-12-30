# Event tickets preview

A whole ticket platform, to try without an account: the public site, the payment page, and the panels of the office, of a hall, of an artist and of
marketing. All of them work on the same data, so a hall changed in the office is changed for the buyer, and a ticket bought on the site opens the
door in the hall's panel. The cities, halls, artists and buyers are made up; nothing is charged, stored or sent.

- `world.ts`: the platform itself (pure). An event is what the posters say; a session is what is sold: that event, in a hall, at the hall's own
  hour, with a price for each section. Orders are the only record of what is taken. A payment has the order's number as its key, so it counts once.
  The door names the reason when it refuses. `check` looks for sections without seats, seats without a section and missing prices.
- `data.ts`: the made-up country. `words.ts`: English and Turkish. `art.tsx`: the posters and the small plans, drawn in code.
- `site.tsx`, `checkout.tsx`: the public site, in the look of `app/theme/event`, and the way from a seat to a ticket.
- `office.tsx`, `editor.tsx`, `door.tsx`: the panels, the plan of a hall to drag, size and turn, and the ticket check.
- `App.tsx`: the strip on top is not a part of the platform; it changes who one is. `index.html?lang=tr&back=/tr` sets the language and the way back;
  `#home`, `#event`, `#seats`, `#hold`, `#ticket`, `#door`, `#sales`, `#orders`, `#hall`, `#artist` or `#posts` the first view, and the window event
  `kui:look` another one later.

`npm run build:preview-tickets` writes `dist-preview/event-tickets`; `OUT=<folder>` puts it elsewhere. The page that frames it sets the `dark` class
and `--kui-font` on the frame's document. The platform keeps its own colours and says so with `data-own` on its root.

# Event tickets preview

Buying a seat, to try without an account: choose on the map, the seats are held for five minutes, a payment step that asks for nothing, tickets
with a readable QR code, and the door, where a ticket works once. The event, the hall and the other buyers are made up.

- `hall.ts`: the seats, the holds, the other buyers and the door (pure; the same answers give the same evening).
- `words.ts`: English and Turkish. `App.tsx`, `main.tsx`: the steps. `index.html?lang=tr&back=/tr` sets the language and the way back;
  `#seats`, `#hold`, `#ticket` or `#door` the first view, and the window event `kui:look` another one later.

`npm run build:preview-tickets` writes `dist-preview/event-tickets`; `OUT=<folder>` puts it elsewhere. The page that frames it sets the `dark`
class, the colour tokens, `--kui-corner` and `--kui-font` on the frame's document.

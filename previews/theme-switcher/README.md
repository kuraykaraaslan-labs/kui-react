# Theme switcher preview

One brand colour in, a whole theme out, on real parts of this library: a dashboard, a shop, a form and a chat. Eight ready themes, greys, corners,
room and letters to choose, the ready themes side by side on one page, and the finished CSS to copy. Nothing is saved or sent.

- `theme.ts`: the rules (pure). A theme is five choices; `tokensOf` makes the colour tokens of the light or dark mode from them and moves a colour
  that is hard to read until every pair of text and ground in `PAIRS` has at least 4.5:1. `styleOf` puts a theme on one element, `cssOf` writes it as CSS.
- `words.ts`: English and Turkish. `Screens.tsx`: the sample screens. They know nothing about the theme: they read the tokens.
- `App.tsx`, `main.tsx`: the tool. Its own parts keep the page's theme. `index.html?lang=tr&back=/tr` sets the language and the way back; `#themes`,
  `#brand`, `#compare` or `#code` the first view, and the window event `kui:look` another one later.
- `preview.css`: corners come from `--corner` and room from `--spacing`, so a theme on an element changes these too.

`npm run build:preview-themes` writes `dist-preview/theme-switcher`; `OUT=<folder>` puts it elsewhere. The page that frames it sets the `dark`
class, the colour tokens, `--kui-corner` and `--kui-font` on the frame's document.

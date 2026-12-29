# Smart home preview

A working dashboard to look at without an account: five boards of WidgetKit cards over a simulated evening (16:30 to 23:00) in the
demo house of kui-wordpress-saas' 3D preview. All values are made up.

- `house.ts`: the simulator (pure; one step is a minute, the same answers give the same evening) and the values the cards can show.
- `boards.ts`: the sample boards, and what the browser keeps of a visitor's changes. A kept board that cannot be read is the sample again.
- `words.ts`, `kit-tr.ts`, `kit-tr.texts.json`: English and Turkish. The kit's Turkish loads only on Turkish pages.
- `kinds.ts`: the widget types on offer. Nothing that loads from another site.
- `App.tsx`, `main.tsx`: the frame around the boards. `index.html?lang=tr&model=/tr/demo-ev` sets the language and the link to the 3D house;
  `#energy` (or `home`, `rooms`, `lights`, `safety`, `alarm`, `edit`) the first view, and the window event `kui:look` another one later.

`npm run build:preview-dashboard` writes `dist-preview/smart-home`; `OUT=<folder>` puts it elsewhere. The page that frames it sets the `dark`
class, the colour tokens, `--kui-corner` and `--kui-font` on the frame's document.

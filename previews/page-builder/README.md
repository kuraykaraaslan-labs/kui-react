# Page builder preview

Building a page from blocks, to try without an account: drag a block onto the page, change it in a form, look at it at the width of a phone, and
read the page as the data it is. It opens with a page that
stands with the Uyghur Turks, with the drawing of the popup on kuray.dev; the other sample pages are made-up businesses. The bar above is an
editor's own: the site's pages, name and address of this one, whether it is published, what is not saved yet, the width of the screen, save and
publish. Saving lasts as long as the demo is open; nothing is sent.

- `page.ts`: the page as a list of blocks, with adding, moving, copying, removing, undo and redo, and reading it back from JSON (pure).
- `words.ts`: English and Turkish, the fields of every kind of block and what a new one starts with. `pictures.ts`: the drawn pictures.
- `Draw.tsx`: which component draws which kind. Most are the landing sections of this library. A new kind needs an entry here and in `words.ts`.
- `Canvas.tsx`: the page in a frame of its own, so its breakpoints follow the chosen device; the outlines and tools lie over it.
- `App.tsx`, `main.tsx`: the editor. `index.html?lang=tr&back=/tr` sets the language and the way back, `start=bakery` another sample page; `#build`, `#edit`, `#phone`, `#data` or
  `#preview` the first view, and the window event `kui:look` another one later.

`npm run build:preview-builder` writes `dist-preview/page-builder`; `OUT=<folder>` puts it elsewhere. The page that frames it sets the `dark`
class, the colour tokens, `--kui-corner` and `--kui-font` on the frame's document.

# Libraries preview

KUIplayer, KUIcalendar and KUIgantt, each at work on a page of its own. Static files, English and Turkish, light and dark. Everything in it is
made up; it keeps nothing and sends nothing.

```
npm run build:preview-libraries        # into dist-preview/, or OUT=<folder>
```

The three libraries are built from their source: `KUIPLAYER_ROOT`, `KUICALENDAR_ROOT` and `KUIGANTT_ROOT` say where the checkouts are
(default: beside this repo). They use this repo's React.

| Page | What is shown | Looks (`#…` or the `kui:look` event) |
|---|---|---|
| `player.html` | the player, an ordinary `<video>` dressed with it, podcast with transcript, study mode | `film` `dress` `transcript` `study` |
| `calendar.html` | a studio's week: drag, book, solve a room booked twice | `month` `week` `day` `agenda` `resource` |
| `gantt.html` | a timber cabin's plan: late permit, second crew, critical path, export | `plan` `late` `crew` |
| `native.html` | KUInative: a bakery's app in a phone, in light and dark side by side, or on a tablet | `today` `orders` `oven` `chat` |

The last page is there only with `KUINATIVE_ROOT`: that demo is an Expo app of its own, built in its repo with `npm run build:preview-bakery`.

Address: `?lang=en|tr&back=<address>`. The logic without a screen is in `plan.ts` and `week.ts`, with tests.

The film (`public/town.mp4`) is our own animation with a synthesised sound track; it needs no outside licence.

The three `.tsx` pages are left out of the root type check, because the libraries are not part of this repo; check them with
`npx tsc -p previews/libraries/tsconfig.json`.

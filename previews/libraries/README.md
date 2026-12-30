# Libraries preview

KUIplayer, KUIcalendar and KUIgantt, each at work on a page of its own. Static files, English and Turkish, light and dark. Everything in it is
made up; it keeps nothing and sends nothing.

```
npm run build:preview-libraries        # into dist-preview/, or OUT=<folder>
```

The three libraries are built from their source: `KUIPLAYER_ROOT`, `KUICALENDAR_ROOT` and `KUIGANTT_ROOT` say where the checkouts are
(default: beside this repo). They use this repo's React. docs-engine is built from `KUIDOCS_ROOT` (default `../docs-engine`) with its own packages,
so run `npm ci` there first; `KUIDEPLOYER_ROOT` only gives the version number.

| Page | What is shown | Looks (`#…` or the `kui:look` event) |
|---|---|---|
| `player.html` | the player, an ordinary `<video>` dressed with it, podcast with transcript, study mode | `film` `dress` `transcript` `study` |
| `calendar.html` | a studio's week: drag, book, solve a room booked twice | `month` `week` `day` `agenda` `resource` |
| `gantt.html` | a timber cabin's plan: late permit, second crew, critical path, export | `plan` `late` `crew` |
| `docs.html` | docs-engine itself, reading a folder that is kept in memory: write a page, move a file, break one | `write` `boxes` `menu` |
| `deployer.html` | kui-deployer as the application it is, in KUIreact's `AppShell`: projects (deployments, log, errors, cron jobs, domains, variables, webhooks, settings), databases, Redis, queue. Acted out in `deployer/`; nothing of the product's code is in it. The dashed box in the menu is not a part of the app: it pushes to GitHub and shows what visitors get | `overview` `push` `queue` `broken` `back` `project` `databases` `redis` `errors` |
| `vpn.html` | VPN management for many companies, in KUIreact's `AppShell`, `AppSidebar` and `AppTopBar`. Devices and gateways are both VPN clients; a gateway brings the machines behind it. Who is connected (disconnect, block, log), servers, gateways, subnets, DHCP, DNS, devices, people and groups, firewall, website filter, access log, alerts, a sealed record. Acted out in `vpn/`; nothing of the product's code is in it | `overview` `connected` `gateways` `servers` `subnets` `dhcp` `firewall` `filter` `travel` `companies` |
| `native.html` | KUInative: a bakery's app in a phone, in light and dark side by side, or on a tablet | `today` `orders` `oven` `chat` |

The last page is there only with `KUINATIVE_ROOT`: that demo is an Expo app of its own, built in its repo with `npm run build:preview-bakery`.

What `vpn/` writes (server and client files, answers for a client, nftables) was run once on OpenVPN 2.6.19 and nftables 1.0.9: tunnel, bridge, `iroute`, disconnect, block and the change to another server. Kept simple on purpose: the servers are linked with each other and that link is not shown; places come from the public address, which is rough for phones; a website filter in the DNS does not stop who asks another DNS server, and the page says so.

`Frame.tsx` is the frame of the libraries' own demo sites. These pages and the deployer keep their own colours: they set `data-own` on `<html>`, and a page around them lends only its font and the colour mode.

Address: `?lang=en|tr&back=<address>`. The logic without a screen is in `plan.ts`, `week.ts`, `deployer/world.ts`, `handbook.ts`, `vpn/net.ts` (addresses), `vpn/world.ts` (the service) and `vpn/record.ts`, with tests.
`disk.ts` stands in for `node:fs`; diagrams (mermaid) are left out of docs-engine's page because of their size.

The film (`public/town.mp4`) is our own animation with a synthesised sound track; it needs no outside licence.

The `.tsx` pages are left out of the root type check, because the libraries are not part of this repo; check them with
`npx tsc -p previews/libraries/tsconfig.json`.

# Changelog

All notable changes to this project will be documented here. Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added
- SeatMapPicker: standing areas. A section with `standing` (places left and in all) counts on the map like one with seats, and `renderStanding` says
  what its page shows, e.g. a number to choose. Sections without it are unchanged.
- `previews/event-tickets`: the whole ticket platform in place of one purchase: the public site in the look of the event theme, the payment page,
  and panels for the office, a hall, an artist and marketing, all on the same data. Seated and standing sections, a plan to drag, size and turn,
  sessions in the hall's own time, orders with refunds and invoices, and a door that names the reason when it refuses. In English and Turkish.
- `previews/page-builder`: the bar of an editor: the site's pages, name and address, published or draft, what is not saved, save and publish.
- ConsentList: WhatsApp as a fourth channel, apart from SMS, in `CRM_CONSENT_CHANNELS`, `CrmConsentChannelEnum` and `messages.whatsapp`. It is
  shown by default; `channels={['email', 'sms', 'call']}` keeps the earlier list.
- `previews/libraries`: VPN management for many companies as a whole application, with eighteen pages in the frame of this library. Each company has its own
  block of addresses, servers, subnets, people, firewall and website filter. A gateway is a VPN client that brings the machines behind it: routed, with a
  range that stands in when its LAN is taken, or bridged, with addresses from the DHCP server. Clients and machines behind gateways are in one list; each can
  be disconnected or blocked, and leaves a line in the access log.
- `previews/libraries`: two more pages. docs-engine turns Markdown into a documentation site while one writes, and kui-deployer is acted
  out as the application it is: projects with their deployments, live log, errors, cron jobs, domains, variables and webhooks, and databases, Redis,
  the queue and settings beside them. GitHub and the visitors stand outside it, to push a good or a broken version. In English and Turkish.
- `previews/libraries`: the pages of the libraries look like the libraries' own demo sites, in their own colours; docs-engine's result is a whole
  documentation site with menu, top bar, contents and footer.
- `previews/libraries`: KUIplayer, KUIcalendar and KUIgantt at work, one page each, as static files (`npm run build:preview-libraries`):
  a film of our own with chapters and subtitles, a studio's week with a room booked twice, and the plan of a timber cabin that moves when a permit
  is late, in English and Turkish. The three are built from checkouts beside this repo (`KUIPLAYER_ROOT`, `KUICALENDAR_ROOT`, `KUIGANTT_ROOT`).
- `previews/theme-switcher`: a theme from one brand colour as static files (`npm run build:preview-themes`): eight ready themes, greys, corners,
  room and letters, tried on a dashboard, a shop, a form and a chat made of this library's parts, in light and dark. Colours that are hard to read
  are moved until text has 4.5:1; themes stand side by side on one page, and the CSS can be copied. In English and Turkish.
- `previews/page-builder`: a page builder as static files (`npm run build:preview-builder`): twelve kinds of block, most of them the landing
  sections of this library, dragged onto a page that is drawn at the width of a desktop, a tablet or a phone; settings from SchemaForm, undo and
  redo, the page as JSON to read and change, and three sample pages to start from, shown as pictures above the blocks, in English and Turkish. It works by keyboard and touch, and keeps and sends nothing.
- PricingGrid and PricingPlanCard: `labels` (popular, custom, monthly, yearly, once, the switch and the saving) and `locale` for the prices.
  The defaults are unchanged.
- LocaleSwitcher: five more flags in `LocaleFlag`, Kazakh (kk), Kyrgyz (ky), Azerbaijani (az), Turkmen (tk) and Uzbek (uz), so
  twenty-one in all: the same drawings as the KUI WordPress theme's `.kui-flag` and kui-ejs.
- `previews/city-map`: a made-up city in 3D as static files (`npm run build:preview-city`): eleven layers of city data, four
  measures as heat map, 3D columns, dots, bubbles or districts, the buses, trams and metro of a simulated day in motion with how full and how late
  they are, where people are at any hour from the counts of 36 phone masts, walking time to metro and school, a new station with its before and
  after, and district scores, in English and Turkish. Pointing at a vehicle, stop, place or mast shows a small card, pressing it its details.
  The frame and its menu are AppShell, AppSidebar and AppTopBar; the map is drawn by KUIviewer, built from a checkout beside this repo (`KUIVIEWER_ROOT`).
- `previews/event-tickets`: buying a seat as static files (`npm run build:preview-tickets`), from the seat map to the check at the door, with
  simulated other buyers, in English and Turkish. It asks for no data and sends nothing.
- SeatMapPicker: `messages` and `formatPrice`; TicketCard: `messages`, `locale` and `code` (a readable code in place of the drawn pattern).
  The defaults stay Turkish with lira. The space key opens a section of the map; the map and the seats stand in the middle, the seats left and
  the price are said once, sold seats can be seen in the dark theme, and TicketCard's notches meet its dashed line on a phone.
- `previews/smart-home`: a smart home dashboard as static files (`npm run build:preview-dashboard`), built from WidgetKit, AppShell and
  AppSidebar, with a simulated evening in a made-up house, in English and Turkish. kui-wordpress-saas shows it on a page.
- AppSidebar: its remaining fixed texts (collapse, expand, search, the navigation's name) can be translated through `messages`; AppShell:
  `openSidebarLabel` and `closeSidebarLabel`. The defaults are unchanged.
- WidgetBoard: `defaultEditing` opens it in the edit mode.
- AppShell: `activeView`, for a sidebar that switches the view without a route; the mobile drawer closes when it changes.
- TimeBar: play, pause and move through a stretch of time, with the curve of a value as the track of the slider and a choice of paces.
  `useTimeBar` is its clock, which a canvas or 3D scene reads in every frame with `timeAt`; `TimeCurve` is the curve and slider alone.
  It does not start by itself for visitors who asked for less motion.
- AssignmentsDrawer: assigning a baseline to every device asks for the number of devices typed back also when none is in it yet
  (0). With no device in it the check gave no plan, and Assign stored an assignment that holds every device that joins later with one
  press.
- NewJobDrawer and BaselineEditorDrawer (device settings): closing them after a change (Cancel, Close, Escape, the backdrop) asks
  "Discard your changes?" first, and the browser asks before the page goes; untouched, they close at once. New job's own wave sizes and
  gates out of range ("10,abc", 150 %) are refused under their fields and keep Check closed, instead of being trimmed and clamped
  silently. New messages `fleet.wavesInvalid`, `fleet.gateRange`.
- BaselineEditorDrawer: a sealed password at the top of its section (`broker.password`, not inside a list) opens as part of the
  baseline again. It opened as not included, so the next save of the baseline (a rename) removed the password without a word.
- SectionEditorDrawer (device settings): a change the device refused or undid says why in words ("The device refused this change (it
  cannot use one of the values)."), never the device's raw code; a code with no words gives the sentence without a reason. New message
  group `refusals` (the mgmt/1 setValue codes) and `editor.rejectedNoReason`, `editor.revertedNoReason`.
- SectionEditorDrawer (device settings): typed values are no longer dropped silently. Close, Escape and the backdrop ask "Discard your
  changes?" first, closing or reloading the page asks the browser, and "Load again" after a conflict replaces the typed values with the
  section as it now is (a later Save no longer overwrites the other change unseen). New messages `editor.discardTitle`, `discardBody`,
  `discard`, `keepEditing`.
- LoraCodecEditor: `onDirtyChange` (the id or the table differs from what the editor opened with), and closing or reloading the page
  with unsaved changes asks first (`beforeunload`). The host asks before its drawer closes or Cancel goes back.
- PhoneInput (`domains/common/location`): a phone number with its country in front, a searchable list of countries with their calling codes, and
  one field that keeps the whole international number; `country` for the visitor's country (GeoIP). `libs/utils/phone`: `internationalPhone`,
  `countryOfPhone`. RequestForm's `tel` fields use it (new prop `country`).
- Partner domain, a dashboard (ported from the WordPress partner portal, `kui-partners`): `PartnerCompanyHeader` (logo or initial, type, status,
  country, website; the partner admin saves or removes the logo), `PartnerFigures` (completed projects, renewals, estimated gain per
  currency, open projects, discount, partner since), `PartnerProjectList` and `PartnerRenewalList`. `/theme/partner` opens with them.
- RequestForm: a field of the type `tel` (6 to 15 digits), new message `tel`.
- PipelineBoard, the full pipeline screen (brought back from the WordPress `kui-crm`): `variant="board"`, `height`, `now` /
  `timeZone`, `activityBar`, `searchable`, `foldedStageIds` / `onFoldedStagesChange`, `onDealAdd` / `quickAddFields`,
  `onStageAdd` / `onStageRename` / `onStageReorder` / `onStageRemove`, `stageMenuItems`, `onDealPriorityChange`, `moveControl`,
  `dealCardLabels`. Without them the board is as before.
- DealCard: `deal.priority` (stars; `onPriorityChange`), `deal.quote`, `deal.nextActivity` with its state against `now`,
  `variant="board"`, `footer`. Helpers `dealActivityState`, `formatDealDay`, `matchesDeal`.
- KanbanBoard: `variant="board"`, `height`, `collapsedIds` / `onCollapsedChange`, `onCardAdd` / `cardFields`, `onColumnAdd` /
  `onColumnRename` / `onColumnReorder` (header drag and menu) / `onColumnRemove`, `moveControl`; columns take `meta`, `countText`,
  `emptyText`, `locked`, `addable`, `menuItems`, cards `tone`; `renderCard` gets a second argument with `moveControl`.
- StarRating: `max`, `clearable`, `starLabel`.

### Changed
- RequestForm: a `country` field is a `CountrySelector` instead of a two-letter text box; new message `chooseCountry`. The value is
  still the two-letter code. The deal registration demo asks for the contact's name, e-mail and phone.

### Fixed
- DataTable (`mode="manual"`): a sort, page or search chosen right after the table was drawn could be taken back at once on a slow device.
- AlarmDetailView and the device log: a click right after the page was drawn could be lost on a slow device (Acknowledge did nothing, "Load more"
  read the first page again).
- VideoPlayer: the video plays from hosts that send no `Access-Control-Allow-Origin`. `crossorigin="anonymous"` was always on the
  `<video>`, which blocked them; it is now set only when a subtitle comes from another origin, where browsers require it. **A page
  that draws the video of another origin on a canvas** relied on the attribute and has to load its own.
- `InsightsKpiTile`, `insightsDelta` and `insightsFormat` live in `modules/domains/common/metrics` now, shared with the AI reports; the old
  addresses still work.
- The eSIM demo page uses a connection type that exists (`mobile`); it had `lte`.
- StateView: tails of letters ("Running", "Çalışıyor") are no longer cut off in the big and tile layouts.
- Callout: its default heading ("Note", "Tip", "Info", "Warning", "Danger") comes from the UI messages, so a host translates it
  with `UiMessagesProvider` (new keys `calloutNote` … `calloutDanger`); it was English in every language.
- LoRaWAN forms: a refusal under the gateway or device form is an alert, announced by a screen reader.
- KanbanBoard: a keyboard move that the host refuses keeps focus on the card, and folding a column keeps it on the column.
- PipelineBoard: the question for the lost reason no longer puts the card back in its old stage while it is open.
- SNMP mapping: Escape and the close button in a table's column go back to the table, as Back does; they closed the whole drawer
  and dropped the table being added.
- SNMP mapping: a value's or a table column's Done is held while its scale is not a number or an enum line is not "n=word".
  Before, the row kept its last good value and Done applied it without what was typed.
- DropdownMenu: a portalled menu opened inside an element marked `data-kui-portal` (`MENU_PORTAL_HOST_ATTR`) is drawn in that element
  instead of `document.body`. A host modal that holds the page's pointer and focus to itself (a Radix dialog) marks its content with
  it, so the menu's items can be pressed and reached by keyboard there.
- `/theme/partner`: on a phone the content column no longer grows wider than the screen, and the programme steps stand below each
  other, so their texts no longer overlap.

### Tests
- The IoT, payment and subscription tests no longer fail now and then on a busy machine: they wait for what they use (a view that listens to live
  events, a table's rows, a list's options, a dialog's focus). A live event sent while nobody listens now fails where it is sent.
- RulesetEditor: tests pinned with `it.fails` for six defects the next-boilerplate automation editor's e2e matrix found
  (its rows E7, E9, E10, E16, E23): two blocks added or pasted within a second are one undo step; a repeated Ctrl+V lands on
  the copy before it; the canvas menu keeps inside its container, not the window; a save in one tab clears another tab's
  unsaved draft of the same flow; a value field set to JSON does not flag text that does not parse. Each goes red when its
  defect is fixed (`*.findings.test.ts(x)`).
- TabGroup, RulesetEditor's useLeaveGuard and the IoT kit's Add attributes drawer: four more defects pinned the same way. A
  tab button has no `type`, so inside a form choosing a tab submits it (kui-ejs's TabGroup already says `type="button"`); in
  the Add attributes drawer this shows "A key is required." on Multiple's fresh rows (IoT matrix I8). The leave guard does
  not ask on browser Back (automation matrix E29) or before a link of the host app around the editor (E11).
  All ten are fixed now (below, under Fixed) and their tests are ordinary `it`s.

### Fixed
- RulesetEditor, the defects the automation editor's e2e matrix found (its rows E<n>):
  - Separate actions are separate undo steps (E7). Adding, pasting, duplicating, connecting, rewiring, deleting, grouping and
    moving no longer pass a history key, so two of them within a second are no longer joined; only typing in one field is.
  - A repeated Ctrl+V no longer lands on the copy before it (E10): `pasteClip` steps a copy that would lie exactly on blocks
    already there down and right (`PASTE_STEP`, 32 px, the step Duplicate uses) until it lies on none.
  - The canvas menu keeps inside the part of its container the window shows, not the whole container, so on a phone, a
    tablet or a short window a menu opened near the edge no longer runs off the screen (E16).
  - A save in one tab no longer throws away another tab's unsaved draft of the same flow (E23). A draft names the editor
    that wrote it (`Draft.by`, optional, so drafts kept before still read) and `DraftStore.clear(key, owners)` removes only
    an owner's: a save, an undo back to the saved state and Discard clear this editor's draft and the one it was offered.
  - A value field set to JSON flags text that does not parse ("Invalid JSON …"), as the JSON field does; the text is still
    kept as written (E9).
  - The leave guard asks on the browser's Back and before a link of the host app around the editor (the side menu, a
    breadcrumb) leaves (E29, E11), through the new `libs/hooks/useNavigationGuard`: capture listeners on the document
    (clicks) and the window (`popstate`) run before the host's router, so it never sees a held click or step; "Leave" lets
    it go on. Steps and links within the page are not asked about.
- IoT kit: AlarmRuleSetEditor's leave guard is `useNavigationGuard` too (its link guard moved there), so Back with unsaved
  rules now asks as well.
- TabGroup's and DetailHeader's tab buttons are `type="button"`: inside a form, choosing a tab no longer submits it (the
  IoT matrix's I8: the Add attributes drawer showed "A key is required." on Multiple's fresh rows).
- Dark mode: text on the primary and secondary colours is dark (`--primary-fg`, `--secondary-fg` `#0f172a`, as
  `--accent-fg` already was) and the pressed shades are light (`--primary-active` `#bfdbfe`, `--secondary-active`
  `#ddd6fe`), so they carry it. White on the dark theme's light blue and violet measured 2.54:1 and 2.72:1 (1.80 and 1.85
  on hover), under the 4.5:1 AA needs for a button's text; now 7.02, 9.90, 6.56 and 9.67, and 12.6 pressed. The same
  token also lifts the badges and buttons that put `text-primary-fg` on `bg-error` (2.77 to 6.45). Light mode is
  unchanged. StaffBadge without a `colour` takes `--primary-fg` text on its `--primary-active` default (white on the
  dark blue in light mode, dark on the light blue in dark mode); a given colour keeps white text. Showcase examples no
  longer pass white text or a theme token that turns light in dark mode. Tests.
- HeroSection: the hero picture is fetched with high priority, eagerly and decoded off the main thread (`fetchPriority`,
  `loading="eager"`): it is the first screen's largest element (LCP). Same fix as KUI WordPress's page-header image. Test.
- Secondary text on a primary surface is 90% of `primary-fg` (was 50–80%): MegaMenu.FeaturedCard eyebrow and
  description, ChatBox subtitle, TicketPurchaseBox label, WalletCard (primary card) labels. At 80% a brand whose dark
  theme has a light primary and dark text measured 4.4:1, under the 4.5:1 AA needs (Lighthouse on hermetry.com).
  kui-ejs ChatBox gets the same; KUInative has none of these components. AnnouncementBar's close icon keeps 70% (an
  icon needs 3:1).

### Added
- TeamMemberCard: `variant="top"` (the photo across the card's top, the text below it on the card's background), `variant="full"` (the photo fills the card, name and role lie on it) and `fallback="silhouette"` (a head and shoulders for a missing photo in place of the first letter, which stays the default). Cards fill the height of their grid cell, so a row lines up.
- Site traffic, Live tab: "Visitors one by one", the latest visitors of the past 24 hours as a table, a row per person:
  country and device, source and channel, entry page, exit page (with the other site they went on to) or the page they are
  on now and for how long, pages opened, active time, last seen. A row opens on a click to the person's visits and their
  pages in order. `SiteTrafficReport.live.visits` (`TrafficVisitSchema`, optional: a host that leaves it out shows no
  table); new `TrafficVisitorsCard`, `trafficPeople`, `visitSource`, `visitTech`. Same as kui-insights 0.6.0.
- DataTable `expandOnRowClick`: with `renderExpanded`, a click anywhere on a row opens or closes its details.
- Breadcrumb `compact`: only the levels between home and the current page, for a page whose logo leads home and whose title
  already names it. One level alone reads as a back link ("‹ Docs"), a top-level page renders nothing. The default is
  unchanged. kui-ejs and KUInative have the same prop.
- Right to left. Every component, theme page and the showcase take logical sides, so a page (or a part of one) with
  `dir="rtl"` mirrors: 1,228 physical Tailwind classes in 467 files became `ms-`/`me-`, `ps-`/`pe-`,
  `inset-s-`/`inset-e-`, `text-start`/`text-end`, `border-s`/`border-e`, `rounded-s`/`rounded-e`, `float-start`, and
  `origin-left` an `ltr:`/`rtl:` pair (`npm run fix:rtl`, scripts/rtl-logical-classes.mjs). `npm run audit:rtl` (CI,
  and lint-staged on commit) keeps physical sides out; scripts/rtl-physical.allow.json lists what may keep them.
  - Base CSS (styles/index.css): code, keys and `pre` read left to right; a filled e-mail, URL or phone field reads
    left to right; direction icons (arrow, chevron, angle(s), caret, reply, share, undo/redo, sign in/out) point the
    other way, except one a class already turns (`rotate-*`, `scale-x-*`) or marked `kui-no-flip`. Written with `[dir]`
    attributes: Tailwind's compiler turns `:dir(rtl)` into `:lang()` lists, which `dir="rtl"` alone never matches.
  - Slides and thumbs mirror (Toggle, ControlSwitch, Drawer, Slider track and drag, product gallery strip, showcase
    mobile sidebar); Progress, RangeSlider and ControlSlider fills and marks use inline-start; TreeView, TableOfContents
    and the Gantt task list indent on the start side; OrgChart rails; Tooltip arrow.
  - Horizontal arrow keys follow the reading direction (`isRtlElement`): TabGroup, CodeTabs, TreeView, OrgChart,
    IconPicker, DatePicker, Calendar (day grid, range keys), KanbanBoard (Alt+arrows), ImageGallery lightbox,
    SchemaForm segmented choice, showcase preview/code divider.
  - `left`/`right` props (Drawer `side`, DropdownMenu/UserMenu/MegaMenu `align`, Tooltip/Popover `placement`, Toast
    position, legend position) mean the start/end side and mirror; DropdownMenu's portalled menu swaps sides.
  - Drawn surfaces never mirror and carry `dir="ltr"`: charts (ResponsiveContainer `dir`, GaugeChart, BurnChart,
    Chart.js charts in domains), CodeEditor, DiffViewer, LogViewer, JsonTree/JSON editors, VideoPlayer timeline and
    controls, maps (MapView, WorldMap, VenueLeafletMap), the Gantt timeline, the ruleset canvas, seat plans,
    BeforeAfter, the camera recording timeline, the logo placement stage.
  - Showcase: an LTR / RTL switch in the top bar (`?dir=rtl` on load, remembered on the device).
  - Not yet: WidgetKit (its markup is a parity contract with kui-ejs and KUInative and changes in all three
    together; its progress card follows ui/Progress already). AGENTS.md rule 12. Tests for every behaviour above.
- LocaleSwitcher: `variant="modal"`, for a tight header or a long language list. A trigger button (the menu trigger's
  look without the chevron; `compact` shows the upper-case language code, `TR`, in place of the name;
  `aria-haspopup="dialog"`) opens the library's Modal (focus trap, scroll lock, Escape, backdrop press, focus back on
  the trigger) titled "Choose a language". Its body is ONE dropdown, the library's Select (label "Language"; the closed
  control shows the selected language's flag and own name; the open list shows every language with flag, own name with
  `lang` and `dir`, the second name under it, and a check on the selected one), its footer Cancel and a primary
  Continue. Choosing in the dropdown only changes the selection; Continue switches to it (a link with `hreflang` when
  the language has an `href`, which navigates by itself; else a button; `onChange` runs first either way and may
  `preventDefault`). Continue is disabled while the selection is the current language (the library's rule for a dialog
  with nothing to apply). Cancel, the close button, Escape and the backdrop close without switching, and the selection
  is forgotten. A language without a page (`fallback`) is listed disabled with its badge. Above nine locales
  (`searchable`, default `'auto'`) the open list has a search box (own and second name, without accents or case);
  type-ahead works always. The dialog opens with the focus on the dropdown, takes the trigger's text direction, and
  drops the panel's scale-in for reduced motion. Messages `dialogTitle`, `dialogDescription`, `close`, `continue`,
  `cancel`, `searchPlaceholder`, `noResults`. `menu` and `inline` are unchanged in behaviour and `menu` stays the
  default. The modal variant needs JavaScript and its languages are not links in the page (documented in the file).
  `foldText` in `ui/_shared`. LanguageSwitcher (common) takes `presentation="modal"` (default `dropdown`), which hands
  its languages and flags to this variant (`onChange` on Continue). Showcase variants and tests.
- LocaleSwitcher: the trigger of `menu` and `modal` shows the current language's flag in place of the globe, followed
  by the name (or the code with `compact`); the globe stays only for a language without a flag. `LocaleFlag`
  (`modules/ui/LocaleSwitcher/flags.tsx`, also `hasLocaleFlag`, `localeFlagKey`, `LOCALE_FLAGS`): sixteen flags (tr,
  en = United Kingdom, de, fr, es, it, pt = Brazil, ja, ko, nl, pl, sv, el, ar = Saudi Arabia, zh = China, ru) drawn as
  plain SVG on a 60 x 40 canvas, 24 x 16 px, the same drawings as the KUI WordPress theme's `.kui-flag` (nl, sv, el,
  ar and zh are new here), so kui-react, kui-ejs and the theme draw identical flags. `flags` (default true) turns them
  off; `LocaleOption.icon` still overrides per language, now on the trigger too.
- Select (custom list): options take `description` (a second line), `disabled`, `lang` / `dir` (a language's own
  name; the label keeps to the row's start edge) and `trailing` (a badge before the check mark); any of `description`,
  `trailing`, `searchable` or the new `floating` selects the custom list, with or without icons. `floating`: the open
  list hangs over what follows (as wide as the control, at most 18rem tall, capped to the room left in the window,
  opened upwards when fewer than 160 px are left below and there is more above) instead of pushing the content down;
  it stays inside the control's element, so in a Modal it stays inside the focus trap. Keyboard: Arrow keys, Home and
  End open a closed list; the open list takes the focus on the selected option (the search box when `searchable`);
  arrows move over the options that can be chosen (wrapping), Home / End, type-ahead by label then description
  (accents and case folded, the same letter again moves on); Enter / Space choose and give the focus back to the
  control (a press does too: the focus used to be lost); Tab closes the list and moves on; focus leaving the control
  closes it. Search matches the description too and folds accents; Down from the search box enters the list, Enter
  takes the first match. `autoFocus` works on the custom control (and marks it `data-autofocus` for an overlay's first
  focus). The native path passes `disabled` and `lang` to its `<option>`s. Options are no longer Tab stops (`tabindex`
  -1; the arrows reach them). Tests.
- Jobs: several locations and "also remote". `JobSchema` takes `locations` (up to 10, "city, country") in place of
  `location`, and `remoteToo` for a job done at one of them or remotely; `JobMeta` shows the line from
  `jobLocationLine` ("İzmir, Türkiye · Remote"), `JobWorkModeBadge` with `remoteToo` says "On-site or remote" in the
  remote badge's colour (a REMOTE job stays as it is). `parseJobLocations` splits one place per line or ";", each once
  (Turkish dotted / dotless I folded); kept identical to kui-wordpress-saas kui-jobs. Showcase variants, tests.
- PromoTicket and PromoTicketDialog (landing/promo): an event invitation drawn as a ticket. A main part (logo, tag,
  eyebrow, headline, body, up to 6 points, up to 3 detail rows of one or more lines, a button, a second outlined button,
  "Add to calendar" with an .ics file of the event's whole days) and a perforated stub in the brand colour (a small
  line, a big text such as a stand number, a pill, a line, an image, a link) over dots, stripes or plain. The
  perforation is a CSS mask, so the page or the backdrop shows through. It lays itself out by its own width (stub on the
  right from 42rem, on top below). PromoTicketDialog opens it over the page with the Modal's overlay (focus trap,
  Escape, scroll lock, portal, double-click grace) and the close button on the stub; the focus starts on the ticket,
  a link to another tab closes it. `TicketPromoSchema`, `ticketCalendar()`. React-only (landing); ported first to KUI
  WordPress as kui-campaigns' popup placement (0.2.0, the IoT Tech Expo Global 2027 invitations on hermetry.com and
  roltek.com.tr). Tests and showcase entries.
- NewsletterSignup: `layout="footer"`, a row for a site footer (under a line, the footer's smaller type): the title and
  subtitle on the left and the form, at most 30rem, on the right while the row has room for both, the form under them
  otherwise. A wrapping row, so the width the footer gives it decides, not the window's. The section layout is unchanged
  (`data-layout` names the layout). Same row as KUI WordPress's footer box; kui-ejs has the same partial (ADR 0003
  amendment). Showcase variant and tests.
- CRM vertical (`modules/domains/crm`, React-only; ported to the WordPress admin by kui-wordpress-saas `kui-crm`):
  RecordHeader (with the staff "removed by <partner>" badge), ActivityTimeline (kind filter on the ui Timeline),
  ActivityComposer (note / task / call / e-mail / SMS on a segmented control, saved on its button only), TaskList and
  PartnerCustomerList (DataTable), DueCalendar (app Calendar), PipelineBoard (KanbanBoard, totals per currency, Alt +
  arrow moves, the lost reason in the ConfirmDialog), DealCard, LeadCard (first-response SLA), MergeDialog
  (side-by-side choice, preview, acknowledged confirm), SegmentBuilder (and / or rows and groups), ConsentList
  (append-only ledger), CaseThread (ChatThread, internal notes, status on Apply) and CrmDashboard (StatCard, BarList,
  SLA meter). Showcase section "Domain — CRM" and the `/theme/crm` demo. Tests with axe checks per part.
- CRM code cases: CaseChecklist (a case's items done / missing / optional, a completeness bar, "Case complete" or "Case
  open" with "Missing: …"; `caseChecklistState`) and CaseRateCard (a partner's codes bought, used, used with a case and
  cases complete on StatCard, the case rate with a meter, "—" when nothing is used, open flags; `caseRate`). Showcase
  entries and the `/theme/crm/code-cases` demo.
- Jobs: the application status `HIRED` (between `OFFERED` and `REJECTED`) with its badge, "Hired" in success. KUI WordPress's
  applications use the same stages. kui-ejs and KUInative have no application status component: nothing to mirror.

### Changed
- IoT New device drawer: "Other device" is now "MQTT / HTTP device", its hint names both protocols, and it is offered
  second, right after the host's first way and before the specialised ones (camera, LoRaWAN …). Test.
- One icon set everywhere: Font Awesome Free Solid. Text glyphs and emoji that stood in for icons (× ✓ ↑ ↓ ↗ ⇤ ♿ ☰ …) and the
  hand-drawn line icons are Font Awesome now: WidgetKit table toolbar and pager (`table-logic` `ICON_*` are `IconDrawing`s,
  `{ viewBox, d }`, filled), the change chip (`deltaModel` returns `icon` beside the `arrow` text), external-link marks, scene
  editors' move / remove buttons, Pagination, TimeWindowSelect, RichTextEditor image alignment, seat map accessibility mark,
  Tour close button, cart and product placeholders, RulesetEditor select chevron and JSON tree caret, and the showcase
  demos and code samples. Keyboard keys, emoji content and arrows inside sentences stay text. Parity golden updated:
  kui-ejs and KUInative must draw the vendored `ICON_*` drawings and the chip's `icon` when they vendor this change.
- TimeWindowSelect and TimeWindowPicker: the quick ranges are worded with `messages.shortUnits` too (`7d` → "7 gün"), as the
  button's text and the interval choices already were; the stored value stays the code, and without `shortUnits` nothing
  changes. kui-ejs does the same.
- Tour: a step that waits for a click (`advanceOn: 'click'`) has no Next (or Done) button any more, and → (← in RTL) does not
  skip it; Previous, ← and Close still work. Focus lands on the highlighted element (Enter or Space does the action), or on the
  popover when the element takes no focus, and the step's text describes the element while it shows. A click step whose
  element never appears is centred and keeps Next. kui-ejs `Tour` does the same.
- Tour: `advanceOn: 'filled'`, a step that waits for a value in its field (the highlighted element, or the first text
  field, textarea, select or editable element in it): Next is hidden (`kui-tour-wait` on the popover, tour.css) and → waits
  until the field is not empty; focus lands in the field and the step's text describes it. An element with no field, or
  one that never appears, waits on nothing. `fieldOf` and `hasValue` exported. kui-ejs `Tour` does the same.

### Added
- IoT LoRaWAN `LoraStationSetup`: a note under the steps that the gateway's network must allow outbound TCP on the LNS port (the port of
  `setup.lnsUrl`, 8887 when it names none; `loraLnsPort()` exported), message `setup.firewall` with `{port}` (NB phase 88 D88-38: every
  LoRaWAN connection is on 8887). IoT device log: the login refusal reason `shared_host_refused` has its words (`loginRefusal`: a claimed
  device dialled the shared address while it is closed, it must use its workspace's own address). No kui-ejs or KUInative counterpart.
-- Chart: a point may set `tooltip: false` (`SeriesPoint.tooltip`): drawn, but not listed in the tooltip. For the point a
  dashed projection leaves the solid line from, which the solid series already lists. Mirrored in kui-ejs.
- Analytics site traffic: today while it runs. `SiteTrafficReport.today` (`TrafficTodaySchema`, nullable, default null):
  the host's estimate of the whole day (`visitors`, `sessions`, `views`) and `share`, the part of a usual day counted by
  this hour. The Overview's daily chart ends its solid line on the last full day and draws a dashed line in the same
  colour to the estimate (`todayProjection()`), with "about 721 · 447 so far" in its tooltip and the legend; the table
  marks today's row "so far" and adds an estimate column. New messages `todayEstimate`, `todayEstimateValue`,
  `todaySoFar`. `demoTrafficReport({ today })` (default on). Ported to kui-insights 0.5.0.
 Catalogue product page (`/theme/commerce/catalog/[slug]`): a **Documentation** button beside the quote and datasheet buttons when the product has `docsUrl` (its page on the maker's docs site), opened in a new tab. Mirrored by kui-wordpress-saas kui-catalog (`_kui_item_docs`).

- Landing `CompareLists`: two short lists side by side, how a job is done today (crosses, muted) and with the product (ticks,
  primary colour); stacks on a narrow container. For a marketing hero that sells the result instead of the parts.
- Landing `TopicPicker`: picture tiles a visitor recognises their own work in, each a plain link that filters the list below
  (the chosen one `aria-current`), six in a row on a wide container, two on a phone, smaller topics as chips; optional
  `onSelect` for client-side filtering.
- `AssistantAskBox`: the assistant's composer on the page itself, a large box for describing a problem in plain words with
  example questions that fill it; `onAsk` hands the text to the page's `AssistantLauncher`, so consent, limits and the quote
  flow stay in the panel. Enter sends, Shift+Enter breaks the line, every string from `messages`.

### Added

- Analytics `SiteTrafficView`: optional `today` (the site's Y-m-d) bounds the custom range picker and tells a preset
  from a custom report when no `period` is passed (`reportPeriod`). KPI captions follow the comparison (`vsCompare`,
  messages `vsWeekday`, `vsYear`). Alert rows carry `blocker` (`check` alerts name the firewall). The Crawlers tab's empty
  check counts `fetch` hits.
- IoT `DeviceTable`: `variant` (`'full' | 'plain'`, default `'full'`, so existing users are unchanged). `plain` takes the look of
  a dashboard's standard table card (WidgetKit `DataTableView`, `data.table`): no toolbar (search, Filters, rows per page) and no
  pager; every row sits in a region that scrolls inside the card under a sticky 32 px header on the subtle band, 36 px rows split
  by hairlines, 13 px text and a light row hover. Header sorting, the connection column, key columns, the row click (keyboard
  too) and the loading and error states stay; with no rows it draws the faded header under a "no data" pill, as the table card
  does. next-boilerplate's `iot.device_table` widget uses it by default.

### Fixed

- `Badge`: one line by default (`whitespace-nowrap`). A multi-word pill ("Ready, waiting for the router") wrapped inside narrow
  table cells into a tall, broken pill. Same change in kui-ejs `Badge.ejs`, KUInative `Badge` (`numberOfLines={1}`) and next-boilerplate.
- `Chart` tooltip: placed by its measured width (right of the point when it fits, else left of it) and never past the chart's
  edges; values stay on one line. It used to flip only within 160px of the right edge, so a wide tooltip (a long value) spilled
  out of its card and gave the card a scrollbar that came and went with the pointer.
- `ComboBox`: the open list floats under the field (absolute, in the now `relative` root), as MultiSelect's does, instead of
  pushing its container open.

### Added

- Site traffic (`modules/domains/analytics/traffic`): crawler kind `fetch` in `TrafficCrawlerKindEnum` (`ai`, `fetch`,
  `search`, `other`). A fetch is an AI assistant or agent that opened the page because a person asked it to (ChatGPT-User,
  Claude-User, Perplexity-User, agent browsers); `ai` now means crawlers that collect or index for an AI model. Crawler days
  get `fetch` (default 0, so older hosts still parse). `CRAWLER_KINDS` and `CRAWLER_COLOR` (`--chart-6`) include it, and
  `crawlerTotals()` counts it. The new `AI_CRAWLER_KINDS` (`ai`, `fetch`) is what `contentGaps()` counts as AI hits, so gaps
  now include fetches. The Crawlers tab shows five tiles; the fetch tile carries `crawlerFetchHint` as its title and as
  screen-reader text. New messages `crawler_fetch` and `crawlerFetchHint`. The demo report has three fetch bots. Ported to
  kui-insights 0.5.0 (PHP view, classifier and weekly e-mail).
- Site traffic: comparison modes and a period picker. `SiteTrafficReport` gets `compare` (`TrafficCompareEnum`: `previous`,
  `weekday` (whole weeks back, so the weekdays line up), `year`, `none`; default `previous`), `previousDays` (each day of
  `previousRange`, index-aligned with `days`) and `previousCoverage` (the share of the comparison range counted; below 1 the
  host sends no changes and the Overview says why, `coveragePartial`). The Overview chart draws the comparison period as a
  dashed grey line (`COMPARISON_COLOR`, `comparisonPoints()`; days before counting began are gaps) with a legend and a table
  column; with `none` the KPI tiles show no change (`KpiTiles` `noCompare`). The range line names the comparison dates for
  `weekday` and `year` (`rangeLineCompare`) and none of them without a comparison (`rangeLineNone`). `SiteTrafficView` takes
  `onPeriodChange`, `period` and `periodDays` (default 1/7/28/90/365): with `onPeriodChange` the header shows the ranges, a
  "Custom…" range (DateRangePicker in a Popover, at most 366 days within `retentionMonths`) and a "Compare with" select; without
  it the header is unchanged. New exports `TrafficPeriod`, `TRAFFIC_COMPARE_MODES`, `TRAFFIC_PERIOD_DAYS`, `TRAFFIC_MAX_DAYS`,
  `coverageStart()`, `hasComparison()`; new messages `rangeLineCompare`, `rangeLineNone`, `range`, `rangeDay`, `rangeDays`,
  `compareLabel`, `compare_*`, `comparisonSeries`, `coveragePartial`, `custom*`. `demoTrafficReport({ compare })`. Ported to
  kui-insights 0.5.0.
- Site traffic: "Why it changed". `SiteTrafficReport` gets `change` (`TrafficChangeSchema`, nullable, default null): sessions
  against the comparison period (`current`, `previous`, `delta`, `change`), `notable`, and `drivers` and `offsets`
  (`TrafficDriverSchema`: `dim` from `TrafficDriverDimEnum` channel/source/landing/campaign/country/device, `key`, `label`,
  `channel`, `current`, `previous`, `delta`, `contribution`). The rule is `changeDrivers()` / `driverRows()` with
  `CHANGE_RULES` (notable from 7 days, 50 previous sessions, 10 sessions and 10 %; drivers at least max(3, 5 % of the change),
  3 per dimension in `DRIVER_DIMS` order; up to 3 offsets from channels, sources and landing pages). The Overview shows the new
  `TrafficChangeCard` between the KPI tiles and the daily chart for a notable change ("Why sessions rose / fell"): four columns
  from `changeGroups()` (channels with their sources nested, landing pages, campaigns, countries and devices), each row with
  its signed sessions and arrow, a meter and its share of the change, a "new" badge, and the offsets as chips. New exports
  `campaignLabel()`, types `ChangeInput`, `ChangeRules`, `DriverInputRow`, `ChangeGroup`, `ChangeGroupRow`; new messages
  `changeTitleUp`, `changeTitleDown`, `changeHeadline`, `changeHint`, `changeOfTotal`, `changeOffsetBy`, `changeNew`,
  `driver_*` (`trafficLabel` takes the `driver` prefix). The demo report's sessions rise about 12 % (previous sessions are now
  0.89 of the current ones) and carry a `change`. Ported to kui-insights 0.5.0.
- Site traffic: alerts say what moved them. `TrafficAlertRowSchema` gets `drivers` (default [], so older hosts still parse):
  up to three `{ dim, key, delta }` (`dim` from `TrafficDriverDimEnum`) for a spike or drop, the day against the same
  weekdays (top channel, top source, top landing page, else campaign, else country). The deltas are signed counts against a
  median per key, so they carry no percentage. The Overview's alert list adds a muted "mostly Search +60, google.com +58,
  /pricing/ +45" (new message `alertMostly`, names from `driverText()`, numbers from `signedInt()`). The demo's spike has
  drivers. Ported to kui-insights 0.5.0 (the alert e-mail gets a "Mostly:" line).
- Site traffic: the counting self-test. `SiteTrafficReport` gets `check` (`TrafficCheckSchema`, nullable, default null, so
  older hosts still parse): when the host last opened its own home page as a visitor, its `state` (`ok`, `warning`, `error`,
  `unknown`), `problems` (`TrafficCheckProblemEnum`: no counting settings on a cached page, a delayed or missing script, a
  stale route, version or signature, the counting address hidden, blocked by a named firewall (`blocker`), refused or rate
  limited, …), whether the page came from a cache, the ping's time and HTTP status. `trafficCheckState()` (with
  `CHECK_ERRORS`, `CHECK_WARNINGS`, `CHECK_UNKNOWN`) is the severity rule the WordPress port shares; `checkProblemText()` puts
  a problem in words with the status and the firewall's name. The new `TrafficCheckCallout` (danger for an error, warning for
  a warning, nothing otherwise) sits between the header and the tabs, also in the empty state. The alert kind `check`
  (subject = the problem, value = the HTTP status) has its own line. New messages `checkTitle*`, `checkAt`, `checkCached`,
  `checkNotCached`, `checkCacheUnknown`, `check_*`, `blocker_*`, `blockerUnknown`, `alert_check`, `alertLine_check`.
  `demoTrafficReport({ check })` (default `DEMO_TRAFFIC_CHECK`, a passing one); a showcase variant shows a failed check.
  Ported to kui-insights 0.5.0.

- IoT alarm rules: `AlarmRuleRecord.generated` (optional) marks a rule the host made from the alarms the profile's devices declare
  themselves (next-boilerplate phase 84 R12, a Roltek ESP32 unit's own alarms); `AlarmRuleSetEditor` shows it with a "From the device"
  badge (`alarmRules.generated`, `alarmRules.generatedTitle`). The mark stays on the record: a save sends the definitions only.

- Site traffic (`modules/domains/analytics/traffic`): three alert kinds in `TrafficAlertRowSchema`. `stopped` means no page view
  for `value` hours on a site that usually has `expected` sessions a day, and `recovered` means page views came back after
  `value` hours. `goal` means the goal named in the new `subject` (default '') had no conversion in 14 days, after `value` in the
  four weeks before. Each kind has its own words (`alert_*` and the new `alertLine_<kind>` messages; `alertLine` stays the general
  one) and icon in the Overview's alert list, exported as `alertLine()`. Spike and drop alerts are now described against the median
  of the same weekday. The demo report has a quiet-goal alert. Ported to kui-insights 0.4.0 (PHP view and weekly e-mail).

- WidgetKit `ScadaMessages`: optional `locked`, `connected`, `automatic` and `notConnected`, the words the SCADA scene shows and reads
  out for a locked-out symbol and for a symbol's connection state (English defaults). Brings next-boilerplate's hand edit of the
  vendored copy (NB 1e4d8e0971) into the source. A host that passes none sees the defaults.

- WidgetKit `data.table`: a value function per column (`columns[].transform`, "Value function"): the body of
  `function (value, prevValue, ts, prevTs) { … }` whose result the column shows. `value` is the cell, `prevValue` / `prevTs` the same
  column in the row just before it in time (the table's first date column; `null` for the first row and for a table without a time
  column), `ts` the row's time in ms, `row` the other columns, `now` the clock. Statements: `const` / `let`, assignment, `if` / `else`,
  `return`, comments; no loops. A single expression (`value / 1000`) is returned as it is; a body without `return` gives `value`.
  Search, sort, colour rules, bars and CSV use the result (`applyColumnTransforms`). Run by kui's own interpreter
  (`settings/value-function.ts`: `compileValueFunction`, `runValueFunction`, `valueFunctionProblem`), never by `eval` or `Function`:
  only the listed names, own data properties of a row and a closed set of Math / text helpers are reachable. A body that does not
  parse is refused on save on `columns.<i>.transform`. A table without it draws exactly as before.

- WidgetKit `SceneSetupPreview2D`: an optional `nonce` prop, put on the scoped `<style>` that outlines the picked symbol, so a host
  with a strict Content Security Policy (a nonce in `style-src`) keeps the outline. Without it the output is unchanged.

- WidgetKit `scada.scene`: an element's name and live number take its clicks. A symbol with an action answers a click, double click
  and right click on its name and number as on its own box (transparent `aria-hidden` areas, `data-label-of`, drawn under the symbols'
  areas so a symbol always wins over a neighbour's label); the symbol's area stays the one focusable button with the same name. New
  optional element fields: `clickArea` (`'element'`, the default, or `'symbol'` for the box only), `labelSize` and `valueSize` (the
  name's and the number's letters in scene units, 8 to 48, empty = 14; `LABEL_SIZE`, `labelSizeOf`). Validated by the template, the
  editor's property checks and the copied pieces (assemblies); shown in the properties panel under "Name and number". A scene without
  them draws exactly as before; `SceneHit.labels` lists the label areas.

- `Downloads` (`modules/domains/landing/downloads/`; React-only like the landing vertical, kui-ejs has no Downloads): protected
  downloads for a website. An item of `kind: 'link'` opens in a new tab with no `download` attribute, an external-link icon, a
  "LINK" chip in the secondary colour, "Opens in a new tab" (`labels.opensInNewTab`) and the name "Open: <title>". Items take a
  `thumbnail` (http(s) or a site path only, `thumbnailAlt`), a restricted `badge` (lock pill, e.g. "Employees") and a `group`
  (headings in the order a group first appears, `groupDownloads`). `layout="cards"` shows a grid of whole-card links with a 16:9
  cover, the type chip on it and the badge in the foot (`columns` 1, 2 or 3). New `DownloadsSignIn`: what a signed-out visitor
  sees instead of a restricted list, a dashed box with a lock, a heading, a line of text and a sign-in button, naming no files.
  Without the new props the output is unchanged.

- `Countdown` (`modules/ui/Countdown/`, kui-campaigns K-3): counts down to `endsAt`, compact ("2d 4h 12m") or boxed, sizes sm/md,
  seconds optional. Ticks once a minute (once a second with `showSeconds`) on the minute of the time left; the numbers sit in
  `role="timer"` with `aria-live="off"` and a visually hidden "Ends <time datetime>" gives the end date; no animation. The server and
  the first client render show "--" (or the time at `now`), so hydration never mismatches. English and Turkish words built in
  (`locale`, `labels`, `endedLabel`), `onEnd` once on the client. The pure helpers (`splitRemaining`, `msUntilNextTick`) count elapsed
  time, so a daylight-saving change never shifts the countdown. kui-ejs `modules/ui/Countdown.ejs` draws the same DOM.

- `PromoBanner` (`modules/domains/landing/promo/`, kui-campaigns K-2; React-only like the landing vertical): a time-boxed campaign as a
  `banner` (image beside the text, stacks on phones, the image box keeps its aspect ratio), a one-line `strip` (closable through
  `onDismiss`) or a pricing-card `ribbon` (a Badge). Eyebrow, headline, body, a Button link, a Countdown to `endsAt` and a coupon code
  with a copy button (`PromoCoupon`); tones primary, success, warning, info and neutral from the existing tokens. `PromoSchema` in the
  landing types.

- RulesetEditor `ParamForm`: a `list` whose items (or the list itself) name a host `source` with `free: true` keeps values the host
  list does not offer. The list still shows as checkboxes; the values it does not offer are shown and typed, comma separated, in an
  "Other value" field below it, and a typed value the list offers is not added twice (next-boilerplate iot-automation 11 §1.10:
  `enrich.related`'s relation types, picked from `iot_asset.relation_types` while a tenant's own type can still be typed). Without
  `free` nothing changes.

- Payment methods and consent for recurring subscriptions (next-boilerplate phase 68 step 06 §3, D68-54). `PaymentMethodList`
  (`modules/domains/common/payment/`): a subscriber's saved methods in a DataTable: cards, direct-debit mandates, billing agreements,
  SEPA mandates and bank tokens (`SavedPaymentMethod.kind`) with the card brand chip, last four, expiry, status (`active`, `expiring`,
  `requires_reauth`, `expired`, `revoked`) and the default marker; sort, search and filters by status and type; row actions "Make default" (at
  once, hidden on the default and on unusable methods) and "Remove" through the ConfirmDialog (a rejected promise keeps the dialog open
  with the error); `inUse` keeps the default until another one is chosen (disabled with its reason) and warns that removing the last
  method turns renewals into payment requests; "Add payment method" header button (`onAdd`) and `headerActions` slot; empty, loading,
  error and `readOnly` (an operator's view) states; `paymentMethodName()`; every string from `messages`. `ConsentCheckbox`
  (`modules/domains/common/consent/`): an explicit consent, unticked by default, with "Read the text" opening the versioned text in a
  Drawer (`text`, `textTitle`, `version`, `textLoading`, `onOpenText`) without ticking the box; `required` and `invalid` with
  `aria-required`, `aria-invalid` and the error tied by `aria-describedby`. `CardBrandBadge` (+ `cardBrandName()`): the brand chip
  `SavedCardSelector` drew inline, now shared, named for screen readers ("Visa"). Showcase entries `common-payment-method-list`,
  `common-consent-checkbox`, `common-card-brand-badge`.

- `PaymentMethodList` status `expired` (next-boilerplate 68/06c, lead decision): a card past its expiry date reads "Expired" (an error
  badge, its date in the error colour, the row dimmed like a revoked one), sorts after `requires_reauth`, has no "Make default", is a
  status filter option and, like `revoked`, does not count as a method the subscription could still be charged on (a default beside
  only expired cards is the last one: removable, with the payment-request warning). New string `messages.statusExpired`. Before it an
  expired card had to be shown as "Revoked". Showcase: an expired Amex in "Methods of every kind".

- `AssistantLauncher` asks for details as chat messages (owner 2026-11-13, from the kui-ai-chatbot WordPress plugin): the new
  `AssistantQuickReplies` (answer chips under the newest question: Skip, Confirm, Send, Cancel; `primary` draws one filled) and
  `AssistantQuote` (text read back for the visitor to confirm), and `inputProps` for a step's `autoComplete` / `inputMode` / `placeholder`.
  A header Restart button (`onRestart`, shown while there are items; clears the draft and keeps focus in the panel) and a Sound toggle
  (`sound` / `onSoundChange`, `aria-pressed`): a two-note Web Audio chime (784 Hz, then 1175 Hz) for each new assistant message, unlocked
  on the visitor's first click or key press, played once when turned on, quiet for messages already there on the first render. The default
  subtitle is just "AI assistant" (owner: no "answers can be wrong"); the header gap is 8px for the extra buttons. New strings
  `messages.restart`, `messages.sound`. Showcase variant "A request asked as chat messages, with Restart and Sound".

- `AssistantLauncher` (owner 2026-11-12): a floating AI-assistant chat for marketing sites, first built for the kui-ai-chatbot WordPress
  plugin (kui-wordpress-saas), which ports it pixel for pixel. A 56px launcher fixed bottom right, an optional `teaser` bubble and a 380px
  chat panel (full screen under 640px, where the launcher hides while it is open). Controlled: `open` / `onOpenChange`, `items`, `pending`
  (a typing row, or a streamed last reply), `onSend`; `greeting` is the first assistant bubble, `consent` replaces the composer with a notice
  and "Start chat" until accepted, `offline` replaces it outright, `renderAfter` adds cards under a message with the new `AssistantSources`
  and `AssistantCard`. Enter sends, Shift+Enter breaks the line, the box grows to four lines, a counter shows past 80 % of `maxLength`;
  Escape closes and returns focus to the launcher. `ChatThread` gains `ChatThreadMessage.extras` (rendered under the bubble), `showOtherAuthor`
  and `data-side` / `data-part` hooks on its parts (`content`, `extras`, `typing-bubble`). Showcase entry `assistant-launcher`.

- Forum community patterns (owner 2026-11-08), first built for the kui-community WordPress forum (kui-wordpress-saas) and owned by
  kui-react from now on. Accepted solution: `AcceptedSolutionBadge` (the "Accepted solution" chip), `MarkSolutionButton` ("Mark as solution" /
  "Unmark solution", `aria-pressed`, for the topic author or a moderator) and `acceptedSolutionClasses` (`card` / `author` / `meta`: the
  post card turns green from the success token); `ForumTopic.solutionPostId`, `TopicSolvedBadge` and `TopicRow`'s `topic.isSolved` ("Solved"
  beside the status, not a new `TopicStatus`). `StaffBadge` (`{ org, colour?, label? }`: "<Org> staff" in white on the organisation's colour,
  default `var(--primary-active)`), also on `ForumUserCard` from `user.staff`. `TranslatedContent` (`{ sourceLanguage, sourceLang?, translated,
  original, defaultShowOriginal?, labels? }`: "Translated from <Language> by AI · Show original" toggling to the original with its `lang`).
  Composer assistant: `SimilarTopics` + `SuggestedCategoryHint`, and `PostComposer`'s optional `onTitleChange`, `similarTopics`,
  `suggestedCategoryValue` (pre-selects the category until the user picks one) and `assistLabels`. The forum theme shows all four (topic
  "Deploy Next.js to a VPS": a solved topic with a green answer by a staff member and a reply translated from Turkish; the new-topic page
  matches the sample topics as the title is typed). Showcase entries `forum-accepted-solution`, `forum-staff-badge`,
  `forum-translated-content`, `forum-similar-topics`.

- WidgetKit gauge: the value's declared range is its default scale (next-boilerplate e2e run 3, item 110). `ColumnMeta` takes optional
  `min` / `max` (a device profile's or a schema's range); `metaScale` reads a usable range and `metaScaleDefaults` turns it into the type
  layer's defaults for a template that names `scaleFields` (the gauge: `min` / `max`). A person's own min / max, a saved definition's and a
  bound min / max slot still win; a range whose minimum is not below its maximum, or a one-sided one that would empty the scale, is ignored.
  A value off the scale is never drawn past an end: `GaugeChart` stops the bar and needle there and marks it with a note under the value
  ("Above the scale" / "Below the scale", `aboveScaleLabel` / `belowScaleLabel`, the "Old data" badge's look), in its `aria-valuetext` and as
  `data-off-scale`; `offScaleHint` adds a line under the note. `WidgetViewProps.editing` (PlacementCard's `isEditor`) lets the gauge add
  `messages.charts.scaleHint` while the board is edited and the value is further off the scale than the scale is wide (`farOffScale`). New
  kit messages `charts.aboveScale`, `charts.belowScale`, `charts.scaleHint`; four parity cases (`gauge.declared-range`, `gauge.off-scale`,
  `gauge.off-scale-editor`, `gauge.below-scale`).

- `TransportPolicyCard` (IoT kit): with plain MQTT allowed, "Commands allowed without TLS", the profile's `plaintextRpcMethods`
  (next-boilerplate gateway 12 §10, OD-160): exact command names in a tag input, none by default, checked like the host (no wildcard, never
  `sys.factory_reset`, at most 32, no duplicates), with the note that firmware and settings never go in clear (D222). `DeviceProfile` and
  its draft carry `plaintextRpcMethods`; `profileDraftIssues` names `invalid_method` / `too_many_methods` / `duplicate_method`.
- `ProvisioningKeysPanel` (IoT kit, `modules/domains/iot/profile/`, next-boilerplate iot-device-profile 02 §2.2, OD-1): a profile's provisioning
  keys for `ProvisioningSettingsCard`'s `keys` slot. The keys in a DataTable (key id and key, state in plain words, created, until when an
  old key is accepted, last used when the host records it); Create / Replace key with the days the old key keeps working (none on a factory
  template); the new secret shown once in `IssuedProvisionKeyNotice` (masked, Show, Copy, "You will not see it again", never stored);
  Revoke through the ConfirmDialog with a reason and the key id typed again. Adapter: `IotAdapter.provisioning` (`get`, `setStrategy`,
  `rotate`, `revoke`), the `canManageProvisioning` capability, the `ProvisionKey` / `ProvisioningInfo` / `IssuedProvisionKey` types;
  `DeviceProfileEditorView` saves a changed strategy through `provisioning.setStrategy` apart from the profile patch;
  `ProvisioningSettingsCard` notes that no device can register while the strategy is Disabled. Demo: the Provisioning tab of
  `/theme/iot/profiles/[slug]` on `_demo/demo-provisioning.ts`.

- IoT device settings (`modules/domains/iot/settings/`, next-boilerplate docs/concepts/iot-device-settings 05, docs/concepts/iot-platform/phases/12):
  `DeviceSettingsView` (a device's Settings tab: the sections of its own settings manifest with their state, the unverified and read-only
  notices, a History drawer), `SectionEditorDrawer` (notices for on its way / being tried / undone / refused / changed on the device / to check
  after an update, the editor, what saving restarts or may cut, a dry run before the one ConfirmDialog, the section name typed for a change
  that can cut the device off), `SettingsForm` (the generic editor from the section's JSON Schema and `x-roltek` annotations: SchemaForm for
  plain fields, write-only `SecretField`, values only the device can change shown read-only, "Automatic or a number" choices, lists as a
  DataTable with a drawer per row, kinds of a `oneOf`, a baseline mode with an Include switch per setting), the firewall / Wi-Fi / LTE hints
  (`settings-presets`: columns, ordered rules with Move up / down, zone and APN profile pickers, bands as checkboxes, the internet warning on a
  rule or port forward), `SettingsStateBadge`, `SettingsDiffTable`, `SettingsHistoryTable`, `BaselinesView` with `BaselineEditorDrawer`,
  `JobsView` with `NewJobDrawer` (dry-run plan, START typed for a dangerous job) and `JobDetailView` (waves, devices, pause / resume past a
  failed wave / cancel). Data through the host's `DeviceSettingsAdapter` / `SettingsFleetAdapter`; texts in `SETTINGS_MESSAGES`
  (`settingsMessagesFrom` for a host's dictionary). Demo: the device page's Settings tab and `/theme/iot/device-settings` (bulk jobs,
  baselines, a job) on `settings/demo-settings.ts`.

### Changed

- `SubscriptionPlanCard` (next-boilerplate phase 68 step 06 §3, compared with next-boilerplate's own plan card, which it now
  replaces): the renewal line `renewal` ("Renews on <date> for <amount>", "Renews on <date>", or "Ends on <date>" when `ends`; a bare
  `YYYY-MM-DD` is that calendar day in every time zone), the
  trial line `trial` ("Trial ends on <date>; then <amount>"), the "Assigned by the operator" badge `assignedByOperator` (an operator's
  gift: never charged, ends at its term, so neither cancel nor resume), "Cancel renewal" (`onCancelRenewal`) confirmed in a
  ConfirmDialog that says "Cancelling stops the next renewal. You keep access until <date>. Payments already made are not refunded."
  (the owner's no-refund rule, 2026-11-17) and "Resume renewal" (`onResumeRenewal`). Taken from next-boilerplate's card: `locale` for
  prices and dates (was fixed `en-US`), the currency's own minor unit (`price` 1000 in JPY is ¥1,000, was ¥10), "Free" at a zero price with no unit, a struck list price beside `discount` with its note,
  `priceNote` (a tax-inclusive view, a monthly equivalent), an interval switch (`intervalOptions`, `onIntervalChange`, "Billing
  interval" group, `aria-pressed`, a saving badge), `actionLabel` (Upgrade / Downgrade / Switch), `actionNote` in place of the button,
  `isSelected` reading "Selected" with `aria-pressed`, `disabled` while another checkout runs, `intervalLabel` for a host's own unit and
  any interval string; every string from `messages`. Behaviour change: no button without `onSelect` and none on the current plan (the
  badge already says it; it was a dead disabled button).
- `CreditCardVisual`: next-boilerplate's fork is the better card and becomes this one (D68-54, decided on design quality): a 17–19
  digit number (Maestro, UnionPay, some TROY) keeps every digit, grouped by four and set one size smaller, where the old card cut it at
  16; the chip is drawn from the `warning` token and the CVV panel from `surface-raised` / `text-secondary` / `text-primary` (the old
  `bg-yellow-*`, `bg-white/90`, `text-gray-*` broke the token rule and ignored dark mode); the labels come from `messages`
  (`cardHolder`, `expires`, `cvv`). `maskCardNumber()` is exported.
- `SavedCardSelector`: "Remove" asks through the ConfirmDialog first ("Remove card", "The card ending in <last4> is removed from your
  saved cards.", as kui-ejs already did) and `onRemove` may return a promise; the brand chip is `CardBrandBadge`; every string from
  `messages`.

- `SceneSetupDrawer` (next-boilerplate phase 47, views by name): the slot leaves the drawer. The `slots`, `allowNewSlot`, `slotLocked` and
  `onSlotChange` props, the slot select, "New slot…" and the "Switch slot" confirmation are gone (Advanced included); section 1 is the type
  alone (`kindSection`, not drawn in `choose` mode when the host locks the type). The host opens the drawer on ONE view: `initial.slot` is
  carried into the draft unchanged and never shown, and without one the draft is a new view (`NEW_VIEW_SLOT`, the empty slot) that the host
  creates and its server names. "Remove this setup" names the view by its drawing (`viewName`, else the chosen document), never the slot
  (`removeBody(kind, view)`). `scene-binding-logic`: `NEW_VIEW_SLOT` and `isNewView`; `validateDraft` takes the empty slot as a new view
  (`slot-missing` is gone; `slot-invalid` no longer prints the stored code); `normalizeSlotInput`, `slotIssue`, `slotChoices`,
  `NEW_SLOT_VALUE` and `MAX_SLOT_LENGTH` are removed. Texts: the type's words no longer say "kind" ("Switch the type", "draws this type").
- `DeviceTelemetryView` (IoT kit): the chart starts on the freshest numeric key, not the first by name (an hours-old leftover key sat under
  "Live" with "No values in this window"); `stat.value` and `state` cards start three rows high so the big number is not cut off; the diagram
  editor's button reads **Save** / **Saving** (it was Apply).
- `SymbolBindingPanel` (after next-boilerplate's e2e round 3): a connected row has a **Disconnect** button and an empty one says "Not connected"
  (the picker's bare x was the only way out); switching a row's source back to "A device value" also drops the value the expression was built
  on, so a flow meter never shows a temperature by accident; the host's save error is shown only while the draft that failed stands; a syntax
  problem whose place the box marks is said once, in words; a state reads **On / Off** everywhere (`formatValue` takes `StateWords`), never
  true / false; the keyboard hint says how the drawing's symbols are reached. `symbol-binding-logic`: a key under another piece of equipment that
  shares only the kind word with the symbol (`heat_pump` for a "Mud pump") is `foreign` (offered, never certain, in the panel and in Match
  everything), a word of the symbol in a key's prefix counts for THIS symbol (`pump_circulation.running` for a "Circulation pump", 15 more per
  further shared word), and a key whose last value is far behind the device's newest (`staleKeys`, `STALE_GAP_MS`) is ranked after the live
  ones with the reason `stale` and never picked by itself.
- `SceneSetupDrawer`: in `choose` mode the sections under Advanced are not numbered (they read 1, 3, 4 without the document's).
- `SceneInspector`: with nothing selected the canvas size, the table columns ("Row id column") and the things from data fold under an
  **Advanced** details (`InspectorMessages.advanced`, `advancedHint`); the symbol id's help speaks of the symbol's short name in the drawing.
- `ScenePalette`: a tile shows the symbol's name only; its key stays in the tooltip.
- `SchemaForm` colour control: a theme colour is shown by its name (Text, Success …), never as its `var(--…)` code; **Custom…** opens the free
  colour box (`SchemaFormMessages.colourCustom`).
- `ConfirmDialog` / `useFocusTrap`: the initial focus goes to the element marked `data-autofocus` when an overlay has one; the confirmation marks
  its Cancel (the safe choice), so Enter on open keeps what the person has instead of closing through the X.
- `MapView` / `MapCanvas`: the default basemap is OpenStreetMap's standard tiles (keyless, attributed), drawn darkened in
  the dark theme (Esri's Canvas maps were the default since CARTO started asking for a key). An installation sets its own
  tile source once with `MapTilesProvider` (`MapTileSource`: URL template, attribution, subdomains, deepest zoom, optional
  dark URL), checked by `safeTileSource`; a map's `tiles` prop still wins, and the map widget's "Follow the theme" style
  takes the source too. `MapTiles` gains `subdomains`, `maxZoom` and `dim`. OSM's tile policy fits light use: production
  traffic belongs on a keyed provider.
- Map markers: a dot or circle carries a short escaped `text` (a count); `clusterText` sets what a cluster bubble says; a
  mixed cluster takes the worst status variant among its markers instead of the primary colour.
- `AssetsMapDrawer`: sites are circles coloured by the worst active alarm with the alarm count inside, sized by devices;
  clusters add their sites' alarms up and split as the map zooms in.
- Map tiles send the page's origin only (`TILE_REFERRER_POLICY`, `strict-origin`) on every tile layer, so a keyed provider
  that checks the Referer also answers a page whose own policy is `no-referrer` (a display link).
- The event domain's `VenueLeafletMap` draws the installation's `MapTilesProvider` source, else OpenStreetMap's, darkened
  in the dark theme, instead of always requesting OpenStreetMap.

### Added

- `AppSidebar` external items (next-boilerplate phase 54, custom menu links): `AppSidebarNavItem.external` with `href` draws the row as a
  plain anchor that opens a new tab (`target="_blank"`, `rel="noopener noreferrer"`; `renderLink` is not used), classed like any item, with
  a trailing outside-link icon (`faArrowUpRightFromSquare`, `shrink-0 w-3 h-3 text-text-disabled`, `aria-hidden`) and a visually hidden
  note after the label, so its name reads "kuray.dev (opens in a new tab)". Collapsed, the icon and the note go and the title carries the
  label with the note. An external item is never marked active (nor does it light up its group or a collapsed parent). New `messages` prop
  (`AppSidebarMessages`, `DEFAULT_APP_SIDEBAR_MESSAGES`: `opensInNewTab`). Showcase: the nested demo gains a `kuray.dev` link.
- `EditDeviceDrawer` and `IotDevicesApi.update` (IoT kit): the device page's header gets an Edit button (with `canEditDevice` and a host that
  implements `devices.update`) opening a drawer for the name, label, type, profile, status (active or disabled; a quarantined device is
  approved with Activate) and the additional info (a JSON object, `DeviceRecord.additionalInfo`); only the changed fields are sent, the
  host's field errors show under the fields, and a change that ends a connected device's session (a new name, a new profile, disabling it)
  asks through the ConfirmDialog first. The device list gets the same drawer as a row action (an Edit button per row, with `canEditDevice`
  and `devices.update`). `IOT_MESSAGES.editDevice` carries the texts.
- `DropdownMenu` `placement` (`bottom` default, `top`): a menu on a trigger at the bottom edge opens upward; with `portal` it is also capped
  to the space above the trigger and scrolls inside it. The symbol binding panel's footer "…" menu uses it (Clear was cut off by
  the bottom of the viewport).
- `SymbolBindingPanel`: a field whose source the host found by the drawing's own naming (`currentSource.automatic`) is shown filled in
  with a grey "automatic" instead of "Not used", and saving leaves an untouched automatic field out of the entry (`FieldDraft.automatic`,
  `hasOwnEntry`, message `automatic`).

- **WidgetKit `SymbolBindingPanel`** (next-boilerplate phase 45.4, D45-10; decisions SP2-1..13 in `modules/app/WidgetKit/docs/symbol-binding-panel.md`): click a symbol, pick the device, pick which of its values feeds each thing the symbol draws, convert with a one-liner (`!value`, `value / 10`) with a live "1 → true" preview, save, next symbol. One column that fits a 360 px side panel, props-driven (`searchDevices`, `loadKeys` polled for live values, `previewScript` from the host's sandbox, `onSave`, `onNext`, `onClear`), no scene key, slot, kind, role or match on screen. `onSave` receives the map v2 field map (`FieldRead` of `scene-binding-logic`, its grammars and caps reused) with an additive per-field `script`. The pure part (`symbol-binding-logic.ts`: `suggestKeyForField`, `ageText`, `scriptTemplates`, `entryFromDraft`, `draftFromSymbol`, `isDirty`, `nextUnbound`) and the English texts (`symbol-binding-messages.ts`) are exported from the WidgetKit index.

- **SchemaForm `hidden` field flag.** A field marked `hidden` is never drawn, in any mode, and its stored value is handed back unchanged on every edit: for a setting another screen owns (next-boilerplate's scene setup drawer writes the element map of a 3D card; a person should not edit it by hand).

- WidgetKit `SceneSetupDrawer`: "Remove this setup" (next-boilerplate phase 42, SP-10). With `onRemove` the footer offers it while the form is on a SAVED
  setup (a document in `initial`, under the slot and kind the form is on, so a kind or slot switch the host has not answered offers nothing). The drawer asks
  first through the kit's ConfirmDialog, which names the kind and the slot (`messages.removeBody(kind, slot)`), and on confirm calls
  `onRemove({ slot, kind })`; the host removes that binding. `removing` makes the button wait. New messages: `removeButton`, `removeTitle`, `removeBody`, `removeConfirm`.
- WidgetKit `SceneSetupDrawer` for kind `diagram` (next-boilerplate phase 42.5.4): `SceneSetupPreview2D` draws a stored 2D diagram read-only with the card's
  own `ScadaSceneView` (every symbol a button, Enter and Space too, the picked one outlined, no rules, a locked-out symbol still pickable) and answers
  a click with the symbol's id: the host passes it as `preview` and keeps `pickedKey`, so "Pick" works on a diagram as it does on a 3D design. The kind
  is now a real choice: switching it starts the form over from that kind's saved setup (`onKindChange`, the host answers with `initial` and a new
  `resetKey`; asked first through a ConfirmDialog when the form has edits; another kind's document, entries, view and rules never reach the draft),
  and `kindLocked` fixes it for a card's menu entry. The Rules step is on for `diagram` as well (`rulesKinds` defaults to `['design', 'diagram']`): the
  rows are scene rules of the process scene's own engine, with a state, a colour, hide, a blink and a label (`DIAGRAM_RULE_EFFECTS`, a `dialect`
  argument on `designRuleIssues`, `isDesignRule`, `addDesignRule`, `updateDesignRule`; `validateDraft` judges a diagram's rules with it).

- WidgetKit `SceneSetupDrawer` (next-boilerplate phase 42.2.3c, TK-6): the slot is a real field. `slots` lists the subject's slots and
  `allowNewSlot` adds "New slot…" with a name field that follows the server's slot grammar (lower-cased and dashed as it is typed,
  reported through `onSlotChange` on Enter or blur; the form starts over from the host's answer, after a ConfirmDialog when it has
  edits); `slotLocked` fixes it for a card that opened the drawer. `documentChanged` shows "The drawing changed since this was set up"
  with the number of saved entries the drawing no longer has, and lets an unchanged setup be saved to renew it. Pure helpers in
  `scene-binding-logic`: `slotChoices`, `normalizeSlotInput`, `slotIssue`, `documentChanged`.
  `onNewFromDevice` may answer with the new document's id (a promise is awaited): the drawer then chooses it, keeping the form's edits.
- WidgetKit `SceneSetupDrawer` gets a Rules step for a 3D design (next-boilerplate phase 42.6, D42-11): the fifth section lists the
  binding's rules as sentence cards ("For heater: When value of this item is above 80, colour it red and pulse") with a form each.
  A rule targets a scene key of the chosen document (or every item), reads up to two conditions (a column of the item's own row or
  another key's, or a board parameter) and sets colour, hide, label (with `{value}`, `{label}`, `{id}`, `{param:name}` tokens), pulse
  and outline. Rules are added, moved, duplicated, switched off and deleted in place; they go out in the draft's `rules`. A rule that
  names a key the document does not have is flagged and kept; a saved row the 3D card does not read is listed as it is and holds
  the save until it is deleted (`rule-invalid`). New props `rulesKinds` (default `['design']`), `ruleColumns`, `ruleParams`; texts
  under `messages.rules`. The pure part is `views/design-rules-logic.ts`: the shared rules engine with a design effect spec
  (`designRules` turns what the rules decided into kui-viewer 0.8.0's per-item `overrides`, the `hidden` keys and, for an older
  viewer, `status` words), the edits, `designRuleIssues` (what the host's server repeats) and `staleReferences`. The condition form
  and the colour control moved from `SceneRulesEditor` to `scene-rules-form.tsx` and are shared with the diagram editor (unchanged).
- WidgetKit `content.video` v2: the **Live** options (next-boilerplate iot-camera phase 05, OD-169). `presenceMinutes` (select `'5'` /
  `'10'` / `'15'` / `'off'`, default `'5'`, "Ask 'still watching?' every") and `stopWhenHidden` (boolean, default on, "Stop the stream when
  the card is out of view"); the migration from v1 adds both defaults. `autoPlay` keeps its place; its description says that for a live
  stream nothing is loaded until play is pressed when it is off. The kind gets a second optional bound slot, `sourceHigh` ("Higher
  quality address", scalar): when both addresses are valid the player is given `sources: [Standard, High]` with
  `preferAlternateInFullscreen`, otherwise nothing changes; stream quality is otherwise the player's own menu. The card knows nothing
  about cameras (OD-173): any HLS address, bound or typed.
  The model (`videoModel`) decides `presence` (`{ everyMs, graceMs: PRESENCE_GRACE_MS = 30 s }` or null; only a stream is ever asked, a
  video file is not), `stopWhenHidden`, `sources` and `preferAlternateInFullscreen`; `videoPresence` and `videoSourceHigh` are new.
  Messages: `content.videoQualityStandard` / `videoQualityHigh`.
- `content.video` holds an HLS stream back until play is pressed when "Start playing on its own" is off: the model's new `loadOnPlay`
  (true only for HLS with autoPlay off) goes to kui-player's `loadOnPlay`, so a camera's live link is not requested before. A video
  file is unaffected. Needs kui-player 648328e (`loadOnPlay`).
- `WidgetBoard` puts its video cards in one presence group (`VideoPresenceBoard`, `useVideoPresence`): a board of twelve streams asks
  "Still watching?" once, at the shortest interval among the cards that ask, and with no answer stops all of them; a card set to `off`
  never joins, a card outside a board asks inside its own player. kui-player's React subpath loads only when a card asks.
- Dependency: `@kuraykaraaslan/kui-player` is pinned to the git revision `648328efecc3286318d56966890f60f5e951a9b6` (branch
  `feat/iot-camera-live`: live mode, presence groups, alternate sources) until that release is published; switch to the released version then.

- IoT `AssetDrawer` takes `actions` (the host's own buttons in the header, after "Open dashboard", shown once the asset has loaded) and `AssetsView` takes `drawerActions(assetId)` to fill it: a host module can put a button that opens a drawer of its own beside the asset's own actions (next-boilerplate's "Scene" button, phase 42).

- WidgetKit `SceneSetupDrawer` (next-boilerplate phase 42.2.3): the scene setup as one right-side drawer, a scrolling form with no tabs.
  Slot (text or select) and kind (segmented, only the kinds the host passes); the document in a DataTable (name, updated, used by,
  with search, sort and a use filter) and an optional "New from this device" button; the devices in a DataTable with an editable
  role proposed from the device code; the matching table of scene keys with a status badge (matched by key, by label, proposed by
  type, set by hand, unmatched), an element select per row, "Match automatically", a "Pick in the scene" button per row (`onPick`;
  the key the host reports comes back as `pickedKey`, shown above the table; the host's canvas goes in the `preview` slot), Accept
  for a type proposal, and the unresolved count; the save goes through the kit's `ConfirmDialog` (an acknowledgement for what
  stays open, an optional reason) and is off while nothing changed. A 409 shows through `conflict` with a Reload action. Texts come
  from the `messages` prop. The pure part is `views/scene-binding-logic.ts`: `autoMatch`, `bindingDraft` (exceptions only: an
  identity match is never stored), `validateDraft` (key grammar `^[A-Za-z_][A-Za-z0-9_.-]{0,47}$`, 100 devices, 500 map entries),
  `unresolved`, `proposeRoles`. Demo at `/theme/iot/scene-setup`.
  Review fixes: the drawer no longer drops a saved thing silently. Saved `map` entries for keys the document no longer has, saved
  `devices` roles whose device is not listed and saved `hidden` keys with no key are listed as stale entries that stay in the payload,
  need the acknowledgement in the save confirmation while kept, and can be removed one by one (`staleEntries`); Save is off while the
  keys of the chosen document have not loaded (`sceneKeysLoading`, or `sceneKeysDocumentId` differing from the chosen document).
  `view` and `rules` of the saved binding travel through `initial` and `onSave` unchanged (a PUT no longer erases them).
  `validateDraft` applies the server grammars (slot, kind, uuids; `slot-invalid`, `kind-invalid`, `document-invalid`,
  `device-invalid`), the slot field is lower-cased and capped at 32 and starts as `main`. An empty `deviceId` is no device: no key
  match, pool entry or map entry for a role without a device. The label step counts a label over all keys and all elements of the role
  before the key step, so an ambiguous label never matches silently. A per-device "in the scene" toggle (count against the 100 cap,
  role proposals for included devices only) and a per-key "Don't bind" / "Bind again" (the key goes into `hidden`, round-tripped).
  The form and its baseline come from one snapshot of `initial`: a new `initial` restarts an untouched form, and shows a "saved version
  changed" notice with Reload when the form has edits. The document radio column's screen-reader header is "Choose".

### Fixed

- WidgetKit `SceneEditor` under an imperfect hand, part 2 (next-boilerplate phase 57): arrow-key nudges, Alt+arrow resizes and
  `[` / `]` on different selections are separate undo steps even within the burst; Ctrl+Z and Ctrl+Y in a list box (`<select>`)
  undo and redo the drawing; a session-hidden symbol no longer takes a click from what is under it (`pick` option `through`);
  a zone or divider dragged past its own corner shrinks to its least size; "unsaved" is told by content (`sameData`), so a
  change taken back by hand is not unsaved; an unnamed saved piece takes the first free default name (`freeDefaultName`);
  the minimap holds its frame during a drag (the view ran away past the canvas edge); the "what if" number fields can be
  emptied to type a new number; moving a rule up or down keeps the focus on the moved rule; the zoom level button's name
  starts with the level it shows.
- `Modal` (and so `ConfirmDialog` and every control's question): a backdrop click in the first half second after it opened
  (`OPEN_GRACE_MS`) does not close it. It was the second press of the double click, or slow double click, that opened it,
  and the question closed as it appeared. Escape and the dialog's own buttons work at once.
- WidgetKit `scada.scene`: a click waiting for its second one runs at once when another symbol is clicked (it was dropped); Enter
  and Space act on their release and only on the symbol they went down on (a held key's repeats closed the question they opened); a locked-out symbol is checked when its gesture
  runs, not when it was made. `ElementActions.locked(ids)` (optional) tells the host the locked set whenever it changes, so a
  question it opened runs nothing on a symbol locked meanwhile.
- `useAsyncControl`: a rejection named `AbortError` (`isCancelled`) means the person cancelled the write in the host's own
  step: the control rolls back and shows no failure (`WidgetViewProps.onControl` documents it). `ControlTile` gives the focus
  back to its control when it fell to the page by the control's own doing (disabled while sending, or swapped for its
  confirmation). `ControlSetpoint` keeps the typed text when the live value changes (Escape takes the live value back);
  `ControlSlider` keeps its dragged value when the live value changes under the gesture.

- WidgetKit `SceneEditor` under an imperfect hand (next-boilerplate phase 57): a gesture that is interrupted leaves the drawing
  as it was and one gesture stays one undo step. Escape, a right click, the window losing focus or a lost pointer capture cancel
  a drag (a marquee gives back the selection it replaced), and a cancelled drag is no longer offered by Redo, while a redo that
  waited before it comes back. A mouse that moves with no button held ends a drag whose release went elsewhere. Edit keys
  (Delete, undo, redo, paste, duplicate) are ignored while a drag runs, so the drag's next move can no longer rebuild them away.
  Resize, own-size and waypoint handles need a real drag (3 px), so a click on one changes nothing; a drag that ends where it
  began leaves no undo step; a wheel zoom during a pan is kept. Locked symbols are never moved with a selection and show no size
  handle. Space held for panning is let go when the window loses focus. The in-place rename keeps what was typed when the box
  loses focus (Escape still drops it). New `CanvasHandle.isDragging()`.

- IoT kit list views (`DeviceListView`, `DeviceProfileListView`, `AlarmListView`, the asset's devices tab, `PlaceDevicesDialog`) on
  the DataTable's own toolbar: search, the Filters panel (the old labelled selects and the severity chips; the alarm status is a
  toolbar choice), sortable columns, rows per page and pagination, server-side through the adapter. The query types carry
  `sort` (`IotListSort`; `DEVICE_SORT_KEYS`, `PROFILE_SORT_KEYS`, `ALARM_SORT_KEYS`); `api/list-table.ts` maps the table's query and a
  host URL's `sort` / `size`. Bulk Activate, acknowledge and clear sit in the table's selection bar; `PlacedDeviceTable` takes
  `paging`. Before, a hand-made search box, selects and pagination sat beside the table: no sort arrows, no Filters panel, no rows
  per page.

- `ControlButton`: its status line takes room only while it has a status (its live region stays mounted, out of the
  flow), so the button centres in its card instead of sitting 22 px high; the `tile` layout, unframed, fills the height it
  is given (at least 96 px), so `control.button` can fill its card. New `ControlTile` props `fill` and `reserveStatus`
  (default `true`: the switch, the slider and the set-point keep the line's room, so a status never moves them).
- WidgetKit `WidgetCard`: from lg up the card buttons hidden until hover take no room (a short title keeps the whole row);
  hover or keyboard focus inside the card shows them, their focus rings unclipped. A screen that cannot hover (a touch
  tablet in landscape, a kiosk) always shows them.
- WidgetKit `data.table`: a row button draws its entry's icon before the label, or alone (named by the label) when the
  host marks it `iconOnly`; `TableRowActions.buttons` takes `icon` and `iconOnly`.
- `MapView` grouping: `ClusteredMarkers` reads the map's zoom when it subscribes as well as on every `zoomend`, so the
  first fit (which zoomed before it listened) regroups the markers; seven sites showed as one bubble.
- `Timeline`: a day heading is drawn in the timeline's `surface` (new prop, `base` by default, `raised` inside a card; the
  hollow marker of an upcoming step and the gap of the current step's ring follow it), opaque instead of a blurred band of
  the page colour, lines up with the events' text and keeps a gap above the first marker; the last event has no padding
  under it (Load more keeps its gap). `AlarmEventTimeline` sits on `raised`. Seen on an alarm's history in dark mode: a
  dark band flush with the card's edge, the first icon touching it, dead space after the last event.
- `NotificationMenu`: an item with `href` is a link whose plain click runs `onClick` (the host opens it inside the app and
  marks it read); before, items were buttons and a host had no target to give them.
- Package consumers: `@kuraykaraaslan/kui-react/styles` now carries Font Awesome's icon CSS in Tailwind's `base` layer
  (as the showcase's `app/globals.css` does since the icon size fix), so a host that turns Font Awesome's unlayered
  runtime CSS off still has icon styles and a size class on an icon applies. README "Styling setup" says how.

### Deprecated

- `AdvancedDataTable`: a thin wrapper over `DataTable` (`selectable`, `renderExpanded`, `stickyHeader`) and marked
  deprecated in the showcase; it is removed next. `onSelectionChange` still reports positions in `rows`.
- IoT (OD-9, the term is Alarm): `AlertSeverityBadge`, `AlertDetailHeader`, `AlertEventTimeline`, the types `AlertEvent`,
  `AlertEventKind`, `AlertSeverity`, `AlertStatus`, `Alert` and the schemas `AlertSeverityEnum`, `AlertStatusEnum`, `AlertSchema`
  are aliases of their `Alarm*` names (`modules/domains/iot/alarm/`, `types/alarm.ts`), and `/theme/iot/alerts/**` redirects to
  `/theme/iot/alarms/**`. The aliases and the redirects are removed in the next minor. `AlarmSeverityBadge` has five levels
  (CRITICAL, MAJOR, MINOR, WARNING, INFO); the old three values stay valid. `AlarmDetailHeader`'s `onResolve` is now `onClear`
  (the old name still works for one release). The demo seed `ALERTS` / `ALERT_EVENTS` / `alert-00n` is `ALARMS` / `ALARM_EVENTS` /
  `alarm-00n`.

### Removed

- WidgetKit: the process symbol library is reduced to four home symbols, drawn as before: `home.tv` (television),
  `home.router` (Wi-Fi router), `home.camera.security` (security camera) and `home.plug.smart` (smart plug), in
  `views/scada-symbols-home.ts`. `scada.symbol` defaults to `home.router`; `scada.scene`, its connections, the states
  layer and the diagram editor are unchanged and draw these four. The palette has one family (`home`) and five
  sectors. `SYMBOL_RENAMES` and `canonicalSymbol` are gone: a saved symbol that is not in the library falls back to the
  default in a symbol widget and is listed as a problem in a diagram. The scene's hose, cable and strip connections
  live in `views/scene-connections.ts`. The SCADA and sector sample boards are gone; the widget gallery and the IoT
  theme's diagram editor use one small diagram, `sample/scada-home.ts` ("Home network"), and the gallery's form edits
  its router settings. kui-ejs and KUInative vendor these files and follow on their next re-vendor.

### Added

- `TabGroup` `activeTab`: the host keeps the open tab (a page's `?tab=`); the group follows it whenever it changes and
  reports the reader's choice through `onTabChange`. A sidebar link to a page's tab opens that tab on a page already open.
- `AppSidebar`: an item whose own page is active shows its children too (a parent page such as Members shows Invitations
  under it while it is open), before only a branch holding an active descendant opened.
- `Card` `density`: `compact` pads header, body, footer and the loading skeleton 16 px at the sides instead of 24 px, for
  a 320-400 px side panel or an embedded view (an Autodesk Forma extension panel); `default` is unchanged. kui-ejs
  `Card.ejs` and KUInative `Card` take the same prop.
- `Stepper` `warning` state: a step that ran but needs attention (a check that passed with a caveat), drawn hollow
  (`warning-subtle` fill, `warning` ring, a `warning-fg` exclamation mark) so the mark keeps 3:1 in both themes, where white
  or near-white on the amber fill falls below it in one; its label is `warning-fg` and the line after it continues in
  `warning`. `StepState` is exported. Same in kui-ejs `Stepper.ejs` and KUInative `Stepper`.
- `NotificationMenu` one list: `sources` (`NotificationSource`: key, label, items, unread, action, viewAll, emptyLabel,
  summary) join the notifications newest first (`at`), with a filter All / <source> / Notifications, each source's action in
  the header (where it applies; it closes the menu and puts focus back on the bell before it runs, so a confirmation it
  opens is not left under the panel), its page in the footer, its `summary` line under its own filter, and its unread count
  in the badge. Header actions are keyed by whose they are, so one that goes away does not hand its focus to the next. Items take `at` (written relative in
  `locale` when there is no `timestamp`), `icon`, `meta`, `href` and an inline `action`; `labels` translate the menu.
- IoT bell: `useAlarmBellSource` / `AlarmBellSource` hand the alarms to a host's `NotificationMenu` as such a source
  (severity icon, title, device and site, opening time, inline Acknowledge for an OPEN alarm, a click that opens it; every
  OPEN alarm counts as unread; the summary says how many are open and acknowledged). "Acknowledge all (n)" asks first, with the alarm list's optional note (`confirmDialog`).
  `AlarmBellMenuProps.onNavigate` opens the bell's links inside a host app.
- IoT bell traffic (`alarm-bell-state.ts`, `AlarmBellSync`): each live alarm event updates the counts and the list
  without asking the host (created, acknowledged, updated with `severityChange`, cleared by `acknowledgedAt`), an event
  older than what the bell holds for that alarm (status, then occurrences) is ignored, and the host is asked only at the
  start (with the subscription's first snapshot, or after 3 s without one), on every later snapshot (the subscription is
  live on the server from then on, a reconnect included), when the list runs short or drifts, when an event about an alarm
  the last answer did not list arrives within 2 s of it (it may be counted already), after a failed answer (all at most
  once per 30 s), every 5 minutes, and every 60 s without a live source; a 429 waits its `Retry-After` and then asks again. An adapter without
  `alarms.parseLive` re-reads after an event, at most once per 30 s. `AlarmLiveEvent.severityChange` and `Alarm.siteName`
  are new (both optional).
- AppSidebar nested items: `AppSidebarNavItem.children` (any depth) render indented behind a disclosure toggle;
  a parent with an `href` keeps its link and gets a separate chevron button, a parent without one toggles from its
  whole row. `defaultExpanded` opens a branch; the branch holding the active item always starts open, a collapsible
  group counts a nested active item as its own, and search keeps the branch down to a match (a matching parent keeps
  its subtree). Icon-only mode shows top-level items only and gives the one holding the active page the active look.
- AppSidebar `renderLink(item, props)` renders linked items yourself, e.g. `<Link {...props} />` from next/link, as
  `Breadcrumb` and `DocPager` already allow. Because the sidebar then survives a page change, a new `activeId` opens
  its group and branch.
- AppSidebar `headerClassName` / `footerClassName` style the slots' bordered wrappers, e.g. `md:hidden` to drop the
  whole strip at a breakpoint. A `false` or `''` slot no longer draws an empty strip. Found while building
  @kuraykaraaslan/docs, whose phone-only navbar links in the sidebar header left a bordered strip on desktop.
  Same nesting and slot classes in kui-ejs's AppSidebar.ejs; KUInative has no AppSidebar.
- Overlays `closeOnRouteChange` works: `useRouteClose` (a no-op stub until now, "TODO M6") calls `onClose` when the
  Next.js pathname changes while a Drawer or Modal is open. Query-string changes do not count, so no static page needs a
  Suspense boundary for it. AppShell's mobile sidebar drawer opts in, so a client-side link inside it (AppSidebar
  `renderLink`) closes the drawer instead of leaving it over the new page. Server-rendered kui-ejs has no counterpart:
  its links reload the page.
- `DataTable`: row selection in every mode (`selectable`, `rowId`, `selectedRowIds`, `defaultSelectedRowIds`,
  `onSelectionChange`), keyed by row id so sorting, search and paging never select the wrong row; the header checkbox
  selects the rows shown and a "{count} selected" line offers Clear selection. Expandable detail rows (`renderExpanded`)
  and `stickyHeader`, both formerly only in `AdvancedDataTable`.
- `DataTable`: a filter panel (`filterFields`) behind a Filters toolbar button with an active-count badge: select,
  multiselect, checkboxes, radio, checkbox, text, number, date, daterange, range and custom fields, applied on Apply
  (or at once with `filtersLive`), controlled through `filterValues` / `onFilterValuesChange`. Server mode sends the set
  values to `fetchPage` as `filterValues` (JSON-safe); the other modes match rows. The field list can change at runtime.
- `ComboBox`: `messages` overrides its built-in English strings (`DEFAULT_COMBOBOX_MESSAGES`: placeholder, no results,
  the clear button's name `Clear selection`, `Loading more…`, and `loading`, a new screen-reader status while the
  skeleton rows of an async search show). The `placeholder` and `noResultsText` props still win.
- `Select` and `MultiSelect`: `messages` overrides the built-in English strings (`DEFAULT_SELECT_MESSAGES`:
  no results, search, placeholder, required; `DEFAULT_MULTI_SELECT_MESSAGES`: no results, search, `Remove {label}`,
  loading more) so a host can translate them. The search boxes take their text as an accessible name too.
- `RadioGroup`: an option can be disabled on its own (`disabled`), with an optional `disabledReason` shown under it
  and wired through `aria-describedby` (as `hint` now is).
- `Modal`: `size` takes `xl` (36rem) and `full` (the viewport width less the 1rem gutter, height following the
  content; `fullscreen` still fills the viewport).
- `EntityAliases`: the kit's messages carry the ComboBox, Select and MultiSelect texts (`comboBox`, `select`,
  `multiSelect`) and pass them to every one it draws, so a host translates the whole editor in one place.
- `EntityAliases` (`modules/app/EntityAliases/`, next-boilerplate dashboard phase 36.4): ThingsBoard-style entity aliases for
  dashboards. `EntityAliasesDialog` (the board's alias list; a used alias cannot be removed), `EntityAliasDialog` (one alias,
  key derived from the name, debounced preview, "no entity matched" blocks the save), `EntityFilterForm` (single entity,
  entity list, name prefix, entity type, the page's entity, entity subtype, relations query, entity search query),
  `entityFilterText`, `AliasEntitySelect` (toolbar entity select), `EntityAliasPicker` (a widget slot's alias picker),
  `validateAlias` / `slugKey` mirroring the server caps. All data comes through the host's `EntityAliasesAccess`.
- `EntityAliases` key filters (next-boilerplate dashboard phase 36.7, ThingsBoard's dashboard filters): `BoardFiltersDialog`
  (the board's filters; a used filter cannot be removed), `BoardFilterDialog` (one filter, key derived from the name, key
  filters joined by and / or, text preview), `KeyFilterEditor` (entity field / attribute / latest telemetry, key names
  suggested through the new `EntityAliasesAccess.entityKeys`, attribute scope, value type, and / or, up to 4 conditions
  with the operations of the value type, a dashboard parameter as a value), `boardFilterText`, `validateBoardFilter` /
  `validateBoardFilters` / `validateKeyFilter` mirroring the caps, `normalizeBoardFilter`; `EntityAliasPicker` gains a
  filter select (`filters`, `filterValue`, `onFilterChange`). `slugKey` takes an optional fallback base.
- `TypedConfirmDialog` (`modules/ui/`): a confirmation unlocked only by typing an exact phrase (a serial, a command word).
- IoT RPC console (docs/concepts/iot-platform phase 04): `RpcStatusBadge`, `RpcSendPanel`, `RpcRequestList`, `RpcRequestDetail`,
  `RpcConsoleView`, the adapter's `rpc` methods and the `iotTopics.rpc` live topic; the IoT demo's Commands tab and `/theme/iot/rpc`.
- `KeyedTable` (`modules/ui/`): a rows-in, events-out table for live data: stable row keys, keyboard row focus (Arrow keys,
  Home / End, Enter / Space), per-row state (`new` highlighted, `leaving` fading), optional selection, loading / error (retry) /
  empty states and columns that hide below a breakpoint.
- `TabGroup`: `onTabChange(tabId)`, called when the user activates another tab (to keep it in the URL).
- IoT platform screens (docs/concepts/iot-platform phases 00, 01, 03, 07): the adapter contract (`IotAdapter`,
  `IotAdapterProvider`, `IotLive`, `useLiveOrPoll`, `IOT_MESSAGES`), the alarm components (`AlarmSeverityBadge`,
  `AlarmStatusPill`, `AlarmDetailHeader` with async actions and notes, `AlarmEventTimeline` with a note box, `AlarmTable`,
  `AlarmListView`, `AlarmDetailView`, `AlarmBellMenu`) and the device components (`DeviceOnlineDot`, `DeviceConnectionBadge`,
  `DeviceDetailHeader`, `DeviceCredentialPanel` with `IssuedSecretNotice`, `DeviceAttributeTable`, `DesiredReportedBadge`,
  `DeviceConnectionTimeline`, `DeviceTable`, `DeviceListView`, `DeviceDetailView`, `NewDeviceDrawer`); `DeviceStatusBadge` gained
  `QUARANTINED` (OD-1). The IoT demo runs them on an in-memory adapter and live source.
- Page navigation building blocks (next-boilerplate phase 07-dashboard 29, the board title's page menu and
  drill-down path), all optional so current menus and trails render as before:
  - `DropdownMenu`: `{ type: 'heading', label }` entries (`DropdownHeading`, a muted uppercase label that is
    dropped when no visible entry follows it); `groupLabels` gives grouped items a heading per labelled group in
    place of its separator (`arrangeMenuItems(items, { groupLabels })`); items take `selected`
    (`aria-current="true"`, tinted, focused on open) and `trailing` (a badge or chip at the far end); `search`
    (`{ placeholder, emptyText, ariaLabel?, minItems? = 8 }`) puts a filter box over a long menu, focused on open,
    Enter picks the first enabled match and the query clears on close; `footer`, `menuClassName` and controlled
    `open` / `onOpenChange`. ArrowUp / ArrowDown (wrapping), Home and End move between enabled items. With a
    search box or a footer the entries sit in their own `role="menu"` list inside the panel (with a search box
    that list scrolls past `max-h-96`, so the box and the footer stay in view).
  - `Breadcrumb`: items take `icon`, `chip` (pill) and `tone` (status dot: success, warning, error, info,
    neutral); `leading` renders a node (the page-menu button) as the first crumb, never collapsed by `maxItems`;
    `renderLink` gets the crumb's content as a third argument.
  kui-ejs and KUInative have `DropdownMenu` and `Breadcrumb` counterparts without these props; they follow when
  a host there needs the page menu.
- Documentation building blocks for `@kuraykaraaslan/docs`: `Callout` (note / tip / info / warning / danger
  admonition, a labelled `<aside>` with rich children — not a live region, unlike `AlertBanner`),
  `TableOfContents` ("On this page" heading nav filtered by depth, scroll-spy through the new
  `libs/hooks/useScrollSpy` or a controlled `activeId`) and `DocPager` (previous / next page cards with a
  `renderLink` slot for a router Link). Showcase entries under Organisms. kui-ejs and KUInative have no
  docs layout components, so there is no parity change.
- WidgetKit layout thumbnails (next-boilerplate phase 07-dashboard 21, the open "layout thumbnails" item):
  `renderWidgetPreview(id)` and `WIDGET_PREVIEW_IDS` in `previews.tsx` draw every `preview` id the builtin
  and core templates name (stat, sparkline, attributes, gauge, progress, state, feed, button, switch,
  slider, setpoint, line shape, pie, links, markdown and card style variants) as a 48 x 32 inline SVG in
  `currentColor` and theme tokens, so it follows the picked state and the dark theme. SchemaForm takes
  `renderOptionPreview?: (id: string) => ReactNode` (also through `OptionPreviewProvider` /
  `useOptionPreview`, `OptionPreviewRenderer`) and a `display: 'cards'` select draws each option's
  thumbnail above its label; without it the cards stay labels only. `WidgetKitHost.renderPreview` lets a
  host draw its own ids or redraw a builtin one; the settings editor falls back to the kit's drawing.
  A segmented or cards choice group now has one tab stop and moves the pick with the arrow keys, Home
  and End (the WAI-ARIA radio pattern), and carries `aria-invalid` / `aria-describedby`. kui-ejs and
  KUInative have no settings engine, so there is no parity change.
- SchemaForm `FieldSchema.searchKey` and `lookupKey` for `remote-select` (next-boilerplate phase 07-dashboard
  22.2, built there as 17.1a): `searchKey` names the query parameter that carries the search text, so the
  host's picker asks for a page per keystroke instead of loading the whole list; `lookupKey` names the
  parameter that resolves one stored value to its row, so a reloaded or deep-linked value shows its label
  and a vanished one reads as not found. Descriptor only: kui-react still ships no remote-select renderer
  (the host plugs one in through `fieldOverrides`), because next-boilerplate's searchable picker is bound to
  its tenant API. kui-ejs and KUInative have no SchemaForm.
- WidgetBoard on 12 or 24 columns (next-boilerplate phase 21.10, owner-approved): `BoardDocument.board.gridCols`
  (absent = 12) sets the grid; the board settings drawer has a "Grid columns" field (`board.gridCols`,
  `gridColsOption`, `gridColsHint` messages) and a change rescales every card. New pure `settings/grid.ts`
  (`GRID_COL_OPTIONS`, `DEFAULT_GRID_COLS`, `MAX_GRID_COLS`, `normalizeGridCols`, `scaleWidth`, `fitRect`,
  `scaleLayout`, `resolveOverlaps`, `GridCols`, `GridRect`), the same rules as next-boilerplate's `grid-cols.ts`.
  `exportBoard` writes `version: 2` only for a 24-column board; `importBoard` accepts versions up to 2
  (`BOARD_DOCUMENT_VERSION` is now 2) and clamps geometry to the board's own columns. `GRID_COLUMNS` stays 12
  (the default). The IoT theme dashboard keeps the column count in its saved board.
- Breadcrumb `renderLink?: (item: BreadcrumbItem & { href: string }, className: string) => React.ReactNode`
  renders each linked item itself (a router `Link` for client-side navigation) and gets the link's classes;
  the plain anchor stays the default, so the markup is unchanged. `ariaLabel` (default `'Breadcrumb'`) names
  the nav landmark. The signature is next-boilerplate's (phase 07-dashboard 22.1), which can re-vendor the
  component without touching its callers. kui-ejs takes `ariaLabel` and per-item `attrs` instead of a
  render function (a host script takes the click); KUInative already has per-item `onPress`.
- Label props for texts the primitives drew in English only: `tooltipTotalLabel` on BarChart, LineChart and
  AreaChart (default `'Total'`, the stacked tooltip's total row), `closeLabel` on Modal and Drawer (defaults
  `'Close dialog'` and `'Close drawer'`). kui-ejs takes the same locals.
- WidgetKit: `charts.total` also names the stacked tooltip's total row, `card.closeFullscreen` and
  `board.closeDrawer` the close buttons of the full-screen Modal and the board's Drawers. Settings issues carry
  an optional `code` and `params` (`IssueCode`, `IssueParams`) next to the English `message`; the new `issues`
  message group words each code and `WidgetSettingsEditor` shows an issue through `issueText` (exported) with
  the field's label as shown.
- WidgetKit texts in the host's language (next-boilerplate owner decision 2026-10-17 #6):
  - `WidgetKitHost.messages`: every text the kit draws itself, by group (`card`, `board`, `editor`, `form`,
    `controls`, `table`, `feed`, `map`, `viewer`, `charts`, `content`, `stat`, `common`); the rest stays English.
    New exports: `DEFAULT_WIDGET_KIT_MESSAGES`, `mergeKitMessages`, `useKitMessages`, the group types and
    `WidgetKitMessagesInput`. `TableMessages` and `FeedMessages` now live in `messages.ts` (the views re-export them).
  - `WidgetKitHost.templateText` and `kindText`, with the pure `localizeTemplate` and `localizeKind`: template
    labels, descriptions, placeholders, options (by value), groups and repeater fields, and widget-type
    labels, descriptions, categories and slots, keyed by template id and type.
  - SchemaForm: a `messages` prop (`SchemaFormMessages`, `DEFAULT_SCHEMA_FORM_MESSAGES`, `useSchemaFormMessages`);
    `emptyMessage` still wins. `validateSchemaValues` takes an optional `messages.required`.
  - `importBoard` refusals add `code` and `detail` (the English `error` is unchanged) and it takes an
    optional `defaultTitle`. Pure helpers (`controlBlockReason`, `requestControl`, `controlMessages`,
    `forText`, `spanText`, `evaluateState`, `buildMarkers`, `buildSensors`, `cellText`, `attributeRows`,
    `rowsToScatterSeries`) take optional texts that default to English.
  - `cardCellResponsive` (exported): a card's small-screen settings for its grid cell.
- WidgetKit settings templates (next-boilerplate phase 21.8, decisions 7e and 7c):
  - a `filterList` migration op (`{ op: 'filterList', key, remove?, keep? }`) that drops removed options
    from a list value; a list that ends up empty removes the key. It works inside `each`.
  - `applyOp` is exhaustive: an unknown stored op leaves the values unchanged instead of crashing `migrate`.
  - `WidgetSettingsEditor` shows a deprecated field that still holds a value read-only, under "No longer
    used", with the version that removes it and its replacement.
- RulesetEditor live activity (next-boilerplate automation 09 §9.5): `activity` (`CanvasActivity`: counters per connection
  and per block, a `window` label). A connection whose count goes up lights up for 400 ms, at most twice a second
  (`graph/activity.ts` `pulseStep`, `useEdgePulse`); hovering a connection shows its count, hovering a block its in / out /
  errors (hover card), and the node panel's Messages tab repeats them. A connection the host does not list takes the count
  of its source port (`edgeActivityOf`). Messages `edgeCount`, `edgeActivityTitle`, `nodeCounters`.
- RulesetEditor node panel Messages tab (UI-33): `nodeMessages` (`{ [nodeId]: NodeMessage[] }`), `messageBodies` (bodies
  only when the host says the viewer may see them) and `onTestMessage` ("Test with this input"). The panel takes `tabs`,
  `bare`, `tab` / `onTabChange` for a host bar.
- RulesetEditor UI-31: drag an end of the selected connection onto another port or block (handles on both ends); the same
  rules as a new connection (`rewireEdge` in `graph/edit.ts`), one undo step, the id kept. `useEdgeRewire`; output ports
  carry `data-out-node` / `data-out-port`.
- RulesetEditor single-script test (next-boilerplate 06 §6.7): `onScriptTest(request) => Promise<ScriptTestResult>` and
  `scriptTestSample(nodeId)`. A block with an `automation-script` code param gets "Test the script": code, message type,
  originator, payload, metadata, optional context; outputs per port, log, status, context writes, CPU time; an error with
  line and column is marked in the code. Save writes the code back into the block (one undo step).
- RulesetEditor code fields: completion and hover from `SCRIPT_API_ITEMS` (`scriptSuggestions`, `scriptHover`), markers
  from `lintScript` (reads the text, never runs it: brackets, open strings / templates / comments / regular expressions,
  names the sandbox lacks, over 8 KiB), Format through `tidyScript`, and the CodeEditor toolbar. `messages.codeEditor`.
- InsightPanel (debug comparison items 4 and 6): `deployProblems` ("Problems that stop a deploy" first in Errors, counted,
  with block links); `slots` for Block, Help, Trace and Runs in the router's order; `extraTabs`; `header`; controlled
  `tab` / `onTabChange`. RulesetEditor `sideBar` (`RulesetSideBar`) renders it as the editor's one side bar with the node
  panel as Block and Help and the editor's validation errors in Errors.
- CodeEditor M2 (textarea engine): Tab / Shift+Tab indent (Esc then Tab leaves), Ctrl/Cmd+/ comment toggle, auto-indent
  on Enter, bracket and quote pairs, the toolbar (`showToolbar`: language, find, format, copy, full screen), find / replace
  (Ctrl/Cmd+F), `format` and `formatOnSave`, `tabSize`. Edits go through `insertText` so Ctrl+Z undoes them. Multi-cursor
  and bracket-match highlight are not in the textarea engine.
- CodeEditor M3: `markers` (gutter dot, tinted line, a list under the field that jumps to the spot, `aria-invalid`),
  `getSuggestions` (a listbox on typing or Ctrl+Space, filtered by the typed name, `prefix` in the context),
  `getHover` (the name under the pointer). `messages` for every word; `editing.ts` holds the pure text operations.

- RulesetEditor version compare: `graph/diff.ts` `diffFlows(a, b)`, the router's `flowlib.js` `diff` ported (per node
  added, removed, changed with field paths and short from/to texts, moved apart; connections and groups by key; flow
  meta), with `edgeKey`, `stableJson`, `shortText`; it imports nothing, so a server can copy it. `graph/diff-view.ts`:
  `diffGraphs`, `diffTints`, `edgeTintOf`, `graphDiffItem` and `diffView` (one graph with the removed blocks and
  connections added back, plus the tints). `RulesetEditor` / `FlowWorkspace` `diffTint` outlines added (green),
  changed (amber) and removed (dashed red) blocks with a badge and colours added and removed connections; messages
  `diffAdded`, `diffChanged`, `diffRemoved`. Showcase variant "Version compare". Asked by next-boilerplate (automation
  07 §7.8, 09 §9.4), which drew the change list only.
- RulesetEditor `catalog/fields.ts`: `fromBlocksField(key, spec, params?)`, `fromBlocksFields(params)` and
  `toParamSpec(field)` map a `blocks.d` param onto SchemaForm's `FieldSchema` and back (docs/phases/09 §9.10, OD-16),
  lossless round trip; `when` → `showIf` with `isVisible`'s loose matches and default fallback spelled out
  (`whenToShowIf`), and `isBlocksFieldVisible` for a `{ not }` condition, which FieldSchema cannot express. The field
  adds `secret`, `unit`, `pattern` and `override` (the types a host renders through `fieldOverrides`).
- RulesetEditor `format/roltek.ts` config nodes: `chainsToRoltek(chains, { configs })` and `buildRoltekExport` write the
  configs a host passes with every secret as a `{ "$secret": true }` marker (listed in `omitted`); `roltekConfigs(file,
  catalog?)` reads them back with secrets `null` (`secretsToEnter`) and skips bad ids, duplicates and unknown types;
  `parseImport` returns them as the roltek preview's `configs`. `roltekToChains` takes `{ noteConfigs: false }` to
  leave out its "config node(s) in the file not imported" note. `RoltekFile.configs` is typed `RoltekConfig[]`.

- RulesetEditor canvas: optional theme tokens `--canvas-bg` (background, default `--surface-base`) and `--canvas-dot`
  (grid dots, default `--border`), as next-boilerplate's vendored copy had by hand.
- `ParamForm` (RulesetEditor): `suggest({ key, spec, values, row? })` gives a text field its suggestions per field and per
  row of a `rules` field (`row` is `{ param, index, values }`), as strings or `{ value, label }`; a list replaces the
  spec's `suggest`, an empty list turns it off. A field's datalist now sits with the field, so a rules row field with its
  own `suggest` gets one too (it pointed at a list that was never rendered). Types `ParamSuggest`, `ParamSuggestField`,
  `ParamSuggestion` are exported.
- Extension surfaces (next-boilerplate phase 37, UI contributions and new extension surfaces):
  - `ContributionBoundary`: an exported error boundary for one contribution, with `fallback` (a node or
    `({ error, reset }) => node`, nothing by default), `onError(error, info)` and `resetKeys`. It replaces
    WidgetKit's private `ViewerBoundary` (same behaviour).
  - `UnavailableContribution`: the placeholder admins and editors see where a contribution cannot be shown.
    Reasons `disabled`, `unentitled`, `blocked`, `retired`, `banned`, `quarantined`, `failed`, `missing`,
    `no-access` (default icon, tone and English text each, exported as `UNAVAILABLE_REASONS`); sizes `inline`,
    `card`, `tab`, `node`; optional `title`, `label`, `detail`, `action` (label + `onClick` / `href`).
  - `WidgetCard`: state `unavailable` with an `unavailable` prop (reason, texts, action); the card keeps its
    title and drops its data buttons, stale badge and "Updated" footer.
  - `TabGroup`: `isolate` (group or per tab) wraps each panel in `ContributionBoundary` + `Suspense`, with
    `renderError`, `loadingFallback`, `onTabError`, `retryLabel`; tabs take `order` and a per-tab `lazy`.
  - `DropdownMenu` items: `id`, `href`, `order`, `group`, `hidden`, `disabledReason`; `portal` renders the open
    menu in `document.body`; helpers `arrangeMenuItems` and `mergeMenuItems`.
  - `UserMenu`: `extraItems` (and `items` + `mergeItems`) merge contributed items with Profile / Settings /
    Sign out, placed by group and order; `profileHref` / `settingsHref` / `signOutHref`, `onProfile` /
    `onSettings` / `onSignOut` and `labels` for the built-in items.
  - `AppTopBar`: `start` and `end` regions taking a node or ordered `{ id, node, order, hidden }` items.
  - `AppSidebar`: `header` slot above the nav groups (node or `({ collapsed }) => node`, as in
    next-boilerplate's fork); item `badge` takes any node besides a count (`AppDrawer` renders it too).
  - `DataTable`: `rowActions` (descriptors with `id`, `label`, `icon`, `onClick` / `href`, `hidden`,
    `disabled`, `disabledReason`, `destructive`, `group`, `order`; per-row fields may be functions of the row)
    in a trailing menu column, and `rowActionsLabel`; exported `DataTableRowAction`, `resolveRowActions`.
  - `CommandPalette`: commands take `group`, `order`, `hidden`; `registerCommands` (batch) and
    `commandGroupOf`; `CommandPalette`, the registry hooks and `DEMO_COMMANDS` are exported from the app barrel.
  - `libs/utils/orderItems`: `sortByOrder` / `groupByOrder`, the CSS-`order`-like ordering every surface uses.

- From next-boilerplate's `UserMenu` fork, which now uses this one (kui-ejs's `UserMenu` takes the same):
  - `UserMenu` `portal` renders the open menu in `document.body` (fixed under the trigger), so a sticky or
    clipping top bar cannot cut it off; `className` goes to the root.
  - `UserMenu` `user` takes a `SafeUser` or just what the menu shows (`UserMenuUser`: `email`, optional
    `userRole`, optional `userProfile` with `name` / `profilePicture`). Without a role the trigger shows the
    name alone, as kui-ejs already did.
  - The `UserMenu` chevron turns over while the menu is open (`group-aria-expanded:rotate-180` on the trigger
    `DropdownMenu` marks expanded).

- `RulesetEditor` / `FlowWorkspace`: `paramEditors`, the host's own param editor per block type, shown in the node
  panel in place of the generated form (`ParamEditorProps`: `params`, `onChange`, `disabled`, `node`, `decl`, `choices`).
- `WidgetKit` `PlacementCard`: `exportData`, an async source for the CSV export, so a host can
  write every page of a server-paged table's current filter instead of the page on screen.
- `Chart`: `GaugeChart` (half-donut, threshold bands, `role="meter"`), `HeatmapChart` (matrix), a
  continuous time axis with viewer-local drag-to-zoom on `LineChart` / `AreaChart`
  (`xAxis="time"`, alias `xScale`), and `stacked` on `BarChart` / `AreaChart` (phase 9 §9.1, §9.3, §9.4).
- `MapCanvas` (card-less map, `tiles` prop) and `tiles` / `loadingLabel` on `MapView`; the loading
  label is now English ("Loading map…").
- `TimeWindowPicker` (relative presets, absolute UTC range, interval, aggregation).
- Async controls (phase 9 §9.16): `useAsyncControl`, `ControlTile`, `ControlButton`, `ControlSwitch`,
  `ControlSlider`, `ControlSetpoint`; `Toggle` gains `pending` / `mismatch` / `describedBy`;
  `RangeSlider` (single) gains `onCommit` / `pending` / `commitIdleMs`.

### Changed

- `Button` `secondary` is neutral (`bg-surface-overlay text-text-primary hover:bg-border-strong`): the quiet alternative
  beside a primary (Cancel, Back) no longer takes the second brand colour. The new `accent` variant carries it
  (`bg-accent text-accent-fg hover:bg-accent-hover`) for an alternative that is meant to be coloured; `PageHeader` actions
  take the same two. New tokens `--accent`, `--accent-hover`, `--accent-fg` (light and dark, in `styles/index.css`; a host maps
  them to `--color-accent*` as it maps the others). Their defaults pass WCAG AA: light `#7c3aed` / hover `#6d28d9` with
  white text, dark `#a78bfa` / hover `#c4b5fd` with `#0f172a` text (the old secondary pairs read 4.2:1 light and 2.7:1
  dark, 1.85:1 on the dark hover). The theme pages' coloured calls to action use `accent`. kui-ejs and KUInative follow.
- `useFocusTrap` (Modal, Drawer, Popover): Tab with focus in another dialog layered over the overlay (one not on the trap's
  stack, such as a host's confirm portaled to `<body>`) is left to that dialog; Shift+Tab pulled focus back into the
  overlay before. Escape an inner control already handled (`defaultPrevented`) still leaves the overlay open.
- `BoardFilterDialog`: closing with an unsaved edit (X, Escape, Cancel) asks first, Discard or Keep editing, as
  `BoardFiltersDialog` does (new message `discardFilterBody`).
- `Select`: the native (non-searchable, icon-free) mode draws the chevron the custom Select and `MultiSelect` show
  (`faChevronDown`, `w-3 h-3 text-text-disabled`, `right-3`; the select is `pr-8`). `appearance-none` had removed the
  browser arrow, so a plain Select did not read as a dropdown.
- **Licence: Apache-2.0** in place of 0BSD (`LICENSE`), with a `NOTICE` file a copy keeps (section 4(d)); the License
  grants no right to the KUI names (section 6). `package.json` says `Apache-2.0` and publishes `NOTICE`; the showcase home
  panel says "Licensed under Apache-2.0", as kui-ejs and KUInative do.
- `ComboBox`: opening it lists every option until the user types. The selected label stays in the input, selected
  on click so the first keystroke replaces it; `onSearch` is called with an empty query on open.
- `TabGroup`: a row of tabs wider than its box (many tabs, a phone) scrolls sideways inside the tab list
  (`overflow-x-auto`, tabs `shrink-0 whitespace-nowrap`) instead of widening the page; the focus ring is drawn inset
  so the scroll box does not clip it. Keyboard and ARIA are unchanged. kui-ejs's `TabGroup` partial has the same
  change; KUInative's already scrolls (a horizontal `ScrollView`).
- `CommandPalette` no longer lists sample commands by default: pass `demo` (or your own `items`). Keyboard
  navigation now follows the on-screen group order. `CommandItem.category` is optional (alias of `group`).
- `AppSidebarNavItem.badge` widened from `number` to `number | ReactNode`; code that reads it as a number
  needs a `typeof` check.
- `package.json` gained `license`, `repository`, `homepage`, `bugs`, `engines`, `keywords`. The
  package has been resolvable from `package.json` alone since 1.0.0 but shipped without this
  metadata until now.
- `@types/leaflet` moved from `dependencies` to `devDependencies` — it was only ever needed to
  build this repo's own `MapView`/`VenueLeafletMap` components, not by consumers of the
  published package.

### Fixed

- Icons: size classes on `FontAwesomeIcon` (`w-3 h-3`, `w-4 h-4`, …) now take effect. Font Awesome injected its CSS
  unlayered at runtime, which beat Tailwind's layered utilities, so every icon rendered as a 1.25em × 1em box. Its
  stylesheet is now imported into the `base` layer and `config.autoAddCss` is off (`libs/config/fontawesome.ts`, a
  `sideEffects` entry). Icons render at their declared size across the library.
- Native checkboxes and radios follow the theme: `accent-color: var(--primary)`, `color-scheme` light / dark per theme,
  and an error outline plus error accent on `aria-invalid`. Their `border-*` / `text-*` classes never reached the
  native control, so they showed Chrome's light default in both themes and never turned red.
- Escape in an open `ComboBox`, `Select` or `MultiSelect` list inside a `Modal` (or `Drawer` / `Popover`) closed the
  overlay too. The open list now handles Escape (closes, `preventDefault` + `stopPropagation`, focus back on the
  trigger) and `useFocusTrap` / `useDismiss` ignore an Escape whose `defaultPrevented` is set. With the list closed,
  Escape still closes the overlay.
- `Modal`: the title and description ids are per instance (`useId`), so a dialog opened from a dialog is labelled
  by its own title instead of the first one.
- WidgetBoard: a cell's grid place applies from lg up only, so cards stack below lg instead of opening
  implicit columns, and a card's hide-on-small-screens and small-screen order act on its cell.
- StateView: a state's `unknownLabel` still at the template default ("Unknown") follows the host's text.
- WidgetKit settings migrations: `mapValue`, `rename` and `materializeDefault` look keys up as own keys only. A
  stored value such as `toString` or `__proto__` matched an inherited `Object.prototype` member through `in`, so
  `mapValue` replaced it with a function (or `Object.prototype`) instead of leaving it or applying `else`.
- RulesetEditor `tidyScript` (Format) no longer changes a string's value: a line that starts inside a template string is
  left exactly as it is and a line that ends inside one keeps its trailing spaces; `${}` nesting (a template inside an
  expression, an expression spanning lines) and regular expression literals (a backtick or quote inside `/.../`) are
  tracked, so they no longer flip the template state.
- RulesetEditor live flashes no longer re-render the whole canvas: `useEdgePulse` lights the connections that went up
  together as one batch (one state change and one timer per batch, one shared timer for the rises that wait their gap),
  `RuleEdge` and `RuleNode` are memoised (the canvas hands them stable callbacks; a connection's counter is compared by
  its numbers), and validation is keyed on the graph's lists, so it is not redone (with new issue arrays) on every render.
- `SchemaForm` repeater items: the Up / Down / Remove buttons sat inside the item's `<summary>`, an interactive
  element, which axe reports as a serious `nested-interactive` violation (the widget-kit showcase failed its a11y
  check). They now sit over the summary's right end instead of inside it; the header looks and works the same.
- `AppSidebar` (from next-boilerplate's fork): an active `href` item is marked `aria-current="page"`, as a
  button item already was; collapsed, the nav drops the scrollbar gutter that `.sidebar-scrollbar-hover`
  reserves, so the icon-only items sit centered. kui-ejs's AppSidebar meant to mark both but wrote the
  attribute through escaped output (`aria-current=&#34;page&#34;`); it is fixed there in the same change set,
  and its nav reserves no gutter.
- `usePresence` (Modal, Drawer, Popover): an overlay opened within 250 ms of mounting could stay unmounted
  while open, because the mount-time close timer's update landed after the open click's. The timer now only
  runs while closing and only moves `closing` on. (This was the flaky `CommandPalette` focus test.)
- Four components (`FileInput`, `EmptyErrorState`, `FileUploadSection`, `LoadingState`) were
  missing the `'use client'` directive required by every file in `modules/ui`/`modules/app`.

### Docs

- `AGENTS.md`: filled in the domain-vertical table (`nft`, `reviews` were shipped but
  undocumented), the theme table (`nft`, `promozone`), and the ui atoms/molecules tables (17
  components that existed but had no row).
- `docs/reference/feature-roadmap.md`: six rows (#11, #13, #14, #16, #17, #20) were marked "not implemented" for
  features that had already shipped (`useA11yCheck`, `announce()`, `useBreakpoint`,
  `modules/ui/index.ts`, `lazy.tsx`, `isBrowser`); coverage and the summary table are
  recomputed.
- Fixed stale absolute-path references (`/home/kuray/00_Config_and_AI_Rules`,
  `/home/kuray/02_EJS_Components`, a dead GitHub URL) across `AGENTS.md` and module READMEs.
- Added `docs/adr/` with the first four architecture decision records, and
  `docs/phases/` with a phased improvement plan (see `docs/phases/README.md`).
- Added standard repo hygiene files: `SECURITY.md`, `CODE_OF_CONDUCT.md`, `.github/CODEOWNERS`,
  issue templates, a PR template.

## [1.0.1] — 2026-06-11

### Added

- README theme-demo screenshot gallery, for the npm registry page.

## [1.0.0] — 2026-06-07

### Added

- **Library build.** `tsup` builds `index.ts`, `modules/ui/index.ts`, `modules/app/index.ts`,
  and `modules/domains/common/index.ts` to ESM + CJS with type declarations, published as
  `@kuraykaraaslan/kui-react`. `npm run build:lib`; `prepare` runs it on install.

- **`LanguageSwitcher` and `I18nTypes` no longer guess a country from a language code.** The
  old heuristic was `lang.toUpperCase()`, which is correct only where a language code happens
  to coincide with the country code of a place that speaks it — a mostly-European accident.
  Elsewhere it either produced a non-country (`ja`→`JA`, `ko`→`KO`, `zh`→`ZH`; the emoji is two
  meaningless letters and `flagcdn.com/w40/ja.png` is a 404) or, worse, a real but wrong
  country: `ky` (Kyrgyz) → `KY`, the **Cayman Islands**, when Kyrgyzstan is `KG`. That second
  class is silent — nothing throws, nothing 404s, and the wrong flag looks deliberate.
  `langToRegion()` is now an explicit map and returns `null` for languages it does not know, so
  an unmapped language renders with **no** flag rather than somebody else's.
- **`getOgLocale` no longer emits a wrong territory.** It returns the bare language (`ky`)
  instead of a fabricated pair (`ky_KY`) when the region is unknown.
- **`getLangFlagUrl` is now `string | null`** instead of returning a URL that either 404s or
  loads the wrong country's flag. **Breaking** for any caller that assumed a string.
- **`LanguageSwitcher` no longer keeps its own second copy of the mapping.** It had a private
  five-entry `langToCountry` (`en, tr, de, fr, ar`) and fell through to the heuristic for
  everything else; it now reads the one map in `I18nTypes`. The `icon: … as any` cast went with
  it — `DropdownItem.icon` is `React.ReactNode`, so the cast was never needed and its comment
  ("DropdownMenu string bekliyor") was wrong.

## 2026-05-17 — 10 new theme pages + 27 new domain components

### Added — Theme routes

- **10 new routes across 5 themes:**
  - Media: `studio`, `playlists/[slug]`
  - Forum: `users/[username]`, `topics/new`
  - Food: `orders/[orderId]`, `cuisines/[slug]`
  - IoT: `devices/[slug]/metrics`, `alerts/[id]`
  - Fintech: `portfolio`, `cards`

### Added — Domain components (27 total, all with ≥2 showcase variants)

- **Media (5):** `ChannelStatsCard`, `VideoPerformanceRow`, `WatchTimeChart`, `PlaylistHeaderCard`, `PlaylistVideoRow`
- **Forum (5):** `ForumUserCard`, `ReputationBar`, `BadgeShelf`, `UserActivityRow`, `PostComposer`
- **Food (6):** `OrderTrackingTimeline`, `CourierCard`, `EtaCountdownCard`, `CuisineHeroBanner`, `CuisineTagChip`, `FeaturedDishCard`
- **IoT (5):** `MetricSparklineCard`, `TelemetryTimeSeriesChart`, `LogStreamRow`, `AlertDetailHeader`, `AlertEventTimeline`
- **Fintech (6):** `PortfolioHoldingRow`, `AssetAllocationCard`, `PerformanceSparkline`, `PaymentCardTile`, `CardLimitMeter`, `CardActionMenu`

### Added — AI-discoverability layer

- **Machine-readable component registry** at `modules/registry/registry.ts`, exposed via:
  - `GET /api/registry` — full registry JSON (every component, theme, design token, convention).
  - `GET /api/registry?index=1` — index-only variant without source code (~5x smaller).
  - `GET /llms-full.txt` — long-form markdown dump of the entire catalog.
- **`public/llms.txt`** — concise [llms.txt convention](https://llmstxt.org/) overview pointing AI agents at the registry and conventions.
- **AGENTS.md upgrade** — top-of-file "AI agent quick reference" section with the registry URLs and search recipe; fixed outdated domain/theme tables (now reflects all 16 verticals + 16 themes).
- **Extended `ShowcaseComponent` schema** with optional AI-facing fields (`whenToUse`, `whenNotToUse`, `composes`, `relatedTo`, `a11y`, `designTokens`, `dependencies`) — backward compatible.

### Added — Modularity (barrel exports)

- `index.ts` barrel exports for all 16 domain verticals: `import { ProductCard } from '@/modules/domains/commerce'`.
- Top-level domain barrel at `modules/domains/index.ts` with namespaced re-exports: `import { Commerce, Blog } from '@/modules/domains'`.
- `modules/app/index.ts` barrel covering all 25 app patterns.

### Added — Showcase coverage

- `BrandLogo` showcase entry in atoms.
- `AppBreadcrumbs`, `AppFooter`, `ThemeSwitcher` showcase entries in app patterns (new `app-extras.showcase.tsx` builder).

### Fixed — Convention hygiene

- `modules/ui/BrandLogo.tsx` now starts with `'use client';` per AGENTS.md rule.
- Removed unnecessary `'use client'` from `app/theme/ai/page.tsx` and `app/theme/social/page.tsx` (server-default; layout already owns client state). Travel page kept as client (uses `useState`).
- Resolved sidebar abbreviation collisions: `Sl`, `Cb`, `Sc`/`SC` are now globally unique. `Slider` re-categorised from `Molecule` to `Organism`.

### Removed

- Empty placeholder theme directories: `app/theme/builder/`, `app/theme/gis/`, `app/theme/festival/`.

## [0.1.0] — 2025-09 onwards

Initial public version. See `git log` for history prior to this changelog.

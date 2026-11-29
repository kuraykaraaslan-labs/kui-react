# Phase 13: Evacuation studies gaps (charts, Statistic, Next-free shell)

**Goal:** close the gaps found when the professional evacuation-studies screens of next-boilerplate's (NB) fire,
disaster and evacuation module were rebuilt pixel-perfect from kui-react components (studies list, run viewer,
variant report). Each gap was worked around in the mock with the closest real component; none was drawn by hand.
**Effort:** M. Each numbered task is its own commit.
**Depends on:** nothing hard.
**Repos:** kui-react first, then the same change pixel-perfect in kui-ejs and KUInative where the component exists
there (see the existence check; [ADR 0003](../adr/0003-react-ejs-parity-contract.md)). A component absent from a repo
is not created there by this phase.
**Origin:** kismet professional UI mock of 2026-11-29 (kismet `.junk/kismet-ui/pro-kui/`, not in git): `AppShell`,
`AppSidebar`, `AppTopBar`, `DataTable`, `Statistic`, `LineChart`, `BarChart`, `Progress`, `Timeline`, `Callout`,
`DescriptionList` in a Vite + Tailwind v4 build.

## Existence check (2026-11-29)

| Item | kui-react | kui-ejs | KUInative |
|---|---|---|---|
| `Overlays/shared/useRouteClose` | yes | n/a | n/a |
| `LineChart` / `AreaChart` | yes | no (only `DayBarChart`) | no |
| `BarChart` | yes | no (only `DayBarChart`) | no |
| `Statistic` | yes | yes | yes |
| `Progress` | yes | yes | yes |

## Tasks

- [ ] 1. **Bug: `next/navigation` in non-Next consumers.** `modules/ui/Overlays/shared/useRouteClose.ts` imports
  `next/navigation`; `AppShell`'s mobile `Drawer` pulls it in, so a Vite consumer (kismet's god client) bundles
  Next.js code. Make route-close an injected option (or a Next-only adapter) so the ui layer imports no `next/*`, and
  add a check that `modules/ui` and `modules/app` stay free of `next/*` imports.
- [ ] 2. **Percentile band on line and area charts.** A series option for a lower/upper envelope (p5–p95 across
  seeds) drawn as a translucent band behind the median line, in the tooltip and legend. The mock drew dashed p95
  lines instead.
- [ ] 3. **Vertical event markers on line, area and time charts.** `markers` today work on vertical bars only and
  `thresholds` are horizontal: add x-positioned reference lines with a label (alarm at 02:14, ASET at 06:06), on band
  and time axes.
- [ ] 4. **Per-category reference marks on horizontal bars.** A tick per category on a `BarChart`
  (`orientation="horizontal"`) for a target or limit (ASET per zone). The mock used a third bar series.
- [ ] 5. **`Statistic` hint line.** An optional `hint` under the value, with a tone (neutral, success, warning,
  error): "3 sites · 6 designs", "exceeds ASET by 0:42". Mirror in kui-ejs and KUInative.
- [ ] 6. **Playback scrubber.** A timeline track for replays: played range, playhead, event marks with labels,
  keyboard seek, optional checkpoints. The mock used `Progress` with `marks`. Decide here or in an ADR whether it is
  a `Progress` variant or its own component; mirror in kui-ejs and KUInative per that decision.

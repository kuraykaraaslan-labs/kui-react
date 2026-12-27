# app/theme/crm

CRM admin demo: the screens a sales and service team uses, and the partner portal's "My customers". Wires
`modules/domains/crm/`. Every company and person in `crm.data.ts` is invented.

## Files

```
layout.tsx            side menu (staff screens, then the partner portal) + <main id="main-content">
page.tsx              Reports: KPI row, pipeline by stage, lead funnel, revenue by source, lead response SLA
pipeline/             PipelineBoard `variant="board"` (drag or Alt + arrows; next activities, quick add, stage editing) and the forecast
leads/                LeadCards with the SLA, Convert, and Disqualify through the ConfirmDialog with a reason
record/               RecordHeader (with the staff "removed by partner" badge), ActivityComposer, ActivityTimeline,
                      ConsentList and the MergeDialog behind "Merge duplicates"
tasks/                "My day" counts, TaskList and DueCalendar (person filter, drag to reschedule)
segments/             SegmentBuilder (and / or rows and groups, Save only, Count people)
cases/                CaseThread (reply / internal note, canned replies, status on Apply)
code-cases/           CaseChecklist of one code case (Add marks an item done in the demo) and two CaseRateCards
                      (a partner with figures and flags, a partner with no code used yet)
partner/              PartnerCustomerList: the partner-scoped view
crm.data.ts           sample data and the demo's "now"
```

## Parity

React-only, no EJS counterpart; the WordPress admin (kui-wordpress-saas `kui-crm`) ports it.

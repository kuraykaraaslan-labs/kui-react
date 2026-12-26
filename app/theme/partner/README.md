# app/theme/partner

Partner portal demo: the member area a partner company sees, in the account-style layout of `/theme/common/account`.
Wires `modules/domains/partner/`.

## Files

```
layout.tsx            side menu + <main id="main-content">
page.tsx              Overview: company with logo, the year's figures, latest projects, renewals coming up (PartnerDashboard.tsx);
                      membership card, progress to the next level, the programme steps
programme/            Partner programme: application tracker (answer the team's question), the application, levels,
                      the history in a Drawer
levels/               Levels and benefits
team/                 Team with add / remove requests
integrators/          A distributor's integrators with an invite
partner.data.ts       sample data
```

## Parity

React-only, no EJS counterpart; the WordPress member area (kui-wordpress-saas `kui-partners`) ports it.

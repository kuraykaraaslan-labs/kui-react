# TeamMemberCard

- **id:** `landing-team-member-card`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/landing/team/TeamMemberCard.tsx`
- **status:** stable
- **since:** 2026-05

Team card: name, role, optional bio and social link icons (LinkedIn, X, GitHub), with a round photo above them, a photo across the card's top (variant top) or a photo that fills the card behind them (variant full). A missing photo becomes the first letter or a silhouette (fallback). Cards take the full height of their grid cell; auto-rows-fr on the grid makes every row equal.

## Variants

### Two cards

```tsx
<TeamMemberCard member={member} />
```

### Four-column grid

```tsx
{team.map((m) => <TeamMemberCard key={m.memberId} member={m} />)}
```

### Full card

```tsx
<div className="grid auto-rows-fr sm:grid-cols-2 lg:grid-cols-4 gap-4">
  {team.map((m) => <TeamMemberCard key={m.memberId} member={m} variant="full" fallback="silhouette" />)}
</div>
```

### Photo on top

```tsx
<div className="grid auto-rows-fr sm:grid-cols-2 lg:grid-cols-4 gap-4">
  {team.map((m) => <TeamMemberCard key={m.memberId} member={m} variant="top" fallback="silhouette" />)}
</div>
```

### Silhouette for a missing photo

```tsx
<TeamMemberCard member={member} fallback="silhouette" />
```

## Full source

```tsx
'use client';
import { TeamMemberCard } from '@/modules/domains/landing/team/TeamMemberCard';

<TeamMemberCard member={{
  memberId: 'm1',
  name: 'Elena Markov',
  role: 'CEO & Co-founder',
  bio: 'Ex-Vercel, ex-Stripe.',
  socialLinks: [
    { platform: 'twitter',  url: 'https://x.com/elena' },
    { platform: 'linkedin', url: 'https://linkedin.com/in/elena' },
  ],
}} />
```

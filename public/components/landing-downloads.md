# Downloads

- **id:** `landing-downloads`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/landing/downloads/Downloads.tsx`
- **status:** stable
- **since:** 2026-11

Files to download with an icon for their kind, their size and a named download link; link items, thumbnails, restricted badges, groups, a cards layout and a signed-out DownloadsSignIn box.

## Variants

### Brochures and forms

```tsx
<Downloads title="Downloads" files={files} />
```

### Cards with covers, a restricted badge and a link

```tsx
<Downloads layout="cards" files={[
  { title: 'Product catalogue 2026', href: '/files/catalogue.pdf', size: '2.4 MB', thumbnail: '/img/catalogue.jpg' },
  { title: 'Installation guide', href: '/files/install.pdf', badge: 'Employees' },
  { title: 'Online documentation', href: 'https://example.com/docs', kind: 'link' },
]} />
```

### Grouped list

```tsx
<Downloads files={[
  { title: 'Brochure', href: '/files/brochure.pdf', group: 'Sales' },
  { title: 'Handbook', href: '/files/handbook.pdf', group: 'HR', badge: 'Employees' },
]} />
```

### Signed out (DownloadsSignIn)

```tsx
import { DownloadsSignIn } from '@/modules/domains/landing/downloads/DownloadsSignIn';
<DownloadsSignIn heading="These files are for employees" text="Sign in with your work account to see and download them." signInLabel="Sign in" signInHref="/login" />
```

## Full source

```tsx
import { Downloads } from '@/modules/domains/landing/downloads/Downloads';
<Downloads files={[{ title: 'Catalogue 2026', href: '/catalogue.pdf', size: '2.4 MB' }]} />
```

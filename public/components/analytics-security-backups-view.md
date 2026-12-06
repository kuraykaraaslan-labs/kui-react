# SecurityBackupsView

- **id:** `analytics-security-backups-view`
- **layer:** domain
- **category:** Domain
- **filePath:** `modules/domains/analytics/security/SecurityBackupsView.tsx`
- **status:** stable
- **since:** 2026-12

Off-site backups: the state (not set up, storage error, off, on with the next run, last backup failed); the storage form for any S3-compatible bucket, with a secret that is never shown back; the current run or Back up now; the recovery key behind a disclosure, and a field to use another site's key; the snapshots (restore files, download or restore the database, the last only once the snapshot's date is typed); the last runs. Read-only without its callbacks.

## Variants

### On: snapshots with their restore actions, the last runs

```tsx
<SecurityBackupsView backups={backups} onSave={save} onRestoreFiles={restoreFiles} onRestoreDatabase={restoreDb} />
```

### A backup in progress

```tsx
<SecurityBackupsView backups={backups} />
```

### Not set up yet

```tsx
<SecurityBackupsView backups={backups} onSave={save} />
```

## Full source

```tsx
import { SecurityBackupsView } from '@/modules/domains/analytics';
<SecurityBackupsView backups={backups} locale="en-US" onSave={save} onBackupNow={start} onRestoreFiles={restoreFiles} onRestoreDatabase={restoreDb} onDownloadDatabase={download} onUseRecoveryKey={useKey} />
```

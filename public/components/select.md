# Select

- **id:** `select`
- **layer:** ui
- **category:** Molecule
- **filePath:** `modules/ui/Select.tsx`
- **status:** stable
- **since:** 2025-02

Label + select + hint + error anatomy. appearance-none overrides the native dropdown style and renders a chevron icon. Two implementations behind one export: the native <select>, and a custom select-only combobox with a listbox when an option has an `icon`, a `description` (second line) or a `trailing` node, or with `searchable` (a search box in the list, matching label and description without accents or case) or `floating` (the list hangs over what follows, as wide as the control, capped to the room in the window, opened upwards when there is little room below; made for a Modal). Options take `disabled`, `lang` and `dir` (a language's own name). Custom list keyboard: Enter / Space / arrows open, the focus goes to the selected option, arrows wrap over the options that can be chosen, Home / End, type-ahead, Tab closes, Escape closes the list before an enclosing overlay.

## Used by

- `entity-aliases`
- `form-builder`
- `locale-switcher`

## Design tokens consumed

- `--border`
- `--border-focus`
- `--error`
- `--error-subtle`
- `--primary`
- `--secondary`
- `--surface-base`
- `--surface-sunken`
- `--text-primary`
- `--text-secondary`

## Variants

### Controlled

```tsx
const ROLES = [
  { value: 'admin', label: 'Admin' },
  { value: 'editor', label: 'Editor' },
  { value: 'viewer', label: 'Viewer' },
];

const [role, setRole] = useState('editor');
<Select id="role" label="Role" options={ROLES} value={role}
  onChange={(e) => setRole(e.target.value)} />
```

### With icons

```tsx
const STATUSES = [
  { value: 'active',   label: 'Active',   icon: <span className="text-success">●</span> },
  { value: 'inactive', label: 'Inactive', icon: <span className="text-text-disabled">●</span> },
  { value: 'pending',  label: 'Pending',  icon: <span className="text-warning">●</span> },
];

<Select id="status" label="Status" options={STATUSES} value={status} onChange={setStatus} />
```

### Validation states

```tsx
<Select id="plan" label="Plan" placeholder="Select a plan" required
  error="Please select a plan." options={[...]} />

<Select id="plan" label="Plan" disabled options={[...]} value="pro" />
```

### With countries

```tsx
import { countries, getEmojiFlag } from 'countries-list';

const COUNTRY_OPTIONS = Object.entries(countries)
  .map(([code, data]) => ({ value: code, label: `${getEmojiFlag(code)} ${data.name}` }))
  .sort((a, b) => a.label.localeCompare(b.label));

<Select id="country" label="Country" placeholder="Select a country…"
  options={COUNTRY_OPTIONS} hint="Powered by countries-list." />
```

### Floating list with rich options (second line, disabled option, badge)

```tsx
const PLANS = [
  { value: 'free', label: 'Free', description: 'One project, community support' },
  { value: 'pro', label: 'Pro', description: 'Ten projects, e-mail support' },
  { value: 'enterprise', label: 'Enterprise', description: 'Single sign-on', disabled: true, trailing: <Badge>Soon</Badge> },
];

<Select id="plan" label="Plan" floating options={PLANS} value={plan} onChange={(e) => setPlan(e.target.value)} />
```

### Searchable

```tsx
<Select id="country" label="Country" placeholder="Select a country…" searchable
  options={COUNTRY_OPTIONS} value={val} onChange={(e) => setVal(e.target.value)}
  hint="Type to filter the list." />
```

## Full source

```tsx
'use client';
import { cn } from '@/libs/utils/cn';

export function Select({ id, label, options, placeholder, hint, error, disabled, required, className, ...props }) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;
  return (
    <div className={cn('space-y-1', className)}>
      <label htmlFor={id} className="block text-sm font-medium text-text-primary">
        {label}{required && <span className="text-error ms-1" aria-hidden="true">*</span>}
      </label>
      <select id={id} disabled={disabled} required={required} aria-describedby={describedBy} aria-invalid={!!error}
        className={cn('block w-full rounded-md border px-3 py-2 text-sm transition-colors appearance-none bg-surface-base text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-surface-sunken', error ? 'border-error ring-1 ring-error bg-error-subtle' : 'border-border')} {...props}>
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
      </select>
      {hint && !error && <p id={hintId} className="text-xs text-text-secondary">{hint}</p>}
      {error && <p id={errorId} className="text-xs text-error" role="alert">{error}</p>}
    </div>
  );
}
```

'use client';
import { cn } from '@/libs/utils/cn';
import type { ProductSpecGroup } from '../types';

/**
 * ProductSpecTable — a hardware product's full specification: groups (Network, Interfaces, Power, Environment…) with
 * label/value rows. One real table per group, so screen readers announce each row's label with its value, it prints
 * cleanly and search engines read it as data. Two groups side by side from the large breakpoint up when `columns={2}`.
 */
type ProductSpecTableProps = {
  groups: ProductSpecGroup[];
  /** Lay the groups out in two columns on wide screens. */
  columns?: 1 | 2;
  /** Tighter rows for long sheets. */
  dense?: boolean;
  className?: string;
} & React.HTMLAttributes<HTMLDivElement>;

export function ProductSpecTable({ groups, columns = 1, dense = false, className, ...rest }: ProductSpecTableProps) {
  const shown = groups.filter((g) => g.rows.length > 0);
  if (shown.length === 0) return null;
  return (
    <div className={cn('grid gap-6', columns === 2 && 'lg:grid-cols-2', className)} {...rest}>
      {shown.map((g, i) => (
        <table key={g.title ?? i} className="w-full border-collapse text-sm self-start">
          {g.title && (
            <caption className="pb-2 text-start text-xs font-semibold uppercase tracking-wide text-text-secondary">
              {g.title}
            </caption>
          )}
          <tbody>
            {g.rows.map((r) => (
              <tr key={r.label} className="border-b border-border last:border-b-0">
                <th
                  scope="row"
                  className={cn('w-2/5 pe-4 text-start align-top font-normal text-text-secondary', dense ? 'py-1.5' : 'py-2.5')}
                >
                  {r.label}
                </th>
                <td className={cn('align-top text-text-primary', dense ? 'py-1.5' : 'py-2.5')}>
                  {r.value}
                  {r.hint && <span className="mt-0.5 block text-xs text-text-secondary">{r.hint}</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ))}
    </div>
  );
}

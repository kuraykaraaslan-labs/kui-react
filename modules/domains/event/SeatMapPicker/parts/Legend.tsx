'use client';
import { cn } from '@/libs/utils/cn';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faWheelchair } from '@fortawesome/free-solid-svg-icons';
import { useSeatMapText } from '../messages';

export function Legend() {
  const { m } = useSeatMapText();
  const items = [
    { cls: 'bg-success-subtle border-success', label: m.available },
    { cls: 'bg-primary border-primary', label: m.selected },
    { cls: 'bg-warning-subtle border-warning', label: m.held },
    { cls: 'bg-surface-sunken border-border-strong opacity-60', label: m.sold },
  ];
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-text-secondary">
      {items.map(({ cls, label }) => (
        <div key={label} className="flex items-center gap-1.5">
          <div className={cn('h-3.5 w-3.5 rounded border', cls)} />
          <span>{label}</span>
        </div>
      ))}
      <div className="flex items-center gap-1.5">
        <div className="relative h-3.5 w-3.5 rounded border border-success bg-success-subtle">
          <FontAwesomeIcon icon={faWheelchair} className="absolute -top-1 -inset-e-1 h-[6px] w-[6px]" aria-hidden="true" />
        </div>
        <span>{m.accessible}</span>
      </div>
    </div>
  );
}

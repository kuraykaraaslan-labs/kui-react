'use client';
import { cn } from '@/libs/utils/cn';
import { sequentialFill } from '@/modules/ui/WorldMap/model';
import type { SiteTrafficMessages } from './messages';
import { HEAT_STEPS, TRAFFIC_SERIES_COLOR, heatGrid, type TrafficFormat } from './trafficReport';

type TrafficHeatmapProps = {
  /** 7 rows (Monday first) of 24 hourly page views. */
  hours: number[][];
  fmt: TrafficFormat;
  m: SiteTrafficMessages;
  className?: string;
};

/**
 * TrafficHeatmap — page views by weekday and hour as a plain table (server-renderable: the PHP port prints the same
 * markup): one row per weekday, one cell per hour, shaded in five classes of the busiest hour (`heatLevel`) with the
 * same one-hue ramp as the world map (`sequentialFill`), an hour with no views in the neutral fill. Each cell carries
 * its number for screen readers and in its title; a legend names the ends of the scale.
 */
export function TrafficHeatmap({ hours, fmt, m, className }: TrafficHeatmapProps) {
  const g = heatGrid(hours);
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[36rem] table-fixed border-separate border-spacing-[2px] text-[10px]">
          <caption className="sr-only">{m.hoursTitle}</caption>
          <thead>
            <tr>
              <th scope="col" className="w-10"><span className="sr-only">{m.weekday}</span></th>
              {Array.from({ length: 24 }, (_, h) => (
                <th key={h} scope="col" className="font-normal text-text-secondary">
                  <span className={cn(h % 3 ? 'sr-only' : '')}>{fmt.hour(h)}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {g.values.map((row, d) => (
              <tr key={d}>
                <th scope="row" className="pr-1 text-left font-normal text-text-secondary">
                  <abbr title={fmt.weekdays[d]} className="no-underline">{fmt.weekdaysShort[d]}</abbr>
                </th>
                {row.map((v, h) => (
                  <td
                    key={h}
                    title={`${fmt.weekdays[d]} ${fmt.hour(h)} · ${fmt.int(v)}`}
                    className="h-5 rounded-[3px] p-0"
                    style={{ background: sequentialFill(g.levels[d][h], HEAT_STEPS, TRAFFIC_SERIES_COLOR) }}
                  >
                    <span className="sr-only">{fmt.int(v)}</span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-secondary" aria-hidden="true">
        <span>{m.heatLess}</span>
        <span className="inline-flex gap-0.5">
          {Array.from({ length: HEAT_STEPS + 1 }, (_, i) => (
            <span key={i} className="inline-block h-2.5 w-5 rounded-sm" style={{ background: sequentialFill(i, HEAT_STEPS, TRAFFIC_SERIES_COLOR) }} />
          ))}
        </span>
        <span>{m.heatMore}</span>
        <span>· {m.hoursHint}</span>
      </div>
    </div>
  );
}

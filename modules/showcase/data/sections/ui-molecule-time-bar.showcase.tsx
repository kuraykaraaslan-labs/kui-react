'use client';
import { useState } from 'react';
import { TimeBar, TimeCurve, useTimeBar } from '@/modules/ui/TimeBar';
import type { ShowcaseComponent } from '../showcase.types';

/** Passengers on board, every hour of a day. */
const PASSENGERS = [40, 20, 10, 10, 30, 160, 620, 1480, 1720, 980, 720, 760, 840, 800, 820, 1040, 1460, 1880, 1640, 980, 620, 440, 280, 120];
const PACES = [{ label: 'Slow', rate: 5 }, { label: 'Normal', rate: 20 }, { label: 'Fast', rate: 60 }];
const passengers = (n: number) => `${n.toLocaleString('en')} passengers`;

function TimeBarDayDemo() {
  const time = useTimeBar({ start: 450, paces: PACES, defaultPace: 1 });
  return <TimeBar {...time.bar} values={PASSENGERS} valueEvery={60} formatValue={passengers} />;
}
function TimeBarRecordingDemo() {
  const time = useTimeBar({ to: 90, start: 12, paces: [{ label: '1×', rate: 1 }, { label: '4×', rate: 4 }] });
  const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  return <TimeBar {...time.bar} tickEvery={15} formatTime={clock} messages={{ label: 'Recording' }} />;
}
function TimeCurveDemo() {
  const [value, setValue] = useState(1020);
  return <TimeCurve value={value} onChange={setValue} values={PASSENGERS} valueEvery={60} formatValue={passengers} label="Passengers through the day" className="w-full" />;
}

export function buildTimeBarData(): ShowcaseComponent[] {
  return [
    {
      id: 'time-bar',
      title: 'TimeBar',
      category: 'Molecule',
      abbr: 'Tm',
      description: 'Play, pause and move through a stretch of time: a simulated day, a recording, a history. The curve of a value over that time is the track of the slider. `useTimeBar` is the clock behind it, which a canvas or 3D scene can read in every frame with `timeAt`; `TimeCurve` is the curve and slider alone. It does not start by itself for visitors who asked for less motion.',
      filePath: 'modules/ui/TimeBar.tsx',
      since: '2026-12',
      relatedTo: ['range-slider', 'time-window-picker', 'time-series-chart'],
      sourceCode: `'use client';
import { TimeBar, timeAt, useTimeBar } from '@/modules/ui/TimeBar';

const time = useTimeBar({ start: 450, paces: [{ label: 'Normal', rate: 20 }, { label: 'Fast', rate: 60 }], autoPlay: true });

<TimeBar {...time.bar} values={passengersPerHour} valueEvery={60} formatValue={(n) => \`\${n} passengers\`} />

// In the frame of a canvas or a 3D scene, without a render of React:
draw(timeAt(time.clock, performance.now()));`,
      variants: [
        {
          title: 'A day with its curve',
          layout: 'stack' as const,
          preview: <TimeBarDayDemo />,
          code: `const time = useTimeBar({ start: 450, paces, defaultPace: 1 });\n<TimeBar {...time.bar} values={passengersPerHour} valueEvery={60} formatValue={passengers} />`,
        },
        {
          title: 'Another unit, no values (a recording in seconds)',
          layout: 'stack' as const,
          preview: <TimeBarRecordingDemo />,
          code: `const time = useTimeBar({ to: 90, start: 12, paces: [{ label: '1×', rate: 1 }, { label: '4×', rate: 4 }] });\n<TimeBar {...time.bar} tickEvery={15} formatTime={(s) => \`\${Math.floor(s / 60)}:\${String(Math.floor(s % 60)).padStart(2, '0')}\`} />`,
        },
        {
          title: 'TimeCurve: only the curve and its slider',
          layout: 'stack' as const,
          preview: <TimeCurveDemo />,
          code: `<TimeCurve value={value} onChange={setValue} values={passengersPerHour} valueEvery={60} formatValue={passengers} label="Passengers through the day" />`,
        },
        {
          title: 'Disabled',
          layout: 'stack' as const,
          preview: <TimeBar value={600} onChange={() => {}} playing={false} onPlayingChange={() => {}} values={PASSENGERS} valueEvery={60} disabled />,
          code: `<TimeBar value={600} onChange={setValue} playing={false} onPlayingChange={setPlaying} values={passengersPerHour} valueEvery={60} disabled />`,
        },
      ],
    },
  ];
}

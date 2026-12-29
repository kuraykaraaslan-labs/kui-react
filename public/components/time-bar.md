# TimeBar

- **id:** `time-bar`
- **layer:** ui
- **category:** Molecule
- **filePath:** `modules/ui/TimeBar.tsx`
- **status:** stable
- **since:** 2026-12

Play, pause and move through a stretch of time: a simulated day, a recording, a history. The curve of a value over that time is the track of the slider. `useTimeBar` is the clock behind it, which a canvas or 3D scene can read in every frame with `timeAt`; `TimeCurve` is the curve and slider alone. It does not start by itself for visitors who asked for less motion.

## Variants

### A day with its curve

```tsx
const time = useTimeBar({ start: 450, paces, defaultPace: 1 });
<TimeBar {...time.bar} values={passengersPerHour} valueEvery={60} formatValue={passengers} />
```

### Another unit, no values (a recording in seconds)

```tsx
const time = useTimeBar({ to: 90, start: 12, paces: [{ label: '1×', rate: 1 }, { label: '4×', rate: 4 }] });
<TimeBar {...time.bar} tickEvery={15} formatTime={(s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`} />
```

### TimeCurve: only the curve and its slider

```tsx
<TimeCurve value={value} onChange={setValue} values={passengersPerHour} valueEvery={60} formatValue={passengers} label="Passengers through the day" />
```

### Disabled

```tsx
<TimeBar value={600} onChange={setValue} playing={false} onPlayingChange={setPlaying} values={passengersPerHour} valueEvery={60} disabled />
```

## Full source

```tsx
'use client';
import { TimeBar, timeAt, useTimeBar } from '@/modules/ui/TimeBar';

const time = useTimeBar({ start: 450, paces: [{ label: 'Normal', rate: 20 }, { label: 'Fast', rate: 60 }], autoPlay: true });

<TimeBar {...time.bar} values={passengersPerHour} valueEvery={60} formatValue={(n) => `${n} passengers`} />

// In the frame of a canvas or a 3D scene, without a render of React:
draw(timeAt(time.clock, performance.now()));
```

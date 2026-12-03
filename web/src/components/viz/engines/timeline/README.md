# timeline engine

Intervals and events on a number line: one bar per item with a label column, a right-hand note column,
a sweep line, dashed markers (e.g. `last_finish`), a row of event ticks (▲ start / ▼ end, stacked in
processing order at equal times so tie rules are visible), a result band row (merged blocks, coverage),
chip panels (active set), counters and a legend. For scheduling, sweep line, coverage, difference arrays
over coordinates, sorting by keys.

## Components

| Component | Use |
| --- | --- |
| `TimelineEngine.svelte` | interactive: `demo`, `lang`, `input?`, `readonly?`, `noteWidth?` |
| `TimelineFrame.svelte` | static step, **no `client:`**: `demo`, `lang`, `step` (index, negative from the end, or `'last'`; default `-1`), `input`, `bare`, `noteWidth?` |
| `TimelineView.svelte` | draws one `TlFrame` (`frame`, `lang`, `noteWidth?`); the axis follows the container width (460 px default on the server) |

**In MDX use `TimelineFrame`** (or the engine), not `TimelineView`. `TimelineView` is the bare drawing: it does
render without `client:` (server-side, at the 460 px default axis; checked with an `.astro` and an `.mdx` page),
but it has no figure border and no caption, and the axis cannot follow the column width without JS. A page
that wants one hand-built frame writes a tiny `EngineDemo` whose `run` yields that frame (as
`exchangeDemo` in `viz/scheduling-exchange-arguments/figures.ts` does) and shows it with `TimelineFrame`.
| `TimelineDemo.svelte` | `name` + `lang` wrapper over `demos/index.ts` |

## Frame model (`types.ts`)

```ts
interface TlFrame {
  title?: string;
  items: { id; from; to; mark?; note?; noteMark?; underline? }[];
  closed?: boolean;                 // labels [a,b] instead of [a,b)
  domain?: [number, number];        // default: fit everything
  sweep?: { at; label; mark? } | null;
  markers?: { at; label; mark? }[];
  events?: { at; kind: 'start' | 'end'; item?; mark? }[]; eventsTitle?: string;
  bands?: { from; to; label?; mark? }[]; bandsTitle?: string;
  noteTitle?: string; noteWidth?: number | 'auto'; // note column: default 34 (10 without notes); 'auto' fits the text
  panels?: Panel[]; stats?: Stat[]; legend?: LegendItem[];
}
```

Helpers: `domainOf`, `tickStep`, `eventStacks`. Interval input helpers in `demos/intervals.ts`
(`parseIntervals(raw, closed)`, `formatIntervals`, `randomIntervals`, `nameOf`).

## Writing a demo

```ts
import type { EngineDemo } from '~/components/viz/kit/stepper/demo';
import { tlErrors } from '~/components/viz/engines/timeline/labels';
import type { TlFrame } from '~/components/viz/engines/timeline/types';
import { formatIntervals, nameOf, parseIntervals, randomIntervals, type Interval } from '~/components/viz/engines/timeline/demos/intervals';

export const coverDemo: EngineDemo<Interval[], TlFrame> = {
  id: 'cover', code: 'covered += max(0, b - max(a, reach)); reach = max(reach, b);', errors: tlErrors,
  messages: { en: { s: 'Covered so far: {c}.' }, vi: { s: 'Đã phủ: {c}.' } },
  fields: [{ key: 'v', label: { en: 'Intervals', vi: 'Các đoạn' } }],
  example: [[1, 4], [2, 6], [8, 9]], random: (r) => randomIntervals(r),
  format: (v) => ({ v: formatIntervals(v) }), parse: (raw) => parseIntervals(raw.v),
  *run(v) {
    const s = [...v].sort((x, y) => x[0] - y[0]);
    let reach = -Infinity, c = 0;
    for (let k = 0; k < s.length; k++) {
      c += Math.max(0, s[k][1] - Math.max(s[k][0], reach)); reach = Math.max(reach, s[k][1]);
      yield { line: 1, msg: 's', vars: { c }, state: {
        items: s.map(([a, b], i) => ({ id: nameOf(i), from: a, to: b, mark: i === k ? 'active' : i < k ? 'visited' : undefined })),
        sweep: { at: s[k][0], label: `t = ${s[k][0]}` }, markers: [{ at: reach, label: `reach = ${reach}` }] } };
    }
  },
};
```

Wrap it like the array-pointers README shows (`<TimelineEngine demo={coverDemo} {lang} />`).

## Demos (`demos/`)

`max-overlap` (events sorted with end-before-start at equal times, active-set chips, best moment marker),
`scheduling` (earliest finish first, `last_finish` marker, ✓/✗ notes, exhaustive optimum in tests),
`merge` (closed intervals, merged blocks in the band row, last block still growing in purple).

## Do / don't

- Do state the endpoint convention: half-open by default, `closed: true` for `[a, b]`.
- Do emit events in the order the code processes them; the tick stacking shows ties.
- Do keep ≤ 10 items and coordinates ≤ ~30 so bars stay readable at 390 px.
- Don't encode meaning in bar length alone: put the decisive value in `note` or a marker label.
- Don't reuse `sorting/SortingViz.svelte`'s private timeline; it is a bespoke visualizer.

Shell: `kit/stepper/DemoPlayer.svelte` (field editor, Run / Random / Example, share link `#<id>=<field1>~...~<step>`) and `kit/stepper/DemoFigure.svelte` (static frame). Chip panels and counters are `kit/Chips.svelte` / `kit/Stats.svelte`.

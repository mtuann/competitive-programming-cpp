# array-pointers engine

Aligned rows of cells (array, prefix, diff, a pattern shifted under a text, a stack or deque strip) with
named pointers, stacked range brackets, curved arrows, per-cell marks, chip panels, counters and a legend.
Used for two pointers, sliding windows, monotonic stack/deque, prefix/difference arrays, KMP, Z-function,
binary search.

## Components

| Component | Use |
| --- | --- |
| `ArrayPointersEngine.svelte` | interactive: `demo`, `lang`, optional `input`, `readonly` |
| `ArrayPointersFrame.svelte` | static figure of one step, **no `client:`**: `demo`, `lang`, `step` (negative = from the end, default `-1`), `input`, `bare` |
| `ArrayPointersView.svelte` | draws one `ApFrame` (`frame`, `lang`); usable directly in MDX for a hand-written figure |
| `ArrayPointersDemo.svelte` | `name` + `lang` wrapper over the registry in `demos/index.ts` (serializable props for `client:visible`) |

## Frame model (`types.ts`)

```ts
interface ApFrame { rows: ApRow[]; stats?: Stat[]; panels?: Panel[]; legend?: LegendItem[] }
interface ApRow {
  title?: string; values: (string | number)[];
  marks?: Record<number, Mark>;          // per cell
  subs?: (string | number | undefined)[]; // second line inside a cell (e.g. "#3")
  pointers?: { at; label; mark? }[];      // drawn under the cells; same cell -> stacked
  brackets?: { from; to; label?; mark? }[]; // inclusive, above the cells; overlaps stack up
  arcs?: { from; to; label?; mark? }[];   // curved arrow above the row
  offset?: number;                        // shift right by columns (pattern under text[i..])
  indexBase?: number | null;              // default 0, null hides indices
  empty?: string;                         // dashed placeholder when values is empty
}
```

All rows share one column grid, so `offset` lines a row up with another. Helpers: `markRange`, `markAll`.

## Writing a demo (a page's whole visualizer)

```ts
// my-topic/prefix-max.ts
import type { EngineDemo } from '~/components/viz/kit/stepper/demo';
import { parseIntList, randInt } from '~/components/viz/kit/stepper/demo';
import { apErrors } from '~/components/viz/engines/array-pointers/labels';
import type { ApFrame } from '~/components/viz/engines/array-pointers/types';

const CODE = `for (int i = 0; i < n; ++i)\n    best[i] = max(i ? best[i - 1] : a[i], a[i]);`;
export const prefixMaxDemo: EngineDemo<number[], ApFrame> = {
  id: 'prefix-max', code: CODE, errors: apErrors,
  messages: { en: { step: 'best[{i}] = {v}.' }, vi: { step: 'best[{i}] = {v}.' } },
  fields: [{ key: 'a', label: { en: 'Array', vi: 'Mảng' } }],
  example: [3, 1, 4, 1, 5], random: (r) => Array.from({ length: 8 }, () => randInt(r, 0, 9)),
  format: (a) => ({ a: a.join(' ') }), parse: (raw) => parseIntList(raw.a, { min: -99, max: 99, maxCount: 16 }),
  *run(a) {
    const best: number[] = [];
    for (let i = 0; i < a.length; i++) {
      best.push(Math.max(best[i - 1] ?? a[i], a[i]));
      yield { line: 2, msg: 'step', vars: { i, v: best[i] }, state: { rows: [
        { title: 'a', values: a, marks: { [i]: 'active' }, pointers: [{ at: i, label: 'i' }] },
        { title: 'best', values: best, marks: { [i]: 'done' } } ] } };
    }
  },
};
```

```svelte
<!-- PrefixMaxViz.svelte: 5 lines, then <PrefixMaxViz client:visible lang="vi" /> in MDX -->
<script lang="ts">
  import ArrayPointersEngine from '~/components/viz/engines/array-pointers/ArrayPointersEngine.svelte';
  import { prefixMaxDemo } from './prefix-max';
  let { lang = 'en' } = $props();
</script>
<ArrayPointersEngine demo={prefixMaxDemo} {lang} />
```

Static figure: `<ArrayPointersFrame demo={prefixMaxDemo} step={3} lang="vi" />` (import the demo in MDX).
Tests: `checkDemoContract(expect, prefixMaxDemo)` plus a brute-force comparison of the final frame.

## Demos (`demos/`)

`next-greater` (monotonic stack, arrows to the answer), `sliding-min` (deque strip, output row aligned
under each window end via `offset`). Code panels come from `templates/` via `?raw` + `extractBlock`,
except `next-greater`, whose snippet is written in the demo (the template solves the mirrored
nearest-smaller problem). The KMP prefix function and Z-function demos that used to live here moved to the
`strings` engine (`engines/strings/`: prefix, kmp, z, z-compare), which the KMP and Z-Function pages use.

## Do / don't

- Do snapshot: build new arrays for every frame (`[...a]`), never yield a live array.
- Do put text that depends on the language in frames via `run(input, lang)`; numbers go in `vars`/`args`.
- Do keep ≤ 16 cells and ≤ ~4 marks per frame; one idea per step; 8–80 steps for the example.
- Do use `{\w+}` placeholders only; bracketed names (`a[i]`) are for `vars` display, use `ai` in `args`.
- Don't hand-pick colours: marks only (`active`, `visited`, `done`, `candidate`, `bad`, `muted`, `range`).
- Don't pass functions as props to a `client:` component: wrap the engine in a tiny `.svelte` file.
- Don't use long row titles: they widen the SVG and shrink cells on phones (keep them under ~35 chars).

Shell: `kit/stepper/DemoPlayer.svelte` (field editor, Run / Random / Example, share link `#<id>=<field1>~...~<step>`) and `kit/stepper/DemoFigure.svelte` (static frame). Chip panels and counters are `kit/Chips.svelte` / `kit/Stats.svelte`.

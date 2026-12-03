# dp-table engine

Fill a 1D or 2D DP table step by step: the cell being computed (amber), the cells it reads (blue) with
arrows and short labels, the option the max/min picked (green arrow), and an optional walk-back phase
that marks the answer path (green cells + arrows). A page writes only a generator; the engine draws it.

Shared pieces live in `../../kit/stepper/` (player with share link, static figure frame, `lineFinder`,
`extractBlock`, `dedent`, `missingMessages`). Colours come from `kit/marks.ts` via the `cpv-*` classes.

## Files

| File | What |
| --- | --- |
| `dp-table.ts` | `DpTableState`, `DpRead`, `DpArrow`, `cellMarks`, `arrowsOf`, `emptyTable`, `copyTable`, `marksUsed` |
| `DpTableView.svelte` | draws one state (pure SVG, renders server-side) |
| `DpTable.svelte` | interactive player: code panel, variables, keyboard, share link, legend |
| `DpTableFigure.svelte` | one chosen step (or a hand-built `state`) as a static figure, no `client:` needed; `at` (or `step`) = index, negative from the end, or `'last'` (default: last); `legend` (items or `false`), `caption`, `cellWidth` |
| `labels.ts` | EN/VI legend texts |
| `demos.ts`, `DpTableDemo.svelte` | knapsack (2D + walk-back), LCS (+ reconstruction), coin change (1D); `DpTableDemo` takes `demo`, `lang`, `hashKey`, and optional `legend` / `note` overrides |

## State

```ts
interface DpTableState {
  cells: (string | number | null)[][]; // null = not computed yet (dashed); a 1D table is one row
  rowHeaders?; colHeaders?; corner?: string; title?: string;
  active?: [r, c];                      // amber
  reads?: { at: [r, c]; label?: string; mark?: Mark; chosen?: boolean; arrowMark?: Mark }[]; // blue + arrow to active
  arrows?: { from; to; label?; mark? }[]; // explicit arrows (replace the automatic ones), e.g. walk-back
  path?: [r, c][];                      // green: answer / reconstruction path
  bad?: [r, c][]; muted?: [r, c][]; focusRow?: number; focusCol?: number; marks?: Record<'r,c', Mark>;
}
```

Arrow colour of a read: `arrowMark` if given, else `done` when `chosen`, else the read's `mark` (`visited`);
the cell keeps `mark`. Use `arrowMark` when the arrow should say something the cell colour does not (e.g. a blue
cell whose option was rejected: `arrowMark: 'bad'`). Arrow heads exist for visited, done, bad, active and
candidate; other marks get a blue head.

Legend: `DpTable`, `DpTableDemo` and `DpTableFigure` take `legend` (bare marks get the engine texts from
`labels.ts`, `{ mark, label }` items replace them); by default it lists the marks the steps use.

Arrow geometry: straight border-to-border; two cells in one row that are not neighbours get an arc
under the row. Labels are badges on the top edge of the source cell (keep them ≤ 6 characters).

## Writing a generator (example: grid paths, dp[i][j] = dp[i-1][j] + dp[i][j-1])

```ts
import type { Messages, Step } from '~/components/viz/kit/types';
import { lineFinder } from '~/components/viz/kit/stepper/code';
import { copyTable, emptyTable, type DpTableState } from '~/components/viz/engines/dp-table/dp-table';

export const messages: Messages = {
  en: { cell: 'dp[{i}][{j}] = {up} + {left} = {v}' },
  vi: { cell: 'dp[{i}][{j}] = {up} + {left} = {v}' },
};
export function* gridPaths(n: number, m: number, code: string): Generator<Step<DpTableState>> {
  const line = lineFinder(code);                 // throws in tests if the template changes
  const dp = emptyTable(n, m) as number[][];
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const up = i ? dp[i - 1][j] : 0, left = j ? dp[i][j - 1] : 0;
      dp[i][j] = i || j ? up + left : 1;
      const reads = [...(i ? [{ at: [i - 1, j] as const }] : []), ...(j ? [{ at: [i, j - 1] as const }] : [])];
      yield { state: { cells: copyTable(dp), active: [i, j], reads }, line: line('dp[i][j] ='),
              msg: 'cell', vars: { i, j, 'dp[i][j]': dp[i][j] }, args: { up, left, v: dp[i][j] } };
    }
}
```

Page (MDX):

```mdx
import DpTable from '~/components/viz/engines/dp-table/DpTable.svelte';
import DpTableFigure from '~/components/viz/engines/dp-table/DpTableFigure.svelte';
export const steps = collect(gridPaths(3, 4, code));
<DpTable client:visible {steps} {code} {messages} lang="en" hashKey="grid" />
<DpTableFigure steps={steps} at={-1} messages={messages} lang="en" />   {/* static, no JS */}
```

Steps passed from MDX are serialised into the page; keep them small (≤ 80 steps). For user input
(Random / Example / own values) write a small Svelte wrapper like `DpTableDemo.svelte` that builds the
steps itself and passes `controls`, `hashInput` and `onhashinput`.

## Do / don't

- Do snapshot: `copyTable(...)` in every step. Never yield a shared array.
- Do keep tables ≤ 7 × 8 at the default example (390 px phones scale the SVG down).
- Do use `chosen: true` for the option the max/min picked; keep `done` cells for the answer path.
- Do find code lines with `lineFinder(code)(needle)`; test that every message key exists (`missingMessages`).
- Don't colour every computed cell: computed = neutral with its value, not computed = dashed empty.
- Don't put long text in arrow labels or row headers; put it in the step message.
- Don't use more than ~4 marks in one step.

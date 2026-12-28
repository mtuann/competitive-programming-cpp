# Visualizer design guide

Every interactive visualizer on the site follows the same model, look, and behavior, so a student who
has used one already knows how to use the next. Two to read before starting a new one: `fenwick/`
(`FenwickOpsViz.svelte` + `fenwick-ops.ts`: an engine demo, played by `DemoPlayer`) and `recursion-backtracking/`
(`QueensTreeViz.svelte` + `queens-tree.ts`: own controls around an engine, played by `StepPlayer`).

## Goals

1. **Teach one idea per step.** Each step changes one thing and says, in one plain sentence, *why*.
   A beginner should be able to follow it with the sound off and the text hidden, just from the colors.
2. **Show the real code.** The code panel is loaded from the repository template with `?raw`, never a copy.
   The highlighted line is the line that is really executing.
3. **Beautiful by default.** Use the kit primitives and the mark palette; no hand-picked colors, no
   ad-hoc fonts. It must look right in dark and light mode and at phone width (360 px).
4. **Let the reader play.** Example input from the article first, a "Random" button, a small free-form
   input with validation, and a shareable link to the current step.

## Engines first

Before writing a bespoke visualizer, check whether an engine already draws your algorithm. An engine owns the
drawing and the player; a page only writes a **definition** (example input, messages, a step generator).
All engines are on the authoring page [Visualizer Gallery](/docs/authoring/viz-gallery/).

| Engine (`engines/<name>/`) | Draws | A page writes |
| --- | --- | --- |
| `dp-table` | 1D/2D DP tables, reads, arrows, walk-back | a generator of `DpTableState` steps |
| `recursion-tree` | call tree + call stack (+ memo strip), pruning | a generator driving `CallTree` |
| `bits` | masks as bit columns, results, extra cells | a generator of `BitsState` steps |
| `graph-algo` | graph + panels (queue, pq, DSU forest, tables) | a `GraphAlgoDef` |
| `tree-ops` | rooted tree + jump arrows + panels | a `TreeOpsDef` |
| `array-pointers` | aligned rows, pointers, brackets, arcs, chips | an `EngineDemo<I, ApFrame>` |
| `timeline` | intervals on a line, sweep, events | an `EngineDemo<I, TlFrame>` |
| `geometry` | 2D plane (points, segments, polygons, half-planes) | an `EngineDemo<I, GeoFrame>` |
| `segment-tree` | node tree over an array strip (interval, value, lazy tag), recursive or iterative 2n layout, accumulator + call stack | an `EngineDemo<I, StFrame>` (draw with `SegCanvas`) |
| `strings` | text + sliding pattern (shift), aligned `pi` / `z` / hash rows, window / Z-box `[l, r)`, border brackets, fall-back arcs, trie | an `EngineDemo<I, StrFrame>` |

### How a page adds an engine

1. **Definition** in `viz/<topic>/<name>.ts`: code panel cut from the repository file with `extractBlock`
   (`?raw` import), `messages` in `en` and `vi`, and the generator. Find lines with `lineFinder` / `lineTable`.
2. **Tiny wrapper** `viz/<topic>/<Name>Viz.svelte` (functions cannot cross Astro's `client:` boundary), e.g.

   ```svelte
   <script lang="ts">
     import RecursionTree from '../engines/recursion-tree/RecursionTree.svelte';
     import { collect, type Lang } from '../kit/types';
     import { CODE, messages, mySearch } from './my-search';
     let { lang = 'en' }: { lang?: Lang } = $props();
     const steps = $derived(collect(mySearch(4, lang)));
   </script>
   <RecursionTree {steps} code={CODE} {messages} {lang} hashKey="my-search" />
   ```

   For graph-algo / tree-ops: `<GraphAlgoViz def={myDef} {lang} />`; for field-based engines:
   `<ArrayPointersEngine demo={myDemo} {lang} />`.
3. **MDX:** the player hydrated with `client:visible` (`<MySearchViz client:visible lang="vi" />`), and,
   where a still picture helps, the engine's static frame **without** `client:` (`DpTableFigure`,
   `RecursionTreeFigure`, `BitsFigure`, `GraphAlgoFrame`, `TreeOpsFrame`, `ArrayPointersFrame`,
   `TimelineFrame`, `GeometryFrame`, `SegTreeFrame`, `StringsFrame`); it renders as plain SVG with no JavaScript.
   Pick the step with `step` (`*Frame`) or `at` (`DpTableFigure`, `RecursionTreeFigure`, `BitsFigure`, which
   also accept `step`): a 0-based index, a negative index from the end (`-1` = last) or `"last"`.
4. **Test** `viz/<topic>/<name>.test.ts`: answer vs brute force, `missingMessages(steps, messages)` empty,
   step count in bounds (field-based demos: `checkDemoContract(expect, demo)` from `kit/stepper/demo-contract`).

A worked example: `viz/recursion-backtracking/queens-tree.ts` + `QueensTreeViz.svelte` on the Recursion And
Backtracking page.

## The shell: `kit/stepper/`

One player shell for every engine (and for new bespoke visualizers):

| File | What |
| --- | --- |
| `StepPlayer.svelte` | `kit/Player` + locale, share link restored on mount and on `hashchange`, copy-link button (in the transport row). Props: `steps`, `code`, `messages` (both locales), `lang`, `hashKey`, `hashInput` (string, or parts), `onhashinput(input, parts)`, `initialIndex`, `visual` snippet, `controls` snippet, `readonly`, `onindex` |
| `DemoPlayer.svelte` | StepPlayer + a field-based input editor for an `EngineDemo` (one text box per field, Run / Random / Example, validation errors); `extraControls` snippet, `readonly` |
| `Figure.svelte` | the static frame (border, drawing, optional legend, caption); no `client:` |
| `DemoFigure.svelte` | Figure for one step of an `EngineDemo` |
| `hash.ts` | share links `#<key>=<input>~<step>`; parts joined by `~` (`#<id>=<f1>~<f2>~<step>`); `decodeText` (never throws) and `shareUrl` for a player that is not a StepPlayer yet |
| `code.ts` | `extractBlock(template, start)` (to the matching brace) or `(template, start, end, inclusive?)`, `lineOf`, `lineFinder`, `lineTable`, `dedent`, `missingMessages` |
| `rng.ts` | `seeded(seed)` (the one PRNG), `randInt` |
| `figure.ts` | `pickStep(steps, at)` (`at`: index, negative from the end, or `'last'`; type `StepAt`), `stepCaption`, `legendFor`, `normaliseLegend` |
| `demo.ts`, `demo-contract.ts` | the `EngineDemo` contract, parsing helpers, vitest contract checks (`checkDemoContract` also fails on a placeholder left in a message, `{x}` or bracketed `{z[i]}`; regex `LEFTOVER`) |

Also in `kit/`: `Panels.svelte` (+ `panels.ts`: queue / stack / pq / array / table / forest / chips / text),
`Chips.svelte`, `Stats.svelte`, `layout.ts` (`layoutTree`, `layoutTreeSized`, `circleLayout`,
`layeredLayout`, `edgeBends`), `arrows.ts` (`arcPath`, `arrowId`, `arrowUrl`) + `ArrowMarkers.svelte`. The kit Player respects `prefers-reduced-motion` (no smooth scrolling;
theme.css shortens transitions).

## Folder layout (bespoke visualizer)

```
viz/<name>/
  <name>.ts          model: pure TypeScript, no Svelte, no DOM
  <name>.test.ts     vitest: algorithm correctness vs brute force + code-line lookups
  <Name>Viz.svelte   renderer: controls + visual snippet inside <Player>
```

Imports use relative paths (`../kit/...`) or the `~/` alias. Templates are imported as
`import template from '../../../../../templates/<area>/<file>.cpp?raw';`.

## Model (`<name>.ts`)

- The algorithm is a **generator** yielding `Step<S>` (`kit/types.ts`): `{ state, line, msg, vars, args }`.
  - `state` is a **snapshot** (copy arrays!) holding everything the renderer needs.
  - `line` is the 1-based line in the code shown in the panel. Find it with a `lineOf(code, needle)`
    helper on a distinctive substring, never hard-coded numbers, so template edits do not break it.
  - `msg` is a key into `messages`; `vars` appear in the Variables panel and in the message as `{name}`;
    `args` appear only in the message.
- `messages: Messages` has `en` and `vi` tables with identical keys. Vietnamese must be natural and use
  the terms in `web/src/i18n/glossary.yml` (e.g. "cây phân đoạn", "đỉnh", "cạnh", "luồng").
  Write messages for a student: "mid = 5: a[5] = 9 ≥ 7, so the answer is at 5 or to its left."
- Placeholders are `{\w+}` only: pass `args` with plain names (`tinv`), keep bracketed names (`tin[v]`) for `vars`.
  `format` never fills `{z[i]}`; `checkDemoContract` reports it as a leftover placeholder.
- If the code panel shows a line that is not in the template (e.g. a scan loop the template lacks), mark it with a comment in the panel and say so in the article.
- Keep steps between ~8 and ~80 for the default example. Merge trivial steps; never emit 500 steps.
- Pure helpers for the code panel: `extractBlock` from `kit/stepper/code.ts` cuts only the relevant
  function/struct from the template so the panel is short.

## Renderer (`<Name>Viz.svelte`)

```svelte
<Player {steps} {code} messages={messages[lang]} {labels} initialIndex={startIndex} onindex={(k) => (currentIndex = k)}>
  {#snippet controls()} ... {/snippet}
  {#snippet visual(s: MyState)} ... {/snippet}
</Player>
```

- Props: `let { lang = 'en' }: { lang?: Lang } = $props();` — pages render `<XViz client:visible lang={LANG} />`.
- `labels = playerLabels[lang]` gives shared button texts (`random`, `example`, `apply`, `share`, `copied`,
  `input`, `invalidInput`). Put visualizer-specific UI text in a local `{ en, vi }` object.
- Controls use the global classes from `src/styles/theme.css`: `cpv-field` (with `narrow` / `grow`),
  `cpv-buttons`. Do not restyle them locally.
- Layout of the visual: wrap several primitives in `<div class="cpv-stack">` (vertical) or
  `<div class="cpv-row">` (side by side, wraps on phones).
- Shareable link: use `kit/stepper/StepPlayer.svelte` (`hashKey`, `hashInput`, `onhashinput`) instead of
  writing hash code; validate everything read from the hash.
- Input limits: keep inputs small enough to read (arrays ≤ 16, graphs ≤ 10 nodes, trees ≤ 15 nodes,
  strings ≤ 16 chars with a text ≤ 20 for pattern demos (strings engine; give wide rows `minScale`),
  matrices ≤ 5×6, DP tables ≤ 7×8). Reject bad input, never throw: `aria-invalid` on the field and
  `kit/FieldError.svelte` for the message (a screen reader says it), joined by `aria-describedby`; the file's header shows how.

## Drawing: kit primitives first

| Primitive | Use for |
| --- | --- |
| `kit/ArrayStrip.svelte` | arrays, strings, DP rows: `values` (`null` = not computed yet, a dashed empty cell), `marks`, `indexBase`, `pointers` (lo/mid/hi, l/r; optional `mark`), `bracket` / `brackets` (stacked), `arcs` (curved arrows), `box` (`{ from, to, label?, mark? }`: shaded window / Z-box behind the cells, default mark `range`; a label goes on a bracket above), `offset` (shift right), `empty` (text when no values), `subs`, `title`, `minScale`, `caption` |
| `kit/TreeView.svelte` | rooted trees and tries: tidy layout, `sub` line, `badge` (lazy tags), `edgeMark`, `edgeLabel`, per-node `width`, dashed `extraEdges` with arrow heads in the mark color, `directed` (`'down'` / `'up'` = child → parent, DSU), `slotGap`, `levelHeight`, `minScale`, `caption` |
| `kit/GraphView.svelte` | graphs: nodes in [0,1]² (`kit/layout.ts`: `circleLayout`, `layeredLayout`), `directed`, edge `label` (weight, flow/cap), `bend`, or `autoBend` (layout `edgeBends`: split antiparallel pairs, curve around nodes), `minScale` |
| `kit/Matrix.svelte` | tables: DP tables, Gaussian elimination, profile masks: `rowHeaders`, `colHeaders`, cell/row/col marks, `separatorBefore`, `overlay` snippet (gets `MatrixGeometry`: `x(c)`, `y(r)`, cell size), `minScale`, `caption` |
| `kit/Panels.svelte` | side panels of an engine (queue, stack, pq, array, table, forest, chips, text) |
| `kit/Legend.svelte` | always put one under the visual listing the marks it uses |

On a phone these pictures never shrink below 0.85 of their drawn size (`kit/fit.ts`): a wider one scrolls sideways inside
its figure, never the page. `minScale` raises or lowers that floor; `0` turns it off (the parent then scrolls).
In a bespoke SVG use `style={svgFit(width)}` inside a `cpv-scroll` box, and text of 12 px or more.

`minScale` (e.g. `0.8`): below that scale the drawing scrolls sideways instead of shrinking, so 11+ cells
stay readable at 390 px. `caption`: HTML text under the drawing (wraps; never clipped like an SVG title).
Arrow heads: `markerUnits="userSpaceOnUse"`, 10 units long, and the path stops 10 units before the target
(`HEAD = 10`), so the tip lands on the border; one `<marker>` per mark (`markStroke` in `kit/marks.ts`).
Don't hand-write the markers: put `<ArrowMarkers uid={uid} prefix="my" />` inside the SVG (`uid` =
`$props.id()` of your component, so ids are unique and hydration-safe; `marks`, `size`, `refX` optional) and
point paths at it with `marker-end={arrowUrl(uid, mark, 'my')}`. For a curved "i points at j" arrow over a row
use `arcPath(xa, xb, baseY, lift, head)` (returns `d` and a label position), as ArrayStrip does.

Only draw custom SVG when no primitive fits; then use the global classes `cpv-svg`, `cpv-shape`,
`cpv-text`, `cpv-sub`, `cpv-title`, `cpv-edge`, `cpv-edge-label(-bg)`, `cpv-pointer`, `cpv-bracket` and
`data-mark` on a `<g>` so the colors stay consistent; inside a `data-mark` element, `var(--cp-mark-color)`
is that mark's color (theme.css, both themes) for strokes, arrow heads and shapes, and `var(--cp-mark-ink)` the
same hue for TEXT (pointer labels, notes): the fills fall under 4.5:1 as text (amber on light), the inks do not.
Outside a `data-mark` element use the `--cp-mark-<mark>-ink` tokens for text. A wrapper that scrolls sideways
(`<div class="cpv-scroll" use:scrollRegion>`, `kit/scroll-region.ts`) becomes a named tab stop only while it
overflows. Kit changes must stay
backward compatible (new props optional, defaults render as before).

## Color meaning (`kit/marks.ts`) — use consistently

| Mark | Meaning | Examples |
| --- | --- | --- |
| `active` (amber) | the thing being processed in this step | current node, `mid`, current cell |
| `visited` (blue) | already processed / on the current path | BFS visited, Fenwick path |
| `done` (green) | final, part of the answer | finished DP cell, answer, saturated-and-settled |
| `candidate` (purple) | waiting / in the queue / suffix link target | BFS queue, stack, frontier |
| `bad` (red) | rejected, conflict, fails the check | pivot zero, bridge found, mismatch |
| `muted` | out of play | discarded half in binary search |
| `range` | the interval currently in focus | `[lo, hi]`, window `[l, r]` |

Unmarked = neutral. Do not use more than ~4 marks at once.

## Tests (`<name>.test.ts`)

- The generator's final answer equals a brute force on several seeded random inputs.
- Every `lineOf` needle exists in the template (so the code panel stays in sync).
- `en` and `vi` message tables have the same keys, and every `msg` emitted is a key.
- Step count for the default example is within bounds.

Run: `npx vitest run src/components/viz/<name>` and `npx svelte-check --threshold error`.

## Review checklist

- [ ] Dark and light screenshots look clean at 1200 px and 390 px wide; nothing overlaps or is clipped.
- [ ] Every step's message reads well in English and Vietnamese.
- [ ] Highlighted code line matches what the picture shows.
- [ ] Keyboard: ← → Space Home End work, also after a click on a button (Player handles this; don't steal keys in inputs).
- [ ] A bespoke `<Player>` with share links passes `shareKey`, so that an opened link scrolls to it (`StepPlayer` does it).
- [ ] Random input never produces an error or a degenerate picture.
- [ ] No console errors.

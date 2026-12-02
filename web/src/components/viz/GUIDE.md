# Visualizer design guide

Every interactive visualizer on the site follows the same model, look, and behaviour, so a student who
has used one already knows how to use the next. The Fenwick tree visualizer (`fenwick/`) is the reference
implementation: read it before starting a new one.

## Goals

1. **Teach one idea per step.** Each step changes one thing and says, in one plain sentence, *why*.
   A beginner should be able to follow it with the sound off and the text hidden, just from the colours.
2. **Show the real code.** The code panel is loaded from the repository template with `?raw`, never a copy.
   The highlighted line is the line that is really executing.
3. **Beautiful by default.** Use the kit primitives and the mark palette; no hand-picked colours, no
   ad-hoc fonts. It must look right in dark and light mode and at phone width (360 px).
4. **Let the reader play.** Example input from the article first, a "Random" button, a small free-form
   input with validation, and a shareable link to the current step.

## Folder layout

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
- If the code panel shows a line that is not in the template (e.g. a scan loop the template lacks), mark it with a comment in the panel and say so in the article.
- Keep steps between ~8 and ~80 for the default example. Merge trivial steps; never emit 500 steps.
- Pure helpers for the code panel: extract only the relevant function/struct from the template
  (like `extractStruct` in `fenwick.ts`) so the panel is short.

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
  `cpv-buttons`, `cpv-error`. Do not restyle them locally.
- Layout of the visual: wrap several primitives in `<div class="cpv-stack">` (vertical) or
  `<div class="cpv-row">` (side by side, wraps on phones).
- Shareable link: a `#<name>=` hash encoding the input and the step index (see Fenwick `encode`/`onMount`).
  Validate everything read from the hash.
- Input limits: keep inputs small enough to read (arrays ≤ 16, graphs ≤ 10 nodes, strings ≤ 12 chars,
  matrices ≤ 5×6). Reject bad input with `cpv-error` + `aria-invalid`, never throw.

## Drawing: kit primitives first

| Primitive | Use for |
| --- | --- |
| `kit/ArrayStrip.svelte` | arrays, strings, DP rows: `values`, `marks`, `indexBase`, `pointers` (lo/mid/hi, l/r), `bracket`, `subs`, `title` |
| `kit/TreeView.svelte` | rooted trees and tries: tidy layout, `sub` line, `badge` (lazy tags), `edgeMark`, dashed `extraEdges` (suffix/failure links) |
| `kit/GraphView.svelte` | graphs: nodes in [0,1]² (`kit/layout.ts`: `circleLayout`, `layeredLayout`), `directed`, edge `label` (weight, flow/cap), `bend` for antiparallel pairs |
| `kit/Matrix.svelte` | tables: DP tables, Gaussian elimination, profile masks: `rowHeaders`, `colHeaders`, cell/row/col marks, `separatorBefore` |
| `kit/Legend.svelte` | always put one under the visual listing the marks it uses |

Only draw custom SVG when no primitive fits; then use the global classes `cpv-svg`, `cpv-shape`,
`cpv-text`, `cpv-sub`, `cpv-title`, `cpv-edge`, `cpv-edge-label(-bg)`, `cpv-pointer`, `cpv-bracket` and
`data-mark` on a `<g>` so the colours stay consistent. Do not edit files in `kit/`; if a primitive lacks
something, note it in your report.

## Colour meaning (`kit/marks.ts`) — use consistently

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
- [ ] Keyboard: ← → Space Home End work (Player handles this; don't steal keys in inputs).
- [ ] Random input never produces an error or a degenerate picture.
- [ ] No console errors.

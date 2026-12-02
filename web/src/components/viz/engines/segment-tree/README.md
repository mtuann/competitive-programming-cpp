# segment-tree engine

Draws a segment tree over its array: every node shows its value and interval (half-open `[l,r)` like the
repo templates, or closed `[l,r]`), its node id above-left (or a pointer such as `v=5`, `l`, `r`), an
optional lazy-tag badge above-right, and per-node / per-edge marks. The leaves sit exactly above a kit
`ArrayStrip` of the array (same cell width and gap, one scroll wrapper), so `a[i]` is under its leaf.
Under the drawing: the answer accumulator (chips), the recursion stack (chips, bottom → top), extra kit
`Panels`, counters and a legend. Two layouts:

- `recursive`: node 1 = root, children `2v`, `2v + 1`, split `mid = (lx + rx) / 2` (the templates);
- `iterative`: the bottom-up array of size `2n`, leaf `i` = node `n + i`. Any n works; when n is not a
  power of two some inner nodes cover a wrapped set of leaves, drawn as `{0,3,4}`.

n ≤ 16 stays readable at 390 px: below 0.8 scale the tree and the strip scroll sideways together.

```
segment-tree/
  types.ts             shapeOf (recursive / iterative), layoutShape (pure, tested), StFrame, SegCanvas,
                       buildValues, bruteFold, combine / identity (sum, min, max)
  labels.ts            stLabels (UI + legend texts), stErrors (parse errors, EN + VI)
  SegTreeView.svelte   draws one StFrame (usable directly in MDX for a hand-made figure)
  SegTreeEngine.svelte interactive player: DemoPlayer (input fields, Run / Random / Example, share link)
  SegTreeFrame.svelte  one step as a static figure, NO client: directive (step: index, negative, 'last')
  SegTreeDemo.svelte   name + lang wrapper over demos/index.ts (serializable props for client:visible)
  demos/               build, update (iterative set_value), sum, min (canonical decomposition),
                       descent (first i ≥ l with a[i] ≥ x, max tree), lazy (range add + range sum),
                       iterative (query on [l, r)); common.ts cuts the code panels from the templates
```

## Code panels and templates

| Demo | Code panel |
| --- | --- |
| `build` | `build` + `pull` of `templates/data-structures/segment-tree-lazy-range-add-sum.cpp` |
| `sum` | its `range_sum` with the `push(v, lx, rx);` line removed (marked in a comment) |
| `min` | the same function with `+ → min`, `0 → INF` (string transform, marked in a comment): **no min template** |
| `descent` | hand-written sketch in the template's numbering, marked "Not in templates/ yet": **no descent template** |
| `lazy` | `apply` … `range_sum` of the lazy template |
| `update`, `iterative` | `set_value`, `query` of `templates/data-structures/segment-tree-iterative.cpp` |

There is no plain recursive (non-lazy) template; the recursive demos use the lazy template's functions.
Lazy tags are drawn on inner nodes only: the template also writes `lazy[]` on leaves, but `push` never
reads it.

## API

```ts
shapeOf(n, layout = 'recursive', split = 'half'): StShape   // nodes { id, l, r (inclusive), cover, parent, children, depth, leaf }
interface StFrame {
  shape: StShape; title?: string; interval?: 'half' | 'closed';
  values: Record<id, string | number>;        // missing = dashed empty box (not built yet)
  marks?, edgeMarks?: Record<id, Mark>;       // edgeMarks[child] colours the edge parent → child
  tags?: Record<id, { text, mark? }>;         // lazy badge
  pointers?: Record<id, { text, mark? }>;     // replaces the id above-left
  array: { title?, values, marks?, bracket?: { from, to (inclusive), label?, mark? }, pointers? };
  acc?: { title, items: Chip[] }; stack?: { title, items: Chip[] };
  panels?: Panel[]; stats?: Stat[]; legend?: LegendItem[]; result?: Record<string, unknown>;
}
class SegCanvas { values; marks; edgeMarks; tags; mark(id, m, edge = true); clearMarks(); frame(rest): StFrame }
```

Mark meaning in this engine: `active` = being visited, `candidate` = partial overlap / we go inside,
`visited` = on the call stack or received a pushed tag, `done` = fully covered and used (or final),
`muted` = outside / pruned, `range` = still to count (iterative `[l, r)`), `bad` = wrong.

## Writing a demo (a page's whole visualizer)

```ts
// viz/my-topic/point-query.ts: walk from the root to leaf p
import template from '../../../../../templates/data-structures/segment-tree-lazy-range-add-sum.cpp?raw';
import { extractBlock, lineFinder, parseIntList, type EngineDemo } from '../kit/stepper/demo';
import { stErrors } from '../engines/segment-tree/labels';
import { SegCanvas, buildValues, shapeOf, type StFrame } from '../engines/segment-tree/types';

const CODE = extractBlock(template, 'long long range_sum(int v, int lx');
const line = lineFinder(CODE);
export const pointDemo: EngineDemo<number[], StFrame> = {
  id: 'point', code: CODE, errors: stErrors,
  messages: { en: { go: 'Node {v} contains index 2.' }, vi: { go: 'Nút {v} chứa chỉ số 2.' } },
  fields: [{ key: 'a', label: { en: 'Array', vi: 'Mảng' } }],
  example: [5, 3, 7, 2], random: (r) => Array.from({ length: 6 }, () => Math.floor(r() * 10)),
  format: (a) => ({ a: a.join(' ') }), parse: (raw) => parseIntList(raw.a, { min: -99, max: 99, minCount: 3, maxCount: 16 }),
  *run(a) {
    const c = new SegCanvas(shapeOf(a.length), { title: 'sum tree' });
    Object.assign(c.values, buildValues(c.shape, 'sum', a));
    for (let v = 1; ; ) {
      c.mark(v, 'active');
      yield { line: line('if (l <= lx && rx <= r)'), msg: 'go', vars: { v }, state: c.frame({ array: { values: a, bracket: { from: 2, to: 2 } } }) };
      c.mark(v, 'visited');
      const x = c.node(v);
      if (x.leaf) break;
      v = c.node(2 * v).cover.includes(2) ? 2 * v : 2 * v + 1;
    }
  },
};
```

```svelte
<!-- PointViz.svelte: then <PointViz client:visible lang="vi" /> in MDX -->
<script lang="ts">
  import SegTreeEngine from '../engines/segment-tree/SegTreeEngine.svelte';
  import { pointDemo } from './point-query';
  let { lang = 'en' } = $props();
</script>
<SegTreeEngine demo={pointDemo} {lang} />
```

Static figure (no JS): `<SegTreeFrame demo={pointDemo} step="last" lang="vi" />` (or `step={3}`,
`step={-2}`, `input={[...]}`). Registered demos: `<SegTreeDemo client:visible name="lazy" />`.

Tests: `checkDemoContract(expect, demo, { minSteps: 8, maxSteps: 120 })`, a brute-force comparison of
`state.result` on seeded random inputs, and (for range queries) the canonical-decomposition check in
`segment-tree.test.ts` (≤ 2 used nodes per level, disjoint, union = `[l, r)`).

## Do / don't

- **Do** match the code: half-open `interval: 'half'` with the repo templates, `'closed'` only with a
  `[l, r]` template, and `shapeOf(n, 'recursive', 'closed')` when the code splits at `(l + r) / 2` on `[l, r]`.
- **Do** put the running answer in `acc` (one chip per used node) and the live calls in `stack`, and keep
  `result` machine-readable for tests.
- **Do** show the current node with `pointers[v] = { text: 'v=5', mark: 'active' }` plus an `active` edge
  and its classification as the node mark; one step per visited node keeps a query at ~2·(2 log n) steps.
- **Do** keep values short (≤ 3 characters for leaves): the cell width grows with the widest leaf/array value.
- **Don't** exceed n = 16, or draw tags on leaves.
- **Don't** reuse a frame's records between steps: `SegCanvas.frame()` copies them; mutate the canvas.

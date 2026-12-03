# graph-algo engine

A reusable visualizer for algorithms on small graphs (BFS, Dijkstra, MST, topological sort, SCC, flows, ...).
A page writes **one definition** (example graph, messages, a step generator); the engine draws the graph,
the data-structure panels, the legend, the edge-list editor, the share link and a static no-JS frame.

```
graph-algo/
  types.ts              GraphInput, GAState, Panel, GraphAlgoDef, Canvas, adjacency(), tr()
  parse.ts              parseGraph / formatGraph (edge-list editor), randomGraph (seeded tests use kit/stepper/rng)
  layout.ts             autoLayout: hand > layered (DAG / BFS layers) > circle; bends from kit/layout edgeBends
  labels.ts             engine UI text + input errors, EN and VI (shared with tree-ops)
  (panels: kit/Panels.svelte + kit/panels.ts: queue / stack / pq / array / table / forest / chips / text)
  GraphAlgoStage.svelte graph + panels + legend for one state
  GraphAlgoViz.svelte   interactive player: controls + the shared kit/stepper/StepPlayer (share link
                        #ga-<key>=<edges|selectors>~<step>)
  GraphAlgoFrame.svelte one step as a static figure, no client: directive needed
  demos/                bfs, dijkstra, kruskal, topo + GraphAlgoDemo.svelte (demo page wrapper)
```

## API

`GraphAlgoDef` (see `types.ts` for every field):

| Field | Meaning |
| --- | --- |
| `key` | share-hash id (`#ga-<key>=<edges>\|<selectors>~<step>`, written by `kit/stepper/hash.ts`), unique on the page |
| `code` | code panel text, cut from `templates/` with `extractBlock(template, startNeedle, endNeedle)` |
| `messages` | `{ en, vi }` message tables with identical keys (`{name}` placeholders) |
| `directed`, `weighted`, `weightRange?` | what the editor accepts (`u-v` or `u-v:w`; directed = u → v) |
| `example`, `positions?` | the article's graph; hand positions in [0,1]² used while the example is shown |
| `layout?` | `'auto'` (layered for DAGs, circle otherwise), `'bfs'` (layers from the first selector), `'circle'` |
| `selectors?` | node pickers, e.g. `[{ id: 'source', label: { en: 'Source', vi: 'Đỉnh nguồn' } }]` |
| `check?(g)` | extra validation, returns a bilingual message or null (e.g. "weights must be ≥ 0") |
| `random?(rand)` | custom random input (default: connected graph on 5..8 nodes; DAG when directed) |
| `legend` | `{ mark, label: LText }[]`; a step may override it with `state.legend` |
| `run(g, sel)` | generator of `Step<GAState>` |
| `base?` | label of node 0: `0` (default) or `1` for pages whose code uses vertices 1..n. The drawing, node pickers and edge editor then show 1..n (`1-2 2-3`); `run` still gets 0-based ids, so messages and panels add 1 themselves (`indexBase: 1`, `colHeaders`) |

`GAState`: `nodes[v] = { mark, sub }`, `edges[i] = { mark, label, dashed }` (index = input edge),
`panels: Panel[]`, optional `legend`, `result` (machine-readable answer for tests; not drawn).

Panels: `queue` (front left), `stack` (top right), `pq` (sorted list, `key` big and `value` small; mark stale
entries `muted`), `array` (ArrayStrip: marks, subs, pointers), `table` (Matrix: rows × node columns, cell
marks `"r,c"`, `colMarks`), `forest` (TreeView: DSU / DFS forest), `text`. Titles are `LText`
(`'dist'` or `{ en, vi }`).

Limits: n ≤ 10, m ≤ 20 (`parse.ts`). Errors are shown in the page language, never thrown.

## Writing a page generator

```ts
// web/src/components/viz/<topic>/bellman-ford.ts
import template from '../../../../../templates/graphs/bellman-ford.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import { Canvas, fmtDist, type GAStep, type GraphAlgoDef, type GraphInput } from '../engines/graph-algo/types';

const code = extractBlock(template, 'vector<long long> dist(n, INF);', 'return {dist');
const L = lineTable(code, { relax: 'dist[e.to] = candidate;' });

function* run(g: GraphInput, sel: Record<string, number>): Generator<GAStep> {
  const dist = Array(g.n).fill(Infinity);
  dist[sel.source] = 0;
  const c = new Canvas(g);
  for (let round = 1; round < g.n; round += 1)
    for (const [i, e] of g.edges.entries())
      if (dist[e.u] + e.w < dist[e.v]) {
        dist[e.v] = dist[e.u] + e.w;
        c.sub[e.v] = `d=${dist[e.v]}`;
        yield c.step('relax', { line: L.relax, args: { u: e.u, v: e.v, round }, edgeMarks: { [i]: 'active' },
          panels: [{ kind: 'array', title: 'dist', values: dist.map(fmtDist) }] });
      }
}
export const bellmanFordDef: GraphAlgoDef = { key: 'bf', code, run, directed: true, weighted: true, /* example, messages, legend, selectors */ };
```

Then a 5-line wrapper, because functions cannot cross Astro's `client:` boundary:

```svelte
<!-- BellmanFordViz.svelte -->
<script lang="ts">
  import GraphAlgoViz from '../engines/graph-algo/GraphAlgoViz.svelte';
  import { bellmanFordDef } from './bellman-ford';
  let { lang = 'en' } = $props();
</script>
<GraphAlgoViz def={bellmanFordDef} {lang} />
```

In the page: `<BellmanFordViz client:visible lang="vi" />` for the player, and
`<GraphAlgoFrame def={bellmanFordDef} step="last" lang="vi" />` (no `client:`) for a static figure
(`step` = index, negative from the end, or `'last'`; optional `input`, `sel`, `caption={false}`).

**Numbering of the gallery demos.** The demos in `demos/` (`bfs`, `dijkstra`, `kruskal`, `topo`) are 0-based
(no `base`), as shown on the Visualizer Gallery. A page whose code numbers vertices 1..n does not change them:
it wraps the def with `base: 1` and a `run` that prints every vertex as id + 1 in messages and panels, e.g.
`bfsPageDef` in `viz/bfs-dfs/figures.ts` (`{ ...bfsDef, base: 1, *run(g, sel) { for (const st of bfsDef.run(g, sel)) yield oneBased(st, g.n); } }`).
The BFS demo's legend lists `done` (the final step marks every reached vertex and the BFS tree green).

## Do / don't

- **Do** use `Canvas`: set persistent marks on `c.mark` / `c.edgeMark`, pass one-step highlights through
  `nodeMarks` / `edgeMarks`, and build panels fresh in every `step()` call (they are deep-copied).
- **Do** find code lines with `lineTable` needles and test them (`expect(line).toBeGreaterThan(0)`).
- **Do** return the answer in the last step's `result` and compare it with a brute force in vitest
  (see `graph-algo.test.ts`), plus: EN/VI keys equal, every emitted `msg` exists, 8–80 steps for the example.
- **Do** keep colour meaning from `kit/marks.ts`: active = now, candidate = waiting in a queue/heap,
  visited = processed / tree edge so far, done = final, bad = rejected, muted = removed / stale.
- **Don't** emit a step per trivial operation; merge until each step teaches one thing (≤ 80 steps).
- **Don't** put language-specific text in `sub` or panel values (they are not translated); use
  language-neutral notation (`d=3`, `in=2`, `find=0`) and `LText` for titles and legends.
- **Don't** pass a definition through `client:` directly; write the wrapper above.

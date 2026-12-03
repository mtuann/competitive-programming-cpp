# tree-ops engine

A reusable visualizer for rooted-tree algorithms: DFS order with tin/tout, subtree DP (bottom-up),
binary lifting / LCA (jump-table panel and dashed jump arrows), path highlighting, rerooting (two passes),
tree BFS. A page writes one definition; the engine draws the tree (kit `TreeView`, tidy layout), the
panels, the legend, the tree editor, the share link and a static no-JS frame.

It uses kit/Panels.svelte and kit/stepper/code.ts, and shares `labels.ts` and the `LText` / `Panel` / `LegendItem` types with the
graph-algo engine (`../graph-algo/`); read that README for the panel list.

```
tree-ops/
  types.ts             TreeInput, TOState, TreeOpsDef, TreeCanvas (+ markPath), childrenOf,
                       neighboursOf, depthsOf, pathBetween
  parse.ts             parseTree (parent array "-1 0 0 1" or edges "0-1 0-2", n ≤ 15), formatTree, randomTree
  TreeOpsStage.svelte  tree + panels + legend for one state
  TreeOpsViz.svelte    interactive player on kit/stepper/StepPlayer (#to-<key>=<parents>|<selectors>~<step>)
  TreeOpsFrame.svelte  one step as a static figure, no client: directive needed
  demos/               subtree (tin/tout + sizes), diameter (two BFS), lca (binary lifting),
                       reroot (sum of distances) + TreeOpsDemo.svelte
```

## API

`TreeOpsDef`: `key`, `code`, `messages {en, vi}`, `example: TreeInput`, `selectors?` (node pickers such as
LCA's `a`, `b`), `check?`, `random?`, `legend`, `base?`, `run(t, sel)`. `base: 1` shows labels 1..n in the
drawing, pickers and editor (parent array with 0 for the root: `0 1 1 2`, edges `1-2 1-3`); `run` still gets 0-based ids.

`TreeInput = { n, parent, root }` with `parent[root] = -1`. Children are drawn in increasing id order.

`TOState`: `nodes[v] = { mark, sub, badge, edgeMark }` (`edgeMark` colours the edge parent → v),
`extra` dashed arrows `{ from, to, mark, label }` (jumps, links), `panels`, optional `legend`, `result`.

Helpers: `pathBetween(t, a, b)` → `{ nodes, lca, edges }` (edges as child ids, ready for `edgeMark`),
`TreeCanvas.markPath(a, b, mark)` colours a whole path.

## Writing a page generator

```ts
// web/src/components/viz/<topic>/depths.ts
import template from '../../../../../templates/graphs/lca-binary-lifting.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import { TreeCanvas, childrenOf, type TOStep, type TreeInput, type TreeOpsDef } from '../engines/tree-ops/types';

const code = extractBlock(template, 'void dfs(int u, int p)', 'void build');
const L = lineTable(code, { down: 'depth[v] = depth[u] + 1;' });

function* run(t: TreeInput): Generator<TOStep> {
  const ch = childrenOf(t);
  const depth = Array(t.n).fill(0);
  const c = new TreeCanvas(t);
  const order = [t.root];
  for (const u of order) {
    for (const v of ch[u]) {
      depth[v] = depth[u] + 1;
      c.sub[v] = `d=${depth[v]}`;
      c.edgeMark[v] = 'visited';
      order.push(v);
      yield c.step('down', { line: L.down, args: { u, v, d: depth[v] }, nodeMarks: { [u]: 'active', [v]: 'candidate' },
        panels: [{ kind: 'array', title: 'depth', values: [...depth] }] });
    }
  }
}
export const depthDef: TreeOpsDef = { key: 'depth', code, run, /* example, messages, legend */ };
```

Wrap it once (`<TreeOpsViz def={depthDef} {lang} />` in a tiny `DepthViz.svelte`) and hydrate the wrapper
with `client:visible`; embed a static picture with `<TreeOpsFrame def={depthDef} step="last" />`
(`step` = index, negative from the end, or `'last'`).

**Numbering of the gallery demos.** The demos in `demos/` (`subtree`, `diameter`, `lca`, `reroot`) are 0-based
(no `base`), as shown on the Visualizer Gallery. A page whose code numbers vertices 1..n keeps them as they are
and wraps the def with `base: 1` plus a `run` that prints ids + 1, e.g. `oneBased(engineDiameter, 'tr-diameter')`
in `viz/trees/figures.ts`.

## Do / don't

- **Do** colour paths with `markPath` / `pathBetween` instead of hand-written loops.
- **Do** keep `sub` short (≤ 6 characters: `sz=3`, `↓4`, `Σ19`); long subs widen every node box.
  Put tin/tout or depth in `badge`.
- **Do** show both passes of a rerooting DP with different marks (visited = pass 1, done = pass 2) and say
  in the legend which value each mark carries.
- **Do** test the final `result` against a brute force on random trees, including relabelled ones whose
  ids do not grow downwards (see `tree-ops.test.ts`).
- **Don't** draw more than ~3 dashed arrows at once; they cross the tree edges.
- **Don't** exceed n = 15: the tree gets wider than a phone can show readably.

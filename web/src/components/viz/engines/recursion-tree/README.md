# recursion-tree engine

A recursion or search tree that grows step by step, with the call stack beside it and an optional memo
strip. Colours: running call = amber (`active`), waiting on the stack = blue (`visited`, the current path),
returned = green (`done`, value as `= v`), pruned = red (`bad`), memo hit = purple (`candidate`),
not called yet = faded (`muted`).

## Files

| File | What |
| --- | --- |
| `recursion-tree.ts` | `CallTree` recorder, `RecursionTreeState`, `CallNode`, `markOf`, `subOf`, `marksIn` |
| `RecursionTreeView.svelte` | tree (kit/TreeView) + call stack + memo strip; pure SVG, renders server-side |
| `RecursionTree.svelte` | interactive player (code, variables = current arguments, keyboard, share link, legend) |
| `RecursionTreeFigure.svelte` | one chosen step (or a hand-built `state`) as a static figure; `at` (or `step`) = index, negative from the end, or `'last'` (default: last); `hideStack` for small figures |
| `labels.ts` | EN/VI legend and panel texts |
| `demos.ts`, `RecursionTreeDemo.svelte` | fib with / without memo, subset sum with pruning, merge sort |

## The recorder

```ts
const t = new CallTree();
t.enter(label, { frame?, sub?, badge? }) // child of the running call; becomes running, parent -> waiting
t.ret(value?, patch?)                    // running call returns
t.prune(reason?, patch?)                 // running call is cut off
t.memoHit(value, patch?)                 // running call answered from the memo
t.update(patch)                          // change the running node (e.g. merged array)
t.memo = { keys, values, write?, hit? }  // optional memo strip
t.note = '...'                           // optional line under the stack
t.snapshot()                             // deep copy for Step.state
```

`patch.mark = null` draws a finished node neutral (e.g. a search leaf that is not a solution), so green
can mean "solution" in a search tree.

## Writing a generator (20 lines: count paths in a grid recursively)

```ts
import type { Messages, Step } from '~/components/viz/kit/types';
import { lineFinder } from '~/components/viz/kit/stepper/code';
import { CallTree, type RecursionTreeState } from '~/components/viz/engines/recursion-tree/recursion-tree';

export const messages: Messages = {
  en: { enter: 'paths({r}, {c}) calls its neighbours.', ret: 'paths({r}, {c}) = {v}.' },
  vi: { enter: 'paths({r}, {c}) gọi các ô kề.', ret: 'paths({r}, {c}) = {v}.' },
};
export function* paths(R: number, C: number, code: string): Generator<Step<RecursionTreeState>> {
  const line = lineFinder(code);
  const t = new CallTree();
  function* go(r: number, c: number): Generator<Step<RecursionTreeState>, number> {
    t.enter(`(${r},${c})`, { frame: `paths(${r}, ${c})` });
    if (r === R - 1 || c === C - 1) { t.ret(1); yield { state: t.snapshot(), line: line('return 1'), msg: 'ret', vars: { r, c }, args: { v: 1 } }; return 1; }
    yield { state: t.snapshot(), line: line('paths(int r'), msg: 'enter', vars: { r, c } };
    const v = (yield* go(r + 1, c)) + (yield* go(r, c + 1));
    t.ret(v);
    yield { state: t.snapshot(), line: line('return paths('), msg: 'ret', vars: { r, c }, args: { v } };
    return v;
  }
  yield* go(0, 0);
}
```

## Do / don't

- Do mirror the C++ recursion with a recursive generator (`yield*`), so the order of steps is the real call order.
- Do merge "enter + immediate exit" (base case, memo hit, prune) into one step.
- Do keep node labels short (≤ 8 characters; the tree uses one node width). Put the long form in `frame`.
- Do keep the default tree ≤ ~16 leaves; a full binary tree of depth 4 is the readable limit at 390 px.
- Don't show every finished node green in a search: use `mark: null` and keep green for solutions
  (and relabel the legend via the `legend` prop).
- Don't forget `vars`: the current arguments belong in the Variables panel.

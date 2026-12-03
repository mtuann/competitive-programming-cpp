# pairing engine

A step player for two-sided algorithms: bipartite matching (Kuhn, Hopcroft-Karp, König's cover), the assignment
problem (Hungarian potentials) and stable marriage (Gale-Shapley proposals). The left side is a column of vertices
`1..nl`, the right side a column `1..nr` (drawn `1′..nr′` by default), numbered as in the templates.

```
pairing/
  types.ts              PairingDef<I>, PairState, PairCanvas (marks / subs, step snapshots), columnLayout
  bipartite.ts          the "nl nr: u-v u-v" edge-list input (parse / format / random) shared by matching pages
  PairingStage.svelte   two columns (kit GraphView) + kit Panels + Legend for one state
  PairingViz.svelte     interactive player: text input, Run / Random / Example, share link #pr-<key>=<input>~<step>
  PairingFrame.svelte   one step as a static figure (no client: directive)
  pairing.test.ts
```

## API

`PairingDef<I>` is generic in the input type `I` (an edge list, a cost matrix, two preference tables):

| Field | Meaning |
| --- | --- |
| `key` | share-hash id, unique on the page |
| `code` | code panel text, cut from `templates/` with `extractBlock` |
| `messages` | `{ en, vi }` with identical keys |
| `legend` | `{ mark, label: LText }[]`; a step may override it with `state.legend` |
| `example`, `parse`, `format`, `random`, `inputLabel` | the text box; `parse(format(x))` must give `x` back; errors are `LText` |
| `sides` | column headings, e.g. `[{ en: 'boys', vi: 'nam' }, ...]` |
| `leftLabel?`, `rightLabel?` | vertex labels (default `i` and `j′`) |
| `run(input)` | generator of `Step<PairState>` |

`PairState`: `left[i - 1]` / `right[j - 1]` = `{ mark, sub }`, `edges` = the edges drawn in this step (`{ u, v, mark,
dashed, label }`, 1-based), `panels` (kit panels: array, table, stack, chips, ...), optional `legend` and `result`.
Build states with `PairCanvas`: persistent marks through `markL` / `markR` / `subL` / `subR`, one-step marks through
`leftMarks` / `rightMarks` in `step()`.

Pages: a 5-line wrapper (`KuhnViz.svelte` imports `PairingViz` and the def) hydrated with `client:visible`, and
`<PairingFrame def={kuhnDef} step={k} lang="vi" />` for static figures.

## Do / don't

- **Do** return the answer in the last step's `result` and test it against a brute force; test that every emitted
  `msg` exists in both languages, every step has a code `line`, and the example has 8–80 steps.
- **Do** keep the colour meaning of `kit/marks.ts` (active = now, candidate = waiting, visited = processed,
  done = final, bad = rejected, muted = out of play).
- **Don't** put language-specific text in `sub` or panel values; use `LText` titles.

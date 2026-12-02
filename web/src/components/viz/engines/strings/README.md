# strings engine

Draws string algorithms on one column grid: a text strip (characters with indices), a pattern row that
slides under it (`offset`, with a dashed shift arrow), aligned integer rows (`pi[]`, `z[]`, `pref[]`,
window hashes) filled step by step (`null` = dashed empty cell), a tinted window / Z-box behind cells,
stacked brackets (border prefix / suffix, occurrences), curved fall-back arcs (`j = pi[j-1]`,
`z[i-l] → z[i]`), pointers under cells (`i`, `j`, `l`, `r`, one past the end allowed), and optionally a trie
(kit `TreeView`, edge labels = characters). Under the drawing: kit `Panels`, counters (`Stats`) and a legend.

Convention: 0-based, half-open `[l, r)` (Z-box, windows `[l, l + k)`, `pref[i]` = hash of `s[0, i)`), like the
templates. Strings up to 16–20 characters stay readable at 390 px: below scale 0.8 the drawing scrolls
sideways (one scroll wrapper, like the segment-tree engine).

```
strings/
  types.ts             StrFrame / StrRow model, layoutFrame (pure, tested), reference algorithms shared with
                       tests: prefixFunction, kmpSearch, zFunction, naiveZ (with comparison counts),
                       brute versions, BigInt rolling hash (prefixHashes, getHash, directHash), TrieModel
  labels.ts            strLabels (UI + legend texts), strErrors (parse errors, EN + VI)
  StringView.svelte    draws one StrFrame (usable directly in MDX for a hand-made figure)
  StringsEngine.svelte interactive player: DemoPlayer (input fields, Run / Random / Example, share link)
  StringsFrame.svelte  one step as a static figure, NO client: directive (step: index, negative, 'last')
  StringsDemo.svelte   name + lang wrapper over demos/index.ts (serializable props for client:visible)
  demos/               prefix, kmp, z, z-compare, hash, trie; common.ts cuts the code panels from templates/strings/
```

## Demos and code panels

| Demo | What | Code panel |
| --- | --- | --- |
| `prefix` | pi[] with border brackets, `s` shifted so `s[j]` sits under `s[i]`, fall-back arcs | `prefix_function` of `kmp.cpp` |
| `kmp` | pattern slides under the text, fall-backs, overlapping matches, positions | `find_matches` of `kmp.cpp` |
| `z` | Z-box `[l, r)`, copy arc `z[i-l]`, comparisons vs `2n` | `z_function` of `z-function.cpp` |
| `z-compare` | per-i comparisons, naive vs Z, totals | a naive loop (marked "not in templates/") + `z_function` |
| `hash` | `pref` / `power` rows, hash of every window, direct compare on equal hashes (repeat / collision) | `struct RollingHash` of `rolling-hash.cpp` |
| `trie` | insert with `pass_count` / `end_count`, `contains` | `insert` + `contains` of `trie-basic.cpp` |

The hash template wraps mod 2^64 (`unsigned long long`) with `BASE = 911382323`; the demo takes B and M as
input fields (default B = 31, M = 61 so a collision shows) and computes in BigInt, so `M = 2^64` reproduces the
template exactly. Values longer than 5 digits are shown as `…123` in cells; messages carry the full value.
Aho–Corasick and suffix-array demos are future work (`templates/strings/aho-corasick.cpp` and
`suffix-array.cpp` exist; the trie view and the aligned rows are meant to carry them).

## API

```ts
interface StrRow {
  title?; values: (string | number | null)[];    // null = not computed yet
  offset?: number; shift?: { label, mark? };      // slide right; dashed arrow from column 0
  marks?: Record<i, Mark>; subs?: (string | number | undefined)[];
  pointers?: { at, label, mark? }[];              // at may be values.length (r of [l, r))
  brackets?: { from, to (inclusive), label?, mark? }[];
  box?: { from, to, label?, mark? } | null;       // tinted window / Z-box (labelled → also a bracket)
  arcs?: { from, to, label?, mark? }[];           // fall-back arrows above the row
  indexBase?: number | null;                      // row-local indices, null hides them
}
interface StrFrame { rows: StrRow[]; trie?: { title?, nodes: StrTrieNode[] }; panels?; stats?; legend?; result? }
layoutFrame(rows): { cellW, pad, cols, width, height, rows: RowLayout[], x(col) }
```

Mark meaning in this engine: `active` = compared now / current, `done` = characters match (or final),
`bad` = mismatch / collision, `range` = matched part / border, `candidate` = value read (pi[j-1], z[i-l]),
`visited` = Z-box, occurrence found, path in the trie.

## Writing a demo (a page's whole visualizer)

```ts
// viz/my-topic/period.ts: smallest period p = n - pi[n-1]
import { lineFinder, type EngineDemo } from '../kit/stepper/demo';
import { strErrors } from '../engines/strings/labels';
import { prefixFunction, type StrFrame } from '../engines/strings/types';
import { parseWord, prefixCode } from '../engines/strings/demos/common';

const CODE = prefixCode();
const line = lineFinder(CODE);
export const periodDemo: EngineDemo<string, StrFrame> = {
  id: 'period', code: CODE, errors: strErrors,
  messages: { en: { p: 'pi[{i}] = {v}.', end: 'Period {p}.' }, vi: { p: 'pi[{i}] = {v}.', end: 'Chu kỳ {p}.' } },
  fields: [{ key: 's', label: { en: 'String', vi: 'Xâu' } }],
  example: 'abcabcab', random: () => 'abab', format: (s) => ({ s }), parse: (raw) => parseWord(raw.s, 2, 16),
  *run(s) {
    const { pi } = prefixFunction(s);
    for (let i = 0; i < s.length; i++)
      yield { line: line('pi[i] = j;'), msg: 'p', vars: { i, v: pi[i] }, state: { rows: [
        { title: 's', values: [...s], marks: { [i]: 'active' } },
        { title: 'pi', values: pi.map((v, k) => (k <= i ? v : null)) }] } };
    const p = s.length - pi[s.length - 1];
    yield { msg: 'end', args: { p }, state: { rows: [{ title: 's', values: [...s], box: { from: 0, to: p - 1, label: `[0, ${p})` } }] } };
  },
};
```

```svelte
<!-- PeriodViz.svelte: then <PeriodViz client:visible lang="vi" /> in MDX -->
<script lang="ts">
  import StringsEngine from '../engines/strings/StringsEngine.svelte';
  import { periodDemo } from './period';
  let { lang = 'en' } = $props();
</script>
<StringsEngine demo={periodDemo} {lang} />
```

Static figure (no JS): `<StringsFrame demo={kmpSearchDemo} step={9} lang="vi" />` (or `step="last"`,
`input={{ text: 'aaaa', pattern: 'aa' }}`). Registered demos: `<StringsDemo client:visible name="z" />`.

Tests (`strings.test.ts`): `checkDemoContract(expect, demo, { minSteps: 8, maxSteps: 120 })`, pi / z / KMP vs
brute force on seeded strings (small alphabets, all-equal, periodic), comparisons ≤ 2n, hash = direct
hash and collision counts, trie counters vs brute force, parse errors in both languages, layout.

## Do / don't

- **Do** keep `[l, r)` everywhere: `box: { from: l, to: r - 1 }`, pointer `r` at column `r`.
- **Do** align a pattern by `offset = i - j` so `p[j]` sits under `t[i]`; give the pattern's `pi` row the same offset.
- **Do** draw a fall-back as an arc on the row being shifted (`from: j, to: pi[j-1]`) and mark the read cell `candidate`.
- **Do** count comparisons in `stats` and keep `result` machine-readable for tests.
- **Do** keep ≤ 16 characters for one-string demos (text ≤ 20), ≤ ~4 marks per frame, 8–120 steps.
- **Don't** put long numbers in cells (use `showHash`); don't hand-pick colours (marks only).
- **Don't** reuse arrays between frames: copy (`[...pi]`) when you yield.

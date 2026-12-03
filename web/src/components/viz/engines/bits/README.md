# bits engine

Masks as bit columns: one row per number, columns are bit positions (highest on the left, with the bit
index and 2^i above), set bits highlighted, the result of an operation under a rule. Extra cells on the
right (e.g. `f[mask]`) and an optional array strip below (e.g. submasks found, Fenwick cells visited).

## Files

| File | What |
| --- | --- |
| `bits.ts` | `BitsState`, `BitRow`, `bitMark`, `toBinary`, `popcount`, `lowbit`, `marksIn` |
| `BitsView.svelte` | draws one state; pure SVG, renders server-side |
| `Bits.svelte` | interactive player (code, variables, keyboard, share link, legend) |
| `BitsFigure.svelte` | one step, or a hand-built `state`, as a static figure; `at` (or `step`) = index, negative from the end, or `'last'` (default: last) |
| `labels.ts` | EN/VI legend and header texts |
| `demos.ts`, `BitsDemo.svelte` | submask enumeration, Fenwick lowbit walk (query / update), SOS DP n = 3 |

## State

```ts
interface BitRow {
  label: string; value: number;         // negative values are drawn in two's complement
  note?: string | number;               // right of the bits; default the decimal value, '' hides it
  mark?: Mark;                          // label + note (e.g. 'active' for the current mask)
  setMark?: Mark | null;                // colour of the 1 bits (default 'visited'; 'done' if result)
  bitMarks?: Record<bit, Mark | null>;  // per-bit overrides (e.g. the lowbit 'active', cleared bits 'bad')
  result?: boolean; muted?: boolean; cells?: (string | number)[]; cellMarks?: (Mark | undefined)[];
}
interface BitsState { width: number; rows: BitRow[]; colMarks?: Record<bit, Mark>; cellHeaders?: string[];
                      weights?: boolean; title?: string; strip?: { title?, values, marks?, subs? } }
```

## Writing a generator (20 lines: Gray code)

```ts
import type { Messages, Step } from '~/components/viz/kit/types';
import { lineFinder } from '~/components/viz/kit/stepper/code';
import { toBinary, type BitsState } from '~/components/viz/engines/bits/bits';

export const messages: Messages = {
  en: { gray: 'g({i}) = i ^ (i >> 1) = {g}: one bit differs from the previous code.' },
  vi: { gray: 'g({i}) = i ^ (i >> 1) = {g}: chỉ khác mã trước đúng một bit.' },
};
export function* gray(width: number, code: string): Generator<Step<BitsState>> {
  const line = lineFinder(code);
  const seen: number[] = [];
  for (let i = 0; i < 1 << width; i++) {
    const g = i ^ (i >> 1);
    const flipped = seen.length ? Math.log2(g ^ seen.at(-1)!) : -1;
    seen.push(g);
    yield {
      state: { width, rows: [
        { label: 'i', value: i }, { label: 'i >> 1', value: i >> 1 },
        { label: 'i ^ (i>>1)', value: g, result: true, bitMarks: flipped >= 0 ? { [flipped]: 'active' } : {} },
      ], strip: { values: [...seen], subs: seen.map((v) => toBinary(v, width)) } },
      line: line('i ^ (i >> 1)'), msg: 'gray', vars: { i, g }, args: { i, g },
    };
  }
}
```

## Do / don't

- Do keep `width` ≤ 6 for teaching (≤ 10 shows the 2^i row; 16 is the hard cap for readability).
- Do show the operands and the result as separate rows; mark the result row with `result: true`.
- Do mark the one bit the step is about (`bitMarks`) and leave the others in the default colours.
- Do use `colMarks: { [bit]: 'range' }` for "the bit this layer handles" (SOS DP, bit-by-bit DP).
- Don't set `width` smaller than the highest set bit of any row: bits above `width` are not drawn.
- Don't put more than ~10 rows in one step (SOS on n = 3 is the readable maximum: 8 rows).

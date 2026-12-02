/**
 * Shared pieces of the segment-tree demos: code panels cut from the repository templates, input parsing,
 * random inputs. The recursive templates of the repo are half-open ([lx, rx), node 1 = root).
 */
import lazyTemplate from '../../../../../../../templates/data-structures/segment-tree-lazy-range-add-sum.cpp?raw';
import iterTemplate from '../../../../../../../templates/data-structures/segment-tree-iterative.cpp?raw';
import { extractBlock, parseIntList, randInt, type ParseResult } from '../../../kit/stepper/demo';
import type { Lang } from '../../../kit/types';
import { stLabels } from '../labels';
import type { Mark } from '../types';

export { iterTemplate, lazyTemplate };

const RECURSIVE_SRC = 'templates/data-structures/segment-tree-lazy-range-add-sum.cpp';

/** Recursive build + pull (the lazy template's private build). */
export const buildCode = (src = lazyTemplate) => `${extractBlock(src, 'void build(int v, int lx, int rx')}\n\n${extractBlock(src, 'void pull(int v)')}`;

/** The lazy template's private range_sum without push() (no tags in a plain tree). */
export function sumQueryCode(src = lazyTemplate): string {
	const body = extractBlock(src, 'long long range_sum(int v, int lx')
		.split('\n')
		.filter((l) => !l.includes('push(v, lx, rx);'))
		.join('\n');
	return `// range_sum of the lazy template, push() dropped\n// (a plain tree has no tags)\n${body}`;
}

/** The same function with + → min and 0 → INF (no recursive min template in the repo yet). */
export function minQueryCode(src = lazyTemplate): string {
	const body = extractBlock(src, 'long long range_sum(int v, int lx')
		.split('\n')
		.filter((l) => !l.includes('push(v, lx, rx);'))
		.join('\n')
		.replace('return 0;', 'return INF;')
		.replace('return sum[v];', 'return mn[v];')
		.replace(/return range_sum\((.*)\) \+ range_sum\((.*)\);/, 'return min(range_min($1), range_min($2));')
		.replace('long long range_sum(', 'long long range_min(');
	return `// range_sum of the lazy template with + -> min,\n// 0 -> INF, push() dropped (no min template yet)\n${body}`;
}

/** Descent on a max tree. Not in templates/ yet: written in the style of the recursive template. */
export const DESCENT_CODE = `// Not in templates/ yet: descent on a max segment tree,
// same node numbering and [lx, rx) as ${RECURSIVE_SRC}.
int first_at_least(int v, int lx, int rx, int l, long long x) {
    if (rx <= l || mx[v] < x) {
        return -1;
    }
    if (rx - lx == 1) {
        return lx;
    }
    int mid = (lx + rx) / 2;
    int res = first_at_least(v * 2, lx, mid, l, x);
    if (res == -1) {
        res = first_at_least(v * 2 + 1, mid, rx, l, x);
    }
    return res;
}`;

/** apply, push, pull, range_add, range_sum of the lazy template. */
export const lazyCode = (src = lazyTemplate) => extractBlock(src, 'void apply(int v, int seg_len', '};');

export const iterSetCode = (src = iterTemplate) => extractBlock(src, 'void set_value(int pos');
export const iterQueryCode = (src = iterTemplate) => extractBlock(src, 'long long query(int l, int r)');

/* ------------------------------------------------------------------ input */

export const MAX_N = 16;
export const parseArray = (raw: string | undefined): ParseResult<number[]> => parseIntList(raw ?? '', { min: -99, max: 99, minCount: 2, maxCount: MAX_N });

/** A whole number in [lo, hi] or null. */
export function parseInt1(raw: string | undefined, lo: number, hi: number): number | null {
	const s = (raw ?? '').trim();
	if (!/^-?\d+$/.test(s)) return null;
	const v = Number(s);
	return v >= lo && v <= hi ? v : null;
}

export const randomArray = (rnd: () => number, lo = 6, hi = 10, vlo = 0, vhi = 9) => Array.from({ length: randInt(rnd, lo, hi) }, () => randInt(rnd, vlo, vhi));

/** Random half-open [l, r) inside [0, n) with r - l ≥ 2 when possible. */
export function randomRange(rnd: () => number, n: number): [number, number] {
	const l = randInt(rnd, 0, Math.max(0, n - 2));
	const r = randInt(rnd, Math.min(n, l + 2), n);
	return [l, r];
}

export const field = (en: string, vi: string, hintEn?: string, hintVi?: string, narrow = false) => ({
	label: { en, vi },
	hint: hintEn && hintVi ? { en: hintEn, vi: hintVi } : undefined,
	size: narrow ? ('narrow' as const) : ('grow' as const),
});

export const ARRAY_HINT = { en: '2–16 integers in -99..99', vi: '2–16 số nguyên trong -99..99' };

/** Legend rows from the engine's label table. */
export const legendOf = (lang: Lang, rows: [Mark, keyof (typeof stLabels)['en']][]) => rows.map(([mark, k]) => ({ mark, label: stLabels[lang][k] }));

/** Interval text of a half-open call: "[2,6)". */
export const seg = (l: number, r: number) => `[${l},${r})`;

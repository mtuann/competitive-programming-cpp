/**
 * Shared pieces of the segment-tree demos: code panels cut from the repository templates, input parsing,
 * random inputs. The recursive templates are 1-based: node 1 = root over [1, n], children 2v and 2v + 1,
 * split tm = (tl + tr) / 2, inclusive query [l, r]. The iterative template is 0-based half-open [l, r).
 */
import sumTemplate from '../../../../../../../templates/data-structures/segment-tree-recursive-sum.cpp?raw';
import minMaxTemplate from '../../../../../../../templates/data-structures/segment-tree-min-max-descent.cpp?raw';
import lazyTemplate from '../../../../../../../templates/data-structures/segment-tree-lazy-range-add-sum.cpp?raw';
import iterTemplate from '../../../../../../../templates/data-structures/segment-tree-iterative.cpp?raw';
import kthTemplate from '../../../../../../../templates/data-structures/segment-tree-kth-descent.cpp?raw';
import { extractBlock, parseIntList, randInt, type ParseResult } from '../../../kit/stepper/demo';
import type { Lang } from '../../../kit/types';
import { stLabels } from '../labels';
import { shapeOf, type Mark } from '../types';

export { iterTemplate, kthTemplate, lazyTemplate, minMaxTemplate, sumTemplate };

/** The 1-based recursive shape of the templates over n elements. */
export const recShape = (n: number) => shapeOf(n, 'recursive', 'closed', 1);

/** Recursive build of the sum template. */
export const buildCode = (src = sumTemplate) => extractBlock(src, 'void build(int v, int tl, int tr');
/** Recursive point update (set) of the sum template. */
export const setCode = (src = sumTemplate) => extractBlock(src, 'void update(int v, int tl, int tr');
/** Recursive range sum of the sum template. */
export const sumQueryCode = (src = sumTemplate) => extractBlock(src, 'long long query(int v, int tl, int tr');
/** Recursive range minimum of the min / max template. */
export const minQueryCode = (src = minMaxTemplate) => extractBlock(src, 'long long query_min(int v, int tl, int tr');
/** Descent on the max tree of the min / max template. */
export const descentCode = (src = minMaxTemplate) => extractBlock(src, 'int first_at_least(int v, int tl, int tr');
/** Prefix-sum descent (k-th) of the kth-descent template. */
export const kthCode = (src = kthTemplate) => extractBlock(src, 'int kth(int v, int tl, int tr, long long k)');
/** apply, push, range_add, range_sum of the lazy template. */
export const lazyCode = (src = lazyTemplate) => extractBlock(src, 'void apply(int v, int tl', '};');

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

/** Random inclusive 1-based [l, r] inside [1, n] with r - l ≥ 1 when possible. */
export function randomRange1(rnd: () => number, n: number): [number, number] {
	const [l, r] = randomRange(rnd, n);
	return [l + 1, r];
}

export const field = (en: string, vi: string, hintEn?: string, hintVi?: string, narrow = false) => ({
	label: { en, vi },
	hint: hintEn && hintVi ? { en: hintEn, vi: hintVi } : undefined,
	size: narrow ? ('narrow' as const) : ('grow' as const),
});

export const ARRAY_HINT = { en: '2–16 integers in -99..99', vi: '2–16 số nguyên trong -99..99' };

/** Legend rows from the engine's label table. */
export const legendOf = (lang: Lang, rows: [Mark, keyof (typeof stLabels)['en']][]) => rows.map(([mark, k]) => ({ mark, label: stLabels[lang][k] }));

/** Interval text of a half-open call: "[2,6)" (iterative tree). */
export const seg = (l: number, r: number) => `[${l},${r})`;
/** Interval text of a closed call: "[2,6]" (recursive 1-based trees). */
export const cseg = (l: number, r: number) => `[${l},${r}]`;

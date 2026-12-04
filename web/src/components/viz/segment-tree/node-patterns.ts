/**
 * Going Deeper, "Designing A Node" on the Segment Tree page: a node stores a small summary f(segment) with
 * f(A · B) = f(A) ∘ f(B). Two summaries are computed here, with every number the page prints:
 *   - (minimum, count of the minimum), identity (+∞, 0), drawn as a static SegTreeView frame;
 *   - (sum, best prefix, best suffix, best) for the maximum subarray sum, empty subarray allowed (CSES Subarray
 *     Sum Queries), identity (0, 0, 0, 0); and the non-empty version with identity (0, −∞, −∞, −∞).
 * node-patterns.test.ts asserts the numbers and checks associativity and the identity laws on random data.
 */
import { cseg, recShape } from '../engines/segment-tree/demos/common';
import type { StFrame } from '../engines/segment-tree/types';
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';

/* ------------------------------------------------------------------ (min, count) */

export type MinCount = [number, number];
export const MC_E: MinCount = [Infinity, 0];
export const mcLeaf = (x: number): MinCount => [x, 1];
export function mcMerge(a: MinCount, b: MinCount): MinCount {
	if (a[0] < b[0]) return a;
	if (a[0] > b[0]) return b;
	return [a[0], a[1] + b[1]];
}
/** Brute force: minimum and its count over a list. */
export function mcBrute(xs: number[]): MinCount {
	if (xs.length === 0) return MC_E;
	const m = Math.min(...xs);
	return [m, xs.filter((x) => x === m).length];
}

export const MC_EXAMPLE = [2, 1, 3, 1, 1, 4, 2, 5];
export const MC_QUERY: [number, number] = [2, 5];

/** Node values of the recursive tree over a[1..n] (node 1 = [1, n]). */
export function mcTree(a: number[] = MC_EXAMPLE): Record<number, MinCount> {
	const out: Record<number, MinCount> = {};
	const rec = (v: number, l: number, r: number): MinCount => {
		if (l === r) return (out[v] = mcLeaf(a[l - 1]));
		const m = Math.floor((l + r) / 2);
		return (out[v] = mcMerge(rec(2 * v, l, m), rec(2 * v + 1, m + 1, r)));
	};
	rec(1, 1, a.length);
	return out;
}

/** The nodes a query [l, r] uses as they are, left to right, and the merged answer. */
export function mcQuery(a: number[] = MC_EXAMPLE, [ql, qr]: [number, number] = MC_QUERY) {
	const t = mcTree(a);
	const used: number[] = [];
	const rec = (v: number, l: number, r: number): MinCount => {
		if (qr < l || r < ql) return MC_E;
		if (ql <= l && r <= qr) {
			used.push(v);
			return t[v];
		}
		const m = Math.floor((l + r) / 2);
		return mcMerge(rec(2 * v, l, m), rec(2 * v + 1, m + 1, r));
	};
	const answer = rec(1, 1, a.length);
	return { used, answer };
}

const show = ([m, c]: MinCount) => `${m}×${c}`;

const MC_T = {
	en: { title: '(minimum, count) tree', array: 'a[1..8]', used: '✓ used by query [2, 5]', tie: '= equal minimums: counts add', win: 'one side wins' },
	vi: { title: 'cây (nhỏ nhất, số lần)', array: 'a[1..8]', used: '✓ truy vấn [2, 5] dùng', tie: '= nhỏ nhất bằng nhau: cộng số lần', win: 'một bên thắng' },
} as const;

/**
 * Static frame: every node labeled "min×count"; nodes used by [2, 5] in green with a text mark "✓", ties added in amber
 * with a text mark "=" (kept on a used node too, so green never hides a tie), one side winning in purple.
 */
export function minCountFrame(lang: Lang): StFrame {
	const a = MC_EXAMPLE;
	const shape = recShape(a.length);
	const t = mcTree(a);
	const { used } = mcQuery(a);
	const values: Record<number, string> = {};
	const marks: Record<number, Mark | undefined> = {};
	const isUsed = new Set(used);
	for (const x of shape.nodes) {
		const tie = !x.leaf && t[2 * x.id][0] === t[2 * x.id + 1][0];
		values[x.id] = show(t[x.id]) + (tie ? ' =' : '') + (isUsed.has(x.id) ? ' ✓' : '');
		if (!x.leaf) marks[x.id] = tie ? 'active' : 'candidate';
	}
	for (const v of used) marks[v] = 'done';
	const T = MC_T[lang];
	return {
		shape,
		title: T.title,
		interval: 'closed',
		values,
		marks,
		edgeMarks: {},
		array: { title: T.array, values: a, bracket: { from: MC_QUERY[0] - 1, to: MC_QUERY[1] - 1, label: cseg(...MC_QUERY), mark: 'done' } },
		legend: [
			{ mark: 'active', label: T.tie },
			{ mark: 'candidate', label: T.win },
			{ mark: 'done', label: T.used },
		],
		result: { tree: t, used },
	};
}

/* ------------------------------------------------------------------ maximum subarray */

/** [sum, best prefix, best suffix, best subarray]. */
export type Kad = [number, number, number, number];
export function kadMerge(L: Kad, R: Kad): Kad {
	return [L[0] + R[0], Math.max(L[1], L[0] + R[1]), Math.max(R[2], R[0] + L[2]), Math.max(L[3], R[3], L[2] + R[1])];
}
/** Empty subarray allowed: every field but the sum is at least 0; f(empty) = (0, 0, 0, 0). */
export const kadLeafEmpty = (x: number): Kad => [x, Math.max(x, 0), Math.max(x, 0), Math.max(x, 0)];
export const KAD_E_EMPTY: Kad = [0, 0, 0, 0];
/** Non-empty subarrays: a leaf is (x, x, x, x); the identity uses a finite −∞ far below every real sum. */
export const kadLeaf = (x: number): Kad => [x, x, x, x];
export const kadIdentity = (negInf: number): Kad => [0, negInf, negInf, negInf];

/** Fold of leaves left to right (the summary of a whole segment). */
export const kadOf = (xs: number[], leaf: (x: number) => Kad = kadLeafEmpty): Kad => xs.map(leaf).reduce((acc, x) => kadMerge(acc, x));

/** Brute force: best subarray sum (empty allowed or not). */
export function bestBrute(xs: number[], allowEmpty: boolean): number {
	let best = allowEmpty ? 0 : -Infinity;
	for (let l = 0; l < xs.length; l++) {
		let s = 0;
		for (let r = l; r < xs.length; r++) {
			s += xs[r];
			best = Math.max(best, s);
		}
	}
	return best;
}

/** The CSES sample after its first set (a[2] = 6): the root's two children and the root, for the page table. */
export const KAD_EXAMPLE = [1, 6, -3, 5, -1];
export function kadExample() {
	const left = kadOf(KAD_EXAMPLE.slice(0, 3));
	const right = kadOf(KAD_EXAMPLE.slice(3));
	return { left, right, root: kadMerge(left, right) };
}

/** "best alone is not a summary": two left segments with the same best give different answers with the same right segment. */
export const BEST_ONLY = { a1: [1, -9], a2: [-9, 1], b: [5] };

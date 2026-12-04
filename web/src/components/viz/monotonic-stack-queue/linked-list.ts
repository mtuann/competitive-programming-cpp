/**
 * Contribution counting with a doubly linked list (the Going Deeper section of the monotonic stack page).
 * Sum of subarray minimums on a[1..n]: visit positions in decreasing (value, position) order; when i is
 * visited, every position still in the list has a smaller key, so its list neighbors are L_i (previous
 * smaller or equal) and R_i (next strictly smaller); add a_i (i - L_i)(R_i - i), then delete i.
 * Every number the page prints is computed here and asserted in linked-list.test.ts.
 */
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';

export const LL_EXAMPLE = [3, 1, 2, 1];

export interface LlStep {
	k: number; // 1-based visit number
	i: number; // position, 1-based
	value: number;
	L: number;
	R: number;
	count: number; // (i - L)(R - i)
	contribution: number;
	deleted: number[]; // positions deleted before this step
}

export function linkedListSteps(a: number[] = LL_EXAMPLE): LlStep[] {
	const n = a.length;
	const prv = Array.from({ length: n + 2 }, (_, i) => Math.max(i - 1, 0));
	const nxt = Array.from({ length: n + 2 }, (_, i) => Math.min(i + 1, n + 1));
	const order = Array.from({ length: n }, (_, i) => i + 1).sort((x, y) => a[y - 1] - a[x - 1] || y - x);
	const deleted: number[] = [];
	return order.map((i, idx) => {
		const L = prv[i];
		const R = nxt[i];
		const count = (i - L) * (R - i);
		const step = { k: idx + 1, i, value: a[i - 1], L, R, count, contribution: a[i - 1] * count, deleted: [...deleted] };
		nxt[L] = R;
		prv[R] = L;
		deleted.push(i);
		return step;
	});
}

/** Sum of subarray minimums by brute force (for the test and the "check" sentence). */
export function bruteMinSum(a: number[]): number {
	let s = 0;
	for (let l = 0; l < a.length; l++) {
		let m = Infinity;
		for (let r = l; r < a.length; r++) {
			m = Math.min(m, a[r]);
			s += m;
		}
	}
	return s;
}

/** Brute force: the position (1-based) that owns subarray [l, r] under the (value, position) order: the leftmost minimum. */
export function owner(a: number[], l: number, r: number): number {
	let best = l;
	for (let i = l; i <= r; i++) if (a[i - 1] < a[best - 1]) best = i;
	return best;
}

const T = {
	en: { title: (s: LlStep) => `visit ${s.k}: i = ${s.i}, neighbors L = ${s.L}, R = ${s.R}`, deleted: 'deleted', current: 'visited now', nb: 'its list neighbors', span: 'starts and ends' },
	vi: { title: (s: LlStep) => `lượt ${s.k}: i = ${s.i}, láng giềng L = ${s.L}, R = ${s.R}`, deleted: 'đã xóa', current: 'đang xét', nb: 'láng giềng trong danh sách', span: 'đầu và cuối' },
} as const;

/** ArrayStrip props for step `k` (1-based) of the example: deleted cells muted, i active, L and R marked. */
export function llStrip(lang: Lang, k: number, a: number[] = LL_EXAMPLE) {
	const s = linkedListSteps(a)[k - 1];
	const marks: Record<number, Mark | undefined> = {};
	for (const d of s.deleted) marks[d - 1] = 'muted';
	if (s.L >= 1) marks[s.L - 1] = 'candidate';
	if (s.R <= a.length) marks[s.R - 1] = 'candidate';
	marks[s.i - 1] = 'active';
	return {
		values: a,
		indexBase: 1,
		marks,
		box: { from: s.L, to: s.R - 2, label: `${s.i - s.L} × ${s.R - s.i}`, mark: 'range' as Mark },
		title: T[lang].title(s),
	};
}

export function llLegend(lang: Lang) {
	const t = T[lang];
	return [
		{ mark: 'active' as Mark, label: t.current },
		{ mark: 'candidate' as Mark, label: t.nb },
		{ mark: 'muted' as Mark, label: t.deleted },
	];
}

/** Figures of the Meet In The Middle page: computed from the model, shared by the EN and VI pages. */
import type { Lang } from '../kit/types';
import type { BitsState } from '../engines/bits/bits';
import { collect } from '../kit/types';
import { EXAMPLE, merge, mitmSteps, subsetSums } from './mitm';

/** Step indices of the worked example used as static figures (ArrayPointersFrame step=...). */
export function figureSteps() {
	const steps = collect(mitmSteps(EXAMPLE, 'en'));
	const idx = (msg: string, k = 0) => steps.map((s, i) => (s.msg === msg ? i : -1)).filter((i) => i >= 0)[k];
	return {
		count: steps.length,
		split: idx('split'),
		leftDone: idx('enumL', 2),
		sorted: idx('sortR'),
		big: idx('big'),
		runs1: idx('runs', 0),
		runs2: idx('runs', 1),
		small: idx('small'),
		end: steps.length - 1,
	};
}

/** The overview: one 6-item subset = a left mask (bits 0..2) and a right mask (bits 3..5). */
export const OVERVIEW_MASK = 0b011001;
export function overview(lang: Lang): { state: BitsState; leftMask: number; rightMask: number; leftSum: number; rightSum: number; total: number } {
	const a = EXAMPLE.a;
	const k = Math.floor(a.length / 2);
	const leftMask = OVERVIEW_MASK & ((1 << k) - 1);
	const rightMask = OVERVIEW_MASK >> k;
	const leftSum = subsetSums(a.slice(0, k))[leftMask];
	const rightSum = subsetSums(a.slice(k))[rightMask];
	const t =
		lang === 'en'
			? { full: 'subset', left: 'left part', right: 'right part', sum: 'sum' }
			: { full: 'tập con', left: 'phần trái', right: 'phần phải', sum: 'tổng' };
	const leftBits: Record<number, 'visited' | null> = {};
	const rightBits: Record<number, 'candidate' | null> = {};
	for (let b = 0; b < a.length; b++) {
		if (b < k) leftBits[b] = (OVERVIEW_MASK >> b) & 1 ? 'visited' : null;
		else rightBits[b] = (OVERVIEW_MASK >> b) & 1 ? 'candidate' : null;
	}
	return {
		leftMask,
		rightMask,
		leftSum,
		rightSum,
		total: leftSum + rightSum,
		state: {
			width: a.length,
			weights: false,
			cellHeaders: [t.sum],
			rows: [
				{ label: t.full, value: OVERVIEW_MASK, note: '', bitMarks: { ...leftBits, ...rightBits }, cells: [leftSum + rightSum], cellMarks: ['done'] },
				{ label: t.left, value: leftMask, note: '', setMark: 'visited', cells: [leftSum] },
				{ label: t.right, value: rightMask << k, note: '', setMark: 'candidate', cells: [rightSum] },
			],
		},
	};
}

/** Numbers printed on the page (asserted in mitm.test.ts). */
export const pageNumbers = () => merge(EXAMPLE);

/** How Far It Scales: list sizes and bytes at n = 40 (8-byte long long). */
export function limits(n = 40) {
	const half = 2 ** Math.floor(n / 2);
	const other = 2 ** (n - Math.floor(n / 2));
	return {
		subsets: 2 ** n,
		half,
		bytesPerHalf: half * 8,
		bytesBoth: (half + other) * 8,
		answerMax: binom(40, 20),
		halfSumMax: 20 * 1e9,
	};
}

export function binom(n: number, k: number): number {
	let r = 1;
	for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
	return Math.round(r);
}

/** The "how far it scales" table: brute force 2^n subsets vs two half lists (long long, 8 bytes each). */
export function scaleTable(ns = [20, 30, 40, 44, 46, 50]) {
	return ns.map((n) => {
		const k = Math.floor(n / 2);
		const lists = 2 ** k + 2 ** (n - k);
		return { n, subsets: 2 ** n, lists, bytes: lists * 8 };
	});
}

/** The counterexample: merges that ignore multiplicity, on the worked example. */
export function wrongCounts(input = EXAMPLE) {
	const { L, R, pairs } = merge(input);
	const inR = new Set(R);
	const perLeftEntry = L.filter((s) => inR.has(input.x - s)).length; // binary_search per left sum
	const distinctPairs = [...new Set(L)].filter((s) => inR.has(input.x - s)).length; // one per value pair
	return { pairs, perLeftEntry, distinctPairs };
}

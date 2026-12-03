/**
 * Figures and printed numbers of the Complexity And Hardness page (EN and VI import the same functions).
 * figures.test.ts asserts every number the prose prints.
 */
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';
import type { DpTableState } from '../engines/dp-table/dp-table';

type LegendItem = { mark: Mark; label: string };

/** The four subset-sum-like CSES problems of the overview, with the limits that decide the route. */
export const PROBLEMS = [
	{ name: 'Meet in the Middle', short: 'MITM', n: 40, X: 1e9 },
	{ name: 'Book Shop', short: 'Book Shop', n: 1000, X: 1e5 },
	{ name: 'Apple Division', short: 'Apple Div.', n: 20, X: 1e10 },
	{ name: 'Money Sums', short: 'Money Sums', n: 100, X: 1e5 },
] as const;

/** Simple operations per second we budget for (about 1e8; we accept up to 2e8 for tight loops). */
export const BUDGET = 2e8;

/** log10 of the work of each route: every subset (n 2^n), meet in the middle (n 2^(n/2)), DP over the number axis (n X). */
export function routeLog10(n: number, X: number) {
	const l2 = Math.log10(2);
	return {
		all: Math.log10(n) + n * l2,
		mitm: Math.log10(n) + (n / 2) * l2,
		dp: Math.log10(n) + Math.log10(X),
	};
}

/** "4.4e13" for small exponents, "10^301" for huge ones (rounded down). */
export function fmtWork(log10: number): string {
	if (log10 > 20) return `10^${Math.floor(log10)}`;
	const e = Math.floor(log10 + 1e-9);
	const m = Math.pow(10, log10 - e);
	const mr = Math.round(m * 10) / 10;
	return mr >= 10 ? `1e${e + 1}` : `${mr.toFixed(1)}e${e}`;
}

const T = {
	en: { routes: ['all: n·2^n', 'MITM: n·2^(n/2)', 'DP: n·X'], corner: 'route', fits: 'fits (≤ 2e8)', no: 'too slow' },
	vi: { routes: ['mọi tập: n·2^n', 'MITM: n·2^(n/2)', 'DP: n·X'], corner: 'cách', fits: 'kịp (≤ 2e8)', no: 'quá chậm' },
} as const;

/** F1 overview: estimated work of three routes on four CSES problems; green = fits, red = too slow. */
export function routeTable(lang: Lang) {
	const keys = ['all', 'mitm', 'dp'] as const;
	const marks: Record<string, Mark | undefined> = {};
	const cells = keys.map((k, r) =>
		PROBLEMS.map((p, c) => {
			const v = routeLog10(p.n, p.X)[k];
			marks[`${r},${c}`] = v <= Math.log10(BUDGET) ? 'done' : 'bad';
			return fmtWork(v);
		}),
	);
	return {
		state: { cells, rowHeaders: [...T[lang].routes], colHeaders: PROBLEMS.map((p) => p.short), corner: T[lang].corner, marks } as DpTableState,
		legend: [
			{ mark: 'done', label: T[lang].fits },
			{ mark: 'bad', label: T[lang].no },
		] as LegendItem[],
	};
}

/** The motivating sample (CSES Meet in the Middle): 4 numbers, target 5, answer 3. */
export const SAMPLE = { t: [1, 2, 3, 2], x: 5 };

/** ways[i][s] = number of subsets of the first i numbers with sum s (s = 0..x). */
export function countTable(t: readonly number[], x: number): number[][] {
	const rows: number[][] = [Array.from({ length: x + 1 }, (_, s) => (s === 0 ? 1 : 0))];
	for (const v of t) {
		const prev = rows[rows.length - 1];
		rows.push(prev.map((w, s) => w + (s >= v ? prev[s - v] : 0)));
	}
	return rows;
}

const W = {
	en: { item: (i: number, v: number) => `+${v} (item ${i})`, none: 'no item', skip: 'skip', corner: 'items \\ sum', left: 'left sums', right: 'right sums' },
	vi: { item: (i: number, v: number) => `+${v} (số ${i})`, none: 'chưa có số', skip: 'bỏ', corner: 'số \\ tổng', left: 'tổng nửa trái', right: 'tổng nửa phải' },
} as const;

/** Worked example, route "DP on the sum": the table filled up to row k (rows after k are empty); the last frame marks the answer. */
export function dpFrame(lang: Lang, k: number) {
	const { t, x } = SAMPLE;
	const all = countTable(t, x);
	const cells = all.map((row, i) => (i <= k ? row : row.map(() => null)));
	const st: DpTableState = {
		cells,
		rowHeaders: all.map((_, i) => (i === 0 ? W[lang].none : W[lang].item(i, t[i - 1]))),
		colHeaders: Array.from({ length: x + 1 }, (_, s) => s),
		corner: W[lang].corner,
		focusRow: k < t.length ? k : null,
	};
	if (k > 0 && k < t.length) {
		// The row just computed reads the row above at s and at s - t[k-1].
		const v = t[k - 1];
		st.active = [k, x] as const;
		st.reads = [
			{ at: [k - 1, x] as const, label: W[lang].skip },
			{ at: [k - 1, x - v] as const, label: `+${v}` },
		];
	}
	if (k === t.length) st.path = [[k, x] as const];
	return { state: st, row: all[k], answer: all[t.length][x] };
}

/** Sorted subset sums of a list. */
export function sortedSums(a: readonly number[]): number[] {
	let s = [0];
	for (const v of a) s = s.concat(s.map((w) => w + v));
	return s.sort((p, q) => p - q);
}

/** Worked example, route "meet in the middle": the two sorted lists with every matching pair marked. */
export function mitmFrame(lang: Lang) {
	const { t, x } = SAMPLE;
	const mid = Math.floor(t.length / 2);
	const L = sortedSums(t.slice(0, mid));
	const R = sortedSums(t.slice(mid));
	const marks: Record<string, Mark | undefined> = {};
	const pairs: [number, number][] = [];
	L.forEach((a, i) =>
		R.forEach((b, j) => {
			if (a + b === x) {
				pairs.push([a, b]);
				marks[`0,${i}`] = 'done';
				marks[`1,${j}`] = 'done';
			}
		}),
	);
	return {
		state: {
			cells: [L, R],
			rowHeaders: [`${W[lang].left} (${t.slice(0, mid).join(', ')})`, `${W[lang].right} (${t.slice(mid).join(', ')})`],
			colHeaders: L.map((_, i) => i),
			corner: '',
			marks,
		} as DpTableState,
		L,
		R,
		pairs,
	};
}

/** Numbers printed in the prose. */
export function numbers() {
	return {
		bookShopDp: 1000 * 1e5,
		mitmAll: Math.pow(2, 40),
		mitmHalf: Math.pow(2, 20),
		mitmBytes: Math.pow(2, 20) * 8,
		mitmDpCells: 40 * 1e9,
		bitsW: Math.log2(1e9),
		appleDiv: 20 * Math.pow(2, 20),
		moneySums: 100 * 1e5,
		moneySumsWords: Math.ceil((100 * 1e5) / 64),
	};
}

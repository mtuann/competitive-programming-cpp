/**
 * Static figures and tables of the recurrences page (EN and VI), computed from recurrences.ts so every
 * number printed on the page comes from code (asserted in recurrences.test.ts).
 */
import type { Lang } from '../kit/types';
import { collect } from '../kit/types';
import type { CallNode, RecursionTreeState } from '../engines/recursion-tree/recursion-tree';
import type { LegendItems } from '../kit/stepper/figure';
import { GAP, TABLE, evalT, fCost, levelSums, lg, ratioAt, treeSteps, type TreeInput } from './recurrences';

const T = {
	en: {
		overview: (s: number[], total: number) => `Merge sort's recursion tree for n = 8 (T(n) = 2T(n/2) + n). Each node is one call: its size, and below it its own work. Level sums: ${s.join(' + ')} = ${total}.`,
		level: (d: number, count: number, size: number, fn: number, sum: number) =>
			`Level ${d}: ${count} call${count > 1 ? 's' : ''} of size ${size}, each doing ${fn} work: level sum ${sum}.`,
		done: 'finished call (below: its own work)',
		current: 'the level being added',
		pending: 'deeper levels, not added yet',
	},
	vi: {
		overview: (s: number[], total: number) => `Cây đệ quy của sắp xếp trộn với n = 8 (T(n) = 2T(n/2) + n). Mỗi nút là một lời gọi: kích thước của nó, và bên dưới là công việc riêng. Tổng các tầng: ${s.join(' + ')} = ${total}.`,
		level: (d: number, count: number, size: number, fn: number, sum: number) =>
			`Tầng ${d}: ${count} lời gọi kích thước ${size}, mỗi lời gọi làm ${fn} việc: tổng tầng ${sum}.`,
		done: 'lời gọi đã xong (bên dưới: công việc riêng)',
		current: 'tầng đang được cộng',
		pending: 'các tầng sâu hơn, chưa cộng',
	},
} as const;

const finalState = (input: TreeInput): RecursionTreeState => collect(treeSteps(input)).at(-1)!.state;

function depthOf(nodes: CallNode[], id: number): number {
	let d = 0;
	for (let p = nodes[id].parent; p !== null; p = nodes[p].parent) d++;
	return d;
}

export const MERGE8: TreeInput = { a: 2, b: 2, f: 'n', n: 8 };
export const KARA4: TreeInput = { a: 3, b: 2, f: 'n', n: 4 };
export const KARA16: TreeInput = { a: 3, b: 2, f: 'n', n: 16 };

/** F1: merge sort's full recursion tree for n = 8 with its level sums. */
export function overview(lang: Lang): { state: RecursionTreeState; caption: string; legend: LegendItems; sums: number[]; total: number } {
	const sums = levelSums(MERGE8);
	const total = sums.reduce((s, v) => s + v, 0);
	return { state: finalState(MERGE8), caption: T[lang].overview(sums, total), legend: [{ mark: 'done', label: T[lang].done }], sums, total };
}

/** Worked example figures: the Karatsuba tree for n = 4, revealed one level at a time. */
export function workedLevels(lang: Lang) {
	const full = finalState(KARA4);
	const sums = levelSums(KARA4);
	const levels = sums.map((sum, d) => {
		const nodes = full.nodes.map((n) => {
			const depth = depthOf(full.nodes, n.id);
			if (depth < d) return { ...n, status: 'returned' as const, mark: 'done' as const };
			if (depth === d) return { ...n, status: 'returned' as const, mark: 'active' as const };
			return { ...n, status: 'pending' as const, mark: 'muted' as const, sub: '' };
		});
		const size = KARA4.n / 2 ** d;
		const count = 3 ** d;
		const legend: LegendItems = [
			...(d > 0 ? [{ mark: 'done' as const, label: T[lang].done }] : []),
			{ mark: 'active', label: T[lang].current },
			...(d < sums.length - 1 ? [{ mark: 'muted' as const, label: T[lang].pending }] : []),
		];
		return { state: { nodes, stack: [] } as RecursionTreeState, caption: T[lang].level(d, count, size, fCost('n', size), sum), legend, count, size, sum };
	});
	return { levels, sums, total: sums.reduce((s, v) => s + v, 0) };
}

/** Level-sum table of the worked example for n = 16 (too many leaves to draw). */
export function karaTable() {
	const sums = levelSums(KARA16);
	return {
		rows: sums.map((sum, j) => ({ j, count: 3 ** j, size: 16 / 2 ** j, sum })),
		total: sums.reduce((s, v) => s + v, 0),
		closed: 3 * 16 ** lg(3) - 2 * 16,
	};
}

/** Exact T(2^k) of 3T(n/2) + n against the closed form 3 n^{log2 3} - 2n = 3^{k+1} - 2^{k+1}. */
export function karaClosed(ks = [1, 2, 3, 4, 10, 20]) {
	return ks.map((k) => {
		const n = 2 ** k;
		return { k, n, exact: evalT(TABLE.find((r) => r.id === 'karatsuba')!.rec, n), closed: 3 ** (k + 1) - 2 ** (k + 1) };
	});
}

const round2 = (x: number) => Math.round(x * 100) / 100;

/** The contest table: T(n) / g(n) at n = 2^10, 2^20, 2^30 (rounded to 2 decimals). */
export function contestTable() {
	return TABLE.map((row) => ({ id: row.id, r10: round2(ratioAt(row, 10)), r20: round2(ratioAt(row, 20)), r30: round2(ratioAt(row, 30)) }));
}

/** Wrong guesses drift: merge sort against n, Karatsuba against n log n, the gap case against n. */
export function drift() {
	const at = (id: string, k: number) => round2(ratioAt(TABLE.find((r) => r.id === id)!, k, 'wrong'));
	return {
		mergeVsN: [10, 20, 30].map((k) => at('merge', k)),
		cdqVsNlogn: [10, 20, 30].map((k) => at('cdq', k)),
	};
}

/** The gap case: ratios against n log log n and against n. */
export function gap() {
	return {
		vsLoglog: [10, 20, 30].map((k) => round2(ratioAt(GAP, k))),
		vsN: [10, 20, 30].map((k) => round2(ratioAt(GAP, k, 'wrong'))),
	};
}

/** Akra-Bazzi: T(n) = T(n/5) + T(7n/10) + n (median of medians). Exponent p and T(n)/n. */
export function akraBazzi() {
	let lo = 0;
	let hi = 1;
	for (let i = 0; i < 100; i++) {
		const p = (lo + hi) / 2;
		if (0.2 ** p + 0.7 ** p > 1) lo = p;
		else hi = p;
	}
	const memo = new Map<number, number>();
	const t = (n: number): number => {
		if (n <= 1) return 1;
		const h = memo.get(n);
		if (h !== undefined) return h;
		const v = t(Math.floor(n / 5)) + t(Math.floor((7 * n) / 10)) + n;
		memo.set(n, v);
		return v;
	};
	const memo2 = new Map<number, number>();
	const u = (n: number): number => {
		if (n <= 1) return 1;
		const h = memo2.get(n);
		if (h !== undefined) return h;
		const v = u(Math.floor(n / 3)) + u(Math.floor((2 * n) / 3)) + n;
		memo2.set(n, v);
		return v;
	};
	return {
		p: Math.round(lo * 1000) / 1000,
		ratios: [1e3, 1e6, 1e9].map((n) => round2(t(n) / n)),
		thirds: [1e3, 1e6, 1e9].map((n) => round2(u(n) / (n * lg(n)))),
	};
}

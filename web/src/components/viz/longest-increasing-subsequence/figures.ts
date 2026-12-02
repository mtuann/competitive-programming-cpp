/**
 * Static figures of the Longest Increasing Subsequence page (EN and VI), computed from the same
 * generators as the visualizers (tails.ts runs lis_length, quadratic.ts runs lis_quadratic) and from a
 * mirror of lis_indices. Nothing is typed by hand: figures.test.ts asserts every number the text prints.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang, type Step } from '../kit/types';
import type { ApFrame } from '../engines/array-pointers/types';
import { LIS_EXAMPLE, lowerBound, tailsDemo, tailsRun } from './tails';
import { quadraticSteps } from './quadratic';
import type { DpTableState } from '../engines/dp-table/dp-table';

/** Mirror of lis_indices (strict = true or false): parent links and the reconstructed indices. */
export function lisIndices(a: number[], strict = true) {
	const tails: number[] = [];
	const tailAt: number[] = [];
	const parent: number[] = a.map(() => -1);
	const upper = (t: number[], x: number) => {
		let lo = 0;
		let hi = t.length;
		while (lo < hi) {
			const mid = (lo + hi) >> 1;
			if (t[mid] <= x) lo = mid + 1;
			else hi = mid;
		}
		return lo;
	};
	a.forEach((x, i) => {
		const k = strict ? lowerBound(tails, x) : upper(tails, x);
		if (k === tails.length) {
			tails.push(x);
			tailAt.push(i);
		} else {
			tails[k] = x;
			tailAt[k] = i;
		}
		parent[i] = k > 0 ? tailAt[k - 1] : -1;
	});
	const seq: number[] = [];
	for (let i = tailAt.length ? tailAt[tailAt.length - 1] : -1; i !== -1; i = parent[i]) seq.push(i);
	seq.reverse();
	return { parent, seq, tails, tailAt };
}

const T = {
	en: {
		a: 'array a',
		end: 'LIS ending at a[i]',
		tails: 'final tails',
		lis: 'one longest increasing subsequence',
		len: 'length of the LIS ending here',
		tailsNote: 'tails: only its size (4) is the answer',
		ceA: 'a = 3 4 5 1',
		ceT: 'final tails',
		ok: 'a real subsequence 3 < 4 < 5',
		bad: '1 comes after 4 and 5 in a',
		parent: 'parent[i] (-1 = none)',
		chain: 'parent links of the answer',
		other: 'not on the chain',
	},
	vi: {
		a: 'mảng a',
		end: 'LIS kết thúc tại a[i]',
		tails: 'tails cuối cùng',
		lis: 'một dãy con tăng dài nhất',
		len: 'độ dài LIS kết thúc tại đây',
		tailsNote: 'tails: chỉ kích thước (4) là đáp án',
		ceA: 'a = 3 4 5 1',
		ceT: 'tails cuối cùng',
		ok: 'một dãy con thật 3 < 4 < 5',
		bad: '1 đứng sau 4 và 5 trong a',
		parent: 'parent[i] (-1 = không có)',
		chain: 'các liên kết parent của đáp án',
		other: 'không nằm trên chuỗi',
	},
} as const;

/** F1: a with one LIS (arcs), the LIS length ending at each index, and the final tails. */
export function overview(lang: Lang): ApFrame {
	const t = T[lang];
	const a = LIS_EXAMPLE;
	const run = tailsRun(a);
	const { seq } = lisIndices(a);
	const marks: Record<number, Mark> = {};
	for (const i of seq) marks[i] = 'done';
	return {
		rows: [
			{ title: t.a, values: [...a], marks, arcs: seq.slice(1).map((i, k) => ({ from: seq[k], to: i, mark: 'done' as Mark })) },
			{ title: t.end, values: [...run.endLen], marks: Object.fromEntries(seq.map((i) => [i, 'done' as Mark])) },
			{ title: t.tails, values: [...run.tails], marks: Object.fromEntries(run.tails.map((_, k) => [k, 'candidate' as Mark])) },
		],
		legend: [
			{ mark: 'done', label: t.lis },
			{ mark: 'candidate', label: t.tailsNote },
		],
	};
}

type Pred = (s: Step<ApFrame>) => boolean;
const at = (steps: Step<ApFrame>[], pred: Pred) => {
	const k = steps.findIndex(pred);
	if (k < 0) throw new Error('figure step not found');
	return k;
};

/** Step numbers (into tailsDemo on its example) shown in the worked example. */
export function tailsFigureSteps() {
	const s = collect(tailsDemo.run(tailsDemo.example, 'en'));
	const write = (i: number) => (x: Step<ApFrame>) => x.vars?.i === i && (x.msg === 'push' || x.msg.startsWith('replace'));
	return {
		total: s.length,
		first: at(s, write(0)),
		search4: at(s, (x) => x.vars?.i === 4 && x.msg.startsWith('search')),
		push2: at(s, write(2)),
		same3: at(s, write(3)),
		push4: at(s, write(4)),
		replace5: at(s, write(5)),
		replace7: at(s, write(7)),
		done: s.length - 1,
	};
}

/** Counterexample: tails is not a subsequence (a = 3 4 5 1 gives tails = [1, 4, 5]). */
export const CE = [3, 4, 5, 1];
export function counterexample(lang: Lang): ApFrame {
	const t = T[lang];
	const run = tailsRun(CE);
	return {
		rows: [
			{ title: t.ceA, values: [...CE], marks: { 0: 'done', 1: 'done', 2: 'done', 3: 'bad' }, arcs: [{ from: 0, to: 1, mark: 'done' }, { from: 1, to: 2, mark: 'done' }] },
			{ title: t.ceT, values: [...run.tails], marks: { 0: 'bad', 1: 'done', 2: 'done' } },
		],
		legend: [
			{ mark: 'done', label: t.ok },
			{ mark: 'bad', label: t.bad },
		],
	};
}

/** Reconstruction (Going Deeper): parent[i] for the example and the chain from the last tail. */
export function parents(lang: Lang): ApFrame {
	const t = T[lang];
	const a = LIS_EXAMPLE;
	const { parent, seq } = lisIndices(a);
	const marks: Record<number, Mark> = {};
	a.forEach((_, i) => (marks[i] = seq.includes(i) ? 'done' : 'muted'));
	const chainArcs = seq.slice(1).map((i, k) => ({ from: i, to: seq[k], mark: 'done' as Mark }));
	return {
		rows: [
			{ title: t.a, values: [...a], marks },
			{ title: t.parent, values: [...parent], marks, arcs: chainArcs },
		],
		legend: [
			{ mark: 'done', label: t.chain },
			{ mark: 'muted', label: t.other },
		],
	};
}

/** Steps of the O(n^2) table on the example (for its static figure in Going Deeper / the exercise). */
export function quadraticFigure(lang: Lang): Step<DpTableState>[] {
	return collect(quadraticSteps(LIS_EXAMPLE, lang));
}

// ---- numbers printed in Why It Works and Going Deeper (asserted in lis.test.ts) ----------------------

/** Counterexample of Why It Works: never replace a tail (append only when x beats the last one). */
export function neverReplace(a: number[]): number {
	const t: number[] = [];
	for (const x of a) if (!t.length || x > t[t.length - 1]) t.push(x);
	return t.length;
}

/** Patience piles: put x on the leftmost pile whose top is >= x, else start a new pile. */
export function patiencePiles(a: number[]): number[][] {
	const piles: number[][] = [];
	for (const x of a) {
		const k = lowerBound(piles.map((p) => p[p.length - 1]), x);
		if (k === piles.length) piles.push([x]);
		else piles[k].push(x);
	}
	return piles;
}

/** Fewest values to change so that a becomes strictly increasing (integers): n - LNDS of a[i] - i. */
export function fewestChanges(a: number[]) {
	const b = a.map((v, i) => v - i);
	return { b, changes: a.length - lisIndices(b, false).seq.length, naive: a.length - lisIndices(a).seq.length };
}

/** Nesting pairs (strict in both): sort by first ascending, ties by second DESCENDING, then strict LIS. */
export function nesting(pairs: [number, number][], tiesDescending = true): number {
	const s = [...pairs].sort((x, y) => x[0] - y[0] || (tiesDescending ? y[1] - x[1] : x[1] - y[1]));
	return lisIndices(s.map((p) => p[1])).seq.length;
}

// ---- memory at the real limits (How Far It Scales; asserted in lis.test.ts) ------------------------------

/** Capacity a vector reaches after n push_backs with doubling growth (libstdc++: 1, 2, 4, ...). */
export const pushCapacity = (n: number) => (n <= 0 ? 0 : 2 ** Math.ceil(Math.log2(n)));

/** Bytes of the largest structures at each problem's limits. int = 4 bytes, long long = 8 bytes. */
export function memoryAtLimits() {
	const cses = 200000; // CSES 1145: only tails (int), filled by push_back
	const lc = 500000; // Library Checker: a and parent sized n, tails / tail_at / seq filled by push_back
	const dpN = 10000; // largest n for the O(n^2) DP: a and dp
	const fw = 200000; // lis-fenwick: a, w, sorted values, dp, Fenwick tree (n + 1), all long long
	return {
		cses: 4 * pushCapacity(cses),
		lc: 4 * (2 * lc + 3 * pushCapacity(lc)),
		dp: (8 + 4) * dpN,
		fenwick: 8 * (4 * fw + fw + 1),
		limit: 256 * 1024 * 1024,
	};
}

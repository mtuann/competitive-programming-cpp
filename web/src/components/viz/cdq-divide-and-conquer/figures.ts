/**
 * Figures and numbers of the CDQ Divide And Conquer page (EN and VI import the same functions).
 * Step figures are steps of cdqDemo picked by message and position; figures.test.ts asserts every number the page prints.
 */
import { collect } from '../kit/types';
import { cdqDemo, CDQ_EXAMPLE } from './cdq';

export function workedSteps() {
	const s = collect(cdqDemo.run(CDQ_EXAMPLE, 'en'));
	const answers = s.map((st, i) => (st.msg.startsWith('answer') ? i : -1)).filter((i) => i >= 0);
	const halves = s.map((st, i) => (st.msg === 'halves' ? i : -1)).filter((i) => i >= 0);
	return {
		init: 0,
		firstAnswer: answers[0], // solve(0, 2): q0 gets A
		zeroAnswer: answers[2], // solve(4, 8): q2 gets nothing from the left half (only q1 there)
		topHalves: halves[halves.length - 1], // solve(0, 8) before the merge
		topQ1: answers[3], // solve(0, 8): q1 gets C and A
		topQ2: answers[4], // solve(0, 8): q2 gets B, C, A (overview)
		done: s.length - 1,
		count: s.length,
		answers,
		halves,
	};
}

/** Point Add Rectangle Sum at N = Q = 1e5 in the worst case (every operation a rectangle): items and costs. */
export function scale(N = 100000, Q = 100000) {
	const items = N + 4 * Q;
	const levels = Math.ceil(Math.log2(items));
	const fenwick = Math.ceil(Math.log2(items)); // compressed c has at most `items` values
	const cdq = items * levels * 2 * fenwick; // per level: each item one add + one undo, or one prefix sum
	const brute = Q * (N + Q); // every query scans every point added so far (upper bound)
	return { items, levels, fenwick, cdq, brute };
}

/** Memory of the solution at the worst case: two Item arrays (40 bytes), two rank arrays, the sorted c, Fenwick, answers. */
export function memory(N = 100000, Q = 100000) {
	const items = N + 4 * Q;
	const parts = { v: items * 40, buf: items * 40, ranks: items * 4 * 2, cs: items * 8, fenwick: (items + 1) * 8, ans: 4 * Q * 8 };
	const total = Object.values(parts).reduce((a, b) => a + b, 0);
	return { items, parts, total };
}

/** Rows of the "fits in 1 second?" table: n items, brute n^2 / 2 pairs vs CDQ 2 n ceil(log2 n)^2. */
export function scaleRows() {
	return [1000, 10000, 100000, 500000].map((n) => {
		const brute = (n * n) / 2;
		const L = Math.ceil(Math.log2(n));
		const cdq = 2 * n * L * L;
		return { n, brute, bruteOk: brute <= 1e8, cdq, cdqOk: cdq <= 1e9 };
	});
}

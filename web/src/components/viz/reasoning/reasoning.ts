/**
 * Model of the reasoning page (CSES 1094 Increasing Array and the proof-tool examples).
 * Pure functions: every number the page prints is computed here and checked in reasoning.test.ts.
 */

export const EXAMPLE_X = [3, 2, 5, 1, 7];
export const EXERCISE_X = [4, 1, 3, 2, 6, 5];

export interface ScanRow {
	/** 1-based position. */
	i: number;
	x: number;
	/** need after the step = max(x_1..x_i) = the repaired value of position i. */
	need: number;
	/** cost of this step = need - x. */
	cost: number;
	/** moves after the step. */
	moves: number;
}

/** The greedy scan of the solution, one row per position (the invariant (I) after each step). */
export function scan(x: number[]): ScanRow[] {
	const rows: ScanRow[] = [];
	let need = 0;
	let moves = 0;
	x.forEach((v, k) => {
		if (k === 0) need = v;
		need = Math.max(need, v);
		moves += need - v;
		rows.push({ i: k + 1, x: v, need, cost: need - v, moves });
	});
	return rows;
}

export const answer = (x: number[]) => (x.length ? scan(x)[x.length - 1].moves : 0);
export const repaired = (x: number[]) => scan(x).map((r) => r.need);

/** Mistake 1: compare with the original neighbour, not with the repaired one. */
export function wrongNeighbour(x: number[]): number {
	let moves = 0;
	for (let i = 1; i < x.length; i++) if (x[i] < x[i - 1]) moves += x[i - 1] - x[i];
	return moves;
}

/** Mistake 2: overwrite need with the current value after a repair. */
export function wrongOverwrite(x: number[]): number {
	let need = x[0];
	let moves = 0;
	for (const v of x) {
		if (v < need) moves += need - v;
		need = v;
	}
	return moves;
}

/** Brute force over repaired arrays whose values are input values (like increasingarray.brute.cpp). */
export function bruteIncreasesOnly(x: number[]): number {
	const vals = [...new Set(x)].sort((a, b) => a - b);
	// best[j] = cheapest repair of the prefix ending with value vals[j]
	let best = vals.map((v) => (v >= x[0] ? v - x[0] : Infinity));
	for (let i = 1; i < x.length; i++) {
		let run = Infinity;
		best = vals.map((v, j) => {
			run = Math.min(run, best[j]);
			return v >= x[i] ? run + v - x[i] : Infinity;
		});
	}
	return Math.min(...best);
}

/** Cheapest nondecreasing array when each +1 or -1 costs one move (targets among input values suffice). */
export function bruteBothWays(x: number[]): number {
	const vals = [...new Set(x)].sort((a, b) => a - b);
	let best = vals.map((v) => Math.abs(v - x[0]));
	for (let i = 1; i < x.length; i++) {
		let run = Infinity;
		best = vals.map((v, j) => {
			run = Math.min(run, best[j]);
			return run + Math.abs(v - x[i]);
		});
	}
	return Math.min(...best);
}

/** Strictly increasing, only increases: need = max(need + 1, x). */
export function strictAnswer(x: number[]): number {
	let need = -Infinity;
	let moves = 0;
	for (const v of x) {
		need = Math.max(need + 1, v);
		moves += need - v;
	}
	return moves;
}

/** Number of inversions = swaps done by bubble sort. */
export function inversions(a: number[]): number {
	let c = 0;
	for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (a[i] > a[j]) c++;
	return c;
}

export type Interval = [number, number];

/** Greedy interval scheduling with a sort key; an interval may start when the previous one ends. */
export function greedyCount(iv: Interval[], key: 'start' | 'length' | 'end'): number {
	const k = (x: Interval) => (key === 'start' ? x[0] : key === 'end' ? x[1] : x[1] - x[0]);
	const sorted = [...iv].sort((p, q) => k(p) - k(q));
	const taken: Interval[] = [];
	for (const x of sorted) if (taken.every((t) => x[0] >= t[1] || t[0] >= x[1])) taken.push(x);
	return taken.length;
}

/** Maximum number of pairwise non-overlapping intervals, by trying every subset. */
export function bruteMaxDisjoint(iv: Interval[]): number {
	let best = 0;
	for (let mask = 0; mask < 1 << iv.length; mask++) {
		const pick = iv.filter((_, i) => mask & (1 << i));
		const ok = pick.every((p, i) => pick.every((q, j) => i === j || p[1] <= q[0] || q[1] <= p[0]));
		if (ok) best = Math.max(best, pick.length);
	}
	return best;
}

export const START_TRAP: Interval[] = [
	[1, 10],
	[2, 3],
	[4, 5],
];
export const SHORT_TRAP: Interval[] = [
	[1, 5],
	[4, 7],
	[6, 10],
];

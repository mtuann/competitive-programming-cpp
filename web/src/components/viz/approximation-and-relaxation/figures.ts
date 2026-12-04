/**
 * Static figures and printed numbers of the Approximation And Relaxation page (EN and VI), computed from the
 * same code as the visualizer. figures.test.ts asserts every number the text prints.
 */
import { collect } from '../kit/types';
import { lptDemo, lsDemo, LPT_EXAMPLE, LS_EXAMPLE } from './lpt';

/** Step indices of the LPT demo on the page's example. */
export function lptFigureSteps() {
	const s = collect(lptDemo.run(LPT_EXAMPLE, 'en'));
	return { total: s.length, sorted: 0, firstThree: 3, beforeLast: s.length - 3, last: s.length - 2, done: s.length - 1 };
}
/** Step indices of the list-scheduling demo on its bad order. */
export function lsFigureSteps() {
	const s = collect(lsDemo.run(LS_EXAMPLE, 'en'));
	return { total: s.length, units: 6, done: s.length - 1 };
}

// ---- MAX-SAT by conditional expectations ------------------------------------------------------------

/** The page's 3-CNF: (x1 ∨ x2 ∨ x3)(¬x1 ∨ x2 ∨ ¬x3)(x1 ∨ ¬x2 ∨ x3)(¬x1 ∨ ¬x2 ∨ ¬x3). */
export const SAT_EXAMPLE: number[][] = [
	[1, 2, 3],
	[-1, 2, -3],
	[1, -2, 3],
	[-1, -2, -3],
];

/** E[# satisfied clauses] when x_1..x_k are fixed by `fixed` and the rest are fair coins, an exact multiple of 1 / 2^n. */
export function expectation(clauses: number[][], n: number, fixed: (boolean | undefined)[]): number {
	let total = 0;
	for (let mask = 0; mask < 1 << n; mask++) {
		let ok = true;
		for (let v = 1; v <= n; v++) if (fixed[v] !== undefined && ((mask >> (v - 1)) & 1) !== (fixed[v] ? 1 : 0)) ok = false;
		if (!ok) continue;
		let free = 0;
		for (let v = 1; v <= n; v++) if (fixed[v] === undefined) free++;
		const weight = 1 / (1 << free);
		for (const c of clauses) if (c.some((l) => ((mask >> (Math.abs(l) - 1)) & 1) === (l > 0 ? 1 : 0))) total += weight;
	}
	return total;
}

/** The derandomization table: for each variable, E if set true, E if set false, and the choice (ties: true). */
export function derandomize(clauses: number[][], n: number) {
	const fixed: (boolean | undefined)[] = Array(n + 1).fill(undefined);
	const rows: { v: number; eTrue: number; eFalse: number; pick: boolean }[] = [];
	const start = expectation(clauses, n, fixed);
	for (let v = 1; v <= n; v++) {
		fixed[v] = true;
		const eTrue = expectation(clauses, n, fixed);
		fixed[v] = false;
		const eFalse = expectation(clauses, n, fixed);
		fixed[v] = eTrue >= eFalse;
		rows.push({ v, eTrue, eFalse, pick: fixed[v]! });
	}
	const x = fixed.slice(1) as boolean[];
	const satisfied = clauses.filter((c) => c.some((l) => x[Math.abs(l) - 1] === l > 0)).length;
	return { start, rows, x, satisfied };
}

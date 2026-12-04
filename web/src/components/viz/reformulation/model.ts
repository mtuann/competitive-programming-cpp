/**
 * Model of the Reformulation page's motivating problem, Codeforces 713C (strictly increasing with the fewest
 * ±1 operations), and of the small counterexamples the page prints. Index convention: a[1..n], stored
 * 0-based here; position i (1-based) is shifted by i.
 */
export const SAMPLE1 = [2, 1, 5, 11, 5, 9, 11];
export const SAMPLE2 = [5, 4, 3, 2, 1];

/** Rewrite 1: b_i = a_i − i (1-based i). */
export const shift = (a: number[]) => a.map((x, k) => x - (k + 1));

/** Rewrite 2: the sorted distinct shifted values. */
export const candidates = (b: number[]) => [...new Set(b)].sort((x, y) => x - y);

export interface DpRun {
	b: number[];
	v: number[];
	/** rows[i][k] = least cost of b_1..b_{i+1} with b_{i+1} = v[k] (after the prefix-minimum step). */
	rows: number[][];
	answer: number;
	/** One optimal non-decreasing b and the strictly increasing c = b + i. */
	fit: number[];
	target: number[];
}

/** The kit's DP over the candidates, plus a reconstruction. */
export function solve(a: number[], useShift = true): DpRun {
	const b = useShift ? shift(a) : [...a];
	const v = candidates(b);
	const rows: number[][] = [v.map((x) => Math.abs(b[0] - x))];
	for (let i = 1; i < b.length; i++) {
		const prev = rows[i - 1];
		let best = Infinity;
		rows.push(v.map((x, k) => ((best = Math.min(best, prev[k])), best + Math.abs(b[i] - x))));
	}
	const last = rows[rows.length - 1];
	const answer = Math.min(...last);
	// Walk back: the last value is the leftmost minimum; each earlier one the largest candidate at or below it
	// that gives the needed cost (this reproduces the target printed in the official note).
	const pick: number[] = [];
	let k = last.indexOf(answer);
	for (let i = b.length - 1; i >= 0; i--) {
		pick.unshift(k);
		if (i === 0) break;
		const need = rows[i][k] - Math.abs(b[i] - v[k]);
		k = rows[i - 1].findLastIndex((x, kk) => kk <= k && x === need);
	}
	const fit = pick.map((kk) => v[kk]);
	return { b, v, rows, answer, fit, target: useShift ? fit.map((x, i) => x + i + 1) : fit };
}

/** Brute force without either rewrite: every strictly increasing c with values in [m − n, M + n]. */
export function bruteStrict(a: number[]): number {
	const n = a.length;
	const lo = Math.min(...a) - n;
	const hi = Math.max(...a) + n;
	let f = new Map<number, number>();
	for (let c = lo; c <= hi; c++) f.set(c, Math.abs(a[0] - c));
	for (let i = 1; i < n; i++) {
		const g = new Map<number, number>();
		let best = Infinity;
		for (let c = lo; c <= hi; c++) {
			g.set(c, best + Math.abs(a[i] - c));
			best = Math.min(best, f.get(c)!);
		}
		f = g;
	}
	return Math.min(...f.values());
}

/** Wrong idea: a strict DP whose values are only the original a_j (Infinity when no strict choice exists). */
export function strictOverInputValues(a: number[]): number {
	const v = candidates(a);
	let f = v.map((x) => Math.abs(a[0] - x));
	for (let i = 1; i < a.length; i++) {
		let best = Infinity;
		f = v.map((x, k) => {
			const val = best + Math.abs(a[i] - x);
			best = Math.min(best, f[k]);
			return val;
		});
	}
	return Math.min(...f);
}

/** Wrong idea: raise like Increasing Array (only increases, each to at least prev + 1). */
export function raiseOnly(a: number[]): number {
	let prev = -Infinity;
	let cost = 0;
	for (const x of a) {
		const c = Math.max(x, prev + 1);
		cost += c - x;
		prev = c;
	}
	return cost;
}

/** Manhattan distance between the farthest pair: by definition, by the rotation, and the wrong formula. */
export type Pt = [number, number];
export const MANHATTAN_PTS: Pt[] = [
	[0, 0],
	[3, 1],
	[1, 3],
];
export function farthestBrute(p: Pt[]): number {
	let best = 0;
	for (const [x1, y1] of p) for (const [x2, y2] of p) best = Math.max(best, Math.abs(x1 - x2) + Math.abs(y1 - y2));
	return best;
}
export function farthestRotated(p: Pt[]): number {
	const u = p.map(([x, y]) => x + y);
	const w = p.map(([x, y]) => x - y);
	return Math.max(Math.max(...u) - Math.min(...u), Math.max(...w) - Math.min(...w));
}
export function farthestWrong(p: Pt[]): number {
	const xs = p.map(([x]) => x);
	const ys = p.map(([, y]) => y);
	return Math.max(...xs) - Math.min(...xs) + (Math.max(...ys) - Math.min(...ys));
}

/** Pairs i < j with a_i + a_j > b_i + b_j: brute force, and after c = a − b and sorting (two pointers). */
export function topicsBrute(a: number[], b: number[]): number {
	let n = 0;
	for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (a[i] + a[j] > b[i] + b[j]) n++;
	return n;
}
export function topicsSorted(a: number[], b: number[]): number {
	const c = a.map((x, i) => x - b[i]).sort((x, y) => x - y);
	let n = 0;
	let l = 0;
	let r = c.length - 1;
	while (l < r) {
		if (c[l] + c[r] > 0) {
			n += r - l;
			r--;
		} else l++;
	}
	return n;
}
/** Inversions i < j with a_i > a_j: an order-dependent count that sorting destroys. */
export function inversions(a: number[]): number {
	let n = 0;
	for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (a[i] > a[j]) n++;
	return n;
}

/** Wrong idea (the injected bug): the DP on the shifted b, but with the candidates taken from the input a. */
export function solveCandidatesFromInput(a: number[]): number {
	const b = shift(a);
	const v = candidates(a);
	let f = v.map((x) => Math.abs(b[0] - x));
	for (let i = 1; i < b.length; i++) {
		let best = Infinity;
		f = v.map((x, k) => ((best = Math.min(best, f[k])), best + Math.abs(b[i] - x)));
	}
	return Math.min(...f);
}

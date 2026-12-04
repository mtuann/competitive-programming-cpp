/**
 * The numbers of the Extremal Principle And Pigeonhole page, computed (never typed): Modulo Sum by
 * prefix remainders (pigeonhole) and by the remainder DP, Interesting Subarray by the shortest witness
 * (extremal), and the small checks of the Going Deeper variants. model.test.ts checks them against
 * brute forces.
 */

/** Worked example, part A: n >= m, so two prefix remainders collide. */
export const PIGEON = { a: [3, 4, 6, 2, 5], m: 5 };
/** Worked example, part B: sample 3 of Codeforces 577B, n < m, solved by the remainder DP. */
export const DP_SAMPLE = { a: [3, 1, 1, 3], m: 6 };
/** Worked example, part C (extremal): an array for Interesting Subarray. */
export const EXTREMAL = [2, 3, 4, 6, 5, 7];

const mod = (x: number, m: number) => ((x % m) + m) % m;

/** Prefix sums P[0..n] and their remainders modulo m. */
export function prefixes(a: number[], m: number) {
	const P = [0];
	for (const x of a) P.push(P[P.length - 1] + x);
	return { P, rem: P.map((p) => mod(p, m)) };
}

/** The first j whose prefix remainder already appeared, with the earlier index i: block a[i+1..j]. */
export function firstCollision(a: number[], m: number) {
	const { rem } = prefixes(a, m);
	const seen = new Map<number, number>();
	for (let j = 0; j < rem.length; j++) {
		const i = seen.get(rem[j]);
		if (i !== undefined) return { i, j, r: rem[j] };
		seen.set(rem[j], j);
	}
	return null;
}

/** Which prefix indices fall into each remainder box, scanning P[0..upto]. */
export function boxes(a: number[], m: number, upto: number) {
	const { rem } = prefixes(a, m);
	const b: number[][] = Array.from({ length: m }, () => []);
	for (let j = 0; j <= upto; j++) b[rem[j]].push(j);
	return b;
}

/** The remainder DP of the solution: rows[k] = remainders of non-empty subsets of the first k + 1 items. */
export function remainderRows(a: number[], m: number) {
	let reach = new Array<boolean>(m).fill(false);
	const rows: boolean[][] = [];
	for (const x of a) {
		const r = mod(x, m);
		const next = reach.slice();
		next[r] = true;
		for (let s = 0; s < m; s++) if (reach[s]) next[(s + r) % m] = true;
		reach = next;
		rows.push(reach.slice());
	}
	return rows;
}

/** The page's solution: the pigeonhole shortcut, then the DP. */
export function moduloSum(a: number[], m: number) {
	if (a.length >= m) return true;
	const rows = remainderRows(a, m);
	return rows.length > 0 && rows[rows.length - 1][0];
}

/** Wrong Reasoning: a DP updated in place, so one item can be used again in the same round. */
export function moduloSumInPlace(a: number[], m: number) {
	const reach = new Array<boolean>(m).fill(false);
	for (const x of a) {
		const r = mod(x, m);
		reach[r] = true;
		for (let s = 0; s < m; s++) if (reach[s]) reach[(s + r) % m] = true;
	}
	return reach[0];
}

/** Brute force: every non-empty subset. */
export function moduloSumBrute(a: number[], m: number) {
	const n = a.length;
	for (let mask = 1; mask < 1 << n; mask++) {
		let s = 0;
		for (let i = 0; i < n; i++) if ((mask >> i) & 1) s += a[i];
		if (s % m === 0) return true;
	}
	return false;
}

/** A subset found by the DP, as 1-based positions (for the worked example's last row). */
export function witnessSubset(a: number[], m: number): number[] | null {
	// parent pointers over (item, remainder)
	const n = a.length;
	type Cell = { from: number | null; used: boolean } | null;
	const table: Cell[][] = [];
	let prev: Cell[] = new Array(m).fill(null);
	for (let k = 0; k < n; k++) {
		const r = mod(a[k], m);
		const cur: Cell[] = prev.map((c) => (c ? { from: null, used: false } : null));
		if (!cur[r]) cur[r] = { from: -1, used: true };
		for (let s = 0; s < m; s++) if (prev[s] && !cur[(s + r) % m]) cur[(s + r) % m] = { from: s, used: true };
		table.push(cur);
		prev = cur;
	}
	if (!prev[0]) return null;
	const pos: number[] = [];
	let s = 0;
	for (let k = n - 1; k >= 0; k--) {
		const c = table[k][s]!;
		if (!c.used) continue;
		pos.push(k + 1);
		if (c.from === -1) break;
		s = c.from!;
	}
	return pos.reverse();
}

/** Interesting Subarray: good when max - min >= length. */
export function isGood(a: number[], l: number, r: number) {
	const part = a.slice(l, r + 1);
	return Math.max(...part) - Math.min(...part) >= part.length;
}

/** The shortest good subarray by brute force (0-based inclusive), or null. */
export function shortestGood(a: number[]) {
	let best: [number, number] | null = null;
	for (let l = 0; l < a.length; l++)
		for (let r = l; r < a.length; r++)
			if (isGood(a, l, r) && (!best || r - l < best[1] - best[0])) best = [l, r];
	return best;
}

/** The O(n) answer the extremal argument gives: an adjacent pair with |difference| >= 2. */
export function adjacentWitness(a: number[]): [number, number] | null {
	for (let i = 0; i + 1 < a.length; i++) if (Math.abs(a[i + 1] - a[i]) >= 2) return [i, i + 1];
	return null;
}

/** Erdős–Szekeres check: longest increasing and decreasing subsequence lengths (O(n^2)). */
export function longestMonotone(a: number[]) {
	const inc = a.map(() => 1);
	const dec = a.map(() => 1);
	for (let j = 0; j < a.length; j++)
		for (let i = 0; i < j; i++) {
			if (a[i] < a[j]) inc[j] = Math.max(inc[j], inc[i] + 1);
			if (a[i] > a[j]) dec[j] = Math.max(dec[j], dec[i] + 1);
		}
	return { inc: Math.max(0, ...inc), dec: Math.max(0, ...dec), pairs: a.map((_, i) => [inc[i], dec[i]] as [number, number]) };
}

/**
 * Three Pairwise Maximums (extremal): the largest of a, b, c is the maximum of both pairs it is in, so it
 * appears at least twice among x, y, z. If it does, (max, min, min) in a suitable order works.
 */
export function threeMax(x: number, y: number, z: number): [number, number, number] | null {
	const s = [x, y, z].sort((p, q) => p - q);
	if (s[1] !== s[2]) return null;
	const [lo, hi] = [s[0], s[2]];
	for (const t of [[hi, lo, lo], [lo, hi, lo], [lo, lo, hi]] as [number, number, number][]) {
		const [a, b, c] = t;
		if (Math.max(a, b) === x && Math.max(a, c) === y && Math.max(b, c) === z) return t;
	}
	return null;
}

/** Brute force for Three Pairwise Maximums over values 1..V. */
export function threeMaxBrute(x: number, y: number, z: number, V: number) {
	for (let a = 1; a <= V; a++)
		for (let b = 1; b <= V; b++)
			for (let c = 1; c <= V; c++) if (Math.max(a, b) === x && Math.max(a, c) === y && Math.max(b, c) === z) return true;
	return false;
}

/** Maximal Intersection: remove one segment, maximize the length of the intersection (0 if empty). */
export function maxIntersectionBrute(seg: [number, number][]) {
	let best = 0;
	for (let skip = 0; skip < seg.length; skip++) {
		let L = -Infinity;
		let R = Infinity;
		seg.forEach(([l, r], i) => {
			if (i !== skip) {
				L = Math.max(L, l);
				R = Math.min(R, r);
			}
		});
		best = Math.max(best, R - L);
	}
	return best;
}

/** The extremal version: only the segment with the largest left end or the smallest right end can matter. */
export function maxIntersectionExtremal(seg: [number, number][]) {
	let iL = 0;
	let iR = 0;
	seg.forEach(([l, r], i) => {
		if (l > seg[iL][0]) iL = i;
		if (r < seg[iR][1]) iR = i;
	});
	const without = (skip: number) => {
		let L = -Infinity;
		let R = Infinity;
		seg.forEach(([l, r], i) => {
			if (i !== skip) {
				L = Math.max(L, l);
				R = Math.min(R, r);
			}
		});
		return Math.max(0, R - L);
	};
	return Math.max(without(iL), without(iR));
}

/**
 * Model of the bit-tricks page: the same operations as templates/foundations/bit-tricks.cpp and the
 * Apple Division solution, on small numbers (JS numbers are exact up to 2^53, far more than needed here).
 */

/** Weights of the Apple Division sample, apple i = bit i. */
export const SAMPLE_P = [3, 2, 7, 4, 1];

/** Bit i of mask (0 or 1). */
export const bit = (mask: number, i: number) => (mask >> i) & 1;

/** Bits of mask from bit n-1 (left) down to bit 0 (right), like a binary number. */
export const bitsHighToLow = (mask: number, n: number) => Array.from({ length: n }, (_, c) => bit(mask, n - 1 - c));

/** Binary string with n digits. */
export const bin = (mask: number, n: number) => mask.toString(2).padStart(n, '0');

/** Lowest set bit as a value: x & -x (0 for x = 0). */
export const lowbit = (x: number) => x & -x;

/** Index of the lowest set bit (x != 0). */
export const lowestIndex = (x: number) => Math.log2(lowbit(x));

export const popcount = (x: number) => {
	let c = 0;
	for (let m = x; m; m &= m - 1) c++;
	return c;
};

/** Items (weights) of group A for a mask: bit i set means p[i] is in A, listed by increasing i. */
export const groupA = (mask: number, p = SAMPLE_P) => p.filter((_, i) => bit(mask, i));

/** Weight of group A, summed bit by bit like appledivision.cpp. */
export const weightA = (mask: number, p = SAMPLE_P) => groupA(mask, p).reduce((s, x) => s + x, 0);

export const total = (p = SAMPLE_P) => p.reduce((s, x) => s + x, 0);

/** |total - 2a| for one mask. */
export const diffOf = (mask: number, p = SAMPLE_P) => Math.abs(total(p) - 2 * weightA(mask, p));

/** The Apple Division answer by the mask loop. */
export function appleDivision(p = SAMPLE_P) {
	let best = total(p);
	for (let mask = 0; mask < 1 << p.length; mask++) best = Math.min(best, diffOf(mask, p));
	return best;
}

/** All masks reaching the optimum, increasing. */
export const bestMasks = (p = SAMPLE_P) => {
	const best = appleDivision(p);
	return Array.from({ length: 1 << p.length }, (_, m) => m).filter((m) => diffOf(m, p) === best);
};

/** subset_sums of the template: one addition per mask, reusing mask ^ lowbit(mask). */
export function subsetSums(w: number[]) {
	const sum = Array<number>(1 << w.length).fill(0);
	for (let mask = 1; mask < 1 << w.length; mask++) {
		const low = lowbit(mask);
		sum[mask] = sum[mask ^ low] + w[lowestIndex(low)];
	}
	return sum;
}

/** for_each_submask of the template: every submask of M in decreasing order, ending with 0. */
export function submasks(M: number) {
	const out: number[] = [];
	for (let sub = M; ; sub = (sub - 1) & M) {
		out.push(sub);
		if (sub === 0) break;
	}
	return out;
}

/** The broken loop without & M: sub = sub - 1, stopped at the first value that is not a submask (or after `limit`). */
export function submasksWithoutAnd(M: number, limit = 16) {
	const out: number[] = [];
	for (let sub = M; sub >= 0 && out.length < limit; sub--) {
		out.push(sub);
		if ((sub & M) !== sub) break;
	}
	return out;
}

/** Greedy: heaviest first, each apple into the lighter group. Returns the two group sums. */
export function greedy(p: number[]) {
	const sorted = [...p].sort((x, y) => y - x);
	let a = 0;
	let b = 0;
	for (const x of sorted) {
		if (a <= b) a += x;
		else b += x;
	}
	return { a, b, diff: Math.abs(a - b) };
}

export const factorial = (n: number) => Array.from({ length: n }, (_, i) => i + 1).reduce((s, x) => s * x, 1);

/** Sum over all masks of 2^popcount: the number of (mask, submask) pairs, equal to 3^n. */
export const submaskPairs = (n: number) => Array.from({ length: 1 << n }, (_, m) => 1 << popcount(m)).reduce((s, x) => s + x, 0);

/**
 * Model of the C++ language page: std::sort + std::unique on the Distinct Numbers sample, the integer
 * limits, and the numbers of the limits table. Every number the page prints is computed here and
 * checked in cpp-language.test.ts.
 */

export const SAMPLE = [2, 3, 2, 2, 3];

/** std::unique: keeps the first element of every block of equal adjacent elements, returns the new end. */
export function unique<T>(a: T[]): { kept: T[]; end: number } {
	const kept: T[] = [];
	for (const v of a) if (kept.length === 0 || kept[kept.length - 1] !== v) kept.push(v);
	return { kept, end: kept.length };
}

export const sorted = (a: number[]) => [...a].sort((x, y) => x - y);
export const distinctCount = (a: number[]) => new Set(a).size;

/** Brute force: count positions whose value does not appear earlier; also the number of comparisons. */
export function bruteDistinct(a: number[]): { count: number; comparisons: number } {
	let count = 0;
	let comparisons = 0;
	for (let i = 0; i < a.length; i++) {
		let seen = false;
		for (let j = 0; j < i; j++) {
			comparisons++;
			if (a[j] === a[i]) seen = true;
		}
		if (!seen) count++;
	}
	return { count, comparisons };
}

/** Block number (1-based) of every element of a sorted array. */
export function blocks(s: number[]): number[] {
	const out: number[] = [];
	s.forEach((v, i) => out.push(i === 0 ? 1 : out[i - 1] + (v !== s[i - 1] ? 1 : 0)));
	return out;
}

export const INT_MAX = 2 ** 31 - 1;
export const LL_MAX = 2n ** 63n - 1n;
export const I128_MAX = 2n ** 127n - 1n;

/** The Collatz-style sequence of CSES 1068 Weird Algorithm: its largest value. */
export function weirdPeak(n: number): number {
	let x = n;
	let peak = n;
	while (x !== 1) {
		x = x % 2 === 0 ? x / 2 : 3 * x + 1;
		peak = Math.max(peak, x);
	}
	return peak;
}

/** Length (number of printed values) of the Weird Algorithm sequence from n. */
export function weirdLength(n: number): number {
	let x = n;
	let len = 1;
	while (x !== 1) {
		x = x % 2 === 0 ? x / 2 : 3 * x + 1;
		len++;
	}
	return len;
}

/** Signed 32-bit wrap-around of an exact product (what the overflowing int usually holds). */
export function wrap32(v: bigint): number {
	return Number(BigInt.asIntN(32, v));
}

/** One row of the limits table: n, brute n^2/2, sort n log2 n. */
export function limitsRow(n: number) {
	return { n, brute: (n * n) / 2, sort: n * Math.log2(n) };
}
export const LIMIT_NS = [1e3, 1e4, 1e5, 2e5, 1e6];

/** "5·10⁵"-style rendering with `digits` significant digits after the point (0 or 1). */
export function sci(v: number, digits = 0): string {
	const sup = (s: string) => s.replace(/[-\d]/g, (d) => '⁻⁰¹²³⁴⁵⁶⁷⁸⁹'['-0123456789'.indexOf(d)]);
	let e = Math.floor(Math.log10(v));
	let m = Number((v / 10 ** e).toFixed(digits));
	if (m >= 10) {
		m /= 10;
		e += 1;
	}
	const ms = digits ? m.toFixed(digits) : String(m);
	return ms === '1' && digits === 0 ? `10${sup(String(e))}` : `${ms}·10${sup(String(e))}`;
}

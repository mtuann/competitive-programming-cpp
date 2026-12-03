/**
 * Applications of the Z-function shown on the Z-Function page (matching by concatenation, borders,
 * periods, Z -> prefix function, matching with at most one mismatch). Each follows the C++ on the page;
 * figures.test.ts checks them against brute force and asserts the numbers the page prints.
 */
import { zFunction } from '../engines/strings/types';

/** Occurrences of p in t from z of p + '#' + t: positions i of t with z[m + 1 + i] = m. */
export function zMatches(p: string, t: string): number[] {
	const m = p.length;
	const z = zFunction(`${p}#${t}`).z;
	const out: number[] = [];
	for (let i = 0; i + m <= t.length; i += 1) if (z[m + 1 + i] === m) out.push(i);
	return out;
}

/** ext[i] = longest common prefix of p and t[i, n), from the same concatenation. */
export function lcpWithPattern(p: string, t: string): number[] {
	const z = zFunction(`${p}#${t}`).z;
	return [...t].map((_, i) => z[p.length + 1 + i]);
}

/** Border lengths of s, increasing: n - i for every i with i + z[i] = n. */
export function zBorders(s: string): number[] {
	const n = s.length;
	const z = zFunction(s).z;
	const out: number[] = [];
	for (let i = n - 1; i >= 1; i -= 1) if (i + z[i] === n) out.push(n - i);
	return out;
}

/** Periods p (partial last block allowed), increasing; and the ones with full tiling (n % p == 0). */
export function zPeriods(s: string) {
	const n = s.length;
	const z = zFunction(s).z;
	const all: number[] = [];
	for (let p = 1; p < n; p += 1) if (p + z[p] === n) all.push(p);
	all.push(n);
	return { all, full: all.filter((p) => n % p === 0) };
}

/** Prefix function from the Z array in O(n). */
export function piFromZ(s: string): number[] {
	const n = s.length;
	const z = zFunction(s).z;
	const pi = new Array(n).fill(0);
	for (let i = 1; i < n; i += 1)
		for (let j = z[i] - 1; j >= 0; j -= 1) {
			if (pi[i + j] > 0) break;
			pi[i + j] = j + 1;
		}
	return pi;
}

const rev = (s: string) => [...s].reverse().join('');

/** Start positions where p occurs in t with at most one mismatch: forward LCP + backward LCS >= m - 1. */
export function oneMismatch(p: string, t: string): number[] {
	const m = p.length;
	const n = t.length;
	const fwd = lcpWithPattern(p, t);
	const bwdRev = lcpWithPattern(rev(p), rev(t)); // bwdRev[j] = common suffix of p and t[0, n - j)
	const out: number[] = [];
	for (let i = 0; i + m <= n; i += 1) {
		const suffix = bwdRev[n - (i + m)];
		if (fwd[i] + suffix >= m - 1) out.push(i);
	}
	return out;
}

/**
 * Applications of the prefix function shown in the KMP page's Going Deeper layer (borders, periods, prefix
 * occurrences, the prefix automaton, distinct substrings). Each follows the C++ on the page line by line;
 * figures.test.ts checks them against brute force and asserts the numbers the page prints.
 */
import { prefixFunction } from '../engines/strings/types';

/** All border lengths of s, longest first: pi[n-1], pi[pi[n-1]-1], ... */
export function borders(s: string): number[] {
	const pi = prefixFunction(s).pi;
	const out: number[] = [];
	for (let b = s.length ? pi[s.length - 1] : 0; b > 0; b = pi[b - 1]) out.push(b);
	return out;
}

/** All periods p (1 <= p <= n, the last block may be partial), increasing: n - b for every border b, then n. */
export const periods = (s: string) => [...borders(s).map((b) => s.length - b), s.length];

/** cnt[k] = number of occurrences of the prefix of length k in s (k = 1..n); cnt[0] unused (0). */
export function prefixOccurrences(s: string): number[] {
	const n = s.length;
	const pi = prefixFunction(s).pi;
	const cnt = new Array(n + 1).fill(0);
	for (let i = 0; i < n; i += 1) cnt[pi[i]] += 1;
	for (let k = n - 1; k > 0; k -= 1) cnt[pi[k - 1]] += cnt[k];
	for (let k = 1; k <= n; k += 1) cnt[k] += 1;
	cnt[0] = 0;
	return cnt;
}

/** Prefix automaton of p over `alphabet`: aut[j][c] = next matched length from state j (0..m). */
export function automaton(p: string, alphabet: string): number[][] {
	const m = p.length;
	const pi = prefixFunction(p).pi;
	const aut: number[][] = [];
	for (let j = 0; j <= m; j += 1) {
		aut.push([...alphabet].map((c, ci) => {
			if (j < m && p[j] === c) return j + 1;
			return j === 0 ? 0 : aut[pi[j - 1]][ci];
		}));
	}
	return aut;
}

/** Number of distinct non-empty substrings, O(n^2) with the prefix function of reversed prefixes. */
export function distinctSubstrings(s: string): number {
	let total = 0;
	let cur = '';
	for (const c of s) {
		cur += c;
		const rev = [...cur].reverse().join('');
		const pi = prefixFunction(rev).pi;
		total += cur.length - Math.max(0, ...pi);
	}
	return total;
}

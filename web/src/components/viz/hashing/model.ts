/**
 * Numbers of the String Hashing page, computed rather than typed: collision bounds (polynomial roots and
 * the birthday heuristic), the Thue-Morse and even-base attacks on arithmetic mod 2^64, a real birthday
 * collision for the fixed choice B = 31, M = 10^9 + 7, LCP by binary search, and memory at n = 10^6.
 * Hashes use the convention of the templates: value(c) = char code + 1, pref[i + 1] = pref[i]·B + value.
 */
import { U64, directHash, getHash, prefixHashes, type HashParams } from '../engines/strings/types';

export const MOD61 = (1n << 61n) - 1n;
export const MOD_1E9 = 1_000_000_007n;
export const MOD_998 = 998_244_353n;

/** Thue-Morse word of length n over {a, b}; `complement` swaps the letters. */
export function thueMorse(n: number, complement = false): string {
	let w = '';
	for (let i = 0; i < n; i += 1) {
		let bits = 0;
		for (let x = i; x > 0; x >>= 1) bits += x & 1;
		w += (bits % 2 === 1) !== complement ? 'b' : 'a';
	}
	return w;
}

/** 2-adic valuation of a positive bigint. */
export function v2(x: bigint): number {
	if (x === 0n) return Infinity;
	let k = 0;
	let y = x < 0n ? -x : x;
	while ((y & 1n) === 0n) {
		y >>= 1n;
		k += 1;
	}
	return k;
}

/** The proof's lower bound on v2(hash(S_k) - hash(T_k)) for an odd base: 1 + (k - 1)(k + 4) / 2. */
export const tmBound = (k: number) => 1 + ((k - 1) * (k + 4)) / 2;

/** Smallest k with tmBound(k) >= 64: the Thue-Morse length 2^k that breaks every odd base mod 2^64. */
export function tmBreakK(): number {
	let k = 1;
	while (tmBound(k) < 64) k += 1;
	return k;
}

/** hash(S_k) - hash(T_k) as an exact integer (no modulus): -prod_{i<k} (B^(2^i) - 1). */
export function tmDifference(k: number, base: bigint): bigint {
	const n = 1 << k;
	const p: HashParams = { base, mod: 1n << 4096n };
	return directHash(thueMorse(n), p) - directHash(thueMorse(n, true), p);
}

export const hash64 = (s: string, base: bigint) => directHash(s, { base, mod: U64 });
export const hashMod = (s: string, base: bigint, mod: bigint) => directHash(s, { base, mod });

/** A collision for the popular fixed choice B = 31, M = 10^9 + 7, found by a birthday search over
 *  random 8-letter words (58 421 words were drawn before the first repeat; the test re-checks it). */
export const BIRTHDAY_PAIR = ['khdqmiti', 'sbllcbky'] as const;
export const BIRTHDAY_DRAWS = 58_421;

/** Expected draws until the first repeat for a uniform hash with p values: sqrt(pi p / 2). */
export const expectedDraws = (p: number) => Math.sqrt((Math.PI * p) / 2);

/** Birthday heuristic: P(some pair of m distinct strings collides) = 1 - exp(-m(m-1)/(2p)). */
export const birthday = (m: number, p: number) => -Math.expm1((-m * (m - 1)) / (2 * p));

/** Guaranteed bound for one comparison of two different strings of length n, random base mod prime p. */
export const perComparison = (n: number, p: number) => (n - 1) / p;

export const P61 = Number(MOD61);
export const P1E9 = Number(MOD_1E9);
export const P998 = Number(MOD_998);

/** The page's safety table at n = 10^6 characters and Q = 10^6 comparisons. */
export function safety(n = 1e6, q = 1e6) {
	const single = perComparison(n, P1E9);
	const dbl = perComparison(n, P1E9) * perComparison(n, P998);
	const m61 = perComparison(n, P61);
	return {
		single: { one: single, all: Math.min(1, q * single) },
		double: { one: dbl, all: Math.min(1, q * dbl) },
		m61: { one: m61, all: Math.min(1, q * m61) },
	};
}

/** Birthday table: m strings in one set, for the moduli the page compares. */
export function birthdayTable() {
	const ms = [1e3, 1e4, 1e5, 1e6];
	return ms.map((m) => ({ m, single: birthday(m, P1E9), double: birthday(m, P1E9 * P998), m61: birthday(m, P61), u64: birthday(m, 2 ** 64) }));
}

/** LCP of s[a, n) and s[b, n) by binary search on hashes (the template's last_false loop), with probes. */
export function lcpProbes(s: string, a: number, b: number, p: HashParams) {
	const h = prefixHashes(s, p);
	let lo = 0;
	let hi = s.length - Math.max(a, b) + 1;
	const probes: { mid: number; equal: boolean }[] = [];
	while (hi - lo > 1) {
		const mid = lo + Math.floor((hi - lo) / 2);
		const equal = getHash(h, a, a + mid, p) === getHash(h, b, b + mid, p);
		probes.push({ mid, equal });
		if (equal) lo = mid;
		else hi = mid;
	}
	return { lcp: lo, probes };
}

export function bruteLcp(s: string, a: number, b: number) {
	let k = 0;
	while (a + k < s.length && b + k < s.length && s[a + k] === s[b + k]) k += 1;
	return k;
}

export function bruteBorders(s: string) {
	const out: number[] = [];
	for (let len = 1; len < s.length; len += 1) if (s.slice(0, len) === s.slice(s.length - len)) out.push(len);
	return out;
}

/** Palindrome test with a forward and a reversed hash: s[l, r) is a palindrome iff its hash equals the
 *  hash of the mirrored piece rev[n - r, n - l). */
export function isPalindromeByHash(s: string, l: number, r: number, p: HashParams) {
	const n = s.length;
	const f = prefixHashes(s, p);
	const g = prefixHashes([...s].reverse().join(''), p);
	return getHash(f, l, r, p) === getHash(g, n - r, n - l, p);
}

/** How Far It Scales: naive border check on a^n, hashing, and memory at n = 10^6. */
export function scale() {
	const rows = [1e3, 1e4, 1e5, 1e6].map((n) => ({ n, naive: (n * (n - 1)) / 2, hash: 2 * n }));
	const N = 1e6;
	return {
		rows,
		memorySolution: N + 2 * 8 * (N + 1),
		memoryTemplate: 2 * N + 2 * 8 * (N + 1),
		memoryDouble: N + 4 * 8 * (N + 1),
	};
}

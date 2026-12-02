/**
 * Model of the number-theory-basics page: the same functions as templates/math/number-theory-basics.cpp
 * (build_spf, factorize_with_spf, count_divisors, factorize_trial) plus brute forces for the tests.
 * JS numbers are exact up to 2^53, far above every value used on the page.
 */

/** The worked example: spf up to N, then the queries. */
export const EXAMPLE_N = 16;
export const EXAMPLE_QUERIES = [12, 16, 13];

/** spf[x] = smallest prime factor of x (spf[0] = spf[1] = 0), exactly like build_spf. */
export function buildSpf(n: number): number[] {
	const spf = Array<number>(n + 1).fill(0);
	for (let i = 2; i <= n; i++) {
		if (spf[i] !== 0) continue;
		spf[i] = i;
		for (let j = i * i; j <= n; j += i) if (spf[j] === 0) spf[j] = i;
	}
	return spf;
}

export type Factor = [p: number, e: number];

/** factorize_with_spf: (prime, exponent) pairs, primes increasing. */
export function factorizeSpf(x: number, spf: number[]): Factor[] {
	const out: Factor[] = [];
	while (x > 1) {
		const p = spf[x];
		let e = 0;
		while (x % p === 0) {
			x /= p;
			e++;
		}
		out.push([p, e]);
	}
	return out;
}

/** factorize_trial: trial division up to sqrt(n), then the leftover prime. */
export function factorizeTrial(n: number): Factor[] {
	const out: Factor[] = [];
	for (let d = 2; d * d <= n; d++) {
		if (n % d) continue;
		let e = 0;
		while (n % d === 0) {
			n /= d;
			e++;
		}
		out.push([d, e]);
	}
	if (n > 1) out.push([n, 1]);
	return out;
}

/** tau from a factorization: product of (e + 1). */
export const tauOf = (f: Factor[]) => f.reduce((s, [, e]) => s * (e + 1), 1);

/** sigma from a factorization: product of (1 + p + ... + p^e). */
export const sigmaOf = (f: Factor[]) =>
	f.reduce((s, [p, e]) => {
		let t = 0;
		for (let k = 0, pk = 1; k <= e; k++, pk *= p) t += pk;
		return s * t;
	}, 1);

/** All divisors by testing every d (brute force). */
export const divisorsBrute = (x: number) => Array.from({ length: x }, (_, i) => i + 1).filter((d) => x % d === 0);

/** "2^3 · 3^2 · 5" */
export const factorText = (f: Factor[]) => (f.length ? f.map(([p, e]) => (e === 1 ? `${p}` : `${p}^${e}`)).join(' · ') : '1');

/** gcd and lcm through exponents: min / max of the exponent of every prime. */
export function gcdLcmByExponents(a: number, b: number) {
	const fa = new Map(factorizeTrial(a));
	const fb = new Map(factorizeTrial(b));
	const primes = [...new Set([...fa.keys(), ...fb.keys()])].sort((x, y) => x - y);
	const rows = primes.map((p) => ({ p, ea: fa.get(p) ?? 0, eb: fb.get(p) ?? 0 }));
	const g = rows.reduce((s, r) => s * r.p ** Math.min(r.ea, r.eb), 1);
	const l = rows.reduce((s, r) => s * r.p ** Math.max(r.ea, r.eb), 1);
	return { rows, gcd: g, lcm: l };
}

/** The wrong count of the counterexample: one factor 2 per prime occurrence (a divided-out list 2, 2, 3). */
export function tauPerOccurrence(x: number, spf: number[]): number {
	let r = 1;
	while (x > 1) {
		x /= spf[x];
		r *= 2;
	}
	return r;
}

/** Work counts used by "How Far It Scales" (rounded estimates; see figures.ts). */
export function sieveWork(X: number) {
	// marking steps of build_spf: for each prime p with p*p <= X, the multiples p*p, p*p + p, ..., X
	const comp = new Uint8Array(X + 1);
	let marks = 0;
	for (let i = 2; i * i <= X; i++) {
		if (comp[i]) continue;
		for (let j = i * i; j <= X; j += i) {
			comp[j] = 1;
			marks++;
		}
	}
	let harmonic = 0;
	for (let d = 1; d <= X; d++) harmonic += Math.floor(X / d);
	return { marks, harmonic };
}

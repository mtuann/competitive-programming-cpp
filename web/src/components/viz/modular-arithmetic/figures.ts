/**
 * Static figures and computed tables of the Modular Arithmetic page (EN and VI share them).
 * Every number the page prints is computed here and asserted in modular.test.ts.
 */
import { collect, type Lang } from '../kit/types';
import type { BitsState } from '../engines/bits/bits';
import { EXAMPLE, bitLength, powBig, powMod, slowPow, trace } from './powmod';

export const exampleSteps = (lang: Lang) => collect(powMod(EXAMPLE.a, EXAMPLE.e, EXAMPLE.m, lang));

/** Overview: 13 = 1101₂, so 3^13 = 3^8 · 3^4 · 3^1; the squares 3, 9, 13, 16 mod 17, three of them used. */
export function overview(lang: Lang): BitsState {
	const { a, e, m } = EXAMPLE;
	const rows = trace(a, e, m);
	const sup = (n: number) => String(n).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]);
	return {
		width: bitLength(e),
		rows: [{ label: lang === 'en' ? 'e = 13' : 'e = 13', value: e, setMark: 'done' }],
		strip: {
			title: lang === 'en' ? '3^(2^i) mod 17: squaring, one per bit' : '3^(2^i) mod 17: bình phương, mỗi bit một lần',
			values: rows.map((r) => r.a),
			marks: Object.fromEntries(rows.map((r) => [r.k, r.bit ? 'done' : 'muted'])),
			subs: rows.map((r) => `${a}${sup(2 ** r.k)}`),
		},
	};
}

/** Step indices of the worked example (same for both languages). */
export function stepIndex() {
	const steps = exampleSteps('en');
	const find = (msg: string, k?: number) => steps.findIndex((s) => s.msg === msg && (k === undefined || s.args?.k === k));
	return { init: find('init'), take0: find('take', 0), skip1: find('skip', 1), take2: find('take', 2), take3: find('take', 3), done: find('done'), total: steps.length };
}

/** The calculation table: one row per loop round. */
export const calcRows = () => trace(EXAMPLE.a, EXAMPLE.e, EXAMPLE.m).map((r) => ({ ...r, pow: 2 ** r.k }));

/** How Far It Scales: loop rounds of pow_mod for the largest exponents (multiplications ≤ 2 · rounds). */
export const bitLen1e9 = bitLength(1e9);
export const bitLen1e18 = (10n ** 18n).toString(2).length;

/** Largest m for which (m − 1)² fits: long long, unsigned long long. */
export function overflowLimits() {
	const LL = 2n ** 63n - 1n;
	const ULL = 2n ** 64n - 1n;
	const isqrt = (n: bigint) => {
		let x = BigInt(Math.floor(Math.sqrt(Number(n))));
		while (x * x > n) x--;
		while ((x + 1n) * (x + 1n) <= n) x++;
		return x;
	};
	return { ll: isqrt(LL) + 1n, ull: isqrt(ULL) + 1n };
}

/** Counterexamples: cancellation modulo 6, exponent reduction modulo 5, Fermat with a composite modulus. */
export function counterexamples() {
	return {
		cancel: { lhs: (2 * 3) % 6, rhs: (4 * 3) % 6 },
		expo: { small: slowPow(2, 1, 5), big: slowPow(2, 6, 5) },
		fermat10: { claimed: slowPow(3, 8, 10), real: [...Array(10).keys()].find((x) => (3 * x) % 10 === 1)! },
	};
}

/** CSES samples, recomputed. */
export function samples() {
	const P = 1000000007n;
	return {
		exp: [[3, 4], [2, 8], [123, 123]].map(([a, b]) => powBig(BigInt(a), BigInt(b), P)),
		exp2: [[3, 7, 1], [15, 2, 2], [3, 4, 5]].map(([a, b, c]) => powBig(BigInt(a), powBig(BigInt(b), BigInt(c), P - 1n), P)),
		wrongReduce: powBig(2n, powBig(2n, 30n, P), P),
		rightReduce: powBig(2n, powBig(2n, 30n, P - 1n), P),
	};
}

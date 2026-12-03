import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { collect } from '../kit/types';
import { BASES, CODE, EXAMPLE, chain, isPrime, isPrimeTrial, liarCounts, messages, mrSteps, parseInput, powMod, split, strongPass } from './miller-rabin';
import { COUNTER, NUM, counterSteps, overview, stepIndex, steps } from './figures';

const passesAll = (n: bigint, bases: bigint[]) => bases.every((a) => strongPass(n, a));
const factorOf = (n: bigint) => {
	for (let p = 2n; p * p <= n; p++) if (n % p === 0n) return p;
	return n;
};

describe('model', () => {
	it('agrees with trial division below 20000 and on random numbers below 1e9', () => {
		for (let n = 0n; n < 20000n; n++) expect(isPrime(n)).toBe(isPrimeTrial(n));
		let x = 12345n;
		for (let i = 0; i < 300; i++) {
			x = (x * 6364136223846793005n + 1442695040888963407n) % 2n ** 64n;
			const n = x % 1_000_000_000n;
			expect(isPrime(n)).toBe(isPrimeTrial(n));
		}
	});
	it('the smallest strong pseudoprimes to the first k prime bases (OEIS A014233)', () => {
		const table: [bigint, number][] = [
			[2047n, 1],
			[1373653n, 2],
			[25326001n, 3],
			[3215031751n, 4],
			[2152302898747n, 5],
			[3474749660383n, 6],
			[341550071728321n, 7],
			[3825123056546413051n, 11],
		];
		for (const [n, k] of table) {
			expect(passesAll(n, BASES.slice(0, k))).toBe(true);
			expect(isPrime(n)).toBe(false);
			expect(factorOf(n) < n || n > 10n ** 15n).toBe(true);
		}
		// 2047 = 23 * 89 is caught by base 3; 3215031751 = 151 * 751 * 28351 by base 11; the 19-digit one by 37
		expect(23n * 89n).toBe(2047n);
		expect(strongPass(2047n, 3n)).toBe(false);
		expect(151n * 751n * 28351n).toBe(3215031751n);
		expect(strongPass(3215031751n, 11n)).toBe(false);
		expect(149491n * 747451n * 34233211n).toBe(3825123056546413051n);
		expect(strongPass(3825123056546413051n, 37n)).toBe(false);
		// {2, 7, 61}: first failure 4759123141 = 48781 * 97561 > 2^32
		expect(48781n * 97561n).toBe(4759123141n);
		expect(passesAll(4759123141n, [2n, 7n, 61n])).toBe(true);
		expect(4759123141n > 2n ** 32n).toBe(true);
		// primes at the 64-bit edge
		expect(isPrime(2n ** 64n - 59n)).toBe(true);
		expect(isPrime(10n ** 18n + 3n)).toBe(true);
		expect(isPrime(998244353n)).toBe(true);
	});
	it('Carmichael numbers and liar counts', () => {
		// 561 = 3 * 11 * 17: every coprime base is a Fermat liar (320 = phi), only 10 strong liars
		expect(liarCounts(561)).toEqual({ strong: 10, fermat: 320, phi: 320 });
		// 1891 = 31 * 61 = p(2p - 1): exactly a quarter of the coprime bases are strong liars
		expect(liarCounts(1891)).toEqual({ strong: 450, fermat: 900, phi: 1800 });
		expect(liarCounts(252601)).toEqual({ strong: 18750, fermat: 240000, phi: 240000 });
		expect(powMod(2n, 560n, 561n)).toBe(1n);
		expect(41n * 61n * 101n).toBe(EXAMPLE);
	});
	it('mulmod: the 64-bit product of two residues near 1e18 is wrong without 128 bits', () => {
		const m = 10n ** 18n + 3n;
		const a = m - 14n;
		const b = m - 16n;
		expect((a * b) % m).toBe(224n);
		expect(((a * b) % 2n ** 64n) % m).toBe(366338920820244602n);
	});
});

describe('worked example and figures', () => {
	it('prints the chains of 252601', () => {
		expect(NUM.exD).toBe(31575n);
		expect(NUM.exS).toBe(3);
		expect(NUM.chain2).toEqual([227846n, 252600n, 1n, 1n]);
		expect(NUM.chain3).toEqual([155732n, 233814n, 67772n, 1n]);
		expect(chain(561n, 2n)).toEqual([263n, 166n, 67n, 1n, 1n]);
		expect(split(561n)).toEqual({ d: 35n, s: 4 });
		expect(chain(97n, 2n)).toEqual([8n, 64n, 22n, 96n, 1n, 1n]);
		// the wrong square root of 1 reveals factors: gcd(67772 - 1, n) = 61 * 101, gcd(67772 + 1, n) = 41
		const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? a : gcd(b, a % b));
		expect((67772n * 67772n) % EXAMPLE).toBe(1n);
		expect(gcd(67771n, EXAMPLE)).toBe(6161n);
		expect(gcd(67773n, EXAMPLE)).toBe(41n);
		// Korselt: n - 1 divisible by p - 1 for every prime factor
		expect([40n, 60n, 100n].every((q) => (EXAMPLE - 1n) % q === 0n)).toBe(true);
		expect([2n, 10n, 16n].every((q) => 560n % q === 0n)).toBe(true);
		// trial division near 1e18: about 1e9 / 6 rounds of the 6k +- 1 loop
		expect(10n ** 9n / 6n).toBe(166666666n);
		// 4^14 = 1 (mod 15): 15 is a Fermat pseudoprime to base 4
		expect(powMod(4n, 14n, 15n)).toBe(1n);
		// Check Yourself 1: 10 is a strong liar for 91 = 7 * 13 (10^45 = -1)
		expect(powMod(10n, 45n, 91n)).toBe(90n);
		expect(strongPass(91n, 10n)).toBe(true);
		// 561: 320 coprime bases, 10 strong liars, so 310 witnesses among them
		expect(liarCounts(561).phi - liarCounts(561).strong).toBe(310);
		// pre-filter by odd primes up to 37 (100): share of odd numbers removed, in percent
		const removed = (ps: number[]) => Math.round(100 * (1 - ps.reduce((f, p) => f * (1 - 1 / p), 1)));
		const oddPrimes = (lim: number) => Array.from({ length: lim }, (_, i) => i).filter((p) => p > 2 && isPrimeTrial(BigInt(p)));
		expect(removed(oddPrimes(38))).toBe(70);
		expect(removed(oddPrimes(101))).toBe(76);
	});
	it('steps', () => {
		for (const lang of ['en', 'vi'] as const) {
			const S = steps(lang);
			expect(missingMessages(S, messages)).toEqual([]);
			expect(S.length).toBeGreaterThanOrEqual(6);
			expect(S.length).toBeLessThanOrEqual(80);
			const F = stepIndex(S);
			expect(Object.values(F).every((i) => i >= 0)).toBe(true);
			expect(S[F.end].msg).toBe('composite');
			expect(S[F.b3sq].state.cells[1]).toEqual(['155732', '233814', '67772']);
			expect(S[F.witness].msg).toBe('witness');
			expect(S.length).toBe(9);
		}
		const ov = overview('en');
		expect(ov.state.cells).toEqual([
			['227846', '252600', '1', '1'],
			['155732', '233814', '67772', '1'],
		]);
		const C = counterSteps('en');
		expect(C[C.length - 1].state.rowHeaders).toEqual(['a = 2', 'a = 3', 'a = 5', 'a = 7', 'a = 11']);
		expect(C[C.length - 1].msg).toBe('composite');
		expect(COUNTER).toBe(3215031751n);
	});
	it('every input the visualizer accepts stays within 80 steps', () => {
		let worst = 0;
		for (let n = 1; n <= 3000; n++) {
			const v = parseInput(String(n));
			if (v === null) continue;
			const S = collect(mrSteps(v));
			worst = Math.max(worst, S.length);
			expect(missingMessages(S, messages)).toEqual([]);
			const last = S[S.length - 1].msg;
			expect(last === 'prime' || last === 'isBase' || (last === 'even' && v === 2n)).toBe(isPrimeTrial(v));
		}
		expect(worst).toBeLessThanOrEqual(80);
		expect(parseInput('65537')).toBeNull(); // n - 1 = 2^16
		expect(parseInput('0')).toBeNull();
		expect(CODE).toContain('bool is_prime(u64 n)');
	});
});

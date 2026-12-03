import { describe, expect, it } from 'vitest';
import { caption, layers, overview, stepIndex, steps } from './figures';
import {
	gcd, bruteCoprime, choose2, CODE, divisibleCounts, EXAMPLE, exactLayers, harmonicWork, messages, mobius, mobiusCoprime, mobiusSteps, parseValues, phi, primesOnly, SAMPLE,
} from './mobius';
import { collect } from '../kit/types';
import template from '../../../../../templates/math/mobius-linear-sieve.cpp?raw';

describe('mobius model', () => {
	it('worked example and sample numbers', () => {
		expect(bruteCoprime(EXAMPLE)).toBe(4);
		expect(mobiusCoprime(EXAMPLE)).toBe(4);
		expect(primesOnly(EXAMPLE)).toBe(3);
		expect(bruteCoprime(SAMPLE)).toBe(19);
		expect(mobiusCoprime(SAMPLE)).toBe(19);
		expect(mobius(12).slice(1)).toEqual([1, -1, -1, 0, -1, 1, -1, 0, 0, 1, -1, 0]);
		expect(phi(12).slice(1)).toEqual([1, 1, 2, 2, 4, 2, 6, 4, 6, 4, 10, 4]);
		const cnt = divisibleCounts(EXAMPLE);
		expect([cnt[1], cnt[2], cnt[3], cnt[4], cnt[6]]).toEqual([6, 4, 4, 2, 2]);
		expect(choose2(6) - choose2(4) - choose2(4) + choose2(2)).toBe(4);
		const ex = exactLayers(EXAMPLE);
		expect([ex[1], ex[2], ex[3], ex[4], ex[6], ex[12]]).toEqual([4, 4, 5, 1, 1, 0]);
		expect(ex.reduce((a, b) => a + b, 0)).toBe(15);
		// worked example of the old page
		expect(mobiusCoprime([2, 3, 4, 9])).toBe(4);
		// pairs counted by the bugs of Common Mistakes (as printed by the bugged solutions)
		expect([1, 2, 3, 4, 6].reduce((s, d) => s + mobius(12)[d] * divisibleCounts(EXAMPLE)[d] ** 2, 0)).toBe(8);
	});
	it('the formula agrees with brute force', () => {
		let seed = 11;
		const rnd = (m: number) => 1 + ((seed = (seed * 1103515245 + 12345) % 2147483648) % m);
		for (let it = 0; it < 300; it++) {
			const vals = Array.from({ length: 1 + (it % 12) }, () => rnd(it % 2 ? 20 : 300));
			expect(mobiusCoprime(vals)).toBe(bruteCoprime(vals));
			const ex = exactLayers(vals);
			expect(ex[1]).toBe(bruteCoprime(vals));
		}
		// sum over divisors of mu is [n = 1], of phi is n
		const mu = mobius(200);
		const ph = phi(200);
		for (let n = 1; n <= 200; n++) {
			let s = 0;
			let t = 0;
			for (let d = 1; d <= n; d++) if (n % d === 0) (s += mu[d]), (t += ph[d]);
			expect(s).toBe(n === 1 ? 1 : 0);
			expect(t).toBe(n);
		}
	});
	it('page numbers', () => {
		let s = 0;
		for (let d = 1; d <= 10; d++) s += Math.floor(10 / d);
		expect(s).toBe(27);
		let by23 = 0;
		for (let x = 1; x <= 30; x++) if (x % 2 === 0 || x % 3 === 0) by23++;
		expect(by23).toBe(20);
		const grid = (n: number) => {
			const mu = mobius(n);
			let f = 0;
			for (let d = 1; d <= n; d++) f += mu[d] * Math.floor(n / d) ** 2;
			let b = 0;
			for (let i = 1; i <= n; i++) for (let j = 1; j <= n; j++) if (gcd(i, j) === 1) b++;
			expect(f).toBe(b);
			return f;
		};
		expect(grid(3)).toBe(7);
		expect(grid(4)).toBe(11);
		expect(mobius(30)[30]).toBe(-1);
		expect(mobius(18)[18]).toBe(0);
		expect(phi(12)[12]).toBe(4);
		expect(mobiusCoprime(EXAMPLE) - choose2(EXAMPLE.length)).toBe(-11); // the sum without d = 1
		expect(bruteCoprime([6, 10, 15])).toBe(0);
		expect(bruteCoprime([4, 8, 12, 16])).toBe(0);
		expect(bruteCoprime([1, 1, 1])).toBe(3);
		expect(divisibleCounts(SAMPLE)[5]).toBe(4);
	});
	it('scaling numbers', () => {
		expect(harmonicWork(1e6)).toBe(13970034);
		expect(harmonicWork(1e7)).toBe(162725364);
		expect(Math.round((1e5 * (1e5 - 1)) / 2)).toBe(4999950000);
		expect(choose2(50000) + 50000 * 50000).toBe(3749975000);
		const mu = mobius(1000000);
		let zero = 0;
		for (let d = 1; d <= 1e6; d++) if (mu[d] === 0) zero++;
		expect(zero).toBe(392074); // 1e6 - 607926 square-free numbers
		let sqfWork = 0;
		for (let d = 1; d <= 1e6; d++) if (mu[d] !== 0) sqfWork += Math.floor(1e6 / d);
		expect(sqfWork).toBe(9185685);
	}, 60000);
	it('code panel and steps', () => {
		expect(template).toContain('long long count_coprime_pairs(');
		const S = collect(mobiusSteps(EXAMPLE));
		for (const s of S) {
			expect(s.line).toBeGreaterThan(0);
			expect(messages.en[s.msg]).toBeDefined();
		}
		expect(Object.keys(messages.en).sort()).toEqual(Object.keys(messages.vi).sort());
		expect(S.length).toBe(1 + 11 + 12 + 12 + 1);
		expect(CODE).toContain('answer += mu[d] * pairs;');
		expect(collect(mobiusSteps([20, 19, 18, 17, 16, 15, 14, 13, 12, 11])).length).toBeLessThanOrEqual(80);
		expect(parseValues('2 3 4 6 9 12')).toEqual(EXAMPLE);
		expect(parseValues('0')).toBeNull();
		expect(parseValues('21')).toBeNull();
		expect(collect(mobiusSteps([1])).at(-1)!.args!.total).toBe(0);
	});
});

describe('mobius page figures', () => {
	it('step captions', () => {
		const S = steps();
		const F = stepIndex(S);
		expect(caption(S, F.freq, 'en')).toContain('freq[2] = 1');
		expect(caption(S, F.sieve2, 'en')).toContain('μ(4) = 0 (2² | 4)');
		expect(caption(S, F.sieve3, 'en')).toContain('μ(6) = −μ(3) = 1, μ(9) = 0 (3² | 9)');
		expect(caption(S, F.cnt2, 'en')).toContain('2, 4, 6, 8, 10, 12: 4 values');
		expect(caption(S, F.sum4, 'en')).toContain('μ = 0 (4 has a square factor), so its 1 pairs');
		expect(caption(S, F.sum6, 'en')).toContain('C(2, 2) = 1 pairs with d | gcd. Add +1: answer = 4');
		expect(caption(S, F.end, 'en')).toContain('Answer 4 coprime pairs (brute force over all 15 pairs: 4)');
		for (const k of Object.values(F)) expect(caption(S, k, 'vi')).not.toMatch(/\{\w+\}/);
	});
	it('overview and layers', () => {
		const o = overview('en');
		expect(o.rows[3][5]).toBe(6); // gcd(6, 12)
		expect(Object.values(o.marks).filter((m) => m === 'done').length).toBe(4);
		expect(layers('en').caption).toContain('15 − (4 + 5 + 1 + 1) = 4');
		expect(layers('en').caption).toContain('4 pairs with gcd 2, 5 with gcd 3, 1 with gcd 4, 1 with gcd 6');
	});
});

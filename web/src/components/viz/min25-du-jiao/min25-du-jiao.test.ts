import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { collect } from '../kit/types';
import { DU_CODE, EXAMPLE, blocks, duCalls, duSteps, messages, parseInput, phi, prefix, quotients, sieveLimit } from './du-jiao';
import { LUCY_CODE, lucyRounds, lucySteps, messages as lucyMessages, parseN, primePi } from './lucy';
import { counterexample, exampleSteps, legendrePhi, lucyExampleSteps, lucyFinal, meisselExample, meisselPhiTree, numbers, overview, stepIndex } from './figures';

describe('du jiao model', () => {
	it('duCalls equals the brute-force prefix sum for every n <= 64 and every K', () => {
		for (let n = 1; n <= 64; n++)
			for (let K = 1; K <= n; K++) {
				expect(duCalls(n, K, 'phi').value).toBe(prefix('phi', n));
				expect(duCalls(n, K, 'mu').value).toBe(prefix('mu', n));
			}
	});
	it('sieve_limit matches the template (cube root squared)', () => {
		expect([1, 7, 8, 26, 27, 30, 64, 1000].map(sieveLimit)).toEqual([1, 1, 4, 4, 9, 9, 16, 100]);
	});
	it('quotient sets and blocks', () => {
		expect(quotients(30)).toEqual([1, 2, 3, 4, 5, 6, 7, 10, 15, 30]);
		for (let n = 1; n <= 200; n++) {
			const q = quotients(n);
			const set = new Set(q);
			// Q_x is inside Q_n for x in Q_n
			for (const x of q) for (const y of quotients(x)) expect(set.has(y)).toBe(true);
			expect(q.length).toBeLessThanOrEqual(2 * Math.sqrt(n));
			// blocks cover d = 2..n exactly once
			let cnt = 0;
			for (const b of blocks(n)) {
				for (let d = b.l; d <= b.r; d++) expect(Math.floor(n / d)).toBe(b.q);
				cnt += b.r - b.l + 1;
			}
			expect(cnt).toBe(n - 1);
		}
	});
	it('worked example n = 30, K = 9 (numbers printed on the page)', () => {
		const nb = numbers();
		expect(nb.K).toBe(9);
		expect(nb.phi30).toBe(278);
		expect(nb.mu30).toBe(-3);
		expect(nb.calls).toEqual([
			{ x: 15, H: 120, value: 72, blocks: 5 },
			{ x: 10, H: 55, value: 32, blocks: 4 },
			{ x: 30, H: 465, value: 278, blocks: 9 },
		]);
		expect(nb.blockCount).toBe(18);
		expect(nb.terms10.map((t) => [t.l, t.r, t.q, t.s])).toEqual([
			[2, 2, 5, 10],
			[3, 3, 3, 4],
			[4, 5, 2, 2],
			[6, 10, 1, 1],
		]);
		expect(nb.terms30.map((t) => [t.l, t.r, t.q, t.s])).toEqual([
			[2, 2, 15, 72],
			[3, 3, 10, 32],
			[4, 4, 7, 18],
			[5, 5, 6, 12],
			[6, 6, 5, 10],
			[7, 7, 4, 6],
			[8, 10, 3, 4],
			[11, 15, 2, 2],
			[16, 30, 1, 1],
		]);
		expect([1, 2, 3, 4, 5, 6, 7, 10, 15, 30].map((x) => prefix('phi', x))).toEqual([1, 2, 4, 6, 10, 12, 18, 32, 72, 278]);
		// the running values of get(30) after each block (the step figures)
		const runs = exampleSteps().filter((s) => s.vars?.x === 30 && s.msg.startsWith('block')).map((s) => s.vars!.res);
		expect(runs).toEqual([393, 361, 343, 331, 321, 315, 303, 293, 278]);
		// the key collision of the counterexample
		expect(Math.floor(30 / 8)).toBe(Math.floor(30 / 10));
		expect(prefix('phi', 8)).toBe(22);
		expect(counterexample('vi').cells).toHaveLength(3);
		expect(overview('en').arrows).toHaveLength(9);
	});
	it('lucy rounds for n = 30 and pi on Q_n for every n <= 300', () => {
		const nb = numbers();
		expect(nb.lucyPrimes).toEqual([2, 3, 5]);
		expect(nb.lucyRows).toEqual([
			[0, 1, 2, 3, 4, 5, 6, 9, 14, 29],
			[0, 1, 2, 2, 3, 3, 4, 5, 8, 15],
			[0, 1, 2, 2, 3, 3, 4, 4, 6, 11],
			[0, 1, 2, 2, 3, 3, 4, 4, 6, 10],
		]);
		expect(nb.lucyUpdates).toBe(11);
		for (let n = 2; n <= 300; n++) {
			const { qs, rows } = lucyRounds(n);
			const last = rows[rows.length - 1];
			qs.forEach((v, i) => expect(last[i]).toBe(primePi(v)));
		}
		expect(lucyFinal('en').cells).toHaveLength(4);
	});
	it('steps: messages, indices, input parsing', () => {
		expect(missingMessages(exampleSteps(), messages)).toEqual([]);
		expect(stepIndex()).toEqual({ start: 0, done15: 8, block10: 13, done10: 15, block30: 22, answer: 25, total: 26 });
		for (const inp of ['30 9 phi', '30 1 mu', '64', '1', '2 1 mu', '50 50']) {
			const v = parseInput(inp)!;
			const s = collect(duSteps(v.n, v.K, v.fn));
			expect(missingMessages(s, messages)).toEqual([]);
			expect(s.length).toBeLessThanOrEqual(400);
		}
		expect(Object.keys(messages.en).sort()).toEqual(Object.keys(messages.vi).sort());
		expect(parseInput('30')).toEqual(EXAMPLE);
		expect(parseInput('65')).toBeNull();
		expect(parseInput('30 31')).toBeNull();
		expect(parseInput('30 0')).toBeNull();
		expect(parseInput('x')).toBeNull();
		expect(DU_CODE).toContain('u64 res = H(x);');
		// lucy
		expect(missingMessages(lucyExampleSteps(), lucyMessages)).toEqual([]);
		expect(lucyExampleSteps()).toHaveLength(17);
		for (const n of [2, 3, 4, 16, 17, 64]) expect(missingMessages(collect(lucySteps(n)), lucyMessages)).toEqual([]);
		expect(Object.keys(lucyMessages.en).sort()).toEqual(Object.keys(lucyMessages.vi).sort());
		expect(parseN('1')).toBeNull();
		expect(parseN('65')).toBeNull();
		expect(parseN('30')).toBe(30);
		expect(LUCY_CODE).toContain('g[i] -= g[idx(vals[i] / p)] - below;');
	});
	it('other numbers quoted in the prose', () => {
		const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
		const iphi = (x: number) => Array.from({ length: x }, (_, i) => (i + 1) * phi(i + 1)).reduce((a, b) => a + b, 0);
		expect(iphi(10)).toBe(217);
		expect([5, 3, 2, 1].map(iphi)).toEqual([37, 9, 3, 1]);
		expect(385 - (2 * 37 + 3 * 9 + 9 * 3 + 40 * 1)).toBe(217);
		expect(prefix('phi', 12)).toBe(46);
		expect(prefix('mu', 15)).toBe(-1);
		expect(prefix('mu', 10)).toBe(-1);
		expect(prefix('mu', 30)).toBe(-3);
		let cop = 0;
		let gs = 0;
		for (let i = 1; i <= 4; i++)
			for (let j = 1; j <= 4; j++) {
				cop += gcd(i, j) === 1 ? 1 : 0;
				gs += gcd(i, j);
			}
		expect([cop, gs, 2 * prefix('phi', 4) - 1]).toEqual([11, 24, 11]);
		expect(quotients(64)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 16, 21, 32, 64]);
		expect(sieveLimit(64)).toBe(16);
		expect(new Set(duCalls(64, 16, 'phi').calls.map((c) => c.x))).toEqual(new Set([21, 32, 64]));
		expect(duCalls(30, 1, 'phi').calls.map((c) => c.x).sort((a, b) => a - b)).toEqual([2, 3, 4, 5, 6, 7, 10, 15, 30]);
		// Lucy updated in increasing v with one array (Check Yourself 4): n = 10 gives 5 instead of 4.
		const qs = quotients(10);
		const at = new Map(qs.map((v, i) => [v, i]));
		const g = qs.map((v) => v - 1);
		for (const p of [2, 3]) {
			const below = g[at.get(p - 1)!];
			for (let i = 0; i < qs.length; i++) if (qs[i] >= p * p) g[i] -= g[at.get(Math.floor(qs[i] / p))!] - below;
		}
		expect(g[at.get(10)!]).toBe(5);
		expect(primePi(10)).toBe(4);
		// sigma sum and prime part for n = 30 (Min_25 example)
		let sig = 0;
		for (let i = 1; i <= 30; i++) for (let d = 1; d <= i; d++) if (i % d === 0) sig += d;
		expect(sig).toBe(762);
		expect(primePi(30) + [2, 3, 5, 7, 11, 13, 17, 19, 23, 29].reduce((a, b) => a + b, 0)).toBe(139);
	});

	it('Meissel-Lehmer worked example (n = 100)', () => {
		const m = meisselExample();
		expect(m.phi).toBe(33);
		expect(m.p2.map((t) => [t.p, t.q, t.piq, t.term])).toEqual([
			[5, 20, 8, 6],
			[7, 14, 6, 3],
		]);
		expect(m.P2).toBe(9);
		expect(m.pi).toBe(25);
		expect(m.legendre).toBe(22);
		expect(m.legendrePi).toBe(25);
		expect([legendrePhi(100, 1), legendrePhi(33, 1), legendrePhi(50, 0), legendrePhi(16, 0)]).toEqual([50, 17, 50, 16]);
		// the recurrence phi(x, a) = phi(x, a - 1) - phi(x / p_a, a - 1) on a range of x and a
		const ps = [2, 3, 5, 7, 11];
		for (let x = 0; x <= 300; x++) for (let a = 1; a <= 5; a++) expect(legendrePhi(x, a)).toBe(legendrePhi(x, a - 1) - legendrePhi(Math.floor(x / ps[a - 1]), a - 1));
		const fig = meisselPhiTree('en');
		expect(fig.cells).toEqual([
			[100, 50, 33, 16],
			[50, null, 17, null],
			[33, null, null, null],
		]);
		expect(fig.arrows!.map((a) => a.label)).toEqual(['+', '−', '+', '−', '+', '−']);
	});
});

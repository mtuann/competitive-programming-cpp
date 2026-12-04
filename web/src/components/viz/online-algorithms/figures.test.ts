import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { randInt, seeded } from '../kit/stepper/rng';
import { counterexample, exampleSteps, skiOnline, skiOpt, skiOverview, weightedOpt, workedNumbers, workedSteps } from './figures';
import { CODE, EXAMPLE, POLICIES, messages, nextUses, pagingSteps, parsePaging, simulate } from './paging';

/** Exact unweighted optimum: any cache content, any drops. */
const bruteOpt = (req: number[], k: number) => weightedOpt(req, k, Object.fromEntries(req.map((p) => [p, 1])));

describe('paging model', () => {
	it('code panels come from the template', () => {
		expect(CODE.belady).toContain('auto far = prev(cache.end());');
		expect(CODE.lru).toContain('pos.erase(order.back());');
		expect(CODE.fifo).toContain('in.erase(loaded.front());');
	});
	it('nextUses', () => {
		expect(nextUses([1, 2, 1, 3, 2])).toEqual([2, 4, 5, 5, 5]);
	});
	it('Belady is optimal, LRU and FIFO are within k * OPT (random sequences)', () => {
		const rnd = seeded(7);
		for (let it = 0; it < 500; it++) {
			const m = randInt(rnd, 1, 6);
			const k = randInt(rnd, 1, 4);
			const req = Array.from({ length: randInt(rnd, 1, 12) }, () => randInt(rnd, 1, m));
			const opt = bruteOpt(req, k);
			expect(simulate(req, k, 'belady').faults).toBe(opt);
			for (const p of ['lru', 'fifo'] as const) {
				const f = simulate(req, k, p).faults;
				expect(f).toBeGreaterThanOrEqual(opt);
				expect(f).toBeLessThanOrEqual(k * opt);
			}
			for (const p of POLICIES) {
				const steps = collect(pagingSteps(req, k, p, 'en'));
				expect(steps.length).toBe(req.length + 2);
				expect(missingMessages(steps, messages)).toEqual([]);
				for (const s of steps) expect(s.state.cells.length).toBe(req.length);
			}
		}
	});
	it('messages: same keys in both languages, no leftover placeholder', () => {
		expect(Object.keys(messages.en).sort()).toEqual(Object.keys(messages.vi).sort());
		for (const p of POLICIES)
			for (const lang of ['en', 'vi'] as const)
				for (const s of collect(pagingSteps(EXAMPLE.req, EXAMPLE.k, p, lang))) {
					const all = { ...s.vars, ...s.args };
					const text = messages[lang][s.msg].replace(/\{(\w+)\}/g, (_, x: string) => String(all[x] ?? `{${x}}`));
					expect(text).not.toMatch(/\{\w+\}/);
				}
	});
	it('parse', () => {
		expect(parsePaging('3; 1 2 3')).toEqual({ k: 3, req: [1, 2, 3] });
		for (const bad of ['', '3', '0; 1', '5; 1', '2; ', '2; 1 10', '2; 1 2 3 4 5 6 7 8 9 1 2 3 4', '2; x']) expect(parsePaging(bad)).toBeNull();
	});
});

describe('page numbers', () => {
	it('worked example: Belady 7, LRU 10, FIFO 9 (k = 3); 6, 8, 10 with k = 4', () => {
		const w = workedNumbers();
		expect([w.belady, w.lru, w.fifo]).toEqual([7, 10, 9]);
		expect([w.belady4, w.lru4, w.fifo4]).toEqual([6, 8, 10]);
		expect(w.evicted).toEqual([null, null, null, 3, null, null, 4, null, null, 2, 3, null]);
		expect(workedSteps()).toEqual({ firstEvict: 4, secondEvict: 7, last: 13, total: 14 });
		const s = exampleSteps('belady', 'en');
		expect(s[4].args!.list).toBe('1 → t=5, 2 → t=6, 3 → t=10');
		expect(s[7].args!.list).toBe('1 → t=8, 2 → t=9, 4 → t=11');
		expect(exampleSteps('lru', 'en').filter((x) => x.msg.startsWith('hit')).length).toBe(2);
		expect(exampleSteps('fifo', 'en').filter((x) => x.msg.startsWith('hit')).length).toBe(3);
	});
	it('guided exercise answers', () => {
		const f = (k: number, req: number[], p: 'belady' | 'lru' | 'fifo') => simulate(req, k, p).faults;
		const cyc = [1, 2, 3, 4, 1, 2, 3, 4, 1, 2, 3, 4];
		expect([f(3, cyc, 'belady'), f(3, cyc, 'lru'), f(3, cyc, 'fifo')]).toEqual([6, 12, 12]);
		expect([f(1, [1, 2, 1, 2, 1, 2], 'belady'), f(1, [1, 2, 1, 2, 1, 2], 'lru')]).toEqual([6, 6]);
		expect([f(2, [1, 2, 1, 3, 2], 'fifo'), f(2, [1, 2, 1, 3, 2], 'lru'), f(2, [1, 2, 1, 3, 2], 'belady')]).toEqual([3, 4, 3]);
		expect([f(2, [1, 2, 1, 3, 1], 'fifo'), f(2, [1, 2, 1, 3, 1], 'lru')]).toEqual([4, 3]);
	});
	it('ski rental overview (B = 5)', () => {
		const o = skiOverview('en');
		expect(o.state.cells[2]).toEqual([1, 2, 3, 4, 5, 5, 5, 5]);
		expect(o.state.cells[3]).toEqual([1, 2, 3, 4, 9, 9, 9, 9]);
		expect(o.state.cells[4]).toEqual(['1', '1', '1', '1', '1.8', '1.8', '1.8', '1.8']);
		for (let B = 1; B <= 30; B++)
			for (let d = 1; d <= 3 * B; d++) expect(skiOnline(B, d) * B).toBeLessThanOrEqual((2 * B - 1) * skiOpt(B, d));
	});
	it('weighted counterexample (Codeforces 802A3 sample 4)', () => {
		const c = counterexample('en');
		expect(c.belady).toBe(22);
		expect(c.optSchedule).toBe(13);
		expect(c.opt).toBe(13);
	});
});

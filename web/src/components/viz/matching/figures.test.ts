import { describe, expect, it } from 'vitest';
import { seeded } from '../kit/stepper/rng';
import { formatBip, parseBip, randomBip, type BipInput } from '../engines/pairing/bipartite';
import { kuhnLines } from './kuhn';
import { hkLines } from './hopcroft-karp';
import { overviewAfterSet } from './figures';
import { CHAIN, EXAMPLE, HK_EXAMPLE, greedyMatching, hkAnswer, hkDef, hkFrames, hkRun, kuhnAnswer, kuhnDef, kuhnFrames, kuhnRun, scale } from './figures';

function brute(g: BipInput): number {
	let best = 0;
	const usedR = new Set<number>();
	const rec = (u: number, k: number) => {
		if (u > g.nl) return void (best = Math.max(best, k));
		rec(u + 1, k);
		for (const e of g.edges)
			if (e.u === u && !usedR.has(e.v)) {
				usedR.add(e.v);
				rec(u + 1, k + 1);
				usedR.delete(e.v);
			}
	};
	rec(1, 0);
	return best;
}

describe('pairing engine input', () => {
	it('round-trips and rejects bad input in both languages', () => {
		const rand = seeded(5);
		for (let t = 0; t < 30; t += 1) {
			const g = randomBip(rand);
			const r = parseBip(formatBip(g));
			expect(r.ok && r.input).toEqual(g);
		}
		for (const bad of ['', '3 3 1-1', '7 2: 1-1', '2 2: 3-1', '2 2: 1-3', '2 2: 1-1 1-1', '2 2: x', '2 2:']) {
			const r = parseBip(bad);
			expect(r.ok, bad).toBe(false);
			if (!r.ok && typeof r.error !== 'string') expect(r.error.vi).not.toBe(r.error.en);
		}
	});
});

describe('Kuhn visualizer', () => {
	it('messages, needles, step count', () => {
		for (const def of [kuhnDef, hkDef]) expect(Object.keys(def.messages.vi).sort()).toEqual(Object.keys(def.messages.en).sort());
		for (const [k, v] of Object.entries({ ...kuhnLines, ...hkLines })) expect(v, k).toBeGreaterThan(0);
		const n = kuhnRun().length;
		expect(n).toBeGreaterThanOrEqual(8);
		expect(n).toBeLessThanOrEqual(80);
		const rand = seeded(9);
		for (const g of [EXAMPLE, ...Array.from({ length: 20 }, () => randomBip(rand))])
			for (const def of [kuhnDef, hkDef]) for (const s of def.run(g)) {
				expect(def.messages.en[s.msg], s.msg).toBeDefined();
				expect(s.line, s.msg).toBeGreaterThan(0);
			}
	});
	it('maximum matching and König cover vs brute force; HK agrees', () => {
		const rand = seeded(21);
		for (let t = 0; t < 150; t += 1) {
			const g = randomBip(rand);
			const r = kuhnAnswer(g);
			expect(r.size).toBe(brute(g));
			for (let u = 1; u <= g.nl; u += 1) if (r.match_l[u]) expect(r.match_r[r.match_l[u]]).toBe(u);
			expect(r.coverLeft.length + r.coverRight.length).toBe(r.size);
			for (const e of g.edges) expect(r.coverLeft.includes(e.u) || r.coverRight.includes(e.v)).toBe(true);
			const h = hkAnswer(g);
			expect(h.size).toBe(r.size);
			for (let i = 1; i < h.lengths.length; i += 1) expect(h.lengths[i]).toBeGreaterThan(h.lengths[i - 1]);
		}
	});
	it('the numbers printed on the page', () => {
		const r = kuhnAnswer();
		expect(r.size).toBe(3);
		expect(r.match_l).toEqual([0, 4, 2, 3, 0]);
		expect(r.paths).toEqual(['1 – 4′', '2 – 3′', '3 – 3′ = 2 – 2′']);
		expect(r.failed).toEqual([4]);
		expect(r.coverLeft).toEqual([2, 3]);
		expect(r.coverRight).toEqual([4]);
		const f = kuhnFrames();
		expect(f.count).toBe(kuhnRun().length);
		expect(kuhnRun()[f.innerFail].args?.u).toBe(1);
		expect(f.innerFail).toBeLessThan(f.secondTake);
		expect(f.secondTake).toBeLessThan(f.reroute);
		expect(f.reroute).toBeLessThan(f.lost);
		// overview: M xor P equals the matching after search 3
		expect(overviewAfterSet()).toEqual(['1-4', '2-2', '3-3']);
		expect((kuhnRun()[f.reroute].state.panels[0] as { values: number[] }).values).toEqual([4, 2, 3, 0]);
		// greedy counterexample
		expect(greedyMatching()).toEqual({ pairs: [[1, 2], [2, 3], [3, 4]], failed: [4] });
		expect(kuhnAnswer(CHAIN).size).toBe(4);
		expect(brute(CHAIN)).toBe(4);
		// Hopcroft-Karp example
		const h = hkAnswer();
		expect(h.size).toBe(4);
		expect(h.lengths).toEqual([1, 7]);
		expect(h.perPhase).toEqual([3, 1]);
		const hf = hkFrames();
		expect(hkRun()[hf.take2].args?.path).toBe('4 – 1′ = 1 – 2′ = 2 – 3′ = 3 – 4′');
		expect(HK_EXAMPLE.edges.length).toBe(7);
	});
	it('How Far It Scales', () => {
		const s = scale();
		expect(s.cses.kuhn).toBe(750_000);
		expect(s.cses.hk).toBe(31_623);
		expect(s.cses.bytes).toBe(22_036);
		expect(s.lc.kuhn).toBe(30_000_000_000);
		expect(s.lc.hk).toBe(89_442_719);
		expect(s.lc.bytes).toBe(4_400_036);
		expect(s.subsets14).toBe(16_384);
		expect(s.dp20).toBe(20_971_520);
		expect(s.table.map((r) => [r.kuhn, r.hk])).toEqual([
			[147, 52],
			[750_000, 31_623],
			[75_000_000, 1_000_000],
			[30_000_000_000, 89_442_719],
		]);
	});
});

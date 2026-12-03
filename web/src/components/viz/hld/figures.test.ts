import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { seeded } from '../kit/stepper/rng';
import { collect } from '../kit/types';
import { hldLines, hldMessages, randomRelabelled } from './hld';
import { EXAMPLE, bruteMax, combLightEdges, combMatrix, costs, hldFrames, hldPageDef, hldResult, hldRun } from './figures';

const P = (v: number) => v - 1;

describe('hld page definition', () => {
	it('code lines exist and messages match', () => {
		for (const [k, v] of Object.entries(hldLines)) expect(v, k).toBeGreaterThan(0);
		expect(missingMessages(hldRun(), hldMessages)).toEqual([]);
	});

	it('random relabelled trees: every pair vs walking the path, structure invariants', () => {
		const rand = seeded(5);
		for (let round = 0; round < 40; round += 1) {
			const t = randomRelabelled(rand);
			for (let a = 0; a < t.n; a += 1)
				for (let b = 0; b < t.n; b += 1) {
					const st = collect(hldPageDef.run(t, { a, b }), 2000);
					expect(st.length).toBeLessThanOrEqual(80);
					expect(missingMessages(st, hldMessages)).toEqual([]);
					const r = st[st.length - 1].state.result as unknown as ReturnType<typeof hldResult>;
					expect(r.answer).toBe(bruteMax(t, a, b));
				}
			const r = hldResult(t, { a: 0, b: 0 });
			for (let v = 0; v < t.n; v += 1) {
				if (r.heavy[v] >= 0) expect(r.pos[r.heavy[v]]).toBe(r.pos[v] + 1);
				// subtree interval
				for (let x = v; x >= 0; x = t.parent[x]) expect(r.pos[v] >= r.pos[x] && r.pos[v] <= r.pos[x] + r.sz[x] - 1).toBe(true);
			}
		}
	});
});

describe('hld figures: numbers printed on the page', () => {
	it('worked example', () => {
		const r = hldResult();
		expect(r.sz).toEqual([12, 7, 4, 4, 2, 2, 1, 1, 2, 1, 1, 1]);
		expect(r.chains.map((c) => c.map((v) => v + 1))).toEqual([[1, 2, 4, 6, 12], [7], [5, 8], [3, 9, 11], [10]]);
		expect(r.pos).toEqual([1, 2, 9, 3, 7, 4, 6, 8, 10, 12, 11, 5]);
		expect(r.segments).toEqual([[7, 8], [9, 11], [1, 2]]);
		expect(r.answer).toBe(9);
		expect(hldResult(EXAMPLE, { a: P(12), b: P(10) }).segments).toEqual([[12, 12], [9, 9], [1, 5]]);
		expect(hldResult(EXAMPLE, { a: P(12), b: P(10) }).answer).toBe(8);
		expect(hldResult(EXAMPLE, { a: P(7), b: P(8) }).answer).toBe(7);
		// subtree of 2 is positions 2..8
		expect(r.pos[P(2)]).toBe(2);
		expect(r.pos[P(2)] + r.sz[P(2)] - 1).toBe(8);
		const f = hldFrames();
		expect(f.count).toBe(21);
		const st = hldRun();
		expect(st[f.heavy2].msg).toBe('size_better');
		expect(st[f.chain1].vars?.h).toBe(1);
		expect(st[f.seg1].vars).toMatchObject({ u: 8, res: 7 });
		expect(st[f.seg2].vars).toMatchObject({ u: 11, res: 9 });
	});

	it('counterexample and costs', () => {
		expect([4, 8, 16, 32, 64].map((k) => combLightEdges(k).firstChild)).toEqual([3, 7, 15, 31, 63]);
		expect([4, 8, 16, 32, 64].map((k) => combLightEdges(k).bySize)).toEqual([0, 0, 0, 0, 0]);
		expect(combMatrix('en').colHeaders).toEqual(['n=7', 'n=15', 'n=31', 'n=63', 'n=127']);
		const c = costs(200000, 200000);
		expect([c.lg, c.segmentsMax, c.seg, c.ints, c.adj]).toEqual([17, 35, 3200016, 4800024, 6400016]);
		expect(Math.round(c.total / 1e5) / 10).toBe(16.8);
		expect(c.brute).toBe(4e10);
		expect(Math.round(c.hld / 1e6)).toBe(65);
		expect(costs(1000, 1000).hld).toBe(1e5);
		expect(Math.round(costs(10000, 10000).hld / 1e6)).toBe(2);
		expect(costs(1e6, 1e6).hld).toBe(4e8);
	});
});

import { describe, expect, test } from 'vitest';
import { collect } from '../kit/types';
import { seeded, randInt } from '../kit/stepper/rng';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import { missingMessages } from '../kit/stepper/code';
import { bruteFirstDay, PBS_EXAMPLE, PBS_LINES, pbsDemo, pbsRounds } from './pbs';
import { bruteBottleneck, buildKrt, KRT_EXAMPLE, KRT_LINES, krtDef } from './krt';
import { krtMemory, krtSteps, pbsCost, pbsSteps } from './figures';

describe('parallel binary search demo', () => {
	test('engine contract', () => {
		checkDemoContract(expect, pbsDemo, { minSteps: 8, maxSteps: 80 });
		checkErrors(expect, pbsDemo, [
			{ roads: '', qs: '1-2' },
			{ roads: '1-9', qs: '1-2' },
			{ roads: '1-2', qs: '' },
			{ roads: '1-2 1-2 1-2 1-2 1-2 1-2 1-2 1-2', qs: '1-2' },
			{ roads: '1-2', qs: '1-2 1-2 1-2 1-2 1-2' },
		]);
	});
	test('every code line is found', () => {
		for (const [k, v] of Object.entries(PBS_LINES)) expect(v, k).toBeGreaterThan(0);
	});
	test('answers vs brute force, step bound', () => {
		const rnd = seeded(2101);
		for (let round = 0; round < 500; round += 1) {
			const n = randInt(rnd, 1, 8);
			const roads: [number, number][] = Array.from({ length: randInt(rnd, 1, 7) }, () => [randInt(rnd, 1, n), randInt(rnd, 1, n)]);
			const qs: [number, number][] = Array.from({ length: randInt(rnd, 1, 4) }, () => [randInt(rnd, 1, n), randInt(rnd, 1, n)]);
			const input = { roads, qs };
			const nn = Math.max(1, ...roads.flat(), ...qs.flat());
			const { ans } = pbsRounds(input);
			expect(ans).toEqual(qs.map(([a, b]) => bruteFirstDay(input, nn, a, b)));
			const steps = collect(pbsDemo.run(input, 'en'));
			expect(steps.length).toBeLessThanOrEqual(80);
		}
	});
	test('worked example numbers', () => {
		const m = pbsRounds(PBS_EXAMPLE);
		expect(m.ans).toEqual([2, 5, 4]); // 5 = T + 1 = never -> prints -1
		expect(m.rounds).toBe(3);
		expect(m.history[0].mid).toEqual([2, 2, 2]);
		expect(m.history[0].lo).toEqual([-1, 2, 2]);
		expect(m.history[0].hi).toEqual([2, 5, 5]);
		expect(m.history[1].mid).toEqual([0, 3, 3]);
		expect(m.history[1].lo).toEqual([0, 3, 3]);
		expect(m.history[1].hi).toEqual([2, 5, 5]);
		expect(m.history[2].mid).toEqual([1, 4, 4]);
		expect(m.history[2].lo).toEqual([1, 4, 3]);
		expect(m.history[2].hi).toEqual([2, 5, 4]);
		const f = pbsSteps();
		expect(f.rounds).toBe(3);
		expect(f.count).toBe(26);
		const s = collect(pbsDemo.run(PBS_EXAMPLE, 'en'));
		expect(s[f.round1].msg).toBe('no');
		expect(s[f.round2].msg).toBe('no');
		expect(s[f.round3].msg).toBe('yes');
		expect(s[f.done].msg).toBe('done');
	});
	test('guided exercise numbers', () => {
		const m = pbsRounds({ roads: [[1, 2], [3, 4], [2, 3]], qs: [[1, 4], [3, 3], [1, 5]] });
		expect(m.ans).toEqual([3, 0, 4]); // 4 = T + 1 = never -> -1
		expect(m.rounds).toBe(3);
		const big = pbsRounds({ roads: [[1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8]], qs: [[1, 8]] });
		expect(big.ans).toEqual([7]);
		expect(big.rounds).toBe(4); // T = 7: (-1, 8] has length 9, ceil(log2 9) = 4
	});
	test('cost numbers', () => {
		const c = pbsCost();
		expect(c.rounds).toBe(18);
		expect(c.total).toBe(18 * 600000); // 1.08e7
		expect(c.naive).toBe(4e10);
	});
});

describe('Kruskal reconstruction tree', () => {
	test('code lines and messages', () => {
		for (const [k, v] of Object.entries(KRT_LINES)) expect(v, k).toBeGreaterThan(0);
		const steps = collect(krtDef.run(KRT_EXAMPLE, { u: 0, v: 5 }));
		expect(missingMessages(steps, krtDef.messages)).toEqual([]);
		expect(Object.keys(krtDef.messages.en).sort()).toEqual(Object.keys(krtDef.messages.vi).sort());
		expect(steps.length).toBeGreaterThanOrEqual(8);
		expect(steps.length).toBeLessThanOrEqual(80);
	});
	test('worked example numbers', () => {
		const k = buildKrt(6, KRT_EXAMPLE.edges.map((e) => ({ u: e.u + 1, v: e.v + 1, w: e.w })));
		expect(k.cnt).toBe(11);
		expect(k.val.slice(7, 12)).toEqual([1, 2, 3, 4, 7]);
		expect(k.par.slice(1, 11)).toEqual([10, 8, 8, 7, 7, 9, 9, 10, 11, 11]);
		expect(k.lca(1, 6)).toBe(11);
		expect(k.climb(1, 6)).toBe(10);
		expect(k.leavesOf(10)).toEqual([1, 2, 3]);
		expect(k.climb(6, 4)).toBe(9);
		expect(k.leavesOf(9)).toEqual([4, 5, 6]);
		const f = krtSteps();
		expect(f.creates.length).toBe(5);
		expect(f.count).toBe(20);
		const s = collect(krtDef.run(KRT_EXAMPLE, { u: 0, v: 5 }));
		expect(s[f.climb].state.result?.reach).toEqual([1, 2, 3]);
		expect(s[f.lca].state.result?.bottleneck).toBe(7);
	});
	test('guided exercise and counterexample numbers', () => {
		const E = KRT_EXAMPLE.edges.map((e) => ({ u: e.u + 1, v: e.v + 1, w: e.w }));
		const k = buildKrt(6, E);
		expect(k.val[k.lca(4, 2)]).toBe(7);
		expect(k.leavesOf(k.climb(4, 6))).toEqual([4, 5, 6]);
		const E2 = E.map((e) => (e.u === 3 && e.v === 4 ? { ...e, w: 1 } : e));
		const k2 = buildKrt(6, E2);
		expect(k2.par[3]).toBe(7);
		expect(k2.par[4]).toBe(7);
		expect(k2.val[k2.lca(1, 6)]).toBe(4);
		// unsorted (input order) build: node 8 (value 2) above node 7 (value 4); lca(1, 3) claims 2, the truth is 4
		const unsorted = buildKrt(6, E.map((e, i) => ({ ...e, w: i })));
		expect(unsorted.lca(1, 3)).toBe(8);
		expect(bruteBottleneck(6, E, 1, 3)).toBe(4);
		expect(E[1].w).toBe(2);
	});
	test('bottleneck vs brute force on random graphs', () => {
		const rnd = seeded(77);
		for (let round = 0; round < 300; round += 1) {
			const n = randInt(rnd, 1, 7);
			const edges = Array.from({ length: randInt(rnd, 0, 10) }, () => ({ u: randInt(rnd, 1, n), v: randInt(rnd, 1, n), w: randInt(rnd, 1, 9) }));
			const k = buildKrt(n, edges);
			for (let u = 1; u <= n; u += 1)
				for (let v = 1; v <= n; v += 1) {
					const want = bruteBottleneck(n, edges, u, v);
					const l = k.lca(u, v);
					if (want === null) expect(l).toBe(0);
					else expect(u === v ? 0 : k.val[l]).toBe(want);
				}
			const g = { n, directed: false, weighted: true, edges: edges.map((e) => ({ u: e.u - 1, v: e.v - 1, w: e.w })) };
			const s = collect(krtDef.run(g, { u: 0, v: n - 1 }));
			expect(s.length).toBeLessThanOrEqual(80);
			const want = bruteBottleneck(n, edges, 1, n);
			expect(s[s.length - 1].state.result?.bottleneck ?? null).toBe(want);
		}
	});
	test('memory numbers', () => {
		const m = krtMemory();
		expect(m.LOG).toBe(19);
		expect(Math.round(m.up / 1e5) / 10).toBe(30.4);
	});
});

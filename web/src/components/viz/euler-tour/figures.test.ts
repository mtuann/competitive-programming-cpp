import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { seeded } from '../kit/stepper/rng';
import { randomRelabelled } from '../trees/rooting';
import { bfsOrder, rootPathSums, memoryBytes, opCounts, orderStrips, subtreeOf, subtreeSumBrute, tourFrames, tourResult, tourRun, EXAMPLE } from './figures';
import { tourDef, tourLines, tourMessages } from './tour';

describe('euler tour definition', () => {
	it('code lines come from the real template', () => {
		for (const [k, line] of Object.entries(tourLines)) expect(line, k).toBeGreaterThan(0);
	});

	it('messages: same keys in EN and VI, every emitted key exists', () => {
		expect(Object.keys(tourMessages.vi).sort()).toEqual(Object.keys(tourMessages.en).sort());
		expect(missingMessages(tourRun(), tourMessages)).toEqual([]);
	});

	it('the worked example has a readable number of steps', () => {
		const f = tourFrames();
		expect(f.count).toBe(20);
		expect(f.count).toBeGreaterThanOrEqual(8);
		expect(f.count).toBeLessThanOrEqual(80);
	});

	it('tour, sums and update match brute force on random relabelled trees (any s, w)', () => {
		const rand = seeded(20261202);
		for (let round = 0; round < 200; round += 1) {
			const t = randomRelabelled(rand);
			const s = 1 + Math.floor(rand() * t.n);
			const w = 1 + Math.floor(rand() * t.n);
			const r = tourResult(t, { s: s - 1, w: w - 1 });
			const sub = subtreeOf(s, t);
			// the interval [tin[s], tout[s]] is exactly the subtree, and order/tin are inverse
			expect(r.order.slice(r.tin[s - 1] - 1, r.tout[s - 1]).sort((a, b) => a - b)).toEqual(sub);
			r.order.forEach((v, i) => expect(r.tin[v - 1]).toBe(i + 1));
			expect(r.sum).toBe(subtreeSumBrute(t, s));
			const after = (v: number) => (v === w ? r.x : valueAt(v));
			expect(r.sumAfter).toBe(subtreeSumBrute(t, s, after));
		}
	});
});

const valueAt = (v: number) => [3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5, 8, 9, 7, 9][v - 1];

describe('numbers printed on the page', () => {
	it('worked example: tin, tout, order, sums', () => {
		const r = tourResult();
		expect(r.order).toEqual([1, 3, 6, 7, 5, 2, 4, 8]);
		expect(r.tin).toEqual([1, 6, 2, 7, 5, 3, 4, 8]);
		expect(r.tout).toEqual([8, 6, 4, 8, 8, 3, 4, 8]);
		expect(r.sum).toBe(13);
		expect(r.x).toBe(7);
		expect(r.sumAfter).toBe(19);
		expect(subtreeSumBrute(EXAMPLE, 1)).toBe(31);
		expect(subtreeSumBrute(EXAMPLE, 3)).toBe(15);
		// flat = values in entry order
		expect(r.order.map(valueAt)).toEqual([3, 4, 9, 2, 5, 1, 1, 6]);
	});

	it('the frames exist and show what the text says', () => {
		const f = tourFrames();
		const st = tourRun();
		for (const k of ['leaveThree', 'enterTwo', 'leaveRoot', 'fill', 'query', 'update', 'requery'] as const) expect(f[k], k).toBeGreaterThanOrEqual(0);
		expect(st[f.leaveThree].args).toMatchObject({ u: 3, a: 2, b: 4, size: 3 });
		expect(st[f.enterTwo].args).toMatchObject({ u: 5, v: 2, t: 6 });
		expect(st[f.leaveRoot].args).toMatchObject({ u: 1, a: 1, b: 8, size: 8 });
		expect(st[f.query].args).toMatchObject({ s: 5, a: 5, b: 8, sum: 13, list: '5, 2, 4, 8' });
		expect(st[f.update].args).toMatchObject({ w: 4, x: 7, old: 1, d: 6, p: 7 });
		expect(st[f.requery].msg).toBe('requeryIn');
		expect(st[f.requery].args).toMatchObject({ sum: 19 });
	});

	it('another update outside the subtree leaves the sum alone (guided exercise)', () => {
		const r = tourResult(EXAMPLE, { s: 4, w: 5 }); // update vertex 6
		expect(r.sumAfter).toBe(13);
		const r3 = tourResult(EXAMPLE, { s: 2, w: 6 }); // query 3, update 7 (value 2 -> 8)
		expect(r3.sum).toBe(15);
		expect(r3.sumAfter).toBe(21);
	});

	it('BFS order counterexample', () => {
		expect(bfsOrder()).toEqual([1, 3, 5, 6, 7, 2, 4, 8]);
		const o = orderStrips('en');
		expect(Object.entries(o.bfs.marks).filter(([, m]) => m === 'bad').map(([i]) => Number(i) + 1)).toEqual([4, 5]);
		expect(Object.values(o.dfs.marks).filter((m) => m === 'bad')).toEqual([]);
	});

	it('memory and operation counts of How Far It Scales', () => {
		const m = memoryBytes(200000);
		expect(m.adj).toBe(6_400_016);
		expect(m.tour).toBe(4_800_020);
		expect(m.fenwick).toBe(3_200_016);
		expect(Math.round(m.total / 1e5) / 10).toBe(14.4);
		expect(opCounts(200000).brute).toBe(4e10);
		expect(opCounts(200000).fast).toBe(11_400_000);
		expect(opCounts(1000).brute).toBe(1e6);
		expect(opCounts(1000).fast).toBe(33_000);
		expect(opCounts(10000).fast).toBe(450_000);
		expect(opCounts(100000).fast).toBe(5_400_000);
		expect(opCounts(100000).brute).toBe(1e10);
	});

	it('path sum through the LCA from root-path sums (Going Deeper)', () => {
		const f = rootPathSums();
		expect([f[1], f[3], f[6], f[7]]).toEqual([3, 7, 16, 9]);
		// path 6 - 3 - 7, lca 3 with parent 1: f[6] + f[7] - f[3] - f[1]
		expect(f[6] + f[7] - f[3] - f[1]).toBe(15);
		expect(f[6] + f[7] - f[1]).toBe(22);
		// Check Yourself 5: path 8 - 4 - 5 - 2, lca 5 with parent 1
		expect(f[8] + f[2] - f[5] - f[1]).toBe(13);
		expect([f[8], f[2], f[5]]).toEqual([15, 9, 8]);
	});

	it('the definition opens on the worked example', () => {
		expect(tourDef.example).toBe(EXAMPLE);
		expect(tourDef.base).toBe(1);
	});
});

import { describe, expect, it } from 'vitest';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { seeded } from '../kit/stepper/rng';
import { collect } from '../kit/types';
import { EXAMPLE_A, SqrtModel, bruteRun, sqrtDemo, sqrtLines, sqrtRun, type Op } from './sqrt-decomposition';
import { balance, counterexample, doubleCount, exercise, layout, scaling, workedSteps } from './figures';

function randomOps(rand: () => number, n: number, count: number): Op[] {
	return Array.from({ length: count }, () => {
		const l = Math.floor(rand() * n);
		const r = l + 1 + Math.floor(rand() * (n - l)); // half-open [l, r), r <= n
		const type = (['add', 'set', 'sum'] as const)[Math.floor(rand() * 3)];
		return { type, l, r, x: Math.floor(rand() * 21) - 10 };
	});
}

describe('sqrt decomposition model vs brute force', () => {
	it('every block size, random operations', () => {
		const rand = seeded(3);
		for (let round = 0; round < 400; round++) {
			const n = 1 + Math.floor(rand() * 16);
			const a = Array.from({ length: n }, () => Math.floor(rand() * 19) - 9);
			const ops = randomOps(rand, n, 20);
			const m = new SqrtModel(a, round % 4 === 0 ? 0 : 1 + Math.floor(rand() * (n + 1)));
			const sums = ops.map((o) => m.apply(o)).filter((v) => v !== undefined);
			const brute = bruteRun(a, ops);
			expect(sums).toEqual(brute.sums);
			expect(m.values()).toEqual(brute.values);
		}
	});
	it('the two injected bugs are wrong somewhere', () => {
		const rand = seeded(9);
		let keep = 0;
		let noPush = 0;
		for (let round = 0; round < 200; round++) {
			const a = Array.from({ length: 10 }, () => Math.floor(rand() * 9));
			const ops = randomOps(rand, 10, 12);
			const want = bruteRun(a, ops).values;
			for (const bug of ['keepAdd', 'noPush'] as const) {
				const m = new SqrtModel(a, 3, bug);
				ops.forEach((o) => m.apply(o));
				if (m.values().some((v, i) => v !== want[i])) bug === 'keepAdd' ? keep++ : noPush++;
			}
		}
		expect(keep).toBeGreaterThan(0);
		expect(noPush).toBeGreaterThan(0);
	});
});

describe('visualizer', () => {
	it('demo contract and code lines', () => {
		checkDemoContract(expect, sqrtDemo, { minSteps: 8, maxSteps: 80 });
		for (const v of Object.values(sqrtLines)) expect(v).toBeGreaterThan(0);
		const rand = seeded(4);
		for (let k = 0; k < 40; k++) {
			const input = sqrtDemo.random(rand);
			const last = collect(sqrtRun(input, 'en')).at(-1)!;
			expect(last.msg).toBe('done');
		}
	});
});

describe('numbers printed on the page', () => {
	it('layout of the example', () => {
		const l = layout();
		expect([l.B, l.nb]).toEqual([3, 4]);
		expect(l.sums).toEqual([8, 15, 13, 3]);
		expect(l.blocks).toEqual([
			[0, 2],
			[3, 5],
			[6, 8],
			[9, 9],
		]);
	});
	it('worked example: answers, step indices, final values', () => {
		const w = workedSteps();
		expect(w.answers).toEqual([28, 40]);
		expect(w.bruteSums).toEqual([28, 40]);
		expect(w.finalValues).toEqual(w.bruteValues);
		expect(w.finalValues).toEqual([3, 6, 9, 6, 4, 4, 4, 4, 4, 4]);
		expect(w.steps).toBe(25);
		expect([w.sum1Whole, w.sum1Result, w.addWhole, w.setPush, w.setWhole, w.add2Whole, w.sum2SetPart, w.sum2Result]).toEqual([4, 5, 9, 11, 14, 18, 21, 23]);
	});
	it('balance table at n = 2e5', () => {
		const b = balance();
		expect(b.rows.map((r) => [r.B, r.blocks, r.query, r.update])).toEqual([
			[50, 4000, 4100, 4200],
			[200, 1000, 1400, 1800],
			[316, 633, 1265, 1897],
			[447, 448, 1342, 2236],
			[1000, 200, 2200, 4200],
			[5000, 40, 10040, 20040],
		]);
		expect(b.bestQuery).toEqual({ B: 316, cost: 1265, bound: 1265 });
		expect(b.bestUpdate).toEqual({ B: 224, cost: 1789, bound: 1789 });
		expect(b.sqrtN).toBe(447);
		const ratio = Object.fromEntries(b.ratios.map(([B, q, u]) => [B, [q, u]]));
		expect([ratio[50], ratio[1000], ratio[5000], ratio[447]]).toEqual([
			[3.2, 2.3],
			[1.7, 2.3],
			[7.9, 11.2],
			[1.1, 1.2],
		]);
	});
	it('How Far It Scales', () => {
		const s = scaling();
		expect([s.B, s.nb, s.query, s.update]).toEqual([447, 448, 1342, 2236]);
		expect(s.total).toBe(447200000);
		expect(s.brute).toBe(4e10);
		expect([s.cellBytes, s.blockBytes, s.bytes, s.withInput]).toEqual([1600000, 11200, 1611200, 3211200]);
		expect(s.maxSum).toBe(40000200000000000);
		expect(s.segVisits).toBe(14400000);
		expect(s.rebuildCost).toBe(200000 * (448 + 447));
		expect([s.heavyThreshold, s.heavyMax]).toEqual([447, 894]);
	});
	it('counterexample: set keeps the add tag', () => {
		const c = counterexample('en');
		expect(c.got).toEqual([3, 10]);
		expect(c.want).toEqual([1, 10]);
		expect(c.wrong).toEqual([3, 4, 5, 6, 7, 8]);
		expect(counterexample('vi').frame.rows.length).toBe(3);
	});
	it('double count of a one-block range', () => {
		expect(doubleCount()).toEqual({ l: 4, r: 6, right: 14, wrong: 29 });
	});
	it('guided exercise answers', () => {
		const e = exercise();
		expect(e.one).toBe(35);
		expect([e.readB1, e.blocksB1]).toEqual([2, 8]);
		expect([e.readBn, e.blocksBn]).toEqual([10, 0]);
		expect([e.readB3, e.blocksB3]).toEqual([4, 2]);
		expect(e.nbB1).toBe(10);
		expect(e.tags[1]).toEqual({ isSet: true, setv: 4, add: 1, sum: 15 });
		expect(e.tags[2]).toEqual({ isSet: true, setv: 4, add: 1, sum: 15 });
		expect(e.cell5).toBe(5);
		expect(EXAMPLE_A.length).toBe(10);
	});
});

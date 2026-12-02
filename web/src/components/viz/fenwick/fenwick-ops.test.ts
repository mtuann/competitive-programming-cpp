import { describe, expect, it } from 'vitest';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import { seeded } from '../kit/stepper/rng';
import { collect } from '../kit/types';
import { buildBit, EXAMPLE, fenwickDemo, fenwickSteps, FW_CODE, L, lowbit, queryPath, updatePath, type FwInput } from './fenwick-ops';
import { deeperNumbers, exampleNumbers, exampleSteps, kthDescent, linearBuild, lowbitFigures, lowbitQuerySteps, lowbitUpdateSteps, overview, scaleNumbers, workedSteps, wrongDirection } from './figures';

/** Brute force: plain array, sums by loops. Returns the answers of the sum operations. */
function brute(input: FwInput): number[] {
	const a = [...input.a]; // 0-based, like the public API
	const out: number[] = [];
	const sum = (l: number, r: number) => a.slice(l, r + 1).reduce((x, y) => x + y, 0);
	for (const o of input.ops) {
		if (o.kind === 'prefix') out.push(sum(0, o.r));
		else if (o.kind === 'range') out.push(sum(o.l, o.r));
		else if (o.kind === 'add') a[o.i] += o.d;
		else a[o.i] = o.u;
	}
	return out;
}

describe('fenwick visualizer model', () => {
	it('engine contract', () => {
		checkDemoContract(expect, fenwickDemo, { minSteps: 8, maxSteps: 80 });
		checkErrors(expect, fenwickDemo, [
			{ a: '', ops: '?1' },
			{ a: Array(17).fill('1').join(' '), ops: '?1' },
			{ a: '1 2 x', ops: '?1' },
			{ a: '1 200', ops: '?1' },
			{ a: '1 2 3', ops: '?3' },
			{ a: '1 2 3', ops: '?3..2' },
			{ a: '1 2 3', ops: '3+1' },
			{ a: '1 2 3', ops: '1+100' },
			{ a: '1 2 3', ops: '1*2' },
			{ a: '1 2 3', ops: Array(9).fill('?1').join(' ') },
		]);
	});

	it('code panel lines come from the template', () => {
		const lines = FW_CODE.split('\n');
		expect(lines[L.upBody - 1]).toContain('bit[idx] += delta;');
		expect(lines[L.qBody - 1]).toContain('result += bit[idx];');
		expect(lines[L.range - 1]).toContain('sum_prefix(l - 1)');
	});

	it('matches a brute force on random inputs, and bit[] keeps its invariant', () => {
		const rnd = seeded(7);
		for (let t = 0; t < 300; t++) {
			const input = fenwickDemo.random(rnd);
			if (t % 3 === 0) input.ops.push({ kind: 'set', i: 0, u: 5 }, { kind: 'range', l: 0, r: input.a.length - 1 }, { kind: 'prefix', r: 0 });
			const steps = collect(fenwickSteps(input));
			const answers = steps.filter((s) => s.msg === 'q.done' || s.msg === 'r.done').map((s) => Number(s.args!.result));
			expect(answers).toEqual(brute(input));
			// after the last operation, the drawn bit row is the Fenwick array of the final a row
			const last = steps.at(-1)!.state;
			const a = last.rows[0].values.map(Number);
			expect(last.rows[1].values.map(Number)).toEqual(buildBit(a).slice(1));
		}
	});

	it('walk lengths: popcount for queries, lowbit strictly grows for updates', () => {
		for (let n = 1; n <= 300; n++)
			for (let i = 1; i <= n; i++) {
				const q = queryPath(i);
				expect(q.length).toBe(i.toString(2).split('1').length - 1);
				const u = updatePath(i, n);
				for (let k = 1; k < u.length; k++) expect(lowbit(u[k])).toBeGreaterThan(lowbit(u[k - 1]));
				expect(u.length).toBeLessThanOrEqual(Math.floor(Math.log2(n)) + 1);
				// the update path is exactly the set of blocks that contain i
				const covering = Array.from({ length: n }, (_, k) => k + 1).filter((k) => k - lowbit(k) < i && i <= k);
				expect(u).toEqual(covering);
				// the query blocks tile [1, i] from right to left
				let right = i;
				for (const k of q) {
					expect(k).toBe(right);
					right = k - lowbit(k);
				}
				expect(right).toBe(0);
			}
	});

	it('worked example numbers', () => {
		const e = exampleNumbers();
		expect(e.bit).toEqual([2, 3, 3, 10, 5, 6, 2, 24]);
		expect(e.path7).toEqual([7, 6, 4]);
		expect(e.prefix7).toBe(18);
		expect(e.path5).toEqual([5, 6, 8]);
		expect(e.bitAfter).toEqual([2, 3, 3, 10, 8, 9, 2, 27]);
		expect(e.prefix7after).toBe(21);
		expect(e.path2).toEqual([2]);
		expect(e.prefix2after).toBe(3);
		expect(e.range37).toBe(18);
		expect(e.path13).toEqual([13, 12, 8]);
		const W = workedSteps();
		const s = exampleSteps();
		expect(s[W.q6].args!.result).toBe(8);
		expect(s[W.qDone].args!.result).toBe(18);
		expect(s[W.u6].args!.bk).toBe(9);
		expect(s[W.rangeDone].args!.result).toBe(18);
		expect(s.length).toBeGreaterThanOrEqual(8);
		expect(s.length).toBeLessThanOrEqual(80);
		expect(overview('en').rows[0].brackets).toHaveLength(8);
	});

	it('lowbit figures exist', () => {
		const f = lowbitFigures();
		expect(f.neg6).toBeGreaterThan(0);
		expect(f.carry5).toBeGreaterThan(0);
		expect(lowbitQuerySteps()[f.neg6].args!.low).toBe(2);
		expect(lowbitUpdateSteps()[f.carry5].args!.next).toBe(6);
	});

	it('counterexample: an update walking down', () => {
		const w = wrongDirection('en');
		expect(w.wrong).toEqual({ p4: 13, p6: 19, p8: 24 });
		expect(w.right).toEqual({ p4: 10, p6: 19, p8: 27 });
	});

	it('scaling numbers', () => {
		const s = scaleNumbers();
		expect(s.bitBytes).toBe(1600008);
		expect(s.totalBytes).toBe(3200016);
		expect(s.percentOfLimit).toBeGreaterThan(1.1);
		expect(s.percentOfLimit).toBeLessThan(1.25);
		expect(s.perOp).toBe(18);
		expect(s.build).toBe(3600000);
		expect(s.worstTotal).toBe(10800000);
		expect(s.naive).toBe(4e10);
		expect(scaleNumbers(1000, 1000).worstTotal).toBe(30000);
		expect(scaleNumbers(100000, 100000).worstTotal).toBe(5100000);
		expect(scaleNumbers(1000000, 1000000).worstTotal).toBe(60000000);
		expect(scaleNumbers(100000, 100000).naive).toBe(1e10);
	});

	it('guided exercise answers', () => {
		const run = (input: FwInput) => collect(fenwickSteps(input));
		// task 3: ?16 on 16 ones walks one block; ?15 walks four
		expect(queryPath(16)).toEqual([16]);
		expect(queryPath(15)).toEqual([15, 14, 12, 8]);
		// task 4: add(0, ·) on n = 16 climbs tree positions 1, 2, 4, 8, 16; set a[8] climbs 9, 10, 12, 16
		expect(updatePath(1, 16)).toEqual([1, 2, 4, 8, 16]);
		expect(updatePath(9, 16)).toEqual([9, 10, 12, 16]);
		const s = run({ a: Array(16).fill(1), ops: [{ kind: 'set', i: 8, u: 5 }, { kind: 'range', l: 8, r: 11 }] });
		expect(s.find((x) => x.msg === 'u.done')!.args!.path).toBe('9, 10, 12, 16');
		// task 3: ?15 and ?14 (0-based) walk from tree positions 16 and 15
		const t3 = run({ a: Array(16).fill(1), ops: [{ kind: 'prefix', r: 15 }, { kind: 'prefix', r: 14 }] }).filter((x) => x.msg === 'q.done');
		expect(t3.map((x) => x.args!.count)).toEqual([1, 4]);
		expect(t3.map((x) => x.args!.result)).toEqual([16, 15]);
		expect(s.find((x) => x.msg === 'set')!.args!.d).toBe(4);
		expect(s.find((x) => x.msg === 'r.done')!.args!.result).toBe(8);
		expect(EXAMPLE.ops).toHaveLength(4);
		// range with l = 0 subtracts sum_prefix(-1) = 0
		const z = run({ a: [4, 5], ops: [{ kind: 'range', l: 0, r: 1 }] });
		expect(z.find((x) => x.msg === 'q.zero')!.args!.r).toBe(-1);
		expect(z.find((x) => x.msg === 'r.done')!.args!.result).toBe(9);
	});
});

describe('going deeper numbers', () => {
	it('variants', () => {
		const g = deeperNumbers();
		expect(g.diff).toEqual([0, 3, 0, 2, 0, -3, 0]);
		expect(g.values).toEqual([0, 3, 3, 5, 5, 2, 2]);
		expect(g.pref5).toEqual({ s1: 5, s2: 9, value: 16 });
		expect(g.values.slice(0, 5).reduce((x, y) => x + y, 0)).toBe(16);
		expect(g.inversions).toEqual([0, 1, 1, 1]);
		expect(g.totalInversions).toBe(3);
		expect(g.kth12.answer).toBe(5);
		expect(g.kth12.trace.map((t) => [t.probe, t.value, t.taken])).toEqual([
			[8, 24, false],
			[4, 10, true],
			[6, 6, false],
			[5, 5, false],
		]);
		expect(g.linear).toEqual(buildBit(EXAMPLE.a).slice(1));
		const rnd = seeded(3);
		for (let t = 0; t < 200; t++) {
			const a = Array.from({ length: 1 + Math.floor(rnd() * 40) }, () => Math.floor(rnd() * 10));
			expect(linearBuild(a).slice(1)).toEqual(buildBit(a).slice(1));
			const total = a.reduce((x, y) => x + y, 0);
			for (let k = 1; k <= total; k++) {
				let p = 0;
				let s = 0;
				while (s < k) s += a[p++];
				expect(kthDescent(buildBit(a), a.length, k).answer).toBe(p);
			}
		}
	});
});

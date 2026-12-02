import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { GAP, PRESETS, TABLE, TREE_CODE, TREE_EXAMPLE, caseOf, evalT, levelSums, parseTree, pathPeak, ratioAt, scaling, treeMessages, treeSteps } from './recurrences';
import { akraBazzi, contestTable, drift, gap, karaClosed, karaTable, overview, workedLevels } from './figures';

describe('recurrence model', () => {
	it('exact values match closed forms', () => {
		const merge = TABLE.find((r) => r.id === 'merge')!.rec;
		const build = TABLE.find((r) => r.id === 'build')!.rec;
		for (let k = 0; k <= 30; k++) {
			expect(evalT(merge, 2 ** k)).toBe(2 ** k * (k + 1));
			expect(evalT(build, 2 ** k)).toBe(2 ** (k + 1) - 1);
		}
	});

	it('master theorem cases', () => {
		expect(caseOf(2, 2, 1)).toBe('balanced');
		expect(caseOf(1, 2, 0)).toBe('balanced');
		expect(caseOf(3, 2, 1)).toBe('leaves');
		expect(caseOf(4, 2, 1)).toBe('leaves');
		expect(caseOf(7, 2, 2)).toBe('leaves');
		expect(caseOf(2, 2, 2)).toBe('root');
		expect(caseOf(1, 2, 1)).toBe('root');
	});

	it('the tree generator: level sums, T and the number of steps', () => {
		const runs = PRESETS.map((p) => {
			const input = parseTree(p.input)!;
			const steps = collect(treeSteps(input));
			const last = steps.at(-1)!;
			return [p.input, steps.length, last.msg, last.vars!.T, levelSums(input).join(',')];
		});
		expect(runs).toEqual([
			['2 2 n 16', 47, 'rt.done.balanced', 80, '16,16,16,16,16'],
			['1 2 1 16', 10, 'rt.done.balanced', 5, '1,1,1,1,1'],
			['4 2 n 4', 27, 'rt.done.leaves', 28, '4,8,16'],
			['3 2 n 4', 18, 'rt.done.leaves', 19, '4,6,9'],
			['2 2 n2 16', 47, 'rt.done.root', 496, '256,128,64,32,16'],
		]);
		expect(TREE_EXAMPLE).toBe(PRESETS[0].input);
		// T printed by the generator equals the exact recurrence with T(1) = f(1) = 1.
		expect(evalT(TABLE.find((r) => r.id === 'merge')!.rec, 16)).toBe(80);
		expect(evalT(TABLE.find((r) => r.id === 'karatsuba')!.rec, 4)).toBe(19);
	});

	it('input validation', () => {
		expect(parseTree('2 2 n 16')).not.toBeNull();
		expect(parseTree('2 2 n^2 16')).not.toBeNull();
		expect(parseTree('2 2 n 12')).toBeNull(); // not a power of b
		expect(parseTree('2 2 n 32')).toBeNull(); // 32 leaves
		expect(parseTree('3 3 n 27')).toBeNull(); // 27 leaves
		expect(parseTree('3 3 1 9')).not.toBeNull();
		expect(parseTree('5 2 n 4')).toBeNull();
		expect(parseTree('2 2 log 16')).toBeNull();
	});

	it('demo contract: messages and code lines exist', () => {
		const steps = collect(treeSteps(parseTree(TREE_EXAMPLE)!));
		for (const lang of ['en', 'vi'] as const) for (const s of steps) expect(treeMessages[lang][s.msg]).toBeTruthy();
		for (const s of steps) expect(s.line).toBeGreaterThan(0);
		expect(TREE_CODE.split('\n').length).toBe(7);
		expect(Object.keys(treeMessages.vi).sort()).toEqual(Object.keys(treeMessages.en).sort());
	});

	it('How Far It Scales', () => {
		const s = scaling();
		expect(Math.round(s.nlogn / 1e5) / 10).toBe(3.5); // 3.5e6
		expect(Math.round(s.nlog2n / 1e6)).toBe(62); // 6.2e7
		expect(Math.round(s.karatsuba / 1e7) / 10).toBe(2.5); // 2.5e8
		expect(s.n2).toBe(4e10);
		expect(Math.round(s.strassen / 1e12) / 100).toBe(7.62); // 7.6e14
		expect(s.depthHalving).toBe(19);
		expect(s.depthLinear * s.frameBytes).toBe(2e7); // 20 MB of stack
		expect(s.mergeBytes).toBe(1.6e6);
		expect(s.mergeBytes / s.limitBytes).toBeLessThan(0.01);
		expect(pathPeak(200000)).toBe(399994); // < 2n
		expect(pathPeak(200000)).toBeLessThan(2 * 200000);
	});
});

describe('figures', () => {
	it('overview and worked example', () => {
		const ov = overview('en');
		expect(ov.sums).toEqual([8, 8, 8, 8]);
		expect(ov.total).toBe(32);
		expect(ov.state.nodes.length).toBe(15);
		const w = workedLevels('vi');
		expect(w.sums).toEqual([4, 6, 9]);
		expect(w.total).toBe(19);
		expect(w.levels.map((l) => [l.count, l.size, l.sum])).toEqual([
			[1, 4, 4],
			[3, 2, 6],
			[9, 1, 9],
		]);
		expect(w.levels[0].state.nodes.length).toBe(13);
	});

	it('Karatsuba table and closed form', () => {
		const t = karaTable();
		expect(t.rows.map((r) => r.sum)).toEqual([16, 24, 36, 54, 81]);
		expect(t.total).toBe(211);
		expect(Math.round(t.closed)).toBe(211);
		for (const r of karaClosed()) expect(r.exact).toBe(r.closed);
		expect(karaClosed().map((r) => r.exact)).toEqual([5, 19, 65, 211, 175099, 10458256051]);
	});

	it('contest table ratios', () => {
		expect(contestTable()).toEqual([
			{ id: 'binary', r10: 1.1, r20: 1.05, r30: 1.03 },
			{ id: 'ternary', r10: 1.6, r20: 1.65, r30: 1.7 },
			{ id: 'build', r10: 2, r20: 2, r30: 2 },
			{ id: 'merge', r10: 1.1, r20: 1.05, r30: 1.03 },
			{ id: 'cdq', r10: 0.56, r20: 0.53, r30: 0.52 },
			{ id: 'karatsuba', r10: 2.97, r20: 3, r30: 3 },
			{ id: 'strassen', r10: 2.33, r20: 2.33, r30: 2.33 },
			{ id: 'halving', r10: 2, r20: 2, r30: 2 },
		]);
		// every claimed bound settles; every wrong guess drifts
		for (const row of [...TABLE, GAP]) {
			const r = ratioAt(row, 30) / ratioAt(row, 20);
			expect(r).toBeGreaterThan(0.8);
			expect(r).toBeLessThan(1.25);
			const w = ratioAt(row, 30, 'wrong') / ratioAt(row, 20, 'wrong');
			expect(w > 1.08 || w < 1 / 1.08).toBe(true);
		}
		expect(1 / Math.log2(1.5)).toBeCloseTo(1.71, 2); // ternary limit
	});

	it('wrong reasoning numbers, gap, Akra-Bazzi', () => {
		expect(drift()).toEqual({ mergeVsN: [11, 21, 31], cdqVsNlogn: [5.6, 10.55, 15.53] });
		expect(gap()).toEqual({ vsLoglog: [1.18, 1.06, 1.02], vsN: [3.93, 4.6, 4.99] });
		expect(akraBazzi()).toEqual({ p: 0.84, ratios: [6.53, 8.83, 9.62], thirds: [1.06, 1.07, 1.08] });
	});
});

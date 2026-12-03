import { describe, expect, it } from 'vitest';
import { bruteLazy } from '../engines/segment-tree/demos/lazy';
import { EXAMPLE, OVERVIEW_INPUT, overviewStep, runModel, scale, stepsFor, workedSteps } from './figures';

const steps = stepsFor(EXAMPLE);
const st = (i: number) => steps[i].state;

describe('lazy segment tree page figures', () => {
	it('worked example numbers', () => {
		const W = workedSteps();
		expect(st(W.rootFull).values[1]).toBe(52);
		expect(st(W.rootFull).tags?.[1]?.text).toBe('+2');
		// after the root push: children 2 and 3 hold 17 + 8 = 25 and 19 + 8 = 27, root tag gone
		expect(st(W.rootPush).values[2]).toBe(25);
		expect(st(W.rootPush).values[3]).toBe(27);
		expect(st(W.rootPush).tags?.[1]).toBeUndefined();
		expect(st(W.rootPush).tags?.[2]?.text).toBe('+2');
		expect(st(W.full5).values[5]).toBe(15);
		expect(st(W.full5).tags?.[5]?.text).toBe('+3');
		const done = st(W.add2Done);
		expect(done.values[1]).toBe(56);
		expect([4, 5, 6, 7].map((v) => done.tags?.[v]?.text)).toEqual(['+2', '+3', '+3', '+2']);
		expect([2, 3].map((v) => done.tags?.[v])).toEqual([undefined, undefined]);
		expect([2, 3, 4, 5, 6, 7].map((v) => done.values[v])).toEqual([27, 29, 12, 15, 13, 16]);
		// leaves under tags are stale: leaf 11 (position 4) still 2
		expect(done.values[11]).toBe(2);
		expect(steps[W.add2Done].args?.tags).toBe(4);
		expect(st(W.push5).values[10]).toBe(10);
		expect(st(W.push5).values[11]).toBe(5);
		expect(steps[W.sumDone].args?.result).toBe(24);
		expect(steps[W.sumDone].args?.pieces).toBe(3);
		expect(bruteLazy(EXAMPLE)).toEqual([24]);
		expect(W.rootFull < W.rootPush && W.rootPush < W.full5 && W.full5 < W.add2Done && W.add2Done < W.push5 && W.push5 < W.sumDone).toBe(true);
	});

	it('overview: four covered nodes, four tags, 11 visited', () => {
		const s = stepsFor(OVERVIEW_INPUT);
		const i = overviewStep();
		const tags = Object.entries(s[i].state.tags ?? {}).filter(([, t]) => t).map(([v]) => Number(v));
		expect(tags.sort((a, b) => a - b)).toEqual([5, 6, 9, 14]);
		const visited = s.slice(0, i).filter((x) => ['out', 'add.full', 'add.leaf', 'partial', 'partial.push'].includes(x.msg ?? '')).length;
		expect(visited).toBe(11);
		expect(s[i].state.values[1]).toBe(76 + 12);
	});

	it('counterexample and mistakes', () => {
		const a = [5, 3, 7, 2, 6, 1, 4, 8];
		const ops = [{ kind: 'add', l: 1, r: 8, x: 2 }, { kind: 'sum', l: 4, r: 7 }] as const;
		expect(runModel(a, [...ops])).toEqual([21]);
		expect(runModel(a, [...ops], 'noPushInSum')).toEqual([13]);
		expect(runModel(a, [...ops], 'lenMinusOne')).toEqual([15]);
	});

	it('scale numbers', () => {
		expect(scale()).toEqual({ levels: 18, perOp: 72, total: 7200000, brute: 1e10, maxNode: 262141, bytes: 6400000 });
	});
});

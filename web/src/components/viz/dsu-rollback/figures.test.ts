import { describe, expect, it } from 'vitest';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import { missingMessages } from '../kit/stepper/code';
import { seeded } from '../kit/stepper/rng';
import { bruteAnswers, dcDemo, L, lifetimes, parseInput, placeInterval, segNodes, type DcInput } from './model';
import { EXAMPLE, frames, resultOf, runDc } from './figures';

describe('dsu rollback visualizer model', () => {
	it('engine contract', () => {
		checkDemoContract(expect, dcDemo, { minSteps: 10, maxSteps: 120 });
		checkErrors(expect, dcDemo, [
			{ n: '1', edges: '1-2', events: '-1-2' },
			{ n: '9', edges: '1-2', events: '-1-2' },
			{ n: 'x', edges: '1-2', events: '-1-2' },
			{ n: '4', edges: '1-1', events: '+1-2' },
			{ n: '4', edges: '1-2 2-1', events: '+1-3' },
			{ n: '4', edges: '1-5', events: '+1-3' },
			{ n: '4', edges: '', events: '+1-3' },
			{ n: '4', edges: '1-2', events: '+1-2' },
			{ n: '4', edges: '1-2', events: '-1-3' },
			{ n: '4', edges: '1-2', events: '' },
			{ n: '4', edges: '1-2', events: '+1-3 +1-4 +2-3 +2-4 -1-3 -1-4 -2-3 -2-4' },
			{ n: '4', edges: '1-2', events: '*1-3' },
		]);
		const empty: DcInput = { n: 3, edges: [[1, 2]], events: [[1, 2, 3], [2, 3, 2]] };
		expect(missingMessages(runDc(empty), dcDemo.messages)).toEqual([]);
	});

	it('code panel lines exist in the template', () => {
		for (const [k, v] of Object.entries(L)) expect(v, k).toBeGreaterThan(0);
	});

	it('answers agree with a brute force on random inputs, and everything is rolled back', () => {
		const rnd = seeded(3);
		for (let round = 0; round < 400; round += 1) {
			const input = dcDemo.random(rnd);
			const r = resultOf(input);
			expect(r.answers, JSON.stringify(input)).toEqual(bruteAnswers(input));
			const st = runDc(input);
			const last = st[st.length - 1].state;
			expect(last.history).toEqual([]);
			expect(last.dsu.every((v) => v.parent === null)).toBe(true);
		}
	});

	it('every interval is stored on at most 2 log2 T nodes that exactly cover it', () => {
		for (let T = 1; T <= 40; T += 1) {
			const nodes = segNodes(T);
			for (let l = 0; l <= T; l += 1)
				for (let r = l; r <= T; r += 1) {
					const at = placeInterval(T, l, r);
					const covered = at.flatMap((v) => {
						const [lo, hi] = nodes.get(v)!;
						return Array.from({ length: hi - lo }, (_, i) => lo + i);
					});
					expect(covered.sort((a, b) => a - b)).toEqual(Array.from({ length: r - l }, (_, i) => l + i));
					expect(at.length).toBeLessThanOrEqual(Math.max(1, 2 * Math.ceil(Math.log2(T))));
				}
		}
	});

	it('worked example numbers printed on the page (the CSES sample, same as the C++ template)', () => {
		expect(lifetimes(EXAMPLE).map((iv) => `${iv.a}-${iv.b} [${iv.l},${iv.r})`)).toEqual(['3-5 [0,2)', '1-2 [3,4)', '1-4 [0,4)', '2-3 [0,4)', '2-5 [1,4)']);
		const r = resultOf(EXAMPLE);
		expect(r.answers).toEqual([2, 2, 2, 1]);
		expect(r.placements).toBe(6);
		expect(r.unions).toBe(5);
		const f = frames();
		const st = runDc();
		const placed = st[f.placed].state.seg.map((x) => `${x.label}:${x.sub ?? ''}`);
		expect(placed).toEqual(['[0,4):1-4 2-3', '[0,2):3-5', '[0,1):', '[1,2):2-5', '[2,4):2-5', '[2,3):', '[3,4):1-2']);
		expect(st[f.rootUnite].args).toMatchObject({ child: 3, root: 2, comps: 3 });
		expect(st[f.leftUnite].args).toMatchObject({ child: 5, root: 2, comps: 2 });
		expect(st[f.leafSame].args).toMatchObject({ ra: 2 });
		expect(st[f.leftRollback].args).toMatchObject({ cnt: 1, list: '5→2', comps: 3 });
		expect(st[f.leaf3].args).toMatchObject({ comps: 1 });
		expect(f.count).toBe(st.length);
	});

	it('parser', () => {
		expect(parseInput('5', '1-4 2-3 3-5', '+2-5 -3-5 +1-2')).toEqual(EXAMPLE);
		expect(parseInput('5', '1-4', '-4-1')).toEqual({ n: 5, edges: [[1, 4]], events: [[2, 4, 1]] });
	});
});

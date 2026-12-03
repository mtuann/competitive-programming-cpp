import { describe, expect, it } from 'vitest';
import { seeded, stepsOf } from '../kit/stepper/demo';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import { angleLess, angleSortDemo, angleSorted, ANGLE_VECS, bounds, doubleTrap, SAMPLE, W, worked } from './figures';
import { bruteVerdict, PLT_CODE, PLT_EXAMPLE, pointLocationDemo, solveQuery } from './point-location';

describe('point location demo', () => {
	it('code panel is the solution', () => {
		expect(PLT_CODE.startsWith('__int128 cross(')).toBe(true);
		expect(PLT_CODE).toContain('while (t--)');
	});
	it('contract', () => checkDemoContract(expect, pointLocationDemo, { minSteps: 8 }));
	it('rejects bad input', () =>
		checkErrors(expect, pointLocationDemo, [
			{ ab: '1 1, 1 1', p: '2 2' },
			{ ab: '1 1', p: '2 2' },
			{ ab: '1 1, 2 2', p: '' },
			{ ab: '1 1, 2 2', p: '1 20' },
			{ ab: '1 1, 2 2', p: Array(7).fill('1 2').join(', ') },
		]));
	it('verdicts match the 3x3 determinant (random, and huge coordinates through BigInt)', () => {
		const rnd = seeded(5);
		for (let k = 0; k < 300; k++) {
			const input = pointLocationDemo.random(rnd);
			const last = stepsOf(pointLocationDemo, input, 'en').at(-1)!;
			const want = input.qs.map((p) => bruteVerdict(input.line[0], input.line[1], p)).join(' ');
			expect(last.args!.out).toBe(want);
		}
	});
	it('worked example: numbers printed on the page', () => {
		const w = worked();
		expect(w.map((q) => q.c)).toEqual([6, -6, 0, 0]);
		expect(w.map((q) => q.verdict)).toEqual(['LEFT', 'RIGHT', 'TOUCH', 'TOUCH']);
		expect(w[0].u).toEqual([4, 2]);
		expect(w.map((q) => q.v)).toEqual([
			[1, 2],
			[3, 0],
			[2, 1],
			[6, 3],
		]);
		expect(w.map((q) => q.onSeg)).toEqual([false, false, true, false]);
		const steps = stepsOf(pointLocationDemo, PLT_EXAMPLE, 'en');
		expect(steps.length).toBe(W.steps);
		expect(steps[W.vec1].msg).toBe('vec');
		expect(steps[W.left].msg).toBe('left');
		expect(steps[W.right].msg).toBe('right');
		expect(steps[W.touchIn].msg).toBe('touch.in');
		expect(steps[W.touchOut].msg).toBe('touch.out');
		expect(steps.at(-1)!.args!.out).toBe('LEFT RIGHT TOUCH TOUCH');
		const sample = stepsOf(pointLocationDemo, SAMPLE, 'en');
		expect(sample.at(-1)!.args!.out).toBe('LEFT RIGHT TOUCH');
		// Can-you-start / check-yourself numbers
		expect(solveQuery([0, 0], [3, 0], [2, 1]).c).toBe(3);
		expect(solveQuery([0, 0], [3, 0], [2, -1]).c).toBe(-3);
		expect(solveQuery([1, 1], [3, 3], [7, 7]).c).toBe(0);
		expect(solveQuery([5, 3], [1, 1], [2, 3]).c).toBe(-6); // reversed direction flips the sign
		expect(PLT_EXAMPLE.qs.map((p) => solveQuery([5, 3], [1, 1], p).verdict)).toEqual(['RIGHT', 'LEFT', 'TOUCH', 'TOUCH']);
		expect(solveQuery([1, 1], [5, 3], [-3, -1]).c).toBe(0);
		expect(solveQuery([0, 0], [0, 5], [-1, 2]).c).toBe(5);
		expect(solveQuery([0, 0], [0, 5], [3, 2]).c).toBe(-15);
		expect(solveQuery([1, 1], [5, 3], [2, 2]).c).toBe(2);
		expect(solveQuery([0, 0], [4, 0], [0, 3]).c).toBe(12);
		expect(solveQuery([1, 1], [4, 2], [2, 5]).c).toBe(11);
		expect(2 * 1 + 1 * -2).toBe(0); // dot((2, 1), (1, -2))
		expect((6 / Math.sqrt(20)).toFixed(3)).toBe('1.342');
	});
});

describe('overflow bounds', () => {
	it('exact limits', () => {
		const b = bounds();
		expect(b.llmax.toString()).toBe('9223372036854775807');
		expect(b.shared.toString()).toBe('4000000000000000000');
		expect(b.free.toString()).toBe('8000000000000000000');
		expect(b.sharedMaxC.toString()).toBe('1518500249');
		expect(b.freeMaxC.toString()).toBe('1073741823');
		expect(b.freeMaxC).toBe(2n ** 30n - 1n);
		expect(b.intSharedMaxC).toBe(23170n);
		expect(b.intFreeMaxC).toBe(16383n);
		expect(b.queryBytes).toBe(48);
		expect(b.allQueriesBytes).toBe(4800000);
		expect(b.margin.toString()).toBe('1223372036854775807');
		expect(b.lineIntersection < b.int128max).toBe(true);
		expect(b.freeProduct < b.int128max).toBe(true);
		expect(b.freeProduct.toString()).toBe('64000000000000000000000000000000000000');
		expect(b.lineIntersection.toString()).toBe('16000000000000000000000000000000000000');
	});
});

describe('double trap', () => {
	it('exact cross 1, double 0', () => {
		const d = doubleTrap();
		expect(d.u).toEqual([1999999999, 1999999998]);
		expect(d.v).toEqual([2000000000, 1999999999]);
		expect(d.exact1.toString()).toBe('3999999996000000001');
		expect(d.exact2.toString()).toBe('3999999996000000000');
		expect(d.exact).toBe(1n);
		expect(d.dbl).toBe(0);
		expect(d.d1).toBe(d.d2);
		expect(d.d1).toBe(3999999996000000000);
	});
});

describe('angle order', () => {
	it('matches atan2 and prints the sorted order', () => {
		const ang = (u: [number, number]) => {
			const t = Math.atan2(u[1], u[0]);
			return t < 0 ? t + 2 * Math.PI : t;
		};
		for (const u of ANGLE_VECS) for (const v of ANGLE_VECS) if (u !== v) expect(angleLess(u, v)).toBe(ang(u) < ang(v));
		expect(angleSorted().map((v) => `(${v[0]}, ${v[1]})`).join(', ')).toBe('(3, 0), (2, 2), (1, 3), (-3, 1), (-1, 0), (-2, -2), (0, -3), (2, -1)');
		// cross alone is cyclic on (1, 0), (0, 1), (-1, -1)
		expect(angleLess([1, 0], [0, 1]) && angleLess([0, 1], [-1, -1]) && !angleLess([-1, -1], [1, 0])).toBe(true);
		expect(stepsOf(angleSortDemo, ANGLE_VECS, 'vi').length).toBe(1);
	});
});

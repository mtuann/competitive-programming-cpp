import { describe, expect, it } from 'vitest';
import template from '../../../../../templates/geometry/min-enclosing-circle.cpp?raw';
import { collect } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { seeded, randInt, stepsOf } from '../kit/stepper/demo';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import type { Pt } from '../engines/geometry/types';
import { bounds, counterDemo, counterNumbers, doubleTrap, workedNumbers, workedSteps } from './figures';
import { bruteFlags, flagsOf, MEC_CODE, messages, SAMPLE, side, welzl, welzlDemo } from './welzl';

describe('welzl demo', () => {
	it('code panel is min_enclosing_circle from the template', () => {
		expect(MEC_CODE.startsWith('Circle min_enclosing_circle')).toBe(true);
		expect(template).toContain('if (cross(a, b, c) < 0) det = -det;');
	});
	it('contract', () => {
		checkDemoContract(expect, welzlDemo, { minSteps: 8 });
		checkDemoContract(expect, counterDemo, { minSteps: 1, randomRuns: 1 });
	});
	it('rejects bad input', () =>
		checkErrors(expect, welzlDemo, [{ p: '1 1' }, { p: '1 1, 1 1' }, { p: '1 2, 3' }, { p: '0 0, 10 0' }, { p: 'a b, 1 2' }]));
	it('every message key exists in both languages', () => {
		expect(missingMessages(collect(welzlDemo.run(SAMPLE, 'en')), messages)).toEqual([]);
		expect(Object.keys(messages.en).sort()).toEqual(Object.keys(messages.vi).sort());
	});
	it('agrees with the brute force on random sets, in every order', () => {
		const rnd = seeded(11);
		for (let t = 0; t < 3000; t++) {
			const n = randInt(rnd, 2, 9);
			const r = randInt(rnd, 1, 6);
			const seen = new Set<string>();
			const pts: Pt[] = [];
			while (pts.length < Math.min(n, (2 * r + 1) ** 2)) {
				const p: Pt = [randInt(rnd, -r, r), randInt(rnd, -r, r)];
				if (!seen.has(`${p}`)) seen.add(`${p}`), pts.push(p);
			}
			const { C } = welzl(pts);
			expect(pts.every((q) => side(C, q) >= 0)).toBe(true);
			expect(flagsOf(pts, C)).toBe(bruteFlags(pts));
			const last = stepsOf(welzlDemo, pts, 'en').at(-1)!;
			expect(last.args!.flags).toBe(bruteFlags(pts));
		}
	});
});

describe('page numbers', () => {
	it('worked example', () => {
		const w = workedSteps();
		expect(w).toEqual({ firstDiameter: 3, grow: 11, restart: 24, diameter74: 29, three: 30, total: 37 });
		const n = workedNumbers();
		expect(n.tests).toBe(35);
		expect(n.rebuilds).toEqual([6, 9, 1]);
		expect(n.center).toEqual([1.5, 0.5]);
		expect(n.r2).toBeCloseTo(6.5, 12);
		expect(flagsOf(SAMPLE, welzl(SAMPLE).C)).toBe('10011001');
		const s = collect(welzlDemo.run(SAMPLE, 'en'));
		expect(s[w.firstDiameter].args).toMatchObject({ r2: '0.5' });
		expect(s[w.grow].args).toMatchObject({ r2: '4.25' });
		expect(s[w.diameter74].args).toMatchObject({ r2: '4.5' });
		expect(s[w.three].args).toMatchObject({ r2: '6.5' });
		expect(s[w.restart - 1].msg).toBe('i.on'); // point 6 on the circle with diameter 4-3
		expect(s[w.restart - 2].msg).toBe('i.in');
	});
	it('counterexample: farthest pair', () => {
		const c = counterNumbers();
		expect([c.d01, c.d02, c.d12]).toEqual([64, 65, 65]);
		expect(c.pairR2).toBe(16.25);
		expect(c.dist1).toBe(48.25);
		expect(c.mecCenter[0]).toBeCloseTo(4, 12);
		expect(c.mecCenter[1]).toBeCloseTo(33 / 14, 12);
		expect(c.mecR2).toBeCloseTo(16 + 1089 / 196, 12);
		expect(Math.round(c.mecR2 * 100) / 100).toBe(21.56);
	});
	it('guided exercise answers', () => {
		const sorted: Pt[] = [[0, 0], [0, -1], [-1, 1], [2, 0], [1, -2], [1, 3], [3, 2], [4, 1]];
		expect(welzl(sorted).tests).toBe(51);
		expect(welzl(sorted).rebuilds[0]).toBe(7);
		expect(welzl(SAMPLE).rebuilds[0]).toBe(6);
		const sq: Pt[] = [[0, 0], [2, 0], [2, 2], [0, 2]];
		expect(welzl(sq).C).toEqual({ k: 2, p: [[2, 2], [0, 0]] });
		expect(flagsOf(sq, welzl(sq).C)).toBe('1111');
		const right: Pt[] = [[0, 0], [6, 0], [0, 8]];
		expect(welzl(right).C.k).toBe(2);
		expect(flagsOf(right, welzl(right).C)).toBe('111');
		expect(welzl([[0, 0], [8, 0], [4, 7]]).C.k).toBe(3);
		// check yourself 1: (0,0), (4,0), (2,1): diameter, radius 2
		const obt: Pt[] = [[0, 0], [4, 0], [2, 1]];
		expect(welzl(obt).C.k).toBe(2);
		expect(flagsOf(obt, welzl(obt).C)).toBe('110');
	});
	it('predicate bounds', () => {
		const b = bounds();
		expect(b.detLC).toBe(1920000000000000000n);
		expect(b.detLC < b.llmax).toBe(true);
		expect(b.detTemplate).toBe(12n * 10n ** 36n);
		expect(b.detTemplate < b.i128max).toBe(true);
		expect(b.intProduct).toBe(64n * 10n ** 16n);
	});
	it('double trap at R = 5e8', () => {
		const d = doubleTrap();
		expect(d.exactPower).toBe(1n);
		expect(d.doubleEqual).toBe(true);
		expect(d.distDouble).toBe(0);
	});
});

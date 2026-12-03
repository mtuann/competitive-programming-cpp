import { describe, expect, it } from 'vitest';
import template from '../../../../../templates/geometry/direction-counting.cpp?raw';
import { collect } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { seeded, randInt } from '../kit/stepper/rng';
import type { Pt } from '../engines/geometry/types';
import { bruteRight, classesOf, EXAMPLE, lineDir, parseDistinct, perp, RIGHT_CODE, rightDemo, rightMessages, rightTriangles } from './directions';
import { perAnchor, stepsOf, workedSteps } from './figures';

const totalOf = (p: Pt[]) => Number(collect(rightTriangles(p, 'en')).at(-1)!.vars!.total);

describe('counting geometry page: worked example', () => {
	it('the demo passes the engine contract and shows the template function', () => {
		checkDemoContract(expect, rightDemo);
		expect(RIGHT_CODE.startsWith('long long count_right_triangles(const vector<Pt> &p)')).toBe(true);
		expect(template).toContain('if (dx < 0 || (dx == 0 && dy < 0)) dx = -dx, dy = -dy;');
	});
	it('step indices and the numbers printed on the page', () => {
		const w = workedSteps();
		const s = stepsOf();
		expect(w).toEqual({ anchorA: 1, matchA: 2, anchorB: 3, matchB: 4, matchC: 6, total: 12 });
		expect(s[0].args).toMatchObject({ n: 5, triples: 10 });
		expect(classesOf(EXAMPLE, 0).map((c) => [c.d, c.members.length])).toEqual([[[0, 1], 1], [[1, -1], 1], [[1, 0], 1], [[2, -1], 1]]);
		expect(classesOf(EXAMPLE, 1).map((c) => [c.d, c.members.length])).toEqual([[[0, 1], 1], [[1, 0], 2], [[2, 1], 1]]);
		expect(classesOf(EXAMPLE, 2).map((c) => [c.d, c.members.length])).toEqual([[[1, -1], 1], [[1, 0], 2], [[1, 1], 1]]);
		expect(s[w.matchA].args).toMatchObject({ d: '(0, 1)', q: '(1, 0)', prod: 1 });
		expect(s[w.matchB].args).toMatchObject({ d: '(0, 1)', q: '(1, 0)', c2: 2, prod: 2 });
		expect(s[w.matchC].args).toMatchObject({ d: '(1, -1)', q: '(1, 1)', prod: 1 });
		expect(perAnchor()).toEqual([1, 2, 1, 2, 1]);
		expect(s.at(-1)!.vars).toMatchObject({ total: 7 });
		expect(bruteRight(EXAMPLE)).toBe(7);
	});
	it('keys', () => {
		expect(lineDir(2, 4)).toEqual([1, 2]);
		expect(lineDir(-2, -4)).toEqual([1, 2]);
		expect(lineDir(0, -3)).toEqual([0, 1]);
		expect(perp([1, 2])).toEqual([2, -1]);
		expect(perp([2, -1])).toEqual([1, 2]);
		expect(perp([1, 0])).toEqual([0, 1]);
	});
});

describe('counting geometry page: claims', () => {
	it('the demo agrees with the brute force on random inputs', () => {
		const rnd = seeded(2098);
		for (let t = 0; t < 1500; t++) {
			const n = randInt(rnd, 3, 9);
			const seen = new Set<string>();
			const p: Pt[] = [];
			while (p.length < n) {
				const q: Pt = [randInt(rnd, -3, 3), randInt(rnd, -3, 3)];
				if (!seen.has(`${q}`)) seen.add(`${q}`), p.push(q);
			}
			expect(totalOf(p)).toBe(bruteRight(p));
		}
	});
	it('the 3 x 3 grid and the triples count of How Far It Scales', () => {
		const g: Pt[] = [];
		for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) g.push([x, y]);
		expect(totalOf(g)).toBe(bruteRight(g));
		expect(totalOf(g)).toBe(44);
		expect((1500 * 1499 * 1498) / 6).toBe(561375500);
		expect(1500 * 1499).toBe(2248500);
	});
	it('parse errors and messages', () => {
		expect(parseDistinct('0 0, 1 1, 0 0')).toEqual({ ok: false, error: 'distinct' });
		expect(parseDistinct('0 0, 1 1')).toEqual({ ok: false, error: 'count' });
		expect(missingMessages(stepsOf(), rightMessages)).toEqual([]);
		expect(missingMessages(stepsOf([[0, 0], [1, 1], [2, 2]]), rightMessages)).toEqual([]);
	});
});

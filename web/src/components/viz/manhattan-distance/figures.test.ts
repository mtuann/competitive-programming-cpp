import { describe, expect, it } from 'vitest';
import template from '../../../../../templates/geometry/manhattan-distance.cpp?raw';
import { collect } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { randInt, seeded, stepsOf } from '../kit/stepper/demo';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import type { Pt } from '../engines/geometry/types';
import { bounds, octantDemo, octantNumbers, rotationDemo, ROT_PTS, trapDemo, trapNumbers, workedNumbers, workedSteps, OCT_IN, OCT_OUT, inOctant0 } from './figures';
import { bruteAnswers, farthestAnswers, farthestDemo, FP_CODE, manhattan, messages, rot, SAMPLE } from './manhattan';

describe('farthest-pair demo', () => {
	it('code panel is FarthestPair from the template', () => {
		expect(FP_CODE.startsWith('struct FarthestPair')).toBe(true);
		expect(template).toContain('return max(mxu - mnu, mxv - mnv);');
	});
	it('contract', () => {
		checkDemoContract(expect, farthestDemo, { minSteps: 3 });
		for (const d of [rotationDemo, trapDemo, octantDemo]) checkDemoContract(expect, d, { minSteps: 1, randomRuns: 1 });
	});
	it('rejects bad input', () => checkErrors(expect, farthestDemo, [{ p: '' }, { p: '1 2, 3' }, { p: '0 0, 10 0' }, { p: 'a b' }]));
	it('every message key exists in both languages', () => {
		expect(missingMessages(collect(farthestDemo.run(SAMPLE, 'en')), messages)).toEqual([]);
		expect(Object.keys(messages.en).sort()).toEqual(Object.keys(messages.vi).sort());
	});
	it('agrees with the brute force, and the drawn pair is at the answer distance', () => {
		const rnd = seeded(7);
		for (let t = 0; t < 3000; t++) {
			const n = randInt(rnd, 1, 10);
			const r = randInt(rnd, 1, 9);
			const pts: Pt[] = Array.from({ length: n }, () => [randInt(rnd, -r, r), randInt(rnd, -r, r)]);
			const want = bruteAnswers(pts);
			expect(farthestAnswers(pts)).toEqual(want);
			const s = stepsOf(farthestDemo, pts, 'en');
			expect(s.at(-1)!.args!.answers).toBe(want.join(' '));
			for (const st of s.slice(1, -1)) {
				const { p, a, b, ans } = st.args as { p: number; a: number; b: number; ans: number };
				expect(ans).toBe(want[p]);
				if (p > 0) expect(manhattan(pts[a], pts[b])).toBe(ans);
			}
		}
	});
	it('rotation identity |dx| + |dy| = max(|du|, |dv|)', () => {
		const rnd = seeded(3);
		for (let t = 0; t < 2000; t++) {
			const a: Pt = [randInt(rnd, -50, 50), randInt(rnd, -50, 50)];
			const b: Pt = [randInt(rnd, -50, 50), randInt(rnd, -50, 50)];
			const [ua, va] = rot(a);
			const [ub, vb] = rot(b);
			expect(manhattan(a, b)).toBe(Math.max(Math.abs(ua - ub), Math.abs(va - vb)));
		}
	});
});

describe('page numbers', () => {
	it('worked example', () => {
		expect(workedSteps()).toEqual({ first: 1, second: 2, third: 3, inside: 4, last: 5, total: 7 });
		const w = workedNumbers();
		expect(w.answers).toEqual([0, 3, 4, 4, 7]);
		expect(w.uv).toEqual([
			[2, 0],
			[5, 1],
			[6, -2],
			[3, 1],
			[9, -1],
		]);
		const s = collect(farthestDemo.run(SAMPLE, 'en'));
		const W = workedSteps();
		expect(s[W.second].args).toMatchObject({ ru: 3, rv: 1, ans: 3, a: 1, b: 0, changed: 'max u and max v' });
		expect(s[W.third].args).toMatchObject({ ru: 4, rv: 3, ans: 4, a: 2, b: 0, changed: 'max u and min v' });
		expect(s[W.inside].msg).toBe('same');
		expect(s[W.last].args).toMatchObject({ ru: 7, rv: 3, ans: 7, a: 4, b: 0, changed: 'max u' });
	});
	it('guided exercise and check yourself', () => {
		const ranges = (pts: Pt[]) => {
			const s = collect(farthestDemo.run(pts, 'en')).filter((x) => x.args?.p !== undefined);
			return s.map((x) => [x.args!.ru, x.args!.rv]);
		};
		expect(ranges(SAMPLE)).toEqual([[0, 0], [3, 1], [4, 3], [4, 3], [7, 3]]);
		expect(farthestAnswers([[0, 0], [5, -5]])).toEqual([0, 10]);
		expect(ranges([[0, 0], [5, -5]]).at(-1)).toEqual([0, 10]);
		expect(farthestAnswers([[0, 0], [4, 1], [1, 4]])).toEqual([0, 5, 6]);
		const g4 = collect(farthestDemo.run([[0, 0], [6, 0], [0, 6], [2, 2]], 'en')).filter((x) => x.args?.p !== undefined);
		expect(g4.map((x) => x.args!.ans)).toEqual([0, 6, 12, 12]);
		expect(g4.map((x) => x.args!.changed)).toEqual(['max u and min u and max v and min v', 'max u and max v', 'min v', '']);
		expect(farthestAnswers([[1, 5], [4, 1], [6, 6]]).at(-1)).toBe(7);
		expect(ranges([[1, 5], [4, 1], [6, 6]]).at(-1)).toEqual([7, 7]);
		expect(farthestAnswers([[0, 5], [5, 0]]).at(-1)).toBe(10);
		const [u1, v1] = rot([2, 7]);
		const [u2, v2] = rot([5, 3]);
		expect((Math.abs(u1 - u2) + Math.abs(v1 - v2)) / 2).toBe(4);
		// mistake 3's tiny test: bounding-box half-perimeter vs the true answers
		expect(farthestAnswers([[0, 0], [10, 1], [1, 10]])).toEqual([0, 11, 18]);
		// Lemma 4 with closed borders: equality
		expect([manhattan([0, 0], [2, 0]), manhattan([0, 0], [1, 1]), manhattan([2, 0], [1, 1])]).toEqual([2, 2, 2]);
	});
	it('Lemma 4 (half-open octant) holds exhaustively on a small grid', () => {
		const R = 6;
		const pts: Pt[] = [];
		for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) if (x || y) pts.push([x, y]);
		const oct = pts.filter(inOctant0);
		for (const p of oct)
			for (const q of oct)
				if ((p[0] !== q[0] || p[1] !== q[1]) && manhattan([0, 0], p) <= manhattan([0, 0], q)) expect(manhattan(p, q)).toBeLessThan(manhattan([0, 0], q));
	});
	it('figures', () => {
		expect(ROT_PTS.map((p) => manhattan(p, [0, 0]))).toEqual([3, 3, 3, 3, 2]);
		expect(trapNumbers()).toMatchObject({ mdx: 4, mdy: 4, wrong: 8, best: 6 });
		const o = octantNumbers();
		expect(o).toMatchObject({ allIn: true, noneOut: true, nearest: [2, 1], dist: 3 });
		// the octant's nearest by brute Manhattan distance is the same point
		const near = OCT_IN.filter(inOctant0).reduce((b, p) => (manhattan(p, [0, 0]) < manhattan(b, [0, 0]) ? p : b));
		expect(near).toEqual([2, 1]);
		expect(OCT_OUT.some((p) => p[0] === p[1])).toBe(true); // a point on the 45° border is excluded
		const b = bounds();
		expect(b.maxDist > b.intMax && b.u < b.intMax).toBe(true);
		expect(b.sumAll > b.llMax).toBe(true);
	});
});

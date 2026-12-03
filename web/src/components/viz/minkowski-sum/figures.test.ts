import { describe, expect, it } from 'vitest';
import template from '../../../../../templates/geometry/minkowski-sum-convex.cpp?raw';
import { collect } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { randInt, seeded, stepsOf } from '../kit/stepper/demo';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import type { Pt } from '../engines/geometry/types';
import { counterNumbers, counterDemo, L_SHAPE, scaleNumbers, TRUE_SUM, UNIT, WITNESS, workedNumbers, workedSteps } from './figures';
import { add, cross, isConvexPolygon, messages, MINK_CODE, minkDemo, minkowskiSum, normalize, SAMPLE, signedArea, sub } from './mink';

/** Reference: the convex hull of every pairwise vertex sum - the definition, with no angle merge. */
function hullOf(ps: Pt[]): Pt[] {
	const p = [...ps].sort((a, b) => a[0] - b[0] || a[1] - b[1]).filter((q, k, arr) => k === 0 || q[0] !== arr[k - 1][0] || q[1] !== arr[k - 1][1]);
	if (p.length < 3) return p;
	const cr = (o: Pt, a: Pt, b: Pt) => cross(sub(a, o), sub(b, o));
	const h: Pt[] = [];
	for (const q of p) {
		while (h.length >= 2 && cr(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop();
		h.push(q);
	}
	const lower = h.length + 1;
	for (let k = p.length - 2; k >= 0; k--) {
		while (h.length >= lower && cr(h[h.length - 2], h[h.length - 1], p[k]) <= 0) h.pop();
		h.push(p[k]);
	}
	h.pop();
	// normalize to the lowest vertex, like the template
	let s = 0;
	for (let k = 1; k < h.length; k++) if (h[k][1] < h[s][1] || (h[k][1] === h[s][1] && h[k][0] < h[s][0])) s = k;
	return [...h.slice(s), ...h.slice(0, s)];
}

const bruteSum = (P: Pt[], Q: Pt[]) => hullOf(P.flatMap((a) => Q.map((b) => add(a, b))));
const key = (v: Pt[]) => v.map(([x, y]) => `${x},${y}`).join(' ');

/** Point in a closed polygon given in counter-clockwise order (ray casting, boundary counts). */
function inPolygon(poly: Pt[], p: Pt): boolean {
	let inside = false;
	for (let i = 0, n = poly.length; i < n; i++) {
		const a = poly[i];
		const b = poly[(i + 1) % n];
		if (cross(sub(b, a), sub(p, a)) === 0 && Math.min(a[0], b[0]) <= p[0] && p[0] <= Math.max(a[0], b[0]) && Math.min(a[1], b[1]) <= p[1] && p[1] <= Math.max(a[1], b[1])) return true;
		if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
	}
	return inside;
}

describe('minkowski sum demo', () => {
	it('code panel is minkowski_sum_convex from the template', () => {
		expect(MINK_CODE.startsWith('vector<Point> minkowski_sum_convex')).toBe(true);
		expect(template).toContain('void ensure_ccw(vector<Point> &poly)');
	});

	it('contract', () => {
		checkDemoContract(expect, minkDemo, { minSteps: 8, maxSteps: 80 });
		checkDemoContract(expect, counterDemo, { minSteps: 1, randomRuns: 1 });
	});

	it('rejects bad input', () =>
		checkErrors(expect, minkDemo, [
			{ P: '0 0, 1 0', Q: '0 0, 1 0, 0 1' }, // too few vertices
			{ P: '0 0, 4 0, 1 1, 0 4', Q: '0 0, 1 0, 0 1' }, // P is not convex (a reflex vertex)
			{ P: '0 0, 1 0, 0 1', Q: '0 0, 2 0, 4 0' }, // Q has no area
			{ P: '0 0, 1 0, 0 1', Q: '1 2, 3' }, // odd count
			{ P: '0 0, 1 0, 0 1', Q: 'a b, 1 2, 3 4' }, // not integers
			{ P: '0 0, 20 0, 0 20', Q: '0 0, 1 0, 0 1' }, // out of range
		]));

	it('every message key exists in both languages', () => {
		expect(missingMessages(collect(minkDemo.run(SAMPLE, 'en')), messages)).toEqual([]);
		expect(Object.keys(messages.en).sort()).toEqual(Object.keys(messages.vi).sort());
	});

	it('the worked example prints exactly these numbers', () => {
		const w = workedNumbers();
		expect(w.np).toBe(4);
		expect(w.nq).toBe(3);
		expect(w.startP).toEqual([-3, -2]);
		expect(w.startQ).toEqual([-2, -1]);
		expect(w.takeP).toBe(3);
		expect(w.takeQ).toBe(2);
		expect(w.takeBoth).toBe(1); // the shared horizontal direction
		expect(w.vertices).toBe(6); // 4 + 3 edges, one direction shared
		expect(w.area).toBe(42);
		expect(w.areaP).toBe(14.5);
		expect(w.areaQ).toBe(4.5);
		expect(key(w.sum)).toBe('-5,-3 2,-3 3,0 2,3 -2,4 -4,1');
		const s = workedSteps();
		expect(w.steps).toBe(s.total);
		expect(s.total).toBe(9);
		expect(s.normalized).toBe(1);
		expect(s.firstBoth).toBe(2);
		expect(s.done).toBe(s.total - 1);
	});

	it('the last step reports the sum', () => {
		const last = stepsOf(minkDemo, SAMPLE, 'en').at(-1)!;
		expect(last.msg).toBe('done');
		expect(last.args?.k).toBe(6);
		expect(last.args?.area).toBe('42');
	});

	it('edge angles are printed on one increasing scale, the sentinel at +360', () => {
		const steps = stepsOf(minkDemo, SAMPLE, 'en').filter((s) => s.msg?.startsWith('take'));
		expect(steps.map((s) => s.args?.ap)).toEqual(['0°', '72°', '166°', '166°', '256°', '256°']);
		expect(steps.map((s) => s.args?.aq)).toEqual(['0°', '108°', '108°', '236°', '236°', '360°']);
	});

	it('a polygon plus a single point is a translation, and P + Q = Q + P', () => {
		expect(key(minkowskiSum(SAMPLE.P, [[0, 0]]))).toBe(key(normalize(SAMPLE.P)));
		expect(key(minkowskiSum(SAMPLE.P, SAMPLE.Q))).toBe(key(minkowskiSum(SAMPLE.Q, SAMPLE.P)));
	});

	it('agrees with the brute force on random convex polygons', () => {
		const rnd = seeded(7);
		let shared = 0;
		for (let t = 0; t < 2000; t++) {
			const mk = () => {
				const pts: Pt[] = [];
				for (let i = 0; i < randInt(rnd, 3, 8); i++) pts.push([randInt(rnd, -6, 6), randInt(rnd, -6, 6)]);
				return hullOf(pts);
			};
			const P = mk();
			const Q = mk();
			if (P.length < 3 || Q.length < 3) continue;
			const got = minkowskiSum(P, Q);
			expect(key(got)).toBe(key(bruteSum(P, Q)));
			expect(got.length).toBeLessThanOrEqual(P.length + Q.length);
			if (got.length < P.length + Q.length) shared++;
			for (let i = 0; i < got.length; i++) {
				expect(cross(sub(got[(i + 1) % got.length], got[i]), sub(got[(i + 2) % got.length], got[i]))).toBeGreaterThan(0);
			}
		}
		expect(shared).toBeGreaterThan(50); // shared edge directions really do occur
	});

	it('the counterexample: a non-convex input is silently wrong', () => {
		const c = counterNumbers();
		expect(isConvexPolygon(L_SHAPE)).toBe(false);
		expect(c.lArea).toBe(20);
		expect(c.trueArea).toBe(48);
		expect(c.wrongArea).toBe(36);
		expect(key(c.wrong)).toBe('0,0 8,0 8,4 2,4 2,6 0,6');
		// the witness really is in the true sum (as (1,4) + (2,2)) and really is missed
		expect(inPolygon(L_SHAPE, [1, 4])).toBe(true);
		expect(inPolygon(UNIT, [2, 2])).toBe(true);
		expect(add([1, 4], [2, 2])).toEqual(WITNESS);
		expect(inPolygon(TRUE_SUM, WITNESS)).toBe(true);
		expect(inPolygon(c.wrong, WITNESS)).toBe(false);
		expect(Math.abs(signedArea(TRUE_SUM))).toBe(48);
	});

	it('the scale numbers on the page', () => {
		const s = scaleNumbers();
		expect(s.bruteVertices).toBe(1.25e14);
		expect(s.sumVertices).toBe(150000);
		expect(s.coordMax).toBe(1.5e9);
		expect(s.crossMax).toBeGreaterThan(s.int64Max); // 1.8e19 does not fit a signed 64-bit integer
		expect(s.queryCost).toBe(18);
	});
});

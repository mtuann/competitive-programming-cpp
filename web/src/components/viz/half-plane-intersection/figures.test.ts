import { describe, expect, it } from 'vitest';
import template from '../../../../../templates/geometry/half-plane-intersection.cpp?raw';
import { collect } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { randInt, seeded, stepsOf } from '../kit/stepper/demo';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import type { Pt } from '../engines/geometry/types';
import { counterDemo, counterNumbers, EMPTY_FLOOR, scaleNumbers, workedNumbers, workedSteps } from './figures';
import { dist, HPI_CODE, hpiDemo, kernelOf, makeHP, messages, polygonHalfPlanes, SAMPLE, signedArea } from './hpi';

/** Brute force: every pair of boundary lines gives a candidate corner; keep the feasible ones and hull them. */
function bruteArea(poly: Pt[]): number {
	const { hps, box } = polygonHalfPlanes(poly);
	const c: Pt[] = [
		[-box, -box],
		[box, -box],
		[box, box],
		[-box, box],
	];
	const all = [...hps, ...c.map((p, i) => makeHP(p, c[(i + 1) % 4], 'box'))];
	const cand: Pt[] = [];
	for (let i = 0; i < all.length; i++)
		for (let j = i + 1; j < all.length; j++) {
			const d = all[i].d[0] * all[j].d[1] - all[i].d[1] * all[j].d[0];
			if (Math.abs(d) < 1e-12) continue;
			const t = ((all[j].p[0] - all[i].p[0]) * all[j].d[1] - (all[j].p[1] - all[i].p[1]) * all[j].d[0]) / d;
			const q: Pt = [all[i].p[0] + all[i].d[0] * t, all[i].p[1] + all[i].d[1] * t];
			if (all.every((h) => dist(h, q) >= -1e-9)) cand.push(q);
		}
	if (cand.length < 3) return 0;
	cand.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
	const cr = (o: Pt, a: Pt, b: Pt) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
	const h: Pt[] = [];
	for (let pass = 0; pass < 2; pass++) {
		const start = h.length;
		for (const q of cand) {
			while (h.length >= start + 2 && cr(h[h.length - 2], h[h.length - 1], q) <= 1e-12) h.pop();
			h.push(q);
		}
		h.pop();
		cand.reverse();
	}
	return h.length < 3 ? 0 : Math.abs(signedArea(h));
}

describe('half-plane intersection demo', () => {
	it('code panel is halfplane_intersection from the template', () => {
		expect(HPI_CODE.startsWith('vector<Point> halfplane_intersection')).toBe(true);
		expect(template).toContain('if (h.dist(c) < -EPS_FEASIBLE) return {};');
	});

	it('contract', () => {
		checkDemoContract(expect, hpiDemo, { minSteps: 10, maxSteps: 80 });
		checkDemoContract(expect, counterDemo, { minSteps: 1, randomRuns: 1 });
	});

	it('rejects bad input', () =>
		checkErrors(expect, hpiDemo, [{ p: '1 1' }, { p: '0 0, 1 0' }, { p: '0 0, 2 0, 4 0' }, { p: '1 2, 3' }, { p: 'a b, 1 2, 3 4' }, { p: '0 0, 20 0, 0 20' }]));

	it('every message key exists in both languages', () => {
		expect(missingMessages(collect(hpiDemo.run(SAMPLE, 'en')), messages)).toEqual([]);
		expect(Object.keys(messages.en).sort()).toEqual(Object.keys(messages.vi).sort());
	});

	it('the worked example prints exactly these numbers', () => {
		const w = workedNumbers();
		expect(w.edges).toBe(6);
		expect(w.hps).toBe(6);
		expect(w.box).toBe(8);
		expect(w.dedups).toBe(4);
		expect(w.pushes).toBe(6);
		expect(w.pops).toBe(1);
		expect(w.kernelVertices).toBe(5);
		expect(w.kernelArea).toBeCloseTo(36, 9);
		expect(w.polygonArea).toBeCloseTo(60, 9);
		expect(w.steps).toBe(workedSteps().total);
		const s = workedSteps();
		expect(s.sorted).toBeGreaterThan(0);
		expect(s.dedup).toBeGreaterThan(0);
		expect(s.closeback).toBeGreaterThan(0);
		expect(s.done).toBe(s.total - 1);
	});

	it('the kernel of the worked example is the pentagon (−6,−4) (6,−4) (6,−2) (0,0) (−6,−2)', () => {
		const k = kernelOf(SAMPLE).map(([x, y]) => [Math.round(x * 1e9) / 1e9, Math.round(y * 1e9) / 1e9]);
		const want = new Set(['-6,-4', '6,-4', '6,-2', '0,0', '-6,-2']);
		expect(new Set(k.map((p) => `${p[0]},${p[1]}`))).toEqual(want);
	});

	it('the counterexample floor has an empty kernel', () => {
		const c = counterNumbers();
		expect(c.kernel).toBe(0);
		expect(c.area).toBeCloseTo(80, 9);
		expect(bruteArea(EMPTY_FLOOR)).toBeCloseTo(0, 9);
	});

	it('agrees with the brute force on random polygons', () => {
		const rnd = seeded(31);
		let nonEmpty = 0;
		for (let t = 0; t < 2000; t++) {
			const n = randInt(rnd, 3, 9);
			const pts: Pt[] = [];
			for (let i = 0; i < n; i++) {
				const ang = (2 * Math.PI * (i + 0.5)) / n;
				const rad = randInt(rnd, 2, 8);
				pts.push([Math.round(rad * Math.cos(ang)), Math.round(rad * Math.sin(ang))]);
			}
			if (pts.some((p, i) => p[0] === pts[(i + 1) % n][0] && p[1] === pts[(i + 1) % n][1])) continue;
			if (Math.abs(signedArea(pts)) < 1) continue;
			const k = kernelOf(pts);
			const got = k.length < 3 ? 0 : Math.abs(signedArea(k));
			expect(Math.abs(got - bruteArea(pts))).toBeLessThanOrEqual(1e-6);
			if (got > 1e-6) nonEmpty++;
			// every corner of the kernel satisfies every half-plane
			const { hps } = polygonHalfPlanes(pts);
			for (const q of k) for (const h of hps) expect(dist(h, q)).toBeGreaterThanOrEqual(-1e-6);
		}
		expect(nonEmpty).toBeGreaterThan(100);
	});

	it('the scale numbers on the page', () => {
		const s = scaleNumbers();
		expect(s.pairs).toBeGreaterThan(1.2e11);
		expect(s.memoryMB).toBeLessThan(50);
		expect(s.crossMax).toBe(8e14);
	});

	it('the last step of the example reports the kernel area', () => {
		const last = stepsOf(hpiDemo, SAMPLE, 'en').at(-1)!;
		expect(last.msg).toBe('done');
		expect(last.args?.area).toBe('36');
		expect(last.args?.k).toBe(5);
	});
});

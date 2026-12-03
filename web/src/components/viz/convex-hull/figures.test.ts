import { describe, expect, it } from 'vitest';
import template from '../../../../../templates/geometry/convex-hull.cpp?raw';
import { collect } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { bruteHullEdges, convexHullDemo, hullMessages } from '../engines/geometry/demos/convex-hull';
import { orient, type Pt } from '../engines/geometry/types';
import { seeded, randInt } from '../kit/stepper/rng';
import { BOUNDARY_CODE, hullBoundaryDemo, hullDemo, SAMPLE } from './hull';
import { chain, LINE, longLongBound, lowerPass, MEMORY, overviewStep, UNSORTED, workedSteps } from './figures';

const run = (d: typeof hullDemo, p: Pt[] = SAMPLE) => collect(d.run(p, 'en'));
const key = (p: Pt) => `${p[0]},${p[1]}`;

/** Brute force: p is on the boundary iff some other q has every point on the closed left of p -> q. */
function onBoundary(pts: Pt[], p: Pt) {
	const others = pts.filter((q) => key(q) !== key(p));
	if (!others.length) return true;
	return others.some((q) => pts.every((r) => orient(p, q, r) >= 0));
}

describe('convex hull page: worked example (CSES sample)', () => {
	it('both demos pass the engine contract', () => {
		checkDemoContract(expect, hullDemo);
		checkDemoContract(expect, hullBoundaryDemo);
	});
	it('the boundary code panel is convex_hull_boundary from the template', () => {
		expect(BOUNDARY_CODE.startsWith('vector<Point> convex_hull_boundary')).toBe(true);
		expect(template).toContain('cross(upper.back() - upper[upper.size() - 2], p - upper.back()) < 0');
	});
	it('step indices and the numbers printed on the page', () => {
		const w = workedSteps();
		const s = run(hullDemo);
		const b = run(hullBoundaryDemo);
		expect(w).toEqual({ sorted: 1, firstPop: 4, lowerDone: 11, straight: 18, keep: 18, total: 22, totalBoundary: 21 });
		expect(s[w.firstPop].vars).toMatchObject({ p: '2', cross: -4 });
		expect(s[w.firstPop].args).toMatchObject({ a: '0', b: '1' });
		expect([s[9].vars?.cross, s[10].vars?.cross]).toEqual([-2, -4]);
		expect(s[w.lowerDone].state.panels![0].items.map((x) => x.text)).toEqual(['0', '5']);
		expect(s[w.straight].vars).toMatchObject({ p: '1', cross: 0 });
		expect(s[w.straight].args).toMatchObject({ a: '5', b: '4' });
		expect(s.at(-1)!.args).toMatchObject({ order: '0 → 5 → 1' });
		expect(b[w.keep].msg).toBe('push.straight');
		expect(b.at(-1)!.args).toMatchObject({ order: '0 → 5 → 4 → 1' });
		expect(b.at(-2)!.vars?.cross).toBe(8);
		expect(s.at(-2)!.vars?.cross).toBe(16);
		// the hulls themselves, in coordinates
		expect(chain(SAMPLE, false, true)).toEqual([[2, 1], [6, 3], [2, 5]]);
		expect(chain(SAMPLE, true, true)).toEqual([[2, 1], [6, 3], [4, 4], [2, 5]]);
		expect(orient([6, 3], [4, 4], [2, 5])).toBe(0);
	});
	it('overview: the gallery example has lower and upper chains before the join', () => {
		const s = run(convexHullDemo, convexHullDemo.example);
		const st = s[overviewStep()];
		expect(st.state.panels!.length).toBe(2);
		expect(s.at(-1)!.msg).toBe('done');
	});
});

describe('convex hull page: claims', () => {
	it('counterexample: keep-collinear without the line branch repeats (1, 1)', () => {
		expect(chain(LINE, true, false)).toEqual([[0, 0], [1, 1], [2, 2], [1, 1]]);
		expect(chain(LINE, true, true)).toEqual(LINE);
		expect(chain(LINE, false, true)).toEqual([[0, 0], [2, 2]]);
	});
	it('long long suffices up to |coord| <= 1 518 500 249; 1e9 gives at most 4e18', () => {
		expect(longLongBound()).toBe(1518500249n);
		expect(4n * 10n ** 18n < (1n << 63n) - 1n).toBe(true);
		expect(4n * 2n * 2n * 10n ** 18n > (1n << 63n) - 1n).toBe(true); // check yourself: C = 2e9 overflows
	});
	it('counterexample: the same stack in input order loses the corner (4, 0)', () => {
		expect(lowerPass(UNSORTED)).toEqual([[0, 0], [2, -2], [2, 2]]);
		expect(chain(UNSORTED, false, true)).toEqual([[0, 0], [2, -2], [4, 0], [2, 2]]);
		expect(orient([2, -2], [2, 2], [4, 0])).toBe(-8);
	});
	it('check yourself and exercise numbers', () => {
		// lower hull trace (0,0),(1,1),(2,0),(3,2)
		expect(orient([0, 0], [1, 1], [2, 0])).toBe(-2);
		expect(orient([0, 0], [2, 0], [3, 2])).toBe(4);
		expect(lowerPass([[0, 0], [1, 1], [2, 0], [3, 2]])).toEqual([[0, 0], [2, 0], [3, 2]]);
		// upper hull (0,0),(1,2),(2,1),(3,0)
		const up: Pt[] = [[0, 0], [1, 2], [2, 1], [3, 0]];
		expect(orient([3, 0], [2, 1], [1, 2])).toBe(0);
		expect(orient([3, 0], [1, 2], [0, 0])).toBe(6);
		expect(chain(up, false, true)).toEqual([[0, 0], [3, 0], [1, 2]]);
		expect(chain(up, true, true)).toEqual([[0, 0], [3, 0], [2, 1], [1, 2]]);
		// duplicates kept by the < 0 rule when not removed first
		const dup: Pt[] = [[0, 0], [0, 0], [0, 1], [1, 0]];
		expect(lowerPass(dup, true)).toEqual([[0, 0], [0, 0], [1, 0]]);
		// forgetting the two pop_backs on the sample: 5 and 6 points
		expect(lowerPass(SAMPLE.slice().sort((p, q) => p[0] - q[0] || p[1] - q[1])).length + lowerPass(SAMPLE.slice().sort((p, q) => q[0] - p[0] || q[1] - p[1])).length).toBe(5);
		expect(lowerPass(SAMPLE.slice().sort((p, q) => p[0] - q[0] || p[1] - q[1]), true).length + lowerPass(SAMPLE.slice().sort((p, q) => q[0] - p[0] || q[1] - p[1]), true).length).toBe(6);
	});
	it('memory at n = 2e5', () => expect(MEMORY.total).toBe(16000000));
	it('limits table: cube root of 1e8', () => expect(Math.floor(Math.cbrt(1e8))).toBe(464));
	it('both rules agree with the brute force on random sets', () => {
		const rnd = seeded(2195);
		for (let t = 0; t < 400; t++) {
			const n = randInt(rnd, 1, 9);
			const pts: Pt[] = Array.from({ length: n }, () => [randInt(rnd, -3, 3), randInt(rnd, -3, 3)] as Pt);
			const boundary = chain(pts, true, true).map(key).sort();
			const want = [...new Set(pts.filter((p) => onBoundary(pts, p)).map(key))].sort();
			expect(boundary).toEqual(want);
			// demo (keep-collinear) agrees with chain()
			const last = run(hullBoundaryDemo, pts).at(-1)!.state.scene.polygons![0]?.pts ?? [];
			if (last.length >= 2) expect(last.map(key).sort()).toEqual(boundary);
			// corners: same edges as the engine's brute force
			const corners = chain(pts, false, true);
			if (corners.length >= 2) {
				const edges = new Set(corners.map((p, i) => `${p}>${corners[(i + 1) % corners.length]}`));
				if (corners.length > 2) expect([...edges].sort()).toEqual([...bruteHullEdges(pts)].sort());
			}
		}
	});
	it('every message key is in both languages', () => {
		expect(missingMessages(run(hullBoundaryDemo, LINE), hullMessages)).toEqual([]);
		expect(Object.keys(hullMessages.en).sort()).toEqual(Object.keys(hullMessages.vi).sort());
	});
});

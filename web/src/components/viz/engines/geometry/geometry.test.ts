import { describe, expect, it } from 'vitest';
import { seeded, stepsOf } from '../../kit/stepper/demo';
import { checkDemoContract, checkErrors } from '../../kit/stepper/demo-contract';
import { bruteHullEdges, convexHullDemo, HULL_CODE } from './demos/convex-hull';
import { brutePip, pipDemo, PIP_CODE } from './demos/point-in-polygon';
import { randomStarPolygon, randPt } from './demos/points';
import { bruteIntersect, segmentDemo, SEG_CODE } from './demos/segment-intersection';
import { bruteTwiceArea, shoelaceDemo, SHOELACE_CODE } from './demos/shoelace';
import { clipHalfPlane, clipLine, fitView, isSimplePolygon, orient, type Pt } from './types';

describe('geometry helpers', () => {
	it('orientation sign', () => {
		expect(orient([0, 0], [1, 0], [0, 1])).toBe(1);
		expect(orient([0, 0], [1, 0], [0, -1])).toBe(-1);
		expect(orient([0, 0], [1, 1], [2, 2])).toBe(0);
	});
	it('view fit, line clipping and half-plane clipping', () => {
		const v = fitView({ points: [{ at: [0, 0] }, { at: [4, 2] }] });
		expect(v.x[0]).toBeLessThan(0);
		expect(v.x[1]).toBeGreaterThan(4);
		expect(clipLine([0, 0], [1, 0], { x: [-2, 3], y: [-1, 1] })).toEqual([-2, 3]);
		expect(clipLine([0, 5], [1, 0], { x: [-2, 3], y: [-1, 1] })).toBe(null);
		const half = clipHalfPlane([0, 0], [1, 0], { x: [-1, 1], y: [-1, 1] });
		expect(half.every(([, y]) => y >= 0)).toBe(true);
		expect(half.length).toBe(4);
	});
	it('simple polygon check', () => {
		expect(isSimplePolygon([[0, 0], [4, 0], [4, 4], [0, 4]])).toBe(true);
		expect(isSimplePolygon([[0, 0], [4, 4], [4, 0], [0, 4]])).toBe(false); // bow tie
		expect(isSimplePolygon([[0, 0], [2, 0], [1, 0]])).toBe(false); // flat
		expect(isSimplePolygon([[0, 0], [4, 0], [2, 0], [2, 3]])).toBe(false); // folds back
	});
});

describe('demo: convex hull (Andrew)', () => {
	it('code panel is convex_hull', () => expect(HULL_CODE.startsWith('vector<Point> convex_hull')).toBe(true));
	it('contract', () => checkDemoContract(expect, convexHullDemo));
	it('hull edges equal the brute-force edge set', () => {
		const rnd = seeded(21);
		for (let k = 0; k < 120; k++) {
			const pts = Array.from({ length: 2 + Math.floor(rnd() * 11) }, () => randPt(rnd, 4));
			const final = stepsOf(convexHullDemo, pts, 'en').at(-1)!.state.scene;
			const hull = final.polygons![0]?.pts ?? [];
			if (hull.length < 2) continue;
			const edges = new Set(hull.map((p, i) => `${p}>${hull[(i + 1) % hull.length]}`));
			expect([...edges].sort()).toEqual([...bruteHullEdges(pts)].sort());
		}
	});
	it('rejects bad input', () => checkErrors(expect, convexHullDemo, [{ p: '' }, { p: '1 2 3' }, { p: '1 20' }, { p: Array(13).fill('1 2').join(', ') }]));
});

describe('demo: segment intersection', () => {
	it('code panel is segments_intersect', () => expect(SEG_CODE.startsWith('bool segments_intersect')).toBe(true));
	it('contract', () => checkDemoContract(expect, segmentDemo));
	it('matches exact parametric intersection, including collinear and touching cases', () => {
		const rnd = seeded(22);
		const cases: Pt[][] = [
			[[0, 0], [4, 0], [2, 0], [6, 0]],
			[[0, 0], [2, 0], [3, 0], [5, 0]],
			[[0, 0], [4, 4], [4, 4], [6, 0]],
			[[0, 0], [4, 0], [2, 0], [2, 3]],
			[[0, 0], [1, 1], [2, 2], [3, 3]],
		];
		for (let k = 0; k < 300; k++) {
			const p = [randPt(rnd, 3), randPt(rnd, 3), randPt(rnd, 3), randPt(rnd, 3)];
			if (segmentDemo.parse(segmentDemo.format(p)).ok) cases.push(p);
		}
		for (const [a, b, c, d] of cases) {
			const res = stepsOf(segmentDemo, [a, b, c, d], 'en').at(-1)!.vars!.result;
			expect(res, JSON.stringify([a, b, c, d])).toBe(String(bruteIntersect(a, b, c, d)));
		}
	});
	it('rejects bad input', () => checkErrors(expect, segmentDemo, [{ p: '0 0, 1 1, 2 2' }, { p: '0 0, 0 0, 1 1, 2 2' }, { p: '0 0, 1 1, 2 2, 3 99' }]));
});

describe('demo: shoelace', () => {
	it('code panel is twice_signed_area', () => expect(SHOELACE_CODE.startsWith('i128 twice_signed_area')).toBe(true));
	it('contract', () => checkDemoContract(expect, shoelaceDemo));
	it('matches the trapezoid formula', () => {
		const rnd = seeded(23);
		for (let k = 0; k < 80; k++) {
			const poly = randomStarPolygon(rnd, 3 + Math.floor(rnd() * 7), isSimplePolygon);
			const last = stepsOf(shoelaceDemo, poly, 'vi').at(-1)!;
			expect(last.vars!.area2).toBe(bruteTwiceArea(poly));
		}
	});
	it('rejects non-simple polygons', () => checkErrors(expect, shoelaceDemo, [{ p: '0 0, 4 4, 4 0, 0 4' }, { p: '0 0, 1 1' }]));
});

describe('demo: point in polygon', () => {
	it('code panel is point_in_polygon', () => expect(PIP_CODE.startsWith('int point_in_polygon')).toBe(true));
	it('contract', () => checkDemoContract(expect, pipDemo));
	it('matches an independent crossing count, including vertices on the ray and boundary points', () => {
		const rnd = seeded(24);
		for (let k = 0; k < 150; k++) {
			const poly = randomStarPolygon(rnd, 3 + Math.floor(rnd() * 7), isSimplePolygon);
			const q = k % 3 === 0 ? poly[Math.floor(rnd() * poly.length)] : randPt(rnd, 6);
			const last = stepsOf(pipDemo, { poly, q }, 'en').at(-1)!;
			expect(last.vars!.result, JSON.stringify({ poly, q })).toBe(brutePip(poly, q));
		}
	});
	it('rejects bad input', () => checkErrors(expect, pipDemo, [{ poly: '0 0, 4 0, 4 4', q: '' }, { poly: '0 0, 4 0, 4 4', q: '1 2 3' }]));
});

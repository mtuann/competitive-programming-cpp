import { describe, expect, it } from 'vitest';
import template from '../../../../../templates/geometry/circles.cpp?raw';
import { collect } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { randInt, seeded } from '../kit/stepper/demo';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import type { Pt } from '../engines/geometry/types';
import {
	AREA_CODE,
	circleCircle,
	circlePolygonArea,
	commonTangents,
	PAIR_CODE,
	pairMessages,
	POLY_SAMPLE,
	polygonMessages,
	tangentCount,
	tangentsFromPoint,
	type C3,
} from './circles';
import {
	bounds,
	CASES,
	casesFigure,
	doubleTrap,
	lensTrap,
	PAIR_SAMPLE,
	pairDemo,
	POLY_EXAMPLE,
	polygonDemo,
	polygonSteps,
	tangentPointDemo,
	tangentPointNumbers,
	trapDemo,
	trapNumbers,
	triangleDemo,
	triangleNumbers,
	workedNumbers,
	workedSteps,
	TANGENT_PAIR,
	TOUCH_PAIR,
} from './figures';

const dist = (p: Pt, q: Pt) => Math.hypot(p[0] - q[0], p[1] - q[1]);

describe('demos', () => {
	it('code panels come from the template', () => {
		expect(PAIR_CODE.startsWith('vector<PointF> circle_circle')).toBe(true);
		expect(AREA_CODE.startsWith('ld disc_triangle_area')).toBe(true);
		expect(AREA_CODE).toContain('ld circle_polygon_area');
		expect(template).toContain('i128 K = ((ra + rb) * (ra + rb) - d2) * (d2 - (ra - rb) * (ra - rb));');
	});
	it('contract', () => {
		checkDemoContract(expect, pairDemo, { minSteps: 5 });
		checkDemoContract(expect, polygonDemo, { minSteps: 6 });
		for (const d of [trapDemo, tangentPointDemo, triangleDemo]) checkDemoContract(expect, d, { minSteps: 1, randomRuns: 1 });
	});
	it('rejects bad input', () => {
		checkErrors(expect, pairDemo, [
			{ a: '0 0', b: '1 1 1' },
			{ a: '0 0 0', b: '1 1 1' },
			{ a: '0 0 10', b: '1 1 1' },
			{ a: 'x', b: '1 1 1' },
			{ a: '0 0 1.5', b: '1 1 1' },
		]);
		checkErrors(expect, polygonDemo, [
			{ r: '0', p: '0 0, 1 0, 0 1' },
			{ r: '3', p: '0 0, 1 0' },
			{ r: '3', p: '0 0, 2 2, 2 0, 0 2' },
			{ r: 'a', p: '0 0, 1 0, 0 1' },
		]);
	});
	it('every message key exists in both languages', () => {
		expect(Object.keys(pairMessages.en).sort()).toEqual(Object.keys(pairMessages.vi).sort());
		expect(Object.keys(polygonMessages.en).sort()).toEqual(Object.keys(polygonMessages.vi).sort());
		expect(missingMessages(collect(polygonDemo.run(POLY_EXAMPLE, 'en')), polygonMessages)).toEqual([]);
	});
	it('every case of two circles: counts, points on both circles, tangents at distance r', () => {
		const rnd = seeded(5);
		const seen = new Set<number>();
		for (let it = 0; it < 4000; it++) {
			const A: C3 = [randInt(rnd, -4, 4), randInt(rnd, -4, 4), randInt(rnd, 1, 5)];
			const B: C3 = [randInt(rnd, -4, 4), randInt(rnd, -4, 4), randInt(rnd, 1, 5)];
			const t = tangentCount(A, B);
			seen.add(t);
			const r = circleCircle(A, B);
			expect(r.pts.length).toBe([0, 1, 2, 1, 0][t] ?? 0);
			for (const p of r.pts) {
				expect(dist(p, [A[0], A[1]])).toBeCloseTo(A[2], 9);
				expect(dist(p, [B[0], B[1]])).toBeCloseTo(B[2], 9);
			}
			const tg = commonTangents(A, B);
			expect(tg.length).toBe(Math.max(t, 0));
			for (const x of tg) {
				expect(dist(x.a, [A[0], A[1]])).toBeCloseTo(A[2], 9);
				expect(dist(x.b, [B[0], B[1]])).toBeCloseTo(B[2], 9);
			}
			const steps = collect(pairDemo.run({ A, B }, 'vi'));
			expect(steps.length).toBeGreaterThanOrEqual(2);
		}
		expect([...seen].sort()).toEqual([-1, 0, 1, 2, 3, 4]);
	});
});

describe('page numbers', () => {
	it('overview: the five cases in order 4, 3, 2, 1, 0', () => {
		expect(CASES.map(({ A, B }) => tangentCount(A, B))).toEqual([4, 3, 2, 1, 0]);
		expect(casesFigure('vi').map((c) => c.t)).toEqual([4, 3, 2, 1, 0]);
	});
	it('worked example (AOJ CGL_7_E sample 1)', () => {
		const n = workedNumbers();
		expect([n.d2, n.s2, n.t2, n.k, n.K]).toEqual([4, 16, 0, 0.5, 48]);
		expect(n.mid).toEqual([1, 0]);
		expect(n.half).toBeCloseTo(Math.sqrt(3), 12);
		expect(n.pts[0][0]).toBeCloseTo(1, 12);
		expect(n.pts[0][1]).toBeCloseTo(1.7320508076, 9);
		expect(n.pts[1][1]).toBeCloseTo(-1.7320508076, 9);
		expect(workedSteps()).toEqual({ count: 0, mid: 1, K: 2, points: 3, tangents: 4, total: 5 });
		const s = collect(pairDemo.run(PAIR_SAMPLE, 'en'));
		expect(s[1].args).toMatchObject({ num: 4, den: 8, k: '0.5', along: '1', m: '(1, 0)' });
		expect(s[2].args).toMatchObject({ f1: 12, f2: 4, half: '1.732' });
		expect(s[3].args).toMatchObject({ p1: '(1, 1.732)', p2: '(1, -1.732)' });
		const v = collect(pairDemo.run(PAIR_SAMPLE, 'vi'));
		expect(v[3].args).toMatchObject({ p1: '(1; 1,732)' });
		expect(s[4].args).toMatchObject({ outer: 2, inner: 0 });
	});
	it('touching and tangent pairs (AOJ CGL_7_E sample 2, CGL_7_G sample 1)', () => {
		expect(circleCircle(TOUCH_PAIR.A, TOUCH_PAIR.B).pts).toEqual([[0, 2]]);
		const tg = commonTangents(TANGENT_PAIR.A, TANGENT_PAIR.B).map((x) => x.a).sort((p, q) => p[0] - q[0]);
		const want = [
			[0.6153846154, 1.9230769231],
			[1, 0],
			[1.4183420913, 1.9082895434],
			[1.7355040625, 0.3224796874],
		];
		tg.forEach((p, i) => {
			expect(p[0]).toBeCloseTo(want[i][0], 9);
			expect(p[1]).toBeCloseTo(want[i][1], 9);
		});
		const last = collect(pairDemo.run(TANGENT_PAIR, 'en')).at(-1)!;
		expect(last.args).toMatchObject({ outer: 2, inner: 2 });
	});
	it('the floating-point trap: both lines are tangent, double says 2 and 0', () => {
		const [l1, l2] = trapNumbers();
		expect([l1.cross2, l1.rw2, l2.cross2, l2.rw2]).toEqual([25, 25, 100, 100]);
		expect(l1.naive).toBe(2);
		expect(l1.h2).toBeCloseTo(2.22e-16, 18);
		expect(l2.naive).toBe(0);
		expect(l2.h2).toBeCloseTo(-6.66e-16, 18);
		expect(l2.sqrtIsNaN).toBe(true);
		expect(collect(trapDemo.run([], 'en'))[0].args).toEqual({ h1: '2.22e-16', h2: '-6.66e-16' });
		expect(collect(trapDemo.run([], 'vi'))[0].args).toEqual({ h1: '2,22·10⁻¹⁶', h2: '-6,66·10⁻¹⁶' });
		expect(l1.foot[0]).toBeCloseTo(-0.6, 12);
		expect(l1.foot[1]).toBeCloseTo(0.8, 12);
		expect(l2.foot[0]).toBeCloseTo(0.6, 12);
		expect(l2.foot[1]).toBeCloseTo(-0.8, 12);
	});
	it('tangents from a point (AOJ CGL_7_F sample 2)', () => {
		const n = tangentPointNumbers();
		expect([n.d2, n.r2]).toEqual([29, 4]);
		expect(n.len).toBeCloseTo(5, 12);
		expect(n.pts[0][0]).toBeCloseTo(0.6206896552, 9);
		expect(n.pts[0][1]).toBeCloseTo(3.4482758621, 9);
		expect(n.pts[1][0]).toBeCloseTo(2, 12);
		expect(n.pts[1][1]).toBeCloseTo(0, 12);
		expect(tangentsFromPoint([0, 0, 5], [3, 4])).toEqual([[3, 4]]);
		expect(tangentsFromPoint([0, 0, 5], [1, 1])).toEqual([]);
	});
	it('circumcircle and incircle (AOJ CGL_7_C / CGL_7_B sample 1)', () => {
		const { O, I } = triangleNumbers();
		expect(O.c[0]).toBeCloseTo(0.625, 12);
		expect(O.c[1]).toBeCloseTo(0.6875, 12);
		expect(O.r).toBeCloseTo(2.71353666826155124291, 12);
		expect(I.c[0]).toBeCloseTo(0.53907943898209422325, 12);
		expect(I.c[1]).toBeCloseTo(-0.26437392711448356856, 12);
		expect(I.r).toBeCloseTo(1.18845545916395465278, 12);
	});
	it('circle and polygon (AOJ CGL_7_H samples and the worked polygon)', () => {
		expect(circlePolygonArea(POLY_SAMPLE.poly, POLY_SAMPLE.r)).toBeCloseTo(4.639858417607, 11);
		expect(
			circlePolygonArea(
				[
					[0, 0],
					[-3, -6],
					[1, -3],
					[5, -4],
				],
				5,
			),
		).toBeCloseTo(11.787686807576, 11);
		expect(circlePolygonArea(POLY_EXAMPLE.poly, POLY_EXAMPLE.r)).toBeCloseTo(6.079124209028, 11);
		expect(polygonSteps()).toEqual({ cut: 1, miss: 2, negative: 4, total: 6 });
		const s = collect(polygonDemo.run(POLY_EXAMPLE, 'en'));
		expect(s.map((x) => x.msg)).toEqual(['init', 'edge.cut', 'edge.miss', 'edge.miss', 'edge.cut', 'done']);
		expect(s.slice(1, 5).map((x) => x.args!.area)).toEqual(['-1.887', '4.057', '6.283', '-2.374']);
		expect(s[5].args).toMatchObject({ area: '6.079' });
		expect(collect(polygonDemo.run(POLY_EXAMPLE, 'vi'))[5].args).toMatchObject({ area: '6,079' });
	});
	it('integer bounds of the template at |x|, |y|, r <= 1e9', () => {
		const b = bounds();
		expect(b.d2).toBe(8n * 10n ** 18n);
		expect(b.d2 < b.llmax).toBe(true);
		expect(b.crossSq).toBe(64n * 10n ** 36n);
		expect(b.crossSq < b.i128max).toBe(true);
		expect(b.K).toBe(32n * 10n ** 36n);
		expect(b.rSqW2).toBe(8n * 10n ** 36n);
		const l = lensTrap();
		expect(l.acosArea).toBeGreaterThan(2e6);
		expect(l.acosRel).toBeGreaterThan(50);
		expect(l.atanRel).toBeLessThan(1e-7);
		const t = doubleTrap();
		expect(t.exact).toBe(1n);
		expect(t.doubleSees).toBe(true);
	});
});

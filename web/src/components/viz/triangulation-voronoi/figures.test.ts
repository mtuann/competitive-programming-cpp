import { describe, expect, it } from 'vitest';
import earTemplate from '../../../../../templates/geometry/ear-clipping.cpp?raw';
import delaunayTemplate from '../../../../../templates/geometry/delaunay-triangulation.cpp?raw';
import { collect } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { randInt, seeded, stepsOf } from '../kit/stepper/demo';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import { isSimplePolygon, orient, type Pt } from '../engines/geometry/types';
import { counterDemo, counterNumbers, earWorked, overviewDemo, scaleNumbers, workedNumbers, workedSteps } from './figures';
import { circumcircle, delaunayByFlips, edgesOf, FLIP_CODE, flipDemo, hullOf, inCircle, messages, SAMPLE, validPointSet, voronoiOf } from './delaunay';
import { area2, EAR_CODE, EAR_SAMPLE, earClipping, earDemo, earMessages } from './ear';

/** O(n^4) brute force: every triple whose circumcircle holds no other point strictly inside. */
function bruteDelaunay(p: Pt[]): Set<string> {
	const out = new Set<string>();
	for (let a = 0; a < p.length; a++)
		for (let b = a + 1; b < p.length; b++)
			for (let c = b + 1; c < p.length; c++) {
				const o = orient(p[a], p[b], p[c]);
				if (o === 0) continue;
				const [i, j, k] = o > 0 ? [a, b, c] : [a, c, b];
				if (p.every((q, x) => x === a || x === b || x === c || inCircle(p[i], p[j], p[k], q) <= 0)) out.add([a, b, c].join(','));
			}
	return out;
}
const key = (t: number[]) => [...t].sort((x, y) => x - y).join(',');
const cocircular = (p: Pt[]) => {
	for (let a = 0; a < p.length; a++)
		for (let b = a + 1; b < p.length; b++)
			for (let c = b + 1; c < p.length; c++)
				for (let d = c + 1; d < p.length; d++) if (orient(p[a], p[b], p[c]) !== 0 && inCircle(p[a], p[b], p[c], p[d]) === 0) return true;
	return false;
};

describe('Delaunay flips demo', () => {
	it('the code panel quotes the template predicate, and the template still has it', () => {
		expect(FLIP_CODE).toContain('in_circle(a, b, c, d)');
		expect(delaunayTemplate).toContain('bool in_circle(const Pt &a, const Pt &b, const Pt &c, const Pt &d)');
	});

	it('contract', () => {
		checkDemoContract(expect, flipDemo, { minSteps: 6, maxSteps: 80 });
		checkDemoContract(expect, overviewDemo, { minSteps: 1, randomRuns: 1 });
		checkDemoContract(expect, counterDemo, { minSteps: 1, randomRuns: 1 });
	});

	it('rejects bad input', () =>
		checkErrors(expect, flipDemo, [{ p: '1 1, 2 2' }, { p: '0 0, 1 1, 2 2' }, { p: '0 0, 1 0, 0 0' }, { p: '0 0, 20 0, 0 5' }, { p: '1 2, 3' }, { p: 'a 1, 2 3, 4 5' }]));

	it('every message key exists in both languages', () => {
		expect(missingMessages(collect(flipDemo.run(SAMPLE, 'en')), messages)).toEqual([]);
		expect(Object.keys(messages.en).sort()).toEqual(Object.keys(messages.vi).sort());
	});

	it('the worked example prints exactly these numbers', () => {
		const w = workedNumbers();
		expect(w.n).toBe(6);
		expect(w.hull).toBe(hullOf(SAMPLE, [0, 1, 2, 3, 4, 5]).length);
		expect(w.sweepSteps).toBe(4);
		expect(w.flips).toBe(2);
		expect(w.triangles).toBe(2 * w.n - 2 - w.hull); // 5
		expect(w.edges).toBe(3 * w.n - 3 - w.hull); // 10
		expect([w.voronoiVertices, w.voronoiSegments, w.voronoiRays]).toEqual([5, 5, 5]);
		expect(w.steps).toBe(10);
		expect(w.mstDelaunay).toBeCloseTo(w.mstAll, 9);
		expect(w.mstSweep).toBeGreaterThan(w.mstAll + 0.2); // the sweep triangulation misses an MST edge
		expect(w.mstAll).toBeCloseTo(26.29, 2);
		expect(w.mstSweep).toBeCloseTo(26.54, 2);
		const s = workedSteps();
		expect(s).toEqual({ swept: 3, illegal1: 4, flip1: 5, illegal2: 6, flip2: 7, done: 8, voronoi: 9, total: 10 });
		const steps = collect(flipDemo.run(SAMPLE, 'en'));
		expect(steps[s.illegal1].args).toEqual({ a: 'C', b: 'B', c: 'A', d: 'D' });
		expect(steps[s.illegal2].args).toEqual({ a: 'C', b: 'E', c: 'D', d: 'F' });
	});

	it('the result is the Delaunay triangulation of the example', () => {
		const { tris } = delaunayByFlips(SAMPLE);
		expect(new Set(tris.map(key))).toEqual(bruteDelaunay(SAMPLE));
		// the five circumcircles, as printed on the page (radius 3.29 .. 3.69)
		const r = tris.map((t) => circumcircle(SAMPLE[t[0]], SAMPLE[t[1]], SAMPLE[t[2]]).r);
		expect(Math.min(...r)).toBeCloseTo(3.28, 2);
		expect(Math.max(...r)).toBeCloseTo(3.69, 2);
	});

	it('agrees with the O(n^4) brute force on random sets, and the Voronoi counts follow Euler', () => {
		const rnd = seeded(11);
		let unique = 0;
		for (let t = 0; t < 1500; t++) {
			const n = randInt(rnd, 3, 8);
			const p: Pt[] = [];
			for (let i = 0; i < n; i++) p.push([randInt(rnd, -6, 6), randInt(rnd, -5, 5)]);
			if (validPointSet(p) !== null) continue;
			const { tris } = delaunayByFlips(p);
			const brute = bruteDelaunay(p);
			for (const x of tris) {
				expect(orient(p[x[0]], p[x[1]], p[x[2]])).toBeGreaterThan(0);
				expect(brute.has(key(x))).toBe(true);
			}
			const h = hullOf(p, p.map((_, i) => i)).length;
			expect(tris.length).toBe(2 * n - 2 - h);
			const v = voronoiOf(p, tris);
			expect(v.rays.length).toBe(h);
			expect(v.segments.length).toBe(edgesOf(tris).length - h);
			if (!cocircular(p)) {
				expect(new Set(tris.map(key))).toEqual(brute);
				unique++;
			}
		}
		expect(unique).toBeGreaterThan(500);
	});

	it('guided exercise answers', () => {
		const run = (p: Pt[]) => {
			const r = delaunayByFlips(p);
			return { flips: r.flips, tris: r.tris.length, v: voronoiOf(p, r.tris), edges: edgesOf(r.tris).map(([a, b]) => `${a}-${b}`) };
		};
		const sq = run([[0, 0], [4, 0], [4, 4], [0, 4]]);
		expect(sq.flips).toBe(0);
		expect(sq.v.segments.length).toBe(1);
		expect(sq.v.segments[0][0]).toEqual(sq.v.segments[0][1]); // a Voronoi edge of length 0 at (2, 2)
		expect(sq.v.segments[0][0]).toEqual([2, 2]);
		const kite = run([[-1, 0], [1, 0], [0, 4], [0, -4]]);
		expect(kite.flips).toBe(1);
		expect(kite.edges).toContain('0-1');
		expect(kite.edges).not.toContain('2-3');
		const hex: Pt[] = [[-6, 0], [-4, -5], [3, -5], [6, 1], [3, 5], [-3, 5]]; // no four points cocircular
		const h = run(hex);
		expect([h.tris, h.v.rays.length, h.v.segments.length]).toEqual([4, 6, 3]);
		expect(validPointSet([...hex, [0, 1]])).toBe(null);
		const hc = run([...hex, [0, 1]]);
		expect([hc.tris, hc.v.rays.length, hc.v.segments.length]).toEqual([6, 6, 6]);
	});

	it('counterexample: the kite', () => {
		const c = counterNumbers();
		expect(c.inside).toBe(true);
		expect(c.center).toEqual([0, -7.5]);
		expect(c.radius).toBeCloseTo(8.5, 12);
		expect(c.mstAll).toBeCloseTo(2 + 2 * Math.sqrt(17), 12);
		expect(c.mstBad).toBeCloseTo(3 * Math.sqrt(17), 12);
		expect(c.delaunayHasCD).toBe(true);
	});

	it('the scale numbers on the page', () => {
		const s = scaleNumbers();
		expect(s.pairs).toBe(19999900000);
		expect(s.delaunayEdges).toBe(599994);
		expect(s.edgeMB).toBeCloseTo(19.2, 9);
		expect(s.safeC).toBeGreaterThan(9e8);
		expect(s.safeC).toBeLessThan(1e9);
		expect(s.llC).toBe(14804);
	});
});

describe('ear clipping demo', () => {
	it('the code panel is ear_clipping from the template', () => {
		expect(EAR_CODE.startsWith('vector<array<int, 3>> ear_clipping')).toBe(true);
		expect(earTemplate).toContain('if (orient(a, b, q) * s >= 0 && orient(b, c, q) * s >= 0 && orient(c, a, q) * s >= 0) return false;');
	});

	it('contract', () => checkDemoContract(expect, earDemo, { minSteps: 6, maxSteps: 80 }));

	it('rejects bad input', () => checkErrors(expect, earDemo, [{ p: '0 0, 1 1' }, { p: '0 0, 2 2, 0 2, 2 0' }, { p: '0 0, 1 0, 2 0' }, { p: '0 0, 20 0, 0 5' }]));

	it('every message key exists in both languages', () => {
		expect(missingMessages(collect(earDemo.run(EAR_SAMPLE, 'en')), earMessages)).toEqual([]);
		expect(Object.keys(earMessages.en).sort()).toEqual(Object.keys(earMessages.vi).sort());
	});

	it('the worked polygon prints exactly these numbers', () => {
		const e = earWorked();
		expect(e.msgs).toEqual(['straight', 'clip', 'blocked', 'clip', 'clip', 'reflex', 'clip', 'last']);
		expect([e.straight, e.firstClip, e.blocked, e.reflex, e.last]).toEqual([0, 1, 2, 5, 7]);
		expect(e.triangles).toBe(EAR_SAMPLE.length - 2);
		expect(e.area).toBe(42);
		expect(e.sumArea).toBe(42);
		const s = stepsOf(earDemo, EAR_SAMPLE, 'en');
		expect(s[2].args).toEqual({ v: 'v2', q: 'v5' });
	});

	it('tiles random simple polygons: n - 2 triangles, area sum, disjoint interiors', () => {
		const rnd = seeded(5);
		let tested = 0;
		for (let t = 0; t < 1500; t++) {
			const n = randInt(rnd, 3, 9);
			const p: Pt[] = [];
			for (let i = 0; i < n; i++) p.push([randInt(rnd, -4, 4), randInt(rnd, -4, 4)]);
			if (!isSimplePolygon(p) || area2(p) === 0) continue;
			const tris = earClipping(p);
			expect(tris.length).toBe(n - 2);
			let sum = 0;
			for (const x of tris) {
				const a = orient(p[x[0]], p[x[1]], p[x[2]]);
				expect(a).toBeGreaterThan(0);
				sum += a;
			}
			expect(sum).toBe(Math.abs(area2(p)));
			for (let i = 0; i < tris.length; i++)
				for (let j = i + 1; j < tris.length; j++) {
					const [A, B] = [tris[i].map((k) => p[k]), tris[j].map((k) => p[k])];
					const sep = (X: Pt[], Y: Pt[]) => [0, 1, 2].some((k) => Y.every((q) => orient(X[k], X[(k + 1) % 3], q) <= 0));
					expect(sep(A, B) || sep(B, A)).toBe(true);
				}
			tested++;
		}
		expect(tested).toBeGreaterThan(100);
	});
});

import { describe, expect, it } from 'vitest';
import template from '../../../../../templates/geometry/convex-hull-3d.cpp?raw';
import { collect, format } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { randInt, seeded, stepsOf } from '../kit/stepper/demo';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import { bounds, counterDemo, counterNumbers, counts, workedSteps } from './figures';
import { areaOf, facesViewer, hull3, HULL_CODE, hullDemo, isClosed, messages, normal, project, SAMPLE, startOrder, trueFaces, vol6, volume6, type P3 } from './hull3d';

describe('3D hull demo', () => {
	it('code panel is convex_hull_3d from the template', () => {
		expect(HULL_CODE.startsWith('Hull3 convex_hull_3d(const vector<P3>& p)')).toBe(true);
		expect(HULL_CODE).toContain('keep.push_back({u, v, q});');
		expect(template).toContain('return w.x * (d.x - a.x) + w.y * (d.y - a.y) + w.z * (d.z - a.z);');
	});
	it('contract', () => {
		checkDemoContract(expect, hullDemo, { minSteps: 8, maxSteps: 40 });
		checkDemoContract(expect, counterDemo, { minSteps: 1, randomRuns: 1 });
	});
	it('rejects bad input', () =>
		checkErrors(expect, hullDemo, [
			{ p: '0 0 0, 1 0 0', yaw: '0' },
			{ p: '0 0 0, 1 0 0, 0 1 0, 1 1 0', yaw: '0' },
			{ p: '0 0 0, 1 0 0, 0 1 0, 0 0 10', yaw: '0' },
			{ p: '0 0 0, 1 0 0, 0 1 0, 0 0', yaw: '0' },
			{ p: '0 0 0, 1 0 0, 0 1 0, 0 0 x', yaw: '0' },
			{ p: '0 0 0, 1 0 0, 0 1 0, 0 0 1', yaw: '400' },
		]));
	it('every message key exists in both languages', () => {
		for (const lang of ['en', 'vi'] as const) expect(missingMessages(collect(hullDemo.run(SAMPLE, lang)), messages)).toEqual([]);
	});
	it('closed surface, every point below every triangle, Euler, on random sets', () => {
		const rnd = seeded(5);
		for (let t = 0; t < 3000; t++) {
			const r = randInt(rnd, 1, 4);
			const p = Array.from({ length: randInt(rnd, 4, 10) }, (): P3 => [randInt(rnd, -r, r), randInt(rnd, -r, r), randInt(rnd, -r, r)]);
			const { dim, faces } = hull3(p);
			if (dim < 3) continue;
			expect(isClosed(faces)).toBe(true);
			for (const f of faces) for (const q of p) expect(vol6(p[f[0]], p[f[1]], p[f[2]], q)).toBeLessThanOrEqual(0);
			expect(faces.length).toBe(2 * new Set(faces.flat()).size - 4);
			const T = trueFaces(p, faces);
			expect(T.facets).toBeGreaterThanOrEqual(4);
			expect(stepsOf(hullDemo, { pts: p, yaw: 25 }, 'en').at(-1)!.args!.f).toBe(faces.length);
		}
	});
	it('the projection looks from above and in front', () => {
		expect(facesViewer([0, 0, 1], 0)).toBe(true);
		expect(facesViewer([0, -1, 0], 0)).toBe(true);
		expect(facesViewer([0, 1, 0], 0)).toBe(false);
		expect(project([1, 0, 0], 0)).toEqual([1, 0]);
		expect(project([0, 1, 0], 90)).toEqual([1, 0]);
	});
});

describe('page numbers', () => {
	it('worked example', () => {
		const w = workedSteps();
		expect(w).toEqual({ start: 0, inside: 1, seen5: 2, new5: 4, seen6: 5, horizon6: 6, new6: 7, done: 14, total: 15 });
		const s = collect(hullDemo.run(SAMPLE, 'en'));
		const text = (i: number) => format(messages.en[s[i].msg], { ...s[i].vars, ...s[i].args });
		expect(s[w.start].args).toMatchObject({ ids: '0, 2, 1, 3' });
		expect(s[w.seen5].args).toMatchObject({ k: 1, m: 4, flat: 1 });
		expect(s[w.new5].args).toMatchObject({ before: 4, k: 1, h: 3, after: 6 });
		expect(s[w.seen6].msg).toBe('seen');
		expect(s[w.seen6].args).toMatchObject({ k: 2, m: 6 });
		expect(s[w.horizon6].args).toMatchObject({ h: 4, edges: '2→3, 5→2, 3→1, 1→5' });
		expect(s[w.new6].args).toMatchObject({ before: 6, k: 2, h: 4, after: 8 });
		expect(s[w.done].args).toMatchObject({ f: 12, v: 8, e: 12, m: 6, area: '216', vol: '216' });
		expect(text(w.done)).toContain('12 triangles');
		// volumes quoted in the text: point 5 against the slanted face, the base, the two walls
		const p = SAMPLE.pts;
		expect(vol6(p[1], p[2], p[3], p[5])).toBe(216);
		expect(vol6(p[1], p[2], p[3], p[4])).toBe(-72);
		expect(vol6(p[0], p[2], p[1], p[5])).toBe(0);
		expect(vol6(p[2], p[0], p[3], p[5])).toBe(-216);
		expect(vol6(p[0], p[1], p[3], p[5])).toBe(-216);
		expect(normal(p[1], p[2], p[3])).toEqual([36, 36, 36]);
	});
	it('samples of P4724', () => {
		const p: P3[] = [
			[0, 0, 0],
			[1, 0, 0],
			[0, 1, 0],
			[0, 0, 1],
		];
		const { faces } = hull3(p);
		expect(areaOf(p, faces).toFixed(3)).toBe('2.366');
		expect(areaOf(p, faces)).toBeCloseTo(1.5 + Math.sqrt(3) / 2, 12);
		expect(volume6(p, faces)).toBe(1);
		// sample 2: a cube of side 2 with a duplicate, points on an edge and in a facet, and the center
		const c: P3[] = [[0, 0, 0], [2, 0, 0], [0, 2, 0], [2, 2, 0], [0, 0, 2], [2, 0, 2], [0, 2, 2], [2, 2, 2], [0, 0, 0], [1, 0, 0], [1, 1, 0], [1, 1, 1]];
		const cube = hull3(c);
		expect(areaOf(c, cube.faces)).toBeCloseTo(24, 12);
		expect(volume6(c, cube.faces)).toBe(48);
		expect(cube.faces.length).toBe(12);
		expect(startOrder(c).id.slice(0, 4)).toEqual([0, 2, 1, 4]);
	});
	it('guided exercise answers', () => {
		const run = (pts: P3[]) => hull3(pts);
		// 2: four points and the middle of a face
		const B: P3[] = [[0, 0, 0], [6, 0, 0], [0, 6, 0], [0, 0, 6], [2, 2, 2]];
		expect(run(B).faces.length).toBe(4);
		expect(stepsOf(hullDemo, { pts: B, yaw: 25 }, 'en')[1].msg).toBe('on');
		// 3: an octahedron
		const O: P3[] = [[3, 0, 0], [-3, 0, 0], [0, 3, 0], [0, -3, 0], [0, 0, 3], [0, 0, -3]];
		const o = run(O);
		expect(o.faces.length).toBe(8);
		expect(trueFaces(O, o.faces)).toEqual({ vertices: 6, facets: 8, edges: 12 });
		expect(startOrder(O).id.slice(0, 4).sort((a, b) => a - b)).toEqual([0, 1, 2, 4]);
		// 4: point beyond one face of the tetrahedron, seeing three faces
		const D: P3[] = [[0, 0, 0], [3, 0, 0], [0, 3, 0], [0, 0, 3], [-1, -1, -1]];
		const s = stepsOf(hullDemo, { pts: D, yaw: 25 }, 'en');
		expect(s[1].args).toMatchObject({ k: 3, m: 4 });
		expect(s[3].args).toMatchObject({ h: 3, after: 4 });
	});
	it('counterexample: rounded signs', () => {
		const c = counterNumbers();
		expect(c.exactVol).toBe(0);
		expect(c.noise).toBe(-1.734723475976807e-17);
		expect(Math.abs(c.noise)).toBeLessThan(1e-16);
		expect(c.first4).toEqual([0, 1, 2, 4]);
		expect(c.areaExact.toFixed(3)).toBe('1.048');
		expect(c.areaRounded.toFixed(3)).toBe('1.323');
		expect(isClosed(c.rounded)).toBe(false);
		expect(c.trueF).toEqual({ vertices: 5, facets: 5, edges: 8 });
	});
	it('bounds', () => {
		const b = bounds();
		expect(b.det(10n ** 4n) > b.int && b.det(10n ** 4n) < b.ll).toBe(true);
		expect(b.det(10n ** 4n)).toBe(48n * 10n ** 12n);
		expect(b.det(5n * 10n ** 5n)).toBe(6n * 10n ** 18n);
		expect(b.det(5n * 10n ** 5n) < b.ll && b.det(6n * 10n ** 5n) > b.ll).toBe(true);
		expect(b.det(354n) < b.int && b.det(356n) > b.int).toBe(true);
		expect(b.det(10n ** 12n)).toBe(48n * 10n ** 36n);
		expect(b.det(10n ** 12n) < b.i128).toBe(true);
	});
	it('operation counts', () => {
		expect(counts(2000).tests).toBeGreaterThan(3.9e6);
		expect(counts(2000).tests).toBeLessThan(4.0e6);
		expect(counts(2000).brute / 2.7e12).toBeCloseTo(1, 1);
		expect(counts(2000).table).toBe(16e6);
		expect(counts(1000).tests / 1e6).toBeCloseTo(1, 1);
	});
});

import { describe, expect, it } from 'vitest';
import template from '../../../../../templates/advanced/metric-tsp-k-center.cpp?raw';
import { collect } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { randInt, seeded, stepsOf } from '../kit/stepper/demo';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import type { Pt } from '../engines/geometry/types';
import { kattisNumbers, kcNumbers, KC_TIGHT, tightNumbers, workedNumbers, workedSteps } from './figures';
import { EXAMPLE, heldKarp, KC_CODE, KC_EXAMPLE, kcDemo, kCenterGreedy, kCenterOpt, kcMessages, preorder, prim, TOUR_CODE, tourDemo, tourLength, tourMessages } from './tsp';

const randPts = (rnd: () => number, n: number, r: number): Pt[] => Array.from({ length: n }, () => [randInt(rnd, -r, r), randInt(rnd, -r, r)] as Pt);

describe('demos', () => {
	it('code panels come from the template', () => {
		expect(TOUR_CODE).toContain('vector<int> mst_doubling_tour');
		expect(KC_CODE).toContain('k_center_greedy');
		expect(template).toContain('if (par[v] >= 0) child[par[v]].push_back(v);');
	});
	it('contract', () => {
		checkDemoContract(expect, tourDemo, { minSteps: 3 });
		checkDemoContract(expect, kcDemo, { minSteps: 2 });
	});
	it('rejects bad input', () => {
		checkErrors(expect, tourDemo, [{ p: '1 1' }, { p: '1 2, 3' }, { p: '0 0, 10 0' }]);
		checkErrors(expect, kcDemo, [{ p: '0 0, 1 1', k: '0' }, { p: '0 0, 1 1', k: '3' }, { p: '0 0, 1 1', k: 'x' }, { p: '0 0', k: '1' }]);
	});
	it('every message key exists in both languages', () => {
		expect(missingMessages(collect(tourDemo.run(EXAMPLE, 'en')), tourMessages)).toEqual([]);
		expect(missingMessages(collect(kcDemo.run(KC_EXAMPLE, 'en')), kcMessages)).toEqual([]);
		expect(Object.keys(tourMessages.en).sort()).toEqual(Object.keys(tourMessages.vi).sort());
		expect(Object.keys(kcMessages.en).sort()).toEqual(Object.keys(kcMessages.vi).sort());
	});
	it('guarantees on random inputs: MST <= OPT, tour <= 2 MST, k-center <= 2 OPT', () => {
		const rnd = seeded(5);
		for (let t = 0; t < 400; t++) {
			const pts = randPts(rnd, randInt(rnd, 2, 9), randInt(rnd, 1, 8));
			const { weight, child } = prim(pts);
			const tour = preorder(child);
			expect([...tour].sort((a, b) => a - b)).toEqual(pts.map((_, i) => i));
			const opt = heldKarp(pts);
			expect(weight).toBeLessThanOrEqual(opt + 1e-9);
			expect(tourLength(pts, tour)).toBeLessThanOrEqual(2 * weight + 1e-9);
			const k = randInt(rnd, 1, pts.length);
			expect(kCenterGreedy(pts, k).radius).toBeLessThanOrEqual(2 * kCenterOpt(pts, k) + 1e-9);
			// every shortcut is no longer than the tree walk it replaces
			for (const s of stepsOf(tourDemo, pts, 'en')) if (s.msg === 'short') expect(Number(s.args!.d)).toBeLessThanOrEqual(Number(s.args!.wl) + 0.01);
		}
	});
});

describe('page numbers', () => {
	it('worked example (MST doubling)', () => {
		expect(workedSteps()).toEqual({ mst: 0, firstChild: 2, firstShort: 5, lastShort: 7, total: 9 });
		const w = workedNumbers();
		expect(w.tour).toEqual([0, 1, 2, 3, 4, 6, 5]);
		expect(w.par).toEqual([-1, 0, 1, 2, 1, 0, 4]);
		expect(w.mst).toBeCloseTo(22.94, 2);
		expect(w.len).toBeCloseTo(33.14, 2);
		expect(w.opt).toBeCloseTo(28.06, 2);
		const s = collect(tourDemo.run(EXAMPLE, 'en'));
		expect(s[5].args).toMatchObject({ a: 3, b: 4, d: '6.71', walk: '3–2–1–4', wl: '11.33' });
		expect(s[7].args).toMatchObject({ a: 6, b: 5, d: '7.62', walk: '6–4–1–0–5', wl: '15.73' });
		expect(s.at(-1)!.args).toMatchObject({ len: '33.14', w2: '45.88', opt: '28.06', ratio: '1.18' });
	});
	it('guided exercise', () => {
		const line: Pt[] = [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]];
		const a = prim(line);
		expect(tourLength(line, preorder(a.child))).toBe(8);
		expect(a.weight).toBe(4);
		const mid: Pt[] = [[2, 0], [0, 0], [1, 0], [3, 0], [4, 0]];
		const b = prim(mid);
		expect(preorder(b.child)).toEqual([0, 2, 1, 3, 4]);
		expect(tourLength(mid, preorder(b.child))).toBe(8);
		expect(heldKarp(mid)).toBe(8);
		expect(kCenterGreedy(KC_EXAMPLE.pts, 9).radius).toBe(0);
		const last = collect(tourDemo.run(EXAMPLE, 'en')).at(-1)!;
		expect(last.state.scene.segments!.some((g) => g.dashed)).toBe(false); // closing edge 5-0 is a tree edge
	});
	it('k-center example and the tight case', () => {
		const k = kcNumbers();
		expect(k.centers).toEqual([0, 4, 6]);
		expect(k.picks.map((p) => Math.round(p.r * 100) / 100)).toEqual([9.49, 7.81]);
		expect(k.radius).toBeCloseTo(6.4, 2);
		expect(k.opt).toBeCloseTo(5.83, 2);
		expect(tightNumbers()).toEqual({ greedy: 8, opt: 4 });
		expect(collect(kcDemo.run(KC_TIGHT, 'en')).at(-1)!.args).toMatchObject({ r: '8', opt: '4', ratio: '2' });
	});
	it('Kattis sample numbers (same as the C++ measurement)', () => {
		const n = kattisNumbers();
		expect(n.tour).toEqual([0, 8, 5, 3, 9, 6, 2, 1, 7, 4]);
		expect(Math.round(n.mst * 100) / 100).toBe(181.66);
		expect(Math.round(n.doubling * 100) / 100).toBe(332.11);
		expect(Math.round(n.greedy * 100) / 100).toBe(323.65);
		expect(Math.round(n.opt * 100) / 100).toBe(276.75);
	});
});

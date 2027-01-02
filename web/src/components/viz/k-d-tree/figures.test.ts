import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { randInt, seeded } from '../kit/stepper/demo';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import type { Pt } from '../engines/geometry/types';
import { buildDemo, buildMessages, buildTree, BUILD_CODE, manhattan, NEAR_CODE, nearestDemo, nearestEvents, nearMessages, POINTS, QUERY, RECT, SUM_CODE, sumDemo, sumEvents, sumMessages } from './kd';
import { crossDemo, crossed, crossNumbers, forestWork, lineBounds, rebuildExponent, RING, ringDemo, ringNumbers, workedSteps } from './figures';

describe('demos', () => {
	it('code panels come from the template', () => {
		expect(BUILD_CODE.startsWith('void build(int l, int r, int axis)')).toBe(true);
		expect(SUM_CODE.startsWith('ll sum(int l, int r')).toBe(true);
		expect(NEAR_CODE.startsWith('void nearest(int l, int r')).toBe(true);
	});
	it('contracts', () => {
		checkDemoContract(expect, buildDemo, { minSteps: 8 });
		checkDemoContract(expect, nearestDemo, { minSteps: 8 });
		checkDemoContract(expect, sumDemo, { minSteps: 6 });
		checkDemoContract(expect, ringDemo, { minSteps: 1, randomRuns: 1 });
		checkDemoContract(expect, crossDemo, { minSteps: 1, randomRuns: 1 });
		expect(missingMessages(collect(nearestDemo.run(nearestDemo.example, 'en')), nearMessages)).toEqual([]);
		expect(missingMessages(collect(buildDemo.run(buildDemo.example, 'en')), buildMessages)).toEqual([]);
		expect(missingMessages(collect(sumDemo.run(sumDemo.example, 'en')), sumMessages)).toEqual([]);
	});
	it('rejects bad input', () => {
		checkErrors(expect, buildDemo, [{ p: '' }, { p: '1 2 3' }, { p: '1 99' }, { p: 'a' }]);
		checkErrors(expect, nearestDemo, [{ p: '1 1', q: '' }, { p: '1 1', q: '1 2, 3 4' }, { p: '1 1', q: '10 1' }]);
		checkErrors(expect, sumDemo, [{ p: '1 1', r: '1 1' }, { p: '1 1', r: '3 3, 1 1' }, { p: '1 1', r: '0 0, 10 10' }]);
	});
	it('both searches agree with brute force, ties and duplicates included', () => {
		const rnd = seeded(5);
		for (let t = 0; t < 4000; t++) {
			const r = randInt(rnd, 1, 9);
			const pts: Pt[] = Array.from({ length: randInt(rnd, 1, 10) }, () => [randInt(rnd, -r, r), randInt(rnd, -r, r)]);
			const T = buildTree(pts, t % 2 === 1);
			expect([...T.order].sort((a, b) => a - b)).toEqual(pts.map((_, i) => i));
			const q: Pt = [randInt(rnd, -9, 9), randInt(rnd, -9, 9)];
			expect(nearestEvents(T, q).best).toBe(Math.min(...pts.map((p) => manhattan(p, q))));
			const [a, b, c, d] = [0, 0, 0, 0].map(() => randInt(rnd, -9, 9));
			const R: [Pt, Pt] = [
				[Math.min(a, b), Math.min(c, d)],
				[Math.max(a, b), Math.max(c, d)],
			];
			expect(sumEvents(T, R).total).toBe(pts.filter((p) => R[0][0] <= p[0] && p[0] <= R[1][0] && R[0][1] <= p[1] && p[1] <= R[1][1]).length);
		}
	});
});

describe('page numbers', () => {
	const T = buildTree(POINTS);
	it('worked example: the tree', () => {
		expect(POINTS).toEqual([[5, 8], [2, 6], [8, 3], [1, 2], [7, 7], [4, 1], [9, 5], [3, 9], [6, 4]]);
		expect(T.order).toEqual([3, 5, 1, 7, 0, 8, 2, 6, 4]);
		expect(T.pre).toEqual([4, 2, 1, 0, 3, 7, 6, 5, 8]);
		expect(T.node[4]).toMatchObject({ axis: 0, x0: 1, x1: 9, y0: 1, y1: 9 });
		expect(T.node[2]).toMatchObject({ axis: 1, x0: 1, x1: 4, y0: 1, y1: 9, l: 0, r: 4 });
		expect(T.node[7]).toMatchObject({ axis: 1, x0: 6, x1: 9, y0: 3, y1: 7, l: 5, r: 9 });
		expect(Math.max(...T.pre.map((m) => T.node[m].depth))).toBe(3);
		expect(workedSteps()).toEqual({ root: 0, left: 1, sumInside: 2, nearLeaf: 2, nearPruned: 4, nearCross: 7, buildTotal: 10, sumTotal: 6, nearTotal: 10 });
	});
	it('worked example: the sum over [1, 5] x [1, 7]', () => {
		expect(RECT).toEqual([[1, 1], [5, 7]]);
		const s = sumEvents(T, RECT);
		expect(s.total).toBe(3);
		expect(s.events.map((e) => [e.kind, e.m])).toEqual([['open', 4], ['open', 2], ['inside', 1], ['outside', 3], ['outside', 7]]);
		expect(s.events[0].own).toBe(false);
		expect(s.events[1].own).toBe(true);
		expect(T.node[1].sum).toBe(2);
	});
	it('worked example: the nearest point of (4, 4)', () => {
		expect(QUERY).toEqual([4, 4]);
		const r = nearestEvents(T, QUERY);
		expect([r.best, r.bestId, r.visited]).toEqual([2, 8, 6]);
		const v = r.events.filter((e) => e.kind === 'visit').map((e) => [T.order[e.m], e.d]);
		expect(v).toEqual([[0, 5], [1, 4], [5, 3], [6, 6], [2, 5], [8, 2]]);
		expect(r.events.filter((e) => e.kind === 'prune').map((e) => [e.child, e.kind === 'prune' && e.bound])).toEqual([[0, 5], [3, 6], [8, 6]]);
		expect(r.events[0]).toMatchObject({ bounds: [0, 2] });
	});
	it('guided exercise', () => {
		const at = (q: Pt) => nearestEvents(T, q);
		expect([at([5, 8]).visited, at([5, 8]).best]).toEqual([1, 0]);
		expect([at([3, 7]).visited, at([3, 7]).best, at([3, 7]).bestId]).toEqual([2, 2, 1]);
		expect([at([5, 3]).visited, at([5, 3]).best, at([5, 3]).bestId]).toEqual([6, 2, 8]);
		const s = sumEvents(T, [[3, 3], [8, 8]]);
		expect(s.total).toBe(4);
		expect(s.events.map((e) => e.kind)).toEqual(['open', 'open', 'outside', 'outside', 'open', 'inside', 'inside']);
		const line: Pt[] = [[1, 9], [2, 8], [3, 7], [4, 6], [5, 5], [6, 4], [7, 3], [8, 2], [9, 1]];
		const L = nearestEvents(buildTree(line), [1, 1]);
		expect([L.best, L.visited]).toEqual([8, 5]);
	});
	it('the ring', () => {
		const r = ringNumbers();
		expect(RING.length).toBe(16);
		expect(new Set(RING.map((p) => `${p}`)).size).toBe(16);
		expect([...r.dist]).toEqual([4]);
		expect(r.closer).toBe(true);
		expect(r.visited).toBe(r.inner);
		expect(r.inner).toBe(8);
	});
	it('the crossing bound', () => {
		expect(crossNumbers()[0]).toBe(1);
		expect(crossNumbers()[1]).toBe(1);
		expect(crossNumbers()[2]).toBe(2);
		const rnd = seeded(9);
		for (let t = 0; t < 300; t++) {
			const pts: Pt[] = Array.from({ length: randInt(rnd, 1, 200) }, () => [randInt(rnd, 0, 30), randInt(rnd, 0, 30)]);
			crossed(buildTree(pts), randInt(rnd, 0, 29) + 0.5).forEach((c, d) => expect(c).toBeLessThanOrEqual(2 ** Math.floor(d / 2)));
		}
		for (let n = 1; n <= 5000; n++) {
			const b = lineBounds(n);
			expect(b.V).toBeLessThanOrEqual(3 * Math.sqrt(n));
			expect(b.H).toBeLessThanOrEqual(4.25 * Math.sqrt(n));
		}
		expect(lineBounds(100000)).toEqual({ h: 16, V: 766, H: 1021, undecided: 3574 });
		expect(Math.round(14.5 * Math.sqrt(100000))).toBe(4585);
	});
	it('rebuild exponent and forest work', () => {
		expect(rebuildExponent(0.5)).toBe(0.5);
		expect(rebuildExponent(0.75).toFixed(3)).toBe('0.707');
		expect(rebuildExponent(0.6).toFixed(3)).toBe('0.576');
		expect(forestWork(1 << 17)).toBe((19 * 2 ** 17) / 2);
		expect(forestWork(8)).toBe(20);
	});
});

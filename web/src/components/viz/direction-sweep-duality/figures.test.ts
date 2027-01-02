import { describe, expect, it } from 'vitest';
import template from '../../../../../templates/geometry/direction-sweep.cpp?raw';
import { collect } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { randInt, seeded, stepsOf } from '../kit/stepper/demo';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import { cross2, orient, sub, type Pt } from '../engines/geometry/types';
import { allAreas2, EXAMPLE, findTriangle, messages, SWEEP_CODE, sortPts, sortedPairs, sweepDemo, sweepEvents } from './direction';
import { atanTrap, collinearSwaps, dualAt, dualDemo, DUAL_PTS, overviewDemo, overviewNumbers, primalDemo, scaleNumbers, signedArea2, slope, topToBottom, workedSteps } from './figures';

describe('direction sweep demo', () => {
	it('code panel comes from the template', () => {
		expect(SWEEP_CODE.startsWith('void direction_sweep(')).toBe(true);
		expect(SWEEP_CODE).toContain('bool triangle_with_area2(');
		expect(template).toContain('return c != 0 ? c > 0 : e < f;');
	});
	it('contract', () => {
		checkDemoContract(expect, sweepDemo, { minSteps: 8 });
		for (const d of [overviewDemo, primalDemo, dualDemo]) expect(stepsOf(d, null, 'vi')).toHaveLength(1);
	});
	it('rejects bad input', () =>
		checkErrors(expect, sweepDemo, [
			{ p: '1 1, 2 2', s: '1' },
			{ p: '1 1, 1 1, 2 3', s: '1' },
			{ p: '1 1, 2 2, 3 4', s: '0' },
			{ p: '1 1, 2 2, 3 4', s: '1.5' },
			{ p: '1 1, 2 2, 3 40', s: '1' },
		]));
	it('messages exist in both languages', () => {
		expect(missingMessages(collect(sweepDemo.run(EXAMPLE, 'en')), messages)).toEqual([]);
		expect(missingMessages(collect(sweepDemo.run({ ...EXAMPLE, s: 7 }, 'vi')), messages)).toEqual([]);
	});
	it('invariant and answer against the definition, collinear points included', () => {
		const rnd = seeded(5);
		for (let t = 0; t < 2000; t++) {
			const n = randInt(rnd, 3, 6);
			const r = randInt(rnd, 1, 5);
			const seen = new Set<string>();
			const pts: Pt[] = [];
			while (pts.length < n) {
				const q: Pt = [randInt(rnd, -r, r), randInt(rnd, -r, r)];
				if (!seen.has(`${q}`)) seen.add(`${q}`), pts.push(q);
			}
			const ev = sweepEvents(pts); // throws when a pair is not adjacent
			for (const e of ev) for (let x = 0; x + 1 < n; x++) expect(e.signed[x] <= e.signed[x + 1]).toBe(true);
			expect(ev.at(-1)!.after).toEqual([...Array(n).keys()].reverse());
			const areas = new Set(allAreas2(pts).map((a) => a.a));
			for (let s = 1; s <= 12; s++) {
				expect(findTriangle(pts, 2 * s) !== null).toBe(areas.has(2 * s));
				expect(stepsOf(sweepDemo, { pts, s }, 'en').at(-1)!.msg).toBe(areas.has(2 * s) ? 'hit' : 'none');
			}
		}
	});
});

describe('page numbers', () => {
	const ev = sweepEvents(EXAMPLE.pts);
	const name = (e: { i: number; j: number }) => `${e.i}${e.j}`;
	it('worked example: events and orders', () => {
		expect(ev.map(name)).toEqual(['01', '34', '02', '04', '03', '24', '14', '12', '13', '23']);
		expect(ev.map((e) => e.d)).toEqual([[2, -5], [2, -3], [3, -3], [6, -3], [4, 0], [3, 0], [4, 2], [1, 2], [2, 5], [1, 3]]);
		expect(ev.map((e) => e.before.join(''))).toEqual(['01234', '10234', '10243', '12043', '12403', '12430', '14230', '41230', '42130', '42310']);
		expect(ev.at(-1)!.after.join('')).toBe('43210');
		expect(ev[0].signed).toEqual([0, 0, 9, 20, 24]);
		expect(ev[4].signed).toEqual([-20, -12, -12, 0, 0]);
		expect(ev[5].signed).toEqual([-6, 0, 0, 9, 9]);
		expect(ev[5].before).toEqual([1, 2, 4, 3, 0]);
		expect(ev.map((e) => e.k)).toEqual([0, 3, 1, 2, 3, 1, 0, 1, 2, 1]);
		expect(findTriangle(EXAMPLE.pts, 6)).toEqual({ event: 5, tri: [2, 4, 1] });
	});
	it('step indices', () => {
		expect(workedSteps()).toEqual({ ask01: 1, swap01: 2, swap34: 4, swap02: 6, ask03: 9, hit: 11, total: 12 });
	});
	it('areas', () => {
		const a = allAreas2(EXAMPLE.pts);
		expect(a.map((x) => `${x.t.join('')}:${x.a}`)).toEqual(['012:9', '013:20', '014:24', '023:12', '024:9', '034:12', '123:1', '124:6', '134:16', '234:9']);
		expect(signedArea2(1, 2, 3)).toBe(1);
		// smallest from neighbors, largest from the ends
		const near = ev.flatMap((e) => [e.k - 1, e.k + 2].filter((t) => t >= 0 && t < 5).map((t) => Math.abs(e.signed[t])));
		expect(Math.min(...near)).toBe(1);
		expect(Math.max(...ev.flatMap((e) => [Math.abs(e.signed[0]), Math.abs(e.signed[4])]))).toBe(24);
	});
	it('overview', () => {
		const o = overviewNumbers();
		expect(o.before).toEqual([1, 4, 2, 3, 0]);
		expect(o.signed).toEqual([0, 0, 6, 16, 24]);
	});
	it('guided exercise', () => {
		expect(stepsOf(sweepDemo, { ...EXAMPLE, s: 7 }, 'en')).toHaveLength(22);
		expect(findTriangle(EXAMPLE.pts, 14)).toBe(null);
		expect(findTriangle(EXAMPLE.pts, 24)).toEqual({ event: 0, tri: [0, 1, 4] });
		expect(findTriangle(EXAMPLE.pts, 16)).toEqual({ event: 1, tri: [3, 4, 1] });
		const line: Pt[] = [[0, 0], [1, 1], [2, 2], [0, 3]];
		const l = sweepEvents(line);
		// sorted: 0 = (0,0), 1 = (0,3), 2 = (1,1), 3 = (2,2)
		expect(l.map(name)).toEqual(['12', '13', '02', '03', '23', '01']);
		expect(l.slice(2, 5).map((e) => e.before.join(''))).toEqual(['0231', '2031', '2301']);
		expect(l[4].after.join('')).toBe('3201');
		const quad: Pt[] = [[0, 0], [2, 0], [1, 2], [1, 3]];
		expect(sweepEvents(quad).map(name)).toEqual(['23', '13', '03', '01', '02', '12']);
		expect(findTriangle(quad, 6)).toEqual({ event: 0, tri: [2, 3, 0] });
	});
	it('collinear pairs in a bad order', () => {
		expect(collinearSwaps([[0, 1], [0, 2], [1, 2]])).toEqual({ ok: true, trace: ['0 1 2', '1 0 2', '1 2 0', '2 1 0'] });
		expect(collinearSwaps([[0, 2], [0, 1], [1, 2]]).ok).toBe(false);
		expect(collinearSwaps([[1, 2], [0, 2], [0, 1]]).ok).toBe(true);
		expect(collinearSwaps([[0, 1], [1, 2], [0, 2]]).ok).toBe(false);
	});
	it('duality', () => {
		const n = DUAL_PTS.length;
		const slopes: [number, string][] = [];
		for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) slopes.push([slope(i, j), `${i}${j}`]);
		slopes.sort((a, b) => a[0] - b[0]);
		expect(slopes.map((s) => s[1])).toEqual(['12', '02', '13', '03', '01', '23']);
		expect(slopes.map((s) => s[0])).toEqual([-2, -0.5, 0, 1 / 3, 1, 2]);
		expect(sortedPairs(sortPts(DUAL_PTS)).map(([i, j]) => `${i}${j}`)).toEqual(slopes.map((s) => s[1]));
		expect([0, 1, 2, 3].map((i) => dualAt(i, 1 / 3))).toEqual([-1 / 3, -1, 4 / 3, 2 / 3 - 1]);
		expect(topToBottom(-100)).toEqual([0, 1, 2, 3]);
		expect(topToBottom(100)).toEqual([3, 2, 1, 0]);
		// the order of the sweep just before each event = the dual lines from top to bottom just left of the crossing
		for (const e of sweepEvents(DUAL_PTS)) {
			expect(topToBottom(e.d[1] / e.d[0] - 1e-6)).toEqual(e.before);
			expect(topToBottom(e.d[1] / e.d[0] + 1e-6)).toEqual(e.after);
		}
		// above / below is preserved: point 1 is above the line 0-3, so the dual point (1/3, -1/3) is above dual line 1
		expect(orient(DUAL_PTS[0], DUAL_PTS[3], DUAL_PTS[1])).toBeGreaterThan(0);
		expect(-1 / 3).toBeGreaterThan(dualAt(1, 1 / 3));
	});
	it('scale and bounds', () => {
		const s = scaleNumbers();
		expect(s.pairs2000).toBe(1999000);
		expect(s.triples2000).toBe(1331334000);
		expect(s.pairs5000).toBe(12497500);
		expect(s.pairs2500).toBe(3123750);
		expect(s.comparator).toBe(8n * 10n ** 18n);
		expect(s.comparator < s.llmax).toBe(true);
		expect(s.area2).toBe(4n * 10n ** 18n);
		expect(8n * s.safeC * s.safeC <= s.llmax).toBe(true);
		expect(8n * (s.safeC + 1n) ** 2n > s.llmax).toBe(true);
		const [u, v]: [Pt, Pt] = [[2e9, 2e9], [2e9, -2e9]];
		expect(BigInt(u[0]) * BigInt(v[1]) - BigInt(u[1]) * BigInt(v[0])).toBe(-s.comparator);
		expect(s.castleMax < 41n * 10n ** 14n).toBe(true);
		expect(s.castleMax > 40n * 10n ** 14n).toBe(true);
		expect(s.panicOps).toBe(134550000);
		expect(s.c300_5).toBe(19582837560n);
		expect(cross2(sub([3, 1], [0, 0]), [1, 2])).toBe(5);
	});
	it('atan2 trap', () => expect(atanTrap()).toEqual({ equal: true, cross: 1n }));
});

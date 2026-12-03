import { describe, expect, it } from 'vitest';
import template from '../../../../../templates/geometry/sweep-line-events.cpp?raw';
import { collect } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { seeded, randInt } from '../kit/stepper/rng';
import { bruteCount, events, EXAMPLE, HV_CODE, hvDemo, hvSweep, names, parseSegs, sweepMessages, type Seg } from './sweep';
import { AREA_SAMPLE, areaSlabs, stepsOf, workedSteps } from './figures';

const countOf = (s: Seg[]) => Number(collect(hvSweep(s, 'en')).at(-1)!.vars!.count);

describe('sweep line page: worked example', () => {
	it('the demo passes the engine contract and shows the template function', () => {
		checkDemoContract(expect, hvDemo);
		expect(HV_CODE.startsWith('long long count_hv_intersections(const vector<Seg> &segs)')).toBe(true);
		expect(template).toContain('return p.x != q.x ? p.x < q.x : p.type < q.type;');
	});
	it('step indices and the numbers printed on the page', () => {
		const w = workedSteps();
		const s = stepsOf();
		expect(w).toEqual({ sorted: 1, v1: 3, insH3: 5, overview: 6, remH3: 8, v3: 9, v4: 11, total: 15 });
		expect(names(EXAMPLE)).toEqual(['H1', 'H2', 'H3', 'H4', 'V1', 'V2', 'V3', 'V4']);
		expect(events(EXAMPLE).map((e) => `${e.x}${'iqr'[e.type]}`).join(' ')).toBe('-8i -6q -5i -2i -2q 1i 2r 4q 4r 7q 7r 8r');
		expect(s[0].args).toMatchObject({ h: 4, v: 4, pairs: 16 });
		expect(s[w.v1].args).toMatchObject({ k: 1 });
		expect(s[w.overview].args).toMatchObject({ k: 3, lo: -7, hi: 7 });
		expect(s[w.overview].vars).toMatchObject({ count: 4 });
		expect(s[w.v3].args).toMatchObject({ k: 2 });
		expect(s[w.v3].vars).toMatchObject({ count: 6 });
		expect(s[w.v4].args).toMatchObject({ k: 2 });
		expect(s.at(-1)!.vars).toMatchObject({ count: 8 });
		expect(s.at(-1)!.args).toMatchObject({ ops: 16, pairs: 16 });
		expect(bruteCount(EXAMPLE)).toBe(8);
		// crossings that are not at an endpoint of either segment (what CSES would allow): 5
		const strict = EXAMPLE.filter((q) => q[1] === q[3]).flatMap((h) => EXAMPLE.filter((q) => q[0] === q[2]).filter((v) => h[0] < v[0] && v[0] < h[2] && v[1] < h[1] && h[1] < v[3]));
		expect(strict.length).toBe(5);
	});
	it('the wrong tie order (remove before query) loses the two right-end touches', () => {
		const ev = events(EXAMPLE).map((e) => ({ ...e, type: e.type === 2 ? -1 : e.type }));
		ev.sort((p, q) => p.x - q.x || p.type - q.type);
		const act = new Set<number>();
		let c = 0;
		for (const e of ev) {
			if (e.type === 0) act.add(e.seg);
			else if (e.type === -1) act.delete(e.seg);
			else c += [...act].filter((i) => EXAMPLE[i][1] >= EXAMPLE[e.seg][1] && EXAMPLE[i][1] <= EXAMPLE[e.seg][3]).length;
		}
		expect(c).toBe(6);
	});
});

describe('sweep line page: claims', () => {
	it('the demo agrees with the brute force on random inputs', () => {
		const rnd = seeded(1740);
		for (let t = 0; t < 2000; t++) {
			const n = randInt(rnd, 1, 10);
			const s: Seg[] = [];
			for (let i = 0; i < n; i++) {
				const a = randInt(rnd, -4, 4);
				let b = randInt(rnd, -4, 4);
				let c = randInt(rnd, -4, 4);
				if (b === c) c = b + 1;
				if (b > c) [b, c] = [c, b];
				s.push(randInt(rnd, 0, 1) ? [b, a, c, a] : [a, b, a, c]);
			}
			expect(countOf(s)).toBe(bruteCount(s));
		}
	});
	it('union area of the CSES 1741 sample: slabs and 24', () => {
		const slabs = areaSlabs(AREA_SAMPLE);
		expect(slabs).toEqual([[1, 3, 2], [3, 4, 4], [4, 5, 3], [5, 7, 5], [7, 8, 3]]);
		expect(slabs.reduce((a, [x0, x1, l]) => a + (x1 - x0) * l, 0)).toBe(24);
	});
	it('numbers of How Far It Scales', () => {
		expect(5e4 * 5e4).toBe(2.5e9);
		expect(2.5e9 > 2 ** 31 - 1).toBe(true);
		expect(Math.round(2e5 * Math.log2(2e5))).toBe(3521928);
		expect((2 * 1000001 + 1) * 4).toBe(8000012);
	});
	it('parse errors and messages', () => {
		expect(parseSegs('0 0 1 1')).toEqual({ ok: false, error: 'axis' });
		expect(parseSegs('0 0 3')).toEqual({ ok: false, error: 'four' });
		expect(parseSegs('3 0 0 0').ok && parseSegs('3 0 0 0')).toEqual({ ok: true, value: [[0, 0, 3, 0]] });
		expect(missingMessages(stepsOf(), sweepMessages)).toEqual([]);
		expect(missingMessages(stepsOf([[0, 5, 9, 5], [4, 0, 4, 4]]), sweepMessages)).toEqual([]);
	});
});

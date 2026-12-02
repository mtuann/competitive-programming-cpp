import { describe, expect, it } from 'vitest';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { seeded, randInt } from '../kit/stepper/rng';
import { collect } from '../kit/types';
import { bruteMaxLate, bruteOnTime, edfOrder, mooreRun, parseJobs, schedule, skipIfLate, type Job } from './jobs';
import { EDF_EXAMPLE, edfDemo } from './edf';
import { MOORE_EXAMPLE, mooreDemo } from './moore';
import { EXCHANGE, exchangeDemo, ROOMS, SLACK_CE, SPT_CE, edfFigureSteps, edfLateness, exchangeFrame, memoryAtLimits, mooreFigureSteps, orderLateness } from './figures';
import { bruteMaxOverlap } from '../engines/timeline/demos/max-overlap';

const rndJobs = (r: () => number, n: number): Job[] => Array.from({ length: n }, () => [randInt(r, 1, 5), randInt(r, 1, 14)] as Job);

describe('EDF demo (edf_order + max_lateness)', () => {
	it('passes the engine contract', () => checkDemoContract(expect, edfDemo, { minSteps: 6, maxSteps: 20 }));
	it('EDF reaches the smallest max lateness over all orders', () => {
		const r = seeded(3);
		for (let k = 0; k < 300; k++) {
			const v = rndJobs(r, randInt(r, 1, 6));
			expect(edfLateness(v)).toBe(bruteMaxLate(v));
		}
	});
	it('worked example numbers (Megalomania sample 1)', () => {
		expect(edfOrder(EDF_EXAMPLE)).toEqual([4, 2, 1, 3, 0]); // E C B D A
		const s = schedule(EDF_EXAMPLE, edfOrder(EDF_EXAMPLE));
		expect(s.rows.map((x) => [x.start, x.finish, x.late])).toEqual([
			[0, 2, -2],
			[2, 3, -5],
			[3, 7, -2],
			[7, 8, -1],
			[8, 11, -1],
		]);
		expect(s.maxLate).toBe(-1);
		expect(schedule(EDF_EXAMPLE, [0, 1, 2, 3, 4]).rows.map((x) => x.late)).toEqual([-9, -2, 0, 0, 7]); // input order
		expect(schedule([[2, 4], [1, 9], [1, 8], [4, 9], [3, 12]], [0, 1, 2, 3, 4]).maxLate).toBe(-1); // sample 1 as given
		expect(schedule([[334, 1000], [334, 1000], [334, 1000]], [0, 1, 2]).maxLate).toBe(2);
		const f = edfFigureSteps();
		expect(f.total).toBe(8);
		expect(f.job('B')).toBe(4);
		expect(f.job('D')).toBe(5);
	});
});

describe('Moore-Hodgson demo', () => {
	it('passes the engine contract', () => checkDemoContract(expect, mooreDemo, { minSteps: 4, maxSteps: 30 }));
	it('keeps as many on-time jobs as the subset brute force', () => {
		const r = seeded(9);
		for (let k = 0; k < 300; k++) {
			const v = rndJobs(r, randInt(r, 1, 8));
			const run = mooreRun(v);
			expect(run.kept.length).toBe(bruteOnTime(v));
			expect(schedule(v, run.kept).maxLate <= 0 || run.kept.length === 0).toBe(true);
			expect(() => collect(mooreDemo.run(v, 'vi'))).not.toThrow();
		}
	});
	it('page example', () => {
		const run = mooreRun(MOORE_EXAMPLE);
		expect(run.kept).toEqual([1, 2, 3, 4]); // B C D E
		expect(run.events.map((e) => [e.t, e.dropped, e.tAfter])).toEqual([
			[4, null, 4],
			[6, 0, 2],
			[4, null, 4],
			[5, null, 5],
			[8, null, 8],
		]);
		expect(skipIfLate(MOORE_EXAMPLE)).toBe(3);
		expect(bruteOnTime(MOORE_EXAMPLE)).toBe(4);
		const f = mooreFigureSteps();
		expect(f.late).toBe(2);
		expect(f.drop).toBe(3);
	});
});

describe('Moore-Hodgson invariant: smallest total among the largest on-time sets', () => {
	it('random inputs', () => {
		const r = seeded(21);
		for (let k = 0; k < 300; k++) {
			const v = rndJobs(r, randInt(r, 1, 7));
			const run = mooreRun(v);
			let best = Infinity;
			for (let m = 0; m < 1 << v.length; m++) {
				const idx = v.map((_, i) => i).filter((i) => m & (1 << i));
				if (idx.length !== run.kept.length) continue;
				const sub = idx.map((i) => v[i]);
				if (schedule(sub, edfOrder(sub)).maxLate <= 0 || !sub.length) best = Math.min(best, sub.reduce((s2, [p]) => s2 + p, 0));
			}
			expect(run.kept.reduce((s2, i) => s2 + v[i][0], 0)).toBe(best);
		}
	});
});

describe('guided exercise and check yourself', () => {
	it('numbers', () => {
		const g5: Job[] = [[2, 2], [2, 3], [2, 5]];
		expect(schedule(g5, edfOrder(g5)).rows.map((x) => x.late)).toEqual([0, 1, 1]);
		expect(bruteMaxLate(g5)).toBe(1);
		const c1: Job[] = [[2, 3], [1, 1], [3, 7]];
		expect(schedule(c1, edfOrder(c1)).rows.map((x) => [x.finish, x.late])).toEqual([[1, 0], [3, 0], [6, -1]]);
		expect(schedule([[2, 1], [1, 10]], edfOrder([[2, 1], [1, 10]])).maxLate).toBe(1);
		const c4 = schedule(MOORE_EXAMPLE, edfOrder(MOORE_EXAMPLE));
		expect(c4.rows.map((x) => x.finish)).toEqual([4, 6, 8, 9, 12]);
		expect(c4.rows.filter((x) => x.late > 0).length).toBe(4);
		const c6: Job[] = [[3, 3], [2, 4], [2, 5], [1, 5]];
		const m6 = mooreRun(c6);
		expect(m6.kept).toEqual([1, 2, 3]);
		expect(m6.events.map((e) => [e.t, e.dropped])).toEqual([[3, null], [5, 0], [4, null], [5, null]]);
		const sample1: Job[] = [[2, 4], [1, 9], [1, 8], [4, 9], [3, 12]];
		expect(schedule(sample1, edfOrder(sample1)).rows.map((x) => x.finish)).toEqual([2, 3, 4, 8, 11]);
	});
});

describe('numbers in the text', () => {
	it('exchange figure', () => {
		expect(schedule(EXCHANGE, [0, 1]).rows.map((x) => x.late)).toEqual([-5, 2]);
		expect(schedule(EXCHANGE, [1, 0]).rows.map((x) => x.late)).toEqual([-2, -2]);
		expect(exchangeFrame('vi', true).items.map((i) => i.id)).toEqual(['Y', 'X']);
		const st = collect(exchangeDemo.run(EXCHANGE, 'vi'));
		expect(st.map((x) => x.state.stats?.[0].value)).toEqual(['+2', '−2']);
	});
	it('wrong orders', () => {
		expect(orderLateness(SPT_CE, ([p]) => p)).toEqual({ order: 'A B', maxLate: 1 });
		expect(edfLateness(SPT_CE)).toBe(0);
		expect(orderLateness(SLACK_CE, ([p, d]) => d - p)).toEqual({ order: 'A B', maxLate: 1 });
		expect(edfLateness(SLACK_CE)).toBe(0);
	});
	it('rooms = max overlap', () => {
		expect(bruteMaxOverlap(ROOMS)).toBe(2);
	});
	it('parse errors', () => {
		expect(parseJobs('1 2 3')).toEqual({ ok: false, error: 'odd' });
		expect(parseJobs('9 30, 9 30, 9 30, 9 30')).toEqual({ ok: false, error: 'total' });
		expect(parseJobs('0 3')).toEqual({ ok: false, error: 'range' });
	});
	it('memory at the limits', () => {
		const m = memoryAtLimits();
		expect(m.megalomania).toBe(3200000);
		expect(m.template).toBe(4000000);
		expect(m.moore).toBe(8000000);
		expect(m.rooms).toBe(6400000);
		for (const v of [m.megalomania, m.template, m.moore, m.rooms]) expect(v).toBeLessThan(m.limit / 20);
	});
});

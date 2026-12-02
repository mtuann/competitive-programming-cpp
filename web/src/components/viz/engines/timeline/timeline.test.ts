import { describe, expect, it } from 'vitest';
import { seeded, stepsOf } from '../../kit/stepper/demo';
import { checkDemoContract, checkErrors } from '../../kit/stepper/demo-contract';
import { bruteMaxOverlap, maxOverlapDemo } from './demos/max-overlap';
import { bruteMerge, mergeDemo } from './demos/merge';
import { bruteSchedule, schedulingDemo } from './demos/scheduling';
import { randomIntervals, type Interval } from './demos/intervals';
import { domainOf, eventStacks, tickStep } from './types';

const randomSets = (seed: number, count = 80) => {
	const rnd = seeded(seed);
	return Array.from({ length: count }, () => randomIntervals(rnd, 1 + Math.floor(rnd() * 10), 1 + Math.floor(rnd() * 8), 20));
};

describe('timeline layout helpers', () => {
	it('domain, ticks and event stacks', () => {
		expect(domainOf({ items: [{ id: 'A', from: 2, to: 9 }], markers: [{ at: 12, label: '' }] })).toEqual([2, 12]);
		expect(domainOf({ items: [] })).toEqual([0, 1]);
		expect(tickStep(30, 300)).toBe(5);
		expect(tickStep(10, 600)).toBe(1);
		expect(eventStacks([{ at: 3, kind: 'end' }, { at: 3, kind: 'start' }, { at: 4, kind: 'start' }])).toEqual([0, 1, 0]);
	});
});

describe('demo: max overlap sweep', () => {
	it('contract', () => checkDemoContract(expect, maxOverlapDemo));
	it('matches brute force and processes ends before starts at equal times', () => {
		for (const seg of randomSets(11)) {
			const steps = stepsOf(maxOverlapDemo, seg, 'en');
			const best = steps.at(-1)!.vars!.best;
			expect(best).toBe(bruteMaxOverlap(seg));
			const ev = steps[1].state.events!;
			for (let k = 1; k < ev.length; k++) {
				expect(ev[k].at).toBeGreaterThanOrEqual(ev[k - 1].at);
				if (ev[k].at === ev[k - 1].at && ev[k - 1].kind === 'start') expect(ev[k].kind).toBe('start');
			}
		}
	});
	it('touching intervals do not overlap', () => {
		const seg: Interval[] = [[1, 3], [3, 5]];
		expect(stepsOf(maxOverlapDemo, seg, 'en').at(-1)!.vars!.best).toBe(1);
	});
	it('rejects bad input', () => checkErrors(expect, maxOverlapDemo, [{ seg: '' }, { seg: '1 2 3' }, { seg: '3 3' }, { seg: '1 40' }, { seg: '1 x' }, { seg: Array(11).fill('1 2').join(', ') }]));
});

describe('demo: interval scheduling', () => {
	it('contract', () => checkDemoContract(expect, schedulingDemo));
	it('greedy count equals the exhaustive optimum', () => {
		for (const v of randomSets(12)) expect(stepsOf(schedulingDemo, v, 'vi').at(-1)!.vars!.count).toBe(bruteSchedule(v));
	});
});

describe('demo: merge intervals', () => {
	it('contract', () => checkDemoContract(expect, mergeDemo));
	it('merged blocks equal the brute-force union', () => {
		for (const v of randomSets(13)) {
			const bands = stepsOf(mergeDemo, v, 'en').at(-1)!.state.bands!;
			expect(bands.map((b) => [b.from, b.to])).toEqual(bruteMerge(v));
		}
	});
	it('accepts single points and rejects reversed intervals', () => {
		expect(mergeDemo.parse({ v: '4 4' }).ok).toBe(true);
		checkErrors(expect, mergeDemo, [{ v: '5 4' }]);
	});
});

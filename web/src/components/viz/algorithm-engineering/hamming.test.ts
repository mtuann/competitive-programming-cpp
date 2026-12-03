import { describe, expect, it } from 'vitest';
import { lineOf, missingMessages } from '../kit/stepper/code';
import { collect } from '../kit/types';
import { CODE, EXAMPLE, hamming, hammingSteps, messages, minPair, parseInput, xorString } from './hamming';
import { exampleSteps, overview, stepIndex, TIMINGS } from './figures';

describe('algorithm engineering model', () => {
	it('the scan returns the brute-force minimum, also with the early stop', () => {
		const rnd = (k: number) => Math.floor(Math.random() * k);
		for (let round = 0; round < 500; round++) {
			const n = 2 + rnd(5);
			const k = 1 + rnd(8);
			const v = Array.from({ length: n }, () => Array.from({ length: k }, () => (rnd(3) ? '1' : '0')).join(''));
			const steps = collect(hammingSteps(v));
			expect(steps.at(-1)!.vars!.best).toBe(minPair(v));
			expect(missingMessages(steps, messages)).toEqual([]);
			expect(steps.length).toBeLessThanOrEqual(80);
		}
		const stop = collect(hammingSteps(['01', '01', '10', '11']));
		expect(stop.some((s) => s.msg === 'stop')).toBe(true);
		expect(stop.at(-1)!.vars!.best).toBe(0);
	});
	it('messages, code lines and input parsing', () => {
		expect(Object.keys(messages.en).sort()).toEqual(Object.keys(messages.vi).sort());
		for (const needle of ['row = min(row, __builtin_popcountll(x ^ masks[j]));', 'best = min(best, row);']) expect(lineOf(CODE, needle)).toBeGreaterThan(0);
		expect(parseInput(EXAMPLE.join(' '))).toEqual(EXAMPLE);
		expect(parseInput('01 011')).toBeNull();
		expect(parseInput('012 011')).toBeNull();
		expect(xorString('110111', '001000')).toBe('111111');
		expect(hamming('100001', '101000')).toBe(2);
	});
	it('numbers printed on the page', () => {
		const ix = stepIndex();
		const steps = exampleSteps();
		expect(ix.count).toBe(16);
		expect(steps[ix.first].args!.d).toBe(6);
		expect(steps[ix.newMin].args!.d).toBe(3);
		expect(steps[ix.row0].vars!.best).toBe(3);
		expect(steps[ix.best].args!.d).toBe(1);
		expect(steps.at(-1)!.vars!.best).toBe(1);
		expect(minPair(EXAMPLE)).toBe(1);
		const ov = overview('en');
		expect(ov.state.cells[0].slice(1)).toEqual([6, 3, 5, 3]);
		expect(ov.state.cells[1][3]).toBe(1);
		expect(TIMINGS.stringO2 / TIMINGS.packedO2).toBeGreaterThan(60);
	});
});

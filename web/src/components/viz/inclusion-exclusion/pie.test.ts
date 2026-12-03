import { describe, expect, it } from 'vitest';
import { missingMessages, lineOf } from '../kit/stepper/code';
import { seeded } from '../kit/stepper/rng';
import { collect } from '../kit/types';
import { CAP, calcRows, coverCounts, capSteps, exampleSteps, netAfter, overview, scaleNumbers, stepIndex } from './figures';
import { EXAMPLE, PIE_CODE, SAMPLE, messages, pieAnswer, pieBrute, pieSteps } from './pie';

describe('inclusion-exclusion model', () => {
	it('matches a brute force', () => {
		const rnd = seeded(7);
		for (let t = 0; t < 400; t++) {
			const k = 1 + Math.floor(rnd() * 5);
			const a = Array.from({ length: k }, () => 1 + Math.floor(rnd() * 30));
			const n = 1 + Math.floor(rnd() * 500);
			expect(pieAnswer({ n, a })).toBe(pieBrute({ n, a }));
		}
		expect(pieAnswer(SAMPLE)).toBe(12);
		expect(pieAnswer(EXAMPLE)).toBe(14);
		expect(pieAnswer({ n: 20, a: [4, 6] })).toBe(7);
	});
	it('steps and messages', () => {
		for (const input of [EXAMPLE, SAMPLE, CAP, { n: 1000, a: [2, 3, 5, 7] }, { n: 1, a: [1] }]) {
			const steps = collect(pieSteps(input));
			expect(missingMessages(steps, messages)).toEqual([]);
			expect(steps.length).toBe(2 ** input.a.length + 1);
			expect(steps.every((s) => s.state.rows.length <= 7)).toBe(true);
		}
		expect(Object.keys(messages.en).sort()).toEqual(Object.keys(messages.vi).sort());
		expect(lineOf(PIE_CODE, 'total -= cnt;')).toBeGreaterThan(0);
	});
	it('worked example numbers', () => {
		const rows = calcRows();
		expect(rows.map((r) => r.l)).toEqual([2, 3, 6, 5, 10, 15, 21]);
		expect(rows.map((r) => r.cnt)).toEqual([10, 6, 3, 4, 2, 1, 0]);
		expect(rows.map((r) => r.total)).toEqual([10, 16, 13, 17, 15, 14, 14]);
		const ix = stepIndex();
		expect([ix.m1, ix.m3, ix.m7, ix.done, ix.total]).toEqual([1, 3, 7, 8, 9]);
		expect(exampleSteps()[ix.m3].msg).toBe('sub');
		expect(exampleSteps()[ix.m7].msg).toBe('cap');
		const cap = capSteps();
		expect(cap.filter((s) => s.msg === 'cap').map((s) => s.vars?.mask)).toEqual([6, 7]);
		expect(cap.at(-1)!.vars?.total).toBe(pieBrute(CAP));
		expect(pieBrute(CAP)).toBe(14);
	});
	it('overview', () => {
		const c = coverCounts(15, [2, 3, 5]);
		expect(c.filter((v) => v === 2).length).toBe(4);
		expect(c.map((v, i) => (v === 2 ? i + 1 : 0)).filter(Boolean)).toEqual([6, 10, 12, 15]);
		for (let v = 1; v <= 6; v++) expect(netAfter(v, v)).toBe(1);
		expect(netAfter(3, 2)).toBe(0);
		expect(overview('vi').rows[3].values.filter((v) => v === 1).length).toBe(pieBrute({ n: 15, a: [2, 3, 5] }));
		expect(pieBrute({ n: 15, a: [2, 3, 5] })).toBe(11);
	});
	it('scale numbers', () => {
		const s = scaleNumbers();
		expect(s.masks).toBe(1048575);
		expect(s.ops).toBe(20971500);
		expect(s.answer20).toBe('872202319624080142');
		expect(s.maxPartial20).toBe('884461145518106645');
		expect(s.primesBelowN).toBe(15);
		expect(s.partialRatio).toBe(2);
	});
});

import { deeperExamples } from './figures';
describe('going deeper examples', () => {
	it('match brute force', () => {
		const d = deeperExamples();
		// strings of length 4 over 3 letters using every letter
		let s = 0;
		for (let x = 0; x < 81; x++) {
			const used = new Set([x % 3, Math.floor(x / 3) % 3, Math.floor(x / 9) % 3, Math.floor(x / 27) % 3]);
			if (used.size === 3) s++;
		}
		expect(d.surj43).toBe(s);
		expect(d.surj43).toBe(36);
		expect(d.surj32).toBe(6);
		expect(d.d4).toBe(9);
		expect(d.bounded).toBe(6);
		let e1 = 0;
		let e2 = 0;
		for (let x = 1; x <= 20; x++) {
			const c = [2, 3, 5].filter((v) => x % v === 0).length;
			if (c === 1) e1++;
			if (c === 2) e2++;
		}
		expect([d.exactly1, d.exactly2]).toEqual([e1, e2]);
		expect([e1, e2]).toEqual([8, 6]);
		expect(d.dfs).toBe(972905);
	});
});

describe('pie legend', () => {
	it('labels only the marks a figure draws, in both languages', async () => {
		const { pieLegendAt, exampleSteps, stepIndex } = await import('./figures');
		const steps = exampleSteps();
		const ix = stepIndex();
		expect(pieLegendAt(steps, ix.m1, 'en').map((x) => x.mark)).not.toContain('bad');
		expect(pieLegendAt(steps, ix.m3, 'en').map((x) => x.mark)).toContain('bad');
		expect(pieLegendAt(steps, ix.done, 'vi').length).toBeGreaterThan(0);
	});
});

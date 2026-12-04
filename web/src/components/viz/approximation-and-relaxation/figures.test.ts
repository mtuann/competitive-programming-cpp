import { describe, expect, it } from 'vitest';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { seeded, randInt } from '../kit/stepper/rng';
import { collect } from '../kit/types';
import type { TlFrame } from '../engines/timeline/types';
import { guarantee, guaranteeOk, inputOrder, LPT_EXAMPLE, LS_EXAMPLE, lowerBound, lptDemo, lptOrder, lsDemo, optMakespan, parseInst, scheduleInOrder } from './lpt';
import { derandomize, expectation, lptFigureSteps, lsFigureSteps, SAT_EXAMPLE } from './figures';

describe('list scheduling and LPT (schedule_in_order)', () => {
	it('pass the engine contract', () => {
		checkDemoContract(expect, lptDemo, { minSteps: 3, maxSteps: 14 });
		checkDemoContract(expect, lsDemo, { minSteps: 3, maxSteps: 14 });
	});
	it("Graham's bounds hold against the exact optimum on random small instances", () => {
		const r = seeded(11);
		for (let k = 0; k < 2000; k++) {
			const m = randInt(r, 1, 4);
			const p = Array.from({ length: randInt(r, 1, 8) }, () => randInt(r, 1, 9));
			const opt = optMakespan(p, m);
			expect(opt).toBeGreaterThanOrEqual(lowerBound(p, m));
			const ls = scheduleInOrder(p, m, inputOrder(p)).makespan;
			const lpt = scheduleInOrder(p, m, lptOrder(p)).makespan;
			expect(guaranteeOk(false, m, opt, ls)).toBe(true);
			expect(guaranteeOk(true, m, opt, lpt)).toBe(true);
			expect(ls).toBeGreaterThanOrEqual(opt);
		}
	});
	it('worked example numbers (Graham tight family, m = 3)', () => {
		const { m, p } = LPT_EXAMPLE;
		expect(lptOrder(p).map((i) => 'ABCDEFG'[i]).join(' ')).toBe('B E C G A D F');
		const s = scheduleInOrder(p, m, lptOrder(p));
		expect(s.makespan).toBe(11);
		expect(s.load).toEqual([11, 8, 8]);
		expect(s.machine.map((k) => k + 1)).toEqual([1, 1, 3, 2, 2, 1, 3]); // A..G
		expect(optMakespan(p, m)).toBe(9);
		expect(lowerBound(p, m)).toBe(9);
		expect(guarantee(true, m, 9)).toBe('11');
		// loads after the first six jobs: 8 8 8
		const six = scheduleInOrder(p.filter((_, i) => i !== 5), m, lptOrder(p.filter((_, i) => i !== 5)));
		expect(six.load).toEqual([8, 8, 8]);
	});
	it('list scheduling bad order numbers', () => {
		const { m, p } = LS_EXAMPLE;
		const s = scheduleInOrder(p, m, inputOrder(p));
		expect(s.makespan).toBe(5);
		expect(optMakespan(p, m)).toBe(3);
		expect(guarantee(false, m, 3)).toBe('5');
		expect(scheduleInOrder(p, m, lptOrder(p)).makespan).toBe(3);
	});
	it('figure steps point at the right moments', () => {
		const L = lptFigureSteps();
		const s = collect(lptDemo.run(LPT_EXAMPLE, 'en'));
		expect(L.total).toBe(9);
		expect(s[L.sorted].msg).toBe('sorted');
		expect((s[L.firstThree].state as TlFrame).items.length).toBe(3);
		expect((s[L.last].state as TlFrame).items.find((x) => x.mark === 'active')?.id).toBe('F');
		expect(s[L.done].msg).toBe('done.lpt');
		const S = lsFigureSteps();
		const t = collect(lsDemo.run(LS_EXAMPLE, 'en'));
		expect((t[S.units].state as TlFrame).items.length).toBe(6);
		expect(t[S.done].msg).toBe('done.ls');
	});
	it('rejects bad input', () => {
		expect(parseInst({ m: '0', p: '1 2' }).ok).toBe(false);
		expect(parseInst({ m: '2', p: '1 10' }).ok).toBe(false);
		expect(parseInst({ m: '2', p: '9 9 9 9' }).ok).toBe(false);
		expect(parseInst({ m: '2', p: '' }).ok).toBe(false);
		expect(parseInst({ m: '2', p: '3 4' })).toEqual({ ok: true, value: { m: 2, p: [3, 4] } });
	});
});

describe('MAX-SAT by conditional expectations', () => {
	it('worked example numbers', () => {
		const d = derandomize(SAT_EXAMPLE, 3);
		expect(d.start).toBe(3.5);
		expect(d.rows.map((r) => [r.eTrue, r.eFalse, r.pick])).toEqual([
			[3.5, 3.5, true],
			[3.5, 3.5, true],
			[3, 4, false],
		]);
		expect(d.x).toEqual([true, true, false]);
		expect(d.satisfied).toBe(4);
	});
	it('the expectation never drops, so the result satisfies at least 7/8 of 3-clauses', () => {
		const r = seeded(5);
		for (let k = 0; k < 300; k++) {
			const n = randInt(r, 3, 6);
			const clauses = Array.from({ length: randInt(r, 1, 12) }, () => {
				const vars = Array.from({ length: n }, (_, i) => i + 1).sort(() => r() - 0.5).slice(0, 3);
				return vars.map((v) => (r() < 0.5 ? v : -v));
			});
			const d = derandomize(clauses, n);
			expect(d.start).toBeCloseTo((clauses.length * 7) / 8, 12);
			let e = d.start;
			for (const row of d.rows) {
				expect(Math.max(row.eTrue, row.eFalse)).toBeGreaterThanOrEqual(e - 1e-12);
				expect((row.eTrue + row.eFalse) / 2).toBeCloseTo(e, 12);
				e = Math.max(row.eTrue, row.eFalse);
			}
			expect(d.satisfied).toBe(e);
			expect(8 * d.satisfied).toBeGreaterThanOrEqual(7 * clauses.length);
		}
		expect(expectation([[1, 2, 3]], 3, [undefined])).toBe(7 / 8);
	});
	it('all 8 sign patterns on 3 variables: exactly 7 can be satisfied', () => {
		const all = Array.from({ length: 8 }, (_, mask) => [mask & 1 ? 1 : -1, mask & 2 ? 2 : -2, mask & 4 ? 3 : -3]);
		expect(derandomize(all, 3).satisfied).toBe(7);
	});
});

import { describe, expect, it } from 'vitest';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { randInt, seeded } from '../kit/stepper/rng';
import { collect } from '../kit/types';
import { bruteMaxKept, EXAMPLE, keepNonnegPrefix, L, potionsDemo, potionSteps, SAMPLE, skipIfBreaks } from './potions';
import { CAPS_B, capsNumbers, chooseUnderCaps, LEMONADE, lemonade, lemonadeBrute, memoryAtLimits, prefixSumAddicts, scaleRows, TRAP, workedSteps } from './figures';

const count = (k: boolean[]) => k.filter(Boolean).length;

describe('Potions demo (keep_nonneg_prefix)', () => {
	it('passes the engine contract', () => checkDemoContract(expect, potionsDemo, { minSteps: 3, maxSteps: 40 }));
	it('every code line exists', () => {
		for (const v of Object.values(L)) expect(v).toBeGreaterThan(0);
	});
	it('keeps as many potions as the brute force', () => {
		const r = seeded(11);
		for (let k = 0; k < 500; k++) {
			const a = Array.from({ length: randInt(r, 1, 11) }, () => randInt(r, -6, 6));
			const ev = keepNonnegPrefix(a);
			expect(count(ev[ev.length - 1].kept)).toBe(bruteMaxKept(a));
			for (const e of ev) expect(e.health).toBeGreaterThanOrEqual(0);
		}
	});
});

describe('page numbers', () => {
	it('sample and worked example', () => {
		expect(count(keepNonnegPrefix(SAMPLE)[5].kept)).toBe(5);
		expect(bruteMaxKept(SAMPLE)).toBe(5);
		const ev = keepNonnegPrefix(EXAMPLE);
		expect(ev.map((e) => e.tentative)).toEqual([4, 0, 1, -2, 3, 0, -5]);
		expect(ev.map((e) => e.health)).toEqual([4, 0, 1, 2, 3, 0, 0]);
		expect(ev.map((e) => e.dropped)).toEqual([-1, -1, -1, 1, -1, -1, 6]);
		expect(count(ev[6].kept)).toBe(5);
		expect(bruteMaxKept(EXAMPLE)).toBe(5);
		const s = workedSteps();
		expect(s).toEqual({ total: 11, broke: 4, dropOld: 5, dropSelf: 9, done: 10 });
		expect(collect(potionSteps(EXAMPLE, 'en')).length).toBe(11);
	});
	it('counterexample 2 -2 -1 -1: naive 2, heap 3', () => {
		expect(count(skipIfBreaks(TRAP))).toBe(2);
		expect(count(keepNonnegPrefix(TRAP)[3].kept)).toBe(3);
		expect(bruteMaxKept(TRAP)).toBe(3);
	});
	it('caps (VODIVIDE edge 5): Vinh takes b = 2, 7, 3; Son gets 18', () => {
		const c = capsNumbers();
		expect(c.vinh).toEqual([false, false, false, true, true, true]);
		expect(c.vinhSum).toBe(12);
		expect(c.total).toBe(30);
		expect(c.son).toBe(18);
		expect(CAPS_B.length).toBe(6);
	});
	it('caps heap repair = cheapest set of the largest size (brute force)', () => {
		const r = seeded(5);
		for (let k = 0; k < 300; k++) {
			const n = randInt(r, 1, 9);
			const cost = Array.from({ length: n }, () => randInt(r, 0, 9));
			const capArr = Array.from({ length: n + 1 }, (_, p) => (k % 2 ? Math.floor(p / 2) : randInt(r, 0, p)));
			const ch = chooseUnderCaps(cost, (p) => capArr[p]);
			let best = { size: -1, cost: 0 };
			for (let m = 0; m < 1 << n; m++) {
				let c = 0;
				let s = 0;
				let ok = true;
				for (let i = 0; i < n && ok; i++) {
					if ((m >> i) & 1) (c++, (s += cost[i]));
					ok = c <= capArr[i + 1];
				}
				if (ok && (c > best.size || (c === best.size && s < best.cost))) best = { size: c, cost: s };
			}
			expect(count(ch)).toBe(best.size);
			expect(cost.reduce((s, x, i) => s + (ch[i] ? x : 0), 0)).toBe(best.cost);
		}
	});
	it('Lemonade Line sample: 3, and the sort matches every order', () => {
		const l = lemonade(LEMONADE);
		expect(l.sorted).toEqual([400, 7, 2, 2, 1]);
		expect(l.sizes).toEqual([0, 1, 2, 3, 3]);
		expect(l.answer).toBe(3);
		expect(lemonadeBrute(LEMONADE)).toBe(3);
		const r = seeded(9);
		for (let k = 0; k < 200; k++) {
			const w = Array.from({ length: randInt(r, 1, 6) }, () => randInt(r, 0, 6));
			expect(lemonade(w).answer).toBe(lemonadeBrute(w));
		}
	});
	it('Prefix Sum Addicts samples', () => {
		expect([prefixSumAddicts(5, [1, 2, 3, 4, 5]), prefixSumAddicts(7, [-6, -5, -3, 0]), prefixSumAddicts(3, [2, 3, 4]), prefixSumAddicts(3, [3, 4])]).toEqual([true, true, false, false]);
		expect(prefixSumAddicts(5, [6, 8, 10])).toBe(true);
		expect(prefixSumAddicts(5, [7, 9, 11])).toBe(false);
	});
	it('How Far It Scales and memory', () => {
		const rows = scaleRows();
		expect(rows[0].subsets).toBe(20971520);
		expect(rows[1].dp).toBe(4_000_000);
		expect(rows[2].dp).toBe(4e10);
		expect(rows[2].heap).toBe(3521928);
		const m = memoryAtLimits();
		expect(m.solutionHeap).toBe(1_600_000);
		expect(m.templateHeap).toBe(3_200_000);
		expect(m.flags).toBe(200_000);
		expect(m.maxHealth).toBe(2e14);
	});
});

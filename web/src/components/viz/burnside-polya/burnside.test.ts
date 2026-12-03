import { describe, expect, it } from 'vitest';
import { lineOf, missingMessages } from '../kit/stepper/code';
import { CODE, EXAMPLE, burnsideSteps, cyclesOf, gcd, messages, necklaceBrute, necklaces, parseInput, rotation } from './burnside';
import { collect } from '../kit/types';
import { bracelets, calcRows, divisorRows, fixedTable, grids, lyndon, notAGroup, overview, properNecklaces, scaleNumbers, stepIndex, steps, weighted } from './figures';

describe('burnside model', () => {
	it('matches the brute force', () => {
		for (let n = 1; n <= 7; n++)
			for (let m = 1; m <= 3; m++) {
				expect(necklaces({ n, m })).toBe(necklaceBrute({ n, m }));
				expect(bracelets(n, m).answer).toBe(necklaceBrute({ n, m }, true));
				expect(collect(burnsideSteps({ n, m })).at(-1)!.args?.answer).toBe(necklaceBrute({ n, m }));
			}
		for (let n = 1; n <= 12; n++) for (let r = 0; r < n; r++) expect(cyclesOf(rotation(n, r)).length).toBe(gcd(n, r));
	});
	it('steps, messages and code lines', () => {
		for (const input of [EXAMPLE, { n: 1, m: 1 }, { n: 8, m: 4 }, { n: 4, m: 3 }]) {
			const st = collect(burnsideSteps(input));
			expect(missingMessages(st, messages)).toEqual([]);
			expect(st.length).toBeLessThanOrEqual(80);
		}
		expect(Object.keys(messages.en).sort()).toEqual(Object.keys(messages.vi).sort());
		for (const needle of ['++cycles;', 'sum = (sum + mod_pow(m, c)) % MOD;', 'long long sum = 0;']) expect(lineOf(CODE, needle)).toBeGreaterThan(0);
		expect(parseInput('6 2')).toEqual({ n: 6, m: 2 });
		expect(parseInput('9 2')).toBeNull();
		expect(parseInput('3')).toBeNull();
	});
	it('worked example numbers', () => {
		const rows = calcRows();
		expect(rows.map((r) => r.cycles)).toEqual([6, 1, 2, 3, 2, 1]);
		expect(rows.map((r) => r.fix)).toEqual([64, 2, 4, 8, 4, 2]);
		expect(rows.map((r) => r.sum)).toEqual([64, 66, 70, 78, 82, 84]);
		expect(necklaces(EXAMPLE)).toBe(14);
		expect(divisorRows().map((r) => [r.d, r.phi, r.pow, r.term])).toEqual([
			[1, 1, 64, 64],
			[2, 1, 8, 8],
			[3, 2, 4, 8],
			[6, 2, 2, 4],
		]);
		const ix = stepIndex();
		expect([ix.fix0, ix.fix1, ix.fix2, ix.fix3, ix.last, ix.count]).toEqual([2, 4, 7, 11, 17, 18]);
		const st = steps();
		expect(st[ix.fix2].vars?.sum).toBe(70);
		expect(st[ix.fix3].vars?.sum).toBe(78);
	});
	it('sample and overview', () => {
		expect(necklaces({ n: 4, m: 3 })).toBe(24);
		const t = fixedTable(4);
		expect(t.orbs.length).toBe(6);
		expect(t.orbs.map((o) => o.length)).toEqual([1, 4, 4, 2, 4, 1]);
		expect(t.rowSums).toEqual([16, 2, 4, 2]);
		expect(t.colSums).toEqual([4, 4, 4, 4, 4, 4]);
		expect(overview('vi').state.cells.length).toBe(6);
	});
	it('going deeper numbers', () => {
		expect(bracelets(6, 2)).toEqual({ rot: 84, refl: 72, answer: 13 });
		expect(bracelets(5, 3).answer).toBe(necklaceBrute({ n: 5, m: 3 }, true));
		expect(bracelets(5, 3).answer).toBe(39);
		expect([1, 2, 3, 4].map((n) => grids(n).answer)).toEqual([2, 6, 140, 16456]);
		expect(grids(3)).toEqual({ c0: 9, c90: 3, c180: 5, answer: 140 });
		expect(weighted(6, 3)).toBe(4);
		expect(weighted(6, 2)).toBe(3);
		expect(lyndon(6, 2)).toBe(9);
		expect(properNecklaces(4, 3)).toBe(6);
		expect(properNecklaces(6, 3)).toBe(14);
		expect(notAGroup()).toEqual({ avg: 9, truth: 6 });
		const s = scaleNumbers();
		expect(s.divisors1e6).toBe(49);
		expect(s.mulsPerPow).toBe(40);
		expect(s.naive44).toBe(4);
	});
});

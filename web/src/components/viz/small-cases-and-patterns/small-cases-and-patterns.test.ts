import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { seeded, randInt } from '../kit/stepper/demo';
import { ANSWERS, CODE, EXAMPLE, L, differenceTable, guessDegree, guessSteps, messages, newtonValue } from './differences';
import {
	attackCounts,
	attackFormula,
	answerFormula,
	boxes,
	boxesPerAttackingPair,
	brutePairs,
	circleRegions,
	deletingDivisorsWins,
	dominoTilings,
	dominoTilingsH,
	threeSetsPossible,
	euler,
	isPrime,
	losingPositions,
	totalPairs,
	twoSetsPossible,
	wrongAttacks,
} from './knights';
import { boardFigure, boxFigure, checkFigure, overview, stepIndex, tableFigure, wrongBruteFigure } from './figures';

describe('difference-table visualizer', () => {
	it('the code panel is guess_degree of the template', () => {
		expect(CODE.split('\n')[0]).toBe('int guess_degree(const vector<long long> &f, size_t checks = 3) {');
		expect(CODE.trim().endsWith('}')).toBe(true);
		expect(Object.values(L).every((x) => x > 0)).toBe(true);
	});

	it('every message exists in both languages, on many inputs', () => {
		const rnd = seeded(7);
		for (let t = 0; t < 300; t++) {
			const m = randInt(rnd, 1, 8);
			const f = Array.from({ length: m }, () => randInt(rnd, -20, 20));
			const steps = collect(guessSteps(f));
			expect(missingMessages(steps, messages)).toEqual([]);
			const last = steps.at(-1)!;
			const d = guessDegree(f);
			expect(last.msg).toBe(d >= 0 ? 'constant' : 'none');
			if (d >= 0) expect(last.vars!.d).toBe(d);
			expect(steps.length).toBeLessThanOrEqual(80);
		}
	});

	it('guessDegree mirrors the template on polynomials and non-polynomials', () => {
		const rnd = seeded(3);
		for (let t = 0; t < 300; t++) {
			const d = randInt(rnd, 0, 4);
			const coef = Array.from({ length: d + 1 }, () => randInt(rnd, -5, 5));
			if (coef[d] === 0) coef[d] = 3;
			const f = Array.from({ length: d + 3 + randInt(rnd, 0, 2) }, (_, i) => coef.reduce((s, c, j) => s + c * (i + 1) ** j, 0));
			expect(guessDegree(f)).toBe(d);
			const rows = differenceTable(f);
			expect(newtonValue(rows, d, 20)).toBe(coef.reduce((s, c, j) => s + c * 20 ** j, 0));
		}
		expect(guessDegree([1, 2, 4, 8, 16, 32, 64])).toBe(-1);
		expect(guessDegree([1, 2, 4, 8, 16, 31])).toBe(-1);
		expect(guessDegree([1, 2, 4, 8, 16, 31, 57])).toBe(4);
		expect(guessDegree([0, 6, 28])).toBe(-1);
		expect(guessDegree([0, 6, 28], 1)).toBe(2);
		expect(newtonValue(differenceTable([0, 6, 28]), 2, 4)).toBe(66);
		expect(newtonValue(differenceTable([0, 6, 28]), 2, 5)).toBe(120);
	});

	it('worked example and guided exercise numbers', () => {
		const ix = stepIndex();
		expect(ix).toEqual({ total: 17, row1: 9, constant: 16 });
		expect(differenceTable(EXAMPLE)[1]).toEqual([0, 8, 16, 24, 32, 40, 48]);
		expect(differenceTable(EXAMPLE)[2]).toEqual([8, 8, 8, 8, 8, 8]);
		expect(guessDegree(EXAMPLE)).toBe(2);
		expect(newtonValue(differenceTable(EXAMPLE), 2, 9)).toBe(224);
		// Exercise: the CSES sample output.
		const rows = differenceTable(ANSWERS);
		expect(rows[1]).toEqual([6, 22, 68, 156, 298, 506, 792]);
		expect(rows[2]).toEqual([16, 46, 88, 142, 208, 286]);
		expect(rows[3]).toEqual([30, 42, 54, 66, 78]);
		expect(rows[4]).toEqual([12, 12, 12, 12]);
		expect(guessDegree(ANSWERS)).toBe(4);
		expect(collect(guessSteps(ANSWERS)).length).toBe(28);
		expect(newtonValue(rows, 4, 9)).toBe(3016);
		// Exercise: squares and powers of two.
		expect(guessDegree([1, 4, 9, 16, 25, 36])).toBe(2);
		expect(differenceTable([1, 4, 9, 16, 25, 36])[2]).toEqual([2, 2, 2, 2]);
		const pow = collect(guessSteps([1, 2, 4, 8, 16, 32, 64]));
		expect(pow.at(-1)!.msg).toBe('none');
		expect(pow.at(-1)!.vars!.d).toBe(5);
	});
});

describe('Two Knights model', () => {
	it('brute force = sample, formula on k = 1..12, the split and the attack counts', () => {
		const f = Array.from({ length: 8 }, (_, i) => brutePairs(i + 1)[0]);
		expect(f).toEqual(ANSWERS);
		expect(Array.from({ length: 8 }, (_, i) => brutePairs(i + 1)[1])).toEqual(EXAMPLE);
		for (let k = 1; k <= 12; k++) {
			const [safe, att] = brutePairs(k);
			expect(att).toBe(attackFormula(k));
			expect(safe).toBe(answerFormula(k));
			expect(safe + att).toBe(totalPairs(k));
			expect(attackCounts(k).flat().reduce((s, x) => s + x, 0)).toBe(2 * att);
		}
		expect([9, 10, 11, 12].map((k) => brutePairs(k)[1])).toEqual([224, 288, 360, 440]);
		expect([9, 10, 11, 12].map((k) => brutePairs(k)[0])).toEqual([3016, 4662, 6900, 9856]);
		expect(attackCounts(3)).toEqual([[2, 2, 2], [2, 0, 2], [2, 2, 2]]);
		expect(attackCounts(4)).toEqual([[2, 3, 3, 2], [3, 4, 4, 3], [3, 4, 4, 3], [2, 3, 3, 2]]);
		expect(totalPairs(8)).toBe(2016);
	});

	it('the bijection: every attacking pair lies in exactly one box; (k-1)(k-2) boxes of each shape', () => {
		for (let k = 1; k <= 9; k++) {
			const per = boxesPerAttackingPair(k);
			expect(per.every((c) => c === 1)).toBe(true);
			expect(per.length).toBe(brutePairs(k)[1]);
			expect(boxes(k, 2, 3).length).toBe(Math.max(0, (k - 1) * (k - 2)));
			expect(boxes(k, 3, 2).length).toBe(Math.max(0, (k - 1) * (k - 2)));
		}
	});

	it('Wrong Reasoning numbers', () => {
		// 1: n^2 + n + 41
		for (let n = 0; n < 40; n++) expect(isPrime(euler(n))).toBe(true);
		expect(euler(40)).toBe(1681);
		expect(isPrime(1681)).toBe(false);
		// 3: the |dr| + |dc| = 3 brute force
		expect(brutePairs(3, wrongAttacks)[1]).toBe(8);
		expect(brutePairs(4, wrongAttacks)[1]).toBe(32);
		expect(totalPairs(4) - brutePairs(4, wrongAttacks)[1]).toBe(88);
		// 4: overflow of k^2 (k^2 - 1) in int
		const fits = (k: number) => k * k * (k * k - 1) <= 2 ** 31 - 1;
		expect(fits(215)).toBe(true);
		expect(fits(216)).toBe(false);
		expect(answerFormula(10000)).toBe(4999999550119992);
	});

	it('figures', () => {
		const ov = overview('en');
		expect(ov.second).toEqual([8, 8, 8, 8, 8, 8]);
		expect(boardFigure('en').sum).toBe(48);
		expect(boxFigure('en').nBoxes).toBe(12);
		const w = wrongBruteFigure('vi');
		expect([w.wrong, w.right]).toEqual([32, 24]);
		expect(checkFigure('en').rows[1]).toEqual([224, 288, 360, 440]);
		expect(tableFigure('vi').matrix.rows[2]).toEqual(EXAMPLE);
	});
});

describe('Going Deeper models', () => {
	it('circle regions, game {1, 3, 4}, Two Sets, tilings, Deleting Divisors', () => {
		expect(Array.from({ length: 12 }, (_, i) => circleRegions(i + 1))).toEqual([1, 2, 4, 8, 16, 31, 57, 99, 163, 256, 386, 562]);
		expect(losingPositions([1, 3, 4], 30)).toEqual([0, 2, 7, 9, 14, 16, 21, 23, 28]);
		for (let n = 1; n <= 24; n++) expect(twoSetsPossible(n)).toBe(n % 4 === 0 || n % 4 === 3);
		expect(Array.from({ length: 8 }, (_, i) => dominoTilings(i + 1))).toEqual([1, 2, 3, 5, 8, 13, 21, 34]);
		const win = deletingDivisorsWins(64);
		const losing = [];
		for (let n = 1; n <= 64; n++) if (!win[n]) losing.push(n);
		expect(losing.filter((n) => n % 2 === 0)).toEqual([2, 8, 32]);
		expect(losing.filter((n) => n % 2 === 1).length).toBe(32);
	});

	it('Check Yourself numbers', () => {
		const sq = Array.from({ length: 8 }, (_, i) => ((i + 1) * (i + 2) * (2 * i + 3)) / 6);
		expect(guessDegree(sq.slice(0, 7))).toBe(3);
		expect(newtonValue(differenceTable(sq.slice(0, 7)), 3, 8)).toBe(204);
		expect(sq[7]).toBe(204);
		// checks = 2 accepts 1 2 4 7 as a quadratic and predicts 11; F(n+2) - 1 gives 12.
		expect(guessDegree([1, 2, 4, 7], 2)).toBe(2);
		expect(guessDegree([1, 2, 4, 7])).toBe(-1);
		expect(newtonValue(differenceTable([1, 2, 4, 7]), 2, 5)).toBe(11);
		const fib = [1, 1];
		while (fib.length < 12) fib.push(fib[fib.length - 1] + fib[fib.length - 2]);
		expect(Array.from({ length: 7 }, (_, i) => fib[i + 2] - 1)).toEqual([1, 2, 4, 7, 12, 20, 33]);
		// 3 x n domino tilings
		const t3 = Array.from({ length: 8 }, (_, i) => dominoTilingsH(3, i + 1));
		expect(t3).toEqual([0, 3, 0, 11, 0, 41, 0, 153]);
		expect(dominoTilingsH(2, 6)).toBe(dominoTilings(6));
		// three sets of equal sum
		for (let n = 1; n <= 20; n++) expect(threeSetsPossible(n)).toBe(n >= 5 && ((n * (n + 1)) / 2) % 3 === 0);
		// Catalan
		expect(guessDegree([1, 1, 2, 5, 14, 42, 132])).toBe(-1);
	});
});

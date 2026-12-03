import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { seeded, randInt } from '../kit/stepper/rng';
import { collect } from '../kit/types';
import {
	bandMatrix,
	COUNTER,
	dncMinima,
	dncSteps,
	EX,
	EXAMPLE,
	EXAMPLE_MINIMA,
	isTotallyMonotone,
	messages,
	minPlusBrute,
	minPlusProduct,
	mongeViolation,
	parseShops,
	randomMonge,
	randomShops,
	SAMPLE,
	scanMinima,
	shopMatrix,
	smawkMinima,
	smawkSteps,
} from './monge';
import { counter, dncFigSteps, mongeTest, overview, scaleRows, smawkFigSteps, stepIndex } from './figures';

describe('monge / smawk model', () => {
	it('worked example numbers (page: matrix, minima, 2 x 2 test, comparison counts)', () => {
		expect(EXAMPLE).toEqual([
			[10, 2, 11, 29, 49, 64, 80, 87],
			[26, 10, 3, 5, 17, 24, 32, 31],
			[46, 26, 11, 5, 13, 16, 20, 15],
			[59, 37, 18, 8, 14, 15, 17, 10],
			[74, 50, 27, 13, 17, 16, 16, 7],
		]);
		expect(mongeViolation(EXAMPLE)).toBeNull();
		expect(scanMinima(EXAMPLE)).toEqual(EXAMPLE_MINIMA);
		expect(EXAMPLE_MINIMA.map((c, i) => EXAMPLE[i][c])).toEqual([2, 3, 5, 8, 7]);
		expect(dncMinima(EXAMPLE)).toEqual({ pos: EXAMPLE_MINIMA, comparisons: 20 });
		expect(smawkMinima(EXAMPLE)).toEqual({ pos: EXAMPLE_MINIMA, comparisons: 17 });
		expect(5 * 7).toBe(35);
		expect(mongeTest('en').caption).toContain('3 + 5 = 8 ≤ purple anti-diagonal 5 + 11 = 16');
	});
	it('the sample (Library Checker) and its band matrix', () => {
		expect(minPlusBrute(SAMPLE.a, SAMPLE.b)).toEqual(SAMPLE.c);
		const M = bandMatrix(SAMPLE.a, SAMPLE.b);
		expect(M.map((r) => r.map((v) => (v === null ? '.' : v)).join(' '))).toEqual([
			'8 . . . .',
			'6 4 . . .',
			'5 2 6 . .',
			'8 1 4 6 .',
			'. 4 3 4 5',
			'. . 6 3 3',
			'. . . 6 2',
			'. . . . 5',
		]);
		expect(overview('en').state.path).toEqual([[0, 0], [1, 1], [2, 1], [3, 1], [4, 2], [5, 3], [6, 4], [7, 4]]);
	});
	it('counterexample: not Monge, D&C wrong on row 0', () => {
		expect(mongeViolation(COUNTER)).not.toBeNull();
		expect(scanMinima(COUNTER)).toEqual([2, 0, 2]);
		expect(dncMinima(COUNTER).pos).toEqual([0, 0, 2]);
		expect(counter('en').caption).toContain('5 + 4 = 9 > 1 + 1 = 2');
	});
	it('SMAWK and D&C = scan on random Monge and totally monotone matrices; Monge implies TM', () => {
		const rnd = seeded(11);
		for (let t = 0; t < 500; t++) {
			const H = randInt(rnd, 1, 9);
			const W = randInt(rnd, 1, 9);
			const A = randomMonge(rnd, H, W, t % 2 ? 2 : 20);
			expect(mongeViolation(A)).toBeNull();
			expect(isTotallyMonotone(A)).toBe(true);
			const want = scanMinima(A);
			for (let i = 1; i < H; i++) expect(want[i]).toBeGreaterThanOrEqual(want[i - 1]);
			expect(dncMinima(A).pos).toEqual(want);
			expect(smawkMinima(A).pos).toEqual(want);
			expect(smawkMinima(A).comparisons).toBeLessThanOrEqual(2 * W + 4 * H + 4);
		}
	});
	it('(min,+) product of Monge matrices is Monge; convex x sorted shops are Monge', () => {
		const rnd = seeded(5);
		for (let t = 0; t < 200; t++) {
			const n = randInt(rnd, 1, 6);
			const A = randomMonge(rnd, randInt(rnd, 1, 6), n);
			const B = randomMonge(rnd, n, randInt(rnd, 1, 6));
			expect(mongeViolation(minPlusProduct(A, B))).toBeNull();
			const s = randomShops(rnd);
			expect(mongeViolation(shopMatrix(s.x, s.y, s.c))).toBeNull();
		}
	});
	it('generators: same answers as the models, all messages exist, readable size', () => {
		for (const A of [EXAMPLE, COUNTER, randomMonge(seeded(3), 6, 8)]) {
			const S = collect(smawkSteps(A));
			const D = collect(dncSteps(A));
			expect(missingMessages(S, messages)).toEqual([]);
			expect(missingMessages(D, messages)).toEqual([]);
			expect(S.length).toBeLessThanOrEqual(80);
			expect(S.at(-1)!.args!.pos).toBe(smawkMinima(A).pos.join(', '));
			expect(D.at(-1)!.args!.pos).toBe(dncMinima(A).pos.join(', '));
			expect(S.at(-1)!.args!.cmp).toBe(smawkMinima(A).comparisons);
			expect(D.at(-1)!.args!.cmp).toBe(dncMinima(A).comparisons);
		}
	});
	it('step figures exist and show what the text says', () => {
		const S = smawkFigSteps();
		const D = dncFigSteps();
		const F = stepIndex(S, D);
		for (const v of Object.values(F)) expect(v).toBeGreaterThanOrEqual(0);
		expect(D[F.dncFirst].args).toMatchObject({ mid: 2, b: 3, lo: 0, hi: 7 });
		expect(D[F.dncRow3].args).toMatchObject({ mid: 3, b: 3, lo: 3, hi: 7 });
		expect(S[F.pop0].args).toMatchObject({ r: 0, c: 1, t: 0, vc: 2, vt: 10 });
		expect(S[F.discard6].args).toMatchObject({ c: 6, n: 5, r: 4, t: 5 });
		expect(S[F.push7].vars!.stack).toBe('1, 2, 3, 7');
		expect(S[F.receive0].args!.known).toBe('1→2, 3→3');
		expect(S.filter((s) => s.msg === 'pop' && s.vars?.depth === 0).map((s) => [s.args!.r, s.args!.t, s.args!.c])).toEqual([
			[0, 0, 1],
			[4, 5, 7],
			[3, 4, 7],
		]);
		expect(S.filter((s) => s.msg === 'recurse').map((s) => [s.args!.odd, s.args!.stack])).toEqual([
			['1, 3', '1, 2, 3, 7'],
			['3', '2, 3'],
		]);
	});
	it('scale table and parser', () => {
		expect(scaleRows().at(-1)).toEqual({ n: 524288, brute: 274877906944, dnc: 524288 * 20 + 1048575, smawk: 2 * (1048575 + 524288) });
		expect(parseShops(`${EX.x.join(' ')} | ${EX.y.join(' ')} | ${EX.c.join(' ')}`)).toEqual(EX);
		expect(parseShops('3 1 | 0 | 5')).toBeNull();
		expect(parseShops('1 | 0 1 | 5')).toBeNull();
	});

	it('guided exercise answers and page counts', () => {
		const S = smawkFigSteps();
		expect(S.filter((s) => (s.msg === 'pop' || s.msg === 'keep') && s.vars?.depth === 0).length).toBe(9);
		const c2 = [...EX.c];
		c2[7] = 30;
		const A2 = shopMatrix(EX.x, EX.y, c2);
		expect(scanMinima(A2)).toEqual([1, 2, 3, 3, 3]);
		expect(A2[4].slice(3)).toEqual([13, 17, 16, 16, 31]);
		const S2 = collect(smawkSteps(A2));
		expect(S2.some((s) => s.msg === 'discard' && s.vars?.depth === 0 && s.vars?.c === 7)).toBe(true);
		const A4 = shopMatrix([0, 9], [0, 9], [0, 0]);
		expect(scanMinima(A4)).toEqual([0, 1]);
		expect(collect(smawkSteps(A4)).find((s) => s.msg === 'recurse')!.args!.stack).toBe('0, 1');
		const A5 = shopMatrix([9, 0], [0, 9], [0, 0]);
		expect(A5).toEqual([[81, 0], [0, 81]]);
		expect(scanMinima(A5)).toEqual([1, 0]);
		expect(dncFigSteps().find((s) => s.msg === 'dfound')!.vars).toMatchObject({ mid: 2, best: 3 });
		expect(dncFigSteps().filter((s) => s.msg.startsWith('dscan') && s.vars?.mid === 2).length).toBe(7);
		expect(smawkMinima(COUNTER).pos).toEqual([2, 2, 2]);
	});
});

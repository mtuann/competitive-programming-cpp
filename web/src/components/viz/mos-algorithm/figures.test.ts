import { describe, expect, it } from 'vitest';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import { missingMessages } from '../kit/stepper/code';
import { seeded } from '../kit/stepper/rng';
import { brutePower, L, moDemo, moOrder, movesFor } from './model';
import { EXAMPLE, frames, resultOf, runMo } from './figures';

describe("Mo's algorithm visualizer model", () => {
	it('engine contract', () => {
		checkDemoContract(expect, moDemo, { minSteps: 6, maxSteps: 120 });
		checkErrors(expect, moDemo, [
			{ a: '1', qs: '0 0' },
			{ a: '1 2 0', qs: '0 0' },
			{ a: '1 2 10', qs: '0 0' },
			{ a: '1 2 3 4 5 6 7 8 9 1 2 3 4', qs: '0 0' },
			{ a: '1 2 3', qs: '' },
			{ a: '1 2 3', qs: '2 1' },
			{ a: '1 2 3', qs: '0 3' },
			{ a: '1 2 3', qs: '0 1; 0 1; 0 1; 0 1; 0 1; 0 1; 0 1' },
			{ a: '1 2 3', qs: 'x y' },
		]);
		expect(missingMessages(runMo(), moDemo.messages)).toEqual([]);
	});

	it('code panel lines exist', () => {
		for (const [k, v] of Object.entries(L)) expect(v, k).toBeGreaterThan(0);
	});

	it('answers agree with a brute force; the window and counts stay exact', () => {
		const rnd = seeded(7);
		for (let round = 0; round < 500; round += 1) {
			const input = moDemo.random(rnd);
			const res = resultOf(input);
			expect(res.answers, JSON.stringify(input)).toEqual(brutePower(input));
			expect(res.moves).toBe(movesFor(input.qs, res.order));
			for (const s of runMo(input)) {
				for (const c of s.state.counts) expect(Number(String(c.sub).split('= ')[1])).toBeGreaterThan(0);
			}
		}
	});

	it('the numbers printed on the page', () => {
		const f = frames();
		const st = runMo();
		const res = resultOf();
		expect(res.block).toBe(3);
		expect(res.order).toEqual([5, 3, 1, 0, 2, 4]);
		expect(res.answers).toEqual([20, 20, 12, 8, 4, 6]);
		expect(res.moves).toBe(18);
		expect(res.inputMoves).toBe(movesFor(EXAMPLE.qs, [0, 1, 2, 3, 4, 5]));
		expect(res.inputMoves).toBe(37);
		expect(st[f.sorted].args).toMatchObject({ moMoves: 18, inMoves: 37 });
		expect(st[f.first].args).toMatchObject({ i: 5, p: 6 });
		expect(st[f.second].args).toMatchObject({ i: 3, p: 8 });
		expect(st[f.third].args).toMatchObject({ i: 1, p: 20 });
		expect(st[f.fourth].args).toMatchObject({ i: 0, p: 20 });
		expect(st[f.block1].args).toMatchObject({ i: 2, p: 12 });
		expect(st[f.done].state.stats.find((x) => x.label === 'moves')!.value).toBe(18);
		expect(moOrder(EXAMPLE)).toEqual(res.order);
		expect(f.count).toBe(33);
	});
});

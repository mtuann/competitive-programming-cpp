import { describe, expect, test } from 'vitest';
import { collect } from '../kit/types';
import { seeded, randInt } from '../kit/stepper/rng';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import { backwardSearch, bwtLfDemo, bwtMatrixDemo, bwtModel, bwtSearchDemo, inverseWalk, LF_LINES, MATRIX_LINES, moveToFront, SEARCH_LINES } from './bwt';
import { compression, lfSteps, matrixSteps, scale, searchSteps } from './figures';

const naiveCount = (s: string, p: string) => {
	let c = 0;
	for (let i = 0; i + p.length <= s.length; i += 1) if (s.slice(i, i + p.length) === p) c += 1;
	return c;
};

describe('BWT demos', () => {
	test('engine contracts', () => {
		checkDemoContract(expect, bwtMatrixDemo, { minSteps: 4, maxSteps: 20 });
		checkDemoContract(expect, bwtLfDemo, { minSteps: 3, maxSteps: 20 });
		checkDemoContract(expect, bwtSearchDemo, { minSteps: 2, maxSteps: 10 });
		checkErrors(expect, bwtMatrixDemo, [{ s: '' }, { s: 'abcdefghijk' }, { s: 'ab1' }]);
		checkErrors(expect, bwtLfDemo, [{ L: 'abc' }, { L: 'a$$b' }, { L: '$' }, { L: 'ba$' }, { L: 'a$b' }]);
		checkErrors(expect, bwtSearchDemo, [{ s: '', p: 'a' }, { s: 'abc', p: '' }, { s: 'abc', p: 'abcdefg' }]);
	});
	test('code lines are found', () => {
		for (const tab of [MATRIX_LINES, LF_LINES, SEARCH_LINES]) for (const [k, v] of Object.entries(tab)) expect(v, k).toBeGreaterThan(0);
	});
	test('model vs definitions on random texts', () => {
		const rnd = seeded(2103);
		for (let round = 0; round < 500; round += 1) {
			const alpha = randInt(rnd, 1, 3);
			const s = Array.from({ length: randInt(rnd, 1, 10) }, () => String.fromCharCode(97 + randInt(rnd, 0, alpha - 1))).join('');
			const m = bwtModel(s);
			expect(inverseWalk(m.L)?.text).toBe(s);
			const p = Array.from({ length: randInt(rnd, 1, 3) }, () => String.fromCharCode(97 + randInt(rnd, 0, alpha))).join('');
			const r = backwardSearch(s, p);
			expect(r.count).toBe(naiveCount(s, p));
			expect(collect(bwtSearchDemo.run({ s, p }, 'en')).at(-1)?.msg).toBe('search.done');
			expect(collect(bwtLfDemo.run({ L: m.L }, 'vi')).at(-1)?.args?.text).toBe(s);
		}
		// a string with one $ that is not a BWT: LF splits into two cycles
		expect(inverseWalk('ba$')).toBeNull();
	});
	test('worked example numbers', () => {
		const m = bwtModel('aybabtu');
		expect(m.sa).toEqual([7, 3, 0, 2, 4, 5, 6, 1]);
		expect(m.L).toBe('ub$yabta');
		expect(m.F).toBe('$aabbtuy');
		expect(m.C).toEqual({ $: 0, a: 1, b: 3, t: 5, u: 6, y: 7 });
		const r = backwardSearch('aybabtu', 'bab');
		expect(r.trace.map((x) => [x.c, x.occLo, x.occHi, x.lo, x.hi])).toEqual([
			['b', 0, 2, 3, 5],
			['a', 0, 1, 1, 2],
			['b', 0, 1, 3, 4],
		]);
		expect(r.positions).toEqual([2]);
		expect(backwardSearch('aybabtu', 'a').count).toBe(2);
		expect(backwardSearch('aybabtu', 'abc').count).toBe(0);
		expect(backwardSearch('banana', 'ana')).toMatchObject({ lo: 2, hi: 4, positions: [1, 3] });
		const inv = inverseWalk('ub$yabta')!;
		expect(inv.walk.map((w) => [w.row, w.c, w.rank, w.to])).toEqual([
			[0, 'u', 0, 6],
			[6, 't', 0, 5],
			[5, 'b', 1, 4],
			[4, 'a', 0, 1],
			[1, 'b', 0, 3],
			[3, 'y', 0, 7],
			[7, 'a', 1, 2],
		]);
		const ms = matrixSteps();
		const s = collect(bwtMatrixDemo.run({ s: 'aybabtu' }, 'en'));
		expect(s[ms.wrap].args).toMatchObject({ i: 2, sa: 0, prev: 7, c: '$' });
		expect(s[ms.row4].args).toMatchObject({ i: 4, sa: 4, prev: 3, c: 'a' });
		expect(ms.count).toBe(11);
		const ls = lfSteps();
		const l = collect(bwtLfDemo.run({ L: 'ub$yabta' }, 'en'));
		expect(l[ls.mid].args).toMatchObject({ k: 3, row: 4, c: 'a', to: 1, sofar: '···abtu' });
		expect(ls.count).toBe(9);
		const ss = searchSteps();
		expect(ss.count).toBe(5);
		const q = collect(bwtSearchDemo.run({ s: 'aybabtu', p: 'bab' }, 'en'));
		expect(q[ss.done].args).toMatchObject({ cnt: 1, pos: '2' });
		expect(q[ss.a].args).toMatchObject({ plo: 3, phi: 5, olo: 0, ohi: 1, lo: 1, hi: 2 });
	});
	test('compression and scale numbers', () => {
		expect(compression()).toEqual([
			{ s: 'banana', L: 'annb$aa', runs: 5, len: 7, mtf: moveToFront('annb$aa') },
			{ s: 'abracadabra', L: 'ard$rcaaaabb', runs: 8, len: 12, mtf: [1, 5, 5, 3, 2, 5, 4, 0, 0, 0, 5, 0] },
			{ s: 'mississippi', L: 'ipssm$pissii', runs: 9, len: 12, mtf: moveToFront('ipssm$pissii') },
		]);
		expect(moveToFront('annb$aa')).toEqual([1, 3, 0, 3, 3, 3, 0]);
		const c = scale();
		expect(c.occBytes).toBe(337608);
		expect(c.fullBytes).toBe(10800216);
		expect(c.searchWorst).toBe(3.2e7);
		expect(c.saBytes).toBe(400004);
		expect(c.sampleBytes).toBe(3126 * 4 + 1563 * 8 + 1564 * 4);
		expect(c.sortLevels).toBe(17);
	});
});

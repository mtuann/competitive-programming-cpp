import { describe, expect, it } from 'vitest';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import { seeded } from '../kit/stepper/rng';
import { L, itDemo, splitmix } from './itree';
import { COUNTER_Q, EXAMPLE, EXERCISES, anyOverlapClrs, bruteAll, buildTreap, firstOverlap, frames, neighbors, preorder, runIt } from './figures';

describe('interval tree visualizer model', () => {
	it('engine contract', () => {
		checkDemoContract(expect, itDemo, { minSteps: 6, maxSteps: 120 });
		checkErrors(expect, itDemo, [
			{ ivs: '', q: '1-2' },
			{ ivs: '3-3', q: '1-2' },
			{ ivs: '4-2', q: '1-2' },
			{ ivs: '1-100', q: '1-2' },
			{ ivs: '1-2 1-2', q: '1-2' },
			{ ivs: '1-2 1-3 1-4 1-5 1-6 1-7 1-8 1-9 1-10 1-11 1-12', q: '1-2' },
			{ ivs: 'a', q: '1-2' },
			{ ivs: '1-2', q: '' },
			{ ivs: '1-2', q: '5-5' },
			{ ivs: '1-2', q: '1-2 3-4' },
		]);
	});

	it('code panel lines exist in the template', () => {
		for (const [k, v] of Object.entries(L)) expect(v, k).toBeGreaterThan(0);
	});

	it('priorities are the template splitmix64 sequence', () => {
		// the first outputs of splitmix64 from state 0 (the reference values of the generator)
		expect(splitmix(2).map((x) => x.toString(16))).toEqual(['e220a8397b1dcdaf', '6e789e6aa1b965f4']);
	});

	it('builds the same tree as the C++ template', () => {
		// printed by a C++ probe that includes interval-tree-overlap-treap.cpp and inserts EXAMPLE in order
		expect(preorder(buildTreap(EXAMPLE.ivs)).replace(/\s+/g, ' ')).toBe(
			'2,6/20 1,3/3 . . 5,10/20 3,18/18 . . 11,14/20 8,12/12 . . 17,19/20 15,20/20 . . .',
		);
		const res = runIt().at(-1)!.state.result!;
		expect(res.height).toBe(5);
		expect(res.rotations).toBe(6);
	});

	it('agrees with a brute force on random inputs, and the walk is one path', () => {
		const rnd = seeded(7);
		for (let round = 0; round < 500; round += 1) {
			const input = itDemo.random(rnd);
			const st = runIt(input);
			const res = st.at(-1)!.state.result!;
			const all = bruteAll(input.ivs, input.q);
			expect(res.inorder).toEqual([...input.ivs].sort((a, b) => a.l - b.l || a.r - b.r));
			expect(res.all, JSON.stringify(input)).toEqual(all);
			expect(res.first).toEqual(all[0] ?? null);
			const root = buildTreap(input.ivs);
			const f = firstOverlap(root, input.q);
			expect(f.hit).toEqual(all[0] ?? null);
			expect(f.looked).toBe(res.visitedFirst);
			expect(res.visitedFirst).toBeLessThanOrEqual(res.height);
			// the textbook search finds an overlap exactly when one exists
			expect(anyOverlapClrs(root, input.q) !== null).toBe(all.length > 0);
		}
	});

	it('the worked example prints these numbers', () => {
		const f = frames();
		const st = runIt();
		expect(st[f.rotate].args).toMatchObject({ iv: '[2, 6)', p: '[5, 10)', pm: 12, im: 12 });
		expect(st[f.skipLeft].args).toMatchObject({ iv: '[2, 6)', m: 3 });
		expect(st[f.goRight].args).toMatchObject({ iv: '[2, 6)', r: 6 });
		expect(st[f.goLeft].args).toMatchObject({ iv: '[5, 10)', m: 18 });
		expect(st[f.found].args).toMatchObject({ iv: '[3, 18)' });
		expect(st[f.found + 1].args).toMatchObject({ k: 3, n: 8 });
		expect(st[f.repPrune].args).toMatchObject({ iv: '[8, 12)', m: 12 });
		expect(st[f.repStop].args).toMatchObject({ iv: '[15, 20)' });
		expect(st[f.last].args).toMatchObject({ k: 1, all: '[3, 18)', v: 8 });
		// a std::set ordered by l sees only [11, 14) and [15, 20), neither overlaps [14, 15)
		expect(neighbors(EXAMPLE.ivs, EXAMPLE.q)).toEqual([
			{ l: 11, r: 14 },
			{ l: 15, r: 20 },
		]);
		expect(bruteAll(EXAMPLE.ivs, EXAMPLE.q)).toEqual([{ l: 3, r: 18 }]);
	});

	it('counterexample: the textbook search returns an overlap, not the first one', () => {
		const root = buildTreap(EXAMPLE.ivs);
		expect(anyOverlapClrs(root, COUNTER_Q)).toEqual({ l: 5, r: 10 });
		expect(firstOverlap(root, COUNTER_Q).hit).toEqual({ l: 3, r: 18 });
		expect(bruteAll(EXAMPLE.ivs, COUNTER_Q)).toEqual([
			{ l: 3, r: 18 },
			{ l: 5, r: 10 },
			{ l: 8, r: 12 },
		]);
	});

	it('guided-exercise answers', () => {
		const root = buildTreap(EXAMPLE.ivs);
		const got = EXERCISES.map((q) => firstOverlap(root, q));
		expect(got).toEqual([
			{ hit: { l: 1, r: 3 }, looked: 2 },
			{ hit: null, looked: 2 },
			{ hit: { l: 15, r: 20 }, looked: 5 },
			{ hit: null, looked: 4 },
			{ hit: { l: 3, r: 18 }, looked: 3 },
		]);
		expect(bruteAll(EXAMPLE.ivs, EXERCISES[4])).toEqual([
			{ l: 3, r: 18 },
			{ l: 11, r: 14 },
		]);
		const msgs = runIt({ ivs: EXAMPLE.ivs, q: EXERCISES[1] }).map((s) => s.msg);
		expect(msgs).toContain('tooLate');
		expect(msgs).not.toContain('none');
		const msgs3 = runIt({ ivs: EXAMPLE.ivs, q: EXERCISES[3] }).map((s) => s.msg);
		expect(msgs3).toContain('none');
	});
});

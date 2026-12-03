import { describe, expect, test } from 'vitest';
import { collect } from '../kit/types';
import { seeded, randInt } from '../kit/stepper/rng';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import { BitTrie, btxDemo, bruteMaxXor, EXAMPLE, LINES, parseBtx } from './demo';
import { nodeBound, nodesDistinct, overviewStep, OVERVIEW, scaleRows, subarrayMemory, vasiliyMemory, workedSteps } from './figures';

describe('binary trie demo', () => {
	test('engine contract', () => {
		checkDemoContract(expect, btxDemo, { minSteps: 8, maxSteps: 80 });
		checkErrors(expect, btxDemo, [
			{ bits: '5', ops: '+1' },
			{ bits: '3', ops: '' },
			{ bits: '3', ops: '+8' },
			{ bits: '3', ops: '*1' },
			{ bits: '2', ops: '+1 +1 +1 +1 +1 +1 +1 +1 +1 +1 +1' },
		]);
	});
	test('every code line is found', () => {
		for (const [k, v] of Object.entries(LINES)) expect(v, k).toBeGreaterThan(0);
	});
	test('model vs brute force on random operations', () => {
		const rnd = seeded(3);
		for (let round = 0; round < 400; round += 1) {
			const bits = randInt(rnd, 1, 6);
			const t = new BitTrie(bits);
			const set: number[] = [];
			let inserts = 0;
			for (let k = 0; k < 30; k += 1) {
				const x = randInt(rnd, 0, (1 << bits) - 1);
				const r = rnd();
				if (r < 0.4) (t.insert(x), set.push(x), (inserts += 1));
				else if (r < 0.6) {
					const at = set.indexOf(x);
					expect(t.erase(x)).toBe(at >= 0);
					if (at >= 0) set.splice(at, 1);
				} else expect(t.maxXor(x)).toBe(bruteMaxXor(set, x));
			}
			expect(t.nodes.length).toBeLessThanOrEqual(nodeBound(bits, inserts));
		}
	});
	test('the generator answers like the model, random inputs included', () => {
		const rnd = seeded(11);
		for (let k = 0; k < 50; k += 1) {
			const input = k === 0 ? EXAMPLE : btxDemo.random(rnd);
			const t = new BitTrie(input.bits);
			const want: number[] = [];
			for (const o of input.ops) {
				if (o.kind === '+') t.insert(o.x);
				else if (o.kind === '-') t.erase(o.x);
				else want.push(t.maxXor(o.x));
			}
			const s = collect(btxDemo.run(input, 'en'));
			expect((s.at(-1)!.state.result as { answers: number[] }).answers).toEqual(want);
		}
	});
	test('parse', () => {
		expect(parseBtx({ bits: '3', ops: '+5 +2 +6 ?3 -5 ?3' })).toEqual({ ok: true, value: EXAMPLE });
	});
});

describe('numbers printed on the page', () => {
	test('worked example: {5, 2, 6}, query 3, erase 5, query 3', () => {
		const s = collect(btxDemo.run(EXAMPLE, 'en'));
		const w = workedSteps();
		const r = (i: number) => s[i].state.result as { answers: number[]; nodes: number; cnt: number[] };
		// 9 nodes after the three inserts (root + 8), root cnt 3
		expect(r(w.built).nodes).toBe(9);
		expect(r(w.built).cnt[0]).toBe(3);
		// first query: bit 2 take (ans 4), bit 1 take (ans 6), bit 0 forced, answer 6 = 3 ^ 5
		expect(s[w.take2].vars).toMatchObject({ bit: 2, b: 0, ans: 4 });
		expect(s[w.take2].args).toMatchObject({ w: 1, c: 2 });
		expect(s[w.take1].vars).toMatchObject({ bit: 1, b: 1, ans: 6 });
		expect(s[w.answer1].vars).toMatchObject({ x: 3, ans: 6 });
		expect(s[w.answer1].args).toMatchObject({ y: 5 });
		// erase 5: the nodes of prefixes 10 and 101 keep existing with cnt 0
		const t = new BitTrie(3);
		[5, 2, 6].forEach((x) => t.insert(x));
		t.erase(5);
		const dead = t.nodes.map((n, id) => ({ id, p: t.prefix(id), c: n.cnt })).filter((n) => n.c === 0).map((n) => n.p);
		expect(dead).toEqual(['10', '101']);
		expect(r(w.erased).nodes).toBe(9);
		// second query: bit 2 take (node "1" has cnt 1), bit 1 dead branch, answer 5 = 3 ^ 6
		expect(s[w.dead].vars).toMatchObject({ bit: 1, b: 1, ans: 4 });
		expect(s[w.dead].args).toMatchObject({ w: 0, c: 0 });
		expect(s[w.answer2].vars).toMatchObject({ x: 3, ans: 5 });
		expect(s[w.answer2].args).toMatchObject({ y: 6 });
		expect(r(s.length - 1).answers).toEqual([6, 5]);
		expect(w.count).toBeLessThanOrEqual(80);
		// brute force: 3^5 = 6, 3^2 = 1, 3^6 = 5
		expect([3 ^ 5, 3 ^ 2, 3 ^ 6]).toEqual([6, 1, 5]);
	});
	test('overview: the answer step of max_xor_value(3) on {5, 2, 6}', () => {
		const s = collect(btxDemo.run(OVERVIEW, 'en'));
		expect(s[overviewStep()].vars).toMatchObject({ ans: 6 });
	});
	test('counterexample: greedy from the lowest bit', () => {
		// set {1, 2}, x = 3: the true maximum is 3 ^ 1 = 2; low-bit-first prefers y with bit 0 = 0, i.e. y = 2, giving 1
		expect(bruteMaxXor([1, 2], 3)).toBe(2);
		expect(3 ^ 2).toBe(1);
	});
	test('guided exercise and check-yourself answers', () => {
		const run = (bits: number, ops: string) => {
			const r = parseBtx({ bits: String(bits), ops });
			if (!r.ok) throw new Error(r.error);
			const s = collect(btxDemo.run(r.value, 'en'));
			return s.at(-1)!.state.result as { answers: number[]; nodes: number };
		};
		expect(run(3, '+0 +7 ?7 ?0 ?5')).toMatchObject({ answers: [7, 7, 5], nodes: 7 });
		expect(run(3, '+4 -4 ?3').answers).toEqual([-1]);
		expect(run(3, '+0 +1').nodes).toBe(5);
		expect(run(3, '+0 +4').nodes).toBe(7);
		expect(nodeBound(3, 2)).toBe(7);
		// check yourself 1: {9, 4, 12}, x = 6 -> 15 = 6 ^ 9 (ans 8, 12, 14, 15)
		expect(run(4, '+9 +4 +12 ?6').answers).toEqual([15]);
		expect(bruteMaxXor([9, 4, 12], 6)).toBe(15);
		// check yourself 4: subarrays of [3, 3, 3] with xor < 1 -> 2
		const a = [3, 3, 3];
		let cnt = 0;
		for (let l = 0; l < a.length; l += 1) for (let r = l, x = 0; r < a.length; r += 1) if (((x ^= a[r]), x < 1)) cnt += 1;
		expect(cnt).toBe(2);
		// mistakes: + 4 - 4 ? 3 on {0} -> 3; + 5 + 5 - 5 ? 2 -> 7; 2^29 ^ 0
		expect(bruteMaxXor([0], 3)).toBe(3);
		expect(bruteMaxXor([0, 5], 2)).toBe(7);
		expect(2 ** 29).toBe(536870912);
		// sample of CF 706D
		expect([bruteMaxXor([0, 8, 9, 11, 6, 1], 3), bruteMaxXor([0, 9, 11, 6, 1], 3), bruteMaxXor([0, 9, 11, 6, 1], 8), bruteMaxXor([0, 9, 11, 6, 1], 11)]).toEqual([11, 10, 14, 13]);
		// SUBXOR overflow: n = 1e5 -> n(n+1)/2 subarrays
		expect((1e5 * (1e5 + 1)) / 2).toBe(5_000_050_000);
		// Beautiful Subarrays memory: n = 1e6, 30 levels
		expect(nodeBound(30, 1e6 + 1) * 12).toBe(360_000_372);
		expect(nodesDistinct(30, 30, 1e6 + 1)).toBe(12_048_586);
		expect(nodesDistinct(30, 30, 1e6 + 1) * 12).toBe(144_583_032);
		// maximum xor subarray example: [5, 1, 5, 9] -> pref 0 5 4 1 8, answer 13
		expect(8 ^ 5).toBe(13);
	});
	test('memory at the limits', () => {
		const v = vasiliyMemory();
		expect(v.bound).toBe(6_200_032);
		expect(v.boundBytes).toBe(74_400_384);
		expect(v.distinct).toBe(2_862_157);
		expect(v.distinctBytes).toBe(34_345_884);
		const m = subarrayMemory();
		expect(m.bound).toBe(6_000_031);
		expect(m.boundBytes).toBe(72_000_372);
		// the per-level bound is exact on tiny cases: 3 levels, values < 8, 8 distinct values -> 15 nodes
		expect(nodesDistinct(3, 3, 8)).toBe(15);
	});
	test('time table', () => {
		expect(scaleRows()).toEqual([
			{ q: 1000, brute: 250000, trie: 31000, bruteOk: true, trieOk: true },
			{ q: 10000, brute: 25000000, trie: 310000, bruteOk: true, trieOk: true },
			{ q: 100000, brute: 2500000000, trie: 3100000, bruteOk: false, trieOk: true },
			{ q: 200000, brute: 10000000000, trie: 6200000, bruteOk: false, trieOk: true },
		]);
	});
});

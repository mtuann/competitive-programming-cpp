import { describe, expect, test } from 'vitest';
import { collect } from '../kit/types';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { seeded, randInt } from '../kit/stepper/rng';
import { CHAIN_EXAMPLE, ChainModel, chainDemo, parseChainInput } from './chaining';
import {
	ANTI_KEYS, ANTI_M, CK_KEYS, LP_KEYS, MEASURED, antiHash, attackWalk, chainSteps, cuckoo, cuckooFrame, linearProbing, linearProbingFrame,
	mixedBucket, overview, splitmix64, umapBytes, workedSteps, linearProbeCost, chainCost, fksExpectedSquares,
} from './figures';

describe('chaining demo', () => {
	test('engine contract', () => checkDemoContract(expect, chainDemo, { minSteps: 8, maxSteps: 80 }));
	test('final table equals the model (and a Map) on random inputs', () => {
		const rnd = seeded(3);
		for (let r = 0; r < 200; r++) {
			const input = chainDemo.random(rnd);
			const model = new ChainModel(input.m);
			const ref = new Set<number>();
			for (const o of input.ops) {
				if (o.t === '+') (model.assign(o.k), ref.add(o.k));
				else if (o.t === '-') expect(model.erase(o.k)).toBe(ref.delete(o.k));
				else expect(model.find(o.k)).toBe(ref.has(o.k));
			}
			const last = collect(chainDemo.run(input, 'en')).at(-1)!;
			expect(last.state.rows.map((row) => row.values.slice(1))).toEqual(model.b);
			expect(model.n).toBe(ref.size);
			for (let i = 0; i < model.m; i++) for (const k of model.b[i]) expect(k % model.m).toBe(i);
		}
	});
	test('input validation', () => {
		expect(parseChainInput({ m: '1', ops: '+1' }).ok).toBe(false);
		expect(parseChainInput({ m: '12', ops: '+1' }).ok).toBe(false);
		expect(parseChainInput({ m: '5', ops: '+1 *2' }).ok).toBe(false);
		expect(parseChainInput({ m: '2', ops: '1 2 3 4 5 6 7 8 9 10 11 12' })).toEqual({ ok: false, error: 'inserts' });
		expect(parseChainInput({ m: '5', ops: '12 ?12 -12' }).ok).toBe(true);
		expect(randInt(seeded(1), 0, 0)).toBe(0);
	});
});

describe('numbers printed on the page', () => {
	test('worked example (m = 5: 12, 7, 22, 3, 17, find 22, find 9, assign 8, erase 7)', () => {
		const model = new ChainModel(5);
		for (const k of [12, 7, 22, 3, 17]) model.assign(k);
		expect(model.b).toEqual([[], [], [12, 7, 22, 17], [3], []]);
		model.assign(8);
		expect(model.rehashes).toEqual([11]);
		expect(model.b).toEqual([[22], [12], [], [3], [], [], [17], [7], [8], [], []]);
		model.erase(7);
		expect(model.b[7]).toEqual([]);
		expect(model.n).toBe(5);
		const s = chainSteps();
		const w = workedSteps();
		expect(w).toEqual({ total: 37, push22: 12, push17: 21, find22: 25, find9: 27, grow: 30, rehash: 31, push8: 32, erase7: 35, done: 36 });
		expect(s[w.find22].args).toMatchObject({ pos: 3 });
		expect(s[w.rehash].args).toMatchObject({ oldM: 5, longest: 1 });
		expect(s[w.erase7].msg).toBe('erase.last');
		expect(s.at(-1)!.vars).toMatchObject({ n: 5, m: 11 });
		const o = overview('en');
		expect(o.rows.map((r) => r.values.slice(1))).toEqual([[22], [12], [], [3], [], [], [17], [], [8], [], []]);
		expect(CHAIN_EXAMPLE.m).toBe(5);
		// the template's main prints "5 4 220" then "11 1"
		const m2 = new ChainModel(5);
		for (const k of [12, 7, 22, 3, 17]) m2.assign(k);
		expect([m2.m, m2.b[2].length, 22 * 10]).toEqual([5, 4, 220]);
	});
	test('counterexample: multiples of 7 in 7 buckets', () => {
		expect(ANTI_KEYS.every((k) => k % ANTI_M === 0)).toBe(true);
		expect(antiHash('en', false).rows[0].values.slice(1)).toEqual(ANTI_KEYS);
		// splitmix64 reference values (also asserted in templates/foundations/splitmix-hash.test.cpp)
		expect(splitmix64(0n)).toBe(0xe220a8397b1dcdafn);
		const buckets = ANTI_KEYS.map((k) => mixedBucket(k, ANTI_M));
		expect(buckets).toEqual([2, 5, 2, 4, 6, 5]);
		const f = antiHash('vi', true);
		expect(Math.max(...f.rows.map((r) => r.values.length - 1))).toBe(2);
	});
	test('linear probing figure', () => {
		const { slot, probes } = linearProbing();
		expect(LP_KEYS).toEqual([12, 23, 34, 5, 16, 1]);
		expect(slot).toEqual([null, 12, 23, 34, 1, 5, 16, null, null, null, null]);
		expect(probes).toEqual([1, 2, 3, 1, 2, 4]);
		expect(linearProbingFrame('en').rows[0].values.length).toBe(11);
	});
	test('cuckoo figure', () => {
		const { t, lastPath } = cuckoo();
		expect(CK_KEYS).toEqual([3, 0, 10, 7]);
		expect(lastPath.map((p) => p.key)).toEqual([7, 0, 3, 10]);
		expect(t[0]).toEqual([7, null, null, 3, null, null, null]);
		expect(t[1]).toEqual([0, 10, null, null, null, null, null]);
		expect(cuckooFrame('vi').rows.length).toBe(2);
	});
	test('measured numbers and what they imply', () => {
		const M = MEASURED;
		// memory: 32-byte nodes (hash cached for a custom hasher) + 8 bytes per bucket
		expect(umapBytes(200000, M.bucketsAt2e5, true) / 200000).toBeCloseTo(M.bytesPerElem.umapCached, 1);
		expect(umapBytes(200000, M.bucketsAt2e5, true)).toBe(9208488);
		expect(umapBytes(200000, M.bucketsReserve2e5, true) / 200000).toBeCloseTo(M.bytesPerElem.umapReserve, 1);
		expect(umapBytes(200000, M.bucketsAt2e5, false)).toBe(7608488);
		// reserve halves the insert time at 1e6 and 2e6 keys
		for (const r of M.insert) expect(r.reserve / r.plain).toBeLessThan(0.55);
		expect(M.insert[1].plain / M.insert[1].reserve).toBeCloseTo(2.09, 1);
		// the attack: inserts 85230..172933 run while bucket_count() == 172933
		const a = attackWalk(M.attack.P);
		expect(a).toEqual({ first: 85230, last: 172933, count: 87704, walked: 11320963876 });
		expect(Math.round(M.attack.defaultHash / M.attack.splitmix)).toBe(890);
		expect(M.attackBench.Preserve).toBe(M.bucketsReserve2e5);
		expect(M.attack.P).toBe(172933);
		expect(M.bucketGrowth.map((g) => g.buckets).slice(0, 4)).toEqual([13, 29, 59, 127]);
		// 256 MB check for the motivating problem
		expect(umapBytes(200001, M.bucketsReserve2e5, true)).toBe(8019304);
	});
	test('theory numbers printed on the page', () => {
		expect(linearProbeCost(0.5)).toEqual({ success: 1.5, fail: 2.5 });
		const a9 = linearProbeCost(0.9);
		expect(a9.success).toBeCloseTo(5.5, 9);
		expect(a9.fail).toBeCloseTo(50.5, 9);
		expect(chainCost(200001, 202409).absent).toBeCloseTo(0.99, 2);
		expect(chainCost(200001, 202409).present).toBeCloseTo(1.99, 2);
		expect(fksExpectedSquares(1000)).toBe(1999);
		expect(fksExpectedSquares(200000)).toBe(399999);
	});
});

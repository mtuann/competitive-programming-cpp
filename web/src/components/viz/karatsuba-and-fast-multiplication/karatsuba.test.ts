import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { seeded, randInt } from '../kit/stepper/rng';
import { collect } from '../kit/types';
import {
	CODE, EXAMPLE, carry10, coreBytes, counts, digitsLE, karaSteps, karatsuba, messages, mixedSplit, overflowBound, padding, parseInput, schoolbook, valueAt10,
} from './karatsuba';
import { stepIndex, overview, steps, scaleRows } from './figures';

describe('karatsuba model', () => {
	it('matches schoolbook for random inputs and cutoffs', () => {
		const r = seeded(7);
		for (let it = 0; it < 300; it++) {
			const a = Array.from({ length: randInt(r, 1, 40) }, () => randInt(r, -50, 99));
			const b = Array.from({ length: randInt(r, 1, 40) }, () => randInt(r, -50, 99));
			for (const cut of [1, 2, 3, 5, 32]) expect(karatsuba(a, b, cut).c).toEqual(schoolbook(a, b));
		}
	});
	it('worked example 1234 · 5678', () => {
		const { c, stats } = karatsuba(digitsLE('1234'), digitsLE('5678'), 1);
		expect(c).toEqual([32, 52, 61, 60, 34, 16, 5]);
		expect(carry10(c)).toBe('7006652');
		expect(1234 * 5678).toBe(7006652);
		expect(stats.calls).toBe(13);
		expect(stats.leafMul).toBe(9);
		expect(valueAt10([4, 3])).toBe(34);
	});
	it('page numbers: products of the example', () => {
		expect(34 * 78).toBe(2652);
		expect(12 * 56).toBe(672);
		expect((34 + 12) * (78 + 56)).toBe(6164);
		expect(6164 - 2652 - 672).toBe(2840);
		expect(34 * 56 + 12 * 78).toBe(2840);
		expect(34 * 56).toBe(1904);
		expect(12 * 78).toBe(936);
		expect(2652 + 2840 * 100 + 672 * 10000).toBe(7006652);
		// z0 = 34 · 78 inside: 4·8 = 32, 3·7 = 21, (4+3)(8+7) = 105, z1 = 52
		expect(karatsuba([4, 3], [8, 7], 1).c).toEqual([32, 52, 21]);
		expect(7 * 15 - 32 - 21).toBe(52);
		// mid: [6, 4] · [14, 12] = [84, 128, 48]
		expect(karatsuba([6, 4], [14, 12], 1).c).toEqual([84, 128, 48]);
		expect(valueAt10([14, 12])).toBe(134);
		expect(10 * 26).toBe(260);
	});
	it('counts and bounds printed on the page', () => {
		expect(counts(2)).toEqual({ n: 4, calls: 13, leaves: 9, schoolbook: 16 });
		expect(counts(10).leaves).toBe(59049);
		expect(counts(10).schoolbook).toBe(1048576);
		expect(Math.log2(3)).toBeCloseTo(1.585, 3);
		expect(padding(500000, 32)).toEqual({ k: 14, base: 31, n: 507904 });
		expect(padding(4, 1)).toEqual({ k: 2, base: 1, n: 4 });
		expect(padding(33, 32)).toEqual({ k: 1, base: 17, n: 34 });
		const bound = overflowBound(500000, 10000);
		expect(bound).toBe(831983491938779136n);
		expect(bound < 9223372036854775807n).toBe(true);
		expect(overflowBound(400000, 100000) > 9223372036854775807n).toBe(true);
		expect(coreBytes(507904)).toBe(32505856);
		const m = mixedSplit(1234, 5678, 2, 1);
		expect(m).toMatchObject({ a0: 34, a1: 12, b0: 8, b1: 567, z0: 272, z2: 6804, mid: 26450, z1: 19374, wrong: 8741672, right: 7006652, cross0: 19278, cross1: 96 });
		expect(272 + 19278 * 10 + 96 * 100 + 6804 * 1000).toBe(7006652);
	});
	it('numbers of Common Mistakes and Check Yourself', () => {
		type Mode = 'ok' | 'nosub2' | 'offn' | 'lateSub';
		const rec = (a: number[], b: number[], mode: Mode): number[] => {
			const n = a.length;
			if (n === 1) return [a[0] * b[0], 0];
			const h = n / 2;
			const z0 = rec(a.slice(0, h), b.slice(0, h), mode), z2 = rec(a.slice(h), b.slice(h), mode);
			const m = rec(a.slice(0, h).map((x, i) => x + a[i + h]), b.slice(0, h).map((x, i) => x + b[i + h]), mode);
			const res = [...z0, ...z2];
			if (mode === 'lateSub') {
				for (let i = 0; i < n; i++) res[h + i] += m[i];
				return res;
			}
			const z1 = m.map((x, i) => x - z0[i] - (mode === 'nosub2' ? 0 : z2[i]));
			const off = mode === 'offn' ? n : h;
			for (let i = 0; i < n; i++) if (off + i < 2 * n) res[off + i] += z1[i];
			return res;
		};
		expect(valueAt10(rec([2, 1], [4, 3], 'ok'))).toBe(408);
		expect(valueAt10(rec([2, 1], [4, 3], 'nosub2'))).toBe(438);
		expect(valueAt10(rec([4, 3, 2, 1], [8, 7, 6, 5], 'nosub2'))).toBe(7601062);
		expect(valueAt10(rec([2, 1], [4, 3], 'offn'))).toBe(1308);
		expect(valueAt10(rec([2, 1], [4, 3], 'lateSub'))).toBe(518);
		// subtractive form 12 · 34 and 23 · 45
		expect(8 + 3 - (1 - 2) * (3 - 4)).toBe(10);
		expect(15 + 8 - (2 - 3) * (4 - 5)).toBe(22);
		expect(15 + 220 + 800).toBe(23 * 45);
		expect(karatsuba([9, 9], [9, 9], 1).c).toEqual([81, 162, 81]);
		expect(karatsuba([9, 9, 9, 9], [9, 9, 9, 9], 1).c).toEqual([81, 162, 243, 324, 243, 162, 81]);
		expect(carry10([81, 162, 243, 324, 243, 162, 81])).toBe('99980001');
		expect(padding(750000, 32)).toEqual({ k: 15, base: 23, n: 753664 });
		expect(overflowBound(750000, 10000)).toBe(2469112298657021952n);
		expect(padding(2500000, 32)).toEqual({ k: 17, base: 20, n: 2621440 });
		expect(overflowBound(2500000, 10000) > 9223372036854775807n).toBe(true);
	});
	it('visualizer: steps, lines, messages', () => {
		const S = collect(karaSteps(EXAMPLE.a, EXAMPLE.b));
		expect(S.length).toBeGreaterThanOrEqual(8);
		expect(S.length).toBeLessThanOrEqual(80);
		expect(missingMessages(S, messages)).toEqual([]);
		expect(Object.keys(messages.en).sort()).toEqual(Object.keys(messages.vi).sort());
		expect(S.at(-1)!.args!.prod).toBe('7006652');
		expect(CODE).toContain('kara_rec(as, bs, h, mid, next)');
		for (const [a, b] of [['9', '9'], ['999', '9999'], ['1', '1000'], ['0', '77']]) {
			const T = collect(karaSteps(a, b));
			expect(T.at(-1)!.args!.prod).toBe(String(Number(a) * Number(b)));
			expect(T.length).toBeLessThanOrEqual(80);
		}
		expect(parseInput('1234 5678')).toEqual({ a: '1234', b: '5678' });
		expect(parseInput('12345 1')).toBeNull();
	});
	it('figures', () => {
		const S = steps();
		const F = stepIndex(S);
		for (const v of Object.values(F)) expect(v).toBeGreaterThanOrEqual(0);
		expect(S[F.z0done].args!.v).toBe(2652);
		expect(S[F.sums].args!.as).toBe('46');
		expect(S[F.sums].args!.bs).toBe('134');
		expect(S[F.middone].args!.v).toBe(6164);
		expect(S[F.z1].args!.z1).toBe(2840);
		expect(overview('en').rows).toEqual([[2652, 1904], [936, 672]]);
		const rows = scaleRows();
		expect(rows.map((r) => r.n)).toEqual([1024, 4096, 16384, 65536, 500000]);
		expect(rows[0]).toMatchObject({ school: 1048576, kara: 248832 });
		expect(rows[4].kara).toBe(3 ** 14 * 31 * 31);
		expect(rows.map((r) => r.kara)).toEqual([248832, 2239488, 20155392, 181398528, 4596433209]);
		expect(rows.map((r) => r.school)).toEqual([1048576, 16777216, 268435456, 4294967296, 250000000000]);
		expect(rows[4]).toMatchObject({ k: 14, base: 31, calls: 7174453 });
		// l1 bound for the big-integer max: (5e5 * 9999)^2 > 2^63 - 1, so the depth bound is the one that holds
		expect((500000n * 9999n) ** 2n > 9223372036854775807n).toBe(true);
		expect(9223372036854775807 / 831983491938779136).toBeGreaterThan(11);
	});
});

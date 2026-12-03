/** Every number the SOS DP page (EN and VI) prints, checked against brute force over all pairs of masks. */
import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { sosMessages } from '../engines/bits/demos';
import {
	compatible,
	COUNTER,
	counterFigure,
	EXAMPLE,
	exampleSteps,
	overview,
	partners,
	SAMPLE3,
	SAMPLE3_OFFICIAL,
	scaleNumbers,
	scaleRows,
	SOS_CODE,
	sosBrute,
	stepIndex,
	subsetLayers,
	subsetMobius,
	subsetZeta,
	supersetZeta,
	swappedLoops,
	treePaths,
	witnessArray,
	witnessFigure,
} from './figures';

const bruteSuper = (a: number[], bits: number) =>
	Array.from({ length: 1 << bits }, (_, m) => a.reduce((s, v, t) => s + ((t & m) === m ? v : 0), 0));

describe('SOS DP page numbers', () => {
	it('worked example: layers and final arrays', () => {
		expect(EXAMPLE).toEqual([3, 1, 4, 1, 5, 9, 2, 6]);
		const L = subsetLayers(EXAMPLE, 3);
		expect(L[1]).toEqual([3, 4, 4, 5, 5, 14, 2, 8]);
		expect(L[2]).toEqual([3, 4, 7, 9, 5, 14, 7, 22]);
		expect(L[3]).toEqual([3, 4, 7, 9, 8, 18, 14, 31]);
		expect(L[3]).toEqual(sosBrute(EXAMPLE, 3));
		expect(supersetZeta(EXAMPLE, 3)).toEqual([31, 17, 13, 7, 22, 15, 8, 6]);
		expect(supersetZeta(EXAMPLE, 3)).toEqual(bruteSuper(EXAMPLE, 3));
		expect(subsetMobius(L[3], 3)).toEqual(EXAMPLE);
		// f[5] = a[0] + a[1] + a[4] + a[5]; the inclusion-exclusion check of a[7]
		expect(3 + 1 + 5 + 9).toBe(18);
		const f = L[3];
		expect(f[7] - f[6] - f[5] - f[3] + f[4] + f[2] + f[1] - f[0]).toBe(6);
		expect(31 - 14 - 18 - 9 + 8 + 7 + 4 - 3).toBe(6);
		// the add step of figure 3: f[3] = 5 + 4 = 9 in layer 1
		expect(L[1][3] + L[1][1]).toBe(9);
	});

	it('step figures come from the template lines', () => {
		const S = exampleSteps();
		const I = stepIndex(S);
		expect(I).toEqual({ start: 0, layer0: 6, add3: 9, layer1: 12, end: 19, total: 20 });
		expect(S[I.add3].vars).toMatchObject({ bit: 1, mask: 3, 'f[mask]': 9 });
		expect(S[I.end].state.rows.map((r) => r.cells?.[0])).toEqual([3, 4, 7, 9, 8, 18, 14, 31]);
		expect(S[I.layer0].state.rows.map((r) => r.cells?.[0])).toEqual([3, 4, 4, 5, 5, 14, 2, 8]);
		expect(S[I.layer1].state.rows.map((r) => r.cells?.[0])).toEqual([3, 4, 7, 9, 5, 14, 7, 22]);
		expect(S.filter((s) => s.msg === 'sos.add').length).toBe(12); // 3 layers x 4 masks = n 2^(n-1)
		expect(missingMessages(S, sosMessages)).toEqual([]);
		expect(SOS_CODE).toContain('f[mask] += f[mask ^ (1 << bit)];');
		expect(S.every((s) => (s.line ?? 0) >= 1)).toBe(true);
	});

	it('overview: the green arrows form a tree, one path per submask', () => {
		const ov = overview('en');
		expect(ov.nodes.length).toBe(8);
		expect(ov.edges.length).toBe(12);
		expect(ov.edges.filter((e) => e.mark === 'done').length).toBe(7);
		const P = treePaths();
		expect(P[0]).toEqual([0, 1, 3, 7]);
		expect(P[2]).toEqual([2, 3, 7]);
		expect(P[4]).toEqual([4, 5, 7]);
		// every path edge is green
		for (const path of Object.values(P))
			for (let k = 0; k + 1 < path.length; k++)
				expect(ov.edges.find((e) => e.from === path[k] && e.to === path[k + 1])?.mark).toBe('done');
	});

	it('counts: n 2^(n-1) additions, 3^n submask pairs, 4^n pairs', () => {
		let pairs = 0;
		for (let m = 0; m < 8; m++) for (let s = 0; s < 8; s++) if ((s & m) === s) pairs++;
		expect(pairs).toBe(27);
		expect(3 * 4).toBe(12);
		const N = scaleNumbers();
		expect(N).toEqual({
			size22: 4194304,
			ops22: 92274688,
			three22: 31381059609,
			four22: 17592186044416,
			pairs: 1e12,
			bytes22: 16777216,
			maxValueBits: 22,
		});
		expect(scaleRows().map((r) => [r.bits, r.sos, r.three, r.intBytes])).toEqual([
			[16, 1048576, 43046721, 262144],
			[20, 20971520, 3486784401, 4194304],
			[22, 92274688, 31381059609, 16777216],
			[24, 402653184, 282429536481, 67108864],
			[26, 1744830464, 2541865828329, 268435456],
		]);
		expect(4e6 < 2 ** 22 && 4e6 >= 2 ** 21).toBe(true);
	});

	it('Compatible Numbers sample 3', () => {
		expect(partners(SAMPLE3)).toEqual([[], [8, 9], [2, 6], [2, 6], [8, 9]]);
		expect(compatible(SAMPLE3, 4)).toEqual([-1, 9, 6, 6, 9]);
		expect(compatible(SAMPLE3, 22)).toEqual([-1, 9, 6, 6, 9]);
		// the official answer is valid too
		SAMPLE3_OFFICIAL.forEach((ans, i) => (ans === -1 ? expect(partners(SAMPLE3)[i]).toEqual([]) : expect(partners(SAMPLE3)[i]).toContain(ans)));
		expect(SAMPLE3.map((x) => 15 ^ x)).toEqual([5, 9, 6, 7, 13]);
		const w = witnessArray(SAMPLE3, 4);
		expect([w[5], w[9], w[6], w[7], w[13]]).toEqual([-1, 9, 6, 6, 9]);
		const fig = witnessFigure('en');
		expect(fig.values.length).toBe(16);
		expect(fig.marks[5]).toBe('bad');
		expect(fig.rows[0].values).toEqual([-1, -1, 2, 2, -1, -1, 6, 6]);
		expect(fig.rows[1].values).toEqual([8, 9, 10, 10, 8, 9, 10, 10]);
		expect(fig.rows[1].marks[5]).toBe('done');
		expect(fig.rows[0].marks[5]).toBe('bad');
		// samples 1 and 2
		expect(compatible([90, 36], 22)).toEqual([36, 90]);
		expect(compatible([3, 6, 3, 6], 22)).toEqual([-1, -1, -1, -1]);
	});

	it('counterexample: swapped loops count a[00] twice', () => {
		expect(COUNTER).toEqual([1, 1, 1, 1]);
		expect(subsetZeta(COUNTER, 2)).toEqual([1, 2, 2, 4]);
		expect(swappedLoops(COUNTER, 2)).toEqual([1, 2, 2, 5]);
		expect(swappedLoops(EXAMPLE, 3)[7]).not.toBe(31);
		const c = counterFigure('vi');
		expect(c.wrong.values[3]).toBe(5);
	});

	it('Going Deeper and Check Yourself numbers', () => {
		// OR convolution via zeta, product, Mobius
		const orConv = (a: number[], b: number[], bits: number) => {
			const za = subsetZeta(a, bits);
			const zb = subsetZeta(b, bits);
			return { za, zb, prod: za.map((x, i) => x * zb[i]), c: subsetMobius(za.map((x, i) => x * zb[i]), bits) };
		};
		expect(orConv([1, 1], [1, 1], 1)).toEqual({ za: [1, 2], zb: [1, 2], prod: [1, 4], c: [1, 3] });
		expect(orConv([1, 2], [3, 4], 1)).toEqual({ za: [1, 3], zb: [3, 7], prod: [3, 21], c: [3, 18] });
		expect(1 * 4 + 2 * 3 + 2 * 4).toBe(18);
		// the buggy superset loop of Check Yourself 2
		const g = [0, 1];
		for (let m = 0; m < 2; m++) if (m & 1) g[m] += g[m | 1];
		expect(g).toEqual([0, 2]);
		expect(supersetZeta([0, 1], 1)).toEqual([1, 1]);
		// Check Yourself 1: values up to 10^6
		expect(2 ** 19 < 1e6 && 1e6 < 2 ** 20).toBe(true);
		expect([20 * 2 ** 20, 4 * 2 ** 20]).toEqual([20971520, 4194304]);
		// guided exercise
		const ones = subsetZeta([1, 1, 1, 1, 1, 1, 1, 1], 3);
		expect(ones).toEqual([1, 2, 2, 4, 2, 4, 4, 8]);
		expect(subsetZeta([0, 0, 0, 0, 0, 0, 0, 1], 3)).toEqual([0, 0, 0, 0, 0, 0, 0, 1]);
		expect(subsetLayers([1, 0, 0, 0, 0, 0, 0, 0], 3)[2]).toEqual([1, 1, 1, 1, 0, 0, 0, 0]);
		expect(subsetLayers(EXAMPLE, 3)[2][6] + subsetLayers(EXAMPLE, 3)[2][2]).toBe(14);
		// supersets: g[3] = a[3] + a[7]
		expect(EXAMPLE[3] + EXAMPLE[7]).toBe(7);
		// Mistake 3: only a[7] present
		expect(supersetZeta([0, 0, 0, 0, 0, 0, 0, 1], 3)[1]).toBe(1);
		// memory: 2^24 long long, dp[2^20][21] long long
		expect(8 * 2 ** 24).toBe(134217728);
		expect(8 * 2 ** 20 * 21).toBe(176160768);
	});

	it('random arrays: transforms vs brute force', () => {
		let seed = 7;
		const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648), seed % 19) - 9;
		for (let it = 0; it < 200; it++) {
			const bits = it % 6;
			const a = Array.from({ length: 1 << bits }, rnd);
			expect(subsetZeta(a, bits)).toEqual(sosBrute(a, bits));
			expect(supersetZeta(a, bits)).toEqual(bruteSuper(a, bits));
			expect(subsetMobius(subsetZeta(a, bits), bits)).toEqual(a);
		}
	});
});

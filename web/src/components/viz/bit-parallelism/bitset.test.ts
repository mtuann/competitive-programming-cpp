import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { randInt, seeded } from '../kit/stepper/rng';
import { collect } from '../kit/types';
import {
	answer,
	bitsetSteps,
	CODE,
	EXAMPLE,
	LINES,
	maskOf,
	maxDistinct,
	messages,
	parseSizes,
	pieces,
	piecesBound,
	plan,
	powersOnly,
	SAMPLE_SIZES,
	shiftCount,
	subsetSums,
	words,
} from './bitset';
import { caption, counterexample, overview, splitting, stepIndex, steps } from './figures';

describe('bit-parallelism model', () => {
	it('CSES sample and worked example', () => {
		expect(answer(SAMPLE_SIZES, 5)).toBe('10011');
		expect([...subsetSums(SAMPLE_SIZES)].sort((a, b) => a - b)).toEqual([0, 1, 4, 5]);
		expect(EXAMPLE.reduce((a, b) => a + b, 0)).toBe(15);
		expect(answer(EXAMPLE)).toBe('010111111110101');
		expect(plan(EXAMPLE).map((p) => p.shift)).toEqual([2, 4, 4, 5]);
		expect(shiftCount(EXAMPLE)).toBe(4);
		// the other edge cases quoted on the page
		expect(answer([1, 1, 1, 1, 1, 10])).toBe('111110000111111');
		expect(answer([1, 2, 4, 10], 15)).toBe('111111100111111');
		expect(answer([3, 3, 3])).toBe('001001001');
		expect(answer([7, 9])).toBe('0000001010000001');
		expect(answer([10])).toBe('0000000001');
		expect(answer([2, 2, 2, 2, 2])).toBe('0101010101');
		expect(answer([1, 1, 1, 1, 1, 1, 1, 1])).toBe('11111111');
		expect(answer([1])).toBe('1');
		expect(answer([5, 1, 1])).toBe('1100111');
		expect(answer([4, 1, 1, 1, 1], 5)).toBe('11111');
		expect((2000 ** 3) / 64).toBe(125_000_000);
		// mistakes: printing bits 0..n-1 of the sample, a one-bit-short bitset
		expect(
			[0, 1, 2, 3, 4]
				.map((k) => (subsetSums(SAMPLE_SIZES).has(k) ? '1' : '0'))
				.join(''),
		).toBe('11001');
		expect(answer(SAMPLE_SIZES, 5).slice(0, 4) + '0').toBe('10010');
	});

	it('binary splitting: pieces, exact counts 0..c, wrong split', () => {
		expect(pieces(5)).toEqual([1, 2, 2]);
		expect(pieces(13)).toEqual([1, 2, 4, 6]);
		expect(pieces(7)).toEqual([1, 2, 4]);
		expect(pieces(3)).toEqual([1, 2]);
		expect(pieces(6)).toEqual([1, 2, 3]);
		expect(pieces(15)).toEqual([1, 2, 4, 8]);
		expect(pieces(100000).length).toBe(17);
		expect(pieces(50000).length).toBe(16);
		expect(powersOnly(5)).toEqual([1, 2, 4]);
		for (let c = 0; c <= 300; c++) {
			const ps = pieces(c);
			expect(ps.reduce((a, b) => a + b, 0)).toBe(c);
			expect(ps.length).toBe(Math.ceil(Math.log2(c + 1)));
			const reach = subsetSums(ps, 10 ** 9);
			expect(reach.size).toBe(c + 1);
			for (let t = 0; t <= c; t++) expect(reach.has(t)).toBe(true);
			// the last piece is at most the next power, so the ranges touch
			if (ps.length > 1) expect(ps[ps.length - 1]).toBeLessThanOrEqual(2 ** (ps.length - 1));
		}
	});

	it('split plan = plain subset sums on random multisets', () => {
		const rnd = seeded(1706);
		for (let t = 0; t < 400; t++) {
			const k = randInt(rnd, 1, 12);
			const w = Array.from({ length: k }, () => randInt(rnd, 1, t % 2 ? 3 : 6));
			const max = w.reduce((a, b) => a + b, 0);
			expect(subsetSums(plan(w).map((p) => p.shift), max)).toEqual(subsetSums(w, max));
		}
	});

	it('How Far It Scales numbers', () => {
		expect(maxDistinct(100000)).toBe(446);
		expect((446 * 447) / 2).toBe(99681);
		expect((447 * 448) / 2).toBe(100128);
		expect(Math.sqrt(2e5)).toBeCloseTo(447.2, 1);
		expect(piecesBound(100000)).toBe(1508);
		expect(Math.sqrt(2e5) / (1 - 2 ** -0.5)).toBeCloseTo(1526.9, 1);
		expect(words(100000)).toBe(1563);
		expect(words(100000) * 8).toBe(12504);
		expect(100000 * words(100000)).toBe(156_300_000);
		expect(piecesBound(100000) * words(100000)).toBe(2_357_004);
		expect(446 * 100000).toBe(44_600_000);
		expect(2 * 100001 * 4).toBe(800_008);
		expect(100001 * 4).toBe(400_004);
		// n = 1e4 and n = 1e6 rows
		expect([maxDistinct(1e4), piecesBound(1e4), words(1e4)]).toEqual([140, 465, 157]);
		expect(1e4 * words(1e4)).toBe(1_570_000);
		expect(piecesBound(1e4) * words(1e4)).toBe(73_005);
		expect([maxDistinct(1e6), piecesBound(1e6), words(1e6)]).toEqual([1413, 4805, 15626]);
		expect(1e6 * words(1e6)).toBe(15_626_000_000);
		expect(piecesBound(1e6) * words(1e6)).toBe(75_082_930);
		// measured worst shapes of the generator (n = 1e5): sizes 1..257 three times + 541 ones -> 522 pieces
		const shape5: number[] = [];
		let sum = 0;
		for (let s = 1; sum + 3 * s <= 100000; s++) shape5.push(s, s, s), (sum += 3 * s);
		expect(shape5.length / 3).toBe(257);
		while (sum < 100000) shape5.push(1), sum++;
		expect(plan(shape5).length).toBe(522);
		// distinct sizes 1..446 + 319 ones -> 454 pieces
		const shape2: number[] = [];
		sum = 0;
		for (let s = 1; sum + s <= 100000; s++) shape2.push(s), (sum += s);
		while (sum < 100000) shape2.push(1), sum++;
		expect(shape2.length - 446).toBe(319);
		expect(plan(shape2).length).toBe(454);
		// GF(2) / transitive closure sizes in Going Deeper
		expect((5000 ** 3) / 64).toBeCloseTo(1.95e9, -7);
		expect(Math.round((50000 * 50000) / 64 / 1e6)).toBe(39);
		expect((50000 * Math.ceil(50000 / 64) * 8) / 1e6).toBeCloseTo(312.8, 1);
		expect(Math.round((3000 ** 3) / 64 / 1e6)).toBe(422);
		expect(100000 * Math.ceil(50000 / 64)).toBe(78_200_000);
		expect(Math.round(((3000 * 2999) / 2) * Math.ceil(3000 / 64) / 1e7) / 10).toBe(2.1);
		expect(50000 * Math.ceil(50000 / 64)).toBe(39_100_000);
		expect(1e10 / 8).toBe(1.25e9);
		expect(Math.round(Math.sqrt(2 * 2e6) / (1 - 2 ** -0.5))).toBe(6828);
		expect([1e5, 2e5 / 2].map((n) => Math.floor((Math.sqrt(4 * (2 * n) + 1) - 1) / 2))).toEqual([446, 446]);
		expect([315 * 316, 316 * 317, 223 * 224]).toEqual([99540, 100172, 49952]);
		expect(Math.ceil(Math.log2(1e6 + 1))).toBe(20);
		expect(1e6 * words(1e6)).toBe(15_626_000_000);
	});
});

describe('bit-parallelism visualizer and figures', () => {
	it('steps follow the template lines', () => {
		const S = steps();
		expect(S.length).toBe(12);
		expect(missingMessages(S, messages)).toEqual([]);
		expect(S.map((s) => s.msg)).toEqual(['count', 'group', 'take', 'shift', 'take', 'shift', 'take', 'shift', 'group', 'take', 'shift', 'ret']);
		expect(S[0].line).toBe(LINES.count);
		expect(S[3].line).toBe(LINES.shift);
		expect(S[11].line).toBe(LINES.ret);
		expect(CODE).toContain('or_shift_left(take * s);');
		const F = stepIndex(S);
		expect(F).toEqual({ count: 0, shift1: 3, shift2: 5, shift3: 7, shift4: 10, end: 11 });
		expect(S[F.shift1].state.rows.map((r) => r.value)).toEqual([1, 4, 5]);
		expect(S[F.shift2].state.rows.map((r) => r.value)).toEqual([5, 80, 85]);
		expect(S[F.shift3].state.rows.map((r) => r.value)).toEqual([85, 1360, 1365]);
		expect(S[F.shift4].state.rows[2].value).toBe(maskOf([0, 2, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15]));
		expect(caption(S, F.count, 'en')).toBe('Count equal sizes: cnt[2] = 5, cnt[5] = 1. The 6 items become 2 groups.');
		expect(caption(S, 1, 'en')).toContain('pieces of 1 + 2 + 2');
		expect(caption(S, F.shift2, 'en')).toContain('New sums (purple): 4, 6. Reachable now: 0, 2, 4, 6.');
		expect(caption(S, F.shift3 - 1, 'en')).toContain('take = min(p, c) = 2: this piece is 2 × 2, so the shift is 4. Copies left after it: 0.');
		expect(caption(S, F.shift4, 'en')).toContain('New sums (purple): 5, 7, 9, 11, 13, 15.');
		expect(caption(S, F.end, 'en')).toBe('Done after 4 shift-ORs (one per item would be 6). Output for k = 1..15: 010111111110101.');
		expect(caption(S, F.end, 'vi')).toContain('010111111110101');
	});

	it('visualizer inputs', () => {
		expect(parseSizes('2 2 2 2 2 5')).toEqual(EXAMPLE);
		expect(parseSizes('1,1,1,1,1,1,1')).toEqual([1, 1, 1, 1, 1, 1, 1]);
		expect(parseSizes('8 8')).toBeNull();
		expect(parseSizes('0 3')).toBeNull();
		expect(parseSizes('')).toBeNull();
		// guided exercise answers
		const last = (w: number[]) => {
			const S = collect(bitsetSteps(w));
			return S[S.length - 1].args!;
		};
		expect(last([1, 1, 1, 1, 1, 1, 1])).toMatchObject({ shifts: 3, items: 7, out: '1111111' });
		expect(last([2, 2, 2, 2, 2, 2, 1])).toMatchObject({ shifts: 4, items: 7, out: '1111111111111' });
		expect(plan([2, 2, 2, 2, 2, 2, 1]).map((p) => p.shift)).toEqual([1, 2, 4, 6]);
		expect(last([3, 3, 3, 3, 3])).toMatchObject({ shifts: 3, out: '001001001001001' });
		expect(plan([3, 3, 3, 3, 3]).map((p) => p.shift)).toEqual([3, 6, 6]);
		expect(last([1, 2, 3, 4, 5])).toMatchObject({ shifts: 5, items: 5, out: '111111111111111' });
		expect(pieces(15).length).toBe(4);
		for (let t = 0; t < 50; t++) {
			const rnd = seeded(t + 1);
			const w: number[] = [];
			let left = randInt(rnd, 1, 15);
			while (left > 0) {
				const s = Math.min(left, randInt(rnd, 1, 4));
				w.push(s);
				left -= s;
			}
			const S = collect(bitsetSteps(w));
			expect(S[S.length - 1].args!.out).toBe(answer(w));
			expect(S.length).toBeLessThanOrEqual(80);
		}
	});

	it('figures', () => {
		const ov = overview('en');
		expect(ov.state.rows.map((r) => r.value)).toEqual([1, 16, 17, 34, 51]);
		expect(ov.caption).toContain('sums 0, 1, 4, 5; bits 1..5 give 10011');
		expect(overview('vi').caption).toContain('10011');
		const sp = splitting('en');
		expect(sp.state.rows.map((r) => r.value)).toEqual([1, 3, 15, 63]);
		expect(sp.caption).toContain('Pieces 1, 2, 2 of c = 5');
		const cx = counterexample('en');
		expect(cx.state.rows[1].label).toBe('2, 4, 8, 5');
		expect(Object.keys(cx.state.rows[1].bitMarks!).map(Number)).toEqual([12, 14]);
		expect(cx.caption).toContain('Output 010111111111111 instead of 010111111110101');
		expect(counterexample('vi').caption).toContain('010111111111111');
	});
});

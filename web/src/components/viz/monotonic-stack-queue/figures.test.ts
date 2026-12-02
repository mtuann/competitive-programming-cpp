import { describe, expect, test } from 'vitest';
import { collect } from '../kit/types';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { seeded, randInt } from '../kit/stepper/rng';
import { slidingMinDemo, bruteSlidingMin } from '../engines/array-pointers/demos/sliding-min';
import { bruteNearestSmaller, NSV_EXAMPLE, nsvDemo, nsvFacts } from './nearest-smaller';
import { counterexample, dequeFigureSteps, nsvFigureSteps, overview } from './figures';

describe('nearest smaller demo', () => {
	test('engine contract', () => checkDemoContract(expect, nsvDemo, { minSteps: 8, maxSteps: 40 }));
	test('answers match the backward scan on random arrays (many ties)', () => {
		const rnd = seeded(11);
		for (let r = 0; r < 300; r++) {
			const a = Array.from({ length: randInt(rnd, 1, 16) }, () => randInt(rnd, -3, 3));
			const f = nsvFacts(a);
			expect(f.prev).toEqual(bruteNearestSmaller(a));
			const last = collect(nsvDemo.run(a, 'en')).at(-1)!;
			expect(last.state.rows[2].values).toEqual(f.prev);
			expect(f.pops).toBeLessThanOrEqual(a.length);
		}
	});
});

describe('numbers printed on the page', () => {
	test('worked example: answers, pops, sample output', () => {
		expect(NSV_EXAMPLE).toEqual([2, 5, 1, 4, 8, 3, 2, 5]);
		const f = nsvFacts(NSV_EXAMPLE);
		// prev[1..8], 1-based with 0 for none: printed as is, it is the CSES sample answer
		expect(f.prev).toEqual([0, 1, 0, 3, 4, 3, 3, 7]);
		expect(f.prev.join(' ')).toBe('0 1 0 3 4 3 3 7');
		expect(f.poppedBy).toEqual([3, 3, 0, 6, 6, 7, 0, 0]);
		expect(f.pops).toBe(5);
		const after = (i: number) => f.stackAfter[i - 1]; // stack after index i is pushed
		expect(after(2)).toEqual([1, 2]);
		expect(after(3)).toEqual([3]);
		expect(after(5)).toEqual([3, 4, 5]);
		expect(after(6)).toEqual([3, 6]);
		expect(after(8)).toEqual([3, 7, 8]);
		const st = nsvFigureSteps();
		expect(st).toEqual({ total: 15, answer2: 2, pop3: 4, answer3: 5, pop6: 9, answer6: 10, done: 14 });
		const s = collect(nsvDemo.run(NSV_EXAMPLE, 'en'));
		expect(s[st.pop3].args).toMatchObject({ top: 1, atop: 2, ai: 1 });
		expect(s[st.pop6].args).toMatchObject({ top: 4, atop: 4, ai: 3 });
		expect(s[st.answer6].args).toMatchObject({ p: 3, ap: 1 });
	});
	test('overview rows', () => {
		const o = overview('en');
		expect(o.rows[1].values).toEqual([0, 1, 0, 3, 4, 3, 3, 7]);
		expect(o.rows[2].values).toEqual([3, 3, 'stays', 6, 6, 7, 'stays', 'stays']);
		expect(overview('vi').rows[2].values.filter((v) => typeof v === 'string').length).toBe(3);
	});
	test('deque figures: 1 3 -1 -3 5 3 6 7, k = 3', () => {
		const d = dequeFigureSteps();
		expect(d).toEqual({ total: 17, pushPop3: 5, expire6: 12, emit6: 13, done: 16 });
		const s = collect(slidingMinDemo.run(slidingMinDemo.example, 'en'));
		expect(slidingMinDemo.example).toEqual({ a: [1, 3, -1, -3, 5, 3, 6, 7], k: 3 });
		expect(bruteSlidingMin([1, 3, -1, -3, 5, 3, 6, 7], 3)).toEqual([-1, -3, -3, -3, 3, 3]);
		expect(s[d.expire6].args).toMatchObject({ gone: '#3', lo: 4 });
		expect(s[d.emit6].args).toMatchObject({ min: 3, front: 5, lo: 4 });
		expect(s[d.done].state.rows[2].values).toEqual([-1, -3, -3, -3, 3, 3]);
	});
	test('counterexample: true answer index 2 (value 5), stack answers index 1 (value 1)', () => {
		const a = [1, 5, 6]; // a[1..3] after deleting a[3] = 3 and appending 6
		expect(bruteNearestSmaller(a)[2]).toBe(2);
		const f = nsvFacts([1, 5, 3]);
		expect(f.stackAfter[2]).toEqual([1, 3]);
		expect(f.poppedBy[1]).toBe(3); // index 2 popped by index 3
		expect(counterexample('en').rows[1].values).toEqual([1]);
	});
});

describe('other numbers in the prose', () => {
	const allSub = (a: number[], f: (s: number[]) => number) => {
		let t = 0;
		for (let l = 0; l < a.length; l++) for (let r = l; r < a.length; r++) t += f(a.slice(l, r + 1));
		return t;
	};
	// 1-based like the page's histogram / contribution variants: a[1..n] (x[0] unused), sentinels L = 0 and R = n + 1
	const bounds = (x: number[], leftStrict: boolean, rightStrict: boolean) => {
		const n = x.length;
		const a = [0, ...x];
		const out: { L: number; R: number }[] = [{ L: 0, R: 0 }];
		for (let i = 1; i <= n; i++) {
			const v = a[i];
			let L = i - 1;
			while (L >= 1 && !(leftStrict ? a[L] < v : a[L] <= v)) L--;
			let R = i + 1;
			while (R <= n && !(rightStrict ? a[R] < v : a[R] <= v)) R++;
			out.push({ L, R });
		}
		return out;
	};
	const contrib = (x: number[], b: { L: number; R: number }[]) => x.reduce((t, v, j) => t + v * (j + 1 - b[j + 1].L) * (b[j + 1].R - (j + 1)), 0);
	test('guided exercise and check yourself', () => {
		expect(nsvFacts([3, 3, 3, 1, 3])).toMatchObject({ prev: [0, 0, 0, 0, 4], pops: 3 });
		expect(nsvFacts([1, 2, 3, 4, 5, 6]).pops).toBe(0);
		expect(nsvFacts([6, 5, 4, 3, 2, 1]).pops).toBe(5);
		expect(nsvFacts([5, 4, 3, 2, 1])).toMatchObject({ pops: 4 });
		expect(nsvFacts([5, 4, 3, 2, 1]).stackAfter[4]).toEqual([5]);
		const f = nsvFacts([3, 1, 4, 1, 5]);
		expect(f.prev).toEqual([0, 0, 2, 0, 4]);
		expect(f.stackAfter[4]).toEqual([4, 5]);
		expect(bruteNearestSmaller([4, 4])).toEqual([0, 0]);
		expect(bruteNearestSmaller([3, 1])).toEqual([0, 0]);
	});
	test('variants', () => {
		// next strictly smaller of a[1..3] = [3, 3, 1] at index 1 is 3; the >= scan pops index 1 at index 2
		expect(nsvFacts([3, 3, 1]).poppedBy[0]).toBe(2);
		// histogram
		const h = [2, 4, 4, 3, 2];
		const b = bounds(h, true, true);
		expect(b.slice(1)).toEqual([{ L: 0, R: 6 }, { L: 1, R: 4 }, { L: 1, R: 4 }, { L: 1, R: 5 }, { L: 0, R: 6 }]);
		expect(h.map((v, j) => v * (b[j + 1].R - b[j + 1].L - 1))).toEqual([10, 8, 8, 9, 10]);
		const maxRect = (hh: number[]) => {
			let m = 0;
			for (let l = 0; l < hh.length; l++) for (let r = l; r < hh.length; r++) m = Math.max(m, Math.min(...hh.slice(l, r + 1)) * (r - l + 1));
			return m;
		};
		expect(maxRect(h)).toBe(10);
		expect(maxRect([1, 2, 3])).toBe(4);
		// contribution
		for (const [a, want] of [[[3, 1, 2], 9], [[2, 2], 6], [[2, 1, 2], 8]] as [number[], number][]) {
			expect(allSub(a, (s) => Math.min(...s))).toBe(want);
			const bb = bounds(a, true, false);
			expect(contrib(a, bb)).toBe(want);
		}
		// Check Yourself 6: [2, 1, 2] on a[1..3]
		expect(bounds([2, 1, 2], true, false).slice(1)).toEqual([{ L: 0, R: 2 }, { L: 0, R: 4 }, { L: 2, R: 4 }]);
		expect(contrib([2, 2], bounds([2, 2], true, true))).toBe(8);
		// deque DP (VNOI): 1 4 2 3 6 5 9, K = 3
		const A = [0, 1, 4, 2, 3, 6, 5, 9, 0];
		const dp = [0];
		for (let i = 1; i < A.length; i++) dp.push(A[i] + Math.min(...dp.slice(Math.max(0, i - 3), i)));
		expect(dp).toEqual([0, 1, 4, 2, 4, 8, 7, 13, 7]);
		expect(30 - dp[8]).toBe(23);
		// shortest subarray with sum >= 3 in 2 -1 2
		const a = [2, -1, 2];
		let best = Infinity;
		for (let l = 0; l < 3; l++) for (let r = l; r < 3; r++) if (a.slice(l, r + 1).reduce((x, y) => x + y, 0) >= 3) best = Math.min(best, r - l + 1);
		expect(best).toBe(3);
		// value-equality expiry with >= popping: [1, 1, 5], k = 2 reports 5 for window [1, 2]
		const vals: number[] = [];
		const out: number[] = [];
		const arr = [1, 1, 5];
		for (let i = 0; i < 3; i++) {
			while (vals.length && vals[vals.length - 1] >= arr[i]) vals.pop();
			vals.push(arr[i]);
			if (i >= 2 && vals[0] === arr[i - 2]) vals.shift();
			if (i >= 1) out.push(vals[0]);
		}
		expect(out).toEqual([1, 5]);
		expect(bruteSlidingMin(arr, 2)).toEqual([1, 1]);
		// CSES 3221 sample: 8 5 / 3 7 1 11
		const g = [3];
		for (let i = 1; i < 8; i++) g.push((7 * g[i - 1] + 1) % 11);
		expect(g).toEqual([3, 0, 1, 8, 2, 4, 7, 6]);
		expect(bruteSlidingMin(g, 5)).toEqual([0, 0, 1, 2]);
		expect(bruteSlidingMin(g, 5).reduce((x, y) => x ^ y, 0)).toBe(3);
	});
});

describe('memory at the real limits (How Far It Scales)', () => {
	const LIMIT = 256 * 1024 * 1024; // 256 MB memory limit, in bytes
	test('bytes printed on the page', () => {
		expect(4 * 2e5).toBe(800_000); // stack of int indices: 0.8 MB
		expect(8 * 2e5).toBe(1_600_000); // input as long long: 1.6 MB
		expect(800_000 + 1_600_000 < 3e6).toBe(true); // under 3 MB
		expect(16 * 1e7).toBe(160_000_000); // sliding window deque of (int, long long) pairs, k = 1e7: 160 MB
		expect(16 * 1e7 < LIMIT && 2 * 16 * 1e7 > LIMIT).toBe(true); // fits, a second one would not
	});
});

import { describe, expect, it } from 'vitest';
import { affineSample, letterStates, swagRun, swagStrips, xmasBrute, xmasDp, xmasStrip, type SwagOp } from './swag';

describe('SWAG (numbers printed on the page)', () => {
	it('letters: push a, b, c; pop; push d', () => {
		const s = letterStates();
		expect(s.map((x) => x.fold)).toEqual(['a', 'ab', 'abc', 'bc', 'bcd']);
		// after the pop: front stack bottom → top (c, "c"), (b, "bc"); the back stack is empty
		expect(s[3].front).toEqual([['c', 'c'], ['b', 'bc']]);
		expect(s[3].back).toEqual([]);
		expect(s[3].moved).toBe(3);
		expect(s[4].back).toEqual(['d']);
		expect(s[4].backFold).toBe('d');
		const f = swagStrips('en', 4);
		expect(f.front.values).toEqual(['b', 'c']);
		expect(f.front.subs).toEqual(['bc', 'c']);
		expect(f.back.values).toEqual(['d']);
		expect(f.fold).toBe('bcd');
	});

	it('Library Checker sample: answers 17, 27, 7', () => {
		const a = affineSample();
		expect(a.answers).toEqual([17n, 27n, 7n]);
		expect(a.folds[1]).toEqual([8n, 11n]);
		expect(a.afterPop.front).toEqual([[[2n, 1n], [2n, 1n]]]);
	});

	it('random operation lists match a plain fold, each element moved at most once', () => {
		let seed = 3;
		const rnd = (m: number) => ((seed = (seed * 1103515245 + 12345) % 2147483648), seed % m);
		for (let round = 0; round < 300; round++) {
			const ops: SwagOp<string>[] = [];
			const q: string[] = [];
			const want: string[] = [];
			let pushes = 0;
			for (let i = 0; i < 1 + rnd(30); i++) {
				if (q.length === 0 || rnd(2)) {
					const c = 'abc'[rnd(3)];
					ops.push({ push: c });
					q.push(c);
					pushes++;
				} else {
					ops.push('pop');
					q.shift();
				}
				want.push(q.join(''));
			}
			const got = swagRun(ops, '', (x, y) => x + y);
			expect(got.map((x) => x.fold)).toEqual(want);
			expect(got.at(-1)!.moved).toBeLessThanOrEqual(pushes);
		}
	});
});

describe('monotone-queue DP: ABC334 F sample 1', () => {
	it('dp, g and the window of i = 3', () => {
		const { dp, g, windows, home, D } = xmasDp();
		expect(home.slice(1).map((x) => +x.toFixed(3))).toEqual([2, 1, 2.236]);
		expect(D.slice(1).map((x) => +x.toFixed(3))).toEqual([0, 2.236, 4.236]);
		expect(g.map((x) => +x.toFixed(3))).toEqual([2, 2.764, 3.236]);
		expect(dp.map((x) => +x.toFixed(3))).toEqual([0, 4, 5.236, 9.236]);
		expect(dp[3]).toBeCloseTo(7 + Math.sqrt(5), 12);
		expect(windows[2]).toEqual({ i: 3, lo: 1, argmin: 1 });
		expect(xmasBrute()).toBeCloseTo(dp[3], 12);
		// without the expiry (j = 0 allowed at i = 3) the DP would carry 3 presents: 4.236 + 2.236 + 2 = 8.472
		expect(+(D[3] + home[3] + g[0]).toFixed(3)).toBe(8.472);
		const s = xmasStrip('vi');
		expect(s.values).toEqual(['2,000', '2,764', '3,236']);
		expect(s.marks).toEqual({ 0: 'muted', 1: 'done' });
	});
});

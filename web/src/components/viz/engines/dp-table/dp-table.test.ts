import { describe, expect, it } from 'vitest';
import { collect } from '../../kit/types';
import { extractBlock, missingMessages } from '../../kit/stepper/code';
import { decodeHash, encodeHash } from '../../kit/stepper/hash';
import { arrowsOf, cellMarks, marksUsed } from './dp-table';
import {
	COIN_EXAMPLE,
	coinChange,
	coinMessages,
	KNAPSACK_EXAMPLE,
	knapsack,
	knapsackMessages,
	LCS_EXAMPLE,
	lcs,
	lcsLength,
	lcsMessages,
} from './demos';

function rng(seed: number) {
	let s = seed;
	return (k: number) => {
		s = (s * 1103515245 + 12345) % 2 ** 31;
		return s % k;
	};
}

function bruteKnapsack(w: number[], v: number[], W: number) {
	let best = 0;
	for (let mask = 0; mask < 1 << w.length; mask++) {
		let tw = 0;
		let tv = 0;
		for (let i = 0; i < w.length; i++) if (mask >> i & 1) (tw += w[i]), (tv += v[i]);
		if (tw <= W) best = Math.max(best, tv);
	}
	return best;
}

function bruteCoins(coins: number[], X: number) {
	let best = Infinity;
	const go = (x: number, used: number) => {
		if (used >= best) return;
		if (x === 0) best = used;
		for (const c of coins) if (c <= x) go(x - c, used + 1);
	};
	go(X, 0);
	return best;
}

const isSubsequence = (s: string, t: string) => {
	let k = 0;
	for (const ch of t) if (k < s.length && s[k] === ch) k++;
	return k === s.length;
};

describe('dp-table engine', () => {
	it('marks: active wins, then explicit marks, path, bad, reads, muted, focus', () => {
		const m = cellMarks({
			cells: [[1, 2, 3]],
			active: [0, 1],
			reads: [{ at: [0, 0] }, { at: [0, 1] }],
			path: [[0, 2]],
			focusRow: 0,
		});
		expect(m).toEqual({ '0,0': 'visited', '0,1': 'active', '0,2': 'done' });
		expect(arrowsOf({ cells: [[1, 2]], active: [0, 1], reads: [{ at: [0, 0], label: 'x' }] })).toEqual([
			{ from: [0, 0], to: [0, 1], label: 'x', mark: 'visited' },
		]);
		expect(arrowsOf({ cells: [[1]], reads: [{ at: [0, 0] }] })).toEqual([]);
	});

	it('share hash round-trips and rejects other visualizers', () => {
		const h = encodeHash('ks', '2.3.4~x', 7);
		expect(decodeHash(h, 'ks')).toMatchObject({ input: '2.3.4~x', step: 7 });
		expect(decodeHash(h, 'lcs')).toBeNull();
		expect(decodeHash('#ks=abc~-3', 'ks')).toMatchObject({ input: 'abc', step: 0 });
		// old links wrote a literal ~ inside the input: still read back whole
		expect(decodeHash('#ks=a~b~4', 'ks')).toMatchObject({ input: 'a~b', parts: ['a', 'b'], step: 4 });
		// field-based links: #id=<f1>~<f2>~<step>
		expect(decodeHash(encodeHash('ap', ['1 2', 'x~y'], 3), 'ap')).toMatchObject({ parts: ['1 2', 'x~y'], step: 3 });
		expect(decodeHash('#ks=%E0%A4~2', 'ks')).toMatchObject({ input: '', step: 2 });
	});

	it('extractBlock cuts one function', () => {
		const src = 'int a;\nvoid f() {\n    if (x) {\n    }\n}\nint b;';
		expect(extractBlock(src, 'void f()')).toBe('void f() {\n    if (x) {\n    }\n}');
	});

	it('knapsack matches brute force and the walk-back is a valid selection', () => {
		const r = rng(5);
		for (let t = 0; t < 60; t++) {
			const n = 1 + r(4);
			const w = Array.from({ length: n }, () => 1 + r(5));
			const v = Array.from({ length: n }, () => 1 + r(9));
			const W = r(8);
			const steps = collect(knapsack(w, v, W));
			const last = steps.at(-1)!;
			expect(last.state.cells[n][W]).toBe(bruteKnapsack(w, v, W));
			const taken = String(last.vars!.taken).split(', ').filter((x) => x !== '—').map(Number);
			expect(taken.reduce((s, i) => s + w[i - 1], 0)).toBeLessThanOrEqual(W);
			expect(taken.reduce((s, i) => s + v[i - 1], 0)).toBe(bruteKnapsack(w, v, W));
			expect(missingMessages(steps, knapsackMessages)).toEqual([]);
		}
	});

	it('LCS length matches brute force and the reconstructed string is common', () => {
		const r = rng(11);
		for (let t = 0; t < 60; t++) {
			const a = Array.from({ length: 1 + r(6) }, () => 'ABC'[r(3)]).join('');
			const b = Array.from({ length: 1 + r(6) }, () => 'ABC'[r(3)]).join('');
			const steps = collect(lcs(a, b));
			const res = String(steps.at(-1)!.args!.lcs);
			expect(res.length).toBe(lcsLength(a, b));
			expect(isSubsequence(res, a) && isSubsequence(res, b)).toBe(true);
			expect(missingMessages(steps, lcsMessages)).toEqual([]);
		}
	});

	it('coin change matches brute force, including impossible totals', () => {
		const r = rng(3);
		for (let t = 0; t < 60; t++) {
			const coins = [...new Set(Array.from({ length: 1 + r(3) }, () => 2 + r(5)))];
			const X = 1 + r(12);
			const steps = collect(coinChange(coins, X));
			const want = bruteCoins(coins, X);
			const cell = steps.at(-1)!.state.cells[0][X];
			expect(cell).toBe(want === Infinity ? '∞' : want);
			expect(missingMessages(steps, coinMessages)).toEqual([]);
		}
	});

	it('default examples have readable step counts and highlight real code lines', () => {
		const all = [
			collect(knapsack(KNAPSACK_EXAMPLE.w, KNAPSACK_EXAMPLE.v, KNAPSACK_EXAMPLE.W)),
			collect(lcs(LCS_EXAMPLE.a, LCS_EXAMPLE.b)),
			collect(coinChange(COIN_EXAMPLE.coins, COIN_EXAMPLE.X)),
		];
		for (const steps of all) {
			expect(steps.length).toBeGreaterThanOrEqual(8);
			expect(steps.length).toBeLessThanOrEqual(80);
			for (const s of steps) expect(s.line).toBeGreaterThan(0);
			expect(marksUsed(steps).length).toBeLessThanOrEqual(5);
		}
		expect(all[2].at(-1)!.vars!.used).toBe('3 + 3');
	});
});

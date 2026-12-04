import { describe, expect, it } from 'vitest';
import { bruteStep, overview, pathStep, reachableFrom, residueStep, STUCK, stuckStep } from './figures';
import {
	canTileDominoes,
	chessCounts,
	coinPiles,
	diagonalColorCounts,
	diffs,
	EXAMPLE,
	flipReachable,
	greedySimulate,
	heads,
	magicOp,
	moveCounts,
	path,
	reachTable,
	SAMPLES,
	sumOnly,
	twoRooms,
} from './model';

function rng(seed: number) {
	let s = seed;
	return (m: number) => {
		s = (s * 1103515245 + 12345) % 2 ** 31;
		return s % m;
	};
}

describe('Coin Piles', () => {
	const N = 150;
	const r = reachTable(N);
	it('the O(1) rule equals the brute force on every state up to 150', () => {
		for (let a = 0; a <= N; a++) for (let b = 0; b <= N; b++) expect(coinPiles(a, b)).toBe(r[a][b]);
	});
	it('the greedy simulation is correct, with (a + b) / 3 moves on YES', () => {
		for (let a = 0; a <= 60; a++)
			for (let b = 0; b <= 60; b++) {
				const [ok, steps] = greedySimulate(a, b);
				expect(ok).toBe(r[a][b]);
				if (ok) expect(steps).toBe((a + b) / 3);
			}
	});
	it('the invariant alone is not enough', () => {
		expect(sumOnly(2, 7) && !coinPiles(2, 7)).toBe(true);
		expect(sumOnly(1, 5) && !coinPiles(1, 5)).toBe(true);
		expect(sumOnly(0, 3) && !coinPiles(0, 3)).toBe(true);
		expect(sumOnly(5, 1) && !coinPiles(5, 1)).toBe(true);
	});
	it('samples, the worked example and the construction', () => {
		expect(SAMPLES.map(([a, b]) => coinPiles(a, b))).toEqual([true, false, true]);
		expect(moveCounts(...EXAMPLE)).toEqual({ x: 2, y: 1 });
		expect(path(...EXAMPLE)).toEqual([
			[4, 5],
			[3, 3],
			[2, 1],
			[0, 0],
		]);
		expect(moveCounts(3, 3)).toEqual({ x: 1, y: 1 });
		// the boundary: b = 2a is YES with x = a, y = 0
		expect(moveCounts(3, 6)).toEqual({ x: 3, y: 0 });
		for (let a = 0; a <= 40; a++)
			for (let b = 0; b <= 40; b++) {
				const p = path(a, b);
				expect(p !== null).toBe(r[a][b]);
				if (p) {
					expect(p[p.length - 1]).toEqual([0, 0]);
					expect(p.every(([x, y]) => x >= 0 && y >= 0)).toBe(true);
				}
			}
	});
	it('numbers of How Far It Scales', () => {
		expect(Math.floor((999999999 + 999999999) / 3)).toBe(666666666);
		expect(2 * 1e9).toBeLessThan(2 ** 31 - 1);
		expect(1e9 + 1e9).toBeLessThan(2 ** 31 - 1);
	});
});

describe('figures', () => {
	it('overview counts', () => {
		const o = overview('en');
		const vals = Object.values(o.grid.marks);
		expect(vals.filter((m) => m === 'done').length).toBe(17);
		expect(vals.filter((m) => m === 'bad').length).toBe(10);
		expect(vals.filter((m) => m === 'muted').length).toBe(54);
		expect(overview('vi').grid.rows).toEqual(o.grid.rows);
		const cells = o.grid.rows.flat();
		expect(cells.filter((c) => c === '✓').length).toBe(17);
		expect(cells.filter((c) => c === '✗').length).toBe(10);
		expect(cells.filter((c) => c === '1' || c === '2').length).toBe(54);
	});
	it('brute and residue steps agree with the invariant', () => {
		const b = bruteStep('en').grid;
		const s = residueStep('en').grid;
		b.rows.forEach((row, a) => row.forEach((v, c) => v === '✓' && expect(s.rows[a][c]).toBe(0)));
	});
	it('stuck step: reachable set of (2, 7)', () => {
		expect(STUCK).toEqual([2, 7]);
		expect(reachableFrom(2, 7)).toEqual([
			[2, 7],
			[1, 5],
			[0, 6],
			[0, 3],
		]);
		expect(Object.keys(stuckStep('vi').grid.marks).length).toBe(4);
	});
	it('path step title', () => {
		expect(pathStep('en').grid.title).toBe('(4, 5): x = 2 moves (−1, −2), then y = 1 move (−2, −1)');
	});
});

describe('Going Deeper examples', () => {
	it('two adjacent flips: the parity of heads is invariant and complete', () => {
		const reach = flipReachable('THHHT');
		expect(heads('THHHT')).toBe(3);
		expect(reach.has('TTTTT')).toBe(false);
		expect(reach.size).toBe(16);
		for (const s of reach) expect(heads(s) % 2).toBe(1);
		expect(flipReachable('HTHTT').has('TTTTT')).toBe(true);
	});
	it('mutilated chessboard', () => {
		expect(chessCounts(8, [[0, 0], [7, 7]])).toEqual({ dark: 30, light: 32 });
		expect(canTileDominoes(4, 4, [[0, 0], [3, 3]])).toBe(false);
		expect(canTileDominoes(4, 4, [[0, 0], [0, 1]])).toBe(true);
		// on 4 x 4, removing any two cells of different colors leaves a tileable board
		let pairs = 0;
		for (let p = 0; p < 16; p++)
			for (let q = p + 1; q < 16; q++) {
				const a: [number, number] = [Math.floor(p / 4), p % 4];
				const b: [number, number] = [Math.floor(q / 4), q % 4];
				if ((a[0] + a[1]) % 2 === (b[0] + b[1]) % 2) continue;
				pairs++;
				expect(canTileDominoes(4, 4, [a, b])).toBe(true);
			}
		expect(pairs).toBe(64);
	});
	it('7 x 7 minus one cell (Check Yourself 5c): tileable exactly when the cell has the corner color', () => {
		expect(chessCounts(7, [])).toEqual({ dark: 25, light: 24 });
		for (const [r, c] of [
			[0, 0],
			[0, 1],
			[3, 3],
			[2, 5],
			[1, 3],
		] as [number, number][])
			expect(canTileDominoes(7, 7, [[r, c]])).toBe((r + c) % 2 === 0);
	});
	it('Guided Exercise 3: moves (-1, -3) / (-3, -1)', () => {
		const N = 60;
		const ok: boolean[][] = Array.from({ length: N + 1 }, () => Array(N + 1).fill(false));
		ok[0][0] = true;
		for (let a = 0; a <= N; a++)
			for (let b = 0; b <= N; b++)
				if (a + b > 0) ok[a][b] = (a >= 1 && b >= 3 && ok[a - 1][b - 3]) || (a >= 3 && b >= 1 && ok[a - 3][b - 1]);
		for (let a = 0; a <= N; a++)
			for (let b = 0; b <= N; b++) {
				const rule = (3 * b - a) >= 0 && (3 * a - b) >= 0 && (3 * b - a) % 8 === 0 && (3 * a - b) % 8 === 0;
				expect(ok[a][b]).toBe(rule);
			}
		expect(ok[2][2]).toBe(false);
	});
	it('Guided Exercise 1 and 2, Check Yourself 1', () => {
		expect([coinPiles(10, 20), coinPiles(10, 21), coinPiles(11, 19), coinPiles(0, 0)]).toEqual([true, false, true, true]);
		expect(moveCounts(11, 19)).toEqual({ x: 9, y: 1 });
		expect(path(7, 8)).toEqual([[7, 8], [6, 6], [5, 4], [4, 2], [2, 1], [0, 0]]);
		expect(Array.from({ length: 10 }, (_, i) => i + 1).reduce((x, y) => x + y)).toBe(55);
		expect(coinPiles(5, 1)).toBe(false);
	});
	it('10 x 10 with 1 x 4 tiles: four diagonal colors are unequal', () => {
		expect(diagonalColorCounts(10, 4)).toEqual([25, 26, 25, 24]);
	});
	it('Magic Stones: the operation swaps two neighboring differences', () => {
		const r = rng(7);
		for (let it = 0; it < 300; it++) {
			const c = Array.from({ length: 3 + r(6) }, () => r(20));
			const i = 1 + r(c.length - 2);
			const d0 = diffs(c);
			const d1 = diffs(magicOp(c, i));
			const sw = d0.slice();
			[sw[i - 1], sw[i]] = [sw[i], sw[i - 1]];
			expect(d1).toEqual(sw);
			expect(magicOp(c, i)[0]).toBe(c[0]);
			expect(magicOp(c, i)[c.length - 1]).toBe(c[c.length - 1]);
		}
		expect(magicOp([7, 2, 4, 12], 1)).toEqual([7, 9, 4, 12]);
		expect(diffs([7, 2, 4, 12])).toEqual([-5, 2, 8]);
		expect(diffs([7, 9, 4, 12])).toEqual([2, -5, 8]);
	});
	it('two rooms: edges inside rooms drop on every move, so at most m moves', () => {
		const r = rng(3);
		for (let it = 0; it < 200; it++) {
			const n = 2 + r(9);
			const edges: [number, number][] = [];
			for (let u = 0; u < n; u++) for (let v = u + 1; v < n; v++) if (r(2)) edges.push([u, v]);
			const room = Array.from({ length: n }, () => r(2));
			const { moves, inside } = twoRooms(n, edges, room);
			expect(moves).toBeLessThanOrEqual(edges.length);
			for (let k = 1; k < inside.length; k++) expect(inside[k]).toBeLessThan(inside[k - 1]);
		}
	});
});

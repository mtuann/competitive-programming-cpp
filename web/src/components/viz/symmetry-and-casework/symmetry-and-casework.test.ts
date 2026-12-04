import { describe, expect, it } from 'vitest';
import { answersStep, casesStep, gapFigure, layerStep, overview, reflectStep } from './figures';
import { brute, grid, int32Square, layerCells, noReflect, PICTURE, SAMPLE, solve, spiral, strictCases } from './model';

describe('Number Spiral model', () => {
	it('the brute force draws the statement picture and answers the sample', () => {
		expect(grid(5)).toEqual(PICTURE);
		for (const q of SAMPLE) expect(brute(q.y, q.x)).toBe(q.out);
	});

	it('every layer has 2z - 1 cells, each cell once', () => {
		for (let z = 1; z <= 30; z++) {
			const cells = layerCells(z);
			expect(cells.length).toBe(2 * z - 1);
			expect(new Set(cells.map(([y, x]) => `${y},${x}`)).size).toBe(2 * z - 1);
			for (const [y, x] of cells) expect(Math.max(y, x)).toBe(z);
		}
	});

	it('the formula equals the brute force on the 40 x 40 corner', () => {
		for (let y = 1; y <= 40; y++) for (let x = 1; x <= 40; x++) expect(spiral(y, x)).toBe(brute(y, x));
	});

	it('symmetry: an odd layer is the reflection of the even pattern', () => {
		// in a layer of either parity, the k-th cell of the walk is the reflection of the k-th cell of the other order
		for (let z = 1; z <= 20; z++) {
			const cells = layerCells(z);
			const evenOrder: [number, number][] = [];
			for (let y = 1; y <= z; y++) evenOrder.push([y, z]);
			for (let x = z - 1; x >= 1; x--) evenOrder.push([z, x]);
			cells.forEach(([y, x], k) => (z % 2 === 0 ? expect([y, x]).toEqual(evenOrder[k]) : expect([x, y]).toEqual(evenOrder[k])));
		}
	});

	it('the two cases cover every cell of a layer exactly once (corner in case 1)', () => {
		for (let z = 1; z <= 20; z++) {
			let col = 0;
			let row = 0;
			for (const [y, x] of layerCells(z)) (solve(y, x).kase === 'column' ? col++ : row++);
			expect(col).toBe(z);
			expect(row).toBe(z - 1);
		}
		expect(solve(4, 4)).toMatchObject({ kase: 'column', value: 13 });
		expect(solve(2, 3)).toMatchObject({ z: 3, reflected: true, ny: 3, nx: 2, kase: 'row', value: 8 });
		expect(solve(4, 2)).toMatchObject({ z: 4, reflected: false, kase: 'row', value: 15 });
		expect(solve(1, 1)).toMatchObject({ z: 1, kase: 'column', value: 1 });
	});

	it('wrong reasoning: the numbers the page prints', () => {
		// 1: strict cases miss exactly the diagonal
		for (let y = 1; y <= 12; y++) for (let x = 1; x <= 12; x++) expect(strictCases(y, x) === null).toBe(x === y);
		expect(strictCases(1, 1)).toBeNull();
		// 2: no reflection fails the first sample query, right on even layers
		expect(noReflect(2, 3)).toBe(6);
		expect(noReflect(4, 2)).toBe(15);
		expect(noReflect(3, 1)).toBe(9);
		expect(spiral(3, 1)).toBe(5);
		// 3: int overflow from z = 46341 on
		expect(int32Square(46340)).toBe(46340 * 46340);
		expect(int32Square(46341)).not.toBe(46341 * 46341);
		expect(int32Square(50000)).toBe(-1794967296);
		// the largest answer
		expect(BigInt(1e9) * BigInt(1e9)).toBe(10n ** 18n);
		expect(solve(1e9, 1)).toMatchObject({ kase: 'row', value: 1e18 }); // z² at (1e9, 1): the largest answer
		// edge cases quoted on the page
		expect(spiral(50000, 50000)).toBe(2499950001);
		expect(spiral(1, 2)).toBe(2);
		expect(spiral(2, 1)).toBe(4);
		expect(spiral(5, 5)).toBe(21);
		expect(spiral(6, 6)).toBe(31);
	});

	it('variants quoted on the page', () => {
		// Watermelon: w even and w > 2
		for (let w = 1; w <= 100; w++) {
			let ok = false;
			for (let a = 2; a < w; a += 2) if ((w - a) % 2 === 0 && w - a > 0) ok = true;
			expect(ok).toBe(w % 2 === 0 && w > 2);
		}
		// CSES Permutations: beautiful permutations exist for n = 1 and n >= 4 only (checked to n = 8)
		const perms = (n: number): number[][] => {
			if (n === 0) return [[]];
			const out: number[][] = [];
			for (const p of perms(n - 1)) for (let i = 0; i <= p.length; i++) out.push([...p.slice(0, i), n, ...p.slice(i)]);
			return out;
		};
		const beautiful = (p: number[]) => p.every((v, i) => i === 0 || Math.abs(v - p[i - 1]) !== 1);
		for (let n = 1; n <= 8; n++) expect(perms(n).some(beautiful)).toBe(n === 1 || n >= 4);
		for (let n = 4; n <= 40; n++) {
			const p = [...Array.from({ length: Math.floor(n / 2) }, (_, i) => 2 * (i + 1)), ...Array.from({ length: Math.ceil(n / 2) }, (_, i) => 2 * i + 1)];
			expect(beautiful(p)).toBe(true);
		}
		// triangle by sorting: one inequality after sorting equals the three inequalities
		for (let a = 1; a <= 8; a++)
			for (let b = 1; b <= 8; b++)
				for (let c = 1; c <= 8; c++) {
					const [p, q, r] = [a, b, c].sort((u, v) => u - v);
					expect(p + q > r).toBe(a + b > c && a + c > b && b + c > a);
				}
		// ordered pairs (i, j), i != j, with a symmetric condition = 2 * unordered pairs
		const n = 7;
		let ordered = 0;
		let unordered = 0;
		for (let i = 1; i <= n; i++)
			for (let j = 1; j <= n; j++) {
				if (i === j || (i + j) % 3 !== 0) continue;
				ordered++;
				if (i < j) unordered++;
			}
		expect(ordered).toBe(2 * unordered);
	});
});

describe('figures', () => {
	it('print the model numbers', () => {
		const o = overview('en');
		expect(o.spiral.rows).toEqual(PICTURE);
		expect(o.mirror.rows[0]).toEqual([1, 4, 5, 16, 17]);
		expect(o.spiral.marks['0,0']).toBe('candidate');
		expect(o.spiral.marks['0,1']).toBe('visited');
		const l = layerStep('en');
		expect(l.caption).toBe('Query (2, 3): z = max(y, x) = 3, and layer 3 holds 5..9.');
		expect(l.marks['1,2']).toBe('active');
		expect(l.marks['0,0']).toBe('muted');
		const r = reflectStep('en');
		expect(r.marks['2,1']).toBe('active');
		expect(r.rows[2]).toEqual([5, 6, 7, 12, 23].map((_, c) => PICTURE[c][2]));
		expect(r.rows[2][1]).toBe(8);
		const c = casesStep('en');
		expect(c.caption).toContain('from 10 at the top to 13 at the corner');
		expect(c.caption).toContain('up to 16 at x = 1');
		expect(c.marks['3,3']).toBe('visited');
		expect(c.marks['3,0']).toBe('candidate');
		expect(answersStep('en').caption).toBe('The sample queries: (2, 3) → 8, (1, 1) → 1, (4, 2) → 15.');
		const g = gapFigure('en');
		expect(g.caption).toContain('the 5 diagonal cells');
		expect(g.rows[0][0]).toBe('?');
		expect(gapFigure('vi').caption).toContain('5 ô trên đường chéo');
	});
});

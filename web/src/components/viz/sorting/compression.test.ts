import { describe, expect, it } from 'vitest';
import { compress, gapFigure, lowerBound, paintCells, paintCompressed, POSTERS, rankFigure } from './compression';

describe('coordinate compression figures (the numbers printed on the page)', () => {
	it('ranks of 100 5 1e9 5 42', () => {
		const f = rankFigure('en');
		expect(f.ranks).toEqual([2, 0, 3, 0, 1]);
		expect(f.xs).toEqual([5, 42, 100, 1_000_000_000]);
		expect(f.values.subs).toEqual(['→ 2', '→ 0', '→ 3', '→ 0', '→ 1']);
		// "lower_bound of 10 (never added) returns 1, the rank of 42"
		expect(lowerBound(f.xs, 10)).toBe(1);
	});

	it('posters: the gap bug hides P1, r + 1 keeps it', () => {
		expect(paintCells()).toEqual([1, 1, 1, 1, 0, 2, 2, 2, 2, 2]);
		const bug = paintCompressed(POSTERS, false);
		expect(bug.xs).toEqual([1, 4, 6, 10]);
		expect(bug.shown).toEqual([1, 1, 2, 2]);
		expect(bug.visible).toBe(2);
		const fix = paintCompressed(POSTERS, true);
		expect(fix.xs).toEqual([1, 5, 6, 11]);
		expect(fix.blocks).toEqual([[1, 5], [5, 6], [6, 11]]);
		expect(fix.shown).toEqual([1, 0, 2]);
		expect(fix.visible).toBe(3);
		const g = gapFigure('en', false);
		expect(g.trueVisible).toBe(3);
		expect(g.rows[0]).toEqual(['P2', 'P2', 'P2', 'P2', 'P2 ✗', 'P3', 'P3', 'P3', 'P3', 'P3']);
		expect(gapFigure('en', true).rows[0].filter((c) => c.includes('✗'))).toEqual([]);
		expect(Object.entries(g.marks).filter(([k, m]) => k.startsWith('0,') && m === 'bad').map(([k]) => k)).toEqual(['0,4']);
		expect(Object.values(gapFigure('vi', true).marks).filter((m) => m === 'bad')).toEqual([]);
	});

	it('random: ranks keep order, r + 1 blocks match cell painting', () => {
		let seed = 7;
		const rnd = (m: number) => ((seed = (seed * 1103515245 + 12345) % 2147483648), seed % m);
		for (let round = 0; round < 500; round++) {
			const a = Array.from({ length: 1 + rnd(8) }, () => rnd(6));
			const { xs, ranks } = compress(a);
			a.forEach((x, i) => a.forEach((y, j) => expect(x < y).toBe(ranks[i] < ranks[j])));
			ranks.forEach((r, i) => expect(xs[r]).toBe(a[i]));
			const posters = Array.from({ length: 1 + rnd(4) }, () => {
				const l = 1 + rnd(10);
				const r = 1 + rnd(10);
				return [Math.min(l, r), Math.max(l, r)] as [number, number];
			});
			const truth = new Set(paintCells(posters, 10).filter((p) => p >= 0)).size;
			expect(paintCompressed(posters, true).visible).toBe(truth);
		}
	});
});

import { describe, expect, it } from 'vitest';
import { seeded } from '../kit/stepper/rng';
import { QUERY, SAMPLE, WHOLE, eulerCount, floodRegions, rainbowMatrix, riverGrid, type Rect } from './euler';

describe('graph-modeling: Euler formula figures', () => {
	it('numbers printed on the page', () => {
		const cells: [number, number][] = [];
		for (let r = 1; r <= 6; r += 1) for (let c = 1; c <= 4; c += 1) if (SAMPLE.river[r][c]) cells.push([r, c]);
		expect(cells).toEqual([[2, 2], [2, 3], [3, 3], [4, 2], [4, 3], [5, 2]]);
		expect(eulerCount(SAMPLE, QUERY)).toEqual({ V: 4, E: 1, blocks: 0, hole: 0, regions: 3 });
		expect(eulerCount(SAMPLE, WHOLE)).toEqual({ V: 18, E: 19, blocks: 1, hole: 1, regions: 1 });
		// the four sample queries: 0 2 1 3
		const qs: Rect[] = [
			{ ar: 2, ac: 3, br: 2, bc: 3 },
			{ ar: 3, ac: 2, br: 4, bc: 4 },
			{ ar: 5, ac: 3, br: 6, bc: 4 },
			{ ar: 1, ac: 2, br: 5, bc: 3 },
		];
		expect(qs.map((q) => eulerCount(SAMPLE, q).regions)).toEqual([0, 2, 1, 3]);
		expect(eulerCount(SAMPLE, qs[1])).toMatchObject({ V: 3, E: 1, blocks: 0 });
		expect(eulerCount(SAMPLE, qs[2])).toMatchObject({ V: 4, E: 4, blocks: 1 });
		const m = rainbowMatrix('en', QUERY);
		expect(m.rows[0]).toEqual(['', 'R1', 'R1', '']);
		expect(m.rows[2]).toEqual(['', 'R2', '≈', '']);
		expect(m.rows[4]).toEqual(['', '≈', 'R3', '']);
		expect(m.caption).toContain('3 land regions');
		expect(rainbowMatrix('vi', WHOLE).caption).toContain('1 vùng đất');
	});

	it('V - E + blocks + hole = number of flood-fill regions on random serpents', () => {
		const rand = seeded(2017);
		for (let t = 0; t < 400; t += 1) {
			const R = 1 + Math.floor(rand() * 7);
			const C = 1 + Math.floor(rand() * 7);
			let r = 1 + Math.floor(rand() * R);
			let c = 1 + Math.floor(rand() * C);
			const sr = r;
			const sc = c;
			let moves = '';
			const M = Math.floor(rand() * 16);
			while (moves.length < M && R * C > 1) {
				const ch = 'NSEW'[Math.floor(rand() * 4)];
				const nr = r + Number(ch === 'S') - Number(ch === 'N');
				const nc = c + Number(ch === 'E') - Number(ch === 'W');
				if (nr < 1 || nr > R || nc < 1 || nc > C) continue;
				r = nr;
				c = nc;
				moves += ch;
			}
			const g = riverGrid(R, C, sr, sc, moves);
			for (let k = 0; k < 6; k += 1) {
				const a = 1 + Math.floor(rand() * R);
				const b = 1 + Math.floor(rand() * R);
				const x = 1 + Math.floor(rand() * C);
				const y = 1 + Math.floor(rand() * C);
				const q = k === 0 ? { ar: 1, ac: 1, br: R, bc: C } : { ar: Math.min(a, b), ac: Math.min(x, y), br: Math.max(a, b), bc: Math.max(x, y) };
				expect(eulerCount(g, q).regions).toBe(floodRegions(g, q).count);
			}
		}
	});
});

import { describe, expect, it } from 'vitest';
import { seeded } from '../kit/stepper/rng';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import { captionOf } from '../kit/stepper/demo';
import * as F from './figures';
import { EXAMPLE, L, countFaces, drawingDemo, drawingSteps, planarError, planarFaces, type Drawing } from './drawing';
import { eulerCount, riverGrid } from './euler';

const stats = (d: Drawing) => {
	const { faces, comps } = countFaces(d.pts.length, d.edges);
	return { V: d.pts.length, E: d.edges.length, F: faces, C: comps };
};

describe('planar-graphs: drawings', () => {
	it('code panel finds every line', () => {
		for (const [k, v] of Object.entries(L)) expect(v, k).toBeGreaterThan(0);
	});

	it('player contract and input errors', () => {
		checkDemoContract(expect as never, drawingDemo, { minSteps: 8, maxSteps: 20 });
		const p = '0 0, 8 0, 8 8, 0 8';
		checkErrors(expect as never, drawingDemo, [
			{ p: '1 2, 3', e: '' },
			{ p: '', e: '' },
			{ p: '0 0, 12 0', e: '1-2' },
			{ p, e: '1-7' },
			{ p, e: '1-3 2-4' },
			{ p, e: '1-2 2-1' },
			{ p: '0 0, 0 0', e: '' },
			{ p: '0 0, 4 4, 8 8', e: '1-3' },
		]);
	});

	it('worked example: numbers printed on the page', () => {
		const st = F.run();
		expect(st.length).toBe(10);
		const row = (k: number) => stats({ pts: EXAMPLE.pts, edges: EXAMPLE.edges.slice(0, k) });
		expect(row(F.STEP.start)).toEqual({ V: 7, E: 0, F: 1, C: 7 });
		expect(row(F.STEP.tree)).toEqual({ V: 7, E: 3, F: 1, C: 4 });
		expect(row(F.STEP.square)).toEqual({ V: 7, E: 4, F: 2, C: 4 });
		expect(row(F.STEP.diagonal)).toEqual({ V: 7, E: 5, F: 3, C: 4 });
		expect(row(F.STEP.inner)).toEqual({ V: 7, E: 7, F: 3, C: 2 });
		expect(row(F.STEP.triangle)).toEqual({ V: 7, E: 8, F: 4, C: 2 });
		expect(st.map((s) => s.msg)).toEqual(['start', 'join', 'join', 'join', 'close', 'close', 'join', 'join', 'close', 'done']);
		expect(captionOf(drawingDemo.messages, st[9], 'en')).toBe('All edges drawn: V = 7, E = 8, C = 2, so F = E − V + C + 1 = 4: 3 bounded and the outer one.');
	});

	it('guided exercise answers', () => {
		const ex = (edges: [number, number][], pts = EXAMPLE.pts) => {
			expect(planarError({ pts, edges })).toBe(null);
			return stats({ pts, edges });
		};
		// 2: another order, same end
		expect(ex([...EXAMPLE.edges].reverse())).toEqual({ V: 7, E: 8, F: 4, C: 2 });
		// 3: the edge 2-6 joins the pieces, then 2-7 closes a cycle
		expect(ex([...EXAMPLE.edges, [2, 6]])).toEqual({ V: 7, E: 9, F: 4, C: 1 });
		expect(ex([...EXAMPLE.edges, [2, 6], [2, 7]])).toEqual({ V: 7, E: 10, F: 5, C: 1 });
		// 4: the other diagonal crosses the first one; with a point at (4, 4) it is planar again
		expect(planarError({ pts: EXAMPLE.pts, edges: [...EXAMPLE.edges, [2, 4]] })).toBe('cross');
		const split: [number, number][] = [[1, 2], [2, 3], [3, 4], [4, 1], [1, 8], [8, 3], [2, 8], [8, 4], [5, 6], [6, 7], [7, 5]];
		expect(ex(split, [...EXAMPLE.pts, [4, 4]])).toEqual({ V: 8, E: 11, F: 6, C: 2 });
	});

	it('faces of the example: walks, areas and the hole', () => {
		const f = planarFaces(EXAMPLE);
		expect(f.faces).toBe(4);
		expect(f.walks.length).toBe(5);
		const named = f.walks.map((w, k) => ({ w: w.join('-'), area: f.walkArea[k], face: f.walkFace[k] }));
		expect(named).toEqual([
			{ w: '1-2-3', area: 64, face: 1 },
			{ w: '2-1-4-3', area: -128, face: 0 },
			{ w: '3-4-1', area: 64, face: 2 },
			{ w: '5-6-7', area: 4, face: 3 },
			{ w: '6-5-7', area: -4, face: 1 },
		]);
		expect(f.area2).toEqual([0, 60, 64, 4]);
		expect(f.left[0]).toBe(1);
	});

	it('random drawings: walks = Euler', () => {
		const rand = seeded(1752);
		for (let t = 0; t < 300; t += 1) {
			const d = drawingDemo.random(rand);
			const f = planarFaces(d);
			const s = stats(d);
			expect(f.faces).toBe(s.E - s.V + s.C + 1);
			expect(s.F).toBe(f.faces);
			expect([...drawingSteps(d, 'vi')].length).toBe(d.edges.length + 2);
		}
	});

	it('counterexample: crossing diagonals', () => {
		const { V, E, C, seen } = F.CROSSED;
		expect(E - V + C + 1).toBe(4);
		expect(planarFaces(F.SPLIT).faces).toBe(seen);
		expect(stats(F.SPLIT)).toEqual({ V: 5, E: 8, F: 5, C: 1 });
	});
});

describe('planar-graphs: grids', () => {
	it('overview: 18 - 19 + 1 + 1 = 1', () => {
		for (const lang of ['en', 'vi'] as const) {
			const f = F.overview(lang);
			expect(f.stats!.map((s) => s.value)).toEqual([18, 19, 1, 1, 1]);
			expect(f.scene.segments!.filter((s) => !s.dashed).length).toBe(19);
			expect(f.scene.points!.filter((p) => !p.mark).length).toBe(18);
			expect(f.scene.polygons![0].pts.length).toBe(F.HOLE_WALK_LENGTH);
		}
	});

	it('V - E + blocks = regions - holes on any grid; holes = 8-connected groups of other cells off the border', () => {
		const rand = seeded(8);
		for (let t = 0; t < 500; t += 1) {
			const R = 1 + Math.floor(rand() * 7);
			const C = 1 + Math.floor(rand() * 7);
			const p = rand();
			const g = riverGrid(R, C, 1, 1, '');
			for (let r = 1; r <= R; r += 1) for (let c = 1; c <= C; c += 1) g.river[r][c] = rand() < p;
			const q = { ar: 1, ac: 1, br: R, bc: C };
			const e = eulerCount(g, q);
			const groups = (wet: boolean, dirs: number[][]) => {
				const seen = new Set<string>();
				let all = 0;
				let inner = 0;
				for (let r = 1; r <= R; r += 1)
					for (let c = 1; c <= C; c += 1) {
						if (g.river[r][c] !== wet || seen.has(`${r},${c}`)) continue;
						all += 1;
						let border = false;
						const st = [[r, c]];
						seen.add(`${r},${c}`);
						while (st.length) {
							const [x, y] = st.pop()!;
							if (x === 1 || y === 1 || x === R || y === C) border = true;
							for (const [dx, dy] of dirs) {
								const [nx, ny] = [x + dx, y + dy];
								if (nx < 1 || ny < 1 || nx > R || ny > C || g.river[nx][ny] !== wet || seen.has(`${nx},${ny}`)) continue;
								seen.add(`${nx},${ny}`);
								st.push([nx, ny]);
							}
						}
						if (!border) inner += 1;
					}
				return { all, inner };
			};
			const four = [[1, 0], [-1, 0], [0, 1], [0, -1]];
			const eight = [...four, [1, 1], [1, -1], [-1, 1], [-1, -1]];
			expect(e.V - e.E + e.blocks).toBe(groups(false, four).all - groups(true, eight).inner);
		}
	});

	it('a connected river of k cells spoils at most 3k + 1 pairs and 2k + 2 blocks', () => {
		const rand = seeded(5);
		let tight = 0;
		for (let t = 0; t < 400; t += 1) {
			const cells = new Set(['0,0']);
			let [r, c] = [0, 0];
			for (let i = Math.floor(rand() * 40); i > 0; i -= 1) {
				const d = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(rand() * 4)];
				r += d[0];
				c += d[1];
				cells.add(`${r},${c}`);
			}
			const pairs = new Set<string>();
			const blocks = new Set<string>();
			for (const s of cells) {
				const [x, y] = s.split(',').map(Number);
				pairs.add(`h${x},${y}`).add(`h${x},${y - 1}`).add(`v${x},${y}`).add(`v${x - 1},${y}`);
				blocks.add(`${x},${y}`).add(`${x - 1},${y}`).add(`${x},${y - 1}`).add(`${x - 1},${y - 1}`);
			}
			const k = cells.size;
			expect(pairs.size).toBeLessThanOrEqual(3 * k + 1);
			expect(blocks.size).toBeLessThanOrEqual(2 * k + 2);
			if (pairs.size === 3 * k + 1 && blocks.size === 2 * k + 2) tight += 1;
		}
		expect(tight).toBeGreaterThan(0);
	});

	it('Paint by Letters: the 3 x 3 canvas', () => {
		const { V, E, C, regions } = F.borderCount(F.LETTERS);
		expect({ V, E, C, regions }).toEqual({ V: 16, E: 18, C: 2, regions: 4 });
		expect(F.borders('vi').stats!.map((s) => s.value)).toEqual([16, 18, 2, 4]);
	});
});

describe('planar-graphs: the dual and the scale', () => {
	it('minimum cut = shortest dual path', () => {
		const { dist } = F.dualNet();
		expect(dist).toEqual({ A: 0, L: 1, R: 3, B: 4 });
		expect(F.bruteCut()).toEqual({ best: 4, side: [1, 4] });
		F.dualFigure('en');
		F.faceWalks('vi');
		F.crossing('en');
	});

	it('How Far It Scales', () => {
		const s = F.scale();
		expect(s.points).toBe(600009);
		expect(s.depth).toBe(19);
		expect(s.nodes).toBe(11400171);
		expect(Math.round(s.bytes / 1e6)).toBe(137);
		expect(s.visits).toBe(60800000);
		expect(s.flood).toBe(4e15);
	});
});

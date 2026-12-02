import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { seeded } from '../kit/stepper/rng';
import { collect } from '../kit/types';
import { randomGraph } from '../engines/graph-algo/parse';
import { compDef, compLines } from './components';
import { floodDef, floodLines } from './flood';
import { compResult, diagonalModel, floodFrames, floodResult, floodRun, mapMatrix, roomMatrix } from './figures';
import { gridModel, randomMap, roomsBrute } from './grid-model';

describe('graph-modeling figures', () => {
	it('worked example numbers printed on the page', () => {
		expect(mapMatrix('en').rows).toEqual([
			[0, 1, '#', 2, 3],
			[4, '#', '#', 5, '#'],
			['#', 6, 7, '#', 8],
		]);
		const r = floodResult();
		expect(r.rooms).toBe(4);
		expect(r.room).toEqual([1, 1, 2, 2, 1, 2, 3, 3, 4]);
		expect(roomMatrix('vi').rows[2]).toEqual(['#', 'R3', 'R3', '#', 'R4']);
		const f = floodFrames();
		expect(f.count).toBe(19);
		const st = floodRun();
		expect(st[f.popZero].args).toMatchObject({ list: '4, 1' });
		expect(st[f.roomOneDone].msg).toBe('skip');
		expect(st[f.skipFour].args).toEqual({ v: 4, k: 1 });
		expect(st[f.lastRoom].args).toMatchObject({ v: 8, rooms: 4 });
		expect(gridModel(['..#..', '.##.#', '#..#.']).input.edges.length).toBe(5);
		expect(st.filter((s) => s.msg === 'skip').map((s) => s.args?.v)).toEqual([1, 3, 4, 5, 7]);
		expect(st.filter((s) => s.msg === 'pop' || s.msg === 'leaf').length).toBe(9);
		expect(diagonalModel('en').rooms4).toBe(2);
		expect(roomsBrute(['#.', '.#'])).toBe(2);
		const c = compResult();
		expect(c.reps).toEqual([1, 3, 4, 8]); // cities, 1-based as printed by buildingroads.cpp
		expect(c.k).toBe(3);
	});
	it('flood fill = brute force on random maps; components = number of labels', () => {
		const rand = seeded(11);
		for (let t = 0; t < 300; t += 1) {
			const map = randomMap(rand);
			const st = collect(floodDef.run(gridModel(map).input, {}), 2000);
			expect((st[st.length - 1].state.result as { rooms: number }).rooms).toBe(roomsBrute(map));
			expect(missingMessages(st, floodDef.messages)).toEqual([]);
		}
		for (let t = 0; t < 200; t += 1) {
			const g = randomGraph(rand, { directed: false, weighted: false });
			const st = collect(compDef.run(g, {}), 2000);
			const label = Array.from({ length: g.n }, (_, v) => v);
			for (let ch = true; ch; ) {
				ch = false;
				for (const e of g.edges) {
					const x = Math.min(label[e.u], label[e.v]);
					if (label[e.u] !== x || label[e.v] !== x) (label[e.u] = label[e.v] = x), (ch = true);
				}
			}
			expect((st[st.length - 1].state.result as { k: number }).k).toBe(new Set(label).size - 1);
			expect(missingMessages(st, compDef.messages)).toEqual([]);
		}
	});
	it('code lines, message tables, step counts', () => {
		for (const t of [floodLines, compLines]) for (const [k, v] of Object.entries(t)) expect(v, k).toBeGreaterThan(0);
		for (const d of [floodDef, compDef]) {
			expect(Object.keys(d.messages.en).sort()).toEqual(Object.keys(d.messages.vi).sort());
			const n = collect(d.run(d.example, {}), 2000).length;
			expect(n).toBeGreaterThanOrEqual(8);
			expect(n).toBeLessThanOrEqual(80);
		}
	});
});

describe('memory at the real limits (How Far It Scales)', () => {
	it('bytes printed on the page', () => {
		const N = 1000 * 1000;
		expect(N).toBe(1_000_000); // grid of char: 1 MB
		expect(8 * N).toBe(8_000_000); // explicit stack of (int, int): 8 MB
		expect(24 * N).toBe(24_000_000); // explicit model: vector headers
		expect(4 * 4 * N).toBe(16_000_000); // explicit model: up to 4e6 int entries
		// recursive flood fill on an all-floor 1000 x 1000 grid (up, down, left, right): simulate the call depth
		const n = 1000;
		const seen = new Uint8Array(N);
		const cell = new Int32Array(N);
		const dir = new Uint8Array(N);
		const dr = [-1, 1, 0, 0], dc = [0, 0, -1, 1];
		let top = 0, maxDepth = 1;
		cell[0] = 0; seen[0] = 1;
		while (top >= 0) {
			if (dir[top] === 4) { top--; continue; }
			const d = dir[top]++;
			const r = Math.floor(cell[top] / n) + dr[d], c = (cell[top] % n) + dc[d];
			if (r < 0 || r >= n || c < 0 || c >= n || seen[r * n + c]) continue;
			seen[r * n + c] = 1;
			top++; cell[top] = r * n + c; dir[top] = 0;
			maxDepth = Math.max(maxDepth, top + 1);
		}
		expect(maxDepth).toBe(N); // 1e6 nested calls
	});
});

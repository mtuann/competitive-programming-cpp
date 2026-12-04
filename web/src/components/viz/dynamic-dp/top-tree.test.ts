import { describe, expect, it } from 'vitest';
import { randInt, seeded } from '../kit/stepper/rng';
import { bruteHash, EXAMPLE, MOD, TopTree, topTreeFigures } from './top-tree';

describe('static top tree model (static-top-tree.cpp, ABC351 G demo DP)', () => {
	it('matches the definition after every update on random trees', () => {
		const r = seeded(17);
		for (let k = 0; k < 400; k++) {
			const n = randInt(r, 1, 16);
			const parent = [0, 0];
			for (let v = 2; v <= n; v++) parent.push(k % 3 === 0 ? v - 1 : randInt(r, 1, v - 1));
			const A = [0, ...Array.from({ length: n }, () => (k % 2 ? randInt(r, 0, 2) : randInt(r, 0, MOD - 1)))];
			const tt = new TopTree(parent, A);
			expect(tt.answer()).toBe(bruteHash(parent, A));
			for (let q = 0; q < 6; q++) {
				const v = randInt(r, 1, n);
				A[v] = randInt(r, 0, 5);
				const path = tt.set(v, A[v]);
				expect(tt.answer()).toBe(bruteHash(parent, A));
				expect(path.length).toBeLessThanOrEqual(tt.depth() + 1);
			}
		}
	});
	it('prints the numbers of the worked example', () => {
		for (const lang of ['en', 'vi'] as const) {
			const f = topTreeFigures(lang);
			expect(f.numbers).toEqual({
				answerBefore: 315,
				answerAfter: 75,
				clusters: 11,
				depth: 4,
				recomputed: 5,
				heavy: [2, 4, 6],
				rootBefore: [72, 315],
				rootAfter: [12, 75],
			});
			expect(f.tree.nodes).toHaveLength(6);
			expect(f.clusters.nodes).toHaveLength(11);
			expect(f.updated.nodes.filter((x) => x.badge)).toHaveLength(5);
			// the update path, bottom first: vertex 5, add_edge, add_vertex 2, compress {2,4,5}, root
			expect(f.table.rowHeaders).toEqual(['vertex 5', 'add_edge', 'add_vertex 2', 'compress', 'compress']);
			expect(f.table.cells.map((c) => c[2])).toEqual(['(a, b) = (1, 1)', '∏ = 1', '(a, b) = (1, 2)', '(a, b) = (1, 6)', '(a, b) = (12, 75)']);
			expect(f.table.cells.map((c) => c[1])).toEqual(['(a, b) = (1, 6)', '∏ = 6', '(a, b) = (6, 2)', '(a, b) = (6, 26)', '(a, b) = (72, 315)']);
		}
	});
	it('the hash values of the example by hand: f = (315, 26, 12, 4, 6, 7)', () => {
		expect(bruteHash(EXAMPLE.parent, EXAMPLE.A)).toBe(315);
		const A = EXAMPLE.A.slice();
		A[5] = 1;
		expect(bruteHash(EXAMPLE.parent, A)).toBe(75);
	});
	it('a division-based update fails where the static top tree does not (A = 1 1 0 1, then A_3 = 5)', () => {
		// tree 1-2, 1-3, 2-4: f(3) = 0 makes the light product of vertex 1 zero; "multiply by new / old" cannot undo it
		const parent = [0, 0, 1, 1, 2];
		const A = [0, 1, 1, 0, 1];
		const tt = new TopTree(parent, A);
		expect(tt.answer()).toBe(1);
		tt.set(3, 5);
		expect(tt.answer()).toBe(11);
		expect(bruteHash(parent, [0, 1, 1, 5, 1])).toBe(11);
	});
});

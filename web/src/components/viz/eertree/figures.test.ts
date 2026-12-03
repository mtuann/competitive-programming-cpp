import { describe, expect, it } from 'vitest';
import { counterexample, depthTable, finalState, overview, reuseFigure, scale, stepFigure, WORKED_STRING } from './figures';

describe('overview figure', () => {
	it('draws the eertree of "aba": two roots and three palindromes', () => {
		const fig = overview('en');
		expect(fig.graph.nodes.length).toBe(5);
		expect(fig.graph.nodes[0].sub).toContain('−1');
		// three transitions (a, b under the roots, a under "b") and three suffix links
		expect(fig.graph.edges.filter((e) => !e.dashed).length).toBe(3);
		expect(fig.graph.edges.filter((e) => e.dashed).length).toBe(3);
	});

	it('translates its title', () => {
		expect(overview('vi').title).toContain('xâu đối xứng');
	});
});

describe('step figures', () => {
	it('shows the suffix-link walk 7 → 4 → 2', () => {
		const fig = stepFigure('walk', 'en');
		const visited = fig.graph.nodes.filter((n) => n.mark === 'visited').map((n) => n.id);
		const stop = fig.graph.nodes.filter((n) => n.mark === 'bad').map((n) => n.id);
		expect(visited).toEqual([4, 7]); // nodes are listed by id; the walk order is 7 -> 4 -> 2
		expect(stop).toEqual([2]);
	});

	it('creates node 8 for "bab"', () => {
		const fig = stepFigure('create', 'en');
		const fresh = fig.graph.nodes.find((n) => n.mark === 'active')!;
		expect(fresh.id).toBe(8);
		expect(fresh.sub).toBe('bab · 3');
	});

	it('finds the suffix link with the second walk through the even root', () => {
		const fig = stepFigure('link', 'en');
		expect(fig.graph.nodes.filter((n) => n.mark === 'visited').map((n) => n.id)).toEqual([0, 1]); // walk order 1 -> 0
		const link = fig.graph.edges.find((e) => e.dashed && e.from === 8)!;
		expect(link.to).toBe(3);
	});

	it('ends with nine nodes', () => {
		const fig = stepFigure('done', 'en');
		expect(fig.graph.nodes.length).toBe(9);
		expect(finalState(WORKED_STRING).nodes.length).toBe(9);
	});

	it('has a language for every step', () => {
		for (const key of ['append', 'walk', 'create', 'link', 'done'] as const) {
			expect(stepFigure(key, 'en').title.length).toBeGreaterThan(10);
			expect(stepFigure(key, 'vi').title.length).toBeGreaterThan(10);
		}
	});
});

describe('the append that creates nothing', () => {
	it('reuses "aa" on the last letter of "aababbaa"', () => {
		const fig = reuseFigure('en');
		expect(fig.graph.nodes.length).toBe(9); // 7 palindromes plus the two roots
		const reused = fig.graph.nodes.find((n) => n.mark === 'done')!;
		expect(reused.sub).toBe('aa · 2');
	});
});

describe('depth table', () => {
	const t = depthTable('en');

	it('has one row per position of "abaabab"', () => {
		expect(t.rows.length).toBe(7);
		expect(t.rows.map((r) => r[3])).toEqual([1, 1, 2, 2, 2, 3, 2]);
	});

	it('sums to the number of palindromic substring occurrences', () => {
		expect(t.rows.reduce((a, r) => a + Number(r[3]), 0)).toBe(13);
	});

	it('lists the palindromes of the longest row', () => {
		expect(t.rows[5][4]).toBe('abaaba, aba, a');
	});
});

describe('counterexample', () => {
	const t = counterexample('en');

	it('shows the real counts against the un-pushed ones', () => {
		expect(t.rows).toEqual([
			['a', 2, 4, 1],
			['b', 3, 3, 1],
			['aa', 5, 1, 1],
			['aba', 4, 2, 1],
			['bab', 8, 1, 1],
		]);
	});

	it('marks only the rows that differ', () => {
		expect(Object.keys(t.marks).sort()).toEqual(['0,3', '1,3', '3,3']);
	});
});

describe('scale numbers', () => {
	it('matches the layout of the template node', () => {
		const s = scale();
		expect(s.nodes).toBe(100002);
		expect(s.bytesPerNode).toBe(128);
		expect(s.megabytes).toBeCloseTo(12.2, 1);
		expect(s.substrings).toBe(5000050000);
	});
});

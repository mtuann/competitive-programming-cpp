import { describe, expect, it } from 'vitest';
import { bnbTree, board, overview, recursionTree, steps } from './figures';
import {
	binomial,
	BNB_CAP,
	BNB_ITEMS,
	bitQueens,
	combinations,
	countQueens,
	countSubsetsWithSum,
	emptyBoard,
	factorial,
	fractionalBound,
	greedyKnapsack,
	knapsackBestFirst,
	knapsackBnb,
	knapsackBrute,
	letterPermutations,
	noAdjacentPermutations,
	permutationTreeNodes,
	queensSearch,
	SAMPLE_BOARD,
	solutionsWithFirstColumn,
} from './recursion-backtracking';

/** "3.2·10⁵" style, as printed in the limits table. */
function sci(x: number): string {
	const e = Math.floor(Math.log10(x));
	let m = Math.round((x / 10 ** e) * 10) / 10;
	let ee = e;
	if (m >= 10) {
		m /= 10;
		ee += 1;
	}
	const sup = String(ee).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]);
	return `${m.toFixed(1)}·10${sup}`;
}

describe('motivating problem numbers', () => {
	it('sample 65, empty 92, so the reserved squares kill 27', () => {
		expect(countQueens(SAMPLE_BOARD)).toBe(65);
		expect(countQueens(emptyBoard(8))).toBe(92);
		expect(92 - 65).toBe(27);
	});

	it('brute force sizes: C(64,8), 8^8, 8!', () => {
		expect(binomial(64, 8)).toBe(4426165368);
		expect(8 ** 8).toBe(16777216);
		expect(factorial(8)).toBe(40320);
		expect((8 * 7) / 2).toBe(28); // pairs to check per set
	});

	it('the pruned search on the empty 8 x 8 board: 2057 states, 15720 squares tried', () => {
		const r = queensSearch(8);
		expect(r.nodes.length).toBe(2057);
		expect(r.tried).toBe(15720);
		expect(r.solutions.length).toBe(92);
	});

	it('n-queens counts 1, 0, 0, 2, 10, 4, 40, 92 (OEIS A000170, also checked by the template test)', () => {
		expect([1, 2, 3, 4, 5, 6, 7, 8].map((n) => queensSearch(n).solutions.length)).toEqual([1, 0, 0, 2, 10, 4, 40, 92]);
	});

	it('limits table: brute n!·n and squares tried (n = 14, 15 measured by the C++ search)', () => {
		const rows: [number, string, string][] = [
			[8, '3.2·10⁵', '1.6·10⁴'],
			[10, '3.6·10⁷', '3.5·10⁵'],
			[11, '4.4·10⁸', '1.8·10⁶'],
			[12, '5.7·10⁹', '1.0·10⁷'],
		];
		for (const [n, brute, tried] of rows) {
			expect(sci(factorial(n) * n)).toBe(brute);
			expect(sci(queensSearch(n).tried)).toBe(tried);
		}
		expect(sci(factorial(13) * 13)).toBe('8.1·10¹⁰');
		expect(sci(factorial(14) * 14)).toBe('1.2·10¹²');
		expect(sci(factorial(15) * 15)).toBe('2.0·10¹³');
		expect(sci(2 ** 20 * 20)).toBe('2.1·10⁷');
		expect(sci(factorial(10) * 10)).toBe('3.6·10⁷');
	});

	it('the permutation tree has fewer than e·n! nodes', () => {
		for (let n = 1; n <= 10; n++) expect(permutationTreeNodes(n)).toBeLessThan(Math.E * factorial(n));
	});
});

describe('worked example figures (4 x 4)', () => {
	it('step boards: free squares as the captions say', () => {
		const [s1, s2, s3, s4, s5] = steps('en');
		expect(s1.free).toEqual([0, 1, 2, 3]);
		expect(s2.free).toEqual([2, 3]); // columns 0 (column) and 1 (diagonal) attacked
		expect(s3.free).toEqual([]); // dead end
		expect(board([0, 3], undefined, 'en').free).toEqual([1]);
		expect(s4.free).toEqual([]); // dead end under (0, 3, 1)
		expect(board([1], undefined, 'en').free).toEqual([3]);
		expect(board([1, 3], undefined, 'en').free).toEqual([0]);
		expect(s5.free).toEqual([2]);
		expect(steps('vi').length).toBe(5);
	});

	it('the whole tree: 17 nodes = 1 + 4 + 6 + 4 + 2, 4 dead ends, 2 mirror solutions', () => {
		const t = recursionTree('en');
		expect(t.total).toBe(17);
		expect(t.depthCounts).toEqual([1, 4, 6, 4, 2]);
		expect(t.dead).toEqual(['0 2', '0 3 1', '3 0 2', '3 1']);
		expect(t.solutions).toEqual([
			[1, 3, 0, 2],
			[2, 0, 3, 1],
		]);
		expect(t.solutionPositions[0]).toBe(9); // (1, 3, 0, 2) is the 9th state visited
		expect(factorial(4)).toBe(24);
		expect(t.tree.nodes.length).toBe(17);
		expect(queensSearch(4).tried).toBe(60); // (17 - 2) non-solution states x 4 columns
	});

	it('overview: 6 of 12 second-row states kept, each pruned one cuts 2 of the 24 leaves', () => {
		const o = overview('en');
		expect(o.kept).toBe(6);
		expect(o.all).toBe(12);
		expect(o.cutLeaves).toBe(2);
		expect(o.leaves).toBe(24);
		expect(o.tree.nodes.length).toBe(17);
		expect(o.legend[1].label).toContain('(2 leaves)');
		expect(overview('vi').legend[1].label).toContain('(2 lá)');
	});
});

describe('guided exercise and check yourself', () => {
	it('5 x 5: after (0) and (0, 2) comes (0, 2, 4); first solution (0, 2, 4, 1, 3); 10 solutions', () => {
		const r = queensSearch(5);
		const order = r.nodes.map((x) => x.cols.join(','));
		expect(order.slice(1, 4)).toEqual(['0', '0,2', '0,2,4']);
		expect(r.solutions[0]).toEqual([0, 2, 4, 1, 3]);
		expect(r.solutions.length).toBe(10);
		expect(board([0, 2], undefined, 'en', 5).free).toEqual([4]);
	});

	it('right-to-left order on 4 x 4: same 17 nodes, first solution (2, 0, 3, 1)', () => {
		const t = recursionTree('en', 4, true);
		expect(t.total).toBe(17);
		expect(t.solutions[0]).toEqual([2, 0, 3, 1]);
	});

	it('buggy comb(start + 1): 6 lists instead of C(3, 2) = 3', () => {
		expect(combinations(3, 2).length).toBe(3);
		const bad = combinations(3, 2, true);
		expect(bad.length).toBe(6);
		expect(bad.map((c) => c.join(''))).toContain('11');
	});

	it('n = 12 with no adjacent values differing by 1: 63 779 034 permutations, 13% of 12!', () => {
		const v = noAdjacentPermutations(12);
		expect(v).toBe(63779034);
		expect(Math.round((100 * v) / factorial(12))).toBe(13);
		expect(sci(factorial(12) * 12)).toBe('5.7·10⁹');
		expect(sci(2 ** 12 * 12 * 12)).toBe('5.9·10⁵');
	});
});

describe('counterexamples, mistakes, variants', () => {
	it('missing anti-diagonal undo prints 0 on the sample and on the empty board', () => {
		expect(countQueens(SAMPLE_BOARD, false)).toBe(0);
		expect(countQueens(emptyBoard(8), false)).toBe(0);
	});

	it('unsound prune "sum > S" with [5, -3], S = 2 gives 0 instead of 1', () => {
		expect(countSubsetsWithSum([5, -3], 2, false)).toBe(1);
		expect(countSubsetsWithSum([5, -3], 2, true)).toBe(0);
	});

	it('aab: 6 strings with duplicates, 3 distinct', () => {
		expect(letterPermutations('aab', false)).toEqual(['aab', 'aba', 'aab', 'aba', 'baa', 'baa']);
		expect(letterPermutations('aab', true)).toEqual(['aab', 'aba', 'baa']);
	});

	it('special cases: bitmask search and mirror symmetry (46 · 2 = 92)', () => {
		for (let n = 1; n <= 9; n++) expect(bitQueens(n)).toBe(queensSearch(n).solutions.length);
		const half = [0, 1, 2, 3].reduce((s, c) => s + solutionsWithFirstColumn(8, c), 0);
		expect(half).toBe(46);
		expect(2 * half).toBe(92);
		// odd n: the middle column is counted once
		const h5 = solutionsWithFirstColumn(5, 0) + solutionsWithFirstColumn(5, 1);
		expect(2 * h5 + solutionsWithFirstColumn(5, 2)).toBe(10);
	});

	it('subset budget: 2^20 leaves is about 10^6', () => {
		expect(2 ** 20).toBe(1048576);
		expect(2 ** 40).toBeGreaterThan(1e12);
	});
});

describe('memory at the real limits (How Far It Scales)', () => {
	it('bytes printed on the page', () => {
		const n = 8;
		expect(n + 2 * (2 * n - 1)).toBe(38); // col_used + diag_used + anti_used
		expect(n + 1).toBe(9); // nested calls place(0) .. place(8)
		expect(9 * 100 < 1024).toBe(true); // even at 100 bytes per frame: under 1 KB
	});
});

describe('branch and bound (Going Deeper)', () => {
	it('worked example: ratio order, greedy 22, optimum 24, root bound 26', () => {
		const r = BNB_ITEMS.map((it) => it.v / it.w);
		for (let i = 1; i < r.length; i++) expect(r[i]).toBeLessThan(r[i - 1]);
		expect(greedyKnapsack(BNB_ITEMS, BNB_CAP)).toBe(22);
		expect(knapsackBrute(BNB_ITEMS, BNB_CAP)).toBe(24);
		expect(fractionalBound(BNB_ITEMS, 0, 0, BNB_CAP)).toBe(26); // 12 + 8 + 3/6 · 12
	});

	it('depth-first: 10 nodes without incumbent, 8 with greedy (node 110 cut), 24 with the capacity check only, 31 in the full tree', () => {
		const plain = knapsackBnb(BNB_ITEMS, BNB_CAP);
		expect(plain.best).toBe(24);
		expect(plain.count).toBe(10);
		expect(plain.nodes.map((n) => n.path)).toEqual(['', '1', '11', '110', '1101', '1100', '10', '101', '100', '0']);
		expect(plain.nodes.map((n) => n.bound)).toEqual([26, 26, 26, 22, 22, 20, 24, 24, 14, 18]);
		expect(plain.nodes.filter((n) => n.cut).map((n) => n.path)).toEqual(['101', '100', '0']);
		expect(plain.nodes.filter((n) => n.leaf).map((n) => n.path)).toEqual(['1101', '1100']);
		expect(plain.nodes.filter((n) => n.improved).map((n) => n.best)).toEqual([12, 20, 22, 24]);
		const greedy = knapsackBnb(BNB_ITEMS, BNB_CAP, 22);
		expect(greedy.count).toBe(8);
		expect(greedy.best).toBe(24);
		expect(greedy.nodes.filter((n) => n.cut).map((n) => n.path)).toEqual(['110', '101', '100', '0']);
		expect(knapsackBnb(BNB_ITEMS, BNB_CAP, 0, false).count).toBe(24);
		expect(2 ** 5 - 1).toBe(31);
	});

	it('best-first: creates 8 nodes, expands 4 (root, A, AB, A without B)', () => {
		const bf = knapsackBestFirst(BNB_ITEMS, BNB_CAP);
		expect(bf.best).toBe(24);
		expect(bf.created).toBe(8);
		expect(bf.expanded).toBe(4);
	});

	it('figure: 10 nodes, 2 cut in red, the optimum 24 at node A + C', () => {
		const f = bnbTree('en');
		expect(f.count).toBe(10);
		expect(f.tree.nodes.filter((n) => n.mark === 'bad').map((n) => n.id)).toEqual(['k100', 'k0']);
		// cut nodes also carry a text mark (not color only), and only they do
		expect(f.tree.nodes.filter((n) => n.sub.includes('✂')).map((n) => n.id)).toEqual(['k100', 'k0']);
		expect(f.legend.find((l) => l.mark === 'bad')?.label.startsWith('✂')).toBe(true);
		expect(f.tree.nodes.filter((n) => n.mark === 'done').map((n) => n.id)).toEqual(['k101']);
		expect(bnbTree('vi').tree.nodes.length).toBe(10);
	});

	it('the bound is only sound in ratio order: (1, 1), (10, 1), capacity 1 gives bound 1 < optimum 10', () => {
		const bad = [
			{ name: 'x', v: 1, w: 1 },
			{ name: 'y', v: 10, w: 1 },
		];
		expect(fractionalBound(bad, 0, 0, 1)).toBe(1);
		expect(knapsackBrute(bad, 1)).toBe(10);
		expect(knapsackBnb(bad, 1, greedyKnapsack(bad, 1)).best).toBe(1); // the wrong answer
	});

	it('random small instances: depth-first and best-first agree with the brute force', () => {
		let seed = 7;
		const rnd = (m: number) => {
			seed = (seed * 1103515245 + 12345) % 2147483648;
			return seed % m;
		};
		for (let t = 0; t < 300; t++) {
			const n = 1 + rnd(8);
			const items = Array.from({ length: n }, (_, i) => ({ name: `${i}`, v: 1 + rnd(20), w: 1 + rnd(10) }));
			items.sort((a, b) => b.v * a.w - a.v * b.w);
			const cap = rnd(30);
			const opt = knapsackBrute(items, cap);
			expect(knapsackBnb(items, cap).best).toBe(opt);
			expect(knapsackBnb(items, cap, greedyKnapsack(items, cap)).best).toBe(opt);
			expect(knapsackBestFirst(items, cap).best).toBe(opt);
		}
	});

	it('worst case: v = w = 2, capacity n + 1; greedy already optimal, yet 713 nodes (n = 10) and 537 471 (n = 20)', () => {
		const eq = (n: number) => Array.from({ length: n }, (_, i) => ({ name: `${i}`, v: 2, w: 2 }));
		for (const [n, nodes] of [
			[10, 713],
			[20, 537471],
		]) {
			const items = eq(n);
			const g = greedyKnapsack(items, n + 1);
			expect(g).toBe(n);
			const r = knapsackBnb(items, n + 1, g, true, false);
			expect(r.best).toBe(n);
			expect(r.count).toBe(nodes);
		}
	});
});

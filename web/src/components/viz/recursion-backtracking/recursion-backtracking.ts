/**
 * Model of the recursion-backtracking page: the n-queens search of the motivating problem
 * (CSES 1624 Chessboard and Queens, generalized to n x n), written like the solution's place(r),
 * plus the small searches the page quotes (subsets with a prune, permutations with repeated values,
 * combinations). Every number the page prints is computed here and asserted in figures.test.ts.
 */

/** Does a queen at (r, c) share a column or a diagonal with a queen of the prefix (row i holds column prefix[i])? */
export function attacked(prefix: readonly number[], r: number, c: number): boolean {
	return prefix.some((pc, pr) => pc === c || Math.abs(pc - c) === r - pr);
}

export type NodeKind = 'inner' | 'solution' | 'dead';

export interface QNode {
	/** Queen columns of rows 0..depth-1. */
	cols: number[];
	kind: NodeKind;
}

export interface SearchResult {
	/** Every state the search visits, in visiting (depth-first pre-) order; nodes[0] is the empty state. */
	nodes: QNode[];
	solutions: number[][];
	/** Squares tried: every (r, c) the loop looks at, legal or not = (non-solution nodes) x n. */
	tried: number;
}

/**
 * place(r) of the solution: rows are filled top to bottom, columns tried left to right
 * (or right to left), a square is skipped if it is reserved or attacked.
 */
export function queensSearch(n: number, board?: readonly string[], rightToLeft = false): SearchResult {
	const nodes: QNode[] = [];
	const solutions: number[][] = [];
	let tried = 0;
	const cols: number[] = [];
	const place = (r: number) => {
		const node: QNode = { cols: [...cols], kind: 'inner' };
		nodes.push(node);
		if (r === n) {
			node.kind = 'solution';
			solutions.push([...cols]);
			return;
		}
		let children = 0;
		for (let k = 0; k < n; k++) {
			const c = rightToLeft ? n - 1 - k : k;
			tried++;
			if (board && board[r][c] === '*') continue;
			if (attacked(cols, r, c)) continue;
			cols.push(c);
			children++;
			place(r + 1);
			cols.pop();
		}
		if (children === 0) node.kind = 'dead';
	};
	place(0);
	return { nodes, solutions, tried };
}

/** Fast count with O(1) marker arrays, exactly like chessboardandqueens.cpp; `undoAnti = false` is the bug of Mistake 1. */
export function countQueens(board: readonly string[], undoAnti = true): number {
	const n = board.length;
	const col = new Array<boolean>(n).fill(false);
	const diag = new Array<boolean>(2 * n - 1).fill(false);
	const anti = new Array<boolean>(2 * n - 1).fill(false);
	const place = (r: number): number => {
		if (r === n) return 1;
		let ways = 0;
		for (let c = 0; c < n; c++) {
			if (board[r][c] === '*') continue;
			if (col[c] || diag[r + c] || anti[r - c + n - 1]) continue;
			col[c] = diag[r + c] = anti[r - c + n - 1] = true;
			ways += place(r + 1);
			col[c] = diag[r + c] = false;
			if (undoAnti) anti[r - c + n - 1] = false;
		}
		return ways;
	};
	return place(0);
}

export const emptyBoard = (n: number): string[] => Array.from({ length: n }, () => '.'.repeat(n));

/** The CSES 1624 sample board (answer 65). */
export const SAMPLE_BOARD = ['........', '........', '..*.....', '........', '........', '.....**.', '...*....', '........'];

export function binomial(n: number, k: number): number {
	let r = 1;
	for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
	return Math.round(r);
}

export const factorial = (n: number): number => (n <= 1 ? 1 : n * factorial(n - 1));

/** Nodes of the unpruned permutation tree: sum_{k=0..n} n!/(n-k)!. */
export function permutationTreeNodes(n: number): number {
	let total = 0;
	let term = 1;
	for (let k = 0; k <= n; k++) {
		total += term;
		term *= n - k;
	}
	return total;
}

/** Count subsets of a with sum exactly S; `prune` cuts a branch when the running sum exceeds S (sound only for a[i] >= 0). */
export function countSubsetsWithSum(a: readonly number[], S: number, prune: boolean): number {
	const go = (i: number, sum: number): number => {
		if (prune && sum > S) return 0;
		if (i === a.length) return sum === S ? 1 : 0;
		return go(i + 1, sum) + go(i + 1, sum + a[i]);
	};
	return go(0, 0);
}

/** All permutations of the letters (plain search), and the distinct ones (sorted + skip an equal letter at the same depth). */
export function letterPermutations(s: string, dedupe: boolean): string[] {
	const letters = [...s].sort();
	const used = new Array<boolean>(letters.length).fill(false);
	const out: string[] = [];
	const cur: string[] = [];
	const go = () => {
		if (cur.length === letters.length) {
			out.push(cur.join(''));
			return;
		}
		for (let i = 0; i < letters.length; i++) {
			if (used[i]) continue;
			if (dedupe && i > 0 && letters[i] === letters[i - 1] && !used[i - 1]) continue;
			used[i] = true;
			cur.push(letters[i]);
			go();
			cur.pop();
			used[i] = false;
		}
	};
	go();
	return out;
}

/** Combinations of k out of 0..n-1; `buggy` recurses with start + 1 instead of j + 1 (the Check Yourself bug). */
export function combinations(n: number, k: number, buggy = false): number[][] {
	const out: number[][] = [];
	const chosen: number[] = [];
	const comb = (start: number) => {
		if (chosen.length === k) {
			out.push([...chosen]);
			return;
		}
		for (let j = start; j < n; j++) {
			chosen.push(j);
			comb(buggy ? start + 1 : j + 1);
			chosen.pop();
		}
	};
	comb(0);
	return out;
}

/** Permutations of 1..n with no two adjacent values differing by 1, by bitmask DP over (used set, last value). */
export function noAdjacentPermutations(n: number): number {
	const full = 1 << n;
	const dp = Array.from({ length: full }, () => new Array<number>(n).fill(0));
	for (let v = 0; v < n; v++) dp[1 << v][v] = 1;
	for (let m = 1; m < full; m++)
		for (let last = 0; last < n; last++) {
			const ways = dp[m][last];
			if (!ways) continue;
			for (let v = 0; v < n; v++) if (!(m & (1 << v)) && Math.abs(v - last) !== 1) dp[m | (1 << v)][v] += ways;
		}
	return dp[full - 1].reduce((s, x) => s + x, 0);
}

/**
 * The bitmask n-queens of Special Cases: cols / d1 / d2 are masks of the attacked columns in the current row;
 * the free squares are ~(cols | d1 | d2) & full, and lowbit peels them one at a time.
 */
export function bitQueens(n: number): number {
	const full = (1 << n) - 1;
	const go = (cols: number, d1: number, d2: number): number => {
		if (cols === full) return 1;
		let ways = 0;
		let avail = ~(cols | d1 | d2) & full;
		while (avail) {
			const bit = avail & -avail;
			avail ^= bit;
			ways += go(cols | bit, ((d1 | bit) << 1) & full, (d2 | bit) >> 1);
		}
		return ways;
	};
	return go(0, 0, 0);
}

/** Solutions of the empty n x n board whose row-0 queen is in column c (the mirror symmetry of Special Cases). */
export function solutionsWithFirstColumn(n: number, c: number): number {
	return queensSearch(n).solutions.filter((s) => s[0] === c).length;
}

/* ---------- Branch and bound: 0/1 knapsack with the fractional bound (Going Deeper) ---------- */

export interface KnapItem {
	name: string;
	v: number;
	w: number;
}

/** The worked example, already in ratio order (6, 8/3, 2, 1); capacity 8. Greedy gets 22, the optimum is 24 (A + C). */
export const BNB_ITEMS: KnapItem[] = [
	{ name: 'A', v: 12, w: 2 },
	{ name: 'B', v: 8, w: 3 },
	{ name: 'C', v: 12, w: 6 },
	{ name: 'D', v: 2, w: 2 },
];
export const BNB_CAP = 8;

/** floor(V + fractional knapsack of items i.. with capacity R), items in the given order (sound only in ratio order). */
export function fractionalBound(items: readonly KnapItem[], i: number, V: number, R: number): number {
	for (; i < items.length && items[i].w <= R; i++) {
		V += items[i].v;
		R -= items[i].w;
	}
	if (i < items.length) V += Math.floor((R * items[i].v) / items[i].w);
	return V;
}

/** Greedy in the given order: take every item that still fits (the initial incumbent). */
export function greedyKnapsack(items: readonly KnapItem[], cap: number): number {
	let V = 0;
	for (const it of items)
		if (it.w <= cap) {
			V += it.v;
			cap -= it.w;
		}
	return V;
}

/** Exact optimum by trying all 2^n subsets. */
export function knapsackBrute(items: readonly KnapItem[], cap: number): number {
	let best = 0;
	for (let m = 0; m < 1 << items.length; m++) {
		let v = 0;
		let w = 0;
		items.forEach((it, i) => {
			if ((m >> i) & 1) {
				v += it.v;
				w += it.w;
			}
		});
		if (w <= cap) best = Math.max(best, v);
	}
	return best;
}

export interface BnbNode {
	/** Decisions so far, one character per item: 1 = take, 0 = skip ('' = root). */
	path: string;
	V: number;
	R: number;
	bound: number;
	/** The incumbent after this node updated it. */
	best: number;
	/** The node raised the incumbent. */
	improved: boolean;
	/** bound <= best: no child is created. */
	cut: boolean;
	/** All items decided. */
	leaf: boolean;
}

/**
 * Depth-first branch and bound, exactly as the page's bnb(i, V, R): update best with V, stop at a leaf or when
 * bound <= best, else try "take item i" (if it fits) before "skip item i". `useBound = false` keeps only the
 * capacity check. With `record = false` only the node count is kept (for large inputs).
 */
export function knapsackBnb(items: readonly KnapItem[], cap: number, incumbent = 0, useBound = true, record = true) {
	const nodes: BnbNode[] = [];
	let best = incumbent;
	let count = 0;
	const go = (i: number, V: number, R: number, path: string) => {
		count++;
		const improved = V > best;
		best = Math.max(best, V);
		const leaf = i === items.length;
		const bound = fractionalBound(items, i, V, R);
		const cut = !leaf && useBound && bound <= best;
		if (record) nodes.push({ path, V, R, bound, best, improved, cut, leaf });
		if (leaf || cut) return;
		if (items[i].w <= R) go(i + 1, V + items[i].v, R - items[i].w, path + '1');
		go(i + 1, V, R, path + '0');
	};
	go(0, 0, cap, '');
	return { nodes, best, count };
}

/**
 * Best-first branch and bound: a max-heap on the bound; a created node updates best with its value and is queued only
 * if it is not a leaf and its bound beats best; stop when the top bound is <= best. Counts created and expanded nodes.
 */
export function knapsackBestFirst(items: readonly KnapItem[], cap: number, incumbent = 0) {
	type Q = { i: number; V: number; R: number; b: number };
	const heap: Q[] = [];
	let best = incumbent;
	let created = 0;
	let expanded = 0;
	let maxQueue = 0;
	const add = (i: number, V: number, R: number) => {
		created++;
		best = Math.max(best, V);
		const b = fractionalBound(items, i, V, R);
		if (i < items.length && b > best) heap.push({ i, V, R, b });
		maxQueue = Math.max(maxQueue, heap.length);
	};
	add(0, 0, cap);
	while (heap.length) {
		heap.sort((x, y) => y.b - x.b); // tiny inputs only: a sort stands in for the priority queue
		const q = heap.shift()!;
		if (q.b <= best) break;
		expanded++;
		if (items[q.i].w <= q.R) add(q.i + 1, q.V + items[q.i].v, q.R - items[q.i].w);
		add(q.i + 1, q.V, q.R);
	}
	return { best, created, expanded, maxQueue };
}

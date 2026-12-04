/**
 * Exact models for the Two Knights page (CSES 1072) and the Going Deeper examples. Every number the page
 * prints about them is computed here and asserted in small-cases-and-patterns.test.ts.
 */

const MOVES: [number, number][] = [
	[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2],
];

/** For each cell of a k x k board, how many cells a knight there attacks. */
export function attackCounts(k: number): number[][] {
	return Array.from({ length: k }, (_, r) =>
		Array.from({ length: k }, (_, c) => MOVES.filter(([dr, dc]) => r + dr >= 0 && r + dr < k && c + dc >= 0 && c + dc < k).length),
	);
}

/** Brute force by the definition (all unordered pairs of distinct cells): [non-attacking, attacking]. */
export function brutePairs(k: number, attacks = (dr: number, dc: number) => (dr === 1 && dc === 2) || (dr === 2 && dc === 1)): [number, number] {
	const cells: [number, number][] = [];
	for (let r = 0; r < k; r++) for (let c = 0; c < k; c++) cells.push([r, c]);
	let safe = 0;
	let att = 0;
	for (let i = 0; i < cells.length; i++)
		for (let j = i + 1; j < cells.length; j++) {
			if (attacks(Math.abs(cells[i][0] - cells[j][0]), Math.abs(cells[i][1] - cells[j][1]))) att++;
			else safe++;
		}
	return [safe, att];
}

/** Wrong Reasoning 3: the brute force that tests |dr| + |dc| = 3 (it also counts (0, 3) and (3, 0)). */
export const wrongAttacks = (dr: number, dc: number) => dr + dc === 3;

export const totalPairs = (k: number) => (k * k * (k * k - 1)) / 2;
export const attackFormula = (k: number) => 4 * (k - 1) * (k - 2) + 0; // + 0 turns -0 (k = 1) into 0
export const answerFormula = (k: number) => totalPairs(k) - attackFormula(k);

/** All 2 x 3 (h = 2, w = 3) or 3 x 2 boxes of a k x k board, as top-left corners. */
export function boxes(k: number, h: number, w: number): [number, number][] {
	const out: [number, number][] = [];
	for (let r = 0; r + h <= k; r++) for (let c = 0; c + w <= k; c++) out.push([r, c]);
	return out;
}

/** The two attacking pairs inside a box at (r, c) of height h and width w: the two "diagonals" of the box. */
export function boxPairs(r: number, c: number, h: number, w: number): [[number, number], [number, number]][] {
	const r2 = r + h - 1;
	const c2 = c + w - 1;
	return [
		[[r, c], [r2, c2]],
		[[r, c2], [r2, c]],
	];
}

/** Every attacking pair lies in exactly one box (a bijection check): returns the multiset of box counts per pair. */
export function boxesPerAttackingPair(k: number): number[] {
	const count = new Map<string, number>();
	for (const [h, w] of [[2, 3], [3, 2]] as const)
		for (const [r, c] of boxes(k, h, w))
			for (const [a, b] of boxPairs(r, c, h, w)) {
				const key = [a, b].map((p) => p.join(',')).sort().join('|');
				count.set(key, (count.get(key) ?? 0) + 1);
			}
	return [...count.values()];
}

/** n^2 + n + 41 (Wrong Reasoning 1). */
export const euler = (n: number) => n * n + n + 41;
export function isPrime(x: number): boolean {
	if (x < 2) return false;
	for (let d = 2; d * d <= x; d++) if (x % d === 0) return false;
	return true;
}

/** Circle regions (OEIS A000127): C(n,4) + C(n,2) + 1. */
export const binom = (n: number, k: number) => {
	if (k < 0 || k > n) return 0;
	let r = 1;
	for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
	return r;
};
export const circleRegions = (n: number) => binom(n, 4) + binom(n, 2) + 1;

/** Subtraction game with moves {1, 3, 4}: the losing positions n in [0, limit). */
export function losingPositions(moves: number[], limit: number): number[] {
	const win: boolean[] = [];
	for (let n = 0; n < limit; n++) win.push(moves.some((m) => n >= m && !win[n - m]));
	return win.map((w, n) => (w ? -1 : n)).filter((n) => n >= 0);
}

/** CSES 1092 Two Sets by brute force: can 1..n be split into two sets of equal sum? (subset-sum DP) */
export function twoSetsPossible(n: number): boolean {
	const total = (n * (n + 1)) / 2;
	if (total % 2) return false;
	const reach = new Set<number>([0]);
	for (let x = 1; x <= n; x++) for (const s of [...reach]) reach.add(s + x);
	return reach.has(total / 2);
}

/** Domino tilings of a 2 x n board, by brute force: cover the first free cell (column-major) every possible way. */
export function dominoTilings(n: number): number {
	const used = [Array(n).fill(false), Array(n).fill(false)];
	const go = (): number => {
		let cell = -1;
		for (let p = 0; p < 2 * n && cell < 0; p++) if (!used[p % 2][Math.floor(p / 2)]) cell = p;
		if (cell < 0) return 1;
		const r = cell % 2;
		const c = Math.floor(cell / 2);
		let ways = 0;
		if (r === 0 && !used[1][c]) {
			used[0][c] = used[1][c] = true; // vertical domino
			ways += go();
			used[0][c] = used[1][c] = false;
		}
		if (c + 1 < n && !used[r][c + 1]) {
			used[r][c] = used[r][c + 1] = true; // horizontal domino
			ways += go();
			used[r][c] = used[r][c + 1] = false;
		}
		return ways;
	};
	return go();
}

/** Codeforces 1537D Deleting Divisors: does the first player win from n? (brute force over moves) */
export function deletingDivisorsWins(limit: number): boolean[] {
	const win: boolean[] = Array(limit + 1).fill(false);
	for (let n = 1; n <= limit; n++) {
		for (let d = 2; d < n; d++) if (n % d === 0 && !win[n - d]) win[n] = true;
	}
	return win;
}

/** Domino tilings of an h x n board, by brute force (first free cell in column-major order). */
export function dominoTilingsH(h: number, n: number): number {
	const used = Array.from({ length: h }, () => Array(n).fill(false));
	const go = (): number => {
		let r = -1;
		let c = -1;
		for (let p = 0; p < h * n && r < 0; p++) if (!used[p % h][Math.floor(p / h)]) (r = p % h), (c = Math.floor(p / h));
		if (r < 0) return 1;
		let ways = 0;
		if (r + 1 < h && !used[r + 1][c]) {
			used[r][c] = used[r + 1][c] = true;
			ways += go();
			used[r][c] = used[r + 1][c] = false;
		}
		if (c + 1 < n && !used[r][c + 1]) {
			used[r][c] = used[r][c + 1] = true;
			ways += go();
			used[r][c] = used[r][c + 1] = false;
		}
		return ways;
	};
	return go();
}

/** Can 1..n be split into three sets of equal sum? (brute force over assignments, small n only) */
export function threeSetsPossible(n: number): boolean {
	const total = (n * (n + 1)) / 2;
	if (total % 3) return false;
	const t = total / 3;
	const sums = [0, 0, 0];
	const go = (x: number): boolean => {
		if (x === 0) return sums[0] === t && sums[1] === t;
		for (let s = 0; s < 3; s++) {
			if (sums[s] + x > t) continue;
			sums[s] += x;
			if (go(x - 1)) return true;
			sums[s] -= x;
			if (sums[s] === 0) break; // empty sets are interchangeable
		}
		return false;
	};
	return go(n);
}

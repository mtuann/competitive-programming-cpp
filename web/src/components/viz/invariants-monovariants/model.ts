/**
 * Model of the Invariants And Monovariants page: CSES 1754 Coin Piles (brute force over states, the O(1) rule, the
 * construction of a move sequence) and the small examples of Going Deeper (coin flips, colorings, Magic Stones
 * differences, the two-rooms monovariant). Every number the page prints is computed here and checked in
 * invariants-monovariants.test.ts.
 */

/** reach[a][b] = can the piles (a, b) be emptied? Plain DP over the states, the brute force of the page. */
export function reachTable(n: number): boolean[][] {
	const r: boolean[][] = Array.from({ length: n + 1 }, () => Array(n + 1).fill(false));
	r[0][0] = true;
	for (let a = 0; a <= n; a++)
		for (let b = 0; b <= n; b++) {
			if (a === 0 && b === 0) continue;
			r[a][b] = (a >= 1 && b >= 2 && r[a - 1][b - 2]) || (a >= 2 && b >= 1 && r[a - 2][b - 1]);
		}
	return r;
}

/** The O(1) rule of the solution: the invariant (a + b) mod 3 = 0 and the bound max <= 2 min. */
export function coinPiles(a: number, b: number): boolean {
	return (a + b) % 3 === 0 && 2 * a >= b && 2 * b >= a;
}

/** Only the invariant: the tempting wrong rule of Wrong Reasoning 1. */
export function sumOnly(a: number, b: number): boolean {
	return (a + b) % 3 === 0;
}

/**
 * x moves of type L (left -1, right -2) and y moves of type R (left -2, right -1):
 * a = x + 2y, b = 2x + y, so x = (2b - a) / 3, y = (2a - b) / 3. Null when they are not non-negative integers.
 */
export function moveCounts(a: number, b: number): { x: number; y: number } | null {
	const x3 = 2 * b - a;
	const y3 = 2 * a - b;
	if (x3 < 0 || y3 < 0 || x3 % 3 !== 0 || y3 % 3 !== 0) return null;
	return { x: x3 / 3, y: y3 / 3 };
}

/** The constructed path: all L moves first, then all R moves. */
export function path(a: number, b: number): [number, number][] | null {
	const m = moveCounts(a, b);
	if (!m) return null;
	const out: [number, number][] = [[a, b]];
	let [p, q] = [a, b];
	for (let i = 0; i < m.x; i++) out.push([(p -= 1), (q -= 2)]);
	for (let i = 0; i < m.y; i++) out.push([(p -= 2), (q -= 1)]);
	return out;
}

/** Greedy simulation (take 2 from the larger pile): correct, but (a + b) / 3 steps. Returns [answer, steps]. */
export function greedySimulate(a: number, b: number): [boolean, number] {
	let steps = 0;
	while (a > 0 || b > 0) {
		if (a >= b) {
			a -= 2;
			b -= 1;
		} else {
			a -= 1;
			b -= 2;
		}
		steps++;
		if (a < 0 || b < 0) return [false, steps];
	}
	return [true, steps];
}

/** Worked example and the samples. */
export const EXAMPLE: [number, number] = [4, 5];
export const SAMPLES: [number, number][] = [
	[2, 1],
	[2, 2],
	[3, 3],
];
export const GRID = 8;

/* ---------- Going Deeper ---------- */

/** Coin flips: flip two adjacent coins. BFS over all 2^n strings from `start`. */
export function flipReachable(start: string): Set<string> {
	const seen = new Set<string>([start]);
	const queue = [start];
	while (queue.length) {
		const s = queue.shift()!;
		for (let i = 0; i + 1 < s.length; i++) {
			const t = s.slice(0, i) + (s[i] === 'H' ? 'T' : 'H') + (s[i + 1] === 'H' ? 'T' : 'H') + s.slice(i + 2);
			if (!seen.has(t)) {
				seen.add(t);
				queue.push(t);
			}
		}
	}
	return seen;
}

export const heads = (s: string) => [...s].filter((c) => c === 'H').length;

/** Chessboard coloring: number of cells with (i + j) even / odd, minus the removed cells. */
export function chessCounts(n: number, removed: [number, number][]): { dark: number; light: number } {
	let dark = 0;
	let light = 0;
	for (let i = 0; i < n; i++)
		for (let j = 0; j < n; j++) {
			if (removed.some(([r, c]) => r === i && c === j)) continue;
			if ((i + j) % 2 === 0) dark++;
			else light++;
		}
	return { dark, light };
}

/** Diagonal coloring with k colors: count of cells of each color (i + j) mod k on an n x n board. */
export function diagonalColorCounts(n: number, k: number): number[] {
	const c = Array(k).fill(0);
	for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) c[(i + j) % k]++;
	return c;
}

/** Exhaustive domino tiling check of a small board (true if it can be tiled). */
export function canTileDominoes(n: number, m: number, removed: [number, number][]): boolean {
	const filled = Array.from({ length: n }, () => Array(m).fill(false));
	for (const [r, c] of removed) filled[r][c] = true;
	const go = (): boolean => {
		for (let i = 0; i < n; i++)
			for (let j = 0; j < m; j++)
				if (!filled[i][j]) {
					filled[i][j] = true;
					if (j + 1 < m && !filled[i][j + 1]) {
						filled[i][j + 1] = true;
						if (go()) return true;
						filled[i][j + 1] = false;
					}
					if (i + 1 < n && !filled[i + 1][j]) {
						filled[i + 1][j] = true;
						if (go()) return true;
						filled[i + 1][j] = false;
					}
					filled[i][j] = false;
					return false;
				}
		return true;
	};
	return go();
}

/** Magic Stones operation at inner index i (0-based): c[i] = c[i-1] + c[i+1] - c[i]. */
export function magicOp(c: number[], i: number): number[] {
	const d = c.slice();
	d[i] = c[i - 1] + c[i + 1] - c[i];
	return d;
}

export const diffs = (c: number[]) => c.slice(1).map((v, i) => v - c[i]);

/**
 * Two rooms: put each vertex of a graph in room 0 or 1; while some vertex has more than half of its neighbors in its
 * own room, move it. Returns the number of moves and the number of edges inside rooms after each move.
 */
export function twoRooms(n: number, edges: [number, number][], room: number[]): { moves: number; inside: number[] } {
	const r = room.slice();
	const adj: number[][] = Array.from({ length: n }, () => []);
	for (const [u, v] of edges) {
		adj[u].push(v);
		adj[v].push(u);
	}
	const insideCount = () => edges.filter(([u, v]) => r[u] === r[v]).length;
	const inside = [insideCount()];
	let moves = 0;
	for (;;) {
		const bad = r.findIndex((side, v) => 2 * adj[v].filter((w) => r[w] === side).length > adj[v].length);
		if (bad < 0) break;
		r[bad] ^= 1;
		moves++;
		inside.push(insideCount());
		if (moves > 10 * edges.length + 10) throw new Error('did not stop');
	}
	return { moves, inside };
}

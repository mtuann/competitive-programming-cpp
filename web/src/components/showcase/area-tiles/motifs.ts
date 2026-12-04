/**
 * Area tiles: the small real algorithms behind each illustration. Every tile animates the actual run of its
 * algorithm on a tiny fixed input, so the pictures stay truthful (and the tests below check them).
 */

export type Pt = readonly [x: number, y: number];

/** Binary search for `x` in sorted `a`: the probes in order, with the range [lo, hi] each probe saw. */
export function binarySearchProbes(a: readonly number[], x: number) {
	const probes: { lo: number; hi: number; mid: number; cmp: -1 | 0 | 1 }[] = [];
	let lo = 0;
	let hi = a.length - 1;
	while (lo <= hi) {
		const mid = (lo + hi) >> 1;
		const cmp = a[mid]! < x ? -1 : a[mid]! > x ? 1 : 0;
		probes.push({ lo, hi, mid, cmp });
		if (cmp === 0) break;
		if (cmp < 0) lo = mid + 1;
		else hi = mid - 1;
	}
	return probes;
}

/** Heap ids (root = 1) visited by a point update on leaf `i` of a segment tree over `n` leaves (n a power of two). */
export function segmentUpdatePath(n: number, i: number): number[] {
	const path: number[] = [];
	for (let v = n + i; v >= 1; v >>= 1) path.push(v);
	return path;
}

/** BFS from `src`: distance (layer) and BFS-tree parent of every node; -1 when unreachable / for the source. */
export function bfs(n: number, edges: readonly (readonly [number, number])[], src: number) {
	const adj: number[][] = Array.from({ length: n }, () => []);
	for (const [u, v] of edges) {
		adj[u]!.push(v);
		adj[v]!.push(u);
	}
	for (const list of adj) list.sort((a, b) => a - b);
	const dist = new Array<number>(n).fill(-1);
	const parent = new Array<number>(n).fill(-1);
	dist[src] = 0;
	const queue = [src];
	for (let h = 0; h < queue.length; h++) {
		const u = queue[h]!;
		for (const v of adj[u]!) {
			if (dist[v] !== -1) continue;
			dist[v] = dist[u]! + 1;
			parent[v] = u;
			queue.push(v);
		}
	}
	return { dist, parent, order: queue };
}

/** Grid path counts: dp[i][j] = dp[i-1][j] + dp[i][j-1], first row and column 1. */
export function gridPaths(rows: number, cols: number): number[][] {
	const dp = Array.from({ length: rows }, () => new Array<number>(cols).fill(1));
	for (let i = 1; i < rows; i++) for (let j = 1; j < cols; j++) dp[i]![j] = dp[i - 1]![j]! + dp[i]![j - 1]!;
	return dp;
}

/**
 * Interval scheduling by earliest end: the intervals in the order the greedy considers them, each with the
 * decision taken (picked when it starts no earlier than the end of the last picked interval).
 */
export function earliestEndGreedy(intervals: readonly (readonly [number, number])[]) {
	const order = intervals.map((_, i) => i).sort((a, b) => intervals[a]![1] - intervals[b]![1] || a - b);
	let last = -Infinity;
	return order.map((i) => {
		const [s, e] = intervals[i]!;
		const picked = s >= last;
		if (picked) last = e;
		return { i, picked };
	});
}

/**
 * Sieve of Eratosthenes on 2..n: for each prime p with p*p <= n, the numbers it crosses out first
 * (multiples from p*p not crossed by a smaller prime), plus the primes left at the end.
 */
export function sieve(n: number) {
	const crossed = new Array<boolean>(n + 1).fill(false);
	const rounds: { p: number; crosses: number[] }[] = [];
	for (let p = 2; p * p <= n; p++) {
		if (crossed[p]) continue;
		const crosses: number[] = [];
		for (let m = p * p; m <= n; m += p) {
			if (!crossed[m]) crosses.push(m);
			crossed[m] = true;
		}
		rounds.push({ p, crosses });
	}
	const primes: number[] = [];
	for (let k = 2; k <= n; k++) if (!crossed[k]) primes.push(k);
	return { rounds, primes };
}

/** The first `rows` rows of Pascal's triangle. */
export function pascal(rows: number): number[][] {
	const out: number[][] = [];
	for (let r = 0; r < rows; r++) {
		const row = [1];
		for (let k = 1; k < r; k++) row.push(out[r - 1]![k - 1]! + out[r - 1]![k]!);
		if (r > 0) row.push(1);
		out.push(row);
	}
	return out;
}

export interface TrieNode {
	id: number;
	parent: number;
	depth: number;
	char: string;
	terminal: boolean;
	children: number[];
}

/**
 * Trie built by inserting `words` in order. For every insertion: the node path from the root and how many of
 * those nodes already existed (the shared prefix, root included).
 */
export function buildTrie(words: readonly string[]) {
	const nodes: TrieNode[] = [{ id: 0, parent: -1, depth: 0, char: '', terminal: false, children: [] }];
	const inserts = words.map((w) => {
		let v = 0;
		const path = [0];
		let shared = 1;
		for (const ch of w) {
			let next = nodes[v]!.children.find((c) => nodes[c]!.char === ch);
			if (next === undefined) {
				next = nodes.length;
				nodes.push({ id: next, parent: v, depth: nodes[v]!.depth + 1, char: ch, terminal: false, children: [] });
				nodes[v]!.children.push(next);
			} else shared++;
			path.push(next);
			v = next;
		}
		nodes[v]!.terminal = true;
		return { word: w, path, shared };
	});
	for (const n of nodes) n.children.sort((a, b) => nodes[a]!.char.localeCompare(nodes[b]!.char));
	return { nodes, inserts };
}

/** Tidy layout of a tree given children lists: leaves evenly spaced in DFS order, parents centered over children. */
export function tidyLayout(children: readonly (readonly number[])[], root = 0): { x: number; depth: number }[] {
	const pos: { x: number; depth: number }[] = children.map(() => ({ x: 0, depth: 0 }));
	let leaf = 0;
	const visit = (v: number, depth: number) => {
		pos[v] = { x: 0, depth };
		const ch = children[v]!;
		if (ch.length === 0) {
			pos[v]!.x = leaf++;
			return;
		}
		for (const c of ch) visit(c, depth + 1);
		pos[v]!.x = (pos[ch[0]!]!.x + pos[ch[ch.length - 1]!]!.x) / 2;
	};
	visit(root, 0);
	return pos;
}

/** Convex hull (Andrew's monotone chain), counterclockwise in math axes, starting at the lowest-x point. */
export function convexHull(points: readonly Pt[]): number[] {
	const idx = points.map((_, i) => i).sort((a, b) => points[a]![0] - points[b]![0] || points[a]![1] - points[b]![1]);
	const cross = (o: number, a: number, b: number) => {
		const [ox, oy] = points[o]!;
		return (points[a]![0] - ox) * (points[b]![1] - oy) - (points[a]![1] - oy) * (points[b]![0] - ox);
	};
	const build = (order: number[]) => {
		const h: number[] = [];
		for (const p of order) {
			while (h.length >= 2 && cross(h[h.length - 2]!, h[h.length - 1]!, p) <= 0) h.pop();
			h.push(p);
		}
		h.pop();
		return h;
	};
	return [...build(idx), ...build([...idx].reverse())];
}

/** Deterministic pseudo-random numbers in [0, 1) (mulberry32), so the build output never changes. */
export function rng(seed: number) {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

export interface FlowEdge {
	u: number;
	v: number;
	cap: number;
}

/**
 * Edmonds-Karp max flow on a directed graph. Returns every augmenting path (as edge indices, with its bottleneck),
 * the final flow per edge and the source side of the minimum cut.
 */
export function edmondsKarp(n: number, edges: readonly FlowEdge[], s: number, t: number) {
	const flow = edges.map(() => 0);
	const augments: { edges: number[]; nodes: number[]; amount: number }[] = [];
	const residualFrom = (u: number) => {
		const out: { e: number; to: number; fwd: boolean; room: number }[] = [];
		edges.forEach((ed, e) => {
			if (ed.u === u && flow[e]! < ed.cap) out.push({ e, to: ed.v, fwd: true, room: ed.cap - flow[e]! });
			if (ed.v === u && flow[e]! > 0) out.push({ e, to: ed.u, fwd: false, room: flow[e]! });
		});
		return out;
	};
	const reach = () => {
		const prev = new Array<{ e: number; from: number; fwd: boolean; room: number } | null>(n).fill(null);
		const seen = new Array<boolean>(n).fill(false);
		seen[s] = true;
		const queue = [s];
		for (let h = 0; h < queue.length; h++) {
			const u = queue[h]!;
			for (const r of residualFrom(u)) {
				if (seen[r.to]) continue;
				seen[r.to] = true;
				prev[r.to] = { e: r.e, from: u, fwd: r.fwd, room: r.room };
				queue.push(r.to);
			}
		}
		return { seen, prev };
	};
	for (;;) {
		const { seen, prev } = reach();
		if (!seen[t]) {
			const total = edges.reduce((sum, ed, e) => sum + (ed.u === s ? flow[e]! : 0) - (ed.v === s ? flow[e]! : 0), 0);
			return { flow, augments, sourceSide: seen, total };
		}
		const path: { e: number; fwd: boolean }[] = [];
		const nodes = [t];
		let amount = Infinity;
		for (let v = t; v !== s; ) {
			const p = prev[v]!;
			path.push({ e: p.e, fwd: p.fwd });
			amount = Math.min(amount, p.room);
			v = p.from;
			nodes.push(v);
		}
		path.reverse();
		nodes.reverse();
		for (const { e, fwd } of path) flow[e]! += fwd ? amount : -amount;
		augments.push({ edges: path.map((p) => p.e), nodes, amount });
	}
}

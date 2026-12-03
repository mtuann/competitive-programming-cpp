/**
 * Figures and numbers of the Offline Tricks page (EN and VI import the same functions).
 * Step figures are steps of sweepDemo picked by their message; figures.test.ts asserts every number the page prints.
 * Convention: a[1..n], Fenwick 1-based, queries [l, r] inclusive and 1-based, query ids 0..q-1 in input order.
 */
import { collect } from '../kit/types';
import { sweepDemo, SWEEP_EXAMPLE, type SweepInput } from './sweep';
import { pbsDemo, PBS_EXAMPLE, pbsRounds } from './pbs';
import { krtDef, KRT_EXAMPLE, buildKrt } from './krt';

const stepsOf = (input: SweepInput) => collect(sweepDemo.run(input, 'en'));

function nth(input: SweepInput, msg: string, k = 0): number {
	const s = stepsOf(input);
	let seen = 0;
	for (let i = 0; i < s.length; i += 1) if (s[i].msg === msg && seen++ === k) return i;
	throw new Error(`no step ${msg} #${k}`);
}

export function workedSteps() {
	return {
		start: 0,
		remove3: nth(SWEEP_EXAMPLE, 'remove', 0), // i = 3: the 1 at position 1 is removed
		answerQ1: nth(SWEEP_EXAMPLE, 'answer', 0), // i = 3: q1 = [1, 3] -> 2
		answerQ0: nth(SWEEP_EXAMPLE, 'answer', 1), // i = 5: q0 = [2, 5] -> 3 (overview)
		remove6: nth(SWEEP_EXAMPLE, 'remove', 2), // i = 6: the 2 at position 5 is removed
		answerQ3: nth(SWEEP_EXAMPLE, 'answer', 2), // i = 6: q3 = [3, 6] -> 3
		answerQ2: nth(SWEEP_EXAMPLE, 'answer', 3), // i = 8: q2 = [4, 8] -> 4
		done: stepsOf(SWEEP_EXAMPLE).length - 1,
		count: stepsOf(SWEEP_EXAMPLE).length,
	};
}

/* ------------------------------------------------------------------ How Far It Scales */

/** glibc malloc chunk for a request: request + 8 rounded up to 16, at least 32. */
export const glibcChunk = (req: number) => Math.max(32, Math.ceil((req + 8) / 16) * 16);

/**
 * Memory of the ways to find "the last position of value v" for m distinct values (64-bit libstdc++ + glibc):
 * a sorted vector of the values (4 bytes each) plus last[] (4 bytes each); std::map<int, int> (40-byte node);
 * std::unordered_map<int, int> (16-byte node, 8 bytes per bucket; bucket counts measured with g++).
 */
export function lookupMemory(m = 200000) {
	const vector = m * 4 + m * 4;
	const map = m * glibcChunk(40);
	const umapBuckets = 351061; // bucket_count() after 2e5 inserts, no reserve (g++ 16)
	const umap = m * glibcChunk(16) + umapBuckets * 8;
	const umapReserveBuckets = 410857; // reserve(4e5), as the old solution did
	const umapReserve = m * glibcChunk(16) + umapReserveBuckets * 8;
	return { m, vector, map, umap, umapReserve, perValue: { vector: vector / m, map: map / m, umap: umap / m } };
}

/** The whole solution at n = q = 2e5 (bytes): a, vals, queries (12 bytes), Fenwick, last, ans. */
export function solutionMemory(n = 200000, q = 200000) {
	const parts = { a: (n + 1) * 4, vals: n * 4, queries: q * 12, fenwick: (n + 1) * 4, last: n * 4, ans: q * 4 };
	const total = Object.values(parts).reduce((s, x) => s + x, 0);
	return { parts, total };
}

/** Brute force (scan each query's range) vs the sweep, at n = q. */
export function scaleRows() {
	return [1000, 10000, 100000, 200000].map((n) => {
		const brute = (n * n) / 2; // q queries of average length n/2
		const sweep = 4 * n * Math.ceil(Math.log2(n)); // at most 2 updates per position + 2 prefix sums per query (n = q), each ceil(log2 n)
		return { n, brute, bruteOk: brute <= 1e8, sweep, sweepOk: sweep <= 1e8 };
	});
}

/** Threshold connectivity example: are u and v connected using only edges of weight <= x? Edges and queries sorted by weight. */
export function thresholdExample() {
	const edges: [number, number, number][] = [[1, 2, 3], [2, 3, 5], [3, 4, 2], [1, 4, 7]]; // (u, v, w), vertices 1..4
	const queries: [number, number, number][] = [[1, 3, 4], [1, 3, 5], [2, 4, 2]]; // (u, v, x)
	const parent = [0, 1, 2, 3, 4];
	const find = (v: number): number => (parent[v] === v ? v : (parent[v] = find(parent[v])));
	const es = [...edges].sort((a, b) => a[2] - b[2]);
	const order = queries.map((_, j) => j).sort((a, b) => queries[a][2] - queries[b][2]);
	const ans: boolean[] = new Array(queries.length).fill(false);
	let p = 0;
	for (const j of order) {
		while (p < es.length && es[p][2] <= queries[j][2]) {
			parent[find(es[p][0])] = find(es[p][1]);
			p += 1;
		}
		ans[j] = find(queries[j][0]) === find(queries[j][1]);
	}
	return { ans, order };
}

/** First-occurrence marks instead of last ones: a = [1, 2, 1], query [2, 3] (the counterexample). */
export function firstOccurrenceCounterexample() {
	const a = [1, 2, 1];
	const firstMarks = [1, 1, 0]; // positions 1, 2, 3: the first 1 and the first 2
	const lastMarks = [0, 1, 1]; // after i = 3: the last 2 at 2, the last 1 at 3
	const sum = (m: number[], l: number, r: number) => m.slice(l - 1, r).reduce((s, x) => s + x, 0);
	return { a, first: sum(firstMarks, 2, 3), last: sum(lastMarks, 2, 3), truth: new Set(a.slice(1, 3)).size };
}

/* ------------------------------------------------------------------ Parallel binary search and KRT (Going Deeper) */


/** Steps of the PBS demo on the CSES sample, picked by message: the end of each round and the final frame. */
export function pbsSteps() {
	const s = collect(pbsDemo.run(PBS_EXAMPLE, 'en'));
	const rounds = s.map((st, i) => (st.msg === 'round' ? i : -1)).filter((i) => i >= 0);
	// the last check (yes / no) of round r
	const endOf = (r: number) => {
		const stop = r + 1 < rounds.length ? rounds[r + 1] : s.length;
		for (let i = stop - 1; i > rounds[r]; i -= 1) if (s[i].msg === 'yes' || s[i].msg === 'no') return i;
		throw new Error(`round ${r} has no check`);
	};
	return { round1: endOf(0), round2: endOf(1), round3: endOf(2), done: s.length - 1, count: s.length, rounds: rounds.length, model: pbsRounds(PBS_EXAMPLE) };
}

/** Steps of the KRT demo on its example: after each created node, the built tree, the LCA query and climb. */
export function krtSteps() {
	const s = collect(krtDef.run(KRT_EXAMPLE, { u: 0, v: 5 }));
	const creates = s.map((st, i) => (st.msg === 'create' ? i : -1)).filter((i) => i >= 0);
	const at = (m: string) => s.findIndex((st) => st.msg === m);
	const krt = buildKrt(6, KRT_EXAMPLE.edges.map((e) => ({ u: e.u + 1, v: e.v + 1, w: e.w })));
	return { creates, firstSkip: at('skip'), built: at('built'), lca: at('lca'), climb: at('climb'), count: s.length, krt };
}

/**
 * Cost of parallel binary search on New Roads Queries at n = m = q = 2e5: rounds = ceil(log2(m + 2)); each round
 * resets n + 1 DSU slots, adds m roads and checks q queries (plus O(m + q) bucketing).
 */
export function pbsCost(n = 200000, m = 200000, q = 200000) {
	const rounds = Math.ceil(Math.log2(m + 2));
	const perRound = n + m + q;
	const naive = q * m; // one fresh sweep per query, worst case
	const binaryEach = q * rounds * m; // an independent binary search per query, each test rebuilds the DSU
	return { rounds, perRound, total: rounds * perRound, naive, binaryEach };
}

/** Memory of the KRT at n = 2e5: up[LOG][2n] ints plus val (8 bytes), par, depth, leaves, lo (4 bytes each), ord. */
export function krtMemory(n = 200000) {
	const nodes = 2 * n;
	let LOG = 1;
	while (1 << LOG <= nodes - 1) LOG += 1;
	const up = LOG * nodes * 4;
	const rest = nodes * (8 + 4 * 4) + n * 4 + nodes * 4; // val, par/depth/leaves/lo, ord, dsu during build
	return { LOG, up, rest, total: up + rest };
}

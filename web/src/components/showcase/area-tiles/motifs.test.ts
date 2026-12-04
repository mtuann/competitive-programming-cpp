import { expect, test } from 'vitest';
import { bfs, binarySearchProbes, buildTrie, convexHull, earliestEndGreedy, edmondsKarp, gridPaths, pascal, segmentUpdatePath, sieve, tidyLayout } from './motifs';

test('binary search probes halve the range and find the target', () => {
	const a = [1, 3, 5, 7, 9, 11, 13, 15, 17];
	const p = binarySearchProbes(a, 15);
	expect(p.map((q) => q.mid)).toEqual([4, 6, 7]);
	expect(p[p.length - 1]!.cmp).toBe(0);
});

test('segment tree update path goes leaf to root', () => {
	expect(segmentUpdatePath(8, 5)).toEqual([13, 6, 3, 1]);
});

test('bfs layers and parents', () => {
	const { dist, parent } = bfs(5, [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4]], 0);
	expect(dist).toEqual([0, 1, 1, 2, 3]);
	expect(parent).toEqual([-1, 0, 0, 1, 3]);
});

test('grid paths are binomial coefficients', () => {
	expect(gridPaths(5, 5)[4]![4]).toBe(70);
});

test('earliest-end greedy picks a maximum set of disjoint intervals', () => {
	const I: [number, number][] = [[0, 3], [1, 5], [2, 8], [3.6, 5.6], [4.4, 7], [6, 9], [7.4, 10.4], [9.6, 12]];
	const picked = earliestEndGreedy(I).filter((d) => d.picked).map((d) => d.i);
	expect(picked).toEqual([0, 3, 5, 7]);
	for (let k = 1; k < picked.length; k++) expect(I[picked[k]!]![0]).toBeGreaterThanOrEqual(I[picked[k - 1]!]![1]);
});

test('sieve finds the primes up to 36', () => {
	const { primes, rounds } = sieve(36);
	expect(primes).toEqual([2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31]);
	expect(rounds.map((r) => r.p)).toEqual([2, 3, 5]);
	expect(rounds[2]!.crosses).toEqual([25, 35]);
});

test("pascal's triangle", () => {
	expect(pascal(5)[4]).toEqual([1, 4, 6, 4, 1]);
});

test('trie shares prefixes', () => {
	const { nodes, inserts } = buildTrie(['tea', 'ten', 'to']);
	expect(nodes.length).toBe(6);
	expect(inserts.map((i) => i.shared)).toEqual([1, 3, 2]);
	const lay = tidyLayout(nodes.map((n) => n.children));
	expect(lay[0]!.depth).toBe(0);
});

test('convex hull of a square with an inner point', () => {
	const h = convexHull([[0, 0], [2, 0], [2, 2], [0, 2], [1, 1]]);
	expect(new Set(h)).toEqual(new Set([0, 1, 2, 3]));
});

test('edmonds-karp max flow equals the min cut', () => {
	const E = [
		{ u: 0, v: 1, cap: 3 },
		{ u: 0, v: 2, cap: 3 },
		{ u: 1, v: 3, cap: 3 },
		{ u: 1, v: 4, cap: 1 },
		{ u: 2, v: 4, cap: 2 },
		{ u: 3, v: 5, cap: 2 },
		{ u: 4, v: 5, cap: 3 },
	];
	const r = edmondsKarp(6, E, 0, 5);
	expect(r.total).toBe(5);
	const cut = E.filter((e) => r.sourceSide[e.u] && !r.sourceSide[e.v]).reduce((s, e) => s + e.cap, 0);
	expect(cut).toBe(5);
	expect(r.augments.reduce((s, a) => s + a.amount, 0)).toBe(5);
});

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { EXAMPLE_EDGES, dfsParents, extractCode, lineOf, lowlink, makeGraph, messages, parseEdges, randomEdges, type Graph } from './lowlink';

const template = readFileSync(
	fileURLToPath(new URL('../../../../../templates/graphs/bridges-articulation-lowlink.cpp', import.meta.url)),
	'utf8',
);
const code = extractCode(template);

function components(n: number, edges: [number, number][], skipVertex = -1, skipEdge = -1) {
	const parent = Array.from({ length: n }, (_, i) => i);
	const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])));
	edges.forEach(([u, v], id) => {
		if (id === skipEdge || u === skipVertex || v === skipVertex) return;
		parent[find(u)] = find(v);
	});
	let count = 0;
	for (let i = 0; i < n; i++) if (i !== skipVertex && find(i) === i) count++;
	return count;
}

function brute(g: Graph) {
	const n = g.labels.length;
	const base = components(n, g.edges);
	const bridges = g.edges.map((_, id) => components(n, g.edges, -1, id) > base);
	const cut = g.labels.map((_, v) => components(n, g.edges, v) > base);
	return { bridges, cut };
}

function seeded(seed: number) {
	let s = seed;
	return () => {
		s = (s * 1103515245 + 12345) % 2 ** 31;
		return s / 2 ** 31;
	};
}

describe('lowlink visualizer model', () => {
	it('code panel is build() and every needle exists', () => {
		expect(code.startsWith('void build()')).toBe(true);
		for (const needle of ['st.push_back(start)', 'tin[v] = low[v] = timer++', 'st.push_back(to)', 'low[v] = min(low[v], tin[to])', 'low[p] = min(low[p], low[v])', 'if (low[v] >= tin[p])', 'if (low[v] > tin[p])', 'if (child_count[v] > 1)']) {
			expect(lineOf(code, needle), needle).toBeGreaterThan(0);
		}
	});

	it('the article example: one bridge per trapped subtree', () => {
		const g = makeGraph(EXAMPLE_EDGES);
		const steps = collect(lowlink(g, code));
		const final = steps.at(-1)!.state;
		expect(final.tin).toEqual([0, 1, 2, 3, 4, 5, 6]);
		expect(final.low).toEqual([0, 0, 0, 3, 3, 3, 6]);
		expect(final.cut.map((c, i) => (c ? g.labels[i] : 0)).filter(Boolean)).toEqual([2, 4]);
		expect(g.edges.filter((_, id) => final.bridge[id])).toEqual([
			[1, 3],
			[3, 6],
		]);
		expect(steps.length).toBeGreaterThanOrEqual(8);
		expect(steps.length).toBeLessThanOrEqual(80);
	});

	it('matches brute force on random graphs (including disconnected ones)', () => {
		for (let seed = 1; seed <= 200; seed++) {
			const rand = seeded(seed);
			let edges = randomEdges(rand);
			if (seed % 3 === 0) edges = edges.filter(() => rand() > 0.3);
			if (edges.length === 0) continue;
			const g = makeGraph(edges);
			const final = collect(lowlink(g, code)).at(-1)!.state;
			const want = brute(g);
			expect(final.bridge, `seed ${seed}`).toEqual(want.bridges);
			expect(final.cut, `seed ${seed}`).toEqual(want.cut);
			const steps = collect(lowlink(g, code)).length;
			expect(steps).toBeLessThanOrEqual(80);
			expect(dfsParents(g).filter((p) => p === -1).length).toBeGreaterThan(0);
		}
	});

	it('parses and validates input', () => {
		expect(parseEdges('1-2, 2-3')).toEqual([
			[1, 2],
			[2, 3],
		]);
		expect(parseEdges('1-1')).toBeNull();
		expect(parseEdges('1-2 2-1')).toBeNull();
		expect(parseEdges('a-b')).toBeNull();
		expect(parseEdges('')).toBeNull();
		expect(parseEdges(Array.from({ length: 11 }, (_, i) => `${i}-${i + 1}`).join(' '))).toBeNull();
	});

	it('every step message exists in both languages', () => {
		const keys = new Set<string>();
		for (let seed = 1; seed <= 50; seed++) for (const s of collect(lowlink(makeGraph(randomEdges(seeded(seed))), code))) keys.add(s.msg);
		for (const s of collect(lowlink(makeGraph([[1, 2], [3, 4], [4, 5], [3, 5], [5, 6]]), code))) keys.add(s.msg);
		for (const key of keys) {
			expect(messages.en[key], key).toBeTruthy();
			expect(messages.vi[key], key).toBeTruthy();
		}
		expect(Object.keys(messages.vi).sort()).toEqual(Object.keys(messages.en).sort());
		expect(keys.size).toBe(Object.keys(messages.en).length);
	});
});

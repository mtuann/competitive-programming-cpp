import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { EXAMPLE_EDGES, adjacency, bfs, dfs, extractCore, lineOf, messages, nodeCount, parseEdges } from './bfs-dfs';

const read = (p: string) => readFileSync(fileURLToPath(new URL(`../../../../../templates/graphs/${p}`, import.meta.url)), 'utf8');
const bfsCode = extractCore(read('bfs.cpp'), "cout << dist");
const dfsCode = extractCore(read('dfs-iterative.cpp'), 'for (int x : order)');

function rng(seed: number) {
	let s = seed;
	return (m: number) => {
		s = (s * 1103515245 + 12345) % 2 ** 31;
		return s % m;
	};
}
function randomGraph(rand: (m: number) => number): [number, number][] {
	const n = 2 + rand(9);
	const set = new Map<string, [number, number]>();
	const m = 1 + rand(14);
	for (let k = 0; k < m; k++) {
		const a = rand(n);
		const b = rand(n);
		if (a !== b) set.set(`${Math.min(a, b)}-${Math.max(a, b)}`, [a, b]);
	}
	if (set.size === 0) set.set('0-1', [0, 1]);
	return [...set.values()];
}

describe('bfs/dfs visualizer model', () => {
	it('code panels are the real template code', () => {
		for (const needle of ['q.push(source);', 'int u = q.front();', 'if (dist[v] != -1)', 'dist[v] = dist[u] + 1;'])
			expect(lineOf(bfsCode, needle), needle).toBeGreaterThan(0);
		for (const needle of ['st.push(0);', 'int u = st.top();', 'if (visited[u])', 'order.push_back(u);', 'st.push(v);'])
			expect(lineOf(dfsCode, needle), needle).toBeGreaterThan(0);
		expect(bfsCode.startsWith('int n =')).toBe(true);
		expect(dfsCode.startsWith('int n =')).toBe(true);
	});

	it('BFS distances match a brute-force relaxation; parents are shortest-path tree edges', () => {
		const rand = rng(5);
		for (let trial = 0; trial < 200; trial++) {
			const edges = randomGraph(rand);
			const n = nodeCount(edges);
			const src = rand(n);
			const s = collect(bfs(edges, src, bfsCode)).at(-1)!.state;
			const d = Array(n).fill(Infinity);
			d[src] = 0;
			for (let it = 0; it < n; it++) for (const [a, b] of edges) ((d[b] = Math.min(d[b], d[a] + 1)), (d[a] = Math.min(d[a], d[b] + 1)));
			expect(s.dist).toEqual(d.map((x) => (x === Infinity ? -1 : x)));
			for (let v = 0; v < n; v++) if (s.parent[v] >= 0) expect(s.dist[s.parent[v]] + 1).toBe(s.dist[v]);
		}
	});

	it('iterative DFS order equals recursive DFS preorder with sorted neighbours', () => {
		const rand = rng(9);
		for (let trial = 0; trial < 200; trial++) {
			const edges = randomGraph(rand);
			const n = nodeCount(edges);
			const g = adjacency(n, edges);
			const src = rand(n);
			const seen = Array(n).fill(false);
			const want: number[] = [];
			const go = (u: number) => {
				seen[u] = true;
				want.push(u);
				for (const v of g[u]) if (!seen[v]) go(v);
			};
			go(src);
			const s = collect(dfs(edges, src, dfsCode)).at(-1)!.state;
			expect(s.processed).toEqual(want);
		}
	});

	it('validates edge input', () => {
		expect(parseEdges('0-1, 0-2 1-3')).toEqual([
			[0, 1],
			[0, 2],
			[1, 3],
		]);
		expect(parseEdges('0-0')).toBeNull();
		expect(parseEdges('0-1 1-0')).toBeNull();
		expect(parseEdges('0-10')).toBeNull();
		expect(parseEdges('x')).toBeNull();
		expect(parseEdges('')).toBeNull();
	});

	it('default example step counts are within bounds', () => {
		for (const steps of [collect(bfs(EXAMPLE_EDGES, 0, bfsCode)), collect(dfs(EXAMPLE_EDGES, 0, dfsCode))]) {
			expect(steps.length).toBeGreaterThanOrEqual(8);
			expect(steps.length).toBeLessThanOrEqual(80);
		}
	});

	it('messages: same keys, every emitted key and placeholder exists', () => {
		const rand = rng(21);
		for (let trial = 0; trial < 30; trial++) {
			const edges = randomGraph(rand);
			const src = rand(nodeCount(edges));
			for (const s of [...collect(bfs(edges, src, bfsCode)), ...collect(dfs(edges, src, dfsCode))]) {
				const known = { ...s.vars, ...s.args };
				for (const lang of ['en', 'vi'] as const) {
					expect(messages[lang][s.msg], s.msg).toBeTruthy();
					for (const [, name] of messages[lang][s.msg].matchAll(/\{(\w+)\}/g)) expect(known, `${s.msg}: {${name}}`).toHaveProperty(name);
				}
			}
		}
		expect(Object.keys(messages.vi).sort()).toEqual(Object.keys(messages.en).sort());
	});
});

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { EXAMPLE_EDGES, EXAMPLE_QUERY, EXAMPLE_VALUES, extractStruct, lineOf, messages, parseEdges, run } from './euler-tour';

const template = readFileSync(
	fileURLToPath(new URL('../../../../../templates/graphs/euler-tour-subtree.cpp', import.meta.url)),
	'utf8',
);
const code = extractStruct(template);

function rng(seed: number) {
	let s = seed;
	return (m: number) => {
		s = (s * 1103515245 + 12345) % 2 ** 31;
		return s % m;
	};
}

function randomTree(rand: (m: number) => number, n: number): [number, number][] {
	return Array.from({ length: n - 1 }, (_, i) => [rand(i + 1), i + 1] as [number, number]);
}

describe('euler tour visualizer model', () => {
	it('code panel lines come from the real template', () => {
		const build = lineOf(code, 'void build(');
		expect(build).toBeGreaterThan(0);
		for (const needle of ['vector<int> stack = {root};', 'tin[u] = timer;', 'tout[u] = timer;', 'if (v == parent[u])', 'stack.push_back(v);'])
			expect(lineOf(code, needle, build), needle).toBeGreaterThan(build);
		expect(lineOf(code, 'return fenwick.range_sum(tin[u], tout[u]);')).toBeGreaterThan(0);
		expect(lineOf(code, 'fenwick.add(tin[u], delta);', lineOf(code, 'void point_set('))).toBeGreaterThan(0);
	});

	it('every subtree is the block [tin, tout) and sums match a brute force', () => {
		const rand = rng(3);
		for (let trial = 0; trial < 200; trial++) {
			const n = 1 + rand(10);
			const edges = randomTree(rand, n);
			const values = Array.from({ length: n }, () => rand(10));
			const q = { focus: rand(n), setNode: rand(n), setValue: rand(10) };
			const steps = collect(run(edges, values, q, code));
			const s = steps.at(-1)!.state;
			// brute-force subtree via parent pointers
			const inSub = (x: number, root: number) => {
				for (let y = x; y !== -1; y = s.parent[y]) if (y === root) return true;
				return false;
			};
			for (let u = 0; u < n; u++) {
				const block = s.order.slice(s.tin[u], s.tout[u]).sort((a, b) => a - b);
				const brute = Array.from({ length: n }, (_, x) => x).filter((x) => inSub(x, u));
				expect(block).toEqual(brute);
			}
			const vals = [...values];
			vals[q.setNode] = q.setValue;
			const want = vals.reduce((acc, val, x) => acc + (inSub(x, q.focus) ? val : 0), 0);
			expect(s.result).toBe(want);
		}
	});

	it('validates edge input', () => {
		expect(parseEdges('0-1, 0-2 2-3 2-4')).toEqual(EXAMPLE_EDGES);
		expect(parseEdges('0-1 1-0')).toBeNull();
		expect(parseEdges('0-1 2-3')).toBeNull();
		expect(parseEdges('0-5')).toBeNull();
		expect(parseEdges('a-b')).toBeNull();
		expect(parseEdges('')).toBeNull();
	});

	it('default example: step count within bounds and the template answers 8 then 10', () => {
		const steps = collect(run(EXAMPLE_EDGES, EXAMPLE_VALUES, EXAMPLE_QUERY, code));
		expect(steps.length).toBeGreaterThanOrEqual(8);
		expect(steps.length).toBeLessThanOrEqual(80);
		expect(steps.find((s) => s.msg === 'query')!.state.result).toBe(8);
		expect(steps.at(-1)!.state.result).toBe(10);
	});

	it('messages: same keys, every emitted key and placeholder exists', () => {
		const rand = rng(11);
		for (let trial = 0; trial < 20; trial++) {
			const n = 2 + rand(8);
			const q = { focus: rand(n), setNode: rand(n), setValue: 7 };
			for (const s of collect(run(randomTree(rand, n), Array(n).fill(1), q, code))) {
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

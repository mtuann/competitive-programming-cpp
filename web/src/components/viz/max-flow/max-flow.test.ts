import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { EXAMPLE, TEMPLATE_EXAMPLE, dinic, extractCode, formatNetwork, lineOf, messages, parseNetwork, randomNetwork, referenceMaxFlow } from './max-flow';

const template = readFileSync(fileURLToPath(new URL('../../../../../templates/graphs/dinic.cpp', import.meta.url)), 'utf8');
const code = extractCode(template);

function seeded(seed: number) {
	let s = seed;
	return () => {
		s = (s * 1103515245 + 12345) % 2 ** 31;
		return s / 2 ** 31;
	};
}

describe('max-flow (Dinic) visualizer model', () => {
	it('code panel lines come from the real template', () => {
		expect(code.startsWith('bool bfs(')).toBe(true);
		for (const needle of ['level[s] = 0', 'level[e.to] = level[u] + 1', 'q.pop()', 'return level[t] != -1', 'if (u == t || pushed == 0) return pushed', 'long long tr = dfs(', 'if (tr == 0) continue', 'e.cap -= tr', 'return 0;', 'while (bfs(s, t))', 'return flow;']) {
			expect(lineOf(code, needle), needle).toBeGreaterThan(0);
		}
	});

	it('article example: flow 2 in two phases, min cut {s}', () => {
		const net = parseNetwork(EXAMPLE)!;
		const steps = collect(dinic(net, code));
		const final = steps.at(-1)!.state;
		expect(final.total).toBe(2);
		expect(final.sideS).toEqual([true, false, false, false, false]);
		expect(steps.length).toBeGreaterThanOrEqual(8);
		expect(steps.length).toBeLessThanOrEqual(80);
	});

	it('template example gives 5', () => {
		const final = collect(dinic(parseNetwork(TEMPLATE_EXAMPLE)!, code)).at(-1)!.state;
		expect(final.total).toBe(5);
	});

	it('matches a reference max flow on random networks; flow is feasible and the cut certifies it', () => {
		for (let seed = 1; seed <= 300; seed++) {
			const net = parseNetwork(randomNetwork(seeded(seed)))!;
			expect(net, `seed ${seed}`).not.toBeNull();
			const steps = collect(dinic(net, code));
			expect(steps.length, `seed ${seed}`).toBeLessThanOrEqual(120);
			const final = steps.at(-1)!.state;
			expect(final.total, `seed ${seed}`).toBe(referenceMaxFlow(net));
			const balance = Array<number>(net.names.length).fill(0);
			net.edges.forEach((e, id) => {
				expect(final.flow[id]).toBeGreaterThanOrEqual(0);
				expect(final.flow[id]).toBeLessThanOrEqual(e.cap);
				balance[e.u] -= final.flow[id];
				balance[e.v] += final.flow[id];
			});
			balance.forEach((b, v) => {
				if (v !== net.s && v !== net.t) expect(b).toBe(0);
			});
			const cut = net.edges.reduce((acc, e, id) => acc + (final.cutEdges![id] ? e.cap : 0), 0);
			expect(cut).toBe(final.total);
		}
	});

	it('parses and validates input', () => {
		const net = parseNetwork('s-a:3 a-t:2')!;
		expect(net.names).toEqual(['s', 'a', 't']);
		expect(formatNetwork(net)).toBe('s-a:3, a-t:2');
		expect(parseNetwork('a-b:3')).toBeNull();
		expect(parseNetwork('s-s:1, s-t:1')).toBeNull();
		expect(parseNetwork('s-t:0')).toBeNull();
		expect(parseNetwork('s-t:1, s-t:2')).toBeNull();
		expect(parseNetwork('s-t')).toBeNull();
	});

	it('every step message exists in both languages', () => {
		const keys = new Set<string>();
		for (let seed = 1; seed <= 100; seed++) for (const s of collect(dinic(parseNetwork(randomNetwork(seeded(seed)))!, code))) keys.add(s.msg);
		for (const s of collect(dinic(parseNetwork(EXAMPLE)!, code))) keys.add(s.msg);
		for (const key of keys) {
			expect(messages.en[key], key).toBeTruthy();
			expect(messages.vi[key], key).toBeTruthy();
		}
		expect(Object.keys(messages.vi).sort()).toEqual(Object.keys(messages.en).sort());
		console.log('message keys seen:', [...keys].sort().join(' '));
	});
});

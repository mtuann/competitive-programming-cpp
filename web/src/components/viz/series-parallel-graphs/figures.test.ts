import { describe, expect, it } from 'vitest';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import { seeded } from '../kit/stepper/rng';
import * as F from './figures';
import { BRIDGE, EXAMPLE, SP_LINES, spDemo, type SpInput } from './sp';

const name = (t: { nodes: { name: string }[] }, n: string) => t.nodes.findIndex((x) => x.name === n);

describe('series-parallel figures', () => {
	it('demo contract, code lines, errors', () => {
		for (const [k, v] of Object.entries(SP_LINES)) expect(v, k).toBeGreaterThan(0);
		checkDemoContract(expect as never, spDemo, { minSteps: 8, maxSteps: 20 });
		checkErrors(expect as never, spDemo, [{ e: 'x', st: '1 2' }, { e: '1-9', st: '1 2' }, { e: '1-1', st: '1 2' }, { e: '1-2 '.repeat(13), st: '1 2' }, { e: '1-2', st: '1 1' }]);
	});

	it('worked example: the steps the page shows', () => {
		const st = F.steps();
		expect(st.map((s) => s.msg)).toEqual(['start', 'series', 'series', 'merge', 'series', 'series', 'series', 'merge', 'good']);
		expect(st[0].args?.q).toBe('3, 4, 6');
		expect(st.filter((s) => s.msg === 'series').map((s) => [s.args?.v, s.args?.x, s.args?.y])).toEqual([[3, 2, 5], [4, 2, 5], [6, 5, 7], [2, 1, 5], [5, 1, 7]]);
		expect(st[3].args?.pushed).toBe('Now 2 and 5 have two neighbors and join the queue.');
		expect(st[3].state.queue).toEqual([6, 2, 5]);
		expect(st[8].args).toMatchObject({ k: 15, m: 8 });
		const t = F.decompose(EXAMPLE)!;
		expect(t.nodes.length).toBe(15);
		expect(t.nodes[t.root].name).toBe('P2');
		expect(st[5].args).toMatchObject({ l: '1-2', r: 'P1' });
		expect(st[6].args).toMatchObject({ l: 'S2', r: 'S6' });
	});

	it('worked example: chains, pairs and the sum 82', () => {
		const t = F.decompose(EXAMPLE)!;
		expect(F.maximalChains(t)).toEqual([[2, 3, 5], [2, 4, 5], [1, 2, 5, 6, 7]]);
		const pairs = F.goodPairs(EXAMPLE);
		expect(pairs).toEqual([[1, 5], [1, 6], [2, 5], [2, 6], [2, 7], [5, 7]]);
		expect(pairs.reduce((a, [u, v]) => a + u * v, 0)).toBe(82);
		// (S^2 - Q) / 2 - next - ends for the long chain: 21, 115, 2 + 10 + 30 + 42, 7
		const c = [1, 2, 5, 6, 7];
		const S = c.reduce((a, x) => a + x, 0);
		const Q = c.reduce((a, x) => a + x * x, 0);
		const next = c.slice(1).reduce((a, x, i) => a + x * c[i], 0);
		expect([S, Q, next, (S * S - Q) / 2 - next - 7]).toEqual([21, 115, 84, 72]);
	});

	it('worked example: spanning trees, resistance, independent set', () => {
		const t = F.decompose(EXAMPLE)!;
		const f = F.treeCounts(t);
		const at = (n: string) => f[name(t, n)];
		expect([at('S3'), at('P1'), at('S2'), at('S6'), at('S5'), at('P2')]).toEqual([[1, 2], [4, 4], [4, 8], [1, 2], [4, 16], [20, 16]]);
		const m = F.misTables(t);
		const g = (n: string) => m.f[name(t, n)];
		expect(g('S3')).toEqual([[3, 0], [0, 0]]);
		expect(g('S4')).toEqual([[4, 0], [0, 0]]);
		expect(g('P1')).toEqual([[7, 0], [0, 0]]);
		expect(m.best).toBe(14); // 3 + 4 + 7
		// brute force over all vertex subsets
		let best = 0;
		for (let mask = 0; mask < 1 << EXAMPLE.n; mask += 1) {
			if (EXAMPLE.edges.some(([u, v]) => (mask >> (u - 1)) & (mask >> (v - 1)) & 1)) continue;
			let w = 0;
			for (let v = 1; v <= EXAMPLE.n; v += 1) if ((mask >> (v - 1)) & 1) w += v;
			best = Math.max(best, w);
		}
		expect(best).toBe(14);
	});

	it('the bridge: terminals decide', () => {
		expect(F.decompose(BRIDGE)).toBeNull();
		expect(F.steps(BRIDGE).map((s) => s.msg)).toEqual(['start', 'bad']);
		expect(F.decompose({ ...BRIDGE, s: 2, t: 3 })).not.toBeNull();
		expect(F.decompose({ ...BRIDGE, s: 1, t: 2 })).not.toBeNull();
		expect(F.wellDesigned(BRIDGE)).toBe(false);
	});

	it('random graphs: reductions = the definition, good pairs = try every extra edge', () => {
		const rand = seeded(2206);
		let yes = 0;
		for (let it = 0; it < 500; it += 1) {
			let g: SpInput = spDemo.random(rand);
			if (it % 2) {
				const n = 3 + Math.floor(rand() * 4);
				const edges: [number, number][] = [];
				for (let v = 2; v <= n; v += 1) edges.push([1 + Math.floor(rand() * (v - 1)), v]);
				for (let k = 0; k < 3; k += 1) {
					const u = 1 + Math.floor(rand() * n);
					const v = 1 + Math.floor(rand() * n);
					if (u !== v && !edges.some(([a, b]) => (a === u && b === v) || (a === v && b === u))) edges.push([u, v]);
				}
				g = { n, edges, s: 1, t: n };
			}
			const ok = F.decompose(g) !== null;
			expect(ok).toBe(F.wellDesigned(g));
			if (!ok) continue;
			yes += 1;
			const brute: [number, number][] = [];
			for (let u = 1; u <= g.n; u += 1)
				for (let v = u + 1; v <= g.n; v += 1) {
					if (g.edges.some(([a, b]) => (a === u && b === v) || (a === v && b === u))) continue;
					if (F.wellDesigned({ ...g, edges: [...g.edges, [u, v]] })) brute.push([u, v]);
				}
			expect(F.goodPairs(g)).toEqual(brute);
		}
		expect(yes).toBeGreaterThan(150);
	});
});

import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { closureDef, closureExample, closureLines, closureMessages, closureSteps } from './closure';

const run = (g = closureExample) => collect(closureSteps(g), 5000);
const last = (g = closureExample) => {
	const st = run(g);
	return st[st.length - 1].state.result as { flow: number; cut: number; best: number; kept: number[]; side: boolean[]; phases: number; paths: string[]; cutEdges: number[] };
};

/** brute force: max-weight closure of the example over all 2^6 subsets */
function bruteClosure(w: number[]) {
	const n = w.length;
	let best = 0;
	for (let mask = 0; mask < 1 << n; mask += 1) {
		let ok = true;
		for (let i = 2; i <= n; i += 1) for (let d = 1; d < i; d += 1) if (i % d === 0 && mask >> (i - 1) & 1 && !(mask >> (d - 1) & 1)) ok = false;
		if (!ok) continue;
		let s = 0;
		for (let i = 1; i <= n; i += 1) if (mask >> (i - 1) & 1) s += w[i - 1];
		best = Math.max(best, s);
	}
	return best;
}

/** brute-force min s-t cut over all vertex bipartitions */
function bruteCut(g: typeof closureExample) {
	const n = g.n;
	let best = Infinity;
	for (let mask = 0; mask < 1 << n; mask += 1) {
		if (!(mask & 1) || mask >> (n - 1) & 1) continue;
		let c = 0;
		for (const e of g.edges) if (mask >> e.u & 1 && !(mask >> e.v & 1)) c += e.w;
		best = Math.min(best, c);
	}
	return best;
}

describe('min-cut modeling visualizer', () => {
	it('code lines exist and messages match', () => {
		for (const v of Object.values(closureLines)) expect(v).toBeGreaterThan(0);
		expect(Object.keys(closureMessages.vi).sort()).toEqual(Object.keys(closureMessages.en).sort());
		for (const s of run()) expect(closureMessages.en).toHaveProperty(s.msg);
	});
	it('worked example: the numbers the page prints', () => {
		expect(closureExample.n).toBe(8);
		expect(closureExample.edges.length).toBe(14);
		expect(closureExample.edges.filter((e) => e.w === 11).length).toBe(8);
		const r = last();
		expect(r.flow).toBe(5);
		expect(r.cut).toBe(5);
		expect(r.best).toBe(5);
		expect(r.best).toBe(bruteClosure([-4, 3, -2, 5, 1, 1]));
		expect(r.kept).toEqual([1, 2, 4, 5]);
		expect(r.paths).toEqual(['s→2→1→t +3', 's→4→1→t +1', 's→6→3→t +1']);
		expect(r.phases).toBe(1);
		expect(r.cutEdges.map((i) => `${closureExample.edges[i].u}->${closureExample.edges[i].v}`)).toEqual(['1->7', '0->6']);
		const st = run();
		expect(st.length).toBeGreaterThanOrEqual(8);
		expect(st.length).toBeLessThanOrEqual(80);
		expect(st.map((s) => s.msg)).toEqual(['start', 'levels', 'push', 'push', 'push', 'blocked', 'maxflow', 'cut', 'done']);
	});
	it('random networks: max flow = brute min cut = capacity of the reported cut', () => {
		let seed = 7;
		const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
		for (let it = 0; it < 300; it += 1) {
			const g = closureDef.random!(rand);
			const r = last(g);
			expect(r.flow).toBe(bruteCut(g));
			expect(r.cut).toBe(r.flow);
			expect(run(g).length).toBeLessThanOrEqual(80);
		}
	});
});

describe('closure frames', () => {
	it('finds every frame the page shows', async () => {
		const { closureFrames } = await import('./closure');
		expect(closureFrames()).toEqual({ start: 0, levels: 1, push1: 2, push2: 3, push3: 4, cut: 7, done: 8 });
	});
});

describe('guided exercise answers', () => {
	const rules = closureExample.edges.filter((e) => e.u !== 0 && e.v !== 7);
	it('check 2: cost of gem 3 lowered to 1', () => {
		const g = { ...closureExample, edges: closureExample.edges.map((e) => (e.u === 3 && e.v === 7 ? { ...e, w: 1 } : e)) };
		const r = last(g);
		expect([r.flow, r.kept]).toEqual([5, [1, 2, 4, 5]]);
	});
	it('check 3: the MUL sample', () => {
		const edges = [
			{ u: 0, v: 1, w: 1 }, { u: 0, v: 2, w: 2 }, { u: 0, v: 4, w: 4 }, { u: 0, v: 5, w: 5 }, { u: 0, v: 6, w: 3 }, { u: 3, v: 7, w: 6 },
			...rules.map((e) => ({ ...e, w: 16 })),
		];
		const r = last({ ...closureExample, edges });
		expect([r.flow, r.best, r.kept]).toEqual([3, 12, [1, 2, 4, 5]]);
	});
	it('check 4: rule capacity 1 breaks the model', () => {
		const g = { ...closureExample, edges: closureExample.edges.map((e) => (e.w === 11 ? { ...e, w: 1 } : e)) };
		const r = last(g);
		expect(r.flow).toBeLessThan(5);
	});
});

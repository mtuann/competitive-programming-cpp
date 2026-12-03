import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { seeded } from '../kit/stepper/rng';
import { collect } from '../kit/types';
import type { TreeInput } from '../engines/tree-ops/types';
import { kdLines, kdMessages, randomRelabelled, vtLines, vtMessages, type VtResult } from './virtual-tree';
import { costs, kdPageDef, kdResult, kdRun, lcaMatrix, lcaMethods, vtFrames, vtPageDef, vtResult, vtRun } from './figures';

/** Brute force by definition (engine ids): keys + LCAs of all pairs; parent = nearest proper ancestor in the set. */
function brute(t: TreeInput, keys: number[]) {
	const anc = (v: number) => {
		const a: number[] = [];
		for (let x = v; x >= 0; x = t.parent[x]) a.push(x);
		return a;
	};
	const lca = (a: number, b: number) => {
		const s = new Set(anc(a));
		return anc(b).find((x) => s.has(x))!;
	};
	const set = new Set(keys);
	for (const a of keys) for (const b of keys) set.add(lca(a, b));
	const par = new Map<number, number>();
	for (const v of set) par.set(v, anc(v).slice(1).find((x) => set.has(x)) ?? -1);
	return { set, par };
}

/** Brute force for Kingdom and its Cities: try every set of non-key vertices to capture. */
function bruteKingdom(t: TreeInput, keys: number[]) {
	const n = t.n;
	const key = new Set(keys);
	let best = -1;
	for (let mask = 0; mask < 1 << n; mask += 1) {
		let ok = true;
		let cnt = 0;
		for (let v = 0; v < n; v += 1) if ((mask >> v) & 1) (cnt += 1, key.has(v) && (ok = false));
		if (!ok || (best >= 0 && cnt >= best)) continue;
		const comp = Array.from({ length: n }, (_, i) => i);
		const find = (x: number): number => (comp[x] === x ? x : (comp[x] = find(comp[x])));
		for (let v = 0; v < n; v += 1) {
			const p = t.parent[v];
			if (p >= 0 && !((mask >> v) & 1) && !((mask >> p) & 1)) comp[find(v)] = find(p);
		}
		const seen = new Set<number>();
		let good = true;
		for (const k of key) {
			const r = find(k);
			if (seen.has(r)) good = false;
			seen.add(r);
		}
		if (good) best = cnt;
	}
	return best;
}

describe('virtual tree page definitions', () => {
	it('code lines exist and messages match', () => {
		for (const [k, v] of Object.entries(vtLines)) expect(v, k).toBeGreaterThan(0);
		for (const [k, v] of Object.entries(kdLines)) expect(v, k).toBeGreaterThan(0);
		expect(missingMessages(vtRun(), vtMessages)).toEqual([]);
		expect(missingMessages(kdRun(), kdMessages)).toEqual([]);
	});

	it('random relabelled trees and key sets: nodes and parents by definition, Kingdom vs brute force', () => {
		const rand = seeded(11);
		for (let round = 0; round < 150; round += 1) {
			const t = randomRelabelled(rand);
			const sel = Object.fromEntries(['k1', 'k2', 'k3', 'k4', 'k5'].map((k) => [k, Math.floor(rand() * t.n)]));
			const keys = Object.values(sel);
			const st = collect(vtPageDef.run(t, sel), 2000);
			expect(st.length).toBeLessThanOrEqual(40);
			expect(missingMessages(st, vtMessages)).toEqual([]);
			const r = st[st.length - 1].state.result as unknown as VtResult;
			const b = brute(t, keys);
			expect(new Set(r.nodes)).toEqual(b.set);
			expect(r.nodes.length).toBeLessThanOrEqual(2 * new Set(keys).size - 1);
			r.nodes.forEach((v, i) => expect(r.par[i]).toBe(b.par.get(v)));
			for (let i = 0; i + 1 < r.nodes.length; i += 1) expect(r.tin[r.nodes[i]]).toBeLessThan(r.tin[r.nodes[i + 1]]);
			const kd = collect(kdPageDef.run(t, sel), 2000);
			expect(missingMessages(kd, kdMessages)).toEqual([]);
			expect((kd[kd.length - 1].state.result as unknown as VtResult).answer).toBe(bruteKingdom(t, keys));
		}
	});
});

describe('virtual tree figures: numbers printed on the page', () => {
	it('worked example', () => {
		const r = vtResult();
		expect(r.tin.map((x, v) => [v + 1, x])).toEqual([
			[1, 1], [2, 2], [3, 9], [4, 3], [5, 7], [6, 4], [7, 5], [8, 8], [9, 10], [10, 13], [11, 11], [12, 12], [13, 14], [14, 6],
		]);
		expect(r.nodes.map((v) => v + 1)).toEqual([1, 2, 4, 6, 14, 8, 13]);
		expect(r.par.map((p) => p + 1)).toEqual([0, 1, 2, 4, 4, 2, 1]);
		const st = vtRun();
		const f = vtFrames();
		expect(f.count).toBe(st.length);
		expect(st.length).toBe(1 + 1 + 4 + 1 + 7 + 1);
		expect(st[f.sorted].args?.keys).toBe('2 6 14 8 13');
		expect(st[f.lcaDup].args).toMatchObject({ a: 2, b: 6, l: 2 });
		expect(st[f.lcaNew].args).toMatchObject({ a: 6, b: 14, l: 4 });
		expect(st.filter((s) => s.msg.startsWith('lca_')).map((s) => `${s.args?.a},${s.args?.b},${s.args?.l},${s.msg}`)).toEqual([
			'2,6,2,lca_dup', '6,14,4,lca_new', '14,8,2,lca_dup', '8,13,1,lca_new',
		]);
		expect(st[f.unique].args).toMatchObject({ m: 7, k: 5, mx: 9 });
		expect(st[f.pop8].args).toMatchObject({ v: 8, p: 2, popped: '14, 4', d: 2 });
		const p13 = st.find((s) => s.msg === 'pop_attach' && s.args?.v === 13)!;
		expect(p13.args).toMatchObject({ p: 1, popped: '8, 2', d: 3 });
		const kd = kdRun();
		expect(kdResult().answer).toBe(3);
		expect(kd[f.cap4].args).toMatchObject({ v: 4, c: 2, ans: 1 });
		expect(kd[f.key2].args).toMatchObject({ v: 2, c: 1, ans: 2 });
		expect(kd[f.cap1].args).toMatchObject({ v: 1, c: 2, ans: 3 });
		expect(f.kdCount).toBe(kd.length);
	});

	it('counterexample and costs', () => {
		const m = lcaMethods();
		expect(m.map((r) => r.calls)).toEqual([3, 2, 2]);
		expect(m[0].nodes).toEqual([2, 4, 6, 14, 8]);
		expect(m[1].missing).toEqual([]);
		expect(m[2].missing).toEqual([4]);
		expect(lcaMatrix('vi').rows.length).toBe(3);
		const c = costs(100000, 100000);
		expect(c.LOG).toBe(17);
		expect(Math.round(c.up / 1e5) / 10).toBe(6.8);
		expect(Math.round(c.total / 1e5) / 10).toBe(11.2);
		expect(c.brute).toBe(1e10);
		expect(c.vt).toBe(5.1e6);
	});
});

import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { seeded } from '../kit/stepper/rng';
import { collect } from '../kit/types';
import { formatGraph, parseGraph } from '../engines/graph-algo/parse';
import type { GraphInput } from '../engines/graph-algo/types';
import { chuliuDef, chuliuLines, chuliuMessages } from './chuliu';
import { chuliuAnswer, chuliuRun, dmstExample, growDef, growExample, growRun, workedFrames } from './figures';

/** Brute force: every non-root vertex picks one entering edge; keep choices whose parent links reach the root. */
function brute(g: GraphInput, root: number): number | null {
	const into: number[][] = Array.from({ length: g.n }, () => []);
	g.edges.forEach((e, i) => e.u !== e.v && into[e.v].push(i));
	for (let v = 0; v < g.n; v += 1) if (v !== root && !into[v].length) return null;
	let best: number | null = null;
	const pick = Array(g.n).fill(0);
	for (;;) {
		let sum = 0;
		let ok = true;
		for (let v = 0; v < g.n && ok; v += 1) {
			if (v === root) continue;
			sum += g.edges[into[v][pick[v]]].w;
			let x = v;
			let steps = 0;
			while (x !== root && steps <= g.n) (x = g.edges[into[x][pick[x]]].u), (steps += 1);
			ok = x === root;
		}
		if (ok && (best === null || sum < best)) best = sum;
		let v = 0;
		while (v < g.n && (v === root || ++pick[v] === into[v].length)) {
			if (v !== root) pick[v] = 0;
			v += 1;
		}
		if (v >= g.n) break;
	}
	return best;
}

/** The recovered edges are an arborescence rooted at `root` of the claimed weight. */
function isTree(g: GraphInput, root: number, ids: number[], total: number) {
	if (ids.length !== g.n - 1) return false;
	const par = Array(g.n).fill(-1);
	let sum = 0;
	for (const i of ids) {
		const e = g.edges[i];
		if (e.v === root || par[e.v] !== -1) return false;
		par[e.v] = e.u;
		sum += e.w;
	}
	for (let v = 0; v < g.n; v += 1) {
		let x = v;
		let steps = 0;
		while (x !== root && steps <= g.n) (x = par[x]), (steps += 1);
		if (x !== root) return false;
	}
	return sum === total;
}

describe('Chu-Liu visualizer', () => {
	it('has code lines, matching messages and a sane step count', () => {
		for (const [k, line] of Object.entries(chuliuLines)) expect(line, k).toBeGreaterThan(0);
		expect(Object.keys(chuliuMessages.en).sort()).toEqual(Object.keys(chuliuMessages.vi).sort());
		const s = chuliuRun();
		expect(missingMessages(s, chuliuMessages)).toEqual([]);
		expect(s.length).toBeGreaterThanOrEqual(8);
		expect(s.length).toBeLessThanOrEqual(80);
		expect(missingMessages(growRun(), growDef.messages as never)).toEqual([]);
	});

	it('the example round-trips through the editor', () => {
		const r = parseGraph(formatGraph(chuliuDef.example, 1), { directed: true, weighted: true, weightRange: chuliuDef.weightRange, base: 1 });
		expect(r.ok && r.graph).toEqual(chuliuDef.example);
	});

	it('matches the brute force and recovers a valid tree on random digraphs', () => {
		const rnd = seeded(20261203);
		let reachable = 0;
		for (let t = 0; t < 400; t += 1) {
			const g = chuliuDef.random!(rnd);
			if (t % 3 === 0) for (const e of g.edges) e.w = 1 + Math.floor(rnd() * 3);  // ties
			if (t % 5 === 0) for (const e of g.edges) e.w -= 4;  // negative weights
			const root = Math.floor(rnd() * g.n);
			const steps = collect(chuliuDef.run(g, { root }), 5000);
			const res = steps[steps.length - 1].state.result as { total: number | null; edges: number[] };
			expect(res.total, JSON.stringify(g)).toBe(brute(g, root));
			if (res.total !== null) {
				reachable += 1;
				expect(isTree(g, root, res.edges, res.total), JSON.stringify(g)).toBe(true);
			}
		}
		expect(reachable).toBeGreaterThan(50);
	});

	it('prints the worked example numbers', () => {
		const a = chuliuAnswer();
		expect(a.total).toBe(17);
		expect(a.rounds).toBe(3);
		expect(a.printed).toEqual(['1→2', '2→3', '3→4', '4→5', '5→6']);
		const s = chuliuRun();
		const f = workedFrames();
		for (const [k, v] of Object.entries(f)) expect(v, k).toBeGreaterThanOrEqual(0);
		expect(s[f.pick2].args).toMatchObject({ a: '4', b: '2', w: 3 });
		expect(s[f.cycleA].args!.cyc).toBe('2 → 3 → 4 → 2');
		expect(s[f.cycleB].args!.cyc).toBe('5 → 6 → 5');
		expect(s[f.contract1].args).toMatchObject({ total: 9, cnt: 5 });
		// reduced weights after round 1: 1->2: 5, 1->3: 7, 4->5: 3, 2->6: 5, 6->3: 1
		const labels = s[f.contract1].state.edges.map((e) => e.label);
		expect([labels[0], labels[1], labels[5], labels[8], labels[9]]).toEqual(['5', '7', '3', '5', '1']);
		expect(s[f.cycleC].args!.cyc).toBe('A → B → A');
		const c2 = s.find((x) => x.msg === 'contract' && x.args!.k === 2)!;
		expect(c2.args).toMatchObject({ total: 13, cnt: 2 });
		expect(s[f.nocycle].args).toMatchObject({ k: 3, added: 4, total: 17 });
		expect(s[f.expandC].args).toMatchObject({ eu: 1, ev: 2, into: 'A', du: 6, dv: 3 });
		expect(s[f.expandA].args).toMatchObject({ eu: 1, ev: 2, into: '2', du: 4, dv: 2 });
		const eb = s.find((x) => x.msg === 'expand' && x.args!.name === 'B')!;
		expect(eb.args).toMatchObject({ eu: 4, ev: 5, into: '5', du: 6, dv: 5 });
		expect(f.count).toBe(s.length);
	});

	it('the root changes the answer: P4716 samples', () => {
		const p: GraphInput = {
			n: 4,
			directed: true,
			weighted: true,
			edges: [
				{ u: 0, v: 1, w: 3 },
				{ u: 0, v: 2, w: 1 },
				{ u: 3, v: 0, w: 2 },
				{ u: 3, v: 1, w: 2 },
				{ u: 2, v: 1, w: 1 },
				{ u: 2, v: 3, w: 1 },
			],
		};
		expect(chuliuAnswer(p, 1).total).toBe(3);
		expect(chuliuAnswer(p, 1).printed).toEqual(['3→2', '1→3', '3→4']);
		expect(chuliuAnswer(p, 3).total).toBe(4);
		expect(chuliuAnswer(p, 2).total).toBe(null);
	});

	it('counterexample: growing from the root gives 12, the optimum is 11', () => {
		const s = growRun();
		expect(s.map((x) => x.args!.total).slice(0, 2)).toEqual([2, 12]);
		expect(s[s.length - 1].state.result).toEqual({ total: 12, optimum: 11 });
		expect(chuliuAnswer(growExample, 1).printed).toEqual(['3→2', '1→3']);
	});
	it('guided exercise and check-yourself answers', () => {
		const ex = dmstExample;
		// 2: root 4 -> nothing enters 1
		const s2 = chuliuRun(ex, 4);
		expect(s2[s2.length - 1].msg).toBe('unreachable');
		expect(s2[s2.length - 1].args!.v).toBe('1');
		// 3: without 1->2 and 1->3: unreachable C in round 3
		const g3 = { ...ex, edges: ex.edges.filter((e) => e.u !== 0) };
		const s3 = chuliuRun(g3, 1);
		const last3 = s3[s3.length - 1];
		expect(last3.msg).toBe('unreachable');
		expect(last3.args!.v).toBe('C');
		expect(s3.filter((x) => x.msg === 'round').length).toBe(3);
		// 4: 6->3 weight 9: same tree, 17, two rounds
		const g4 = { ...ex, edges: ex.edges.map((e, i) => (i === 9 ? { ...e, w: 9 } : e)) };
		expect(chuliuAnswer(g4, 1).total).toBe(17);
		expect(chuliuAnswer(g4, 1).rounds).toBe(2);
		// 5: 1->2 (5), 2->3 (1), 3->2 (1): 6
		const g5: GraphInput = { n: 3, directed: true, weighted: true, edges: [{ u: 0, v: 1, w: 5 }, { u: 1, v: 2, w: 1 }, { u: 2, v: 1, w: 1 }] };
		expect(chuliuAnswer(g5, 1).total).toBe(6);
		// check yourself 1: 1->2 (4), 1->3 (4), 2->3 (1), 3->2 (1): 5
		const c1: GraphInput = { n: 3, directed: true, weighted: true, edges: [{ u: 0, v: 1, w: 4 }, { u: 0, v: 2, w: 4 }, { u: 1, v: 2, w: 1 }, { u: 2, v: 1, w: 1 }] };
		const r1 = chuliuRun(c1, 1);
		expect(r1.find((x) => x.msg === 'contract')!.args!.total).toBe(2);
		expect(chuliuAnswer(c1, 1).total).toBe(5);
		// check yourself 4: shortest-path tree 5 vs arborescence 4
		const c4: GraphInput = { n: 3, directed: true, weighted: true, edges: [{ u: 0, v: 1, w: 2 }, { u: 1, v: 2, w: 2 }, { u: 0, v: 2, w: 3 }] };
		expect(chuliuAnswer(c4, 1).total).toBe(4);
	});
});

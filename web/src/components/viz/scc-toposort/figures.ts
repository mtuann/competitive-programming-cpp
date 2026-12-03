/**
 * Figures of the Topological Sort And SCC page (EN and VI import the same functions). Every frame is one step of an
 * engine run on the worked example, picked by what happens in it; figures.test.ts asserts every number the page prints.
 * Vertices are printed 1..n like the templates; the engine runs on ids 0..n-1 inside.
 */
import { collect, type Lang } from '../kit/types';
import type { Mark } from '../kit/marks';
import { topoDef } from '../engines/graph-algo/demos/topo';
import type { GAStep, GraphAlgoDef, GraphInput, Panel } from '../engines/graph-algo/types';
import { COINS, EXAMPLE, POSITIONS, kosarajuDef, type KosarajuResult } from './kosaraju';
import { kahnOrder, makeDagDpDef, type DagDpResult } from './dagdp';

export { COINS, EXAMPLE, kosarajuDef };

const run = (def: GraphAlgoDef, g: GraphInput = def.example): GAStep[] => collect(def.run(g, {}), 2000);

/* ------------------------------------------------------------------ Kosaraju on the worked example */

export function kosarajuRun(g: GraphInput = EXAMPLE): GAStep[] {
	return run(kosarajuDef, g);
}
/** comp[1..n] (index 0 unused), count, and the pass-1 finish order, all as printed (1-based). */
export function kosarajuAnswer(g: GraphInput = EXAMPLE) {
	const st = kosarajuRun(g);
	const r = st[st.length - 1].state.result as unknown as KosarajuResult;
	return { comp: [0, ...r.comp], count: r.count, order: r.order.map((v) => v + 1) };
}

/** Step indices of the worked example, in page order. */
export function kosarajuFrames() {
	const st = kosarajuRun();
	const idx = (msg: string) => st.map((s, i) => (s.msg === msg ? i : -1)).filter((i) => i >= 0);
	const starts = idx('start2');
	return {
		/** pass 1: the deepest point, vertex 8 finishes first */
		firstFinish: idx('finish')[0],
		/** pass 1 is over: order is complete */
		pass1Done: idx('finish').at(-1)!,
		/** pass 2: the first component {1, 2, 3} is complete (the step before the second start) */
		firstComp: starts[1] - 1,
		/** pass 2: the first blocked edge (into component 1) */
		firstBlocked: idx('blocked')[0],
		last: st.length - 1,
		count: st.length,
		pushes: idx('push').length,
		finishes: idx('finish').length,
		assigns: idx('assign').length,
		blocked: idx('blocked').length,
		starts2: starts.length,
		startStep: (s: number) => st.findIndex((x) => x.msg === 'start2' && x.args?.s === s),
	};
}

/* ------------------------------------------------------------------ condensation + DP */

/** The condensation of g: one vertex per component (ids 0..count-1 = comp 1..count), edges deduplicated in the
 * order the solution scans them (u = 1..n, adjacency in input order). */
export function condensation(g: GraphInput = EXAMPLE): GraphInput {
	const { comp, count } = kosarajuAnswer(g);
	const adj: number[][] = Array.from({ length: g.n }, () => []);
	g.edges.forEach((e) => adj[e.u].push(e.v));
	const seen = new Set<string>();
	const edges: { u: number; v: number; w: number }[] = [];
	for (let u = 0; u < g.n; u += 1)
		for (const v of adj[u]) {
			const a = comp[u + 1] - 1;
			const b = comp[v + 1] - 1;
			if (a !== b && !seen.has(`${a}-${b}`)) (seen.add(`${a}-${b}`), edges.push({ u: a, v: b, w: 1 }));
		}
	return { n: count, directed: true, weighted: false, edges };
}
/** Coins of each component, index = component id - 1. */
export function componentCoins(g: GraphInput = EXAMPLE, coins: number[] = COINS): number[] {
	const { comp, count } = kosarajuAnswer(g);
	const out = Array(count).fill(0);
	for (let v = 1; v <= g.n; v += 1) out[comp[v] - 1] += coins[v];
	return out;
}

export const CONDENSED: GraphInput = condensation();
const condPositions = [
	{ x: 0.08, y: 0.5 },
	{ x: 0.5, y: 0.12 },
	{ x: 0.5, y: 0.88 },
	{ x: 0.92, y: 0.5 },
];
export const dagDpDef: GraphAlgoDef = makeDagDpDef(CONDENSED, componentCoins(), condPositions);

export function dagDpAnswer(): DagDpResult & { pathLabels: number[]; bestLabels: number[] } {
	const st = run(dagDpDef);
	const r = st[st.length - 1].state.result as unknown as DagDpResult;
	return { ...r, pathLabels: r.path.map((v) => v + 1), bestLabels: r.best };
}
export function dagDpFrames() {
	const st = run(dagDpDef);
	return { order: 0, last: st.length - 1, count: st.length };
}

/* ------------------------------------------------------------------ Kahn, labelled 1..n */

const VERTEX_KEYS = new Set(['u', 'v']);
function oneBased(st: GAStep): GAStep {
	const shift = (o?: Record<string, string | number>) =>
		o &&
		Object.fromEntries(
			Object.entries(o).map(([k, x]) => [
				k,
				VERTEX_KEYS.has(k) && typeof x === 'number' ? x + 1 : k === 'list' && typeof x === 'string' ? x.replace(/\d+/g, (d) => String(Number(d) + 1)) : x,
			]),
		);
	const panels: Panel[] = st.state.panels.map((p) => {
		if (p.kind === 'queue') return { ...p, items: p.items.map((x) => Number(x) + 1) };
		if (p.kind === 'array') {
			const title = typeof p.title === 'string' ? p.title : p.title.en;
			return title === 'order' ? { ...p, values: p.values.map((x) => Number(x) + 1) } : { ...p, indexBase: 1 };
		}
		return p;
	});
	return { ...st, args: shift(st.args), vars: shift(st.vars), state: { ...st.state, panels } };
}

/** The engine's Kahn run (lines of templates/graphs/toposort-kahn.cpp) with vertices printed 1..n. */
export const kahnPageDef: GraphAlgoDef = {
	...topoDef,
	key: 'kahn',
	base: 1,
	*run(g, sel) {
		for (const st of topoDef.run(g, sel)) yield oneBased(st);
	},
};

/** Kahn on the condensation of the worked example. */
export function kahnCondensedRun(): GAStep[] {
	return run(kahnPageDef, CONDENSED);
}
/** Order printed by Kahn (1-based labels) for any input. */
export function kahnLabels(g: GraphInput): number[] {
	return kahnOrder(g).map((v) => v + 1);
}

/** A cycle 2 → 3 → 4 → 2 between a source 1 and a tail 5: Kahn places only 1 (counterexample of the DAG condition). */
export const CYCLE_EXAMPLE: GraphInput = {
	n: 5,
	directed: true,
	weighted: false,
	edges: [
		[1, 2],
		[2, 3],
		[3, 4],
		[4, 2],
		[4, 5],
	].map(([u, v]) => ({ u: u - 1, v: v - 1, w: 1 })),
};

/* ------------------------------------------------------------------ counterexample: pass 2 without reversing */

/** Pass 2 run on the ORIGINAL graph (the reversal dropped), in decreasing finish order; comp[1..n]. */
export function noReverseComps(g: GraphInput = EXAMPLE): number[] {
	const order = kosarajuAnswer(g).order.map((v) => v - 1);
	const adj: number[][] = Array.from({ length: g.n }, () => []);
	g.edges.forEach((e) => adj[e.u].push(e.v));
	const comp = Array(g.n).fill(0);
	let cnt = 0;
	for (let i = g.n - 1; i >= 0; i -= 1) {
		const s = order[i];
		if (comp[s]) continue;
		comp[s] = ++cnt;
		const st = [s];
		while (st.length) {
			const u = st.pop()!;
			for (const v of adj[u]) if (!comp[v]) (comp[v] = cnt), st.push(v);
		}
	}
	return [0, ...comp];
}

const T = {
	en: { cx: 'comp[v] of the worked example: correct Kosaraju vs pass 2 on the original graph (red = wrong)', ok: 'reversed (correct)', bad: 'not reversed', v: 'vertex' },
	vi: { cx: 'comp[v] của ví dụ: Kosaraju đúng và lượt 2 chạy trên đồ thị gốc (đỏ = sai)', ok: 'đồ thị ngược (đúng)', bad: 'không đảo cạnh', v: 'đỉnh' },
};
export function noReverseMatrix(lang: Lang) {
	const good = kosarajuAnswer().comp.slice(1);
	const wrong = noReverseComps().slice(1);
	const marks: Record<string, Mark> = {};
	wrong.forEach((x, v) => {
		if (x !== good[v]) marks[`1,${v}`] = 'bad';
	});
	return {
		rows: [good, wrong],
		rowHeaders: [T[lang].ok, T[lang].bad],
		colHeaders: Array.from({ length: good.length }, (_, v) => v + 1),
		marks,
		caption: T[lang].cx,
	};
}

/* ------------------------------------------------------------------ How Far It Scales */

/**
 * Bytes of the main arrays at n vertices and m edges (int = 4 bytes, vector header = 24 bytes, char = 1):
 * Kosaraju = adj + radj (m ints + (n + 1) headers each) + order, it, comp, stack (4 int arrays) + seen;
 * Coin Collector adds k and the DP arrays (long long), the condensation (at most m ints + headers) and Kahn's
 * indeg / queue / order (3 int arrays).
 */
export function memoryBytes(n = 100000, m = 200000) {
	const lists = (k: number, entries: number) => entries * 4 + (k + 1) * 24;
	const kosaraju = 2 * lists(n, m) + 4 * (n + 1) * 4 + (n + 1);
	const kahn = lists(n, m) + 3 * (n + 1) * 4;
	const coin = kosaraju + 3 * (n + 1) * 8 + lists(n, m) + 3 * (n + 1) * 4;
	return { kosaraju, kahn, coin };
}

/**
 * Figures of the Trees page (EN and VI import the same functions). Every frame is one step of a tree-ops run
 * on the worked example, picked by what happens in it; figures.test.ts asserts every number the page prints.
 */
import { collect, type Lang } from '../kit/types';
import type { Mark } from '../kit/marks';
import type { Panel, TOStep, TreeInput, TreeOpsDef } from '../engines/tree-ops/types';
import { diameterDef as engineDiameter } from '../engines/tree-ops/demos/diameter';
import { rerootDef as engineReroot } from '../engines/tree-ops/demos/reroot';
import { subtreeDef as engineSubtree } from '../engines/tree-ops/demos/subtree';
import { EXAMPLE, rootingDef, type RootingResult } from './rooting';

export { EXAMPLE, rootingDef };

const lab = (v: number | string) => (typeof v === 'number' ? v + 1 : v);
/** Step args / vars that hold one vertex, and args that hold a list of vertices ("2, 4" or "0 2 4"). */
const VERTEX_KEYS = new Set(['u', 'v', 's', 'a', 'b', 'r', 'source', 'root', 'parent[v]']);
const LIST_KEYS = new Set(['list']);
const relabelArgs = (o?: Record<string, string | number>) =>
	o &&
	Object.fromEntries(
		Object.entries(o).map(([k, x]) => [
			k,
			VERTEX_KEYS.has(k) ? lab(x) : LIST_KEYS.has(k) && typeof x === 'string' ? x.replace(/\d+/g, (d) => String(Number(d) + 1)) : x,
		]),
	);
const relabelPanel = (p: Panel, n: number): Panel => {
	if (p.kind === 'queue' || p.kind === 'stack') return { ...p, items: p.items.map(lab) };
	if (p.kind === 'array') return p.title === 'order' ? { ...p, values: p.values.map(lab) } : { ...p, indexBase: 1 };
	if (p.kind === 'table') return { ...p, colHeaders: Array.from({ length: n }, (_, v) => v + 1) };
	return p;
};

/**
 * An engine demo shown with this page's 1-based vertex labels: the drawing and editor through `base: 1`, and
 * the demo's step args, vars and panels relabelled here (vertices + 1; timers, sizes and distances unchanged).
 * `result` stays in engine ids.
 */
function oneBased(def: TreeOpsDef, key: string): TreeOpsDef {
	return {
		...def,
		key,
		example: EXAMPLE,
		base: 1,
		*run(t, sel) {
			for (const st of def.run(t, sel))
				yield { ...st, args: relabelArgs(st.args), vars: relabelArgs(st.vars), state: { ...st.state, panels: st.state.panels.map((p) => relabelPanel(p, t.n)) } };
		},
	};
}

/** The engine demos, opened on this page's example tree (same tree in every figure), with vertices 1..n. */
export const diameterDef: TreeOpsDef = oneBased(engineDiameter, 'tr-diameter');
export const eulerDef: TreeOpsDef = oneBased(engineSubtree, 'tr-euler');
export const rerootDef: TreeOpsDef = oneBased(engineReroot, 'tr-reroot');

const run = (def: TreeOpsDef, t: TreeInput = EXAMPLE): TOStep[] => collect(def.run(t, {}), 2000);

export function rootingRun(t: TreeInput = EXAMPLE): TOStep[] {
	return run(rootingDef, t);
}

export function rootingResult(t: TreeInput = EXAMPLE): RootingResult {
	const st = rootingRun(t);
	return st[st.length - 1].state.result as unknown as RootingResult;
}

const find = (steps: TOStep[], msg: string, args: Record<string, number>) =>
	steps.findIndex((s) => s.msg === msg && Object.entries(args).every(([k, v]) => s.args?.[k] === v));

/** Step indices of the worked example, in page order. */
export function rootingFrames() {
	const st = rootingRun();
	const adds = st.map((s, i) => (s.msg === 'add' ? i : -1)).filter((i) => i >= 0);
	return {
		/** the root 1 is taken: children 3 and 5 (args are page labels 1..n) */
		popRoot: find(st, 'pop', { u: 1 }),
		/** 5 is taken: children 2 and 4, both with smaller ids than their parent */
		popFive: find(st, 'pop', { u: 5 }),
		/** the last BFS step: the order is complete */
		bfsDone: adds[0] - 1,
		/** sub[5] = 4 is added into the root */
		addFive: find(st, 'add', { v: 5 }),
		last: st.length - 1,
		count: st.length,
	};
}

/** Brute force of the motivating problem: every vertex walks up to the root and counts itself at each ancestor. */
export function subordinatesBrute(t: TreeInput): number[] {
	const cnt = Array(t.n).fill(0);
	for (let v = 0; v < t.n; v += 1) for (let u = t.parent[v]; u >= 0; u = t.parent[u]) cnt[u] += 1;
	return cnt;
}

/** The wrong loop "for v from n down to 2: sub[parent[v]] += sub[v]" (children first only if ids grow downwards); engine ids. */
export function idOrderSizes(t: TreeInput): number[] {
	const sub = Array(t.n).fill(1);
	for (let v = t.n - 1; v >= 0; v -= 1) if (t.parent[v] >= 0) sub[t.parent[v]] += sub[v];
	return sub;
}

const T = {
	en: {
		cx: 'Subtree sizes of the example: reverse BFS order vs the loop over ids n … 2 (red = wrong)',
		ok: 'reverse BFS',
		bad: 'id loop',
		v: 'vertex',
	},
	vi: {
		cx: 'Kích thước cây con của ví dụ: thứ tự BFS ngược và vòng lặp theo số hiệu n … 2 (đỏ = sai)',
		ok: 'BFS ngược',
		bad: 'theo số hiệu',
		v: 'đỉnh',
	},
};

/** Counterexample figure: correct sizes vs the id-order loop, wrong cells marked 'bad'. */
export function idOrderMatrix(lang: Lang) {
	const good = rootingResult().sub;
	const wrong = idOrderSizes(EXAMPLE);
	const marks: Record<string, Mark> = {};
	wrong.forEach((x, v) => {
		if (x !== good[v]) marks[`1,${v}`] = 'bad';
	});
	return {
		rows: [good, wrong],
		rowHeaders: [T[lang].ok, T[lang].bad],
		colHeaders: Array.from({ length: EXAMPLE.n }, (_, v) => v + 1),
		marks,
		caption: T[lang].cx,
	};
}

export function diameterResult(): { a: number; b: number; length: number } {
	const st = run(diameterDef);
	return st[st.length - 1].state.result as { a: number; b: number; length: number };
}

export function eulerResult(): { sz: number[]; tin: number[]; tout: number[] } {
	const st = run(eulerDef);
	return st[st.length - 1].state.result as { sz: number[]; tin: number[]; tout: number[] };
}

export function rerootResult(): number[] {
	const st = run(rerootDef);
	return (st[st.length - 1].state.result as { all: number[] }).all;
}

/** Eccentricity of every vertex (largest distance to another vertex), the radius and the centers. */
export function centers(t: TreeInput = EXAMPLE): { ecc: number[]; radius: number; centers: number[] } {
	const adj: number[][] = Array.from({ length: t.n }, () => []);
	t.parent.forEach((p, v) => p >= 0 && (adj[p].push(v), adj[v].push(p)));
	const ecc = Array.from({ length: t.n }, (_, s) => {
		const d = Array(t.n).fill(-1);
		d[s] = 0;
		const q = [s];
		for (let i = 0; i < q.length; i += 1) for (const v of adj[q[i]]) if (d[v] < 0) (d[v] = d[q[i]] + 1), q.push(v);
		return Math.max(...d);
	});
	const radius = Math.min(...ecc);
	return { ecc, radius, centers: ecc.map((e, v) => (e === radius ? v : -1)).filter((v) => v >= 0) };
}

/** Distance through the lowest common ancestor: depth[u] + depth[v] - 2 depth[lca]. */
export function lcaDistance(u: number, v: number, t: TreeInput = EXAMPLE): { lca: number; dist: number } {
	const depth = rootingResult(t).depth;
	let a = u;
	let b = v;
	while (depth[a] > depth[b]) a = t.parent[a];
	while (depth[b] > depth[a]) b = t.parent[b];
	while (a !== b) (a = t.parent[a]), (b = t.parent[b]);
	return { lca: a, dist: depth[u] + depth[v] - 2 * depth[a] };
}

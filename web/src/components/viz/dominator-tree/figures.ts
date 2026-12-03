/**
 * Figures of the Dominator Tree page (EN and VI import the same functions). Step figures are frames of the
 * Lengauer-Tarjan run on the worked example; figures.test.ts asserts every number the page prints.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang } from '../kit/types';
import type { GAStep, GraphInput } from '../engines/graph-algo/types';
import { EXAMPLE, dominatorDef, type DominatorResult } from './dominator';

export const run = (g: GraphInput = EXAMPLE, root = 0): GAStep[] => collect(dominatorDef.run(g, { root }), 2000);

export function answer(g: GraphInput = EXAMPLE, root = 0): DominatorResult {
	const st = run(g, root);
	return st[st.length - 1].state.result as unknown as DominatorResult;
}

/** Step indices of the worked example, in page order. */
export function frames(g: GraphInput = EXAMPLE) {
	const st = run(g);
	const idx = (f: (s: GAStep) => boolean) => st.map((s, i) => (f(s) ? i : -1)).filter((i) => i >= 0);
	const dfs = idx((s) => s.msg === 'dfs');
	const sd = idx((s) => s.msg === 'sdom' || s.msg === 'sdomBucket');
	const deferred = idx((s) => s.msg === 'sdomBucket' && String(s.args?.decisions).includes('later'));
	return {
		dfsDone: dfs[dfs.length - 1],
		firstSdom: sd[0],
		/** the step in which w = 4 is processed (its in-edge from 8 needs eval) */
		sdomOf: (w: number) => sd.find((i) => st[i].args?.w === w)!,
		deferred: deferred[0],
		fix: idx((s) => s.msg === 'fix')[0],
		last: st.length - 1,
		count: st.length,
		sdomSteps: sd.length,
	};
}

/* ------------------------------------------------------------------ the DAG case: idom = LCA of the predecessors */

/** A DAG in topological order 1..7 (root 1). */
export const DAG_EDGES: [number, number][] = [
	[1, 2],
	[1, 3],
	[2, 4],
	[3, 4],
	[4, 5],
	[4, 6],
	[5, 7],
	[6, 7],
];
const DAG_POS = [
	{ x: 0.05, y: 0.5 },
	{ x: 0.28, y: 0.15 },
	{ x: 0.28, y: 0.85 },
	{ x: 0.5, y: 0.5 },
	{ x: 0.72, y: 0.85 },
	{ x: 0.72, y: 0.15 },
	{ x: 0.95, y: 0.5 },
];

/** idom by "LCA of all predecessors in the dominator tree built so far", vertices in topological order 1..n. */
export function dagIdom(n: number, edges: [number, number][]): number[] {
	const idom = Array(n + 1).fill(0);
	const depth = Array(n + 1).fill(0);
	const lca = (a: number, b: number) => {
		while (a !== b) {
			if (depth[a] < depth[b]) [a, b] = [b, a];
			a = idom[a];
		}
		return a;
	};
	idom[1] = 1;
	for (let v = 2; v <= n; v += 1) {
		let x = 0;
		for (const [u, w] of edges) if (w === v) x = x ? lca(x, u) : u;
		idom[v] = x;
		depth[v] = depth[x] + 1;
	}
	return idom;
}

const DAG_T = {
	en: (v: number) => `A DAG in topological order; vertex ${v} joins its predecessors at their LCA`,
	vi: (v: number) => `Một DAG theo thứ tự tô-pô; đỉnh ${v} lấy LCA của các đỉnh đứng trước nó`,
};

/** GraphView props of the DAG with idom under each vertex; vertex `focus` and its predecessors highlighted. */
export function dagFigure(lang: Lang, focus = 7) {
	const idom = dagIdom(7, DAG_EDGES);
	const preds = DAG_EDGES.filter(([, w]) => w === focus).map(([u]) => u);
	return {
		title: DAG_T[lang](focus),
		directed: true,
		width: 480,
		height: 220,
		nodes: DAG_POS.map((p, i) => {
			const v = i + 1;
			const mark: Mark | undefined = v === focus ? 'active' : preds.includes(v) ? 'candidate' : v === idom[focus] ? 'done' : undefined;
			return { id: v, label: v, x: p.x, y: p.y, sub: v === 1 ? 'root' : `idom=${idom[v]}`, mark };
		}),
		edges: DAG_EDGES.map(([u, v]) => ({ from: u, to: v, mark: (v === focus ? 'active' : undefined) as Mark | undefined })),
	};
}

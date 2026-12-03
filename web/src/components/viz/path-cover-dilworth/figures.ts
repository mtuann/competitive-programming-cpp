/**
 * Figures of the Minimum Path Cover And Dilworth page (EN and VI import the same functions). Frames are steps of the
 * engine runs on the worked example; figures.test.ts asserts every number the page prints. Vertices are printed 1..n.
 */
import { collect, type Lang } from '../kit/types';
import type { Mark } from '../kit/marks';
import type { GAStep, GraphAlgoDef, GraphInput } from '../engines/graph-algo/types';
import { EXAMPLE, POSITIONS, pathCoverDef, type PathCoverResult } from './path-cover';
import { DW_DAG, DW_DRAWN, X_SHAPE, dilworthDef, dilworthOf, type DilworthStepsResult } from './dilworth';

export { DW_DAG, DW_DRAWN, EXAMPLE, X_SHAPE, dilworthDef, pathCoverDef };

const run = (def: GraphAlgoDef, g: GraphInput = def.example): GAStep[] => collect(def.run(g, {}), 2000);

/* ------------------------------------------------------------------ Kuhn path cover on the worked example */

export function pathCoverRun(g: GraphInput = EXAMPLE): GAStep[] {
	return run(pathCoverDef, g);
}
export function pathCoverAnswer(g: GraphInput = EXAMPLE): PathCoverResult {
	const st = pathCoverRun(g);
	return st[st.length - 1].state.result as unknown as PathCoverResult;
}

/** Step indices of the worked example, in page order. */
export function pathCoverFrames() {
	const st = pathCoverRun();
	const idx = (msg: string) => st.map((s, i) => (s.msg === msg ? i : -1)).filter((i) => i >= 0);
	return {
		/** after searches 1 and 2: edges 1 -> 2 and 2 -> 5 */
		twoTaken: idx('take')[1],
		/** search 3 fails: 3 has no outgoing edge */
		firstFail: idx('fail')[0],
		/** search 4: 5 is taken by 2, ask 2 to move */
		busy: idx('busy')[0],
		/** the re-route is done: 2 -> 3 and 4 -> 5 */
		reroute: idx('reroute')[0],
		/** the last path is read */
		lastPath: idx('path').at(-1)!,
		last: st.length - 1,
		count: st.length,
		takes: idx('take').length,
		fails: idx('fail').length,
		skips: idx('skip').length,
	};
}

/* ------------------------------------------------------------------ the split (bipartite) graph */

const SPLIT_T = {
	en: { title: 'split graph: out-copies (left) → in-copies (right)' },
	vi: { title: 'đồ thị tách: bản sao ra (trái) → bản sao vào (phải)' },
};

/** GraphView props of the split graph of g; the final Kuhn matching (the chosen path edges) is marked done. */
export function splitGraph(lang: Lang, g: GraphInput = EXAMPLE) {
	const { nxt } = pathCoverAnswer(g);
	const n = g.n;
	const y = (v: number) => (n === 1 ? 0.5 : v / (n - 1));
	const nodes = [
		...Array.from({ length: n }, (_, v) => ({ id: `L${v + 1}`, label: `${v + 1}`, x: 0.1, y: y(v), mark: (nxt[v + 1] ? 'visited' : undefined) as Mark | undefined })),
		...Array.from({ length: n }, (_, v) => ({ id: `R${v + 1}`, label: `${v + 1}′`, x: 0.9, y: y(v), mark: undefined as Mark | undefined })),
	];
	const edges = g.edges.map((e) => ({ from: `L${e.u + 1}`, to: `R${e.v + 1}`, mark: (nxt[e.u + 1] === e.v + 1 ? 'done' : undefined) as Mark | undefined }));
	return { nodes, edges, directed: true, title: SPLIT_T[lang].title, width: 360, height: 300, radius: 16 };
}

/* ------------------------------------------------------------------ counterexample: greedy longest path */

/** Remove a longest path (first found: smallest start, edges in input order), repeat; returns the paths 1-based. */
export function greedyLongestPaths(g: GraphInput = EXAMPLE): number[][] {
	const adj: number[][] = Array.from({ length: g.n }, () => []);
	g.edges.forEach((e) => adj[e.u].push(e.v));
	const alive = Array(g.n).fill(true);
	const out: number[][] = [];
	while (alive.some(Boolean)) {
		let best: number[] = [];
		const dfs = (path: number[]) => {
			if (path.length > best.length) best = [...path];
			for (const v of adj[path[path.length - 1]]) if (alive[v]) (path.push(v), dfs(path), path.pop());
		};
		for (let s = 0; s < g.n; s += 1) if (alive[s]) dfs([s]);
		for (const v of best) alive[v] = false;
		out.push(best.map((v) => v + 1));
	}
	return out;
}

const GREEDY_T = {
	en: { title: 'greedy: take a longest path first' },
	vi: { title: 'tham lam: lấy đường dài nhất trước' },
};
/** GraphView props: the greedy's first path in red, the two vertices it strands in red too. */
export function greedyFigure(lang: Lang, g: GraphInput = EXAMPLE) {
	const paths = greedyLongestPaths(g);
	const first = paths[0];
	const onFirst = new Set(first);
	const nodes = Array.from({ length: g.n }, (_, v) => ({ id: v + 1, label: v + 1, ...POSITIONS[v], mark: (onFirst.has(v + 1) ? 'active' : 'bad') as Mark }));
	const consecutive = new Set(first.slice(1).map((v, i) => `${first[i]}-${v}`));
	const edges = g.edges.map((e) => ({ from: e.u + 1, to: e.v + 1, mark: (consecutive.has(`${e.u + 1}-${e.v + 1}`) ? 'active' : 'muted') as Mark }));
	return { nodes, edges, directed: true, title: GREEDY_T[lang].title, width: 400, height: 200, radius: 18 };
}

/* ------------------------------------------------------------------ Dilworth on the X shape */

export function dilworthAnswer(g: GraphInput = DW_DRAWN): DilworthStepsResult {
	const st = run(dilworthDef, g);
	return st[st.length - 1].state.result as unknown as DilworthStepsResult;
}
/** The X shape as given (no implied pairs): vertex-disjoint paths vs chains. */
export function xShapeNumbers() {
	const disjoint = pathCoverAnswer(X_SHAPE);
	const d = dilworthOf(X_SHAPE);
	return { disjointPaths: disjoint.paths, width: d.width, antichain: d.antichain.map((v) => v + 1) };
}

/* ------------------------------------------------------------------ Mirsky levels of the worked example */

/** level[v] = vertices on the longest path ending at v (Kahn order), index 0 unused. */
export function mirskyLevels(g: GraphInput = EXAMPLE): number[] {
	const level = Array(g.n).fill(1);
	const indeg = Array(g.n).fill(0);
	g.edges.forEach((e) => (indeg[e.v] += 1));
	const q = indeg.flatMap((d, v) => (d === 0 ? [v] : []));
	while (q.length) {
		const u = q.shift()!;
		for (const e of g.edges)
			if (e.u === u) {
				level[e.v] = Math.max(level[e.v], level[u] + 1);
				if (--indeg[e.v] === 0) q.push(e.v);
			}
	}
	return [0, ...level];
}

/* ------------------------------------------------------------------ How Far It Scales */

/**
 * Operation bounds and bytes (int = 4 bytes, vector header = 24 bytes, a bitset<MAXN> row = MAXN / 8 bytes).
 * Kuhn: n searches, each reads every vertex and edge at most once: n * (n + m). Hopcroft-Karp: about m * sqrt(n).
 */
export function scale() {
	const kuhn = (n: number, m: number) => n * (n + m);
	const hk = (n: number, m: number) => Math.round(m * Math.sqrt(n));
	const pairs = (n: number) => (n * (n - 1)) / 2;
	const p2764 = { n: 150, m: 6000 };
	const pcBytes = p2764.m * 4 + (p2764.n + 1) * 24 + 3 * (p2764.n + 1) * 4;
	const dil = (n: number, maxn: number) => ({
		n,
		pairs: pairs(n),
		closureBytes: (n + 1) * (maxn / 8),
		cadjBytes: pairs(n) * 4 + (n + 1) * 24,
		boolMatrixBytes: (n + 1) * (n + 1),
		closureWordOps: n * n * (maxn / 64),
		kuhn: kuhn(n, pairs(n)),
		hk: hk(n, pairs(n)),
	});
	return {
		p2764: { ...p2764, kuhn: kuhn(p2764.n, p2764.m), hk: hk(p2764.n, p2764.m), bytes: pcBytes },
		d100: dil(100, 512),
		d500: dil(500, 512),
		d2000: dil(2000, 2048),
		d10000: { n: 10000, closureBytes: (10000 * 10000) / 8, cadjBytes: pairs(10000) * 4 },
		/** brute force on a complete DAG of 8 vertices: prod (outdeg + 1) = 8! */
		bruteComplete8: Array.from({ length: 8 }, (_, u) => 8 - u).reduce((x, y) => x * y, 1),
		/** the limits table: n, Kuhn on a DAG with m = 40n, Kuhn on the closure n(n + n^2/2) */
		table: [8, 150, 500, 2000].map((n) => ({ n, dag: kuhn(n, 40 * n), closure: kuhn(n, (n * n) / 2) })),
	};
}

/** The Dilworth example as given: vertex-disjoint paths on the DAG edges vs chains on the closure. */
export function dwNumbers() {
	const disjoint = pathCoverAnswer(DW_DAG);
	const d = dilworthOf(DW_DAG);
	return { disjointPaths: disjoint.paths, width: d.width, pairs: d.pairs, chains: d.chains.map((c) => c.map((v) => v + 1)), antichain: d.antichain.map((v) => v + 1), levels: mirskyLevels(DW_DAG) };
}

/* ------------------------------------------------------------------ legends of the static GraphView figures */

const LEG = {
	en: {
		matched: 'matched: the edge is on a path',
		hasNext: 'out-copy matched: the vertex has a successor',
		greedyPath: 'the longest path, taken first',
		stranded: 'left alone: one path each',
		unused: 'edge no longer usable',
	},
	vi: {
		matched: 'được ghép: cạnh nằm trên một đường',
		hasNext: 'bản sao ra đã ghép: đỉnh có đỉnh kế tiếp',
		greedyPath: 'đường dài nhất, được lấy trước',
		stranded: 'bị bỏ lại: mỗi đỉnh một đường',
		unused: 'cạnh không còn dùng được',
	},
};
export function splitLegend(lang: Lang): { mark: Mark; label: string }[] {
	return [
		{ mark: 'done', label: LEG[lang].matched },
		{ mark: 'visited', label: LEG[lang].hasNext },
	];
}
export function greedyLegend(lang: Lang): { mark: Mark; label: string }[] {
	return [
		{ mark: 'active', label: LEG[lang].greedyPath },
		{ mark: 'bad', label: LEG[lang].stranded },
		{ mark: 'muted', label: LEG[lang].unused },
	];
}

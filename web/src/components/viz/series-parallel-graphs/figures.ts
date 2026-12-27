/**
 * Figures and numbers of the Series-Parallel Graphs page (EN and VI import the same functions). The step figures are
 * frames of spDemo; figures.test.ts asserts every number the page prints.
 */
import { collect, type Lang } from '../kit/types';
import type { Mark } from '../kit/marks';
import { BRIDGE_POS, EXAMPLE, EXAMPLE_POS, spSteps, type SpInput, type SpNode } from './sp';

export const steps = (input: SpInput = EXAMPLE, lang: Lang = 'en') => collect(spSteps(input, lang), 200);

/** The decomposition tree, or null when the graph is not series-parallel for these terminals. */
export function decompose(input: SpInput): { nodes: SpNode[]; root: number } | null {
	const st = steps(input);
	return st[st.length - 1].state.result ?? null;
}

/** Definition of the task (all simple paths from s to t), for tests. */
export function wellDesigned(g: SpInput): boolean {
	const { n, s, t } = g;
	const adj: Set<number>[] = Array.from({ length: n + 1 }, () => new Set());
	for (const [u, v] of g.edges) adj[u].add(v), adj[v].add(u);
	const before = Array.from({ length: n + 1 }, () => Array<boolean>(n + 1).fill(false));
	const used = new Set<number>();
	const path: number[] = [];
	const dfs = (v: number) => {
		path.push(v);
		if (v === t) {
			path.forEach((a, i) => {
				used.add(a);
				for (let j = i + 1; j < path.length; j += 1) before[a][path[j]] = true;
			});
		} else for (const x of adj[v]) if (!path.includes(x)) dfs(x);
		path.pop();
	};
	dfs(s);
	for (let i = 1; i <= n; i += 1) {
		if (i === s || i === t) continue;
		if (!used.has(i)) return false;
		for (let j = 1; j <= n; j += 1) if (j !== i && j !== s && j !== t && before[i][j] && before[j][i]) return false;
	}
	return true;
}

/** Vertices of the maximal chain below an S node, from its end a to its end b. */
export function chainOf(nodes: SpNode[], id: number): number[] {
	const walk = (i: number, from: number): number[] => {
		const nd = nodes[i];
		if (nd.type !== 'S') return [nd.a === from ? nd.b : nd.a];
		// l joins a - mid, r joins mid - b
		return nd.a === from ? [...walk(nd.l, from), ...walk(nd.r, nd.mid)] : [...walk(nd.r, from), ...walk(nd.l, nd.mid)];
	};
	return [nodes[id].a, ...walk(id, nodes[id].a)];
}

/** Every maximal chain: S nodes that are not a child of another S node. */
export function maximalChains(tree: { nodes: SpNode[] }): number[][] {
	const inner = new Set<number>();
	for (const nd of tree.nodes) if (nd.type === 'S') for (const c of [nd.l, nd.r]) if (tree.nodes[c].type === 'S') inner.add(c);
	return tree.nodes.flatMap((nd, id) => (nd.type === 'S' && !inner.has(id) ? [chainOf(tree.nodes, id)] : []));
}

/** Non-adjacent pairs on a common maximal chain, sorted: the pairs whose extra edge keeps the graph series-parallel. */
export function goodPairs(g: SpInput): [number, number][] {
	const tree = decompose(g);
	if (!tree) return [];
	const adjacent = new Set(g.edges.map(([u, v]) => `${Math.min(u, v)}-${Math.max(u, v)}`));
	const out = new Set<string>();
	for (const c of maximalChains(tree))
		for (let i = 0; i < c.length; i += 1)
			for (let j = i + 1; j < c.length; j += 1) {
				const key = `${Math.min(c[i], c[j])}-${Math.max(c[i], c[j])}`;
				if (!adjacent.has(key)) out.add(key);
			}
	return [...out].map((k) => k.split('-').map(Number) as [number, number]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

/** {spanning trees, spanning 2-forests separating the ends} per tree node. */
export function treeCounts(tree: { nodes: SpNode[] }): [number, number][] {
	const f: [number, number][] = [];
	for (const nd of tree.nodes) {
		if (nd.type === 'E') f.push([1, 1]);
		else {
			const [t1, f1] = f[nd.l];
			const [t2, f2] = f[nd.r];
			const mixed = t1 * f2 + f1 * t2;
			f.push(nd.type === 'S' ? [t1 * t2, mixed] : [mixed, f1 * f2]);
		}
	}
	return f;
}

/** Independent set tables f[i][j] per tree node (i for end a, j for end b), and the best total weight with w(v) = v. */
export function misTables(tree: { nodes: SpNode[]; root: number }, w = (v: number) => v) {
	const f: number[][][] = [];
	const seen = (id: number, a: number) => (tree.nodes[id].a === a ? f[id] : [[f[id][0][0], f[id][1][0]], [f[id][0][1], f[id][1][1]]]);
	for (const nd of tree.nodes) {
		if (nd.type === 'E') {
			f.push([[0, 0], [0, -Infinity]]);
			continue;
		}
		const x = seen(nd.l, nd.a);
		const y = seen(nd.r, nd.type === 'P' ? nd.a : nd.mid);
		f.push([0, 1].map((i) => [0, 1].map((j) => (nd.type === 'P' ? x[i][j] + y[i][j] : Math.max(x[i][0] + y[0][j], x[i][1] + y[1][j] + w(nd.mid))))));
	}
	const rt = tree.nodes[tree.root];
	let best = -Infinity;
	for (const i of [0, 1]) for (const j of [0, 1]) best = Math.max(best, f[tree.root][i][j] + i * w(rt.a) + j * w(rt.b));
	return { f, best };
}

/* ------------------------------------------------------------------ static figures */

const TXT = {
	en: { graph: 'The input: terminals s = 1 and t = 7', bridge: 'Terminals 1 and 4: nothing reduces', other: 'Terminals 2 and 3: vertices 1 and 4 reduce' },
	vi: { graph: 'Dữ liệu vào: hai đầu mút s = 1 và t = 7', bridge: 'Đầu mút 1 và 4: không rút gọn được gì', other: 'Đầu mút 2 và 3: đỉnh 1 và 4 rút gọn được' },
};

/** The input graph of the worked example with its maximal chains colored: the long chain, and the two chains from 2 to 5. */
export function overviewGraph(lang: Lang) {
	const small = new Set([3, 4]);
	return {
		title: TXT[lang].graph,
		width: 460,
		height: 210,
		nodes: EXAMPLE_POS.map((p, i) => {
			const v = i + 1;
			const mark: Mark | undefined = small.has(v) ? 'candidate' : v === 1 || v === 7 ? 'visited' : undefined;
			return { id: v, label: v, x: p.x, y: p.y, sub: v === 1 ? 's' : v === 7 ? 't' : undefined, mark };
		}),
		edges: EXAMPLE.edges.map(([u, v]) => ({ from: u, to: v, mark: (small.has(u) || small.has(v) ? 'candidate' : undefined) as Mark | undefined })),
	};
}

/** Legend of the two overview figures. */
export const overviewLegend = (lang: Lang): { mark: Mark; label: string }[] =>
	lang === 'en'
		? [
				{ mark: 'visited', label: 'terminal' },
				{ mark: 'candidate', label: 'the two chains between 2 and 5 (P1)' },
				{ mark: 'done', label: 'series node' },
				{ mark: 'active', label: 'parallel node' },
			]
		: [
				{ mark: 'visited', label: 'đầu mút' },
				{ mark: 'candidate', label: 'hai chuỗi giữa 2 và 5 (P1)' },
				{ mark: 'done', label: 'nút nối tiếp' },
				{ mark: 'active', label: 'nút song song' },
			];

/** Legend of the two bridge figures. */
export const bridgeLegend = (lang: Lang): { mark: Mark; label: string }[] => [
	{ mark: 'visited', label: lang === 'en' ? 'terminal' : 'đầu mút' },
	{ mark: 'bad', label: lang === 'en' ? 'stuck: three edges' : 'bị kẹt: ba cạnh' },
	{ mark: 'candidate', label: lang === 'en' ? 'two edges: can be reduced' : 'hai cạnh: rút gọn được' },
];

/** The finished tree, S nodes green, P nodes amber. */
export function overviewTree(lang: Lang) {
	const tree = decompose(EXAMPLE)!;
	const parent = new Map<number, number>();
	tree.nodes.forEach((nd, id) => nd.type !== 'E' && (parent.set(nd.l, id), parent.set(nd.r, id)));
	return {
		title: lang === 'en' ? 'Its decomposition tree' : 'Cây phân rã của nó',
		nodeWidth: 40,
		slotGap: 6,
		levelHeight: 56,
		minScale: 0.75,
		nodes: tree.nodes.map((nd, id) => ({ id, parent: parent.get(id) ?? null, label: nd.name, mark: (nd.type === 'S' ? 'done' : nd.type === 'P' ? 'active' : undefined) as Mark | undefined })),
	};
}

/** The Wheatstone bridge with terminals 1, 4 (stuck) or 2, 3 (series-parallel). */
export function bridgeFigure(lang: Lang, terminals: '14' | '23') {
	const term = terminals === '14' ? [1, 4] : [2, 3];
	return {
		title: terminals === '14' ? TXT[lang].bridge : TXT[lang].other,
		width: 260,
		height: 180,
		nodes: BRIDGE_POS.map((p, i) => {
			const v = i + 1;
			const isT = term.includes(v);
			return { id: v, label: v, x: p.x, y: p.y, sub: v === term[0] ? 's' : v === term[1] ? 't' : undefined, mark: (isT ? 'visited' : terminals === '14' ? 'bad' : 'candidate') as Mark };
		}),
		edges: [[1, 2], [1, 3], [2, 3], [2, 4], [3, 4]].map(([u, v]) => ({ from: u, to: v })),
	};
}

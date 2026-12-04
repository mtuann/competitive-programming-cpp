/**
 * Undirected Chinese postman on the graph-algo engine, the way templates/graphs/chinese-postman.cpp solves it:
 * find the odd vertices, take shortest-path distances between them, choose the cheapest perfect pairing, and repeat
 * the edges of the chosen shortest paths. Vertices 1..n (`base: 1`). With at most 6 odd vertices every pairing is
 * shown (at most 15); with more, only the best one (the template finds it by bitmask DP).
 * Code panel = postman_undirected() of the template.
 * Example (the page's worked example): path 1-2 (2), 2-3 (1), 3-4 (2) plus 2-5 (10), 5-3 (10). Odd vertices 1, 2, 3, 4;
 * the greedy "closest pair first" takes 2-3 (1) and then 1-4 (5): 6; the best pairing {1,2}, {3,4} costs 4. Answer 25 + 4 = 29.
 */
import template from '../../../../../templates/graphs/chinese-postman.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import { Canvas, type GAStep, type GraphAlgoDef, type GraphInput, type Mark, type Panel } from '../engines/graph-algo/types';

export const postmanCode = extractBlock(template, 'long long postman_undirected(');
export const postmanLines = lineTable(postmanCode, {
	conn: 'if (!edges_connected(n, edges, false)) return -1;',
	floyd: 'for (int k = 1; k <= n; ++k)',
	odd: 'if (deg[v] % 2) odd.push_back(v);',
	dp: 'dp[mask] = min(dp[mask], dp[mask ^ (1 << i) ^ (1 << j)] + d[odd[i]][odd[j]]);',
	ret: 'return total + dp[(1 << k) - 1];',
});
const L = postmanLines;

export const postmanExample: GraphInput = {
	n: 5,
	directed: false,
	weighted: true,
	edges: [
		{ u: 0, v: 1, w: 2 },
		{ u: 1, v: 2, w: 1 },
		{ u: 2, v: 3, w: 2 },
		{ u: 1, v: 4, w: 10 },
		{ u: 4, v: 2, w: 10 },
	],
};
export const postmanPositions = [
	{ x: 0, y: 0.75 },
	{ x: 0.33, y: 0.75 },
	{ x: 0.67, y: 0.75 },
	{ x: 1, y: 0.75 },
	{ x: 0.5, y: 0 },
];

export const postmanMessages = {
	en: {
		disconnected: 'The edges do not all lie in one connected piece: no single closed walk can use them all (answer −1).',
		euler: 'Every degree is even: an Eulerian cycle already uses each edge exactly once. Answer = the total weight {total}.',
		odd: 'Total weight {total}. Odd degree at {odd}: each odd vertex must be the end of an odd number of repeated edges.',
		dist: 'Shortest-path distances between the odd vertices (Floyd–Warshall). A repeated path may use any edges, not only a direct edge.',
		pairing: 'Pairing {pairs}: extra cost {cost}.',
		bestKnown: 'The cheapest pairing is {pairs}, extra cost {cost} (bitmask DP over the {k} odd vertices).',
		best: 'Repeat the edges of the chosen shortest paths (×2). Now every degree is even; the answer is {total} + {cost} = {answer}.',
	},
	vi: {
		disconnected: 'Các cạnh không cùng nằm trong một thành phần liên thông: không có một đường đi khép kín nào dùng hết chúng (đáp án −1).',
		euler: 'Mọi bậc đều chẵn: một chu trình Euler đã đi qua mỗi cạnh đúng một lần. Đáp án = tổng trọng số {total}.',
		odd: 'Tổng trọng số {total}. Các đỉnh bậc lẻ: {odd}; mỗi đỉnh lẻ phải là đầu mút của một số lẻ cạnh đi lặp.',
		dist: 'Khoảng cách ngắn nhất giữa các đỉnh lẻ (Floyd–Warshall). Đường đi lặp có thể dùng bất kỳ cạnh nào, không chỉ cạnh nối trực tiếp.',
		pairing: 'Cách ghép cặp {pairs}: chi phí thêm {cost}.',
		bestKnown: 'Cách ghép rẻ nhất là {pairs}, chi phí thêm {cost} (QHĐ bitmask trên {k} đỉnh lẻ).',
		best: 'Đi lặp các cạnh của những đường đi ngắn nhất đã chọn (×2). Bây giờ mọi bậc đều chẵn; đáp án là {total} + {cost} = {answer}.',
	},
};

const L1 = (v: number) => v + 1;

/** Every perfect pairing of the list (pairs of positions), lowest element paired first. */
export function pairings(k: number): [number, number][][] {
	const out: [number, number][][] = [];
	const rec = (left: number[], acc: [number, number][]) => {
		if (left.length === 0) return void out.push(acc);
		const [i, ...rest] = left;
		rest.forEach((j, t) => rec([...rest.slice(0, t), ...rest.slice(t + 1)], [...acc, [i, j]]));
	};
	rec([...Array(k).keys()], []);
	return out;
}

export interface PostmanResult {
	answer: number;
	total: number;
	extra: number;
	odd: number[];
	/** best pairing as printed vertex pairs */
	pairs: [number, number][];
	/** extra cost of every pairing shown, in order */
	costs: number[];
	/** times each edge is walked in the final route */
	uses: number[];
}

export function* postmanSteps(g: GraphInput): Generator<GAStep> {
	const n = g.n;
	const m = g.edges.length;
	const total = g.edges.reduce((s, e) => s + e.w, 0);
	const c = new Canvas(g);
	// connectivity of the edges (union-find)
	const p = Array.from({ length: n }, (_, i) => i);
	const f = (x: number): number => (p[x] === x ? x : (p[x] = f(p[x])));
	g.edges.forEach((e) => (p[f(e.u)] = f(e.v)));
	const roots = new Set(g.edges.flatMap((e) => [f(e.u), f(e.v)]));
	if (roots.size > 1) {
		yield c.step('disconnected', { line: L.conn, result: { answer: -1, total, extra: 0, odd: [], pairs: [], costs: [], uses: [] } });
		return;
	}
	const deg = Array(n).fill(0);
	g.edges.forEach((e) => (deg[e.u]++, deg[e.v]++));
	for (let v = 0; v < n; v += 1) c.sub[v] = `deg=${deg[v]}`;
	const odd = [...Array(n).keys()].filter((v) => deg[v] % 2 === 1);
	odd.forEach((v) => (c.mark[v] = 'candidate'));
	if (odd.length === 0) {
		yield c.step('euler', { line: L.odd, args: { total }, result: { answer: total, total, extra: 0, odd: [], pairs: [], costs: [], uses: Array(m).fill(1) } });
		return;
	}
	yield c.step('odd', { line: L.odd, args: { total, odd: odd.map(L1).join(', ') }, vars: { k: odd.length } });
	// shortest paths with one predecessor edge per (source, vertex): Dijkstra-like relaxation on a small graph
	const INF = Number.POSITIVE_INFINITY;
	const dist: number[][] = [];
	const pred: number[][] = [];
	for (const s of odd) {
		const d = Array(n).fill(INF);
		const pe = Array(n).fill(-1);
		const done = Array(n).fill(false);
		d[s] = 0;
		for (let it = 0; it < n; it += 1) {
			let x = -1;
			for (let v = 0; v < n; v += 1) if (!done[v] && d[v] < INF && (x < 0 || d[v] < d[x])) x = v;
			if (x < 0) break;
			done[x] = true;
			g.edges.forEach((e, id) => {
				const to = e.u === x ? e.v : e.v === x ? e.u : -1;
				if (to >= 0 && d[x] + e.w < d[to]) (d[to] = d[x] + e.w), (pe[to] = id);
			});
		}
		dist.push(d);
		pred.push(pe);
	}
	const k = odd.length;
	const table: Panel = {
		kind: 'table',
		title: { en: 'Distances between odd vertices', vi: 'Khoảng cách giữa các đỉnh lẻ' },
		rowHeaders: odd.map(L1),
		colHeaders: odd.map(L1),
		rows: odd.map((_, i) => odd.map((t) => dist[i][t])),
	};
	yield c.step('dist', { line: L.floyd, panels: [table] });
	const pathEdges = (i: number, j: number): number[] => {
		const ids: number[] = [];
		for (let x = odd[j]; x !== odd[i]; ) {
			const id = pred[i][x];
			ids.push(id);
			x = g.edges[id].u === x ? g.edges[id].v : g.edges[id].u;
		}
		return ids;
	};
	const all = pairings(k);
	const costOf = (pr: [number, number][]) => pr.reduce((s, [i, j]) => s + dist[i][odd[j]], 0);
	const show = (pr: [number, number][]) => pr.map(([i, j]) => `{${L1(odd[i])}, ${L1(odd[j])}}`).join(' ');
	let best = all[0];
	const costs: number[] = [];
	for (const pr of all) if (costOf(pr) < costOf(best)) best = pr;
	if (k <= 6) {
		for (const pr of all) {
			const cost = costOf(pr);
			costs.push(cost);
			const marks: Record<number, Mark> = {};
			pr.forEach(([i, j]) => pathEdges(i, j).forEach((id) => (marks[id] = pr === best ? 'done' : 'active')));
			yield c.step('pairing', { line: L.dp, args: { pairs: show(pr), cost }, vars: { cost }, edgeMarks: marks, panels: [table] });
		}
	} else {
		costs.push(costOf(best));
		yield c.step('bestKnown', { line: L.dp, args: { pairs: show(best), cost: costOf(best), k }, panels: [table] });
	}
	const uses = Array(m).fill(1);
	best.forEach(([i, j]) => pathEdges(i, j).forEach((id) => (uses[id] += 1)));
	uses.forEach((u, id) => {
		if (u > 1) (c.edgeMark[id] = 'done'), (c.edgeLabel[id] = `${g.edges[id].w}×${u}`);
	});
	const deg2 = Array(n).fill(0);
	g.edges.forEach((e, id) => ((deg2[e.u] += uses[id]), (deg2[e.v] += uses[id])));
	for (let v = 0; v < n; v += 1) (c.sub[v] = `deg=${deg2[v]}`), (c.mark[v] = undefined);
	const extra = costOf(best);
	const result: PostmanResult = { answer: total + extra, total, extra, odd: odd.map(L1), pairs: best.map(([i, j]) => [L1(odd[i]), L1(odd[j])]), costs, uses };
	yield c.step('best', { line: L.ret, args: { total, cost: extra, answer: total + extra }, panels: [table], result: result as unknown as Record<string, unknown> });
}

export const postmanDef: GraphAlgoDef = {
	key: 'postman',
	code: postmanCode,
	messages: postmanMessages,
	directed: false,
	weighted: true,
	base: 1,
	weightRange: [0, 30],
	example: postmanExample,
	positions: postmanPositions,
	legend: [
		{ mark: 'candidate', label: { en: 'odd-degree vertex', vi: 'đỉnh bậc lẻ' } },
		{ mark: 'active', label: { en: 'paths of this pairing', vi: 'đường đi của cách ghép này' } },
		{ mark: 'done', label: { en: 'cheapest pairing / repeated edge', vi: 'cách ghép rẻ nhất / cạnh đi lặp' } },
	],
	run: postmanSteps,
};

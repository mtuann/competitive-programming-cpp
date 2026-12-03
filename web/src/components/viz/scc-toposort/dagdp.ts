/**
 * The second half of the motivating problem (CSES Coin Collector) on the graph-algo engine: the condensation DAG,
 * its order from Kahn's algorithm, and the heaviest-path DP walked backwards along that order. The code panel is the
 * DP block of solutions/graphs/scc-toposort/coincollector.cpp. Components are printed 1..count (`base: 1`).
 */
import solution from '../../../../../solutions/graphs/scc-toposort/coincollector.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import { Canvas, adjacency, type GAStep, type GraphAlgoDef, type GraphInput, type Panel } from '../engines/graph-algo/types';

export const dpCode = extractBlock(solution, 'vector<int> order = topo_sort(dag);', 'cout << answer');
export const dpLines = lineTable(dpCode, {
	order: 'vector<int> order = topo_sort(dag);',
	best: 'best[c] = coins[c] + next;',
	answer: 'answer = max(answer, best[c]);',
});

export const dpMessages = {
	en: {
		order: 'Kahn on the condensation gives the order {list}: every edge goes forward. The DP walks it backwards.',
		best: 'Component {c} (k = {k}): its successors are final; the best one gives {next}. best[{c}] = {k} + {next} = {b}.',
		answer: 'The answer is the largest best value: {ans}, along the green path {path}.',
	},
	vi: {
		order: 'Kahn trên đồ thị co cho thứ tự {list}: mọi cạnh đều đi tới. DP duyệt thứ tự này từ cuối về đầu.',
		best: 'Thành phần {c} (k = {k}): các đỉnh kề sau đã có giá trị cuối cùng; tốt nhất là {next}. best[{c}] = {k} + {next} = {b}.',
		answer: 'Đáp án là giá trị best lớn nhất: {ans}, theo đường xanh lá {path}.',
	},
};

export interface DagDpResult {
	order: number[];
	best: number[];
	answer: number;
	path: number[];
}

/** Kahn order exactly as topo_sort produces it (queue, adjacency in input order); ids 0..n-1. */
export function kahnOrder(g: GraphInput): number[] {
	const adj = adjacency(g);
	const indeg = Array(g.n).fill(0);
	for (const e of g.edges) indeg[e.v] += 1;
	const q: number[] = [];
	for (let v = 0; v < g.n; v += 1) if (indeg[v] === 0) q.push(v);
	const order: number[] = [];
	while (q.length) {
		const u = q.shift()!;
		order.push(u);
		for (const { to } of adj[u]) if (--indeg[to] === 0) q.push(to);
	}
	return order;
}

/** A DP definition for node weights `coins` (index = id 0..n-1). */
export function makeDagDpDef(example: GraphInput, coins: number[], positions?: { x: number; y: number }[]): GraphAlgoDef {
	function* run(g: GraphInput): Generator<GAStep> {
		const adj = adjacency(g);
		const k = (v: number) => coins[v] ?? 1;
		const c = new Canvas(g);
		const best: (number | string)[] = Array(g.n).fill('');
		for (let v = 0; v < g.n; v += 1) c.sub[v] = `k=${k(v)}`;
		const order = kahnOrder(g);
		const panels = (): Panel[] => [
			{ kind: 'array', title: { en: 'order (Kahn)', vi: 'order (Kahn)' }, values: order.map((v) => v + 1) },
			{ kind: 'table', title: 'best[c]', rows: [[...Array(g.n).keys()].map(k), best], rowHeaders: ['coins', 'best'], colHeaders: Array.from({ length: g.n }, (_, v) => v + 1) },
		];
		yield c.step('order', { line: dpLines.order, args: { list: order.map((v) => v + 1).join(' ') }, panels: panels() });
		const val: number[] = Array(g.n).fill(0);
		const nxt: number[] = Array(g.n).fill(-1);
		for (let i = order.length - 1; i >= 0; i -= 1) {
			const v = order[i];
			let next = 0;
			for (const { to } of adj[v]) if (val[to] > next) (next = val[to]), (nxt[v] = to);
			val[v] = k(v) + next;
			best[v] = val[v];
			c.sub[v] = `b=${val[v]}`;
			c.mark[v] = 'visited';
			yield c.step('best', { line: dpLines.best, vars: { c: v + 1, next, 'best[c]': val[v] }, args: { c: v + 1, k: k(v), next, b: val[v] }, nodeMarks: { [v]: 'active' }, panels: panels() });
		}
		let s = 0;
		for (let v = 0; v < g.n; v += 1) if (val[v] > val[s]) s = v;
		const path: number[] = [];
		for (let v = s; v >= 0; v = nxt[v]) path.push(v);
		path.forEach((v) => (c.mark[v] = 'done'));
		g.edges.forEach((e, id) => {
			const i = path.indexOf(e.u);
			if (i >= 0 && path[i + 1] === e.v) c.edgeMark[id] = 'done';
		});
		const result: DagDpResult = { order, best: val, answer: val[s], path };
		yield c.step('answer', { line: dpLines.answer, args: { ans: val[s], path: path.map((v) => v + 1).join(' → ') }, panels: panels(), result: result as unknown as Record<string, unknown> });
	}
	return {
		key: 'dagdp',
		code: dpCode,
		messages: dpMessages,
		directed: true,
		weighted: false,
		example,
		positions,
		base: 1,
		legend: [
			{ mark: 'active', label: { en: 'component being computed', vi: 'thành phần đang tính' } },
			{ mark: 'visited', label: { en: 'best[c] final (b = best)', vi: 'best[c] đã xong (b = best)' } },
			{ mark: 'done', label: { en: 'heaviest path', vi: 'đường nặng nhất' } },
		],
		run,
	};
}

/**
 * graph-algo definition: the iterative low-link DFS of templates/graphs/bridges-articulation-lowlink.cpp
 * (Lowlink::build). One step per adjacency entry read (tree edge, back edge, the parent edge skipped, an edge
 * already seen from below) and one per finished vertex (low passed up, bridge and cut tests). Vertices are
 * printed 1..n like the template (`base: 1`); the generator itself runs on 0..n-1.
 */
import template from '../../../../../templates/graphs/bridges-articulation-lowlink.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import { Canvas, adjacency, type GAStep, type GraphAlgoDef, type GraphInput, type Panel } from '../engines/graph-algo/types';

export const lowlinkCode = extractBlock(template, 'void build()');
export const lowlinkLines = lineTable(lowlinkCode, {
	start: 'tin[root] = low[root] = timer++;',
	read: 'auto [to, id] = adj[v][it[v]++];',
	parent: 'if (id == parent_edge[v]) continue;',
	tree: 'tin[to] = low[to] = timer++;',
	back: 'low[v] = min(low[v], tin[to]);',
	pass: 'low[p] = min(low[p], low[v]);',
	bridge: 'if (low[v] > tin[p]) bridges.push_back',
	cut: 'if (p != root) is_cut[p] = 1;',
	notBoth: 'if (low[v] >= tin[p]) {',
	root: 'if (children[v] >= 2) is_cut[v] = 1;',
	end: 'for (int root = 1; root <= n; ++root)',
});
const L = lowlinkLines;

export const lowlinkMessages = {
	en: {
		start: 'Root {r}: tin[{r}] = low[{r}] = {t}. The stack st holds the DFS path from the root to the current vertex.',
		tree: 'At {v}: {to} is unvisited, so {v}–{to} is a tree edge. Go down: tin[{to}] = low[{to}] = {t}.',
		back: 'At {v}: {to} is an ancestor (tin {tt} < tin {tv}), so {v}–{to} is a back edge, an escape route upward. low[{v}] = min(low[{v}], {tt}) = {lv}.',
		parent: 'At {v}: this is the edge {v} came down by (same edge id). Skip it: using it would let every child "escape" to its own parent.',
		below: 'At {v}: {to} was visited below {v} (tin {tt} > tin {tv}). This back edge was already used from {to}\'s side; nothing to do.',
		finBridge: '{v} is finished (low {lv}). low[{p}] = {lp}. low[{v}] = {lv} > tin[{p}] = {tp}: nothing under {v} reaches {p} or higher, so {p}–{v} is a bridge, and {p} separates the subtree of {v}: cut vertex.',
		finBridgeRoot: '{v} is finished (low {lv}). low[{p}] = {lp}. low[{v}] = {lv} > tin[{p}] = {tp}: {p}–{v} is a bridge. {p} is the root, so the cut test waits for the root rule.',
		finCut: '{v} is finished (low {lv}). low[{p}] = {lp}. low[{v}] = {lv} = tin[{p}]: the subtree climbs back to {p} but not above, so {p}–{v} is not a bridge, yet {p} is a cut vertex (the >= test).',
		finCutRoot: '{v} is finished (low {lv}). low[{p}] = {lp}. low[{v}] = tin[{p}] = {tp}, but {p} is the root: no ancestor above it to cut off. The root rule decides.',
		finNone: '{v} is finished (low {lv}). low[{p}] = min(low[{p}], {lv}) = {lp}. low[{v}] < tin[{p}] = {tp}: the subtree escapes above {p}. No bridge, no cut.',
		rootCut: 'Root {r} is finished with {k} DFS children. Its subtrees meet only at {r}, so {r} is a cut vertex.',
		rootNot: 'Root {r} is finished with {k} DFS child. Removing it leaves one subtree, still connected: not a cut vertex.',
		done: 'Done. Bridges (red edges): {b}. Cut vertices (red): {c}.',
	},
	vi: {
		start: 'Gốc {r}: tin[{r}] = low[{r}] = {t}. Ngăn xếp st giữ đường đi DFS từ gốc tới đỉnh đang xét.',
		tree: 'Tại {v}: {to} chưa thăm, nên {v}–{to} là cạnh cây. Đi xuống: tin[{to}] = low[{to}] = {t}.',
		back: 'Tại {v}: {to} là tổ tiên (tin {tt} < tin {tv}), nên {v}–{to} là cạnh ngược, một lối thoát lên trên. low[{v}] = min(low[{v}], {tt}) = {lv}.',
		parent: 'Tại {v}: đây là cạnh mà {v} đã đi xuống (cùng id cạnh). Bỏ qua: nếu dùng nó, mọi đỉnh con đều "thoát" được về cha của chính nó.',
		below: 'Tại {v}: {to} đã được thăm bên dưới {v} (tin {tt} > tin {tv}). Cạnh ngược này đã được xét từ phía {to}; không làm gì.',
		finBridge: '{v} xong (low {lv}). low[{p}] = {lp}. low[{v}] = {lv} > tin[{p}] = {tp}: không đỉnh nào dưới {v} chạm được {p} hay cao hơn, nên {p}–{v} là cầu, và {p} tách cây con của {v}: khớp.',
		finBridgeRoot: '{v} xong (low {lv}). low[{p}] = {lp}. low[{v}] = {lv} > tin[{p}] = {tp}: {p}–{v} là cầu. {p} là gốc, nên việc xét khớp chờ quy tắc gốc.',
		finCut: '{v} xong (low {lv}). low[{p}] = {lp}. low[{v}] = {lv} = tin[{p}]: cây con leo về được {p} nhưng không cao hơn, nên {p}–{v} không phải cầu, nhưng {p} là khớp (phép thử >=).',
		finCutRoot: '{v} xong (low {lv}). low[{p}] = {lp}. low[{v}] = tin[{p}] = {tp}, nhưng {p} là gốc: phía trên không còn tổ tiên nào để bị tách. Quy tắc gốc sẽ quyết định.',
		finNone: '{v} xong (low {lv}). low[{p}] = min(low[{p}], {lv}) = {lp}. low[{v}] < tin[{p}] = {tp}: cây con thoát lên trên {p}. Không cầu, không khớp.',
		rootCut: 'Gốc {r} xong, có {k} con trong cây DFS. Các cây con chỉ gặp nhau ở {r}, nên {r} là khớp.',
		rootNot: 'Gốc {r} xong, có {k} con trong cây DFS. Bỏ nó đi còn một cây con, vẫn liên thông: không phải khớp.',
		done: 'Xong. Cầu (cạnh đỏ): {b}. Khớp (đỉnh đỏ): {c}.',
	},
};

export interface LowlinkResult {
	tin: number[];
	low: number[];
	/** Edge ids in the order the template pushes them. */
	bridges: number[];
	cut: boolean[];
}

export function* lowlinkSteps(g: GraphInput): Generator<GAStep> {
	const n = g.n;
	const adj = adjacency(g);
	const tin = Array(n).fill(-1);
	const low = Array(n).fill(-1);
	const parentEdge = Array(n).fill(-1);
	const it = Array(n).fill(0);
	const children = Array(n).fill(0);
	const cut = Array(n).fill(false);
	const bridges: number[] = [];
	const back = new Set<number>();
	const st: number[] = [];
	let timer = 0;
	const c = new Canvas(g);
	const show = (x: number) => (x < 0 ? '·' : x);
	const panels = (v = -1): Panel[] => [
		{ kind: 'stack', title: { en: 'Stack st (top right)', vi: 'Ngăn xếp st (đỉnh bên phải)' }, items: st.map((x) => x + 1), marks: st.map((x) => (x === v ? 'active' : 'candidate')) },
		{
			kind: 'table',
			title: { en: 'tin / low', vi: 'tin / low' },
			rowHeaders: ['tin', 'low'],
			colHeaders: Array.from({ length: n }, (_, x) => x + 1),
			rows: [tin.map(show), low.map(show)],
			colMarks: v >= 0 ? { [v]: 'active' } : {},
		},
	];
	const paint = () => {
		for (let x = 0; x < n; x += 1) {
			if (cut[x]) c.mark[x] = 'bad';
			else if (st.includes(x)) c.mark[x] = 'candidate';
			else if (tin[x] >= 0) c.mark[x] = 'visited';
			c.sub[x] = tin[x] >= 0 ? `${tin[x]}/${low[x]}` : undefined;
		}
	};
	const emit = (msg: string, opt: Parameters<Canvas['step']>[1]): GAStep => {
		const s = c.step(msg, opt);
		for (const id of back) s.state.edges[id].dashed = true;
		return s;
	};
	for (let root = 0; root < n; root += 1) {
		if (tin[root] !== -1) continue;
		tin[root] = low[root] = timer++;
		st.push(root);
		paint();
		yield emit('start', { line: L.start, vars: { root: root + 1 }, args: { r: root + 1, t: tin[root] }, nodeMarks: { [root]: 'active' }, panels: panels(root) });
		while (st.length) {
			const v = st[st.length - 1];
			if (it[v] < adj[v].length) {
				const { to, id } = adj[v][it[v]++];
				const a = { v: v + 1, to: to + 1, tv: tin[v], tt: tin[to] };
				if (id === parentEdge[v]) {
					paint();
					yield emit('parent', { line: L.parent, vars: { v: v + 1 }, args: a, nodeMarks: { [v]: 'active' }, edgeMarks: { [id]: 'muted' }, panels: panels(v) });
					continue;
				}
				if (tin[to] === -1) {
					parentEdge[to] = id;
					children[v] += 1;
					tin[to] = low[to] = timer++;
					st.push(to);
					c.edgeMark[id] = 'visited';
					paint();
					yield emit('tree', { line: L.tree, vars: { v: v + 1, to: to + 1 }, args: { ...a, t: tin[to] }, nodeMarks: { [to]: 'active' }, edgeMarks: { [id]: 'active' }, panels: panels(to) });
				} else if (tin[to] < tin[v]) {
					low[v] = Math.min(low[v], tin[to]);
					back.add(id);
					c.edgeMark[id] = 'done';
					paint();
					yield emit('back', { line: L.back, vars: { v: v + 1, to: to + 1 }, args: { ...a, lv: low[v] }, nodeMarks: { [v]: 'active' }, edgeMarks: { [id]: 'active' }, panels: panels(v) });
				} else {
					paint();
					yield emit('below', { line: L.read, vars: { v: v + 1, to: to + 1 }, args: a, nodeMarks: { [v]: 'active' }, panels: panels(v) });
				}
				continue;
			}
			st.pop();
			if (!st.length) {
				if (children[v] >= 2) cut[v] = true;
				paint();
				yield emit(children[v] >= 2 ? 'rootCut' : 'rootNot', { line: L.root, vars: { v: v + 1 }, args: { r: v + 1, k: children[v] }, nodeMarks: { [v]: cut[v] ? 'bad' : 'active' }, panels: panels(v) });
				continue;
			}
			const p = st[st.length - 1];
			low[p] = Math.min(low[p], low[v]);
			const a = { v: v + 1, p: p + 1, lv: low[v], lp: low[p], tp: tin[p] };
			let msg: string;
			let line: number;
			const isRoot = p === root;
			if (low[v] > tin[p]) {
				bridges.push(parentEdge[v]);
				c.edgeMark[parentEdge[v]] = 'bad';
				if (!isRoot) cut[p] = true;
				msg = isRoot ? 'finBridgeRoot' : 'finBridge';
				line = L.bridge;
			} else if (low[v] === tin[p]) {
				if (!isRoot) cut[p] = true;
				msg = isRoot ? 'finCutRoot' : 'finCut';
				line = isRoot ? L.notBoth : L.cut;
			} else {
				msg = 'finNone';
				line = L.pass;
			}
			paint();
			yield emit(msg, { line, vars: { v: v + 1, p: p + 1 }, args: a, nodeMarks: { [p]: cut[p] ? 'bad' : 'active' }, panels: panels(p) });
		}
	}
	paint();
	const name = (id: number) => `${g.edges[id].u + 1}–${g.edges[id].v + 1}`;
	const cuts = cut.map((x, v) => (x ? v + 1 : 0)).filter(Boolean);
	const result: LowlinkResult = { tin: [...tin], low: [...low], bridges: [...bridges], cut: [...cut] };
	yield emit('done', {
		line: L.end,
		args: { b: bridges.length ? bridges.map(name).join(', ') : '∅', c: cuts.length ? cuts.join(', ') : '∅' },
		panels: panels(),
		result: result as unknown as Record<string, unknown>,
	});
}

/** The page's worked example: 8 vertices, 9 edges in this input order (1-based in the text). */
export const lowlinkExample: GraphInput = {
	n: 8,
	directed: false,
	weighted: false,
	edges: [
		[1, 3],
		[3, 5],
		[5, 1],
		[3, 2],
		[2, 6],
		[6, 8],
		[8, 2],
		[5, 4],
		[4, 7],
	].map(([u, v]) => ({ u: u - 1, v: v - 1, w: 1 })),
};

export const lowlinkDef: GraphAlgoDef = {
	key: 'lowlink',
	code: lowlinkCode,
	messages: lowlinkMessages,
	directed: false,
	weighted: false,
	base: 1,
	example: lowlinkExample,
	// vertex ids 0..7 = labels 1..8
	positions: [
		{ x: 0.08, y: 0.12 },
		{ x: 0.62, y: 0.3 },
		{ x: 0.36, y: 0.12 },
		{ x: 0.22, y: 0.72 },
		{ x: 0.2, y: 0.42 },
		{ x: 0.92, y: 0.1 },
		{ x: 0.5, y: 0.92 },
		{ x: 0.9, y: 0.55 },
	],
	legend: [
		{ mark: 'active', label: { en: 'vertex / edge handled now', vi: 'đỉnh / cạnh đang xét' } },
		{ mark: 'candidate', label: { en: 'on the stack st (current path); sub = tin/low', vi: 'trong ngăn xếp st (đường đi hiện tại); số dưới = tin/low' } },
		{ mark: 'visited', label: { en: 'finished; blue edge = tree edge', vi: 'đã xong; cạnh xanh dương = cạnh cây' } },
		{ mark: 'done', label: { en: 'back edge (dashed)', vi: 'cạnh ngược (nét đứt)' } },
		{ mark: 'bad', label: { en: 'bridge / cut vertex', vi: 'cầu / khớp' } },
	],
	run: (g) => lowlinkSteps(g),
};

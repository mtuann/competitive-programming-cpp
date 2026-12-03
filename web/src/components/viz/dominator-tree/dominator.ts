/**
 * graph-algo definition: Lengauer-Tarjan as in templates/graphs/dominator-tree.cpp (DominatorTree::build).
 * Steps: one per vertex the DFS numbers, one per vertex w whose semidominator is computed (reverse DFS order, with the
 * bucket of par(w) decided in the same step), one per correction of the last pass, and the final tree.
 * Vertices are printed 1..n like the template (`base: 1`); the generator itself runs on 0..n-1.
 */
import template from '../../../../../templates/graphs/dominator-tree.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import { Canvas, type GAStep, type GraphAlgoDef, type GraphInput, type Panel } from '../engines/graph-algo/types';

export const dtCode = extractBlock(template, 'vector<int> build(int r) {');
export const dtLines = lineTable(dtCode, {
	dfs: 'if (!num[w]) num[w] = ++cnt',
	sdom: 'sdom[w] = min(sdom[w], sdom[eval(v)]);',
	bucket: 'bucket[sdom[w]].push_back(w);',
	decide: 'idom[v] = sdom[u] < sdom[v] ? u : par[w];',
	fix: 'if (idom[w] != sdom[w]) idom[w] = idom[idom[w]];',
	result: 'for (int w = 2; w <= cnt; ++w) res[vert[w]] = vert[idom[w]];',
});
const L = dtLines;

export const dtMessages = {
	en: {
		root: 'The DFS starts at the root {r}: num[{r}] = 1.',
		dfs: 'The DFS reaches {v} from {p}: num[{v}] = {i}. The tree edge {p}→{v} is part of the DFS tree.',
		unreach: 'The DFS is over. {list} cannot be reached from {r}: they get no dominator (idom = 0).',
		sdom: 'w = {w}: in-edges from {preds}. A predecessor numbered below w counts itself; one above w counts the smallest sdom on its forest path (eval). sdom({w}) = {s}. Put {w} in bucket[{s}] and link {w} below its DFS parent {p}.',
		sdomBucket: 'w = {w}: in-edges from {preds}, so sdom({w}) = {s}; {w} goes into bucket[{s}] and is linked below {p}. Bucket[{p}] is now complete: {decisions}.',
		fix: 'Last pass, in DFS order: sdom({w}) = {s} was not the answer; idom({w}) = idom({u}) = {x}, already final.',
		done: 'Dominator tree: {tree}. Removing a vertex cuts off exactly its subtree from the root.',
	},
	vi: {
		root: 'DFS bắt đầu tại gốc {r}: num[{r}] = 1.',
		dfs: 'DFS đến {v} từ {p}: num[{v}] = {i}. Cạnh {p}→{v} thuộc cây DFS.',
		unreach: 'DFS kết thúc. {list} không đến được từ {r}: chúng không có đỉnh chi phối (idom = 0).',
		sdom: 'w = {w}: cạnh vào từ {preds}. Đỉnh trước có số nhỏ hơn w tự tính chính nó; đỉnh có số lớn hơn w tính sdom nhỏ nhất trên đường đi trong rừng của nó (eval). sdom({w}) = {s}. Cho {w} vào bucket[{s}] và nối {w} dưới cha DFS {p}.',
		sdomBucket: 'w = {w}: cạnh vào từ {preds}, nên sdom({w}) = {s}; {w} vào bucket[{s}] và được nối dưới {p}. Bucket[{p}] đã đủ: {decisions}.',
		fix: 'Lượt cuối, theo thứ tự DFS: sdom({w}) = {s} chưa phải đáp án; idom({w}) = idom({u}) = {x}, đã chốt.',
		done: 'Cây chi phối: {tree}. Xóa một đỉnh thì cắt đúng cây con của nó khỏi gốc.',
	},
};

export interface DominatorResult {
	/** idom per vertex (0-based ids); root -> root, unreachable -> -1 */
	idom: number[];
	sdom: number[];
	num: number[];
	/** idom before the last pass (the deferred vertex, or the final answer) */
	pre: number[];
	corrections: number;
}

/** Runs the template's algorithm on a 0-based graph, root r. Returns everything in vertex ids (0-based). */
export function* dominatorSteps(g: GraphInput, sel: Record<string, number>): Generator<GAStep> {
	const n = g.n;
	const r = sel.root ?? 0;
	const out: number[][] = Array.from({ length: n }, () => []);
	const outId: number[][] = Array.from({ length: n }, () => []);
	const rin: { u: number; id: number }[][] = Array.from({ length: n }, () => []);
	g.edges.forEach((e, id) => {
		out[e.u].push(e.v);
		outId[e.u].push(id);
		rin[e.v].push({ u: e.u, id });
	});
	const num = Array(n).fill(0);
	const vert = Array(n + 1).fill(-1);
	const par = Array(n + 1).fill(0);
	const parEdge = Array(n).fill(-1);
	const c = new Canvas(g);
	const show = (x: number) => (x >= 0 ? String(x + 1) : '–');
	// table: columns = vertices; rows num, par, sdom, idom (all as vertex labels)
	const sdomV: number[] = Array(n).fill(-1);
	const idomV: number[] = Array(n).fill(-1);
	const parV: number[] = Array(n).fill(-1);
	const forest = (kind: 'dfs' | 'dom'): Panel => ({
		kind: 'forest',
		title: kind === 'dfs' ? { en: 'DFS tree (#num)', vi: 'Cây DFS (#num)' } : { en: 'Dominator tree', vi: 'Cây chi phối' },
		nodes: Array.from({ length: n }, (_, v) => v)
			.filter((v) => num[v] > 0)
			.map((v) => ({
				id: v,
				parent: v === r ? null : kind === 'dfs' ? parV[v] : idomV[v],
				label: v + 1,
				sub: kind === 'dfs' ? `#${num[v]}` : undefined,
				mark: c.mark[v],
			})),
	});
	const table = (hl: Record<string, 'active' | 'candidate' | 'done' | 'bad' | undefined> = {}): Panel => ({
		kind: 'table',
		title: { en: 'Per vertex (vertex labels; – = not set yet)', vi: 'Theo từng đỉnh (nhãn đỉnh; – = chưa có)' },
		rowHeaders: ['num', 'par', 'sdom', 'idom'],
		colHeaders: Array.from({ length: n }, (_, v) => v + 1),
		rows: [
			Array.from({ length: n }, (_, v) => (num[v] ? num[v] : '–')),
			Array.from({ length: n }, (_, v) => show(parV[v])),
			Array.from({ length: n }, (_, v) => show(sdomV[v])),
			Array.from({ length: n }, (_, v) => (v === r && num[v] ? '–' : show(idomV[v]))),
		],
		marks: hl,
	});

	// ---- DFS (iterative, edges in input order, like g[v] in the template)
	let cnt = 1;
	num[r] = 1;
	vert[1] = r;
	c.mark[r] = 'visited';
	c.sub[r] = '#1';
	yield c.step('root', { line: L.dfs, args: { r: r + 1 }, nodeMarks: { [r]: 'active' }, panels: [table(), forest('dfs')] });
	const st: [number, number][] = [[r, 0]];
	while (st.length) {
		const top = st[st.length - 1];
		const v = top[0];
		if (top[1] < out[v].length) {
			const k = top[1]++;
			const w = out[v][k];
			if (!num[w]) {
				cnt += 1;
				num[w] = cnt;
				vert[cnt] = w;
				par[cnt] = num[v];
				parV[w] = v;
				parEdge[w] = outId[v][k];
				c.mark[w] = 'visited';
				c.sub[w] = `#${cnt}`;
				c.edgeMark[outId[v][k]] = 'visited';
				st.push([w, 0]);
				yield c.step('dfs', {
					line: L.dfs,
					args: { v: w + 1, p: v + 1, i: cnt },
					nodeMarks: { [w]: 'active' },
					edgeMarks: { [outId[v][k]]: 'active' },
					panels: [table({ [`0,${w}`]: 'active' }), forest('dfs')],
				});
			}
		} else st.pop();
	}
	const unreachable = Array.from({ length: n }, (_, v) => v).filter((v) => !num[v]);
	if (unreachable.length) {
		for (const v of unreachable) c.mark[v] = 'muted';
		for (const [id, e] of g.edges.entries()) if (!num[e.u]) c.edgeMark[id] = 'muted';
		yield c.step('unreach', { line: L.dfs, args: { list: unreachable.map((v) => v + 1).join(', '), r: r + 1 }, panels: [table(), forest('dfs')] });
	}

	// ---- semidominators in DFS-number space, exactly the template
	const sdom = Array(cnt + 1).fill(0).map((_, i) => i);
	const dsu = [...sdom];
	const best = [...sdom];
	const idom = Array(cnt + 1).fill(0);
	const bucket: number[][] = Array.from({ length: cnt + 1 }, () => []);
	const evalv = (v: number): number => {
		if (dsu[v] === v) return v;
		const path: number[] = [];
		for (let u = v; dsu[dsu[u]] !== dsu[u]; u = dsu[u]) path.push(u);
		for (let j = path.length - 1; j >= 0; j -= 1) {
			const u = path[j];
			const p = dsu[u];
			if (sdom[best[p]] < sdom[best[u]]) best[u] = best[p];
			dsu[u] = dsu[p];
		}
		return best[v];
	};
	for (let w = cnt; w >= 2; w -= 1) {
		const wv = vert[w];
		const preds: string[] = [];
		const em: Record<number, 'active'> = {};
		for (const { u: x, id } of rin[wv]) {
			const v = num[x];
			if (!v) continue;
			const cand = sdom[evalv(v)];
			sdom[w] = Math.min(sdom[w], cand);
			preds.push(v < w ? `${x + 1}` : `${x + 1} (eval → ${vert[cand] + 1})`);
			em[id] = 'active';
		}
		sdomV[wv] = vert[sdom[w]];
		bucket[sdom[w]].push(w);
		dsu[w] = par[w];
		const decisions: string[] = [];
		const hl: Record<string, 'active' | 'candidate' | 'done'> = { [`2,${wv}`]: 'active' };
		for (const v of bucket[par[w]]) {
			const u = evalv(v);
			idom[v] = sdom[u] < sdom[v] ? u : par[w];
			const vv = vert[v];
			idomV[vv] = vert[idom[v]];
			if (sdom[u] < sdom[v]) {
				decisions.push(`idom(${vv + 1}) = idom(${vert[u] + 1}) later`);
				hl[`3,${vv}`] = 'candidate';
			} else {
				decisions.push(`idom(${vv + 1}) = ${vert[par[w]] + 1}`);
				hl[`3,${vv}`] = 'done';
				c.mark[vv] = 'done';
			}
		}
		bucket[par[w]] = [];
		const pv = vert[par[w]];
		const args = { w: wv + 1, preds: preds.join(', ') || '–', s: vert[sdom[w]] + 1, p: pv + 1, decisions: decisions.join('; ') };
		yield c.step(decisions.length ? 'sdomBucket' : 'sdom', {
			line: decisions.length ? L.decide : L.sdom,
			vars: { w: wv + 1, sdom: vert[sdom[w]] + 1 },
			args,
			nodeMarks: { [wv]: 'active', [vert[sdom[w]]]: 'candidate' },
			edgeMarks: em,
			panels: [table(hl), forest('dfs')],
		});
	}
	const pre = idom.map((x) => x);
	let corrections = 0;
	for (let w = 2; w <= cnt; w += 1) {
		if (idom[w] !== sdom[w]) {
			const u = idom[w];
			idom[w] = idom[idom[w]];
			const wv = vert[w];
			idomV[wv] = vert[idom[w]];
			c.mark[wv] = 'done';
			corrections += 1;
			yield c.step('fix', {
				line: L.fix,
				args: { w: wv + 1, s: vert[sdom[w]] + 1, u: vert[u] + 1, x: vert[idom[w]] + 1 },
				nodeMarks: { [wv]: 'active', [vert[u]]: 'candidate' },
				panels: [table({ [`3,${wv}`]: 'active' }), forest('dfs')],
			});
		}
	}
	for (let w = 1; w <= cnt; w += 1) c.mark[vert[w]] = 'done';
	const res = Array(n).fill(-1);
	res[r] = r;
	for (let w = 2; w <= cnt; w += 1) res[vert[w]] = vert[idom[w]];
	const tree = Array.from({ length: n }, (_, v) => v)
		.filter((v) => v !== r && res[v] >= 0)
		.map((v) => `${res[v] + 1}→${v + 1}`)
		.join(', ');
	const toV = (a: number[]) => {
		const o = Array(n).fill(-1);
		for (let w = 1; w <= cnt; w += 1) o[vert[w]] = a[w] ? vert[a[w]] : -1;
		return o;
	};
	const result: DominatorResult = { idom: res, sdom: toV(sdom), num: [...num], pre: toV(pre), corrections };
	yield c.step('done', {
		line: L.result,
		args: { tree: tree || '–' },
		panels: [table(), forest('dom')],
		result: result as unknown as Record<string, unknown>,
	});
}

/** Worked example: 8 vertices, 12 edges, root 1; the DFS numbers equal the labels. */
export const EXAMPLE_EDGES: [number, number][] = [
	[1, 2],
	[1, 5],
	[2, 3],
	[2, 8],
	[3, 4],
	[3, 7],
	[4, 3],
	[4, 5],
	[5, 6],
	[8, 2],
	[8, 4],
	[8, 6],
];
export const EXAMPLE: GraphInput = { n: 8, directed: true, weighted: false, edges: EXAMPLE_EDGES.map(([u, v]) => ({ u: u - 1, v: v - 1, w: 1 })) };
export const EXAMPLE_POS = [
	{ x: 0.1, y: 0.5 },
	{ x: 0.35, y: 0.2 },
	{ x: 0.6, y: 0.2 },
	{ x: 0.6, y: 0.75 },
	{ x: 0.35, y: 0.95 },
	{ x: 0.95, y: 0.95 },
	{ x: 0.95, y: 0.2 },
	{ x: 0.8, y: 0.5 },
];

export const dominatorDef: GraphAlgoDef = {
	key: 'dom',
	code: dtCode,
	messages: dtMessages,
	directed: true,
	weighted: false,
	base: 1,
	example: EXAMPLE,
	positions: EXAMPLE_POS,
	selectors: [{ id: 'root', label: { en: 'Root', vi: 'Gốc' }, default: 0 }],
	legend: [
		{ mark: 'active', label: { en: 'vertex being processed / its in-edges', vi: 'đỉnh đang xử lý / các cạnh vào của nó' } },
		{ mark: 'visited', label: { en: 'numbered by the DFS / DFS tree edge', vi: 'đã được DFS đánh số / cạnh cây DFS' } },
		{ mark: 'candidate', label: { en: 'its sdom / idom deferred to this vertex', vi: 'sdom của nó / idom chờ theo đỉnh này' } },
		{ mark: 'done', label: { en: 'idom final', vi: 'idom đã chốt' } },
		{ mark: 'muted', label: { en: 'not reachable from the root', vi: 'không đến được từ gốc' } },
	],
	run: dominatorSteps,
};

/** Brute force (tests): idom by deleting each vertex and searching from the root. -1 = unreachable, root -> root. */
export function bruteIdom(g: GraphInput, r: number): number[] {
	const n = g.n;
	const reach = (banned: number) => {
		const vis = Array(n).fill(false);
		const q: number[] = [];
		if (r !== banned) (vis[r] = true), q.push(r);
		for (let i = 0; i < q.length; i += 1)
			for (const e of g.edges) if (e.u === q[i] && e.v !== banned && !vis[e.v]) (vis[e.v] = true), q.push(e.v);
		return vis;
	};
	const all = reach(-1);
	const dom: boolean[][] = Array.from({ length: n }, () => Array(n).fill(false));
	for (let v = 0; v < n; v += 1) if (all[v] && v !== r) dom[r][v] = true;
	for (let d = 0; d < n; d += 1) {
		if (d === r || !all[d]) continue;
		const wo = reach(d);
		for (let v = 0; v < n; v += 1) if (v !== d && all[v] && !wo[v]) dom[d][v] = true;
	}
	const cnt = Array(n).fill(0);
	for (let d = 0; d < n; d += 1) for (let v = 0; v < n; v += 1) if (dom[d][v]) cnt[v] += 1;
	return Array.from({ length: n }, (_, v) => {
		if (v === r) return r;
		if (!all[v]) return -1;
		let b = -1;
		for (let d = 0; d < n; d += 1) if (dom[d][v] && (b < 0 || cnt[d] > cnt[b])) b = d;
		return b;
	});
}

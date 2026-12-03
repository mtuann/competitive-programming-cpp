/**
 * tree-ops definitions: the virtual tree of templates/graphs/virtual-tree.cpp, and the greedy of the Kingdom and its
 * Cities solution on top of it.
 * Phase 1 sorts the keys by tin; phase 2 adds the LCA of every pair of neighbours (one step each); phase 3 sorts
 * again and removes duplicates; phase 4 is the stack build (one step per node). The Kingdom definition then checks
 * adjacent important cities and runs the greedy bottom-up (one step per node).
 * Neighbours are taken in increasing id order, so tin is the preorder with children by increasing id, as in the
 * template on an adjacency list built from sorted edges. The template numbers vertices 1..n: `base: 1`.
 */
import template from '../../../../../templates/graphs/virtual-tree.cpp?raw';
import solution from '../../../../../solutions/graphs/virtual-tree/kingdomanditscities.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import type { Mark } from '../kit/marks';
import { TreeCanvas, childrenOf, depthsOf, type Panel, type TOStep, type TreeInput, type TreeOpsDef } from '../engines/tree-ops/types';
import { randomTree } from '../engines/tree-ops/parse';

export const vtCode = extractBlock(template, 'Built build(vector<int> v) const {');
export const vtLines = lineTable(vtCode, {
	sort: 'sort(v.begin(), v.end(), by_tin);',
	lca: 'v.push_back(lca(v[i], v[i + 1]));',
	unique: 'v.erase(unique(v.begin(), v.end()), v.end());',
	pop: 'while (!st.empty() && !is_anc(st.back(), v[i])) st.pop_back();',
	par: 'if (!st.empty()) b.par[i] = st.back();',
	ret: 'return b;',
});

export const kdCode = extractBlock(solution, 'while (q--) {');
export const kdLines = lineTable(kdCode, {
	build: 'auto b = vt.build(keys);',
	adj: 'ans = -1;',
	key: 'if (key[v]) ans += cnt[v], open[v] = 1;',
	cap: 'else if (cnt[v] >= 2) ++ans, open[v] = 0;',
	pass: 'else open[v] = cnt[v] == 1;',
	out: "out += to_string(ans) + '\\n';",
});

/**
 * Worked example: 14 vertices 1..14, root 1 (engine ids are one less).
 * Edges 1-2 1-3 2-4 2-5 4-6 4-7 5-8 3-9 3-10 9-11 9-12 10-13 7-14.
 */
export const EXAMPLE: TreeInput = { n: 14, parent: [-1, 0, 0, 1, 1, 3, 3, 4, 2, 2, 8, 8, 9, 6], root: 0 };
/** Default keys, in input order: 13 6 2 14 8 (engine ids). */
export const KEYS = { k1: 12, k2: 5, k3: 1, k4: 13, k5: 7 };
export const KEY_IDS = ['k1', 'k2', 'k3', 'k4', 'k5'] as const;

const lab = (v: number) => v + 1;
const list = (vs: number[]) => vs.map(lab).join(' ');

const common = {
	en: {
		start: 'The DFS from root {r} numbered every vertex in preorder: tin is the small number above it. Keys in input order: {keys}.',
		sorted: 'Sort the keys by tin: {keys}.',
		lca_new: 'Neighbours {a} and {b} in tin order: lca({a}, {b}) = {l}, a new node.',
		lca_dup: 'Neighbours {a} and {b} in tin order: lca({a}, {b}) = {l}, already in the list (removed later).',
		unique: 'Sort again by tin and remove duplicates: {nodes}. That is {m} nodes for {k} distinct keys (at most 2k − 1 = {mx}).',
		top: '{v} comes first: it is an ancestor of every node, the top of the virtual tree. Push it.',
		attach: 'Top of the stack {p} is an ancestor of {v}: virtual parent of {v} is {p} ({d} edges in the tree). Push {v}.',
		pop_attach: 'Pop {popped}: not ancestors of {v}. Then {p} is: virtual parent of {v} is {p} ({d} edges in the tree). Push {v}.',
		done: 'The virtual tree has {m} nodes. Every edge stands for a path of the tree with no other node on it.',
	},
	vi: {
		start: 'DFS từ gốc {r} đánh số mọi đỉnh theo thứ tự tiền thứ tự: tin là số nhỏ phía trên đỉnh. Các đỉnh khóa theo thứ tự đầu vào: {keys}.',
		sorted: 'Sắp xếp các đỉnh khóa theo tin: {keys}.',
		lca_new: 'Hai đỉnh kề nhau {a} và {b} theo thứ tự tin: lca({a}, {b}) = {l}, một đỉnh mới.',
		lca_dup: 'Hai đỉnh kề nhau {a} và {b} theo thứ tự tin: lca({a}, {b}) = {l}, đã có trong danh sách (sẽ bị xóa sau).',
		unique: 'Sắp xếp lại theo tin và xóa trùng: {nodes}. Tức {m} đỉnh cho {k} đỉnh khóa khác nhau (tối đa 2k − 1 = {mx}).',
		top: '{v} đứng đầu: nó là tổ tiên của mọi đỉnh, gốc của cây ảo. Đẩy nó vào.',
		attach: 'Đỉnh ngăn xếp {p} là tổ tiên của {v}: cha ảo của {v} là {p} ({d} cạnh trên cây). Đẩy {v} vào.',
		pop_attach: 'Lấy ra {popped}: không phải tổ tiên của {v}. Rồi {p} là tổ tiên: cha ảo của {v} là {p} ({d} cạnh trên cây). Đẩy {v} vào.',
		done: 'Cây ảo có {m} đỉnh. Mỗi cạnh đại diện cho một đường đi trên cây không chứa đỉnh nào khác của cây ảo.',
	},
};

export const vtMessages = common;

export const kdMessages = {
	en: {
		...common.en,
		adjacent: '{v} and its virtual parent {p} are both important and joined by a road: nothing can separate them. Answer -1.',
		g_key: '{v} is important: each of its {c} open children is cut off by one captured city on its edge. Answer so far {ans}; {v} is open.',
		g_cap: '{v} is not important and {c} open children meet here: capture {v}. Answer so far {ans}; {v} is closed.',
		g_one: '{v} is not important and has one open child: it stays open (the cut can still be made higher).',
		g_zero: '{v} is not important and has no open child: closed.',
		answer: 'Answer {ans}.',
	},
	vi: {
		...common.vi,
		adjacent: '{v} và cha ảo {p} của nó đều quan trọng và nối nhau bằng một con đường: không gì tách được chúng. Đáp án -1.',
		g_key: '{v} quan trọng: mỗi con mở trong {c} con mở của nó bị cắt bằng một thành phố bị chiếm trên cạnh của nó. Đáp án hiện tại {ans}; {v} mở.',
		g_cap: '{v} không quan trọng và {c} con mở gặp nhau ở đây: chiếm {v}. Đáp án hiện tại {ans}; {v} đóng.',
		g_one: '{v} không quan trọng và có một con mở: nó vẫn mở (vẫn có thể cắt ở cao hơn).',
		g_zero: '{v} không quan trọng và không có con mở: đóng.',
		answer: 'Đáp án {ans}.',
	},
};

export interface VtResult {
	tin: number[];
	/** engine ids, sorted by tin, no duplicates */
	nodes: number[];
	/** engine id of the virtual parent, -1 for nodes[0] */
	par: number[];
	answer?: number;
}

function preorder(t: TreeInput): number[] {
	const ch = childrenOf(t);
	const tin = Array(t.n).fill(0);
	let timer = 0;
	const st = [t.root];
	while (st.length) {
		const u = st.pop()!;
		tin[u] = ++timer;
		for (let i = ch[u].length - 1; i >= 0; i -= 1) st.push(ch[u][i]);
	}
	return tin;
}

function* run(t: TreeInput, sel: Record<string, number>, greedy: boolean): Generator<TOStep> {
	const n = t.n;
	const depth = depthsOf(t);
	const tin = preorder(t);
	const isAnc = (u: number, v: number) => {
		for (let x = v; x >= 0; x = t.parent[x]) if (x === u) return true;
		return false;
	};
	const lca = (a: number, b: number) => {
		while (!isAnc(a, b)) a = t.parent[a];
		return a;
	};
	const keysIn = KEY_IDS.map((id) => Math.min(Math.max(sel[id] ?? 0, 0), n - 1));
	const isKey = Array(n).fill(false);
	keysIn.forEach((v) => (isKey[v] = true));
	const c = new TreeCanvas(t);
	for (let v = 0; v < n; v += 1) c.badge[v] = String(tin[v]);
	const keyMarks = () => Object.fromEntries(keysIn.map((v) => [v, 'candidate' as Mark]));
	const arr = (title: { en: string; vi: string }, vs: number[], marks: Record<number, Mark | undefined> = {}): Panel => ({
		kind: 'array',
		title,
		values: vs.map(lab),
		subs: vs.map((v) => `tin ${tin[v]}`),
		marks,
		indexBase: null,
	});
	const tKeys = { en: 'keys', vi: 'đỉnh khóa' };
	const tList = { en: 'list v', vi: 'danh sách v' };

	yield c.step('start', { args: { r: lab(t.root), keys: list(keysIn) }, nodeMarks: keyMarks(), panels: [arr(tKeys, keysIn)] });

	const v = [...keysIn].sort((a, b) => tin[a] - tin[b]);
	yield c.step('sorted', { line: vtLines.sort, args: { keys: list(v) }, nodeMarks: keyMarks(), panels: [arr(tList, v)] });

	const k = v.length;
	const inList = new Set(v);
	for (let i = 0; i + 1 < k; i += 1) {
		const l = lca(v[i], v[i + 1]);
		const dup = inList.has(l);
		v.push(l);
		inList.add(l);
		const marks: Record<number, Mark> = { [i]: 'active', [i + 1]: 'active', [v.length - 1]: dup ? 'visited' : 'range' };
		const nm: Record<number, Mark> = { ...keyMarks() };
		for (const x of v.slice(k)) nm[x] = 'range';
		nm[v[i]] = 'active';
		nm[v[i + 1]] = 'active';
		nm[l] = 'range';
		c.markPath(v[i], v[i + 1], 'visited');
		yield c.step(dup ? 'lca_dup' : 'lca_new', {
			line: vtLines.lca,
			vars: { i, 'v[i]': lab(v[i]), 'v[i+1]': lab(v[i + 1]) },
			args: { a: lab(v[i]), b: lab(v[i + 1]), l: lab(l) },
			nodeMarks: nm,
			panels: [arr(tList, v, marks)],
		});
		for (let x = 0; x < n; x += 1) (c.mark[x] = undefined), (c.edgeMark[x] = undefined);
	}

	const nodes = [...new Set(v)].sort((a, b) => tin[a] - tin[b]);
	const distinct = new Set(keysIn).size;
	const nodeMarksAll = () => {
		const nm: Record<number, Mark> = {};
		for (const x of nodes) nm[x] = isKey[x] ? 'candidate' : 'range';
		return nm;
	};
	yield c.step('unique', {
		line: vtLines.unique,
		args: { nodes: list(nodes), m: nodes.length, k: distinct, mx: 2 * distinct - 1 },
		nodeMarks: nodeMarksAll(),
		panels: [arr(tList, nodes)],
	});

	const par = Array(nodes.length).fill(-1);
	const st: number[] = [];
	const forest = (cur: number, marks: Record<number, Mark> = {}): Panel => ({
		kind: 'forest',
		title: { en: 'virtual tree', vi: 'cây ảo' },
		nodes: nodes.slice(0, cur + 1).map((x, i) => ({
			id: x,
			parent: par[i] >= 0 ? par[i] : null,
			label: lab(x),
			sub: par[i] >= 0 ? `+${depth[x] - depth[par[i]]}` : undefined,
			mark: marks[x] ?? (isKey[x] ? 'candidate' : undefined),
		})),
		directed: 'down',
	});
	const stack = (): Panel => ({ kind: 'stack', title: { en: 'stack st', vi: 'ngăn xếp st' }, items: st.map(lab) });
	for (let i = 0; i < nodes.length; i += 1) {
		const x = nodes[i];
		const popped: number[] = [];
		while (st.length && !isAnc(st[st.length - 1], x)) popped.push(st.pop()!);
		if (st.length) par[i] = st[st.length - 1];
		const nm = nodeMarksAll();
		for (const y of popped) nm[y] = 'visited';
		nm[x] = 'active';
		const msg = i === 0 ? 'top' : popped.length ? 'pop_attach' : 'attach';
		if (par[i] >= 0) {
			nm[par[i]] = 'done';
			c.markPath(par[i], x, 'done');
		}
		const args = { v: lab(x), p: par[i] >= 0 ? lab(par[i]) : 0, d: par[i] >= 0 ? depth[x] - depth[par[i]] : 0, popped: popped.map(lab).join(', ') };
		st.push(x);
		yield c.step(msg, {
			line: i === 0 ? vtLines.pop : popped.length ? vtLines.pop : vtLines.par,
			vars: { i, 'v[i]': lab(x) },
			args,
			nodeMarks: nm,
			panels: [stack(), forest(i, { [x]: 'active' })],
		});
		for (let y = 0; y < n; y += 1) c.mark[y] = undefined; // keep the path edges, not the inner vertices
	}
	const result: VtResult = { tin, nodes, par };
	if (!greedy) {
		yield c.step('done', {
			line: vtLines.ret,
			args: { m: nodes.length },
			nodeMarks: nodeMarksAll(),
			panels: [forest(nodes.length - 1)],
			result: result as unknown as Record<string, unknown>,
		});
		return;
	}

	// Kingdom and its Cities: adjacent important cities, then the greedy bottom-up
	for (let x = 0; x < n; x += 1) (c.mark[x] = undefined), (c.edgeMark[x] = undefined);
	for (let i = 1; i < nodes.length; i += 1)
		if (isKey[nodes[i]] && isKey[par[i]] && depth[nodes[i]] === depth[par[i]] + 1) {
			result.answer = -1;
			yield c.step('adjacent', {
				line: kdLines.adj,
				args: { v: lab(nodes[i]), p: lab(par[i]) },
				nodeMarks: { ...nodeMarksAll(), [nodes[i]]: 'bad', [par[i]]: 'bad' },
				panels: [forest(nodes.length - 1, { [nodes[i]]: 'bad', [par[i]]: 'bad' })],
				result: result as unknown as Record<string, unknown>,
			});
			return;
		}
	const cnt = new Map<number, number>();
	const open = new Map<number, boolean>();
	const state: Record<number, Mark> = {};
	let ans = 0;
	for (let i = nodes.length - 1; i >= 0; i -= 1) {
		const x = nodes[i];
		const cx = cnt.get(x) ?? 0;
		let msg: string;
		if (isKey[x]) (ans += cx), open.set(x, true), (msg = 'g_key');
		else if (cx >= 2) (ans += 1), open.set(x, false), (msg = 'g_cap');
		else open.set(x, cx === 1), (msg = cx === 1 ? 'g_one' : 'g_zero');
		if (i > 0 && open.get(x)) cnt.set(par[i], (cnt.get(par[i]) ?? 0) + 1);
		state[x] = msg === 'g_cap' ? 'bad' : open.get(x) ? 'candidate' : 'visited';
		const fm: Record<number, Mark> = { ...state, [x]: msg === 'g_cap' ? 'bad' : 'active' };
		const nm: Record<number, Mark> = { ...nodeMarksAll(), ...state, [x]: msg === 'g_cap' ? 'bad' : 'active' };
		yield c.step(msg, {
			line: msg === 'g_key' ? kdLines.key : msg === 'g_cap' ? kdLines.cap : kdLines.pass,
			vars: { v: lab(x), 'cnt[v]': cx, ans },
			args: { v: lab(x), c: cx, ans },
			nodeMarks: nm,
			panels: [forest(nodes.length - 1, fm)],
		});
	}
	result.answer = ans;
	yield c.step('answer', {
		line: kdLines.out,
		args: { ans },
		nodeMarks: { ...nodeMarksAll(), ...state },
		panels: [forest(nodes.length - 1, state)],
		legend: [
			{ mark: 'candidate', label: { en: 'open (sends an important city up)', vi: 'mở (đưa một thành phố quan trọng lên trên)' } },
			{ mark: 'visited', label: { en: 'closed', vi: 'đóng' } },
			{ mark: 'bad', label: { en: 'captured', vi: 'bị chiếm' } },
		],
		result: result as unknown as Record<string, unknown>,
	});
}

/** A random tree on 8..14 vertices with shuffled ids below the root (root 0, shown as 1). */
export function randomRelabelled(rand: () => number): TreeInput {
	const t = randomTree(rand, 8, 14);
	const perm = Array.from({ length: t.n }, (_, i) => i);
	for (let i = t.n - 1; i > 1; i -= 1) {
		const j = 1 + Math.floor(rand() * i);
		[perm[i], perm[j]] = [perm[j], perm[i]];
	}
	const parent = Array(t.n).fill(-1);
	for (let x = 1; x < t.n; x += 1) parent[perm[x]] = perm[t.parent[x]];
	return { n: t.n, parent, root: 0 };
}

const selectors = KEY_IDS.map((id, i) => ({ id, label: `k${i + 1}`, default: KEYS[id] }));

export const vtPageDef: TreeOpsDef = {
	key: 'vt',
	base: 1,
	code: vtCode,
	messages: vtMessages,
	example: EXAMPLE,
	random: randomRelabelled,
	selectors,
	legend: [
		{ mark: 'candidate', label: { en: 'key vertex', vi: 'đỉnh khóa' } },
		{ mark: 'active', label: { en: 'now', vi: 'đang xét' } },
		{ mark: 'range', label: { en: 'added LCA', vi: 'LCA được thêm' } },
		{ mark: 'visited', label: { en: 'path / popped', vi: 'đường đi / bị lấy ra' } },
		{ mark: 'done', label: { en: 'virtual edge (its path)', vi: 'cạnh ảo (đường đi của nó)' } },
	],
	run: (t, sel) => run(t, sel, false),
};

export const kdPageDef: TreeOpsDef = {
	key: 'kd',
	base: 1,
	code: kdCode,
	messages: kdMessages,
	example: EXAMPLE,
	random: randomRelabelled,
	selectors,
	legend: [
		{ mark: 'candidate', label: { en: 'important / open', vi: 'quan trọng / mở' } },
		{ mark: 'active', label: { en: 'now', vi: 'đang xét' } },
		{ mark: 'visited', label: { en: 'closed / popped', vi: 'đóng / bị lấy ra' } },
		{ mark: 'bad', label: { en: 'captured / adjacent', vi: 'bị chiếm / kề nhau' } },
		{ mark: 'done', label: { en: 'virtual edge (its path)', vi: 'cạnh ảo (đường đi của nó)' } },
	],
	run: (t, sel) => run(t, sel, true),
};

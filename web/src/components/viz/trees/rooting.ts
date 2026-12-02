/**
 * tree-ops definition: root a tree and compute subtree sizes with root_tree() of templates/graphs/tree-rooting.cpp.
 * Phase 1 is the BFS that fills parent / depth / order; phase 2 walks the order backwards and adds every
 * subtree size into the parent. Neighbours are taken in increasing id order (an adjacency list built from
 * sorted edges, as in the template's sample test). The template's vertices are 1..n, so the definition sets
 * `base: 1`: the generator works on the engine's 0-based ids and prints every vertex as id + 1 (root's parent 0).
 */
import template from '../../../../../templates/graphs/tree-rooting.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import { TreeCanvas, neighboursOf, type Panel, type TOStep, type TreeInput, type TreeOpsDef } from '../engines/tree-ops/types';
import { randomTree } from '../engines/tree-ops/parse';

export const rootingCode = extractBlock(template, 'RootedTree root_tree(', 'int main()');
export const rootingLines = lineTable(rootingCode, {
	init: 't.order.push_back(root);',
	pop: 'int u = t.order[i];',
	down: ['t.parent[v] = u;', 't.order.push_back(v);'],
	add: ['int v = t.order[i];', 't.sub[t.parent[v]] += t.sub[v];'],
	ret: 'return t;',
});
const L = rootingLines;

/**
 * Worked example: 8 vertices 1..8, root 1 (engine ids are one less). Vertex 5 is the parent of 2 and 4, so a
 * parent can have a larger id than its child (the trap of the id-order loop).
 *            1
 *        3       5
 *      6   7   2   4
 *                    8
 */
export const EXAMPLE: TreeInput = { n: 8, parent: [-1, 4, 0, 4, 0, 2, 2, 3], root: 0 };

export const rootingMessages = {
	en: {
		start: 'The root {r} is the first vertex of the BFS order: depth 0, no parent.',
		pop: 'Take {u} (order[{i}]): its neighbours other than the parent, {list}, become its children at depth {d}.',
		leaf: 'Take {u} (order[{i}]): its only neighbour is its parent, so it is a leaf.',
		add: 'order[{i}] = {v}: all children of {v} come later in the order, so sub[{v}] = {sv} is final; add it to its parent: sub[{p}] = {sp}.',
		done: 'Done: sub[{r}] = {n}. Subordinates (sub − 1): {answer}.',
	},
	vi: {
		start: 'Gốc {r} là đỉnh đầu tiên của thứ tự BFS: độ sâu 0, không có cha.',
		pop: 'Lấy {u} (order[{i}]): các đỉnh kề khác cha, {list}, thành con của nó ở độ sâu {d}.',
		leaf: 'Lấy {u} (order[{i}]): đỉnh kề duy nhất là cha, nên nó là lá.',
		add: 'order[{i}] = {v}: mọi con của {v} đứng sau trong thứ tự, nên sub[{v}] = {sv} đã chốt; cộng vào cha: sub[{p}] = {sp}.',
		done: 'Xong: sub[{r}] = {n}. Số cấp dưới (sub − 1): {answer}.',
	},
};

export interface RootingResult {
	parent: number[];
	depth: number[];
	order: number[];
	sub: number[];
}

/** Printed label of an engine id: vertices are 1..n on the page. */
const lab = (v: number) => v + 1;

export function* rootingSteps(t: TreeInput): Generator<TOStep> {
	const nb = neighboursOf(t);
	const n = t.n;
	const parent = Array(n).fill(-1);
	const depth = Array(n).fill(0);
	const sub = Array(n).fill(1);
	const seen = Array(n).fill(false);
	const order: number[] = [t.root];
	seen[t.root] = true;
	const c = new TreeCanvas(t);
	const show = (v: number) => seen[v];
	const panels = (ptr?: number): Panel[] => [
		{ kind: 'array', title: 'order', values: order.map(lab), pointers: ptr === undefined ? [] : [{ at: ptr, label: 'i' }] },
		{
			kind: 'table',
			title: { en: 'Arrays (column = vertex)', vi: 'Các mảng (cột = đỉnh)' },
			rows: [
				parent.map((p, v) => (show(v) ? lab(p) : '')),
				depth.map((d, v) => (show(v) ? d : '')),
				sub.map((s, v) => (show(v) ? s : '')),
			],
			rowHeaders: ['parent', 'depth', 'sub'],
			colHeaders: Array.from({ length: n }, (_, v) => lab(v)),
		},
	];
	// hide every node until the BFS reaches it
	for (let v = 0; v < n; v += 1) c.mark[v] = 'muted';
	c.mark[t.root] = 'candidate';
	c.badge[t.root] = 'd=0';
	yield c.step('start', { line: L.init, vars: { root: lab(t.root) }, args: { r: lab(t.root) }, panels: panels(0) });
	for (let i = 0; i < order.length; i += 1) {
		const u = order[i];
		const kids = nb[u].filter((v) => v !== parent[u]);
		const em: Record<number, 'active'> = {};
		for (const v of kids) {
			parent[v] = u;
			depth[v] = depth[u] + 1;
			seen[v] = true;
			order.push(v);
			c.mark[v] = 'candidate';
			c.badge[v] = `d=${depth[v]}`;
			c.edgeMark[v] = 'visited';
			em[v] = 'active';
		}
		c.mark[u] = 'active';
		yield c.step(kids.length ? 'pop' : 'leaf', {
			line: kids.length ? L.down : L.pop,
			vars: { i, u: lab(u) },
			args: { u: lab(u), i, list: kids.map(lab).join(', '), d: depth[u] + 1 },
			edgeMarks: em,
			panels: panels(i),
		});
		c.mark[u] = 'visited';
	}
	for (let v = 0; v < n; v += 1) c.sub[v] = 'sz=1';
	for (let i = n - 1; i > 0; i -= 1) {
		const v = order[i];
		const p = parent[v];
		sub[p] += sub[v];
		c.mark[v] = 'done';
		c.edgeMark[v] = 'done';
		c.sub[p] = `sz=${sub[p]}`;
		yield c.step('add', {
			line: L.add,
			vars: { i, v: lab(v), 'parent[v]': lab(p) },
			args: { i, v: lab(v), p: lab(p), sv: sub[v], sp: sub[p] },
			nodeMarks: { [p]: 'active' },
			edgeMarks: { [v]: 'active' },
			panels: panels(i),
		});
	}
	c.mark[t.root] = 'done';
	const result: RootingResult = { parent: [...parent], depth: [...depth], order: [...order], sub: [...sub] };
	yield c.step('done', {
		line: L.ret,
		args: { r: lab(t.root), n, answer: sub.map((s) => s - 1).join(' ') },
		panels: panels(),
		result: result as unknown as Record<string, unknown>,
	});
}

/** A random tree on 6..10 vertices with shuffled ids (root 0, shown as 1), so parents often have larger ids than children. */
export function randomRelabelled(rand: () => number): TreeInput {
	const t = randomTree(rand, 6, 10);
	const lab = Array.from({ length: t.n }, (_, i) => i);
	for (let i = t.n - 1; i > 1; i -= 1) {
		const j = 1 + Math.floor(rand() * i);
		[lab[i], lab[j]] = [lab[j], lab[i]];
	}
	const parent = Array(t.n).fill(-1);
	for (let v = 1; v < t.n; v += 1) parent[lab[v]] = lab[t.parent[v]];
	return { n: t.n, parent, root: 0 };
}

export const rootingDef: TreeOpsDef = {
	key: 'rooting',
	base: 1,
	code: rootingCode,
	messages: rootingMessages,
	example: EXAMPLE,
	random: randomRelabelled,
	legend: [
		{ mark: 'active', label: { en: 'vertex taken now / edge just used', vi: 'đỉnh đang lấy / cạnh vừa dùng' } },
		{ mark: 'candidate', label: { en: 'found, waiting in the order (badge = depth)', vi: 'đã tìm thấy, đang chờ trong thứ tự (nhãn = độ sâu)' } },
		{ mark: 'visited', label: { en: 'children assigned', vi: 'đã gán các con' } },
		{ mark: 'done', label: { en: 'subtree size final (sz)', vi: 'kích thước cây con đã chốt (sz)' } },
		{ mark: 'muted', label: { en: 'not reached yet', vi: 'chưa tới' } },
	],
	run: rootingSteps,
};

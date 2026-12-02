/** Demo generator: rerooting, sum of distances to every node (both passes). Code = solve() of templates/dp/tree-dp-rerooting.cpp. */
import template from '../../../../../../../templates/dp/tree-dp-rerooting.cpp?raw';
import { extractBlock, lineTable } from '../../../kit/stepper/code';
import { TreeCanvas, neighboursOf, type Mark, type Panel, type TOStep, type TreeInput, type TreeOpsDef } from '../types';
import { EXAMPLE_TREE } from './example';

const code = extractBlock(template, 'void solve(int root = 0)', 'int main()');
export const rerootLines = lineTable(code, {
	order: 'order.push_back(u);',
	up: 'sub_dist[u] += sub_dist[v] + sub_size[v];',
	root: 'all_dist[root] = sub_dist[root];',
	down: 'all_dist[v] = all_dist[u] - sub_size[v] + (n - sub_size[v]);',
});
const L = rerootLines;

export const messages = {
	en: {
		order: 'An iterative DFS from root {r} lists every node after its parent: order = {list}. Pass 1 walks it backwards, pass 2 forwards.',
		up: 'Pass 1, node {u}: sub_size = 1 + {sizes} = {sz}; sub_dist = Σ(sub_dist[c] + sub_size[c]) over children = {sd} (each edge into a child adds 1 for every node below it).',
		leaf: 'Pass 1, leaf {u}: sub_size = 1, sub_dist = 0.',
		root: 'Pass 2 starts: for the root, the whole tree is its subtree, so all_dist[{r}] = sub_dist[{r}] = {a}.',
		down: 'Pass 2, edge {u} → {v}: moving the root from {u} to {v} brings {sv} nodes 1 closer and pushes {rest} nodes 1 farther: all_dist[{v}] = {au} - {sv} + {rest} = {av}.',
		done: 'Both passes done in O(n): all_dist[v] is the sum of distances from v to every node.',
	},
	vi: {
		order: 'DFS lặp từ gốc {r} liệt kê mỗi đỉnh sau cha của nó: order = {list}. Lượt 1 đi ngược, lượt 2 đi xuôi.',
		up: 'Lượt 1, đỉnh {u}: sub_size = 1 + {sizes} = {sz}; sub_dist = Σ(sub_dist[c] + sub_size[c]) trên các con = {sd} (mỗi cạnh xuống một con cộng 1 cho mọi đỉnh bên dưới).',
		leaf: 'Lượt 1, lá {u}: sub_size = 1, sub_dist = 0.',
		root: 'Bắt đầu lượt 2: với gốc, cả cây là cây con của nó, nên all_dist[{r}] = sub_dist[{r}] = {a}.',
		down: 'Lượt 2, cạnh {u} → {v}: dời gốc từ {u} sang {v} làm {sv} đỉnh gần thêm 1 và {rest} đỉnh xa thêm 1: all_dist[{v}] = {au} - {sv} + {rest} = {av}.',
		done: 'Xong cả hai lượt trong O(n): all_dist[v] là tổng khoảng cách từ v tới mọi đỉnh.',
	},
};

export function* rerootSteps(t: TreeInput): Generator<TOStep> {
	const nb = neighboursOf(t);
	const n = t.n;
	const r = t.root;
	// iterative DFS exactly like the template (neighbours in increasing id order)
	const order: number[] = [];
	const par = Array(n).fill(-1);
	const st = [r];
	while (st.length) {
		const u = st.pop()!;
		order.push(u);
		for (const v of nb[u]) if (v !== par[u]) ((par[v] = u), st.push(v));
	}
	const kids = (u: number) => nb[u].filter((v) => v !== par[u]);
	const sz: (number | '')[] = Array(n).fill('');
	const sd: (number | '')[] = Array(n).fill('');
	const all: (number | '')[] = Array(n).fill('');
	const c = new TreeCanvas(t);
	const panels = (idx = -1): Panel[] => [
		{ kind: 'array', title: 'order', values: [...order], indexBase: 0, pointers: idx >= 0 ? [{ at: idx, label: 'idx' }] : [] },
		{ kind: 'table', title: { en: 'Arrays (column = node)', vi: 'Các mảng (cột = đỉnh)' }, rows: [sz, sd, all], rowHeaders: ['sub_size', 'sub_dist', 'all_dist'], colMarks: idx >= 0 ? { [order[idx]]: 'active' } : {} },
	];
	yield c.step('order', { line: L.order, args: { r, list: order.join(' ') }, panels: panels() });

	for (let idx = n - 1; idx >= 0; idx -= 1) {
		const u = order[idx];
		const ch = kids(u);
		sz[u] = 1 + ch.reduce((s, v) => s + (sz[v] as number), 0);
		sd[u] = ch.reduce((s, v) => s + (sd[v] as number) + (sz[v] as number), 0);
		c.mark[u] = 'visited';
		c.sub[u] = `↓${sd[u]}`;
		c.badge[u] = `sz ${sz[u]}`;
		const marks: Record<number, Mark> = { [u]: 'active' };
		ch.forEach((v) => (marks[v] = 'candidate'));
		yield c.step(ch.length ? 'up' : 'leaf', {
			line: L.up,
			vars: { u, sub_size: sz[u], sub_dist: sd[u] },
			args: { u, sz: sz[u], sd: sd[u], sizes: ch.map((v) => sz[v]).join(' + ') },
			nodeMarks: marks,
			edgeMarks: Object.fromEntries(ch.map((v) => [v, 'candidate'])),
			panels: panels(idx),
		});
	}

	all[r] = sd[r];
	c.mark[r] = 'done';
	c.sub[r] = `Σ${all[r]}`;
	yield c.step('root', { line: L.root, vars: { root: r, 'all_dist[root]': all[r] as number }, args: { r, a: all[r] as number }, panels: panels(0) });
	for (let idx = 0; idx < n; idx += 1) {
		const u = order[idx];
		for (const v of kids(u)) {
			const sv = sz[v] as number;
			all[v] = (all[u] as number) - sv + (n - sv);
			c.mark[v] = 'done';
			c.sub[v] = `Σ${all[v]}`;
			c.edgeMark[v] = 'done';
			yield c.step('down', {
				line: L.down,
				vars: { u, v, 'all_dist[v]': all[v] as number },
				args: { u, v, sv, rest: n - sv, au: all[u] as number, av: all[v] as number },
				nodeMarks: { [u]: 'active' },
				edgeMarks: { [v]: 'active' },
				panels: panels(idx),
			});
		}
	}
	yield c.step('done', { line: L.down, panels: panels(), result: { all: [...all] } });
}

export const rerootDef: TreeOpsDef = {
	key: 'reroot',
	code,
	messages,
	example: EXAMPLE_TREE,
	legend: [
		{ mark: 'active', label: { en: 'current node', vi: 'đỉnh đang xét' } },
		{ mark: 'candidate', label: { en: 'children used in pass 1', vi: 'các con dùng ở lượt 1' } },
		{ mark: 'visited', label: { en: 'pass 1 done (↓ = sub_dist, badge = sub_size)', vi: 'xong lượt 1 (↓ = sub_dist, nhãn = sub_size)' } },
		{ mark: 'done', label: { en: 'pass 2 done (Σ = all_dist)', vi: 'xong lượt 2 (Σ = all_dist)' } },
	],
	run: rerootSteps,
};

/**
 * tree-ops definition: maximum matching on a tree with two states per vertex, tree_matching() of
 * templates/dp/tree-dp-subtree.cpp. Phase 1 is the BFS order (one step), phase 2 walks it backwards:
 * skip[u] = sum of max(skip[v], take[v]) over the children ("base"), take[u] = best "swap in one child".
 * The template's vertices are 1..n, so the definition sets `base: 1`: the generator works on the engine's
 * 0-based ids and prints every vertex as id + 1. Neighbours are taken in increasing id order (an adjacency
 * list built from sorted edges, as in the template's demo).
 */
import template from '../../../../../templates/dp/tree-dp-subtree.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import { TreeCanvas, neighboursOf, type Mark, type Panel, type TOStep, type TreeInput, type TreeOpsDef } from '../engines/tree-ops/types';
import { randomTree } from '../engines/tree-ops/parse';

export const matchingCode = extractBlock(template, 'vector<int> bfs_order(', '// The recursive form');
export const matchingLines = lineTable(matchingCode, {
	order: 'order.push_back(v);',
	skip: 'skip[u] += max(skip[v], take[v]);',
	take: 'take[u] = max(take[u],',
	ret: 'return max(skip[root], take[root]);',
});
const L = matchingLines;

/**
 * Worked example (the Trees page's tree): 8 vertices 1..8, root 1 (engine ids are one less).
 *            1
 *        3       5
 *      6   7   2   4
 *                    8
 */
export const EXAMPLE: TreeInput = { n: 8, parent: [-1, 4, 0, 4, 0, 2, 2, 3], root: 0 };

export const messages = {
	en: {
		order: 'BFS from {r}: order = {list}. Walking it backwards finishes every child before its parent.',
		leaf: 'order[{i}] = {u} is a leaf: skip = 0, take = 0 (no child to match with).',
		node: 'order[{i}] = {u}: base = skip[{u}] = {base} (every child takes its best). take swaps in one child v: base − best(v) + skip[v] + 1, that is {tries}; take[{u}] = {take}.',
		done: 'Root {r}: answer = max(skip, take) = max({s}, {t}) = {ans}. Green edges: one maximum matching, found by walking the choices back down (not part of the template).',
	},
	vi: {
		order: 'BFS từ {r}: order = {list}. Đi ngược thứ tự này thì mọi con xong trước cha.',
		leaf: 'order[{i}] = {u} là lá: skip = 0, take = 0 (không có con để ghép).',
		node: 'order[{i}] = {u}: base = skip[{u}] = {base} (mỗi con lấy giá trị tốt nhất). take đổi một con v vào cặp: base − best(v) + skip[v] + 1, tức là {tries}; take[{u}] = {take}.',
		done: 'Gốc {r}: đáp án = max(skip, take) = max({s}, {t}) = {ans}. Các cạnh xanh lá: một cặp ghép lớn nhất, tìm bằng cách lần ngược các lựa chọn xuống (không có trong template).',
	},
};

export interface MatchingResult {
	order: number[];
	skip: number[];
	take: number[];
	answer: number;
	/** One maximum matching as child ids (engine ids) whose parent edge is used. */
	matched: number[];
}

const lab = (v: number) => v + 1;

/** Plain run of the template on a TreeInput (engine ids), used by the generator, figures and tests. */
export function matchingRun(t: TreeInput): MatchingResult & { parent: number[] } {
	const nb = neighboursOf(t);
	const parent = Array(t.n).fill(-1);
	const order = [t.root];
	for (let i = 0; i < order.length; i += 1) for (const v of nb[order[i]]) if (v !== parent[order[i]]) ((parent[v] = order[i]), order.push(v));
	const skip = Array(t.n).fill(0);
	const take = Array(t.n).fill(0);
	for (let i = t.n - 1; i >= 0; i -= 1) {
		const u = order[i];
		const ch = nb[u].filter((v) => v !== parent[u]);
		for (const v of ch) skip[u] += Math.max(skip[v], take[v]);
		for (const v of ch) take[u] = Math.max(take[u], skip[u] - Math.max(skip[v], take[v]) + skip[v] + 1);
	}
	// walk back: state 1 = u matched to a child (take), 0 = not
	const matched: number[] = [];
	const go = (u: number, s: number) => {
		const ch = nb[u].filter((v) => v !== parent[u]);
		let pick = -1;
		if (s === 1 && take[u] > 0)
			pick = ch.find((v) => skip[u] - Math.max(skip[v], take[v]) + skip[v] + 1 === take[u]) ?? -1;
		for (const v of ch) {
			if (v === pick) {
				matched.push(v);
				go(v, 0);
			} else go(v, take[v] > skip[v] ? 1 : 0);
		}
	};
	const answer = Math.max(skip[t.root], take[t.root]);
	go(t.root, take[t.root] > skip[t.root] ? 1 : 0);
	return { order, skip, take, answer, matched, parent };
}

export function* matchingSteps(t: TreeInput): Generator<TOStep> {
	const run = matchingRun(t);
	const { order, parent } = run;
	const nb = neighboursOf(t);
	const n = t.n;
	const skip: (number | '')[] = Array(n).fill('');
	const take: (number | '')[] = Array(n).fill('');
	const c = new TreeCanvas(t);
	const panels = (ptr?: number): Panel[] => [
		{ kind: 'array', title: 'order', values: order.map(lab), pointers: ptr === undefined ? [] : [{ at: ptr, label: 'i' }] },
		{
			kind: 'table',
			title: { en: 'States (column = vertex)', vi: 'Trạng thái (cột = đỉnh)' },
			rows: [skip, take],
			rowHeaders: ['skip', 'take'],
			colHeaders: Array.from({ length: n }, (_, v) => lab(v)),
			colMarks: ptr === undefined ? {} : { [order[ptr]]: 'active' },
		},
	];
	yield c.step('order', { line: L.order, args: { r: lab(t.root), list: order.map(lab).join(' ') }, vars: { root: lab(t.root) }, panels: panels() });
	for (let i = n - 1; i >= 0; i -= 1) {
		const u = order[i];
		const ch = nb[u].filter((v) => v !== parent[u]);
		skip[u] = run.skip[u];
		take[u] = run.take[u];
		c.mark[u] = 'visited';
		c.sub[u] = `${run.skip[u]}|${run.take[u]}`;
		const marks: Record<number, Mark> = { [u]: 'active' };
		ch.forEach((v) => (marks[v] = 'candidate'));
		const tries = ch
			.map((v) => `${lab(v)}: ${run.skip[u]} − ${Math.max(run.skip[v], run.take[v])} + ${run.skip[v]} + 1 = ${run.skip[u] - Math.max(run.skip[v], run.take[v]) + run.skip[v] + 1}`)
			.join(', ');
		yield c.step(ch.length ? 'node' : 'leaf', {
			line: ch.length ? L.take : L.skip,
			vars: { i, u: lab(u), 'skip[u]': run.skip[u], 'take[u]': run.take[u] },
			args: { i, u: lab(u), base: run.skip[u], take: run.take[u], tries },
			nodeMarks: marks,
			edgeMarks: Object.fromEntries(ch.map((v) => [v, 'candidate'])),
			panels: panels(i),
		});
	}
	for (const v of run.matched) {
		c.edgeMark[v] = 'done';
		c.mark[v] = 'done';
		c.mark[parent[v]] = 'done';
	}
	const r = t.root;
	const result: MatchingResult = { order: [...order], skip: [...run.skip], take: [...run.take], answer: run.answer, matched: [...run.matched] };
	yield c.step('done', {
		line: L.ret,
		vars: { answer: run.answer },
		args: { r: lab(r), s: run.skip[r], t: run.take[r], ans: run.answer },
		panels: panels(),
		result: result as unknown as Record<string, unknown>,
	});
}

/** A random tree on 6..10 vertices with shuffled ids (root 0, shown as 1). */
export function randomRelabelled(rand: () => number): TreeInput {
	const t = randomTree(rand, 6, 10);
	const perm = Array.from({ length: t.n }, (_, i) => i);
	for (let i = t.n - 1; i > 1; i -= 1) {
		const j = 1 + Math.floor(rand() * i);
		[perm[i], perm[j]] = [perm[j], perm[i]];
	}
	const parent = Array(t.n).fill(-1);
	for (let v = 1; v < t.n; v += 1) parent[perm[v]] = perm[t.parent[v]];
	return { n: t.n, parent, root: 0 };
}

export const matchingDef: TreeOpsDef = {
	key: 'tdp-matching',
	base: 1,
	code: matchingCode,
	messages,
	example: EXAMPLE,
	random: randomRelabelled,
	legend: [
		{ mark: 'active', label: { en: 'vertex computed now', vi: 'đỉnh đang tính' } },
		{ mark: 'candidate', label: { en: 'its children (read)', vi: 'các con của nó (được đọc)' } },
		{ mark: 'visited', label: { en: 'finished, label = skip|take', vi: 'đã xong, nhãn = skip|take' } },
		{ mark: 'done', label: { en: 'one maximum matching', vi: 'một cặp ghép lớn nhất' } },
	],
	run: matchingSteps,
};

/* ------------------------------------------------------------------ counterexample: one state only */

const oneStateCode = `// WRONG: one state, dp[u] = best matching in the subtree of u
for (int i = n - 1; i >= 0; --i) {
    int u = order[i];
    int sum = 0;
    for (int v : adj[u]) if (v != parent[u]) sum += dp[v];
    dp[u] = sum;
    for (int v : adj[u]) if (v != parent[u])
        dp[u] = max(dp[u], sum + 1);  // match u with v: but is v still free?
}`;

export const oneStateMessages = {
	en: {
		leaf: 'Vertex {u} is a leaf: dp = 0.',
		node: 'Vertex {u}: the children give {sum}; matching {u} with child {v} adds 1, so dp[{u}] = {d}. But dp[{v}] may already use {v}.',
		done: 'dp[1] = {d}, yet the path 1 − 2 − 3 has only 2 edges sharing vertex 2: the true answer is 1. Vertex 2 is used twice (red).',
	},
	vi: {
		leaf: 'Đỉnh {u} là lá: dp = 0.',
		node: 'Đỉnh {u}: các con cho {sum}; ghép {u} với con {v} thêm 1, nên dp[{u}] = {d}. Nhưng dp[{v}] có thể đã dùng {v}.',
		done: 'dp[1] = {d}, nhưng đường 1 − 2 − 3 chỉ có 2 cạnh chung đỉnh 2: đáp án đúng là 1. Đỉnh 2 bị dùng hai lần (đỏ).',
	},
};

/** The path 1 − 2 − 3 rooted at 1, solved with one state per vertex (wrong: prints 2). */
export const PATH3: TreeInput = { n: 3, parent: [-1, 0, 1], root: 0 };

export function* oneStateSteps(t: TreeInput): Generator<TOStep> {
	const nb = neighboursOf(t);
	const parent = t.parent;
	const order = [t.root];
	for (let i = 0; i < order.length; i += 1) for (const v of nb[order[i]]) if (v !== parent[order[i]]) order.push(v);
	const dp = Array(t.n).fill(0);
	const c = new TreeCanvas(t);
	for (let i = t.n - 1; i >= 0; i -= 1) {
		const u = order[i];
		const ch = nb[u].filter((v) => v !== parent[u]);
		const sum = ch.reduce((s, v) => s + dp[v], 0);
		dp[u] = sum;
		let best = -1;
		for (const v of ch) if (sum + 1 > dp[u]) ((dp[u] = sum + 1), (best = v));
		c.sub[u] = `dp=${dp[u]}`;
		c.mark[u] = 'visited';
		yield c.step(ch.length ? 'node' : 'leaf', { args: { u: lab(u), v: best >= 0 ? lab(best) : '', sum, d: dp[u] }, nodeMarks: { [u]: 'active' } });
	}
	// the claimed matching: every "matched with child" edge, here 1-2 and 2-3
	for (let v = 1; v < t.n; v += 1) c.edgeMark[v] = 'bad';
	c.mark[1] = 'bad';
	yield c.step('done', { args: { d: dp[t.root] }, result: { answer: dp[t.root] } });
}

export const oneStateDef: TreeOpsDef = {
	key: 'tdp-onestate',
	base: 1,
	code: oneStateCode,
	messages: oneStateMessages,
	example: PATH3,
	legend: [
		{ mark: 'visited', label: { en: 'dp computed', vi: 'đã tính dp' } },
		{ mark: 'bad', label: { en: 'vertex used by two edges', vi: 'đỉnh bị hai cạnh dùng' } },
	],
	run: oneStateSteps,
};

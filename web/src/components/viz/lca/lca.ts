/**
 * tree-ops definition: LCA by binary lifting with the LCA struct of templates/graphs/lca-binary-lifting.cpp.
 * Phase 1 is the BFS of the constructor (up[0] and depth, parents first); phase 2 fills one row k of the jump
 * table per step; phase 3 is one query(a, b): lift the deeper vertex, then the k loop from LOG - 1 down to 0.
 * Neighbours are taken in increasing id order (the adjacency list of the template's sample input). The template's
 * vertices are 1..n, so the definition sets `base: 1`: the generator works on the engine's 0-based ids and prints
 * every vertex as id + 1. The root is its own parent (up[k][root] = root).
 */
import template from '../../../../../templates/graphs/lca-binary-lifting.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import type { Mark } from '../kit/marks';
import { TreeCanvas, neighboursOf, type Panel, type TOState, type TOStep, type TreeInput, type TreeOpsDef } from '../engines/tree-ops/types';
import { randomTree } from '../engines/tree-ops/parse';

export const lcaCode = extractBlock(template, 'struct LCA {');
export const lcaPageLines = lineTable(lcaCode, {
	init: 'vector<int> order = {root};',
	down: ['up[0][v] = u;', 'order.push_back(v);'],
	fill: 'up[k][v] = up[k - 1][up[k - 1][v]];',
	swap: 'if (depth[a] < depth[b]) swap(a, b);',
	lift: ['int lift(int u, int dist)', 'u = up[k][u];'],
	same: 'if (a == b) return a;',
	cmp: 'if (up[k][a] != up[k][b])',
	jump: ['if (up[k][a] != up[k][b])', 'a = up[k][a];'],
	ret: 'return up[0][a];',
});
const L = lcaPageLines;

/**
 * Worked example: 12 vertices 1..12, root 1 (engine ids are one less). A long branch 2-4-6-8-10-12 and a short
 * one 3-5-{7, 11}; vertex 9 hangs under 2. Depths 0..6, so LOG = 4 rows (2^4 = 16 > 12).
 *                 1
 *            2         3
 *          4   9       5
 *          6         7   11
 *          8
 *          10
 *          12
 */
export const EXAMPLE: TreeInput = { n: 12, parent: [-1, 0, 0, 1, 2, 3, 4, 5, 1, 7, 4, 9], root: 0 };
/** Default query of the page: lca(12, 7) (engine ids 11 and 6). */
export const QUERY = { a: 11, b: 6 };

const lab = (v: number) => v + 1;

export const lcaMessages = {
	en: {
		start: 'The root {r} is its own parent: up[k][{r}] = {r} in every row. It starts the BFS order with depth 0.',
		pop: 'Take {u}: its neighbours other than the parent, {list}, get up[0] = {u} and depth {d}.',
		leaf: 'Take {u}: its only neighbour is its parent, so it is a leaf.',
		fill: 'Row k = {k}: up[{k}][v] = up[{k1}][up[{k1}][v]] (2^{k} = 2^{k1} + 2^{k1} steps). For example up[{k}][{x}] = up[{k1}][{mid}] = {to}.',
		query: 'Query lca({a}, {b}): depth[{a}] = {da}, depth[{b}] = {db}. a is the deeper one; lift it by {diff}.',
		lift: 'Bit {k} of {diff} is set: a = up[{k}][{from}] = {to} ({rest} levels still to go).',
		lifted: 'a = {a} is at depth {d}, like b = {b}, and a ≠ b: try jumps from k = {top} down to 0.',
		equal: 'After lifting, a = b = {a}: b was an ancestor of a, so the LCA is {a}.',
		skip: 'k = {k}: up[{k}][{a}] = up[{k}][{b}] = {x}. A common ancestor, maybe above the lowest one: do not jump.',
		jump: 'k = {k}: up[{k}][{a}] = {x} ≠ {y} = up[{k}][{b}]. Still below the LCA: jump both, a = {x}, b = {y}.',
		answer: 'a = {a} and b = {b} are children of the LCA: lca = up[0][{a}] = {l}. dist = {da} + {db} − 2·{dl} = {dist}.',
	},
	vi: {
		start: 'Gốc {r} là cha của chính nó: up[k][{r}] = {r} ở mọi hàng. Nó mở đầu thứ tự BFS với độ sâu 0.',
		pop: 'Lấy {u}: các đỉnh kề khác cha, {list}, nhận up[0] = {u} và độ sâu {d}.',
		leaf: 'Lấy {u}: đỉnh kề duy nhất là cha, nên nó là lá.',
		fill: 'Hàng k = {k}: up[{k}][v] = up[{k1}][up[{k1}][v]] (2^{k} = 2^{k1} + 2^{k1} bước). Ví dụ up[{k}][{x}] = up[{k1}][{mid}] = {to}.',
		query: 'Truy vấn lca({a}, {b}): depth[{a}] = {da}, depth[{b}] = {db}. a là đỉnh sâu hơn; nâng nó lên {diff} mức.',
		lift: 'Bit {k} của {diff} bật: a = up[{k}][{from}] = {to} (còn {rest} mức nữa).',
		lifted: 'a = {a} ở độ sâu {d}, bằng b = {b}, và a ≠ b: thử các bước nhảy từ k = {top} xuống 0.',
		equal: 'Sau khi nâng, a = b = {a}: b là tổ tiên của a, nên LCA là {a}.',
		skip: 'k = {k}: up[{k}][{a}] = up[{k}][{b}] = {x}. Đây là tổ tiên chung, có thể cao hơn tổ tiên chung thấp nhất: không nhảy.',
		jump: 'k = {k}: up[{k}][{a}] = {x} ≠ {y} = up[{k}][{b}]. Vẫn ở dưới LCA: nhảy cả hai, a = {x}, b = {y}.',
		answer: 'a = {a} và b = {b} là con của LCA: lca = up[0][{a}] = {l}. dist = {da} + {db} − 2·{dl} = {dist}.',
	},
};

export interface LcaResult {
	/** engine ids */
	lca: number;
	dist: number;
	depth: number[];
	/** up[k][v] in engine ids */
	up: number[][];
	order: number[];
	logn: number;
}

export function* lcaSteps(t: TreeInput, sel: Record<string, number>): Generator<TOStep> {
	const n = t.n;
	const nb = neighboursOf(t);
	let LOG = 1;
	while (1 << LOG <= n) LOG += 1;
	const up: number[][] = Array.from({ length: LOG }, () => Array(n).fill(t.root));
	const filled = Array(LOG).fill(false);
	const seen = Array(n).fill(false);
	const depth = Array(n).fill(0);
	const c = new TreeCanvas(t);
	const table = (marks: Record<string, Mark | undefined> = {}, col?: number): Panel => ({
		kind: 'table',
		title: { en: 'Jump table up[k][v] = 2^k-th ancestor', vi: 'Bảng nhảy up[k][v] = tổ tiên thứ 2^k' },
		rows: up.map((row, k) => row.map((x, v) => (seen[v] && (k === 0 || filled[k]) ? lab(x) : ''))),
		rowHeaders: up.map((_, k) => `k=${k}`),
		colHeaders: Array.from({ length: n }, (_, v) => lab(v)),
		marks,
		colMarks: col === undefined ? {} : { [col]: 'active' },
	});
	const depthPanel = (): Panel => ({ kind: 'array', title: 'depth', values: depth.map((d, v) => (seen[v] ? d : '')), indexBase: 1 });

	// phase 1: BFS from the root, parents before children
	for (let v = 0; v < n; v += 1) c.mark[v] = 'muted';
	const order = [t.root];
	seen[t.root] = true;
	c.mark[t.root] = 'candidate';
	c.badge[t.root] = 'd=0';
	filled[0] = true;
	yield c.step('start', { line: L.init, vars: { root: lab(t.root) }, args: { r: lab(t.root) }, panels: [table({}, t.root), depthPanel()] });
	for (let i = 0; i < order.length; i += 1) {
		const u = order[i];
		const kids = nb[u].filter((v) => !seen[v]);
		const em: Record<number, Mark> = {};
		for (const v of kids) {
			up[0][v] = u;
			depth[v] = depth[u] + 1;
			seen[v] = true;
			order.push(v);
			c.mark[v] = 'candidate';
			c.badge[v] = `d=${depth[v]}`;
			c.edgeMark[v] = 'visited';
			em[v] = 'active';
		}
		c.mark[u] = 'active';
		const marks = Object.fromEntries(kids.map((v) => [`0,${v}`, 'active' as Mark]));
		yield c.step(kids.length ? 'pop' : 'leaf', {
			line: kids.length ? L.down : L.init,
			vars: { u: lab(u) },
			args: { u: lab(u), list: kids.map(lab).join(', '), d: depth[u] + 1 },
			edgeMarks: em,
			panels: [table(marks, u), depthPanel()],
		});
		c.mark[u] = 'visited';
	}
	// phase 2: one row of the jump table per step; the arrows show the jumps of the deepest vertex
	for (let v = 0; v < n; v += 1) (c.mark[v] = undefined), (c.edgeMark[v] = undefined);
	const deepest = depth.indexOf(Math.max(...depth));
	for (let k = 1; k < LOG; k += 1) {
		for (let v = 0; v < n; v += 1) up[k][v] = up[k - 1][up[k - 1][v]];
		filled[k] = true;
		const mid = up[k - 1][deepest];
		const extra: TOState['extra'] = [
			{ from: deepest, to: mid, mark: 'candidate', label: `2^${k - 1}` },
			{ from: mid, to: up[k][deepest], mark: 'candidate', label: `2^${k - 1}` },
		];
		const marks: Record<string, Mark> = { [`${k},${deepest}`]: 'active', [`${k - 1},${deepest}`]: 'candidate', [`${k - 1},${mid}`]: 'candidate' };
		for (let v = 0; v < n; v += 1) if (!marks[`${k},${v}`]) marks[`${k},${v}`] = 'visited';
		yield c.step('fill', {
			line: L.fill,
			vars: { k },
			args: { k, k1: k - 1, x: lab(deepest), mid: lab(mid), to: lab(up[k][deepest]) },
			nodeMarks: { [deepest]: 'active' },
			panels: [table(marks, deepest), depthPanel()],
			extra,
		});
	}

	// phase 3: one query
	const qa = Math.min(Math.max(sel.a ?? 0, 0), n - 1);
	const qb = Math.min(Math.max(sel.b ?? 0, 0), n - 1);
	let a = qa;
	let b = qb;
	if (depth[a] < depth[b]) [a, b] = [b, a];
	const diff = depth[a] - depth[b];
	const show = (marks: Record<string, Mark | undefined> = {}, extra: TOState['extra'] = []) => ({
		panels: [table(marks), depthPanel()],
		extra,
		nodeMarks: { [b]: 'visited' as Mark, [a]: 'active' as Mark },
	});
	yield c.step('query', { line: L.swap, vars: { a: lab(a), b: lab(b) }, args: { a: lab(a), b: lab(b), da: depth[a], db: depth[b], diff }, ...show() });
	let rest = diff;
	for (let k = 0; k < LOG; k += 1) {
		if (!(diff & (1 << k))) continue;
		const from = a;
		a = up[k][a];
		rest -= 1 << k;
		yield c.step('lift', {
			line: L.lift,
			vars: { a: lab(a), b: lab(b), k },
			args: { k, diff, from: lab(from), to: lab(a), rest },
			...show({ [`${k},${from}`]: 'active' }, [{ from, to: a, mark: 'active', label: `2^${k}` }]),
		});
	}
	let l: number;
	if (a === b) {
		l = a;
	} else {
		yield c.step('lifted', { line: L.same, vars: { a: lab(a), b: lab(b) }, args: { a: lab(a), b: lab(b), d: depth[a], top: LOG - 1 }, ...show() });
		for (let k = LOG - 1; k >= 0; k -= 1) {
			const x = up[k][a];
			const y = up[k][b];
			if (x === y) {
				yield c.step('skip', { line: L.cmp, vars: { a: lab(a), b: lab(b), k }, args: { k, a: lab(a), b: lab(b), x: lab(x) }, ...show({ [`${k},${a}`]: 'bad', [`${k},${b}`]: 'bad' }) });
			} else {
				const [fa, fb] = [a, b];
				a = x;
				b = y;
				yield c.step('jump', {
					line: L.jump,
					vars: { a: lab(a), b: lab(b), k },
					args: { k, a: lab(fa), b: lab(fb), x: lab(x), y: lab(y) },
					...show({ [`${k},${fa}`]: 'active', [`${k},${fb}`]: 'visited' }, [
						{ from: fa, to: x, mark: 'active', label: `2^${k}` },
						{ from: fb, to: y, mark: 'visited', label: `2^${k}` },
					]),
				});
			}
		}
		l = up[0][a];
	}
	const dist = depth[qa] + depth[qb] - 2 * depth[l];
	c.markPath(qa, qb, 'done');
	c.mark[l] = 'active';
	const result: LcaResult = { lca: l, dist, depth: [...depth], up: up.map((r) => [...r]), order: [...order], logn: LOG };
	yield c.step(a === b ? 'equal' : 'answer', {
		line: a === b ? L.same : L.ret,
		vars: { lca: lab(l) },
		args: { a: lab(a), b: lab(b), l: lab(l), da: depth[qa], db: depth[qb], dl: depth[l], dist },
		panels: [table(), depthPanel()],
		legend: [
			{ mark: 'active', label: 'LCA' },
			{ mark: 'done', label: { en: 'path a … b', vi: 'đường đi a … b' } },
		],
		result: result as unknown as Record<string, unknown>,
	});
}

/** A random tree on 7..12 vertices with shuffled ids (root 0, shown as 1). */
export function randomRelabelled(rand: () => number): TreeInput {
	const t = randomTree(rand, 7, 12);
	const perm = Array.from({ length: t.n }, (_, i) => i);
	for (let i = t.n - 1; i > 1; i -= 1) {
		const j = 1 + Math.floor(rand() * i);
		[perm[i], perm[j]] = [perm[j], perm[i]];
	}
	const parent = Array(t.n).fill(-1);
	for (let v = 1; v < t.n; v += 1) parent[perm[v]] = perm[t.parent[v]];
	return { n: t.n, parent, root: 0 };
}

export const lcaPageDef: TreeOpsDef = {
	key: 'lca',
	base: 1,
	code: lcaCode,
	messages: lcaMessages,
	example: EXAMPLE,
	random: randomRelabelled,
	selectors: [
		{ id: 'a', label: 'a', default: QUERY.a },
		{ id: 'b', label: 'b', default: QUERY.b },
	],
	legend: [
		{ mark: 'active', label: { en: 'vertex a / its jump / cell computed now', vi: 'đỉnh a / bước nhảy của a / ô đang tính' } },
		{ mark: 'visited', label: { en: 'vertex b / its jump / row filled', vi: 'đỉnh b / bước nhảy của b / hàng đã điền' } },
		{ mark: 'candidate', label: { en: 'found by the BFS / the two half jumps', vi: 'BFS đã tìm thấy / hai nửa bước nhảy' } },
		{ mark: 'bad', label: { en: 'same ancestor → maybe too high, skip', vi: 'cùng tổ tiên → có thể quá cao, bỏ qua' } },
		{ mark: 'muted', label: { en: 'not reached yet', vi: 'chưa tới' } },
	],
	run: lcaSteps,
};

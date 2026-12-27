/**
 * Model of the Euler Tour Tree page: templates/graphs/euler-tour-tree-subtree-sum.cpp step by step (same arrays:
 * one token per vertex and one per arc, a treap ordered by position with parent pointers, the same split / merge,
 * reroot, link, cut, add and subtree_sum). Priorities come from a seeded generator so that the figures are fixed.
 * The input is a forest on 1..n, given as edges that are linked in input order before the first frame, and a
 * list of operations: "q4-2" subtree_sum(4, 2), "c2-4" cut(2, 4), "l5-3" link(5, 3), "a3+7" add(3, 7), "r5"
 * reroot(5). Each frame draws the represented forest (each tree rooted at the first token of its tour) and the
 * tours as strips of tokens.
 */
import template from '../../../../../templates/graphs/euler-tour-tree-subtree-sum.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { layoutTree } from '../kit/layout';
import { extractBlock, lineTable, randInt, type EngineDemo, type ParseResult, type Stat } from '../kit/stepper/demo';
import type { BEdge, BNode, BTree } from '../balanced-bsts/bst-draw';

export const CODE = [
	extractBlock(template, 'void reroot(int u)'),
	extractBlock(template, 'bool link(int u, int v)'),
	extractBlock(template, 'bool cut(int u, int v)'),
	extractBlock(template, 'void add(int u, long long x)'),
	extractBlock(template, 'long long subtree_sum(int v, int p)'),
].join('\n');

export const L = lineTable(CODE, {
	reroot: 'merge(b, a);',
	linkCheck: 'if (connected(u, v)) return false;',
	linkReroot: 'reroot(u), reroot(v);',
	linkMerge: 'merge(merge(root(u), uv), merge(root(v), vu));',
	cutFind: 'if (it == arc.end()) return false;',
	cutSplit: 'auto [y, b1] = split(yb, j - i - 1);',
	cutMerge: 'merge(x, z);',
	add: 'for (int y = u; y; y = P[y]) sum[y] += x;',
	between: 'long long between = before(b) - before(a);',
	answer: 'return index(a) < index(b) ? between : sum[root(a)] + between;',
});

/** one operation: q = subtree_sum(u, v) (u's side of the edge, v its parent), c = cut, l = link, a = add v to u, r = reroot(u) */
export interface EttOp {
	k: 'q' | 'c' | 'l' | 'a' | 'r';
	u: number;
	v: number;
}
export interface EttInput {
	n: number;
	/** starting edges, linked in this order */
	edges: [number, number][];
	vals: number[];
	ops: EttOp[];
}

export interface Strip {
	title: string;
	values: string[];
	subs: string[];
	marks: Record<number, Mark | undefined>;
	brackets: { from: number; to: number; label?: string; mark?: Mark }[];
	/** Legend text under the strip (set on the last strip only). */
	caption?: string;
}
export interface EttFrame {
	tree: BTree;
	treeTitle: string;
	treeCaption: string;
	strips: Strip[];
	stats: Stat[];
	legend: { mark: Mark; label: string }[];
	result?: { answers: (number | boolean)[]; splits: number; merges: number; depth: number; tours: string[][] };
}

const T_ = {
	en: {
		rep: 'The forest',
		repNote: 'each tree drawn from the first token of its tour; under a vertex its value',
		tour: 'Tour of {v}, left to right',
		tourNote: 'u→v = arc token (holds 0); under a vertex token its value',
		splits: 'splits',
		merges: 'merges',
		depth: 'treap depth',
		ans: 'answers',
		L: { active: 'token being worked on', visited: 'arc token / edge involved', done: 'counted in the answer', candidate: 'other part of the split', bad: 'check failed' },
	},
	vi: {
		rep: 'Rừng',
		repNote: 'mỗi cây vẽ từ token đầu tiên của tour của nó; dưới mỗi đỉnh là giá trị',
		tour: 'Tour của {v}, từ trái sang phải',
		tourNote: 'u→v = token cung (giữ 0); dưới token đỉnh là giá trị',
		splits: 'số lần tách',
		merges: 'số lần ghép',
		depth: 'độ sâu treap',
		ans: 'kết quả',
		L: { active: 'token đang xử lý', visited: 'token cung / cạnh liên quan', done: 'được tính vào kết quả', candidate: 'phần còn lại sau khi tách', bad: 'kiểm tra thất bại' },
	},
} as const;

export const messages: Messages = {
	en: {
		start: 'Each tree is kept as its Euler tour: a token per vertex and one per direction of every edge, in a treap ordered by position. The starting edges were added with link. Operations: {ops}.',
		opQuery: 'subtree_sum({v}, {p}): the side of {v} lies between the arcs {p}→{v} and {v}→{p} of the cyclic tour (positions {i} and {j}).',
		between: 'The arc {p}→{v} comes first: the side of {v} is the interval between the two arcs, before({v}→{p}) − before({p}→{v}) = {sb} − {sa} = {s}.',
		wrap: 'The arc {v}→{p} comes first: the tour wraps around, so the side of {v} is everything outside the interval between them: total {t} + ({sb} − {sa}) = {s}.',
		opCut: 'cut({u}, {v}): find the arcs {u}→{v} and {v}→{u} in the hash map.',
		cutNo: 'There is no arc {u}→{v}: ({u}, {v}) is not an edge, so cut returns false and nothing changes.',
		cutSplit: 'Split around the two arcs (positions {i} and {j}): x | a y b | z. The part y between them is the tour of one side; the rest, x then z, is the tour of the other.',
		cutDone: 'Two tours. The two arc tokens are freed for later links.',
		opLink: 'link({u}, {v}): {u} and {v} must be in different tours (different treap roots).',
		linkNo: '{u} and {v} have the same treap root: they are connected, so link returns false and nothing changes.',
		reroot: 'reroot({x}): split the tour before the token of {x} (position {k}) and put the left part after the right part: a rotation of the cyclic tour, which now starts at {x}.',
		linkDone: 'tour({u}) + {u}→{v} + tour({v}) + {v}→{u}: one tour of the joined tree, {len} tokens.',
		added: 'add({u}, {x}): val[{u}] += {x}, and the sum of every treap ancestor of the token ({d} of them) grows by {x}.',
		done: 'Done. Answers: {answers}. {splits} splits and {merges} merges in total; treap depth {depth}.',
	},
	vi: {
		start: 'Mỗi cây được giữ thành Euler tour của nó: một token cho mỗi đỉnh và một token cho mỗi chiều của mỗi cạnh, trong một treap sắp theo vị trí. Các cạnh ban đầu đã được thêm bằng link. Các thao tác: {ops}.',
		opQuery: 'subtree_sum({v}, {p}): phía của {v} nằm giữa hai cung {p}→{v} và {v}→{p} của tour vòng (vị trí {i} và {j}).',
		between: 'Cung {p}→{v} đứng trước: phía của {v} là đoạn giữa hai cung, before({v}→{p}) − before({p}→{v}) = {sb} − {sa} = {s}.',
		wrap: 'Cung {v}→{p} đứng trước: tour quay vòng, nên phía của {v} là mọi thứ nằm ngoài đoạn giữa chúng: tổng {t} + ({sb} − {sa}) = {s}.',
		opCut: 'cut({u}, {v}): tìm hai cung {u}→{v} và {v}→{u} trong bảng băm.',
		cutNo: 'Không có cung {u}→{v}: ({u}, {v}) không phải một cạnh, nên cut trả về false và không có gì thay đổi.',
		cutSplit: 'Tách quanh hai cung (vị trí {i} và {j}): x | a y b | z. Phần y giữa chúng là tour của một phía; phần còn lại, x rồi z, là tour của phía kia.',
		cutDone: 'Hai tour. Hai token cung được trả lại để dùng cho các lần nối sau.',
		opLink: 'link({u}, {v}): {u} và {v} phải ở hai tour khác nhau (gốc treap khác nhau).',
		linkNo: '{u} và {v} có cùng gốc treap: chúng đã liên thông, nên link trả về false và không có gì thay đổi.',
		reroot: 'reroot({x}): tách tour ngay trước token của {x} (vị trí {k}) rồi đặt phần trái sau phần phải: một phép xoay của tour vòng, tour giờ bắt đầu tại {x}.',
		linkDone: 'tour({u}) + {u}→{v} + tour({v}) + {v}→{u}: một tour của cây đã nối, {len} token.',
		added: 'add({u}, {x}): val[{u}] += {x}, và tổng của mọi tổ tiên treap của token ({d} nút) tăng thêm {x}.',
		done: 'Xong. Kết quả: {answers}. Tổng cộng {splits} lần tách và {merges} lần ghép; độ sâu treap {depth}.',
	},
};

export const errors: Messages = {
	en: {
		n: 'n: one integer from 1 to 7.',
		edges: 'Edges: "u-v" pairs that form a forest on 1..n (no cycle, no repeated vertex pair).',
		ops: 'Operations: 1 to 5 of "q4-2" (subtree sum, (4, 2) an edge), "c2-4" (cut), "l5-3" (link), "a3+7" (add 0 to 99), "r5" (reroot), vertices 1..n.',
	},
	vi: {
		n: 'n: một số nguyên từ 1 đến 7.',
		edges: 'Cạnh: các cặp "u-v" tạo thành một rừng trên 1..n (không chu trình, không lặp cặp đỉnh).',
		ops: 'Thao tác: 1 đến 5 mục "q4-2" (tổng cây con, (4, 2) là một cạnh), "c2-4" (cắt), "l5-3" (nối), "a3+7" (cộng 0 đến 99), "r5" (đổi gốc), đỉnh 1..n.',
	},
};

export const opText = (o: EttOp) => (o.k === 'a' ? `a${o.u}+${o.v}` : o.k === 'r' ? `r${o.u}` : `${o.k}${o.u}-${o.v}`);

function mulberry(seed: number) {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return (t ^ (t >>> 14)) >>> 0;
	};
}

/** The template's state; every method follows the template line by line. */
export class Ett {
	n: number;
	L: number[] = [];
	R: number[] = [];
	P: number[] = [];
	sz: number[] = [];
	pri: number[] = [];
	val: number[] = [];
	sum: number[] = [];
	free: number[] = [];
	arc = new Map<string, number>();
	/** token -> [u, v]; vertex tokens are [u, u] */
	meaning: [number, number][] = [];
	splits = 0;
	merges = 0;
	rng: () => number;
	constructor(n: number, seed = 1) {
		this.n = n;
		this.rng = mulberry(seed);
		for (let x = 0; x <= n; x += 1) this.newToken(x, x);
		this.sz[0] = 0;
	}
	newToken(u: number, v: number) {
		let x: number;
		if (this.free.length) x = this.free.pop()!;
		else (x = this.L.length), this.L.push(0), this.R.push(0), this.P.push(0), this.sz.push(1), this.pri.push(0), this.val.push(0), this.sum.push(0), this.meaning.push([0, 0]);
		this.L[x] = this.R[x] = this.P[x] = 0;
		this.sz[x] = 1;
		this.pri[x] = this.rng();
		this.val[x] = this.sum[x] = 0;
		this.meaning[x] = [u, v];
		return x;
	}
	pull(x: number) {
		this.sz[x] = 1 + this.sz[this.L[x]] + this.sz[this.R[x]];
		this.sum[x] = this.val[x] + this.sum[this.L[x]] + this.sum[this.R[x]];
	}
	/** split as in the template; only top-level calls are counted */
	split(t: number, k: number): [number, number] {
		this.splits += 1;
		return this.splitRec(t, k);
	}
	private splitRec(t: number, k: number): [number, number] {
		if (!t) return [0, 0];
		if (this.sz[this.L[t]] >= k) {
			const [a, b] = this.splitRec(this.L[t], k);
			this.L[t] = b;
			if (b) this.P[b] = t;
			this.pull(t), (this.P[t] = 0);
			return [a, t];
		}
		const [a, b] = this.splitRec(this.R[t], k - this.sz[this.L[t]] - 1);
		this.R[t] = a;
		if (a) this.P[a] = t;
		this.pull(t), (this.P[t] = 0);
		return [t, b];
	}
	merge(a: number, b: number): number {
		this.merges += 1;
		return this.mergeIn(a, b);
	}
	private mergeIn(a: number, b: number): number {
		if (!a || !b) {
			const r = a || b;
			if (r) this.P[r] = 0;
			return r;
		}
		if (this.pri[a] > this.pri[b]) {
			this.R[a] = this.mergeIn(this.R[a], b);
			this.P[this.R[a]] = a;
			this.pull(a);
			return a;
		}
		this.L[b] = this.mergeIn(a, this.L[b]);
		this.P[this.L[b]] = b;
		this.pull(b);
		return b;
	}
	root(x: number) {
		while (this.P[x]) x = this.P[x];
		return x;
	}
	index(x: number) {
		let k = this.sz[this.L[x]];
		for (; this.P[x]; x = this.P[x]) if (this.R[this.P[x]] === x) k += this.sz[this.L[this.P[x]]] + 1;
		return k;
	}
	before(x: number) {
		let s = this.sum[this.L[x]];
		for (; this.P[x]; x = this.P[x]) if (this.R[this.P[x]] === x) s += this.sum[this.L[this.P[x]]] + this.val[this.P[x]];
		return s;
	}
	depthOf(x: number) {
		let d = 0;
		for (; this.P[x]; x = this.P[x]) d += 1;
		return d;
	}
	reroot(u: number) {
		const [a, b] = this.split(this.root(u), this.index(u));
		this.merge(b, a);
	}
	connected(u: number, v: number) {
		return this.root(u) === this.root(v);
	}
	key(u: number, v: number) {
		return `${u}>${v}`;
	}
	link(u: number, v: number) {
		if (this.connected(u, v)) return false;
		this.reroot(u), this.reroot(v);
		this.linkJoin(u, v);
		return true;
	}
	linkJoin(u: number, v: number) {
		const uv = this.newToken(u, v);
		const vu = this.newToken(v, u);
		this.arc.set(this.key(u, v), uv), this.arc.set(this.key(v, u), vu);
		this.merge(this.merge(this.root(u), uv), this.merge(this.root(v), vu));
	}
	cut(u: number, v: number) {
		const a0 = this.arc.get(this.key(u, v));
		if (a0 === undefined) return false;
		let a = a0;
		let b = this.arc.get(this.key(v, u))!;
		let i = this.index(a);
		let j = this.index(b);
		if (i > j) [a, b, i, j] = [b, a, j, i];
		const [x, rest] = this.split(this.root(a), i);
		const [mid, z] = this.split(rest, j - i + 1);
		const [a1, yb] = this.split(mid, 1);
		const [, b1] = this.split(yb, j - i - 1);
		this.merge(x, z);
		this.free.push(a1, b1);
		this.arc.delete(this.key(u, v)), this.arc.delete(this.key(v, u));
		return true;
	}
	add(u: number, x: number) {
		this.val[u] += x;
		for (let y = u; y; y = this.P[y]) this.sum[y] += x;
	}
	subtreeSum(v: number, p: number) {
		const a = this.arc.get(this.key(p, v))!;
		const b = this.arc.get(this.key(v, p))!;
		const between = this.before(b) - this.before(a);
		return this.index(a) < this.index(b) ? between : this.sum[this.root(a)] + between;
	}
	/** the tour of the treap with root r, in order */
	tour(r: number): number[] {
		const out: number[] = [];
		const st: number[] = [];
		for (let x = r; x || st.length; ) {
			if (x) st.push(x), (x = this.L[x]);
			else (x = st.pop()!), out.push(x), (x = this.R[x]);
		}
		return out;
	}
	/** treap roots of all tours, ordered by the smallest vertex in each */
	roots(): number[] {
		const seen = new Set<number>();
		const out: number[] = [];
		for (let u = 1; u <= this.n; u += 1) {
			const r = this.root(u);
			if (!seen.has(r)) seen.add(r), out.push(r);
		}
		return out;
	}
	maxDepth() {
		let d = 0;
		for (let x = 1; x < this.L.length; x += 1) if (!this.free.includes(x)) d = Math.max(d, this.depthOf(x));
		return d;
	}
	/** parent of each vertex in the tree read from the tours (root = the first token's vertex) */
	parents(): number[] {
		const par = new Array<number>(this.n + 1).fill(0);
		for (const r of this.roots()) {
			const order = this.tour(r);
			const seen = new Set<number>([this.meaning[order[0]][0]]);
			for (const x of order) {
				const [a, c] = this.meaning[x];
				if (a !== c && !seen.has(c)) seen.add(c), (par[c] = a);
			}
		}
		return par;
	}
	label(x: number) {
		const [a, c] = this.meaning[x];
		return a === c ? String(a) : `${a}→${c}`;
	}
}

export function* ettSteps(input: EttInput, lang: Lang): Generator<Step<EttFrame>> {
	const t = T_[lang];
	const n = input.n;
	const s = new Ett(n);
	for (let v = 1; v <= n; v += 1) s.add(v, input.vals[v - 1] ?? v);
	for (const [a, b] of input.edges) s.link(a, b);
	s.splits = s.merges = 0;
	const answers: (number | boolean)[] = [];
	const legend = (['active', 'visited', 'done', 'candidate', 'bad'] as const).map((m) => ({ mark: m as Mark, label: t.L[m] }));

	interface Marks {
		vert?: Record<number, Mark>;
		tok?: Map<number, Mark>;
		edges?: Map<string, Mark>;
		brackets?: Map<number, { tok: [number, number]; label?: string; mark?: Mark }[]>;
	}
	const frame = (m: Marks = {}): EttFrame => {
		const par = s.parents();
		const pos = layoutTree(Array.from({ length: n }, (_, i) => ({ id: i + 1, parent: par[i + 1] || null })));
		let maxX = 0;
		let maxD = 0;
		for (const p of pos.values()) (maxX = Math.max(maxX, p.x)), (maxD = Math.max(maxD, p.depth));
		const nodes: BNode[] = [];
		const edges: BEdge[] = [];
		for (let v = 1; v <= n; v += 1) {
			const p = pos.get(v)!;
			nodes.push({ id: `v${v}`, label: String(v), x: maxX ? p.x / maxX : 0.5, y: maxD ? p.depth / maxD : 0, sub: String(s.val[v]), mark: m.vert?.[v] });
			if (par[v]) edges.push({ from: `v${par[v]}`, to: `v${v}`, mark: m.edges?.get(`${Math.min(v, par[v])}-${Math.max(v, par[v])}`) });
		}
		const strips: Strip[] = s.roots().map((r, k, all) => {
			const order = s.tour(r);
			const marks: Record<number, Mark | undefined> = {};
			order.forEach((x, i) => {
				const mk = m.tok?.get(x);
				if (mk) marks[i] = mk;
				else if (s.meaning[x][0] !== s.meaning[x][1]) marks[i] = undefined;
			});
			const brackets = (m.brackets?.get(r) ?? []).map((b) => ({ from: order.indexOf(b.tok[0]), to: order.indexOf(b.tok[1]), label: b.label, mark: b.mark }));
			const vs = order.map((x) => s.meaning[x][0]).filter((x, i) => s.meaning[order[i]][1] === x);
			return {
				title: t.tour.replace('{v}', [...new Set(vs)].sort((a, b) => a - b).join(', ')),
				values: order.map((x) => s.label(x)),
				subs: order.map((x) => (s.meaning[x][0] === s.meaning[x][1] ? String(s.val[x]) : '')),
				marks,
				brackets,
				caption: k === all.length - 1 ? t.tourNote : undefined,
			};
		});
		return {
			tree: { nodes, edges, height: 30 + (maxD + 1) * 56, depth: maxD + 1 },
			treeTitle: t.rep,
			treeCaption: t.repNote,
			strips,
			stats: [
				{ label: t.splits, value: s.splits },
				{ label: t.merges, value: s.merges },
				{ label: t.depth, value: s.maxDepth() },
				{ label: t.ans, value: answers.length ? answers.join(' ') : '–' },
			],
			legend,
		};
	};
	const ek = (a: number, b: number) => `${Math.min(a, b)}-${Math.max(a, b)}`;

	function* reroot(x: number): Generator<Step<EttFrame>> {
		const k = s.index(x);
		const r = s.root(x);
		const order = s.tour(r);
		const left = new Map<number, Mark>();
		order.forEach((y, i) => i < k && left.set(y, 'candidate'));
		left.set(x, 'active');
		const before = frame({ vert: { [x]: 'active' }, tok: left });
		s.reroot(x);
		const after = frame({ vert: { [x]: 'active' }, tok: left });
		yield { state: k ? after : before, line: L.reroot, msg: 'reroot', args: { x, k } };
	}

	yield { state: frame(), msg: 'start', args: { ops: input.ops.map(opText).join(' ') } };
	for (const op of input.ops) {
		const { u, v } = op;
		if (op.k === 'q') {
			const a = s.arc.get(s.key(v, u))!;
			const b = s.arc.get(s.key(u, v))!;
			const i = s.index(a);
			const j = s.index(b);
			const r = s.root(a);
			yield { state: frame({ vert: { [u]: 'active', [v]: 'active' }, tok: new Map([[a, 'visited'], [b, 'visited']]), edges: new Map([[ek(u, v), 'visited']]) }), msg: 'opQuery', args: { v: u, p: v, i, j } };
			const sa = s.before(a);
			const sb = s.before(b);
			const ans = s.subtreeSum(u, v);
			answers.push(ans);
			const order = s.tour(r);
			const tok = new Map<number, Mark>([[a, 'visited'], [b, 'visited']]);
			const vert: Record<number, Mark> = {};
			order.forEach((x, k) => {
				const inside = i < j ? k > i && k < j : k > i || k < j;
				if (inside && s.meaning[x][0] === s.meaning[x][1]) tok.set(x, 'done'), (vert[s.meaning[x][0]] = 'done');
			});
			const brackets = new Map([[r, i < j ? [{ tok: [a, b] as [number, number], label: String(ans), mark: 'done' as Mark }] : [{ tok: [b, a] as [number, number], label: lang === 'vi' ? 'phía kia' : 'other side', mark: 'candidate' as Mark }]]]);
			yield {
				state: frame({ vert, tok, edges: new Map([[ek(u, v), 'visited']]), brackets }),
				line: i < j ? L.between : L.answer,
				msg: i < j ? 'between' : 'wrap',
				args: { v: u, p: v, sa, sb, s: ans, t: s.sum[r] },
			};
		} else if (op.k === 'a') {
			const d = s.depthOf(u);
			s.add(u, v);
			yield { state: frame({ vert: { [u]: 'done' }, tok: new Map([[u, 'done']]) }), line: L.add, msg: 'added', args: { u, x: v, d } };
		} else if (op.k === 'r') {
			yield* reroot(u);
		} else if (op.k === 'c') {
			yield { state: frame({ vert: { [u]: 'active', [v]: 'active' }, edges: new Map([[ek(u, v), 'visited']]) }), line: L.cutFind, msg: 'opCut', args: { u, v } };
			const a0 = s.arc.get(s.key(u, v));
			if (a0 === undefined) {
				answers.push(false);
				yield { state: frame({ vert: { [u]: 'bad', [v]: 'bad' } }), line: L.cutFind, msg: 'cutNo', args: { u, v } };
				continue;
			}
			let a = a0;
			let b = s.arc.get(s.key(v, u))!;
			let i = s.index(a);
			let j = s.index(b);
			if (i > j) [a, b, i, j] = [b, a, j, i];
			const r = s.root(a);
			const order = s.tour(r);
			const tok = new Map<number, Mark>([[a, 'bad'], [b, 'bad']]);
			order.forEach((x, k) => k < i || k > j ? tok.set(x, 'candidate') : k > i && k < j ? tok.set(x, 'active') : null);
			const br: { tok: [number, number]; label?: string; mark?: Mark }[] = [];
			if (j - i > 1) br.push({ tok: [order[i + 1], order[j - 1]], label: 'y', mark: 'active' });
			yield { state: frame({ vert: { [u]: 'active', [v]: 'active' }, tok, edges: new Map([[ek(u, v), 'bad']]), brackets: new Map([[r, br]]) }), line: L.cutSplit, msg: 'cutSplit', args: { u, v, i, j } };
			s.cut(u, v);
			answers.push(true);
			yield { state: frame({ vert: { [u]: 'done', [v]: 'done' }, tok }), line: L.cutMerge, msg: 'cutDone', args: { u, v } };
		} else {
			yield { state: frame({ vert: { [u]: 'active', [v]: 'active' } }), line: L.linkCheck, msg: 'opLink', args: { u, v } };
			if (s.connected(u, v)) {
				answers.push(false);
				yield { state: frame({ vert: { [u]: 'bad', [v]: 'bad' } }), line: L.linkCheck, msg: 'linkNo', args: { u, v } };
				continue;
			}
			yield* reroot(u);
			yield* reroot(v);
			s.linkJoin(u, v);
			answers.push(true);
			const uv = s.arc.get(s.key(u, v))!;
			const vu = s.arc.get(s.key(v, u))!;
			yield {
				state: frame({ vert: { [u]: 'done', [v]: 'done' }, tok: new Map([[uv, 'visited'], [vu, 'visited']]), edges: new Map([[ek(u, v), 'visited']]) }),
				line: L.linkMerge,
				msg: 'linkDone',
				args: { u, v, len: s.sz[s.root(u)] },
			};
		}
	}
	const last = frame();
	last.result = { answers, splits: s.splits, merges: s.merges, depth: s.maxDepth(), tours: s.roots().map((r) => s.tour(r).map((x) => s.label(x))) };
	const fmt = (a: number | boolean) => (typeof a === 'number' ? String(a) : a ? 'true' : 'false');
	yield { state: last, msg: 'done', args: { answers: answers.length ? answers.map(fmt).join(' ') : '–', splits: s.splits, merges: s.merges, depth: s.maxDepth() } };
}

/** The worked example: values 1..6 on the tree 1-2, 2-3, 2-4, 4-5, 1-6. */
export const EXAMPLE: EttInput = {
	n: 6,
	edges: [
		[1, 2],
		[2, 3],
		[2, 4],
		[4, 5],
		[1, 6],
	],
	vals: [1, 2, 3, 4, 5, 6],
	ops: [
		{ k: 'q', u: 4, v: 2 },
		{ k: 'q', u: 2, v: 4 },
		{ k: 'c', u: 2, v: 4 },
		{ k: 'l', u: 5, v: 3 },
		{ k: 'q', u: 5, v: 3 },
	],
};

export function parseEdges(raw: string, n: number): [number, number][] | null {
	const tokens = raw.replace(/[–−]/g, '-').split(/[\s,;]+/).filter(Boolean);
	const out: [number, number][] = [];
	const seen = new Set<string>();
	for (const tok of tokens) {
		const m = /^(\d)-(\d)$/.exec(tok);
		if (!m) return null;
		const a = Number(m[1]);
		const b = Number(m[2]);
		if (a < 1 || b < 1 || a > n || b > n || a === b) return null;
		const key = `${Math.min(a, b)}-${Math.max(a, b)}`;
		if (seen.has(key)) return null;
		seen.add(key);
		out.push([a, b]);
	}
	// a forest: union-find
	const f = Array.from({ length: n + 1 }, (_, i) => i);
	const find = (x: number): number => (f[x] === x ? x : (f[x] = find(f[x])));
	for (const [a, b] of out) {
		const ra = find(a);
		const rb = find(b);
		if (ra === rb) return null;
		f[ra] = rb;
	}
	return out;
}

export function parseOps(raw: string, n: number): EttOp[] | null {
	const tokens = raw.replace(/[–−]/g, '-').split(/[\s,;]+/).filter(Boolean);
	if (tokens.length < 1 || tokens.length > 5) return null;
	const ops: EttOp[] = [];
	for (const tok of tokens) {
		let m = /^([qcl])(\d)-(\d)$/.exec(tok);
		if (m) {
			const u = Number(m[2]);
			const v = Number(m[3]);
			if (u < 1 || v < 1 || u > n || v > n) return null;
			ops.push({ k: m[1] as 'q' | 'c' | 'l', u, v });
			continue;
		}
		m = /^a(\d)\+(\d{1,2})$/.exec(tok);
		if (m) {
			const u = Number(m[1]);
			if (u < 1 || u > n) return null;
			ops.push({ k: 'a', u, v: Number(m[2]) });
			continue;
		}
		m = /^r(\d)$/.exec(tok);
		if (m) {
			const u = Number(m[1]);
			if (u < 1 || u > n) return null;
			ops.push({ k: 'r', u, v: 0 });
			continue;
		}
		return null;
	}
	return ops;
}

/** subtree sums only on existing edges: simulate the forest */
export function opsValid(n: number, edges: [number, number][], ops: EttOp[]): boolean {
	const key = (a: number, b: number) => `${Math.min(a, b)}-${Math.max(a, b)}`;
	const adj = new Set(edges.map(([a, b]) => key(a, b)));
	const conn = (a: number, b: number) => {
		const seen = new Set([a]);
		const q = [a];
		for (let i = 0; i < q.length; i += 1)
			for (const e of adj) {
				const [x, y] = e.split('-').map(Number);
				const o = x === q[i] ? y : y === q[i] ? x : 0;
				if (o && !seen.has(o)) seen.add(o), q.push(o);
			}
		return seen.has(b);
	};
	for (const o of ops) {
		if (o.k === 'q' && !adj.has(key(o.u, o.v))) return false;
		if (o.k === 'c') adj.delete(key(o.u, o.v));
		if (o.k === 'l' && o.u !== o.v && !conn(o.u, o.v)) adj.add(key(o.u, o.v));
	}
	return true;
}

export const ettDemo: EngineDemo<EttInput, EttFrame> = {
	id: 'ett',
	code: CODE,
	messages,
	errors,
	fields: [
		{ key: 'n', label: { en: 'n', vi: 'n' }, hint: { en: '1 to 7', vi: '1 đến 7' }, size: 'narrow' },
		{ key: 'edges', label: { en: 'edges', vi: 'cạnh' }, hint: { en: '"u-v", a forest, linked in this order', vi: '"u-v", một rừng, nối theo thứ tự này' } },
		{ key: 'ops', label: { en: 'operations', vi: 'thao tác' }, hint: { en: '"q4-2" subtree sum, "c2-4" cut, "l5-3" link, "a3+7" add, "r5" reroot; up to 5', vi: '"q4-2" tổng cây con, "c2-4" cắt, "l5-3" nối, "a3+7" cộng, "r5" đổi gốc; tối đa 5' } },
	],
	example: EXAMPLE,
	random(rnd) {
		for (;;) {
			const n = randInt(rnd, 3, 6);
			const edges: [number, number][] = [];
			for (let v = 2; v <= n; v += 1) edges.push([randInt(rnd, 1, v - 1), v]);
			const ops: EttOp[] = [];
			const k = randInt(rnd, 2, 4);
			for (let i = 0; i < k; i += 1) {
				const r = rnd();
				const [a, b] = edges[randInt(rnd, 0, edges.length - 1)];
				if (r < 0.45) ops.push(rnd() < 0.5 ? { k: 'q', u: a, v: b } : { k: 'q', u: b, v: a });
				else if (r < 0.65) ops.push({ k: 'c', u: a, v: b });
				else if (r < 0.85) ops.push({ k: 'l', u: randInt(rnd, 1, n), v: randInt(rnd, 1, n) });
				else ops.push({ k: 'a', u: randInt(rnd, 1, n), v: randInt(rnd, 0, 9) });
			}
			if (opsValid(n, edges, ops)) return { n, edges, vals: Array.from({ length: n }, (_, i) => i + 1), ops };
		}
	},
	format: (input) => ({ n: String(input.n), edges: input.edges.map(([a, b]) => `${a}-${b}`).join(' '), ops: input.ops.map(opText).join(' ') }),
	parse(raw): ParseResult<EttInput> {
		const s = (raw.n ?? '').trim();
		if (!/^\d$/.test(s) || Number(s) < 1 || Number(s) > 7) return { ok: false, error: 'n' };
		const n = Number(s);
		const edges = parseEdges(raw.edges ?? '', n);
		if (!edges) return { ok: false, error: 'edges' };
		const ops = parseOps(raw.ops ?? '', n);
		if (!ops) return { ok: false, error: 'ops' };
		if (!opsValid(n, edges, ops)) return { ok: false, error: 'ops' };
		return { ok: true, value: { n, edges, vals: Array.from({ length: n }, (_, i) => i + 1), ops } };
	},
	run: ettSteps,
};

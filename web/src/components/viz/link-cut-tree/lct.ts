/**
 * Model of the Link-Cut Tree page: templates/graphs/link-cut-tree.cpp step by step (same arrays, same
 * eager flip convention: flip(x) swaps x's children at once and marks rev[x] for the grandchildren). The input
 * is a tree on 1..n built the template's O(n) way (par[v] = parent, root 1, every vertex its own preferred path)
 * and a list of operations: "s4-6" path_sum(4, 6), "c2-5" cut(2, 5), "l5-4" link(5, 4), "a3+7" add(3, 7).
 * One step per splay, per preferred-child switch, per flip, per check and per answer. Each frame draws the
 * represented tree (preferred edges solid and blue, the others dashed) and the splay trees with their
 * path-parent pointers, both read back from the arrays.
 */
import template from '../../../../../templates/graphs/link-cut-tree.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { layoutTree } from '../kit/layout';
import { extractBlock, lineTable, randInt, type EngineDemo, type ParseResult, type Stat } from '../kit/stepper/demo';
import { drawForest, type BEdge, type BNode, type BTree } from '../balanced-bsts/bst-draw';

export const CODE = [
	extractBlock(template, 'int access(int x)'),
	extractBlock(template, 'void make_root(int x)'),
	extractBlock(template, 'int find_root(int x)'),
	extractBlock(template, 'bool link(int u, int v)'),
	extractBlock(template, 'bool cut(int u, int v)'),
	extractBlock(template, 'void add(int u, long long x)'),
	extractBlock(template, 'long long path_sum(int u, int v)'),
].join('\n');

export const L = lineTable(CODE, {
	splay: 'splay(y);',
	sw: 'ch[y][1] = last;',
	splayX: ['int access(int x)', 'splay(x);'],
	flip: 'void make_root(int x) { access(x), flip(x); }',
	walk: 'for (; ch[x][0]; x = ch[x][0]) push(x);',
	rootSplay: ['for (; ch[x][0]; x = ch[x][0]) push(x);', 'splay(x);'],
	linkCheck: 'if (find_root(v) == u) return false;',
	linkSplay: 'splay(v);',
	linkSet: 'par[u] = v;',
	cutCheck: 'if (ch[v][0] != u || ch[u][1]) return false;',
	cutSet: 'ch[v][0] = par[u] = 0;',
	add: 'void add(int u, long long x)',
	answer: 'return sum[v];',
});

/** one operation: k = 's' path sum, 'c' cut, 'l' link, 'a' add (v = the amount) */
export interface LctOp {
	k: 's' | 'c' | 'l' | 'a';
	u: number;
	v: number;
}
export interface LctInput {
	n: number;
	/** par[v] for v = 2..n (0 = no parent): the starting forest, rooted at its smallest vertices */
	par: number[];
	vals: number[];
	ops: LctOp[];
}

export interface Panel {
	title: string;
	/** Legend text under the drawing (wraps, unlike an SVG title). */
	caption: string;
	tree: BTree;
}
export interface LctFrame {
	panels: Panel[];
	stats: Stat[];
	legend: { mark: Mark; label: string }[];
	result?: { answers: (number | boolean)[]; rotations: number; switches: number; splays: number; edges: [number, number][] };
}

const T_ = {
	en: {
		rep: 'Represented tree (root at the top)',
		repNote: 'solid blue = preferred edge, dashed = other edge; under a vertex its value',
		aux: 'Splay trees (in-order = top to bottom of the path)',
		auxNote: 'under a node the sum of its splay subtree, ↺ = rev; dashed arrow = path-parent',
		rot: 'rotations',
		sw: 'preferred-child switches',
		ans: 'answers',
		L: { active: 'the node being worked on', visited: 'preferred edge / the path being built', done: 'answer path', candidate: 'path-parent pointer', bad: 'check failed', muted: 'other edge' },
	},
	vi: {
		rep: 'Cây được biểu diễn (gốc ở trên)',
		repNote: 'nét liền xanh = cạnh ưu tiên, nét đứt = cạnh khác; dưới mỗi đỉnh là giá trị',
		aux: 'Các cây splay (thứ tự giữa = từ trên xuống dưới của đường đi)',
		auxNote: 'dưới mỗi nút là tổng cây con splay, ↺ = rev; mũi tên đứt = con trỏ cha-đường',
		rot: 'số phép quay',
		sw: 'số lần đổi con ưu tiên',
		ans: 'kết quả',
		L: { active: 'nút đang xử lý', visited: 'cạnh ưu tiên / đường đang dựng', done: 'đường của kết quả', candidate: 'con trỏ cha-đường', bad: 'kiểm tra thất bại', muted: 'cạnh khác' },
	},
} as const;

export const messages: Messages = {
	en: {
		start: 'The tree is built with par[v] = parent (root {root}): every vertex is its own preferred path and every edge is a path-parent pointer. Operations: {ops}.',
		opSum: 'path_sum({u}, {v}): make_root({u}), then access({v}); the answer is sum[{v}].',
		opCut: 'cut({u}, {v}): make_root({u}), access({v}), then check that the path {u}..{v} is exactly the edge.',
		opLink: 'link({u}, {v}): make_root({u}), check with find_root({v}) that {v} is in another tree, then hang {u} below {v}.',
		opAdd: 'add({u}, {v}): access({u}) brings {u} to the top of the root splay tree, so only its own sum changes.',
		access: 'access({x}): splay {x}, cut off what is below it, and climb the path-parent pointers to the root.',
		splay: 'splay({y}): {rot} rotation(s); {y} is now the top of its splay tree, which holds the path {path}.',
		swNone: 'ch[{y}][1] = 0: nothing below {y} stays on its path; the lower part {old} becomes its own path (its path-parent is {y}).',
		swJoin: 'ch[{y}][1] = {last}: the path of {last} joins below {y}; the old lower part {old} splits off (path-parent {y}).',
		swJoinEmpty: 'ch[{y}][1] = {last}: the path of {last} joins below {y}, which had nothing below it on its path.',
		swSame: 'ch[{y}][1] = 0: {y} already ends its path.',
		accessDone: 'access({x}) done: the path {path} from the root to {x} is one splay tree with {x} at its top ({sw} switch(es)).',
		flip: 'flip({x}): the splay tree of {x} holds the whole path {path}; reversing it makes {x} the root of the represented tree.',
		walk: 'find_root: from {x} go left in the splay tree (towards the top of the path): {walk}.',
		found: 'find_root = {r}; splay({r}) pays for the walk.',
		linkNo: 'find_root({v}) = {u}: {u} and {v} are already in one tree, so link returns false and nothing changes.',
		linkOk: 'par[{u}] = {v}: {u} (the root of its tree, top of its splay tree) gets the path-parent pointer {v}. The trees are joined.',
		cutNo: 'The path {u}..{v} is {path}: not a single edge, so cut returns false and nothing changes.',
		cutOk: 'ch[{v}][0] = {u} and {u} has no right child: the path is exactly {u}, {v}. Detach {u}: two trees.',
		added: 'val[{u}] += {x}, pull({u}): sum[{u}] = {s}.',
		answer: 'sum[{v}] = {s}: the sum of the values on the path {path}.',
		done: 'Done. Answers: {answers}. {rot} rotations and {sw} preferred-child switches in total.',
	},
	vi: {
		start: 'Cây được dựng bằng par[v] = cha (gốc {root}): mỗi đỉnh là một đường ưu tiên riêng và mỗi cạnh là một con trỏ cha-đường. Các thao tác: {ops}.',
		opSum: 'path_sum({u}, {v}): make_root({u}), rồi access({v}); kết quả là sum[{v}].',
		opCut: 'cut({u}, {v}): make_root({u}), access({v}), rồi kiểm tra đường {u}..{v} đúng là một cạnh.',
		opLink: 'link({u}, {v}): make_root({u}), dùng find_root({v}) kiểm tra {v} ở cây khác, rồi treo {u} dưới {v}.',
		opAdd: 'add({u}, {v}): access({u}) đưa {u} lên đỉnh cây splay gốc, nên chỉ tổng của chính nó thay đổi.',
		access: 'access({x}): splay {x}, cắt phần phía dưới nó, rồi leo theo các con trỏ cha-đường lên gốc.',
		splay: 'splay({y}): {rot} phép quay; {y} giờ là đỉnh cây splay của nó, cây này chứa đường {path}.',
		swNone: 'ch[{y}][1] = 0: không còn gì dưới {y} trên đường của nó; phần dưới {old} thành một đường riêng (cha-đường là {y}).',
		swJoin: 'ch[{y}][1] = {last}: đường của {last} nối vào dưới {y}; phần dưới cũ {old} tách ra (cha-đường {y}).',
		swJoinEmpty: 'ch[{y}][1] = {last}: đường của {last} nối vào dưới {y}, trước đó dưới {y} không có gì trên đường.',
		swSame: 'ch[{y}][1] = 0: {y} vốn đã là cuối đường của nó.',
		accessDone: 'access({x}) xong: đường {path} từ gốc đến {x} là một cây splay với {x} ở đỉnh ({sw} lần đổi).',
		flip: 'flip({x}): cây splay của {x} chứa cả đường {path}; đảo ngược nó làm {x} thành gốc của cây được biểu diễn.',
		walk: 'find_root: từ {x} đi sang trái trong cây splay (về phía đầu đường): {walk}.',
		found: 'find_root = {r}; splay({r}) trả chi phí cho lần đi xuống.',
		linkNo: 'find_root({v}) = {u}: {u} và {v} đã cùng một cây, nên link trả về false và không có gì thay đổi.',
		linkOk: 'par[{u}] = {v}: {u} (gốc cây của nó, đỉnh cây splay của nó) nhận con trỏ cha-đường {v}. Hai cây được nối.',
		cutNo: 'Đường {u}..{v} là {path}: không phải một cạnh, nên cut trả về false và không có gì thay đổi.',
		cutOk: 'ch[{v}][0] = {u} và {u} không có con phải: đường đúng là {u}, {v}. Tách {u}: thành hai cây.',
		added: 'val[{u}] += {x}, pull({u}): sum[{u}] = {s}.',
		answer: 'sum[{v}] = {s}: tổng các giá trị trên đường {path}.',
		done: 'Xong. Kết quả: {answers}. Tổng cộng {rot} phép quay và {sw} lần đổi con ưu tiên.',
	},
};

export const errors: Messages = {
	en: {
		n: 'n: one integer from 1 to 9.',
		edges: 'Edges: "u-v" pairs that form a forest on 1..n (no cycle, no repeated vertex pair).',
		ops: 'Operations: 1 to 5 of "s4-6" (path sum, same tree), "c2-5" (cut), "l5-4" (link), "a3+7" (add 0 to 99), vertices 1..n.',
	},
	vi: {
		n: 'n: một số nguyên từ 1 đến 9.',
		edges: 'Cạnh: các cặp "u-v" tạo thành một rừng trên 1..n (không chu trình, không lặp cặp đỉnh).',
		ops: 'Thao tác: 1 đến 5 mục "s4-6" (tổng đường, cùng một cây), "c2-5" (cắt), "l5-4" (nối), "a3+7" (cộng 0 đến 99), đỉnh 1..n.',
	},
};

export const opText = (o: LctOp) => (o.k === 'a' ? `a${o.u}+${o.v}` : `${o.k}${o.u}-${o.v}`);

/** rooted parents of a forest given by edges: BFS from the smallest vertex of each component */
export function rootForest(n: number, edges: [number, number][]): number[] | null {
	const adj: number[][] = Array.from({ length: n + 1 }, () => []);
	for (const [a, b] of edges) adj[a].push(b), adj[b].push(a);
	const par = new Array<number>(n + 1).fill(-1);
	for (let r = 1; r <= n; r += 1) {
		if (par[r] !== -1) continue;
		par[r] = 0;
		const q = [r];
		for (let i = 0; i < q.length; i += 1)
			for (const y of adj[q[i]].sort((a, b) => a - b)) {
				if (y === par[q[i]]) continue;
				if (par[y] !== -1) return null;
				par[y] = q[i];
				q.push(y);
			}
	}
	return par;
}

/** The state of the template plus counters; every method follows the template line by line. */
export class Lct {
	ch: [number, number][];
	par: number[];
	rev: boolean[];
	val: number[];
	sum: number[];
	rotations = 0;
	switches = 0;
	splays = 0;
	constructor(n: number) {
		this.ch = Array.from({ length: n + 1 }, () => [0, 0] as [number, number]);
		this.par = new Array<number>(n + 1).fill(0);
		this.rev = new Array<boolean>(n + 1).fill(false);
		this.val = new Array<number>(n + 1).fill(0);
		this.sum = new Array<number>(n + 1).fill(0);
	}
	get n() {
		return this.par.length - 1;
	}
	isRoot(x: number) {
		const p = this.par[x];
		return this.ch[p][0] !== x && this.ch[p][1] !== x;
	}
	pull(x: number) {
		this.sum[x] = this.sum[this.ch[x][0]] + this.val[x] + this.sum[this.ch[x][1]];
	}
	flip(x: number) {
		if (!x) return;
		this.ch[x] = [this.ch[x][1], this.ch[x][0]];
		this.rev[x] = !this.rev[x];
	}
	push(x: number) {
		if (this.rev[x]) this.flip(this.ch[x][0]), this.flip(this.ch[x][1]), (this.rev[x] = false);
	}
	rotate(x: number) {
		const p = this.par[x];
		const g = this.par[p];
		const d = this.ch[p][1] === x ? 1 : 0;
		const b = this.ch[x][d ^ 1];
		if (!this.isRoot(p)) this.ch[g][this.ch[g][1] === p ? 1 : 0] = x;
		this.par[x] = g;
		this.ch[x][d ^ 1] = p;
		this.par[p] = x;
		this.ch[p][d] = b;
		if (b) this.par[b] = p;
		this.pull(p), this.pull(x);
		this.rotations += 1;
	}
	/** returns the number of rotations */
	splay(x: number) {
		const before = this.rotations;
		const stk = [x];
		for (let y = x; !this.isRoot(y); y = this.par[y]) stk.push(this.par[y]);
		while (stk.length) this.push(stk.pop()!);
		while (!this.isRoot(x)) {
			const p = this.par[x];
			const g = this.par[p];
			if (!this.isRoot(p)) this.rotate((this.ch[g][1] === p) === (this.ch[p][1] === x) ? p : x);
			this.rotate(x);
		}
		this.splays += 1;
		return this.rotations - before;
	}
	/** the splay tree containing x, in order (flips of ancestors applied), and its top */
	pathOf(x: number): number[] {
		let r = x;
		while (!this.isRoot(r)) r = this.par[r];
		const out: number[] = [];
		const go = (v: number, f: number) => {
			if (!v) return;
			const a = this.ch[v][f];
			const b = this.ch[v][f ^ 1];
			const g = f ^ (this.rev[v] ? 1 : 0);
			go(a, g);
			out.push(v);
			go(b, g);
		};
		go(r, 0);
		return out;
	}
	/** represented parent of every vertex, and whether the edge to it is preferred */
	represented(): { rp: number[]; pref: boolean[] } {
		const n = this.n;
		const rp = new Array<number>(n + 1).fill(0);
		const pref = new Array<boolean>(n + 1).fill(false);
		for (let r = 1; r <= n; r += 1) {
			if (!this.isRoot(r)) continue;
			const order = this.pathOf(r);
			rp[order[0]] = this.par[r];
			for (let i = 1; i < order.length; i += 1) (rp[order[i]] = order[i - 1]), (pref[order[i]] = true);
		}
		return { rp, pref };
	}
	/** the path between u and v in the represented forest (u first), or [] */
	path(u: number, v: number): number[] {
		const { rp } = this.represented();
		const up = (x: number) => {
			const out = [x];
			while (rp[x]) out.push((x = rp[x]));
			return out;
		};
		const a = up(u);
		const b = up(v);
		if (a[a.length - 1] !== b[b.length - 1]) return [];
		const inB = new Set(b);
		const i = a.findIndex((x) => inB.has(x));
		const j = b.indexOf(a[i]);
		return [...a.slice(0, i + 1), ...b.slice(0, j).reverse()];
	}
}

const pathText = (p: number[]) => p.join('–');

export function* lctSteps(input: LctInput, lang: Lang): Generator<Step<LctFrame>> {
	const t = T_[lang];
	const n = input.n;
	const s = new Lct(n);
	for (let v = 1; v <= n; v += 1) (s.val[v] = input.vals[v - 1] ?? v), s.pull(v);
	for (let v = 2; v <= n; v += 1) s.par[v] = input.par[v - 2] ?? 0;
	const answers: (number | boolean)[] = [];
	const legend = (['active', 'visited', 'done', 'candidate', 'bad'] as const).map((m) => ({ mark: m as Mark, label: t.L[m] }));

	const frame = (marks: Record<number, Mark> = {}, pathMark: number[] = [], pathKind: Mark = 'visited'): LctFrame => {
		const { rp, pref } = s.represented();
		const onPath = new Set<string>();
		for (let i = 0; i + 1 < pathMark.length; i += 1) onPath.add(`${Math.min(pathMark[i], pathMark[i + 1])}-${Math.max(pathMark[i], pathMark[i + 1])}`);
		const pos = layoutTree(Array.from({ length: n }, (_, i) => ({ id: i + 1, parent: rp[i + 1] || null })));
		let maxX = 0;
		let maxD = 0;
		for (const p of pos.values()) (maxX = Math.max(maxX, p.x)), (maxD = Math.max(maxD, p.depth));
		const repNodes: BNode[] = [];
		const repEdges: BEdge[] = [];
		for (let v = 1; v <= n; v += 1) {
			const p = pos.get(v)!;
			repNodes.push({ id: `r${v}`, label: String(v), x: maxX ? p.x / maxX : 0.5, y: maxD ? p.depth / maxD : 0, sub: String(s.val[v]), mark: marks[v] });
			if (rp[v]) {
				const key = `${Math.min(v, rp[v])}-${Math.max(v, rp[v])}`;
				repEdges.push({ from: `r${rp[v]}`, to: `r${v}`, mark: onPath.has(key) ? pathKind : pref[v] ? 'visited' : undefined, dashed: !pref[v] });
			}
		}
		const repTree: BTree = { nodes: repNodes, edges: repEdges, height: 30 + (maxD + 1) * 56, depth: maxD + 1 };
		const roots: number[] = [];
		for (let v = 1; v <= n; v += 1) if (s.isRoot(v)) roots.push(v);
		// order the splay trees by the represented layout of their topmost path vertex
		roots.sort((a, b) => pos.get(s.pathOf(a)[0])!.x - pos.get(s.pathOf(b)[0])!.x);
		const aux = drawForest(
			roots.map((r) => ({
				root: r,
				left: (v: number) => s.ch[v][0],
				right: (v: number) => s.ch[v][1],
				label: (v: number) => String(v),
				id: (v: number) => v,
				sub: (v: number) => `${s.sum[v]}${s.rev[v] ? ' ↺' : ''}`,
				mark: (v: number) => marks[v],
				empty: (v: number) => !v,
			})),
			0.8,
			50,
		);
		for (const r of roots) if (s.par[r]) aux.edges.push({ from: r, to: s.par[r], dashed: true, mark: 'candidate' });
		return {
			panels: [
				{ title: t.rep, caption: t.repNote, tree: repTree },
				{ title: t.aux, caption: t.auxNote, tree: aux },
			],
			stats: [
				{ label: t.rot, value: s.rotations },
				{ label: t.sw, value: s.switches },
				{ label: t.ans, value: answers.length ? answers.join(' ') : '–' },
			],
			legend,
		};
	};

	function* access(x: number): Generator<Step<LctFrame>, number> {
		yield { state: frame({ [x]: 'active' }), line: L.splay, msg: 'access', args: { x } };
		let last = 0;
		for (let y = x; y; last = y, y = s.par[y]) {
			const rot = s.splay(y);
			yield { state: frame({ [y]: 'active', ...(last ? { [last]: 'visited' } : {}) }), line: L.splay, msg: 'splay', args: { y, rot, path: pathText(s.pathOf(y)) } };
			const old = s.ch[y][1];
			const oldPath = old ? s.pathOf(y).slice(s.pathOf(y).indexOf(y) + 1) : [];
			s.ch[y][1] = last;
			s.pull(y);
			if (old !== last) s.switches += 1;
			const msg = last ? (old ? 'swJoin' : 'swJoinEmpty') : old ? 'swNone' : 'swSame';
			yield { state: frame({ [y]: 'active' }, s.pathOf(y)), line: L.sw, msg, args: { y, last, old: pathText(oldPath) } };
		}
		s.splay(x);
		yield { state: frame({ [x]: 'active' }, s.pathOf(x)), line: L.splayX, msg: 'accessDone', args: { x, path: pathText(s.pathOf(x)), sw: s.switches } };
		return last;
	}
	function* makeRoot(x: number): Generator<Step<LctFrame>> {
		yield* access(x);
		const p = s.pathOf(x);
		s.flip(x);
		yield { state: frame({ [x]: 'active' }, s.pathOf(x)), line: L.flip, msg: 'flip', args: { x, path: pathText(p) } };
	}
	function* findRoot(x0: number): Generator<Step<LctFrame>, number> {
		yield* access(x0);
		let x = x0;
		const walk = [x];
		for (; s.ch[x][0]; x = s.ch[x][0]) s.push(x), walk.push(s.ch[x][0]);
		yield { state: frame({ [x]: 'active' }, walk), line: L.walk, msg: 'walk', args: { x: x0, walk: walk.join(' → ') } };
		s.splay(x);
		yield { state: frame({ [x]: 'done' }), line: L.rootSplay, msg: 'found', args: { r: x } };
		return x;
	}

	yield { state: frame(), msg: 'start', args: { root: 1, ops: input.ops.map(opText).join(' ') } };
	for (const op of input.ops) {
		const { u, v } = op;
		if (op.k === 's') {
			yield { state: frame({ [u]: 'active', [v]: 'active' }), msg: 'opSum', args: { u, v } };
			yield* makeRoot(u);
			yield* access(v);
			const p = s.pathOf(v);
			answers.push(s.sum[v]);
			yield { state: frame({ [v]: 'done' }, p, 'done'), line: L.answer, msg: 'answer', args: { v, s: s.sum[v], path: pathText(p) } };
		} else if (op.k === 'a') {
			yield { state: frame({ [u]: 'active' }), line: L.add, msg: 'opAdd', args: { u, v } };
			yield* access(u);
			s.val[u] += v;
			s.pull(u);
			yield { state: frame({ [u]: 'done' }), line: L.add, msg: 'added', args: { u, x: v, s: s.sum[u] } };
		} else if (op.k === 'c') {
			yield { state: frame({ [u]: 'active', [v]: 'active' }), msg: 'opCut', args: { u, v } };
			yield* makeRoot(u);
			yield* access(v);
			if (s.ch[v][0] !== u || s.ch[u][1]) {
				answers.push(false);
				const p = s.path(u, v);
				yield { state: frame({ [u]: 'bad', [v]: 'bad' }), line: L.cutCheck, msg: 'cutNo', args: { u, v, path: p.length ? pathText(p) : '∅', left: s.ch[v][0], right: s.ch[u][1] } };
			} else {
				s.ch[v][0] = 0;
				s.par[u] = 0;
				s.pull(v);
				answers.push(true);
				yield { state: frame({ [u]: 'done', [v]: 'done' }), line: L.cutSet, msg: 'cutOk', args: { u, v } };
			}
		} else {
			yield { state: frame({ [u]: 'active', [v]: 'active' }), msg: 'opLink', args: { u, v } };
			yield* makeRoot(u);
			const r = yield* findRoot(v);
			if (r === u) {
				answers.push(false);
				yield { state: frame({ [u]: 'bad', [v]: 'bad' }), line: L.linkCheck, msg: 'linkNo', args: { u, v } };
			} else {
				s.splay(v);
				s.par[u] = v;
				answers.push(true);
				yield { state: frame({ [u]: 'done', [v]: 'done' }), line: L.linkSet, msg: 'linkOk', args: { u, v } };
			}
		}
	}
	const last = frame();
	const { rp } = s.represented();
	const edges: [number, number][] = [];
	for (let v = 1; v <= n; v += 1) if (rp[v]) edges.push([Math.min(v, rp[v]), Math.max(v, rp[v])]);
	last.result = { answers, rotations: s.rotations, switches: s.switches, splays: s.splays, edges: edges.sort((a, b) => a[0] - b[0] || a[1] - b[1]) };
	const fmt = (a: number | boolean) => (typeof a === 'number' ? String(a) : a ? 'true' : 'false');
	yield { state: last, msg: 'done', args: { answers: answers.length ? answers.map(fmt).join(' ') : '–', rot: s.rotations, sw: s.switches } };
}

/** The worked example: values 1..6 on the tree 1-2, 2-3, 3-4, 2-5, 5-6; path sum (4, 6), cut (2, 5), link (5, 4), path sum (1, 6). */
export const EXAMPLE: LctInput = {
	n: 6,
	par: [1, 2, 3, 2, 5],
	vals: [1, 2, 3, 4, 5, 6],
	ops: [
		{ k: 's', u: 4, v: 6 },
		{ k: 'c', u: 2, v: 5 },
		{ k: 'l', u: 5, v: 4 },
		{ k: 's', u: 1, v: 6 },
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
	return out.length <= n - 1 ? out : null;
}

export function parseOps(raw: string, n: number): LctOp[] | null {
	const tokens = raw.replace(/[–−]/g, '-').split(/[\s,;]+/).filter(Boolean);
	if (tokens.length < 1 || tokens.length > 5) return null;
	const ops: LctOp[] = [];
	for (const tok of tokens) {
		let m = /^([scl])(\d)-(\d)$/.exec(tok);
		if (m) {
			const u = Number(m[2]);
			const v = Number(m[3]);
			if (u < 1 || v < 1 || u > n || v > n) return null;
			ops.push({ k: m[1] as 's' | 'c' | 'l', u, v });
			continue;
		}
		m = /^a(\d)\+(\d{1,2})$/.exec(tok);
		if (m) {
			const u = Number(m[1]);
			if (u < 1 || u > n) return null;
			ops.push({ k: 'a', u, v: Number(m[2]) });
			continue;
		}
		return null;
	}
	return ops;
}

/** path sums only between connected vertices: simulate the forest to check */
function opsValid(n: number, par: number[], ops: LctOp[]): boolean {
	const adj = new Set<string>();
	const key = (a: number, b: number) => `${Math.min(a, b)}-${Math.max(a, b)}`;
	for (let v = 2; v <= n; v += 1) if (par[v - 2]) adj.add(key(v, par[v - 2]));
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
		if (o.k === 's' && !conn(o.u, o.v)) return false;
		if (o.k === 'c') adj.delete(key(o.u, o.v));
		if (o.k === 'l' && !conn(o.u, o.v)) adj.add(key(o.u, o.v));
	}
	return true;
}

const parToEdges = (input: LctInput) => input.par.map((p, i) => (p ? `${p}-${i + 2}` : '')).filter(Boolean).join(' ');

export const lctDemo: EngineDemo<LctInput, LctFrame> = {
	id: 'lct',
	code: CODE,
	messages,
	errors,
	fields: [
		{ key: 'n', label: { en: 'n', vi: 'n' }, hint: { en: '1 to 9', vi: '1 đến 9' }, size: 'narrow' },
		{ key: 'edges', label: { en: 'edges', vi: 'cạnh' }, hint: { en: '"u-v", a forest', vi: '"u-v", một rừng' } },
		{ key: 'ops', label: { en: 'operations', vi: 'thao tác' }, hint: { en: '"s4-6" sum, "c2-5" cut, "l5-4" link, "a3+7" add; up to 5', vi: '"s4-6" tổng, "c2-5" cắt, "l5-4" nối, "a3+7" cộng; tối đa 5' } },
	],
	example: EXAMPLE,
	random(rnd) {
		for (;;) {
			const n = randInt(rnd, 4, 8);
			const par = Array.from({ length: n - 1 }, (_, i) => randInt(rnd, 1, i + 1));
			const k = randInt(rnd, 2, 4);
			const ops: LctOp[] = [];
			for (let i = 0; i < k; i += 1) {
				const r = rnd();
				const u = randInt(rnd, 1, n);
				const v = randInt(rnd, 1, n);
				ops.push({ k: r < 0.45 ? 's' : r < 0.65 ? 'c' : r < 0.85 ? 'l' : 'a', u, v: r < 0.85 ? v : randInt(rnd, 0, 9) });
			}
			if (opsValid(n, par, ops)) return { n, par, vals: Array.from({ length: n }, (_, i) => i + 1), ops };
		}
	},
	format: (input) => ({ n: String(input.n), edges: parToEdges(input), ops: input.ops.map(opText).join(' ') }),
	parse(raw): ParseResult<LctInput> {
		const s = (raw.n ?? '').trim();
		if (!/^\d$/.test(s) || Number(s) < 1) return { ok: false, error: 'n' };
		const n = Number(s);
		const edges = parseEdges(raw.edges ?? '', n);
		if (!edges) return { ok: false, error: 'edges' };
		const rooted = rootForest(n, edges);
		if (!rooted) return { ok: false, error: 'edges' };
		const ops = parseOps(raw.ops ?? '', n);
		if (!ops) return { ok: false, error: 'ops' };
		const par = rooted.slice(2);
		if (!opsValid(n, par, ops)) return { ok: false, error: 'ops' };
		return { ok: true, value: { n, par, vals: Array.from({ length: n }, (_, i) => i + 1), ops } };
	},
	run: lctSteps,
};

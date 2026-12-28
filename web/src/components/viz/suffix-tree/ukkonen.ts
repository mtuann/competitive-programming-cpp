/**
 * Model of the Suffix Tree visualizer. It runs the lines of templates/strings/suffix-tree.cpp:
 * Ukkonen's construction (go / split / get_link / extend, one phase per character of text + '{'),
 * then locate(p) for one pattern. A leaf edge is stored as s[l, n) ("open end"); the drawing shows it
 * as s[l, i + 1) during phase i, which is exactly the text the leaf spells so far.
 * Convention: 0-based std::string, terminator '{' (sorted before 'a'), nodes numbered in creation order.
 */
import type { Messages, Step } from '../kit/types';

export const EXAMPLE_TEXT = 'abab';
export const EXAMPLE_PATTERN = 'ba';
export const MAX_TEXT = 12;
export const MAX_PATTERN = 12;
export const TERM = '{';

export interface SNode {
	id: number;
	l: number;
	r: number;
	par: number;
	link: number;
	next: Map<string, number>;
}
export interface Point {
	v: number;
	pos: number;
}

export interface StState {
	/** text + '{' */
	s: string;
	m: number;
	/** Current phase: characters s[0, end) are in the tree (end = i + 1 during phase i). */
	end: number;
	phase: 'build' | 'query' | 'done';
	nodes: SNode[];
	ptr: Point;
	/** Nodes created by this step. */
	created: number[];
	/** Suffix link followed or set by this step: [from, to]. */
	linkStep: [number, number] | null;
	/** Query: the pattern, the characters matched so far, the nodes whose edges were walked. */
	pattern: string;
	matched: number;
	path: number[];
	/** Query result: the node below the end of the pattern (-1: absent), first start and count. */
	found: number;
	first: number;
	count: number;
	failed: boolean;
}

export const code = (c: string) => (c === TERM ? 0 : c === '|' ? 27 : c.charCodeAt(0) - 96);

export function lineOf(src: string, needle: string): number {
	return src.split('\n').findIndex((l) => l.includes(needle)) + 1;
}

/** The code panel: go, split, get_link, extend, build, ..., locate. */
export function extractCode(template: string): string {
	const a = template.indexOf('    // Walk the characters');
	const b = template.indexOf('    int first_position');
	if (a < 0 || b < 0) return template;
	return template
		.slice(a, b)
		.replace(/\s+$/, '')
		.split('\n')
		.map((l) => l.replace(/^ {4}/, ''))
		.join('\n');
}

export function validText(text: string): boolean {
	return /^[a-z]{1,12}$/.test(text);
}
export function validPattern(p: string): boolean {
	return /^[a-z]{1,12}$/.test(p);
}

const clone = (nodes: SNode[]): SNode[] => nodes.map((x) => ({ ...x, next: new Map(x.next) }));

/** Children in the template's order (by code: terminator first, then a..z). */
export function children(nodes: SNode[], v: number): number[] {
	return [...nodes[v].next.entries()].sort((x, y) => code(x[0]) - code(y[0])).map((e) => e[1]);
}

/** Ukkonen's construction, exactly as the template; `onStep` sees every decision. */
class Builder {
	s: string;
	n: number;
	t: SNode[];
	ptr: Point = { v: 0, pos: 0 };
	created: number[] = [];
	constructor(s: string) {
		this.s = s;
		this.n = s.length;
		this.t = [{ id: 0, l: 0, r: 0, par: -1, link: 0, next: new Map() }];
	}
	len(v: number) {
		return this.t[v].r - this.t[v].l;
	}
	go(p: Point, l: number, r: number): Point {
		const { s, t } = this;
		p = { ...p };
		while (l < r) {
			if (p.pos === this.len(p.v)) {
				const to = t[p.v].next.get(s[l]);
				if (to === undefined) return { v: -1, pos: -1 };
				p = { v: to, pos: 0 };
			} else {
				if (s[t[p.v].l + p.pos] !== s[l]) return { v: -1, pos: -1 };
				const step = Math.min(r - l, this.len(p.v) - p.pos);
				l += step;
				p.pos += step;
			}
		}
		return p;
	}
	split(p: Point): number {
		const { s, t } = this;
		if (p.pos === this.len(p.v)) return p.v;
		if (p.pos === 0) return t[p.v].par;
		const v = t[p.v];
		const mid = t.length;
		t.push({ id: mid, l: v.l, r: v.l + p.pos, par: v.par, link: -1, next: new Map() });
		t[v.par].next.set(s[v.l], mid);
		t[mid].next.set(s[v.l + p.pos], p.v);
		v.par = mid;
		v.l += p.pos;
		this.created.push(mid);
		return mid;
	}
	getLink(v: number): number {
		const t = this.t;
		if (t[v].link !== -1) return t[v].link;
		if (t[v].par === -1) return 0;
		const to = this.getLink(t[v].par);
		t[v].link = this.split(this.go({ v: to, pos: this.len(to) }, t[v].l + (t[v].par === 0 ? 1 : 0), t[v].r));
		return t[v].link;
	}
}

/** The finished tree of text + '{' (or of the text alone, for the counterexample of the page). */
export function buildTree(text: string, terminator = true): SNode[] {
	const b = new Builder(terminator ? text + TERM : text);
	for (let i = 0; i < b.n; i++) {
		while (true) {
			const np = b.go(b.ptr, i, i + 1);
			if (np.v !== -1) {
				b.ptr = np;
				break;
			}
			const mid = b.split(b.ptr);
			const leaf = b.t.length;
			b.t.push({ id: leaf, l: i, r: b.n, par: mid, link: -1, next: new Map() });
			b.t[mid].next.set(b.s[i], leaf);
			b.ptr.v = b.getLink(mid);
			b.ptr.pos = b.len(b.ptr.v);
			if (mid === 0) break;
		}
	}
	return b.t;
}

/** depth[v] = length of the string from the root to the bottom of v (leaf edges to the end). */
export function depths(nodes: SNode[]): number[] {
	const d = new Array(nodes.length).fill(0);
	const stack = [0];
	while (stack.length) {
		const v = stack.pop()!;
		for (const to of children(nodes, v)) {
			d[to] = d[v] + nodes[to].r - nodes[to].l;
			stack.push(to);
		}
	}
	return d;
}

export const isLeaf = (nodes: SNode[], v: number, n: number) => v !== 0 && nodes[v].r === n;

/** Leaves (text suffixes only) and the smallest start below every node, as finalize() computes them. */
export function aggregates(nodes: SNode[], n: number) {
	const m = n - 1;
	const d = depths(nodes);
	const leaves = new Array(nodes.length).fill(0);
	const first = new Array(nodes.length).fill(Infinity);
	const order: number[] = [];
	const stack = [0];
	while (stack.length) {
		const v = stack.pop()!;
		order.push(v);
		const ch = children(nodes, v);
		for (let k = ch.length - 1; k >= 0; k--) stack.push(ch[k]);
	}
	for (let k = order.length - 1; k >= 0; k--) {
		const v = order[k];
		if (isLeaf(nodes, v, n) && n - d[v] < m) {
			leaves[v] = 1;
			first[v] = n - d[v];
		}
		if (v !== 0) {
			const p = nodes[v].par;
			leaves[p] += leaves[v];
			first[p] = Math.min(first[p], first[v]);
		}
	}
	return { depth: d, leaves, first, order };
}

/** locate(p) of the template: the node below the end of p, or -1. */
export function locate(nodes: SNode[], s: string, p: string): number {
	let v = 0;
	let i = 0;
	while (i < p.length) {
		const to = nodes[v].next.get(p[i]);
		if (to === undefined) return -1;
		v = to;
		for (let j = nodes[v].l; j < nodes[v].r && i < p.length; j++, i++) if (s[j] !== p[i]) return -1;
	}
	return v;
}

/** Edge text as the drawing shows it in phase `end` (leaf edges end at `end`). */
export function edgeText(s: string, x: SNode, end: number, n: number): string {
	const r = x.r === n ? Math.min(end, n) : x.r;
	return s.slice(x.l, r);
}

/** The string spelled from the root to the active point. */
export function pointString(nodes: SNode[], s: string, p: Point): string {
	const parts: string[] = [];
	let v = p.v;
	if (v !== 0) parts.push(s.slice(nodes[v].l, nodes[v].l + p.pos));
	v = nodes[v].par;
	while (v > 0) {
		parts.push(s.slice(nodes[v].l, nodes[v].r));
		v = nodes[v].par;
	}
	return parts.reverse().join('');
}

export function* run(text: string, pattern: string, src: string): Generator<Step<StState>> {
	const L = {
		build: lineOf(src, 'for (int i = 0; i < n; ++i) extend(i);'),
		stop: lineOf(src, 'ptr = next_ptr;'),
		split: lineOf(src, 'int mid = split(ptr);'),
		leaf: lineOf(src, 't.push_back(Node(i, n, mid));'),
		link: lineOf(src, 'ptr.v = get_link(mid);'),
		root: lineOf(src, 'if (mid == 0) break;'),
		done: lineOf(src, 'finalize();'),
		qstart: lineOf(src, 'int v = 0, i = 0, k = (int)p.size();'),
		qedge: lineOf(src, 'v = to;'),
		qnone: lineOf(src, 'if (to == -1) return -1;'),
		qmismatch: lineOf(src, 'if (s[j] != p[i]) return -1;'),
		qfound: lineOf(src, 'return v;'),
	};
	const b = new Builder(text + TERM);
	const s = b.s;
	const n = b.n;
	let end = 0;
	const base = (): Omit<StState, 'created' | 'linkStep'> => ({
		s,
		m: n - 1,
		end,
		phase: 'build',
		nodes: clone(b.t),
		ptr: { ...b.ptr },
		pattern,
		matched: 0,
		path: [],
		found: -1,
		first: -1,
		count: 0,
		failed: false,
	});
	const ap = () => (b.ptr.v === 0 && b.ptr.pos === 0 ? '""' : `"${pointString(b.t, s, b.ptr)}"`);
	yield { state: { ...base(), created: [], linkStep: null }, line: L.build, msg: 'start', vars: { n }, args: { s } };
	for (let i = 0; i < n; i++) {
		end = i + 1;
		const c = s[i];
		yield { state: { ...base(), created: [], linkStep: null }, line: L.build, msg: i === n - 1 ? 'phaseTerm' : 'phase', vars: { i, c }, args: { ap: ap() } };
		while (true) {
			const before = ap();
			const np = b.go(b.ptr, i, i + 1);
			if (np.v !== -1) {
				b.ptr = np;
				yield { state: { ...base(), created: [], linkStep: null }, line: L.stop, msg: 'stop', vars: { i, c }, args: { before, ap: ap() } };
				break;
			}
			b.created = [];
			const mid = b.split(b.ptr);
			const splitMade = b.created.slice();
			const leaf = b.t.length;
			b.t.push({ id: leaf, l: i, r: n, par: mid, link: -1, next: new Map() });
			b.t[mid].next.set(c, leaf);
			yield {
				// the active point is now the node the leaf hangs from
				state: { ...base(), ptr: { v: mid, pos: b.len(mid) }, created: [...splitMade, leaf], linkStep: null },
				line: splitMade.length ? L.split : L.leaf,
				msg: splitMade.length ? 'split' : 'leaf',
				vars: { i, c, mid, leaf },
				args: { before },
			};
			b.created = [];
			const hadLink = b.t[mid].link !== -1;
			b.ptr.v = b.getLink(mid);
			b.ptr.pos = b.len(b.ptr.v);
			const linkMade = b.created.slice();
			if (mid === 0) {
				yield { state: { ...base(), created: [], linkStep: null }, line: L.root, msg: 'root', vars: { i, c } };
				break;
			}
			yield {
				state: { ...base(), created: linkMade, linkStep: [mid, b.ptr.v] },
				line: L.link,
				msg: linkMade.length ? 'linkSplit' : hadLink ? 'linkOld' : 'link',
				vars: { mid, to: b.ptr.v },
				args: { ap: ap() },
			};
		}
	}
	const agg = aggregates(b.t, n);
	const leafCount = b.t.filter((_, v) => isLeaf(b.t, v, n)).length;
	yield {
		state: { ...base(), phase: 'done', created: [], linkStep: null },
		line: L.done,
		msg: 'built',
		vars: { nodes: b.t.length, leaves: leafCount },
		args: { inner: b.t.length - leafCount - 1, bound: 2 * n },
	};

	// Query: locate(pattern), one step per edge.
	const t = b.t;
	let v = 0;
	let i = 0;
	const path: number[] = [];
	const q = (extra: Partial<StState>): StState => ({ ...base(), phase: 'query', created: [], linkStep: null, matched: i, path: path.slice(), ...extra });
	yield { state: q({}), line: L.qstart, msg: 'qstart', vars: { p: pattern } };
	while (i < pattern.length) {
		const to = t[v].next.get(pattern[i]);
		if (to === undefined) {
			yield { state: q({ failed: true }), line: L.qnone, msg: 'qnone', vars: { c: pattern[i], v } };
			return;
		}
		v = to;
		path.push(v);
		let j = t[v].l;
		for (; j < t[v].r && i < pattern.length; j++, i++) {
			if (s[j] !== pattern[i]) {
				yield { state: q({ failed: true }), line: L.qmismatch, msg: 'qmismatch', vars: { v, c: pattern[i] }, args: { e: s[j] } };
				return;
			}
		}
		const label = s.slice(t[v].l, Math.min(t[v].r, n));
		if (i < pattern.length) yield { state: q({}), line: L.qedge, msg: 'qedge', vars: { v }, args: { label } };
		else {
			const mid = j < t[v].r;
			yield {
				state: q({ found: v, first: agg.first[v], count: agg.leaves[v] }),
				line: L.qfound,
				msg: mid ? 'qmid' : 'qnode',
				vars: { v, first: agg.first[v], count: agg.leaves[v] },
				args: { p: pattern, pos1: agg.first[v] + 1 },
			};
		}
	}
}

export const messages: Messages = {
	en: {
		start: 'Text "{s}" ({n} characters with the terminator {). Ukkonen adds one character per phase. The tree starts as the root alone; the active point (where the longest suffix already in the tree ends) is the root.',
		phase: "Phase {i}: add '{c}'. Every leaf edge ends at the open end, so all leaves grow by '{c}' for free. Now extend the suffixes that are not leaves, starting at the active point {ap}.",
		phaseTerm: "Last phase {i}: add the terminator '{c}'. It occurs nowhere else, so every suffix that is still implicit gets its own leaf now. Active point: {ap}.",
		stop: "'{c}' already follows the active point {before}. Then it also follows every shorter suffix: stop the phase (rule 3). The active point moves one character down to {ap}.",
		split: "'{c}' does not follow {before}, which ends inside an edge: split that edge at node {mid} and hang the new leaf (node {leaf}) for '{c}' below it.",
		leaf: "'{c}' does not follow {before}, which ends at node {mid}: hang the new leaf (node {leaf}) for '{c}' there.",
		link: 'Go to the next shorter suffix: the suffix link of {mid} is node {to}, found by walking down from the parent\'s link (skip / count). Active point: {ap}.',
		linkOld: 'Go to the next shorter suffix: node {mid} already has its suffix link to {to}. Active point: {ap}.',
		linkSplit: 'Go to the next shorter suffix: walking down from the parent\'s link ends inside an edge, so that edge is split, and node {to} is the suffix link of {mid}. Active point: {ap}.',
		root: "The leaf hung from the root: the empty suffix was reached and every suffix now ends with '{c}'. The phase ends.",
		built: 'Done: {nodes} nodes = root + {inner} internal + {leaves} leaves (one leaf per suffix of the text with the terminator), at most {bound}. Every internal node has at least two children.',
		qstart: 'Query: walk the pattern "{p}" down from the root. Choose an edge by its first character, then compare along the edge.',
		qedge: 'The pattern matches the whole edge into node {v} ("{label}") and goes on: continue from node {v}.',
		qnone: "Node {v} has no edge starting with '{c}': the pattern does not occur.",
		qmismatch: "Mismatch on the edge into node {v}: the pattern has '{c}', the edge has '{e}'. The pattern does not occur.",
		qmid: 'The pattern "{p}" ends in the middle of the edge into node {v}. Every suffix below {v} starts with it: smallest start {first} (position {pos1} counting from 1), number of occurrences {count}.',
		qnode: 'The pattern "{p}" ends exactly at node {v}. Every suffix below {v} starts with it: smallest start {first} (position {pos1} counting from 1), number of occurrences {count}.',
	},
	vi: {
		start: 'Văn bản "{s}" ({n} ký tự kể cả ký tự kết thúc {). Ukkonen thêm một ký tự mỗi pha. Cây ban đầu chỉ có gốc; điểm hoạt động (nơi hậu tố dài nhất đã có trong cây kết thúc) là gốc.',
		phase: "Pha {i}: thêm '{c}'. Mọi cạnh lá đều kết thúc ở đầu mở, nên mọi lá tự dài thêm '{c}'. Giờ mở rộng các hậu tố chưa là lá, bắt đầu từ điểm hoạt động {ap}.",
		phaseTerm: "Pha cuối {i}: thêm ký tự kết thúc '{c}'. Nó không xuất hiện ở đâu khác, nên mọi hậu tố còn ẩn đều được một lá riêng. Điểm hoạt động: {ap}.",
		stop: "'{c}' đã đứng ngay sau điểm hoạt động {before}. Khi đó nó cũng đứng sau mọi hậu tố ngắn hơn: dừng pha (quy tắc 3). Điểm hoạt động đi xuống một ký tự, thành {ap}.",
		split: "'{c}' không đứng sau {before}, mà {before} kết thúc giữa một cạnh: tách cạnh đó tại nút {mid} và treo lá mới (nút {leaf}) cho '{c}' bên dưới.",
		leaf: "'{c}' không đứng sau {before}, mà {before} kết thúc đúng ở nút {mid}: treo lá mới (nút {leaf}) cho '{c}' tại đó.",
		link: 'Sang hậu tố ngắn hơn kế tiếp: liên kết hậu tố của {mid} là nút {to}, tìm bằng cách đi xuống từ liên kết của nút cha (skip / count). Điểm hoạt động: {ap}.',
		linkOld: 'Sang hậu tố ngắn hơn kế tiếp: nút {mid} đã có liên kết hậu tố tới {to}. Điểm hoạt động: {ap}.',
		linkSplit: 'Sang hậu tố ngắn hơn kế tiếp: đi xuống từ liên kết của nút cha thì dừng giữa một cạnh, nên cạnh đó được tách, và nút {to} là liên kết hậu tố của {mid}. Điểm hoạt động: {ap}.',
		root: "Lá vừa treo ở gốc: đã tới hậu tố rỗng và mọi hậu tố giờ đều kết thúc bằng '{c}'. Pha kết thúc.",
		built: 'Xong: {nodes} nút = gốc + {inner} nút trong + {leaves} lá (mỗi hậu tố của văn bản kèm ký tự kết thúc một lá), không quá {bound}. Mọi nút trong có ít nhất hai con.',
		qstart: 'Truy vấn: đi mẫu "{p}" xuống từ gốc. Chọn cạnh theo ký tự đầu, rồi so sánh dọc theo cạnh.',
		qedge: 'Mẫu khớp trọn cạnh vào nút {v} ("{label}") và còn tiếp: đi tiếp từ nút {v}.',
		qnone: "Nút {v} không có cạnh bắt đầu bằng '{c}': mẫu không xuất hiện.",
		qmismatch: "Lệch trên cạnh vào nút {v}: mẫu có '{c}', cạnh có '{e}'. Mẫu không xuất hiện.",
		qmid: 'Mẫu "{p}" kết thúc giữa cạnh vào nút {v}. Mọi hậu tố bên dưới {v} đều bắt đầu bằng nó: vị trí bắt đầu nhỏ nhất {first} (đánh số từ 1 là {pos1}), số lần xuất hiện {count}.',
		qnode: 'Mẫu "{p}" kết thúc đúng ở nút {v}. Mọi hậu tố bên dưới {v} đều bắt đầu bằng nó: vị trí bắt đầu nhỏ nhất {first} (đánh số từ 1 là {pos1}), số lần xuất hiện {count}.',
	},
};

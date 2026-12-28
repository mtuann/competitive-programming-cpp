/**
 * Model and visualizer of the Dynamic DP page: templates/dp/dynamic-dp-hld.cpp (maximum-weight independent set
 * with point updates, HLD + segment tree of 2 x 2 (max, +) matrices), vertices 1..n, root 1.
 * `DdpModel` mirrors the template (same BFS order, same heavy-child rule, same light sums g0 / g1, same chain
 * products); `ddpSteps` yields one step per idea: the HLD, the plain DP once, the chain product, and for every
 * update the walk up the chains. ddp.test.ts checks the model against a brute force.
 */
import template from '../../../../../templates/dp/dynamic-dp-hld.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineFinder, parseNumbers, randInt, type EngineDemo } from '../kit/stepper/demo';

export const DDP_CODE = [
	extractBlock(template, 'Mat leaf(int v) const'),
	'',
	extractBlock(template, '// Plain tree DP once', 'build(1, 1, n);', true),
	'',
	extractBlock(template, 'pair<long long, long long> chain(int h) const'),
	'',
	extractBlock(template, 'void set(int v, long long x)'),
].join('\n');

const line = lineFinder(DDP_CODE);
export const L = {
	leaf: line('Mat leaf(int v) const'),
	dp: line('f0[v] = g0[v] +'),
	light: line('if (p && heavy[p] != v) g0[p]'),
	build: line('build(1, 1, n);'),
	chain: line('Mat p = query(1, 1, n, pos[h], bottom[h]);'),
	chainRet: line('return {max(p.a[0][0], p.a[0][1])'),
	set: line('g1[v] += x - w[v];'),
	old: line('auto [o0, o1] = chain(h);'),
	update: line('update(1, 1, n, pos[v]);'),
	nw: line('auto [n0, n1] = chain(h);'),
	patch: line('if (p) g0[p] +='),
};

export const NEG = Number.NEGATIVE_INFINITY;
export type M2 = [[number, number], [number, number]];

/** (max, +) product; -infinity stays exact. */
export function mul(x: M2, y: M2): M2 {
	const r: M2 = [
		[NEG, NEG],
		[NEG, NEG],
	];
	for (let i = 0; i < 2; i++)
		for (let j = 0; j < 2; j++)
			for (let k = 0; k < 2; k++) if (x[i][k] > NEG && y[k][j] > NEG) r[i][j] = Math.max(r[i][j], x[i][k] + y[k][j]);
	return r;
}

export interface DdpInput {
	/** parent[v] for v = 1..n (parent[1] = 0), stored 1-based: parent[0] unused. */
	parent: number[];
	/** w[1..n]; w[0] unused. */
	w: number[];
	/** Updates "set w[v] = x". */
	ups: { v: number; x: number }[];
}

/** The template's state for one tree. */
export class DdpModel {
	n: number;
	parent: number[];
	w: number[];
	g0: number[];
	g1: number[];
	sz: number[];
	heavy: number[];
	head: number[];
	pos: number[];
	bottom: number[];
	at: number[];
	order: number[];
	/** f of every vertex from the one plain DP of the constructor. */
	f0: number[];
	f1: number[];
	/** (f0, f1) of every chain head, kept up to date by applySet (the template recomputes it with chain(h)). */
	fh: Record<number, [number, number]> = {};
	constructor(parent: number[], w: number[]) {
		const n = (this.n = w.length - 1);
		this.parent = parent.slice();
		this.w = w.slice();
		this.g0 = Array(n + 1).fill(0);
		this.g1 = Array(n + 1).fill(0);
		this.sz = Array(n + 1).fill(1);
		this.heavy = Array(n + 1).fill(0);
		this.head = Array(n + 1).fill(0);
		this.pos = Array(n + 1).fill(0);
		this.bottom = Array(n + 1).fill(0);
		this.at = Array(n + 1).fill(0);
		const ch = children(parent);
		const order = [1];
		for (let i = 0; i < order.length; i++) order.push(...ch[order[i]]);
		this.order = order;
		for (let i = n - 1; i > 0; i--) this.sz[parent[order[i]]] += this.sz[order[i]];
		for (const v of order) for (const u of ch[v]) if (!this.heavy[v] || this.sz[u] > this.sz[this.heavy[v]]) this.heavy[v] = u;
		let cur = 0;
		for (const v of order)
			if (v === 1 || this.heavy[parent[v]] !== v)
				for (let u = v; u; u = this.heavy[u]) (this.head[u] = v), (this.pos[u] = ++cur), (this.at[cur] = u), (this.bottom[v] = cur);
		this.f0 = Array(n + 1).fill(0);
		this.f1 = Array(n + 1).fill(0);
		for (let i = n - 1; i >= 0; i--) this.dpStep(order[i]);
		for (let v = 1; v <= n; v++) if (this.head[v] === v) this.fh[v] = [this.f0[v], this.f1[v]];
	}
	/** One iteration of the constructor's DP loop (children before parents). */
	dpStep(v: number) {
		const h = this.heavy[v];
		this.g1[v] += this.w[v];
		this.f0[v] = this.g0[v] + (h ? Math.max(this.f0[h], this.f1[h]) : 0);
		this.f1[v] = this.g1[v] + (h ? this.f0[h] : 0);
		const p = this.parent[v];
		if (p && this.heavy[p] !== v) {
			this.g0[p] += Math.max(this.f0[v], this.f1[v]);
			this.g1[p] += this.f0[v];
		}
	}
	leaf(v: number): M2 {
		return [
			[this.g0[v], this.g0[v]],
			[this.g1[v], NEG],
		];
	}
	/** Vertices of the chain of head h, top first. */
	chainOf(h: number) {
		const out: number[] = [];
		for (let p = this.pos[h]; p <= this.bottom[h]; p++) out.push(this.at[p]);
		return out;
	}
	product(h: number): M2 {
		return this.chainOf(h)
			.map((v) => this.leaf(v))
			.reduce((a, b) => mul(a, b));
	}
	chain(h: number): [number, number] {
		const p = this.product(h);
		return [Math.max(p[0][0], p[0][1]), Math.max(p[1][0], p[1][1])];
	}
	answer() {
		const [a, b] = this.chain(1);
		return Math.max(a, b);
	}
}

export function children(parent: number[]): number[][] {
	const n = parent.length - 1;
	const ch: number[][] = Array.from({ length: n + 1 }, () => []);
	for (let v = 2; v <= n; v++) ch[parent[v]].push(v);
	return ch;
}

/** Plain tree DP from scratch: max(f0, f1) of the root. */
export function bruteAnswer(parent: number[], w: number[]): number {
	const n = w.length - 1;
	const ch = children(parent);
	const order = [1];
	for (let i = 0; i < order.length; i++) order.push(...ch[order[i]]);
	const f0 = Array(n + 1).fill(0);
	const f1 = Array(n + 1).fill(0);
	for (let i = n - 1; i >= 0; i--) {
		const v = order[i];
		f1[v] += w[v];
		const p = parent[v];
		if (p) (f0[p] += Math.max(f0[v], f1[v])), (f1[p] += f0[v]);
	}
	return Math.max(f0[1], f1[1]);
}

/** Answers after every update, by the template's update walk. */
export function runUpdates(input: DdpInput): number[] {
	const m = new DdpModel(input.parent, input.w);
	const out: number[] = [];
	for (const u of input.ups) {
		applySet(m, u.v, u.x);
		out.push(m.answer());
	}
	return out;
}

/** The template's set(): patch g1[v], then walk up the chains patching the parents' light sums by differences. */
export function applySet(m: DdpModel, v: number, x: number, onChain?: (info: ChainInfo) => void) {
	m.g1[v] += x - m.w[v];
	m.w[v] = x;
	while (v) {
		const h = m.head[v];
		// in the template the segment tree still holds the old matrix of v here: chain(h) is the old value
		const before = m.fh[h];
		const leafNew = m.leaf(v);
		const after = m.chain(h);
		m.fh[h] = after;
		const p = m.parent[h];
		const old = { g0: p ? m.g0[p] : 0, g1: p ? m.g1[p] : 0 };
		if (p) {
			m.g0[p] += Math.max(after[0], after[1]) - Math.max(before[0], before[1]);
			m.g1[p] += after[0] - before[0];
		}
		onChain?.({ v, h, p, before, after, leafNew, oldG: old });
		v = p;
	}
}
export interface ChainInfo {
	v: number;
	h: number;
	p: number;
	before: [number, number];
	after: [number, number];
	leafNew: M2;
	oldG: { g0: number; g1: number };
}

/* ------------------------------------------------------------------ frames */

export interface TreeNodeF {
	id: number;
	parent: number | null;
	label: string;
	sub: string;
	badge?: string;
	mark?: Mark;
	edgeMark?: Mark;
}
export interface DdpFrame {
	nodes: TreeNodeF[];
	title: string;
	/** Per-vertex table: rows v = 1..n, columns w, g0, g1, f0, f1. */
	rows: (string | number)[][];
	rowHeaders: string[];
	colHeaders: string[];
	cellMarks: Record<string, Mark>;
	tableTitle: string;
	/** A 2 x 2 (max, +) matrix shown next to the table (a chain product or one vertex matrix). */
	mat?: { rows: string[][]; title: string };
	legend: { mark: Mark; label: string }[];
}

const T = {
	en: {
		tree: 'the tree (vertex; w = weight; badge = position in the HLD order)',
		table: 'what the template stores (f only where it is known)',
		heavy: 'heavy edge (same chain)',
		active: 'current vertex',
		chain: 'chain being multiplied',
		done: 'value just computed / answer',
		changed: 'changed entry',
		prod: 'product of the chain of {h}',
		leaf: 'matrix M_{v}',
	},
	vi: {
		tree: 'cây (đỉnh; w = trọng số; nhãn nhỏ = vị trí theo thứ tự HLD)',
		table: 'các giá trị template lưu (f chỉ ghi khi đã biết)',
		heavy: 'cạnh nặng (cùng một chuỗi)',
		active: 'đỉnh đang xét',
		chain: 'chuỗi đang được nhân',
		done: 'giá trị vừa tính / đáp án',
		changed: 'ô vừa thay đổi',
		prod: 'tích của chuỗi chứa {h}',
		leaf: 'ma trận M_{v}',
	},
} satisfies Record<Lang, Record<string, string>>;

export const fmt = (x: number) => (x === NEG ? '−∞' : String(x));
export const fmtMat = (m: M2) => m.map((r) => r.map(fmt));

/** f values shown in the table: from the constructor DP, or (after updates) only for chain heads. */
export interface FrameOpts {
	marks?: Record<number, Mark>;
	chainHead?: number;
	cells?: Record<string, Mark>;
	mat?: { m: M2; kind: 'prod' | 'leaf'; id: number };
	fKnown?: Record<number, [number, number]>;
	showHeavy?: boolean;
	showPos?: boolean;
}

export function drawFrame(m: DdpModel, lang: Lang, o: FrameOpts = {}): DdpFrame {
	const t = T[lang];
	const chainSet = new Set(o.chainHead ? m.chainOf(o.chainHead) : []);
	const marks = o.marks ?? {};
	const nodes: TreeNodeF[] = [];
	for (let v = 1; v <= m.n; v++) {
		const p = m.parent[v];
		const heavyEdge = o.showHeavy !== false && p !== 0 && m.heavy[p] === v;
		nodes.push({
			id: v,
			parent: p || null,
			label: String(v),
			sub: `w=${m.w[v]}`,
			badge: o.showPos !== false ? `p${m.pos[v]}` : undefined,
			mark: marks[v] ?? (chainSet.has(v) ? 'range' : undefined),
			edgeMark: heavyEdge ? 'visited' : undefined,
		});
	}
	const rows: (string | number)[][] = [];
	for (let v = 1; v <= m.n; v++) {
		const f = o.fKnown?.[v];
		rows.push([m.w[v], m.g0[v], m.g1[v], f ? f[0] : '', f ? f[1] : '']);
	}
	const used = new Set<Mark>([...Object.values(marks), ...(chainSet.size ? ['range' as Mark] : [])]);
	const legend: { mark: Mark; label: string }[] = [];
	if (o.showHeavy !== false) legend.push({ mark: 'visited', label: t.heavy });
	if (used.has('active')) legend.push({ mark: 'active', label: t.active });
	if (used.has('range')) legend.push({ mark: 'range', label: t.chain });
	if (used.has('done') || Object.values(o.cells ?? {}).includes('done')) legend.push({ mark: 'done', label: t.done });
	if (Object.values(o.cells ?? {}).includes('candidate')) legend.push({ mark: 'candidate', label: t.changed });
	return {
		nodes,
		title: t.tree,
		rows,
		rowHeaders: Array.from({ length: m.n }, (_, i) => String(i + 1)),
		colHeaders: ['w', 'g0', 'g1', 'f0', 'f1'],
		cellMarks: o.cells ?? {},
		tableTitle: t.table,
		mat: o.mat ? { rows: fmtMat(o.mat.m), title: (o.mat.kind === 'prod' ? t.prod : t.leaf).replace('{h}', String(o.mat.id)).replace('{v}', String(o.mat.id)) } : undefined,
		legend,
	};
}

/* ------------------------------------------------------------------ steps */

export function* ddpSteps(input: DdpInput, lang: Lang): Generator<Step<DdpFrame>> {
	const n = input.w.length - 1;
	// HLD only (the DP is replayed below one vertex at a time)
	const m = new DdpModel(input.parent, input.w);
	const f0 = m.f0.slice();
	const f1 = m.f1.slice();
	m.g0.fill(0);
	m.g1.fill(0);
	m.f0.fill(0);
	m.f1.fill(0);
	yield { state: drawFrame(m, lang, { showHeavy: false, showPos: false }), msg: 'init', args: { n, u: input.ups.length } };
	const heads = m.order.filter((v) => v === 1 || m.heavy[m.parent[v]] !== v);
	yield {
		state: drawFrame(m, lang),
		msg: 'hld',
		args: { k: heads.length, chains: heads.map((h) => m.chainOf(h).join('–')).join(', ') },
	};
	const known: Record<number, [number, number]> = {};
	for (let i = n - 1; i >= 0; i--) {
		const v = m.order[i];
		m.dpStep(v);
		known[v] = [m.f0[v], m.f1[v]];
		const p = m.parent[v];
		const light = p !== 0 && m.heavy[p] !== v;
		const cells: Record<string, Mark> = { [`${v - 1},3`]: 'done', [`${v - 1},4`]: 'done' };
		if (light) (cells[`${p - 1},1`] = 'candidate'), (cells[`${p - 1},2`] = 'candidate');
		const h = m.heavy[v];
		yield {
			state: drawFrame(m, lang, { marks: { [v]: 'active' }, cells, fKnown: { ...known } }),
			line: light ? L.light : L.dp,
			msg: h ? (light ? 'dp.hlight' : 'dp.h') : light ? 'dp.leaflight' : 'dp.leaf',
			vars: { v },
			args: { v, h, p, g0: m.g0[v], g1: m.g1[v], f0: m.f0[v], f1: m.f1[v], hb: h ? Math.max(f0[h], f1[h]) : 0, h0: h ? f0[h] : 0, mx: Math.max(m.f0[v], m.f1[v]) },
		};
	}
	const headF: Record<number, [number, number]> = {};
	for (const h of heads) headF[h] = m.chain(h);
	const root = m.chain(1);
	yield {
		state: drawFrame(m, lang, { chainHead: 1, fKnown: headF, mat: { m: m.product(1), kind: 'prod', id: 1 }, cells: { '0,3': 'done', '0,4': 'done' } }),
		line: L.chainRet,
		msg: 'build',
		args: { chain: m.chainOf(1).join('–'), a: root[0], b: root[1], ans: Math.max(...root) },
	};
	for (const up of input.ups) {
		const old = m.w[up.v];
		const g1old = m.g1[up.v];
		m.g1[up.v] += up.x - m.w[up.v];
		m.w[up.v] = up.x;
		yield {
			state: drawFrame(m, lang, { marks: { [up.v]: 'active' }, cells: { [`${up.v - 1},0`]: 'candidate', [`${up.v - 1},2`]: 'candidate' }, fKnown: headF }),
			line: L.set,
			msg: 'set',
			vars: { v: up.v, x: up.x },
			args: { v: up.v, old, x: up.x, a: g1old, b: m.g1[up.v] },
		};
		// walk: replicate applySet with frames (g1/w already patched above)
		let v = up.v;
		while (v) {
			const h = m.head[v];
			// headF[h] is chain(h) before the leaf update (the template recomputes it with one more query)
			const prev = headF[h];
			const after = m.chain(h);
			headF[h] = after;
			yield {
				state: drawFrame(m, lang, { marks: { [v]: 'active' }, chainHead: h, fKnown: { ...headF }, mat: { m: m.product(h), kind: 'prod', id: h }, cells: { [`${h - 1},3`]: 'done', [`${h - 1},4`]: 'done' } }),
				line: L.nw,
				msg: 'chain',
				vars: { v, h },
				args: { v, h, chain: m.chainOf(h).join('–'), o0: prev[0], o1: prev[1], n0: after[0], n1: after[1] },
			};
			const p = m.parent[h];
			if (p) {
				const a0 = m.g0[p];
				const a1 = m.g1[p];
				m.g0[p] += Math.max(after[0], after[1]) - Math.max(prev[0], prev[1]);
				m.g1[p] += after[0] - prev[0];
				yield {
					state: drawFrame(m, lang, { marks: { [p]: 'active', [h]: 'done' }, fKnown: { ...headF }, cells: { [`${p - 1},1`]: 'candidate', [`${p - 1},2`]: 'candidate' } }),
					line: L.patch,
					msg: 'patch',
					vars: { v: p },
					args: { h, p, d0: Math.max(after[0], after[1]) - Math.max(prev[0], prev[1]), d1: after[0] - prev[0], a0, a1, b0: m.g0[p], b1: m.g1[p] },
				};
			}
			v = p;
		}
		const r = m.chain(1);
		yield {
			state: drawFrame(m, lang, { marks: { 1: 'done' }, fKnown: { ...headF } }),
			msg: 'answer',
			args: { v: up.v, x: up.x, ans: Math.max(...r), brute: bruteAnswer(input.parent, m.w) },
		};
	}
}

export const messages: Messages = {
	en: {
		init: 'A tree on {n} vertices (root 1) with vertex weights, then {u} weight updates. Goal: the maximum weight of an independent set after each update.',
		hld: 'Heavy-light decomposition: each vertex keeps its child with the largest subtree as heavy child (blue edges). That gives {k} chains: {chains}. Positions p1, p2, … list every chain top first.',
		'dp.leaf': 'Vertex {v} is a leaf: g1 = w = {g1}, so f0 = 0 (not taken), f1 = {f1} (taken).',
		'dp.leaflight': 'Vertex {v} is a leaf: f0 = 0, f1 = {f1}. It is a light child of {p}, so it is folded into the light sums of {p}: g0[{p}] += max(f0, f1) = {mx}, g1[{p}] += f0 = 0.',
		'dp.h': 'Vertex {v}: light sums g0 = {g0}, g1 = {g1}; heavy child {h}. f0 = g0 + max(f0, f1)[{h}] = {g0} + {hb} = {f0}; f1 = g1 + f0[{h}] = {g1} + {h0} = {f1}.',
		'dp.hlight': 'Vertex {v}: f0 = {g0} + {hb} = {f0}, f1 = {g1} + {h0} = {f1} (heavy child {h}). {v} is a light child of {p}: g0[{p}] += {mx}, g1[{p}] += {f0}.',
		build: 'Every vertex v now has its matrix M_v = [g0 g0; g1 −∞]. The answer is the (max, +) product of the root chain {chain} applied to (0, 0): f(1) = ({a}, {b}), answer {ans}.',
		set: 'Update: w[{v}] = {old} becomes {x}. Only M_{v} changes directly: g1[{v}] = {a} becomes {b}.',
		chain: 'Chain {chain} (head {h}): update the leaf of {v} in the segment tree and multiply the chain again: f({h}) was ({o0}, {o1}), now ({n0}, {n1}).',
		patch: '{h} is a light child of {p}: patch the light sums of {p} by the differences, g0 += {d0} ({a0} → {b0}), g1 += {d1} ({a1} → {b1}). Then continue with the chain of {p}.',
		answer: 'Root chain reached: the answer after setting w[{v}] = {x} is {ans} (the plain DP from scratch also gives {brute}).',
	},
	vi: {
		init: 'Một cây {n} đỉnh (gốc 1) có trọng số trên đỉnh, rồi {u} lần sửa trọng số. Mục tiêu: trọng số lớn nhất của một tập độc lập sau mỗi lần sửa.',
		hld: 'Phân rã nặng nhẹ: mỗi đỉnh chọn con có cây con lớn nhất làm con nặng (cạnh xanh). Ta được {k} chuỗi: {chains}. Vị trí p1, p2, … liệt kê từng chuỗi, đỉnh trên cùng trước.',
		'dp.leaf': 'Đỉnh {v} là lá: g1 = w = {g1}, nên f0 = 0 (không chọn), f1 = {f1} (chọn).',
		'dp.leaflight': 'Đỉnh {v} là lá: f0 = 0, f1 = {f1}. Nó là con nhẹ của {p}, nên được gộp vào tổng nhẹ của {p}: g0[{p}] += max(f0, f1) = {mx}, g1[{p}] += f0 = 0.',
		'dp.h': 'Đỉnh {v}: tổng nhẹ g0 = {g0}, g1 = {g1}; con nặng {h}. f0 = g0 + max(f0, f1)[{h}] = {g0} + {hb} = {f0}; f1 = g1 + f0[{h}] = {g1} + {h0} = {f1}.',
		'dp.hlight': 'Đỉnh {v}: f0 = {g0} + {hb} = {f0}, f1 = {g1} + {h0} = {f1} (con nặng {h}). {v} là con nhẹ của {p}: g0[{p}] += {mx}, g1[{p}] += {f0}.',
		build: 'Mỗi đỉnh v giờ có ma trận M_v = [g0 g0; g1 −∞]. Đáp án là tích (max, +) của chuỗi gốc {chain} nhân với (0, 0): f(1) = ({a}, {b}), đáp án {ans}.',
		set: 'Cập nhật: w[{v}] = {old} thành {x}. Chỉ M_{v} thay đổi trực tiếp: g1[{v}] = {a} thành {b}.',
		chain: 'Chuỗi {chain} (đỉnh đầu {h}): cập nhật lá của {v} trong cây phân đoạn rồi nhân lại cả chuỗi: f({h}) từ ({o0}, {o1}) thành ({n0}, {n1}).',
		patch: '{h} là con nhẹ của {p}: sửa tổng nhẹ của {p} theo phần chênh lệch, g0 += {d0} ({a0} → {b0}), g1 += {d1} ({a1} → {b1}). Rồi đi tiếp lên chuỗi chứa {p}.',
		answer: 'Đã tới chuỗi gốc: đáp án sau khi đặt w[{v}] = {x} là {ans} (DP thông thường tính lại từ đầu cũng cho {brute}).',
	},
};

/* ------------------------------------------------------------------ demo */

/** The page's worked example: edges 1-2, 1-3, 2-4, 2-5, 3-6, weights 3 2 5 4 6 7, then w[5] = 1 and w[6] = 1. */
export const EXAMPLE: DdpInput = { parent: [0, 0, 1, 1, 2, 2, 3], w: [0, 3, 2, 5, 4, 6, 7], ups: [{ v: 5, x: 1 }, { v: 6, x: 1 }] };

export function formatUps(ups: DdpInput['ups']) {
	return ups.map((u) => `${u.v} ${u.x}`).join(', ');
}

export const ddpDemo: EngineDemo<DdpInput, DdpFrame> = {
	id: 'ddp',
	code: DDP_CODE,
	messages,
	errors: {
		en: {
			parent: 'Parents: n numbers for vertices 1..n (2 to 10 vertices); vertex 1 is the root with parent 0, and every other vertex v has a parent between 1 and v − 1.',
			w: 'Weights: one integer from −99 to 99 per vertex.',
			ups: 'Updates: 1 to 3 pairs "v x" separated by commas, 1 ≤ v ≤ n, −99 ≤ x ≤ 99.',
		},
		vi: {
			parent: 'Cha: n số cho các đỉnh 1..n (từ 2 đến 10 đỉnh); đỉnh 1 là gốc có cha 0, mỗi đỉnh v khác có cha trong khoảng 1 đến v − 1.',
			w: 'Trọng số: mỗi đỉnh một số nguyên từ −99 đến 99.',
			ups: 'Cập nhật: từ 1 đến 3 cặp "v x" cách nhau bởi dấu phẩy, 1 ≤ v ≤ n, −99 ≤ x ≤ 99.',
		},
	},
	fields: [
		{ key: 'parent', label: { en: 'Parent of 1..n', vi: 'Cha của 1..n' }, hint: { en: '0 for the root', vi: '0 cho gốc' } },
		{ key: 'w', label: { en: 'Weights w[1..n]', vi: 'Trọng số w[1..n]' } },
		{ key: 'ups', label: { en: 'Updates', vi: 'Cập nhật' }, hint: { en: '"v x", comma-separated', vi: '"v x", cách nhau bởi dấu phẩy' } },
	],
	example: EXAMPLE,
	random: (rnd) => {
		const n = randInt(rnd, 4, 8);
		const parent = [0, 0];
		for (let v = 2; v <= n; v++) parent.push(randInt(rnd, 1, v - 1));
		const w = [0, ...Array.from({ length: n }, () => randInt(rnd, -3, 9))];
		const ups = Array.from({ length: randInt(rnd, 1, 2) }, () => ({ v: randInt(rnd, 1, n), x: randInt(rnd, -5, 12) }));
		return { parent, w, ups };
	},
	format: (s) => ({ parent: s.parent.slice(1).join(' '), w: s.w.slice(1).join(' '), ups: formatUps(s.ups) }),
	parse: (raw) => {
		const p = parseNumbers(raw.parent ?? '');
		if (!p || p.length < 2 || p.length > 10 || p[0] !== 0 || p.some((x, i) => !Number.isInteger(x) || (i > 0 && (x < 1 || x > i)))) return { ok: false, error: 'parent' };
		const n = p.length;
		const w = parseNumbers(raw.w ?? '');
		if (!w || w.length !== n || w.some((x) => !Number.isInteger(x) || x < -99 || x > 99)) return { ok: false, error: 'w' };
		const parts = (raw.ups ?? '').split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean);
		if (!parts.length || parts.length > 3) return { ok: false, error: 'ups' };
		const ups: DdpInput['ups'] = [];
		for (const part of parts) {
			const q = parseNumbers(part);
			if (!q || q.length !== 2 || !q.every(Number.isInteger) || q[0] < 1 || q[0] > n || q[1] < -99 || q[1] > 99) return { ok: false, error: 'ups' };
			ups.push({ v: q[0], x: q[1] });
		}
		return { ok: true, value: { parent: [0, ...p], w: [0, ...w], ups } };
	},
	run: (input, lang) => ddpSteps(input, lang),
};

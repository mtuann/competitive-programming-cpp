/**
 * Model of templates/data-structures/leftist-heap-meldable-pq.cpp for the Pairing Heap / Leftist Heap page:
 * a forest of leftist min-heaps over items 1..n (ties by the smaller id), driven by Luogu P3377 operations
 * ("1 x y" meld, "2 x" pop). The step generator mirrors merge / meld / pop line by line; while a merge call
 * waits for its recursive call, the right edge of its node is drawn as cut (the template overwrites rc[x]
 * only when the call returns). leftist.test.ts checks the model against a brute force.
 */
import template from '../../../../../templates/data-structures/leftist-heap-meldable-pq.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineFinder, parseNumbers, randInt, type EngineDemo } from '../kit/stepper/demo';

export const LEFTIST_CODE = [
	extractBlock(template, 'int merge(int x, int y)'),
	'',
	extractBlock(template, 'void meld(int x, int y)'),
	'',
	extractBlock(template, 'int pop(int x)'),
].join('\n');

const line = lineFinder(LEFTIST_CODE);
export const L = {
	merge: line('int merge(int x, int y)'),
	empty: line('if (!x || !y) return x | y;'),
	order: line('if (before(y, x)) swap(x, y);'),
	recurse: line('rc[x] = merge(rc[x], y);'),
	swap: line('if (dist[lc[x]] < dist[rc[x]]) swap(lc[x], rc[x]);'),
	dist: line('dist[x] = dist[rc[x]] + 1;'),
	meld: line('x = root_of(x), y = root_of(y);'),
	meldSkip: line('if (!x || !y || x == y) return;'),
	meldSet: line('fa[x] = fa[y] = merge(x, y);'),
	pop: line('int r = root_of(x);'),
	popDead: line('dead[r] = 1;'),
	popMerge: line('int c = merge(lc[r], rc[r]);'),
	popFa: line('fa[r] = fa[c] = c;'),
};

export type Op = { t: 1; x: number; y: number } | { t: 2; x: number };
export interface HeapInput {
	keys: number[];
	ops: Op[];
}

/** Worked example of the page: heaps {2, 6, 5, 9} and {3, 4, 8} built by melds, then melded, then two pops. */
export const EXAMPLE: HeapInput = {
	keys: [2, 6, 5, 9, 3, 4, 8],
	ops: [
		{ t: 1, x: 1, y: 2 },
		{ t: 1, x: 3, y: 4 },
		{ t: 1, x: 1, y: 3 },
		{ t: 1, x: 5, y: 6 },
		{ t: 1, x: 5, y: 7 },
		{ t: 1, x: 4, y: 7 },
		{ t: 2, x: 6 },
		{ t: 2, x: 6 },
	],
};
/** Index of the operation "1 4 7" (the meld of the two heaps) in EXAMPLE.ops. */
export const BIG_MELD = 5;

/** The template's state, 1-based (index 0 = null). */
export class Forest {
	key: number[];
	lc: number[];
	rc: number[];
	dist: number[];
	fa: number[];
	dead: boolean[];
	constructor(keys: number[]) {
		const n = keys.length;
		this.key = [0, ...keys];
		this.lc = Array(n + 1).fill(0);
		this.rc = Array(n + 1).fill(0);
		this.dist = Array(n + 1).fill(1);
		this.dist[0] = 0;
		this.fa = Array.from({ length: n + 1 }, (_, i) => i);
		this.dead = Array(n + 1).fill(false);
	}
	get n() {
		return this.key.length - 1;
	}
	before(x: number, y: number) {
		return this.key[x] !== this.key[y] ? this.key[x] < this.key[y] : x < y;
	}
	find(x: number) {
		let r = x;
		while (this.fa[r] !== r) r = this.fa[r];
		while (this.fa[x] !== r) {
			const nx = this.fa[x];
			this.fa[x] = r;
			x = nx;
		}
		return r;
	}
	rootOf(x: number) {
		return this.dead[x] ? 0 : this.find(x);
	}
	/** Plain merge (no frames). */
	merge(x: number, y: number): number {
		if (!x || !y) return x | y;
		if (this.before(y, x)) [x, y] = [y, x];
		this.rc[x] = this.merge(this.rc[x], y);
		if (this.dist[this.lc[x]] < this.dist[this.rc[x]]) [this.lc[x], this.rc[x]] = [this.rc[x], this.lc[x]];
		this.dist[x] = this.dist[this.rc[x]] + 1;
		return x;
	}
	meld(x: number, y: number) {
		x = this.rootOf(x);
		y = this.rootOf(y);
		if (!x || !y || x === y) return;
		this.fa[x] = this.fa[y] = this.merge(x, y);
	}
	pop(x: number) {
		const r = this.rootOf(x);
		if (!r) return 0;
		this.dead[r] = true;
		const c = this.merge(this.lc[r], this.rc[r]);
		this.fa[r] = this.fa[c] = c;
		this.lc[r] = this.rc[r] = 0;
		return r;
	}
	/** Number of nodes on the right spine of v (= dist[v] in a correct heap). */
	rightSpine(v: number) {
		let k = 0;
		for (; v; v = this.rc[v]) k++;
		return k;
	}
}

/** P3377 answers (the popped key or -1). */
export function runOps(input: HeapInput): number[] {
	const f = new Forest(input.keys);
	const out: number[] = [];
	for (const op of input.ops) {
		if (op.t === 1) f.meld(op.x, op.y);
		else {
			const r = f.pop(op.x);
			out.push(r ? f.key[r] : -1);
		}
	}
	return out;
}

/** Brute force: a heap id per item, O(n) per operation. */
export function bruteOps(input: HeapInput): number[] {
	const n = input.keys.length;
	const a = [0, ...input.keys];
	const g = Array.from({ length: n + 1 }, (_, i) => i);
	const dead = Array(n + 1).fill(false);
	const out: number[] = [];
	for (const op of input.ops) {
		if (op.t === 1) {
			if (dead[op.x] || dead[op.y] || g[op.x] === g[op.y]) continue;
			const old = g[op.y];
			for (let i = 1; i <= n; i++) if (g[i] === old) g[i] = g[op.x];
		} else {
			if (dead[op.x]) {
				out.push(-1);
				continue;
			}
			let best = 0;
			for (let i = 1; i <= n; i++) if (!dead[i] && g[i] === g[op.x] && (!best || a[i] < a[best])) best = i;
			dead[best] = true;
			out.push(a[best]);
		}
	}
	return out;
}

// ---------------------------------------------------------------- frames

export interface HeapNodeF {
	id: number;
	parent: number | null;
	label: number;
	sub: string;
	mark?: Mark;
	edgeMark?: Mark;
	edgeLabel?: string;
}
export interface HeapFrame {
	nodes: HeapNodeF[];
	title: string;
	/** Recursion stack of merge: "merge(x, y)" texts, outermost first. */
	stack: string[];
	stackTitle: string;
	legend: { mark: Mark; label: string }[];
}

const T = {
	en: { forest: 'the heaps (key; #id and dist under it)', stack: 'merge calls waiting', active: 'x: first root of the current call (after the comparison: the smaller one, it stays on top)', cand: 'y: second root of the current call', wait: 'waiting call (right edge cut)', done: 'just finished / answer', bad: 'popped' },
	vi: { forest: 'các heap (khóa; #id và dist bên dưới)', stack: 'các lời gọi merge đang chờ', active: 'x: gốc thứ nhất của lời gọi hiện tại (sau phép so sánh: gốc nhỏ hơn, ở lại trên cùng)', cand: 'y: gốc thứ hai của lời gọi hiện tại', wait: 'lời gọi đang chờ (cạnh phải bị cắt)', done: 'vừa xong / đáp án', bad: 'bị lấy ra' },
} satisfies Record<Lang, Record<string, string>>;

export function drawForest(f: Forest, lang: Lang, marks: Record<number, Mark>, waiting: number[], calls: [number, number][], removed = 0): HeapFrame {
	const cut = new Set(waiting);
	const parent = new Map<number, number>();
	const side = new Map<number, string>();
	for (let v = 1; v <= f.n; v++) {
		if (f.dead[v]) continue;
		if (f.lc[v] && !f.dead[f.lc[v]]) parent.set(f.lc[v], v), side.set(f.lc[v], 'L');
		if (f.rc[v] && !cut.has(v) && !f.dead[f.rc[v]]) parent.set(f.rc[v], v), side.set(f.rc[v], 'R');
	}
	const nodes: HeapNodeF[] = [];
	const visit = (v: number) => {
		const p = parent.get(v) ?? null;
		nodes.push({ id: v, parent: p, label: f.key[v], sub: `#${v} d${f.dist[v]}`, mark: marks[v], edgeLabel: side.get(v) === 'R' ? 'R' : undefined, edgeMark: p !== null && side.get(v) === 'R' && marks[v] ? 'visited' : undefined });
		if (f.lc[v] && parent.get(f.lc[v]) === v) visit(f.lc[v]);
		if (f.rc[v] && parent.get(f.rc[v]) === v) visit(f.rc[v]);
	};
	for (let v = 1; v <= f.n; v++) if (!f.dead[v] && !parent.has(v)) visit(v);
	if (removed) nodes.push({ id: removed, parent: null, label: f.key[removed], sub: `#${removed}`, mark: 'bad' });
	const used = new Set(Object.values(marks));
	if (removed) used.add('bad');
	const legend = (
		[
			['active', T[lang].active],
			['candidate', T[lang].cand],
			['visited', T[lang].wait],
			['done', T[lang].done],
			['bad', T[lang].bad],
		] as [Mark, string][]
	)
		.filter(([m]) => used.has(m))
		.map(([mark, label]) => ({ mark, label }));
	return { nodes, title: T[lang].forest, stack: calls.map(([x, y]) => `merge(#${x}, #${y})`), stackTitle: T[lang].stack, legend };
}

function* mergeSteps(f: Forest, x: number, y: number, lang: Lang, waiting: number[], calls: [number, number][], removed: number): Generator<Step<HeapFrame>, number> {
	if (!x || !y) {
		const r = x | y;
		const mk: Record<number, Mark> = {};
		for (const w of waiting) mk[w] = 'visited';
		if (r) mk[r] = 'done';
		yield { state: drawForest(f, lang, mk, waiting, calls, removed), line: L.empty, msg: r ? 'm.empty' : 'm.both', vars: { x, y }, args: { r, k: f.key[r] ?? 0 } };
		return r;
	}
	const swapped = f.before(y, x);
	if (swapped) [x, y] = [y, x];
	const marks: Record<number, Mark> = { [x]: 'active', [y]: 'candidate' };
	for (const w of waiting) marks[w] = 'visited';
	yield { state: drawForest(f, lang, marks, waiting, calls, removed), line: L.order, msg: swapped ? 'm.swapargs' : 'm.keep', vars: { x, y }, args: { kx: f.key[x], ky: f.key[y], r: f.rc[x] } };
	waiting.push(x);
	calls.push([f.rc[x], y]);
	yield { state: drawForest(f, lang, { ...marks, [x]: 'visited', ...(f.rc[x] ? { [f.rc[x]]: 'active' } : {}) }, waiting, calls, removed), line: L.recurse, msg: f.rc[x] ? 'm.down' : 'm.downnull', vars: { x, y }, args: { kx: f.key[x], r: f.rc[x], kr: f.key[f.rc[x]] ?? 0, ky: f.key[y] } };
	const sub = yield* mergeSteps(f, f.rc[x], y, lang, waiting, calls, removed);
	calls.pop();
	waiting.pop();
	f.rc[x] = sub;
	const back: Record<number, Mark> = { [x]: 'active', [sub]: 'done' };
	for (const w of waiting) back[w] = 'visited';
	const dl = f.dist[f.lc[x]];
	const dr = f.dist[f.rc[x]];
	if (dl < dr) {
		[f.lc[x], f.rc[x]] = [f.rc[x], f.lc[x]];
		yield { state: drawForest(f, lang, back, waiting, calls, removed), line: L.swap, msg: 'm.swapkids', vars: { x }, args: { kx: f.key[x], dl, dr } };
	} else {
		yield { state: drawForest(f, lang, back, waiting, calls, removed), line: L.swap, msg: 'm.noswap', vars: { x }, args: { kx: f.key[x], dl, dr } };
	}
	f.dist[x] = f.dist[f.rc[x]] + 1;
	const fin: Record<number, Mark> = { [x]: 'done' };
	for (const w of waiting) fin[w] = 'visited';
	yield { state: drawForest(f, lang, fin, waiting, calls, removed), line: L.dist, msg: 'm.dist', vars: { x }, args: { kx: f.key[x], d: f.dist[x], dr: f.dist[f.rc[x]] } };
	return x;
}

export function* heapSteps(input: HeapInput, lang: Lang): Generator<Step<HeapFrame>> {
	const f = new Forest(input.keys);
	yield { state: drawForest(f, lang, {}, [], []), msg: 'init', args: { n: f.n, m: input.ops.length } };
	for (const op of input.ops) {
		if (op.t === 1) {
			const x = f.rootOf(op.x);
			const y = f.rootOf(op.y);
			const mk: Record<number, Mark> = {};
			if (x) mk[x] = 'active';
			if (y && y !== x) mk[y] = 'candidate';
			if (!x || !y || x === y) {
				yield { state: drawForest(f, lang, mk, [], []), line: L.meldSkip, msg: x && y ? 'meld.same' : 'meld.dead', vars: { x, y }, args: { a: op.x, b: op.y } };
				continue;
			}
			yield { state: drawForest(f, lang, mk, [], [[x, y]]), line: L.meld, msg: 'meld.roots', vars: { x, y }, args: { a: op.x, b: op.y, kx: f.key[x], ky: f.key[y] } };
			const r = yield* mergeSteps(f, x, y, lang, [], [[x, y]], 0);
			f.fa[x] = f.fa[y] = r;
			yield { state: drawForest(f, lang, { [r]: 'done' }, [], []), line: L.meldSet, msg: 'meld.done', vars: { r }, args: { k: f.key[r], d: f.dist[r] } };
		} else {
			const r = f.rootOf(op.x);
			if (!r) {
				yield { state: drawForest(f, lang, {}, [], []), line: L.pop, msg: 'pop.dead', vars: { r }, args: { a: op.x } };
				continue;
			}
			f.dead[r] = true;
			yield { state: drawForest(f, lang, {}, [], [], r), line: L.popDead, msg: 'pop.root', vars: { r }, args: { a: op.x, k: f.key[r], l: f.lc[r], rr: f.rc[r] } };
			const c = yield* mergeSteps(f, f.lc[r], f.rc[r], lang, [], [[f.lc[r], f.rc[r]]], r);
			f.fa[r] = f.fa[c] = c;
			f.lc[r] = f.rc[r] = 0;
			yield { state: drawForest(f, lang, c ? { [c]: 'done' } : {}, [], []), line: L.popFa, msg: c ? 'pop.done' : 'pop.empty', vars: { r, c }, args: { k: f.key[r], kc: f.key[c] ?? 0 } };
		}
	}
	yield { state: drawForest(f, lang, {}, [], []), msg: 'end', args: { out: runOps(input).join(' ') || '—' } };
}

export const messages: Messages = {
	en: {
		init: '{n} items, each its own heap (a single node, dist 1). Then {m} operations.',
		'meld.roots': 'meld({a}, {b}): root_of gives the roots #{x} (key {kx}) and #{y} (key {ky}): two different heaps, so merge them.',
		'meld.same': 'meld({a}, {b}): both items are in the heap with root #{x}: nothing to do.',
		'meld.dead': 'meld({a}, {b}): one of the items was already popped (root_of = 0): ignored.',
		'meld.done': 'Done: the root is #{r} (key {k}, dist {d}); both old roots now point to it in the DSU.',
		'm.keep': 'merge(#{x}, #{y}): key {kx} ≤ {ky}, so #{x} stays the root of the result.',
		'm.swapargs': 'merge: the second root has the smaller key ({kx} < {ky}): swap the arguments, #{x} stays on top.',
		'm.down': 'Recurse on the right spine only: merge the right child #{r} (key {kr}) with #{y} (key {ky}). The right edge of #{x} waits for the result.',
		'm.downnull': '#{x} has no right child: merge(0, #{y}) will simply return #{y}.',
		'm.empty': 'One argument is empty: return #{r} (key {k}) unchanged.',
		'm.both': 'Both arguments are empty: return 0.',
		'm.swapkids': 'Back at #{x} (key {kx}): dist(left) = {dl} < dist(right) = {dr}: swap the children so the left one has the larger dist.',
		'm.noswap': 'Back at #{x} (key {kx}): dist(left) = {dl} ≥ dist(right) = {dr}: the leftist property holds, no swap.',
		'm.dist': 'dist(#{x}) = dist(right child) + 1 = {dr} + 1 = {d}.',
		'pop.root': 'pop({a}): the root #{r} holds the minimum {k}. Mark it dead and merge its two children.',
		'pop.dead': 'pop({a}): item {a} was already popped: the statement prints -1.',
		'pop.done': 'Printed {k}. The new root is #{c} (key {kc}); fa[#{r}] = fa[#{c}] = #{c}, so items that pointed to #{r} still find their heap.',
		'pop.empty': 'Printed {k}. The heap is now empty.',
		end: 'All operations done. Printed: {out}.',
	},
	vi: {
		init: '{n} phần tử, mỗi phần tử là một heap riêng (một nút, dist 1). Sau đó là {m} thao tác.',
		'meld.roots': 'meld({a}, {b}): root_of cho hai gốc #{x} (khóa {kx}) và #{y} (khóa {ky}): hai heap khác nhau, nên trộn chúng.',
		'meld.same': 'meld({a}, {b}): hai phần tử cùng ở heap có gốc #{x}: không làm gì.',
		'meld.dead': 'meld({a}, {b}): một trong hai phần tử đã bị lấy ra (root_of = 0): bỏ qua.',
		'meld.done': 'Xong: gốc là #{r} (khóa {k}, dist {d}); trong DSU, cả hai gốc cũ giờ đều trỏ tới nó.',
		'm.keep': 'merge(#{x}, #{y}): khóa {kx} ≤ {ky}, nên #{x} là gốc của kết quả.',
		'm.swapargs': 'merge: gốc thứ hai có khóa nhỏ hơn ({kx} < {ky}): đổi chỗ hai tham số, #{x} ở trên cùng.',
		'm.down': 'Chỉ đệ quy theo xương sống phải: trộn con phải #{r} (khóa {kr}) với #{y} (khóa {ky}). Cạnh phải của #{x} chờ kết quả.',
		'm.downnull': '#{x} không có con phải: merge(0, #{y}) sẽ trả về ngay #{y}.',
		'm.empty': 'Một tham số rỗng: trả về #{r} (khóa {k}) nguyên vẹn.',
		'm.both': 'Cả hai tham số đều rỗng: trả về 0.',
		'm.swapkids': 'Quay về #{x} (khóa {kx}): dist(trái) = {dl} < dist(phải) = {dr}: đổi hai con để con trái có dist lớn hơn.',
		'm.noswap': 'Quay về #{x} (khóa {kx}): dist(trái) = {dl} ≥ dist(phải) = {dr}: tính chất lệch trái vẫn đúng, không đổi.',
		'm.dist': 'dist(#{x}) = dist(con phải) + 1 = {dr} + 1 = {d}.',
		'pop.root': 'pop({a}): gốc #{r} giữ giá trị nhỏ nhất {k}. Đánh dấu nó đã xóa và trộn hai con của nó.',
		'pop.dead': 'pop({a}): phần tử {a} đã bị lấy ra trước đó: đề bài in -1.',
		'pop.done': 'In {k}. Gốc mới là #{c} (khóa {kc}); fa[#{r}] = fa[#{c}] = #{c}, nên các phần tử từng trỏ tới #{r} vẫn tìm được heap của mình.',
		'pop.empty': 'In {k}. Heap giờ rỗng.',
		end: 'Hết thao tác. Đã in: {out}.',
	},
};

// ---------------------------------------------------------------- demo

export function formatOps(ops: Op[]) {
	return ops.map((o) => (o.t === 1 ? `1 ${o.x} ${o.y}` : `2 ${o.x}`)).join(', ');
}

export function parseOps(raw: string, n: number): Op[] | null {
	const parts = raw.split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean);
	if (!parts.length || parts.length > 12) return null;
	const ops: Op[] = [];
	for (const p of parts) {
		const v = parseNumbers(p);
		if (!v || v.some((x) => !Number.isInteger(x))) return null;
		if (v[0] === 1 && v.length === 3 && v[1] >= 1 && v[1] <= n && v[2] >= 1 && v[2] <= n) ops.push({ t: 1, x: v[1], y: v[2] });
		else if (v[0] === 2 && v.length === 2 && v[1] >= 1 && v[1] <= n) ops.push({ t: 2, x: v[1] });
		else return null;
	}
	return ops;
}

export const leftistDemo: EngineDemo<HeapInput, HeapFrame> = {
	id: 'leftist',
	code: LEFTIST_CODE,
	messages,
	errors: {
		en: { keys: 'Keys: 1 to 10 integers from 0 to 99 (item i gets the i-th key).', ops: 'Operations: 1 to 12, separated by commas: "1 x y" (meld) or "2 x" (pop), with 1 ≤ x, y ≤ n.' },
		vi: { keys: 'Khóa: từ 1 đến 10 số nguyên trong 0..99 (phần tử i nhận khóa thứ i).', ops: 'Thao tác: từ 1 đến 12, cách nhau bởi dấu phẩy: "1 x y" (trộn) hoặc "2 x" (lấy ra), với 1 ≤ x, y ≤ n.' },
	},
	fields: [
		{ key: 'keys', label: { en: 'Keys of items 1..n', vi: 'Khóa của phần tử 1..n' }, hint: { en: 'up to 10', vi: 'tối đa 10' } },
		{ key: 'ops', label: { en: 'Operations', vi: 'Thao tác' }, hint: { en: '"1 x y" or "2 x", comma-separated', vi: '"1 x y" hoặc "2 x", cách nhau bởi dấu phẩy' } },
	],
	example: EXAMPLE,
	random: (rnd) => {
		const n = randInt(rnd, 5, 9);
		const keys = Array.from({ length: n }, () => randInt(rnd, 1, 30));
		const ops: Op[] = [];
		const m = randInt(rnd, 6, 10);
		for (let k = 0; k < m; k++) {
			if (rnd() < 0.7) ops.push({ t: 1, x: randInt(rnd, 1, n), y: randInt(rnd, 1, n) });
			else ops.push({ t: 2, x: randInt(rnd, 1, n) });
		}
		return { keys, ops };
	},
	format: (s) => ({ keys: s.keys.join(' '), ops: formatOps(s.ops) }),
	parse: (raw) => {
		const k = parseNumbers(raw.keys ?? '');
		if (!k || k.length < 1 || k.length > 10 || k.some((x) => !Number.isInteger(x) || x < 0 || x > 99)) return { ok: false, error: 'keys' };
		const ops = parseOps(raw.ops ?? '', k.length);
		if (!ops) return { ok: false, error: 'ops' };
		return { ok: true, value: { keys: k, ops } };
	},
	run: (input, lang) => heapSteps(input, lang),
};

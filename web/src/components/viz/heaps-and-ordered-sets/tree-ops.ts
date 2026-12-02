/**
 * Models of the Heaps And Ordered Sets page (also used by the STL page): a binary max-heap (the layout of
 * std::priority_queue) with sift-up / sift-down, and the lower_bound walk down a binary search tree (the
 * layout of std::set). Both yield frames drawn as a tree (TreeView) plus the array / sorted order (ArrayStrip).
 * The code panels are the textbook routines; heap.test.ts checks them against priority_queue / sorted order.
 */
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { lineFinder, parseNumbers, randInt, type EngineDemo } from '../kit/stepper/demo';

export interface TreeNodeF {
	id: number;
	parent: number | null;
	label: number | string;
	sub?: string;
	mark?: Mark;
	edgeMark?: Mark;
	edgeLabel?: string;
}
export interface TreeFrame {
	nodes: TreeNodeF[];
	treeTitle: string;
	/** The array below the tree (heap: the vector; BST: the sorted order). */
	values: number[];
	marks: Record<number, Mark | undefined>;
	arrayTitle: string;
}

const L = {
	en: { heap: 'max-heap as a tree', vec: 'the same heap as a vector (index under each cell)', bst: 'set<int> as a binary search tree', sorted: 'in-order = sorted order' },
	vi: { heap: 'max-heap dạng cây', vec: 'cùng heap đó dạng vector (chỉ số dưới mỗi ô)', bst: 'set<int> dạng cây tìm kiếm nhị phân', sorted: 'thứ tự giữa = thứ tự tăng dần' },
} satisfies Record<Lang, Record<string, string>>;

// ---------------------------------------------------------------- heap

export const HEAP_CODE = `void push(vector<int>& h, int x) {
    h.push_back(x);
    int i = h.size() - 1;
    while (i > 0 && h[(i - 1) / 2] < h[i]) {
        swap(h[(i - 1) / 2], h[i]);
        i = (i - 1) / 2;
    }
}

void pop(vector<int>& h) {         // removes h[0], the maximum
    h[0] = h.back();
    h.pop_back();
    int i = 0;
    while (true) {
        int l = 2 * i + 1, r = l + 1, big = i;
        if (l < (int)h.size() && h[l] > h[big]) big = l;
        if (r < (int)h.size() && h[r] > h[big]) big = r;
        if (big == i) break;
        swap(h[i], h[big]);
        i = big;
    }
}`;

export interface HeapInput {
	push: number[];
	pops: number;
}
export const HEAP_EXAMPLE: HeapInput = { push: [5, 9, 2, 7], pops: 1 };

/** Plain model (no frames): the heap after pushes and pops, plus the number of swaps of each operation. */
export function heapRun({ push, pops }: HeapInput) {
	const h: number[] = [];
	const swaps: number[] = [];
	const popped: number[] = [];
	for (const x of push) {
		h.push(x);
		let i = h.length - 1;
		let s = 0;
		while (i > 0 && h[(i - 1) >> 1] < h[i]) {
			[h[(i - 1) >> 1], h[i]] = [h[i], h[(i - 1) >> 1]];
			i = (i - 1) >> 1;
			s++;
		}
		swaps.push(s);
	}
	for (let k = 0; k < pops && h.length; k++) {
		popped.push(h[0]);
		h[0] = h[h.length - 1];
		h.pop();
		let i = 0;
		let s = 0;
		for (;;) {
			const l = 2 * i + 1;
			const r = l + 1;
			let big = i;
			if (l < h.length && h[l] > h[big]) big = l;
			if (r < h.length && h[r] > h[big]) big = r;
			if (big === i) break;
			[h[i], h[big]] = [h[big], h[i]];
			i = big;
			s++;
		}
		swaps.push(s);
	}
	return { heap: h, swaps, popped };
}

function heapFrame(h: number[], marks: Record<number, Mark | undefined>, lang: Lang): TreeFrame {
	return {
		nodes: h.map((v, i) => ({ id: i, parent: i === 0 ? null : (i - 1) >> 1, label: v, sub: `[${i}]`, mark: marks[i] })),
		treeTitle: L[lang].heap,
		values: [...h],
		marks: { ...marks },
		arrayTitle: L[lang].vec,
	};
}

function* heapSteps({ push, pops }: HeapInput, lang: Lang): Generator<Step<TreeFrame>> {
	const line = lineFinder(HEAP_CODE);
	const h: number[] = [];
	yield { state: heapFrame(h, {}, lang), msg: 'init', args: { n: push.length, pops } };
	for (const x of push) {
		h.push(x);
		let i = h.length - 1;
		yield { state: heapFrame(h, { [i]: 'active' }, lang), line: line('h.push_back(x);'), msg: 'append', vars: { x, i }, args: { x, i } };
		while (i > 0 && h[(i - 1) >> 1] < h[i]) {
			const p = (i - 1) >> 1;
			yield { state: heapFrame(h, { [i]: 'active', [p]: 'visited' }, lang), line: line('while (i > 0 && h[(i - 1) / 2] < h[i])'), msg: 'up.cmp', vars: { i, p }, args: { x: h[i], i, p, y: h[p] } };
			[h[p], h[i]] = [h[i], h[p]];
			i = p;
			yield { state: heapFrame(h, { [i]: 'active' }, lang), line: line('swap(h[(i - 1) / 2], h[i]);'), msg: 'up.swap', vars: { i }, args: { x: h[i], i } };
		}
		const why = i === 0 ? 'up.root' : 'up.stop';
		const p = (i - 1) >> 1;
		yield { state: heapFrame(h, { [i]: 'done', ...(i > 0 ? { [p]: 'visited' } : {}) }, lang), line: line('while (i > 0 && h[(i - 1) / 2] < h[i])'), msg: why, vars: { i }, args: { x: h[i], i, p, y: i > 0 ? h[p] : 0 } };
	}
	for (let k = 0; k < pops && h.length; k++) {
		const top = h[0];
		const last = h[h.length - 1];
		h[0] = last;
		h.pop();
		if (!h.length) {
			yield { state: heapFrame(h, {}, lang), line: line('h.pop_back();'), msg: 'pop.empty', args: { top } };
			continue;
		}
		yield { state: heapFrame(h, { 0: 'active' }, lang), line: line('h[0] = h.back();'), msg: 'pop.move', vars: { top }, args: { top, last } };
		let i = 0;
		for (;;) {
			const l = 2 * i + 1;
			const r = l + 1;
			let big = i;
			if (l < h.length && h[l] > h[big]) big = l;
			if (r < h.length && h[r] > h[big]) big = r;
			const kids: Record<number, Mark> = {};
			if (l < h.length) kids[l] = 'visited';
			if (r < h.length) kids[r] = 'visited';
			if (big === i) {
				yield { state: heapFrame(h, { ...kids, [i]: 'done' }, lang), line: line('if (big == i) break;'), msg: l < h.length ? 'down.stop' : 'down.leaf', vars: { i }, args: { x: h[i], i } };
				break;
			}
			yield { state: heapFrame(h, { ...kids, [i]: 'active', [big]: 'candidate' }, lang), line: line('if (r < (int)h.size() && h[r] > h[big]) big = r;'), msg: 'down.cmp', vars: { i, big }, args: { x: h[i], i, big, y: h[big] } };
			[h[i], h[big]] = [h[big], h[i]];
			i = big;
			yield { state: heapFrame(h, { [i]: 'active' }, lang), line: line('swap(h[i], h[big]);'), msg: 'down.swap', vars: { i }, args: { x: h[i], i } };
		}
	}
	yield { state: heapFrame(h, h.length ? { 0: 'done' } : {}, lang), msg: h.length ? 'done' : 'done.empty', args: { top: h[0] ?? 0, n: h.length } };
}

export const heapMessages: Messages = {
	en: {
		init: 'An empty max-heap. Push {n} values one by one, then pop {pops} time(s). Parent of index i: (i − 1) / 2; children: 2i + 1 and 2i + 2.',
		append: 'push({x}): put {x} at the end, index {i} (the next free leaf, so the tree stays complete).',
		'up.cmp': 'Sift up: the parent h[{p}] = {y} is smaller than {x}: the heap property is broken on this edge.',
		'up.swap': 'Swap: {x} moves up to index {i}.',
		'up.stop': 'The parent h[{p}] = {y} ≥ {x}: stop. Every parent is ≥ its children again.',
		'up.root': '{x} reached the root (index 0): it is the new maximum.',
		'pop.move': 'pop(): the maximum {top} leaves. The last leaf {last} moves to the root, so the tree stays complete.',
		'pop.empty': 'pop(): {top} was the only element; the heap is empty.',
		'down.cmp': 'Sift down: the larger child is h[{big}] = {y} > {x}: swap with the LARGER child, so the new parent is ≥ both children.',
		'down.swap': 'Swap: {x} moves down to index {i}.',
		'down.stop': 'Both children are ≤ {x}: stop. The heap property holds everywhere.',
		'down.leaf': '{x} is a leaf (no children): stop.',
		done: 'Done. top() = h[0] = {top}, the maximum of the {n} values; the rest is only partly ordered.',
		'done.empty': 'Done: the heap is empty.',
	},
	vi: {
		init: 'Một max-heap rỗng. Đẩy {n} giá trị lần lượt, rồi pop {pops} lần. Cha của chỉ số i: (i − 1) / 2; con: 2i + 1 và 2i + 2.',
		append: 'push({x}): đặt {x} ở cuối, chỉ số {i} (lá trống tiếp theo, nên cây vẫn đầy đủ).',
		'up.cmp': 'Sift up: cha h[{p}] = {y} nhỏ hơn {x}: tính chất heap bị phá trên cạnh này.',
		'up.swap': 'Đổi chỗ: {x} đi lên chỉ số {i}.',
		'up.stop': 'Cha h[{p}] = {y} ≥ {x}: dừng. Mọi cha lại ≥ các con.',
		'up.root': '{x} lên tới gốc (chỉ số 0): nó là giá trị lớn nhất mới.',
		'pop.move': 'pop(): giá trị lớn nhất {top} bị lấy ra. Lá cuối {last} chuyển lên gốc, để cây vẫn đầy đủ.',
		'pop.empty': 'pop(): {top} là phần tử duy nhất; heap rỗng.',
		'down.cmp': 'Sift down: con lớn hơn là h[{big}] = {y} > {x}: đổi chỗ với con LỚN HƠN, để cha mới ≥ cả hai con.',
		'down.swap': 'Đổi chỗ: {x} đi xuống chỉ số {i}.',
		'down.stop': 'Cả hai con đều ≤ {x}: dừng. Tính chất heap đúng ở mọi nơi.',
		'down.leaf': '{x} là lá (không có con): dừng.',
		done: 'Xong. top() = h[0] = {top}, giá trị lớn nhất trong {n} giá trị; phần còn lại chỉ có thứ tự một phần.',
		'done.empty': 'Xong: heap rỗng.',
	},
};

export const heapDemo: EngineDemo<HeapInput, TreeFrame> = {
	id: 'heap',
	code: HEAP_CODE,
	messages: heapMessages,
	errors: {
		en: { push: 'Enter 1–15 integers in -99..99.', pops: 'Pops: an integer from 0 to the number of values.' },
		vi: { push: 'Nhập 1–15 số nguyên trong -99..99.', pops: 'Số lần pop: một số nguyên từ 0 đến số giá trị.' },
	},
	fields: [
		{ key: 'push', label: { en: 'Values to push', vi: 'Các giá trị push' }, hint: { en: '1–15 integers', vi: '1–15 số nguyên' } },
		{ key: 'pops', label: { en: 'Then pop', vi: 'Rồi pop' }, hint: { en: 'times', vi: 'lần' }, size: 'narrow' },
	],
	example: HEAP_EXAMPLE,
	random: (rnd) => {
		const n = randInt(rnd, 5, 9);
		return { push: Array.from({ length: n }, () => randInt(rnd, 1, 40)), pops: randInt(rnd, 1, 2) };
	},
	format: (s) => ({ push: s.push.join(' '), pops: String(s.pops) }),
	parse: (raw) => {
		const v = parseNumbers(raw.push ?? '');
		if (!v || v.length < 1 || v.length > 15 || v.some((x) => !Number.isInteger(x) || x < -99 || x > 99)) return { ok: false, error: 'push' };
		const p = Number((raw.pops ?? '').trim() || '0');
		if (!Number.isInteger(p) || p < 0 || p > v.length) return { ok: false, error: 'pops' };
		return { ok: true, value: { push: v, pops: p } };
	},
	run: (input, lang) => heapSteps(input, lang),
};

// ---------------------------------------------------------------- BST lower_bound walk

export const BST_CODE = `// std::set is a balanced binary search tree; lower_bound(x) walks one root-to-leaf path
Node* lower_bound(Node* t, int x) {
    Node* ans = nullptr;                    // nullptr plays the role of end()
    while (t != nullptr) {
        if (t->key >= x) { ans = t; t = t->left; }   // t is a candidate; look for a smaller one
        else t = t->right;                           // t and its left subtree are < x
    }
    return ans;
}`;

export interface BstInput {
	values: number[];
	x: number;
}
export const BST_EXAMPLE: BstInput = { values: [1, 3, 4, 6, 7, 8, 10], x: 5 };

/** Balanced BST over sorted distinct values: the middle is the root (index-based ids). */
export function buildBst(values: number[]) {
	const parent: (number | null)[] = new Array(values.length).fill(null);
	const left: number[] = new Array(values.length).fill(-1);
	const right: number[] = new Array(values.length).fill(-1);
	const rec = (lo: number, hi: number, par: number | null): number => {
		if (lo > hi) return -1;
		const m = (lo + hi) >> 1;
		parent[m] = par;
		left[m] = rec(lo, m - 1, m);
		right[m] = rec(m + 1, hi, m);
		return m;
	};
	const root = rec(0, values.length - 1, null);
	return { root, parent, left, right };
}

/** The walk: visited node indices, the answer index (-1 = end()). */
export function bstWalk({ values, x }: BstInput) {
	const t = buildBst(values);
	const path: number[] = [];
	let ans = -1;
	let v = t.root;
	while (v !== -1) {
		path.push(v);
		if (values[v] >= x) {
			ans = v;
			v = t.left[v];
		} else v = t.right[v];
	}
	return { path, ans, depth: path.length };
}

function bstFrame({ values }: BstInput, marks: Record<number, Mark | undefined>, pathEdges: Set<number>, lang: Lang): TreeFrame {
	const t = buildBst(values);
	return {
		nodes: values.map((v, i) => {
			const p = t.parent[i];
			const only = p !== null && (t.left[p] === -1 || t.right[p] === -1);
			return { id: i, parent: p, label: v, mark: marks[i], edgeMark: pathEdges.has(i) ? 'visited' : undefined, edgeLabel: only ? (t.left[p!] === i ? 'L' : 'R') : undefined };
		}),
		treeTitle: L[lang].bst,
		values: [...values],
		marks: { ...marks },
		arrayTitle: L[lang].sorted,
	};
}

function* bstSteps(input: BstInput, lang: Lang): Generator<Step<TreeFrame>> {
	const { values, x } = input;
	const line = lineFinder(BST_CODE);
	const t = buildBst(values);
	const marks: Record<number, Mark | undefined> = {};
	const edges = new Set<number>();
	yield { state: bstFrame(input, {}, edges, lang), line: line('Node* ans = nullptr;'), msg: 'bst.init', args: { x, n: values.length } };
	let ans = -1;
	let v = t.root;
	while (v !== -1) {
		if (t.parent[v] !== null) edges.add(v);
		for (const k of Object.keys(marks)) if (marks[+k] === 'active') marks[+k] = 'visited';
		if (values[v] >= x) {
			if (ans !== -1) marks[ans] = 'visited';
			ans = v;
			marks[v] = 'candidate';
			yield { state: bstFrame(input, { ...marks }, edges, lang), line: line('if (t->key >= x)'), msg: 'bst.left', vars: { key: values[v], ans: values[v] }, args: { key: values[v], x } };
			v = t.left[v];
		} else {
			marks[v] = 'visited';
			yield { state: bstFrame(input, { ...marks, [v]: 'active' }, edges, lang), line: line('else t = t->right;'), msg: 'bst.right', vars: { key: values[v], ans: ans === -1 ? 'end' : values[ans] }, args: { key: values[v], x } };
			v = t.right[v];
		}
	}
	const final: Record<number, Mark | undefined> = { ...marks };
	if (ans !== -1) final[ans] = 'done';
	yield {
		state: bstFrame(input, final, edges, lang),
		line: line('return ans;'),
		msg: ans === -1 ? 'bst.end' : 'bst.done',
		args: { x, ans: ans === -1 ? 0 : values[ans], d: edges.size + 1 },
	};
}

export const bstMessages: Messages = {
	en: {
		'bst.init': 'lower_bound({x}) on a set of {n} values: start at the root; ans = end() so far.',
		'bst.left': '{key} ≥ {x}: {key} is a candidate answer (ans = {key}); a smaller one can only be in the LEFT subtree.',
		'bst.right': '{key} < {x}: {key} and everything to its left are too small; go RIGHT.',
		'bst.done': 'Fell off the tree: lower_bound({x}) = {ans}, the last candidate. One root-to-leaf path: {d} nodes visited, O(log n).',
		'bst.end': 'Fell off the tree with no candidate: every value is < {x}, so lower_bound returns end().',
	},
	vi: {
		'bst.init': 'lower_bound({x}) trên một set {n} giá trị: bắt đầu ở gốc; tạm thời ans = end().',
		'bst.left': '{key} ≥ {x}: {key} là một ứng viên (ans = {key}); ứng viên nhỏ hơn chỉ có thể nằm ở cây con TRÁI.',
		'bst.right': '{key} < {x}: {key} và mọi thứ bên trái nó đều quá nhỏ; đi sang PHẢI.',
		'bst.done': 'Ra khỏi cây: lower_bound({x}) = {ans}, ứng viên cuối cùng. Một đường từ gốc xuống lá: đã thăm {d} nút, O(log n).',
		'bst.end': 'Ra khỏi cây mà không có ứng viên: mọi giá trị đều < {x}, nên lower_bound trả về end().',
	},
};

export const bstDemo: EngineDemo<BstInput, TreeFrame> = {
	id: 'bst',
	code: BST_CODE,
	messages: bstMessages,
	errors: {
		en: { values: 'Enter 1–15 integers in -99..99 (duplicates are merged: it is a set).', x: 'x: one integer.' },
		vi: { values: 'Nhập 1–15 số nguyên trong -99..99 (giá trị trùng được gộp: đây là set).', x: 'x: một số nguyên.' },
	},
	fields: [
		{ key: 'values', label: { en: 'Set values', vi: 'Giá trị của set' }, hint: { en: 'sorted automatically', vi: 'tự sắp xếp' } },
		{ key: 'x', label: { en: 'x', vi: 'x' }, size: 'narrow' },
	],
	example: BST_EXAMPLE,
	random: (rnd) => {
		const s = new Set<number>();
		const n = randInt(rnd, 6, 12);
		while (s.size < n) s.add(randInt(rnd, 1, 40));
		return { values: [...s].sort((a, b) => a - b), x: randInt(rnd, 0, 42) };
	},
	format: (s) => ({ values: s.values.join(' '), x: String(s.x) }),
	parse: (raw) => {
		const v = parseNumbers(raw.values ?? '');
		if (!v || v.length < 1 || v.length > 15 || v.some((x) => !Number.isInteger(x) || x < -99 || x > 99)) return { ok: false, error: 'values' };
		const x = Number((raw.x ?? '').trim());
		if ((raw.x ?? '').trim() === '' || !Number.isInteger(x) || Math.abs(x) > 999) return { ok: false, error: 'x' };
		return { ok: true, value: { values: [...new Set(v)].sort((a, b) => a - b), x } };
	},
	run: (input, lang) => bstSteps(input, lang),
};

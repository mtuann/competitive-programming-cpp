import type { Mark } from '../kit/marks';
import type { Messages, Step } from '../kit/types';

/** The article's worked example: a = [2, 1, 3, 4, 5, 7, 6, 8], query [2, 7), then set a[3] = 10. */
export const EXAMPLE_VALUES = [2, 1, 3, 4, 5, 7, 6, 8];
export const EXAMPLE_QUERY: [number, number] = [2, 7];
export const EXAMPLE_UPDATE = { pos: 3, value: 10 };

export type Op = 'build' | 'query' | 'update';

/**
 * Iterative (bottom-up) layout from the template: node 1 is the root, node i has children 2i and 2i + 1,
 * and leaf n + i stores a[i]. tree[0] is unused.
 */
export interface SegTreeState {
	n: number;
	a: number[];
	tree: number[];
	/** Nodes whose value has not been computed yet (only during build). */
	unknown: number[];
	nodeMarks: Record<number, Mark>;
	/** Mark for the edge from a node's parent down to that node. */
	edgeMarks: Record<number, Mark>;
	/** Marks for array cells (0-based). */
	cellMarks: Record<number, Mark>;
	/** Small labels above nodes: loop variables that point at them (l, r, pos, i). */
	badges: Record<number, string>;
	result: number | null;
}

/** 1-based line of the first line in `code` containing `needle` (0 when absent). */
export function lineOf(code: string, needle: string): number {
	return code.split('\n').findIndex((l) => l.includes(needle)) + 1;
}

/** Extracts `struct SegTree { ... };` from the template so the code panel follows the repository file. */
export function extractStruct(template: string): string {
	const start = template.indexOf('struct SegTree');
	const end = template.indexOf('\n};', start);
	if (start < 0 || end < 0) return template;
	return template.slice(start, end + 3);
}

export const isPowerOfTwo = (n: number) => n > 0 && (n & (n - 1)) === 0;

/** Pads with zeros up to the next power of two so the iterative layout is a perfect binary tree. */
export function padToPowerOfTwo(values: number[]): number[] {
	let n = 1;
	while (n < values.length) n *= 2;
	return [...values, ...Array<number>(n - values.length).fill(0)];
}

/** Half-open array range [lo, hi) covered by node i in a perfect tree with n leaves. */
export function nodeRange(i: number, n: number): [number, number] {
	const depth = Math.floor(Math.log2(i));
	const size = n >> depth;
	const lo = (i - (1 << depth)) * size;
	return [lo, lo + size];
}

export const depthOf = (i: number) => Math.floor(Math.log2(i));

export function buildTree(a: number[]): number[] {
	const n = a.length;
	const tree = Array<number>(2 * n).fill(0);
	for (let i = 0; i < n; i++) tree[n + i] = a[i];
	for (let i = n - 1; i > 0; i--) tree[i] = tree[2 * i] + tree[2 * i + 1];
	return tree;
}

function base(a: number[], tree: number[]): SegTreeState {
	return {
		n: a.length,
		a: [...a],
		tree: [...tree],
		unknown: [],
		nodeMarks: {},
		edgeMarks: {},
		cellMarks: {},
		badges: {},
		result: null,
	};
}

function markCells(marks: Record<number, Mark>, [lo, hi]: [number, number], mark: Mark) {
	for (let k = lo; k < hi; k++) marks[k] = mark;
}

export function* build(values: number[], code: string): Generator<Step<SegTreeState>> {
	const a = [...values];
	const n = a.length;
	const tree = Array<number>(2 * n).fill(0);
	const lines = { leaf: lineOf(code, 'tree[n + i] = a[i]'), inner: lineOf(code, 'tree[i] = tree[i << 1]') };
	const unknown = new Set(Array.from({ length: n - 1 }, (_, k) => k + 1));
	for (let i = 0; i < n; i++) tree[n + i] = a[i];
	{
		const s = base(a, tree);
		s.unknown = [...unknown];
		for (let i = n; i < 2 * n; i++) s.nodeMarks[i] = 'active';
		markCells(s.cellMarks, [0, n], 'active');
		yield { state: s, line: lines.leaf, msg: 'b.leaves', vars: { n, first: n, last: 2 * n - 1 } };
	}
	for (let i = n - 1; i > 0; i--) {
		tree[i] = tree[2 * i] + tree[2 * i + 1];
		unknown.delete(i);
		const s = base(a, tree);
		s.unknown = [...unknown];
		for (let j = i + 1; j < 2 * n; j++) s.nodeMarks[j] = 'visited';
		s.nodeMarks[i] = 'active';
		s.edgeMarks[2 * i] = 'active';
		s.edgeMarks[2 * i + 1] = 'active';
		s.badges[i] = 'i';
		markCells(s.cellMarks, nodeRange(i, n), 'active');
		const [lo, hi] = nodeRange(i, n);
		yield {
			state: s,
			line: lines.inner,
			msg: 'b.inner',
			vars: { i, [`tree[${2 * i}]`]: tree[2 * i], [`tree[${2 * i + 1}]`]: tree[2 * i + 1], [`tree[${i}]`]: tree[i] },
			args: { left: 2 * i, right: 2 * i + 1, x: tree[2 * i], y: tree[2 * i + 1], value: tree[i], lo, hi },
		};
	}
	const s = base(a, tree);
	for (let j = 1; j < 2 * n; j++) s.nodeMarks[j] = 'done';
	yield { state: s, msg: 'b.done', vars: { n, nodes: 2 * n - 1, 'tree[1]': tree[1] }, args: { inner: n - 1, root: tree[1] } };
}

export function* query(values: number[], ql: number, qr: number, code: string): Generator<Step<SegTreeState>> {
	const a = [...values];
	const n = a.length;
	const tree = buildTree(a);
	const lines = {
		start: lineOf(code, 'long long result = 0'),
		loop: lineOf(code, 'for (l += n, r += n'),
		checkL: lineOf(code, 'if (l & 1)'),
		takeL: lineOf(code, 'result += tree[l++]'),
		checkR: lineOf(code, 'if (r & 1)'),
		takeR: lineOf(code, 'result += tree[--r]'),
		ret: lineOf(code, 'return result'),
	};
	const taken: number[] = [];
	let result = 0;
	let l = ql;
	let r = qr;

	/** Draws taken nodes, the still-uncovered frontier [l, r) at the current level, and the current node. */
	const draw = (current: number | null, showL: number | null, showR: number | null): SegTreeState => {
		const s = base(a, tree);
		s.result = result;
		for (let k = 0; k < n; k++) if (k < ql || k >= qr) s.cellMarks[k] = 'muted';
		for (let v = l; v < r; v++) {
			s.nodeMarks[v] = 'range';
			markCells(s.cellMarks, nodeRange(v, n), 'range');
		}
		for (const v of taken) {
			s.nodeMarks[v] = 'done';
			markCells(s.cellMarks, nodeRange(v, n), 'done');
		}
		if (current !== null) {
			s.nodeMarks[current] = 'active';
			markCells(s.cellMarks, nodeRange(current, n), 'active');
		}
		const sameLevel = (v: number) => v >= 1 && v < 2 * n && showL !== null && depthOf(v) === depthOf(showL);
		if (showL !== null && showL >= 1 && showL < 2 * n) s.badges[showL] = 'l';
		if (showR !== null && sameLevel(showR)) s.badges[showR] = s.badges[showR] ? 'l = r' : 'r';
		return s;
	};

	{
		const s = base(a, tree);
		s.result = 0;
		for (let k = 0; k < n; k++) s.cellMarks[k] = k >= ql && k < qr ? 'range' : 'muted';
		yield { state: s, line: lines.start, msg: 'q.start', vars: { l: ql, r: qr, result }, args: { last: qr - 1 } };
	}

	l += n;
	r += n;
	yield {
		state: draw(null, l, r),
		line: lines.loop,
		msg: 'q.init',
		vars: { l, r, result },
		args: { ql, qr, n, last: r - 1 },
	};

	while (l < r) {
		if (l & 1) {
			result += tree[l];
			taken.push(l);
			const [lo, hi] = nodeRange(l, n);
			yield {
				state: draw(l, l, r),
				line: lines.takeL,
				msg: 'q.takeL',
				vars: { l, r, [`tree[${l}]`]: tree[l], result },
				args: { node: l, lo, hi },
			};
			l += 1;
		} else {
			yield { state: draw(l, l, r), line: lines.checkL, msg: 'q.skipL', vars: { l, r, result }, args: { node: l } };
		}
		if (l < r) {
			if (r & 1) {
				r -= 1;
				result += tree[r];
				taken.push(r);
				const [lo, hi] = nodeRange(r, n);
				yield {
					state: draw(r, l, r),
					line: lines.takeR,
					msg: 'q.takeR',
					vars: { l, r, [`tree[${r}]`]: tree[r], result },
					args: { node: r, old: r + 1, lo, hi },
				};
			} else {
				yield {
					state: draw(r - 1, l, r),
					line: lines.checkR,
					msg: 'q.skipR',
					vars: { l, r, result },
					args: { node: r - 1 },
				};
			}
		}
		l >>= 1;
		r >>= 1;
		yield {
			state: draw(null, l, r),
			line: lines.loop,
			msg: l < r ? 'q.up' : 'q.upEnd',
			vars: { l, r, result },
			args: { last: r - 1 },
		};
	}

	const s = draw(null, null, null);
	for (let k = ql; k < qr; k++) s.cellMarks[k] = 'done';
	yield {
		state: s,
		line: lines.ret,
		msg: 'q.done',
		vars: { result },
		args: { ql, qr, nodes: taken.length, terms: taken.map((v) => tree[v]).join(' + ') || '0', cells: qr - ql },
	};
}

export function* update(values: number[], pos: number, value: number, code: string): Generator<Step<SegTreeState>> {
	const a = [...values];
	const n = a.length;
	const tree = buildTree(a);
	const lines = {
		header: lineOf(code, 'void set_value('),
		leaf: lineOf(code, 'tree[pos] = value'),
		inner: lineOf(code, 'tree[pos] = tree[pos << 1]'),
		loop: lineOf(code, 'for (pos >>= 1'),
	};
	const old = a[pos];
	const path: number[] = [];

	{
		const s = base(a, tree);
		s.cellMarks[pos] = 'active';
		yield { state: s, line: lines.header, msg: 'u.start', vars: { pos, value }, args: { old } };
	}

	a[pos] = value;
	let p = pos + n;
	tree[p] = value;
	path.push(p);
	{
		const s = base(a, tree);
		s.cellMarks[pos] = 'active';
		s.nodeMarks[p] = 'active';
		s.badges[p] = 'pos';
		yield { state: s, line: lines.leaf, msg: 'u.leaf', vars: { pos: p, [`tree[${p}]`]: value }, args: { i: pos, n, value } };
	}

	for (p >>= 1; p > 0; p >>= 1) {
		const before = tree[p];
		tree[p] = tree[2 * p] + tree[2 * p + 1];
		const s = base(a, tree);
		s.cellMarks[pos] = 'visited';
		for (const v of path) s.nodeMarks[v] = 'visited';
		s.nodeMarks[p] = 'active';
		s.edgeMarks[2 * p] = 'active';
		s.edgeMarks[2 * p + 1] = 'active';
		s.badges[p] = 'pos';
		path.push(p);
		yield {
			state: s,
			line: lines.inner,
			msg: 'u.inner',
			vars: { pos: p, [`tree[${2 * p}]`]: tree[2 * p], [`tree[${2 * p + 1}]`]: tree[2 * p + 1], [`tree[${p}]`]: tree[p] },
			args: { left: 2 * p, right: 2 * p + 1, x: tree[2 * p], y: tree[2 * p + 1], before, value: tree[p] },
		};
	}

	const s = base(a, tree);
	s.cellMarks[pos] = 'done';
	for (const v of path) s.nodeMarks[v] = 'done';
	for (const v of path) if (v > 1) s.edgeMarks[v] = 'done';
	yield { state: s, line: lines.loop, msg: 'u.done', vars: { pos: 0 }, args: { count: path.length, n } };
}

export const messages: Messages = {
	en: {
		'b.leaves': 'Leaves first: tree[n + i] = a[i], so a[0..{n}) lands in nodes {first}..{last}, left to right.',
		'b.inner':
			'tree[{i}] = tree[{left}] + tree[{right}] = {x} + {y} = {value}: the sum of a[{lo}..{hi}). Going from n − 1 down to 1, both children are always ready.',
		'b.done': 'Built: {inner} internal nodes, each computed once, so build is O(n). The root tree[1] = {root} is the total.',
		'q.start': 'Query the sum of a[{l}..{r}) — half-open, so positions {l}..{last}. result = 0.',
		'q.init': 'Jump to the leaves: l = {ql} + {n} = {l}, r = {qr} + {n} = {r}. Nodes {l}..{last} (blue) still need to be covered.',
		'q.takeL':
			'l = {node} is odd, a right child: its parent also covers cells left of the range. So add tree[{node}] (a[{lo}..{hi})) now: result = {result}.',
		'q.skipL': 'l = {node} is even, a left child: its parent covers it together with its sibling, so leave it to the level above.',
		'q.takeR':
			'r = {old} is odd, so node {node} is a left child whose parent sticks out to the right. Add tree[--r] = tree[{node}] (a[{lo}..{hi})): result = {result}.',
		'q.skipR': 'r = {r} is even: node {node} is a right child fully inside, so its parent can cover it. Nothing to add on the right.',
		'q.up': 'Go up one level: l >>= 1, r >>= 1 → l = {l}, r = {r}. Nodes {l}..{last} cover what is still missing.',
		'q.upEnd': 'Go up one level: l = {l}, r = {r}. Now l ≥ r, nothing is left to cover, so the loop stops.',
		'q.done': 'sum a[{ql}..{qr}) = {terms} = {result}, from {nodes} nodes instead of {cells} cells.',
		'u.start': 'set_value({pos}, {value}): a[{pos}] changes from {old} to {value}. Only nodes whose range contains {pos} must change.',
		'u.leaf': 'The leaf of a[{i}] is node {i} + {n} = {pos}: write tree[{pos}] = {value}.',
		'u.inner': 'pos >>= 1 → {pos}. Recompute tree[{pos}] = tree[{left}] + tree[{right}] = {x} + {y} = {value} (was {before}).',
		'u.done': 'pos = 0: past the root. Only {count} nodes changed (one per level, log₂ {n} + 1); the rest of the tree is untouched.',
	},
	vi: {
		'b.leaves': 'Điền lá trước: tree[n + i] = a[i], nên a[0..{n}) nằm ở các nút {first}..{last}, từ trái sang phải.',
		'b.inner':
			'tree[{i}] = tree[{left}] + tree[{right}] = {x} + {y} = {value}: tổng của a[{lo}..{hi}). Đi từ n − 1 về 1 nên hai con luôn được tính trước.',
		'b.done': 'Xong: {inner} nút trong, mỗi nút tính đúng một lần, nên build là O(n). Gốc tree[1] = {root} là tổng cả mảng.',
		'q.start': 'Truy vấn tổng a[{l}..{r}) — nửa mở, tức các vị trí {l}..{last}. result = 0.',
		'q.init': 'Nhảy xuống lá: l = {ql} + {n} = {l}, r = {qr} + {n} = {r}. Các nút {l}..{last} (màu xanh) cần được phủ.',
		'q.takeL':
			'l = {node} lẻ, là con phải: nút cha của nó còn phủ cả ô bên trái đoạn truy vấn. Vậy cộng tree[{node}] (a[{lo}..{hi})) ngay: result = {result}.',
		'q.skipL': 'l = {node} chẵn, là con trái: nút cha phủ nó cùng với nút anh em, nên để tầng trên xử lý.',
		'q.takeR':
			'r = {old} lẻ, nên nút {node} là con trái có nút cha lấn ra bên phải. Cộng tree[--r] = tree[{node}] (a[{lo}..{hi})): result = {result}.',
		'q.skipR': 'r = {r} chẵn: nút {node} là con phải nằm trọn trong đoạn, nút cha có thể phủ nó. Bên phải không cộng gì.',
		'q.up': 'Lên một tầng: l >>= 1, r >>= 1 → l = {l}, r = {r}. Các nút {l}..{last} phủ phần còn thiếu.',
		'q.upEnd': 'Lên một tầng: l = {l}, r = {r}. Giờ l ≥ r, không còn gì để phủ, vòng lặp dừng.',
		'q.done': 'Tổng a[{ql}..{qr}) = {terms} = {result}, chỉ dùng {nodes} nút thay vì {cells} ô.',
		'u.start': 'set_value({pos}, {value}): a[{pos}] đổi từ {old} thành {value}. Chỉ những nút có đoạn chứa vị trí {pos} phải thay đổi.',
		'u.leaf': 'Lá của a[{i}] là nút {i} + {n} = {pos}: gán tree[{pos}] = {value}.',
		'u.inner': 'pos >>= 1 → {pos}. Tính lại tree[{pos}] = tree[{left}] + tree[{right}] = {x} + {y} = {value} (trước đó là {before}).',
		'u.done': 'pos = 0: đã qua gốc. Chỉ {count} nút thay đổi (mỗi tầng một nút, log₂ {n} + 1); phần còn lại của cây giữ nguyên.',
	},
};

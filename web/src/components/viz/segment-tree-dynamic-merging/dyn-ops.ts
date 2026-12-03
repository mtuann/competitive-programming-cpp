/**
 * The Dynamic Segment Tree page's visualizer: runs `add` and `query` of templates/data-structures/dynamic-segment-tree.cpp
 * on a small range [1, N] (N <= 16). Only created nodes are drawn; the number above a node is its pool index (node 0 is the
 * null node and is never drawn). Operations: "add p d" (a[p] += d) and "sum l r" (inclusive). figures.ts picks steps.
 */
import template from '../../../../../templates/data-structures/dynamic-segment-tree.cpp?raw';
import { extractBlock, lineTable, randInt, type EngineDemo } from '../kit/stepper/demo';
import type { Lang, Messages } from '../kit/types';
import { stErrors } from '../engines/segment-tree/labels';
import { SegCanvas, type Chip, type LegendItem, type Mark, type StFrame, type StShape, type StShapeNode, type StStep } from '../engines/segment-tree/types';

export type DynOp = { kind: 'add'; p: number; d: number } | { kind: 'sum'; l: number; r: number };
export interface DynInput {
	/** The index range is [1, N]. */
	N: number;
	ops: DynOp[];
}

/** add and query of the template (its private part). */
export const DYN_CODE = extractBlock(template, 'int add(int v, long long tl', '};');
export const DYN_LINES = lineTable(DYN_CODE, {
	addHead: 'int add(int v, long long tl',
	create: 'if (v == 0) v = new_node();',
	leaf: 'sum[v] += delta;',
	left: 'int c = add(L[v], tl, tm, pos, delta);',
	right: 'int c = add(R[v], tm + 1, tr, pos, delta);',
	pull: 'sum[v] = sum[L[v]] + sum[R[v]];',
	qHead: 'long long query(int v, long long tl',
	qNull: 'if (v == 0 || r < tl || tr < l) {',
	qFull: 'return sum[v];',
	qMid: 'return query(L[v], tl, tm, l, r) + query(R[v], tm + 1, tr, l, r);',
});

export const EXAMPLE: DynInput = {
	N: 16,
	ops: [
		{ kind: 'add', p: 3, d: 1 },
		{ kind: 'add', p: 11, d: 1 },
		{ kind: 'add', p: 12, d: 1 },
		{ kind: 'sum', l: 2, r: 12 },
	],
};

/** Brute force: the answers of the sum operations, in order. */
export function bruteDyn({ N, ops }: DynInput): number[] {
	const a = Array(N + 1).fill(0);
	const out: number[] = [];
	for (const o of ops) {
		if (o.kind === 'add') a[o.p] += o.d;
		else out.push(a.slice(o.l, o.r + 1).reduce((x, y) => x + y, 0));
	}
	return out;
}

/** Nodes of the union of k root-to-leaf paths in a tree of height h: level d holds at most min(2^d, k). */
export function nodeBound(k: number, h: number): number {
	let s = 0;
	for (let d = 0; d <= h; d += 1) s += Math.min(2 ** d, k);
	return s;
}

/** Smallest h with 2^h >= n (the height of a tree over n positions). */
export function ceilLog2(n: number): number {
	let h = 0;
	while (2 ** h < n) h += 1;
	return h;
}

export const formatDyn = (ops: DynOp[]) => ops.map((o) => (o.kind === 'add' ? `add ${o.p} ${o.d}` : `sum ${o.l} ${o.r}`)).join('; ');

export function parseDynOps(raw: string, N: number): DynOp[] | null {
	const parts = raw.split(';').map((p) => p.trim()).filter(Boolean);
	if (parts.length < 1 || parts.length > 6) return null;
	const ops: DynOp[] = [];
	for (const p of parts) {
		const tok = p.split(/[\s,]+/);
		const nums = tok.slice(1).map((s) => (/^-?\d+$/.test(s) ? Number(s) : NaN));
		if (nums.length !== 2 || nums.some((v) => Number.isNaN(v))) return null;
		if (tok[0] === 'add' && nums[0] >= 1 && nums[0] <= N && nums[1] >= -9 && nums[1] <= 9) ops.push({ kind: 'add', p: nums[0], d: nums[1] });
		else if (tok[0] === 'sum' && nums[0] >= 1 && nums[0] <= nums[1] && nums[1] <= N) ops.push({ kind: 'sum', l: nums[0], r: nums[1] });
		else return null;
	}
	return ops;
}

interface PoolNode {
	tl: number;
	tr: number;
	L: number;
	R: number;
	sum: number;
	parent: number;
	depth: number;
}

const cseg = (l: number, r: number) => (l === r ? `[${l}]` : `[${l},${r}]`);

const T = {
	en: { tree: 'dynamic sum tree over [1, {N}] (number above a node = pool index)', array: 'a (0 where nothing was added)', stack: 'call stack', answer: 'answer', created: 'nodes created', full: 'full tree', active: 'being visited', path: 'on the call path', newNode: 'created by this add', partial: 'partial overlap: go into the children', used: 'fully covered: used as is', pruned: 'outside the query' },
	vi: { tree: 'cây tổng động trên [1, {N}] (số trên nút = chỉ số trong pool)', array: 'a (bằng 0 nếu chưa cộng gì)', stack: 'ngăn xếp lời gọi', answer: 'kết quả', created: 'số nút đã tạo', full: 'cây đầy đủ', active: 'đang xét', path: 'trên đường gọi', newNode: 'được tạo bởi lần add này', partial: 'giao một phần: đi xuống các con', used: 'nằm trọn trong đoạn: lấy luôn', pruned: 'nằm ngoài đoạn hỏi' },
} satisfies Record<Lang, Record<string, string>>;

export function* dynRun({ N, ops }: DynInput, lang: Lang): Generator<StStep> {
	const t = T[lang];
	const pool: PoolNode[] = [{ tl: 0, tr: 0, L: 0, R: 0, sum: 0, parent: 0, depth: 0 }]; // index 0 = null
	const a = Array(N + 1).fill(0);
	let root = 0;
	const fullNodes = 2 * N - 1;

	const shape = (): StShape => {
		const nodes: StShapeNode[] = [];
		for (let id = 1; id < pool.length; id += 1) {
			const x = pool[id];
			const children = [x.L, x.R].filter((c) => c !== 0);
			const cover = Array.from({ length: x.tr - x.tl + 1 }, (_, i) => x.tl - 1 + i);
			nodes.push({ id, l: x.tl - 1, r: x.tr - 1, cover, parent: x.parent === 0 ? null : x.parent, children, depth: x.depth, leaf: x.tl === x.tr });
		}
		return { layout: 'recursive', n: N, split: 'closed', base: 1, nodes, byId: new Map(nodes.map((x) => [x.id, x])), root: 1 };
	};
	const c = new SegCanvas(shape(), { title: t.tree.replace('{N}', String(N)), interval: 'closed' });
	const stack: Chip[] = [];
	let op: DynOp | null = null;
	let acc = 0;
	let accItems: Chip[] = [];
	let used: number[] = [];
	let visited = 0;
	let createdNow: number[] = [];
	const answers: number[] = [];
	const legend = (): LegendItem[] =>
		op?.kind === 'sum'
			? [
					{ mark: 'candidate', label: t.partial },
					{ mark: 'done', label: t.used },
					{ mark: 'muted', label: t.pruned },
				]
			: [
					{ mark: 'active', label: t.active },
					{ mark: 'visited', label: t.path },
					{ mark: 'done', label: t.newNode },
				];
	const frame = (cur?: number): StFrame => {
		c.shape = shape();
		c.values = {};
		for (let id = 1; id < pool.length; id += 1) c.values[id] = pool[id].sum;
		const marks: Record<number, Mark | undefined> = {};
		let bracket: StFrame['array']['bracket'] = null;
		if (op?.kind === 'sum') bracket = { from: op.l - 1, to: op.r - 1, label: cseg(op.l, op.r) };
		else if (op?.kind === 'add') marks[op.p - 1] = 'active';
		return c.frame({
			legend: legend(),
			array: { title: t.array, values: a.slice(1), marks, bracket },
			pointers: cur ? { [cur]: { text: `#${cur}`, mark: 'active' } } : {},
			acc: op?.kind === 'sum' ? { title: `${t.answer} = ${acc}`, items: accItems } : undefined,
			stack: { title: t.stack, items: stack },
			stats: [
				{ label: t.created, value: pool.length - 1 },
				{ label: t.full, value: fullNodes },
			],
			result: { answers: [...answers], nodes: pool.length - 1, used: [...used], visited, root, sums: pool.map((x) => x.sum) },
		});
	};

	function* add(v: number, tl: number, tr: number, pos: number, delta: number, parent: number, depth: number): Generator<StStep, number> {
		const seg = cseg(tl, tr);
		if (v === 0) {
			pool.push({ tl, tr, L: 0, R: 0, sum: 0, parent, depth });
			v = pool.length - 1;
			if (parent !== 0) {
				// link now so the drawing shows the new child (the template links it when the call returns)
				if (tl === pool[parent].tl) pool[parent].L = v;
				else pool[parent].R = v;
			} else root = v;
			createdNow.push(v);
			stack.push({ text: `#${v}`, sub: seg, mark: 'active' });
			c.mark(v, 'active');
			yield { state: frame(v), line: DYN_LINES.create, msg: 'a.create', vars: { v, tl, tr }, args: { v, seg, total: pool.length - 1 } };
		} else {
			stack.push({ text: `#${v}`, sub: seg, mark: 'active' });
			c.mark(v, 'active');
			yield { state: frame(v), line: DYN_LINES.create, msg: 'a.exists', vars: { v, tl, tr }, args: { v, seg } };
		}
		if (tl === tr) {
			pool[v].sum += delta;
			a[pos] += delta;
			yield { state: frame(v), line: DYN_LINES.leaf, msg: 'a.leaf', vars: { v, 'sum[v]': pool[v].sum }, args: { v, pos, d: delta, s: pool[v].sum } };
			c.mark(v, createdNow.includes(v) ? 'done' : 'visited');
			stack.pop();
			return v;
		}
		const tm = Math.floor((tl + tr) / 2);
		const goLeft = pos <= tm;
		const child = goLeft ? pool[v].L : pool[v].R;
		c.mark(v, 'visited');
		stack[stack.length - 1].mark = 'candidate';
		yield {
			state: frame(v),
			line: goLeft ? DYN_LINES.left : DYN_LINES.right,
			msg: child === 0 ? (goLeft ? 'a.leftNew' : 'a.rightNew') : goLeft ? 'a.left' : 'a.right',
			vars: { v, tl, tr, tm, pos },
			args: { v, tm, pos, half: goLeft ? cseg(tl, tm) : cseg(tm + 1, tr), child },
		};
		const got: number = goLeft ? yield* add(child, tl, tm, pos, delta, v, depth + 1) : yield* add(child, tm + 1, tr, pos, delta, v, depth + 1);
		if (goLeft) pool[v].L = got;
		else pool[v].R = got;
		stack[stack.length - 1].mark = 'active';
		const before = pool[v].sum;
		pool[v].sum = pool[pool[v].L].sum + pool[pool[v].R].sum;
		c.mark(v, 'active');
		yield {
			state: frame(v),
			line: DYN_LINES.pull,
			msg: 'a.pull',
			vars: { v, 'sum[v]': pool[v].sum },
			args: { v, seg, l: pool[v].L, r: pool[v].R, a: pool[pool[v].L].sum, b: pool[pool[v].R].sum, s: pool[v].sum, before },
		};
		c.mark(v, createdNow.includes(v) ? 'done' : 'visited');
		stack.pop();
		return v;
	}

	function* query(v: number, tl: number, tr: number, l: number, r: number, parent: number, side: 'L' | 'R' | ''): Generator<StStep> {
		const seg = cseg(tl, tr);
		const lr = cseg(l, r);
		if (v === 0) {
			// the null node: nothing to draw; the parent stays highlighted
			yield { state: frame(parent || undefined), line: DYN_LINES.qNull, msg: 'q.null', vars: { v: 0, tl, tr }, args: { seg, side: side === 'L' ? (lang === 'en' ? 'left' : 'trái') : lang === 'en' ? 'right' : 'phải', p: parent } };
			return;
		}
		visited += 1;
		stack.push({ text: `#${v}`, sub: seg, mark: 'active' });
		if (r < tl || tr < l) {
			c.mark(v, 'muted');
			yield { state: frame(v), line: DYN_LINES.qNull, msg: 'q.out', vars: { v, tl, tr, l, r }, args: { v, seg, lr } };
			stack.pop();
			return;
		}
		if (l <= tl && tr <= r) {
			acc += pool[v].sum;
			used.push(v);
			accItems.push({ text: String(pool[v].sum), sub: `#${v}: ${seg}`, mark: 'done' });
			c.mark(v, 'done');
			yield { state: frame(v), line: DYN_LINES.qFull, msg: 'q.full', vars: { v, tl, tr, l, r }, args: { v, seg, lr, val: pool[v].sum, acc } };
			stack.pop();
			return;
		}
		c.mark(v, 'candidate');
		yield { state: frame(v), line: DYN_LINES.qMid, msg: 'q.partial', vars: { v, tl, tr, l, r }, args: { v, seg, lr, val: pool[v].sum } };
		stack[stack.length - 1].mark = 'candidate';
		const tm = Math.floor((tl + tr) / 2);
		yield* query(pool[v].L, tl, tm, l, r, v, 'L');
		yield* query(pool[v].R, tm + 1, tr, l, r, v, 'R');
		stack.pop();
	}

	yield { state: frame(), line: DYN_LINES.addHead, msg: 'start', args: { N, full: fullNodes } };
	for (const o of ops) {
		op = o;
		c.clearMarks();
		if (o.kind === 'add') {
			createdNow = [];
			const before = pool.length - 1;
			yield { state: frame(), line: DYN_LINES.addHead, msg: 'a.start', args: { p: o.p, d: o.d } };
			root = yield* add(root, 1, N, o.p, o.d, 0, 0);
			c.clearMarks();
			for (const id of createdNow) c.mark(id, 'done');
			yield { state: frame(), line: DYN_LINES.addHead, msg: 'a.done', args: { p: o.p, made: pool.length - 1 - before, total: pool.length - 1, full: fullNodes } };
		} else {
			acc = 0;
			accItems = [];
			used = [];
			visited = 0;
			yield { state: frame(), line: DYN_LINES.qHead, msg: 'q.start', args: { l: o.l, r: o.r } };
			yield* query(root, 1, N, o.l, o.r, 0, '');
			answers.push(acc);
			yield { state: frame(), line: DYN_LINES.qMid, msg: 'q.done', vars: { answer: acc }, args: { l: o.l, r: o.r, answer: acc, pieces: used.length, visited, total: pool.length - 1 } };
		}
	}
	op = null;
	c.clearMarks();
	yield { state: frame(), msg: 'end', args: { answers: answers.join(', ') || '—', total: pool.length - 1, full: fullNodes } };
}

export const dynMessages: Messages = {
	en: {
		start: 'An empty dynamic tree over [1, {N}]: root = 0 (null), no node exists yet. A full tree would have {full} nodes.',
		'a.start': 'add({p}, {d}): walk from the root to position {p}, creating every missing node on the way.',
		'a.create': 'The call got v = 0 (no node here): new_node() creates #{v} for {seg}. Nodes in the pool: {total}.',
		'a.exists': 'Node #{v} for {seg} already exists: reuse it.',
		'a.left': 'tm = {tm} and {pos} ≤ tm: go left to {half}, the existing node #{child}.',
		'a.right': 'tm = {tm} and {pos} > tm: go right to {half}, the existing node #{child}.',
		'a.leftNew': 'tm = {tm} and {pos} ≤ tm: go left to {half}; L[#{v}] = 0, so that node is created next.',
		'a.rightNew': 'tm = {tm} and {pos} > tm: go right to {half}; R[#{v}] = 0, so that node is created next.',
		'a.leaf': 'Leaf #{v} is position {pos}: sum += {d}, now {s}.',
		'a.pull': 'Back at #{v} ({seg}): sum = sum[#{l}] + sum[#{r}] = {a} + {b} = {s}. A missing child is node 0, whose sum is 0.',
		'a.done': 'add({p}) done: {made} new nodes, {total} in the pool (a full tree has {full}).',
		'q.start': 'query({l}, {r}): the sum of a[{l}..{r}]. Missing subtrees are all zeros.',
		'q.null': 'The {side} child of #{p} ({seg}) is node 0: nothing was ever added there, return 0 at once.',
		'q.out': 'Node #{v} ({seg}) misses {lr}: return 0.',
		'q.full': 'Node #{v} ({seg}) lies inside {lr}: return its sum {val}. Answer so far: {acc}.',
		'q.partial': 'Node #{v} ({seg}) is partly inside {lr}: ask both children.',
		'q.done': 'query({l}, {r}) = {answer}: {pieces} nodes used as they are, {visited} existing nodes visited, out of {total}.',
		end: 'All operations done. Answers: {answers}. The pool holds {total} nodes instead of {full}.',
	},
	vi: {
		start: 'Cây động rỗng trên [1, {N}]: root = 0 (null), chưa có nút nào. Một cây đầy đủ sẽ có {full} nút.',
		'a.start': 'add({p}, {d}): đi từ gốc xuống vị trí {p}, tạo mọi nút còn thiếu trên đường đi.',
		'a.create': 'Lời gọi nhận v = 0 (chưa có nút): new_node() tạo #{v} cho {seg}. Số nút trong pool: {total}.',
		'a.exists': 'Nút #{v} cho {seg} đã có: dùng lại.',
		'a.left': 'tm = {tm} và {pos} ≤ tm: sang trái vào {half}, nút #{child} đã có.',
		'a.right': 'tm = {tm} và {pos} > tm: sang phải vào {half}, nút #{child} đã có.',
		'a.leftNew': 'tm = {tm} và {pos} ≤ tm: sang trái vào {half}; L[#{v}] = 0 nên nút đó sẽ được tạo ngay sau đây.',
		'a.rightNew': 'tm = {tm} và {pos} > tm: sang phải vào {half}; R[#{v}] = 0 nên nút đó sẽ được tạo ngay sau đây.',
		'a.leaf': 'Lá #{v} là vị trí {pos}: sum += {d}, giờ là {s}.',
		'a.pull': 'Quay lại #{v} ({seg}): sum = sum[#{l}] + sum[#{r}] = {a} + {b} = {s}. Con còn thiếu là nút 0, có tổng 0.',
		'a.done': 'Xong add({p}): {made} nút mới, trong pool có {total} nút (cây đầy đủ có {full}).',
		'q.start': 'query({l}, {r}): tổng a[{l}..{r}]. Cây con còn thiếu toàn số 0.',
		'q.null': 'Con {side} của #{p} ({seg}) là nút 0: chưa từng cộng gì vào đó, trả về 0 ngay.',
		'q.out': 'Nút #{v} ({seg}) không giao {lr}: trả về 0.',
		'q.full': 'Nút #{v} ({seg}) nằm trọn trong {lr}: trả về tổng {val}. Kết quả tạm thời: {acc}.',
		'q.partial': 'Nút #{v} ({seg}) giao một phần với {lr}: hỏi cả hai con.',
		'q.done': 'query({l}, {r}) = {answer}: lấy luôn {pieces} nút, thăm {visited} nút đã có, trên tổng số {total}.',
		end: 'Xong mọi thao tác. Các kết quả: {answers}. Pool giữ {total} nút thay vì {full}.',
	},
};

export const dynErrors: Messages = {
	en: {
		...stErrors.en,
		N: 'N is a whole number from 2 to 16.',
		ops: 'Operations are "add p d" (1 ≤ p ≤ N, -9 ≤ d ≤ 9) or "sum l r" (1 ≤ l ≤ r ≤ N), 1 to 6 of them separated by ";".',
	},
	vi: {
		...stErrors.vi,
		N: 'N là số nguyên từ 2 đến 16.',
		ops: 'Mỗi thao tác là "add p d" (1 ≤ p ≤ N, -9 ≤ d ≤ 9) hoặc "sum l r" (1 ≤ l ≤ r ≤ N), từ 1 đến 6 thao tác cách nhau bởi ";".',
	},
};

export const dynDemo: EngineDemo<DynInput, StFrame> = {
	id: 'dyn-seg',
	code: DYN_CODE,
	messages: dynMessages,
	errors: dynErrors,
	fields: [
		{ key: 'N', label: { en: 'Range [1, N]', vi: 'Đoạn [1, N]' }, hint: { en: '2–16', vi: '2–16' }, size: 'narrow' },
		{ key: 'ops', label: { en: 'Operations', vi: 'Thao tác' }, hint: { en: '"add p d; sum l r", 1–6', vi: '"add p d; sum l r", 1–6' } },
	],
	example: EXAMPLE,
	random: (rnd) => {
		const N = randInt(rnd, 8, 16);
		const ops: DynOp[] = [];
		const k = randInt(rnd, 2, 4);
		for (let i = 0; i < k; i += 1) ops.push({ kind: 'add', p: randInt(rnd, 1, N), d: randInt(rnd, 1, 3) });
		const l = randInt(rnd, 1, N - 1);
		ops.push({ kind: 'sum', l, r: randInt(rnd, l, N) });
		return { N, ops };
	},
	format: ({ N, ops }) => ({ N: String(N), ops: formatDyn(ops) }),
	parse: (raw) => {
		const s = (raw.N ?? '').trim();
		if (!/^\d+$/.test(s) || Number(s) < 2 || Number(s) > 16) return { ok: false, error: 'N' };
		const N = Number(s);
		const ops = parseDynOps(raw.ops ?? '', N);
		return ops ? { ok: true, value: { N, ops } } : { ok: false, error: 'ops' };
	},
	run: dynRun,
};

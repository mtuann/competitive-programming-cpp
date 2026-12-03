/**
 * The Segment Tree page's visualizer: a min tree over a[1..n] running the motivating problem's own code
 * (solutions/data-structures/segment-tree/dynamicrangeminimumqueries.cpp: build, update, query, 1-based, node 1
 * over [1, n]). Operations: "build", "min l r" (inclusive), "set p x". The worked example and the guided exercise
 * use this demo; figures.ts picks its steps.
 */
import solution from '../../../../../solutions/data-structures/segment-tree/dynamicrangeminimumqueries.cpp?raw';
import { extractBlock, lineTable, parseIntList, randInt, type EngineDemo } from '../kit/stepper/demo';
import type { Lang, Messages } from '../kit/types';
import { stErrors, stLabels } from '../engines/segment-tree/labels';
import { SegCanvas, showNum, type Chip, type Mark, type StFrame, type StStep } from '../engines/segment-tree/types';
import { cseg, legendOf, recShape } from '../engines/segment-tree/demos/common';

export type StOp = { kind: 'build' } | { kind: 'min'; l: number; r: number } | { kind: 'set'; p: number; x: number };
export interface StOpsInput {
	/** a[1..n] in order. */
	a: number[];
	ops: StOp[];
}

/** build, update and query of the solution (the private part of its struct). */
export const OPS_CODE = extractBlock(solution, 'void build(int v, int tl', '};');
export const OPS_LINES = lineTable(OPS_CODE, {
	buildHead: 'void build(int v, int tl',
	buildLeaf: ['void build(int v, int tl', 't[v] = a[tl];'],
	buildMid: ['void build(int v, int tl', 'int tm = (tl + tr) / 2;'],
	buildPull: ['void build(int v, int tl', 't[v] = min(t[2 * v], t[2 * v + 1]);'],
	setHead: 'void update(int v, int tl',
	setLeaf: ['void update(int v, int tl', 't[v] = val;'],
	setLeft: 'update(2 * v, tl, tm, pos, val);',
	setRight: 'update(2 * v + 1, tm + 1, tr, pos, val);',
	setPull: ['void update(int v, int tl', 't[v] = min(t[2 * v], t[2 * v + 1]);'],
	qHead: 'long long query(int v, int tl',
	qOut: ['long long query(int v, int tl', 'return INF;'],
	qFull: ['long long query(int v, int tl', 'return t[v];'],
	qMid: ['long long query(int v, int tl', 'int tm = (tl + tr) / 2;'],
	qCombine: 'return min(query(2 * v',
});

export const EXAMPLE: StOpsInput = {
	a: [5, 3, 7, 2, 6, 1, 4, 8],
	ops: [{ kind: 'build' }, { kind: 'min', l: 2, r: 7 }, { kind: 'set', p: 6, x: 9 }, { kind: 'min', l: 2, r: 7 }],
};

/** Brute force: the answers of the min operations, in order. */
export function bruteOps({ a, ops }: StOpsInput): number[] {
	const b = [...a];
	const out: number[] = [];
	for (const o of ops) {
		if (o.kind === 'set') b[o.p - 1] = o.x;
		else if (o.kind === 'min') out.push(Math.min(...b.slice(o.l - 1, o.r)));
	}
	return out;
}

export const formatOps = (ops: StOp[]) => ops.map((o) => (o.kind === 'build' ? 'build' : o.kind === 'min' ? `min ${o.l} ${o.r}` : `set ${o.p} ${o.x}`)).join('; ');

export function parseOps(raw: string, n: number): StOp[] | null {
	const parts = raw.split(';').map((p) => p.trim()).filter(Boolean);
	if (parts.length < 1 || parts.length > 5) return null;
	const ops: StOp[] = [];
	for (const p of parts) {
		const tok = p.split(/[\s,]+/);
		const nums = tok.slice(1).map((s) => (/^-?\d+$/.test(s) ? Number(s) : NaN));
		if (nums.some((v) => Number.isNaN(v))) return null;
		if (tok[0] === 'build' && nums.length === 0) ops.push({ kind: 'build' });
		else if (tok[0] === 'min' && nums.length === 2 && nums[0] >= 1 && nums[0] <= nums[1] && nums[1] <= n) ops.push({ kind: 'min', l: nums[0], r: nums[1] });
		else if (tok[0] === 'set' && nums.length === 2 && nums[0] >= 1 && nums[0] <= n && nums[1] >= -99 && nums[1] <= 99) ops.push({ kind: 'set', p: nums[0], x: nums[1] });
		else return null;
	}
	return ops;
}

export function* stOpsRun({ a, ops }: StOpsInput, lang: Lang): Generator<StStep> {
	const t = stLabels[lang];
	const n = a.length;
	const shape = recShape(n);
	const c = new SegCanvas(shape, { title: t.minTree, interval: 'closed' });
	const cur = [...a];
	const tv: number[] = Array(4 * n).fill(Infinity);
	const built = ops.length > 0 && ops[0].kind === 'build';
	// Without a leading "build" the tree starts built (the operations then run on a ready tree).
	const fill = (v: number, tl: number, tr: number): number => {
		if (tl === tr) return (tv[v] = cur[tl - 1]);
		const tm = Math.floor((tl + tr) / 2);
		return (tv[v] = Math.min(fill(2 * v, tl, tm), fill(2 * v + 1, tm + 1, tr)));
	};
	if (!built) fill(1, 1, n);
	const known = new Set<number>(built ? [] : shape.nodes.map((x) => x.id));
	const sync = () => {
		c.values = {};
		for (const x of shape.nodes) if (known.has(x.id)) c.values[x.id] = showNum(tv[x.id]);
	};
	const stack: Chip[] = [];
	let op: StOp | null = null;
	let acc = Infinity;
	let accItems: Chip[] = [];
	let used: number[] = [];
	let visited = 0;
	const answers: number[] = [];
	const legend = (kind: StOp['kind'] | undefined) =>
		kind === 'min'
			? legendOf(lang, [
					['candidate', 'partial'],
					['done', 'used'],
					['muted', 'pruned'],
				])
			: kind === 'set'
				? legendOf(lang, [
						['active', 'visit'],
						['visited', 'pathDown'],
						['done', 'path'],
					])
				: legendOf(lang, [
						['active', 'visit'],
						['visited', 'onStack'],
						['done', 'built'],
					]);
	const frame = (cur_?: number, arrayMarks: Record<number, Mark | undefined> = {}): StFrame => {
		sync();
		let bracket: StFrame['array']['bracket'] = null;
		const marks = { ...arrayMarks };
		if (op?.kind === 'min') {
			bracket = { from: op.l - 1, to: op.r - 1, label: cseg(op.l, op.r) };
			for (let i = op.l - 1; i < op.r; i += 1) marks[i] = used.some((u) => shape.byId.get(u)!.cover.includes(i)) ? 'done' : 'range';
		} else if (op?.kind === 'set') marks[op.p - 1] = 'active';
		return c.frame({
			legend: legend(op?.kind),
			array: { title: t.array, values: cur, marks, bracket },
			pointers: cur_ !== undefined ? { [cur_]: { text: `v=${cur_}`, mark: 'active' } } : {},
			edgeMarks: cur_ !== undefined && cur_ !== 1 ? { [cur_]: 'active' } : {},
			acc: op?.kind === 'min' ? { title: `${t.answer} = ${showNum(acc)}`, items: accItems } : undefined,
			stack: { title: t.stack, items: stack },
			stats:
				op?.kind === 'min'
					? [
							{ label: 'l', value: op.l },
							{ label: 'r', value: op.r },
							{ label: lang === 'en' ? 'nodes visited' : 'số nút đã thăm', value: visited },
						]
					: [],
			result: { answers: [...answers], used: [...used], tree: Object.fromEntries(shape.nodes.map((x) => [x.id, tv[x.id]])), array: [...cur] },
		});
	};

	/* ---- build ---- */
	function* build(v: number, tl: number, tr: number): Generator<StStep> {
		stack.push({ text: String(v), sub: cseg(tl, tr), mark: 'active' });
		if (tl === tr) {
			tv[v] = cur[tl - 1];
			known.add(v);
			c.mark(v, 'active');
			yield { state: frame(v, { [tl - 1]: 'active' }), line: OPS_LINES.buildLeaf, msg: 'b.leaf', vars: { v, tl, tr }, args: { v, i: tl, val: cur[tl - 1] } };
			c.mark(v, 'done');
			stack.pop();
			return;
		}
		const tm = Math.floor((tl + tr) / 2);
		c.mark(v, 'active');
		yield { state: frame(v), line: OPS_LINES.buildMid, msg: 'b.split', vars: { v, tl, tr, tm }, args: { v, seg: cseg(tl, tr), left: cseg(tl, tm), right: cseg(tm + 1, tr), l: 2 * v, r: 2 * v + 1 } };
		c.mark(v, 'visited');
		stack[stack.length - 1].mark = 'candidate';
		yield* build(2 * v, tl, tm);
		yield* build(2 * v + 1, tm + 1, tr);
		stack[stack.length - 1].mark = 'active';
		tv[v] = Math.min(tv[2 * v], tv[2 * v + 1]);
		known.add(v);
		c.mark(v, 'active');
		yield { state: frame(v), line: OPS_LINES.buildPull, msg: 'b.pull', vars: { v, 't[v]': tv[v] }, args: { v, seg: cseg(tl, tr), a: tv[2 * v], b: tv[2 * v + 1], s: tv[v] } };
		c.mark(v, 'done');
		stack.pop();
	}

	/* ---- update ---- */
	let changed = 0;
	function* update(v: number, tl: number, tr: number, pos: number, val: number): Generator<StStep> {
		stack.push({ text: String(v), sub: cseg(tl, tr), mark: 'active' });
		changed += 1;
		if (tl === tr) {
			const old = tv[v];
			tv[v] = val;
			cur[pos - 1] = val;
			c.mark(v, 'active');
			yield { state: frame(v), line: OPS_LINES.setLeaf, msg: 's.leaf', vars: { v, tl, tr }, args: { v, pos, old, val } };
			c.mark(v, 'done');
			stack.pop();
			return;
		}
		const tm = Math.floor((tl + tr) / 2);
		const goLeft = pos <= tm;
		c.mark(v, 'active');
		yield {
			state: frame(v),
			line: goLeft ? OPS_LINES.setLeft : OPS_LINES.setRight,
			msg: goLeft ? 's.left' : 's.right',
			vars: { v, tl, tr, tm, pos },
			args: { v, seg: cseg(tl, tr), tm, pos, child: goLeft ? 2 * v : 2 * v + 1, half: goLeft ? cseg(tl, tm) : cseg(tm + 1, tr) },
		};
		c.mark(v, 'visited');
		stack[stack.length - 1].mark = 'candidate';
		if (goLeft) yield* update(2 * v, tl, tm, pos, val);
		else yield* update(2 * v + 1, tm + 1, tr, pos, val);
		stack[stack.length - 1].mark = 'active';
		const before = tv[v];
		tv[v] = Math.min(tv[2 * v], tv[2 * v + 1]);
		c.mark(v, 'active');
		yield { state: frame(v), line: OPS_LINES.setPull, msg: 's.pull', vars: { v, 't[v]': tv[v] }, args: { v, seg: cseg(tl, tr), a: tv[2 * v], b: tv[2 * v + 1], s: tv[v], before } };
		c.mark(v, 'done');
		stack.pop();
	}

	/* ---- query ---- */
	function* query(v: number, tl: number, tr: number, l: number, r: number): Generator<StStep> {
		visited += 1;
		stack.push({ text: String(v), sub: cseg(tl, tr), mark: 'active' });
		const args = { v, seg: cseg(tl, tr), lr: cseg(l, r), val: showNum(tv[v]) };
		const vars = { v, tl, tr, l, r };
		if (r < tl || tr < l) {
			c.mark(v, 'muted');
			yield { state: frame(v), line: OPS_LINES.qOut, msg: 'q.out', vars, args };
			stack.pop();
			return;
		}
		if (l <= tl && tr <= r) {
			acc = Math.min(acc, tv[v]);
			used.push(v);
			accItems.push({ text: showNum(tv[v]), sub: `${v}: ${cseg(tl, tr)}`, mark: 'done' });
			c.mark(v, 'done');
			yield { state: frame(v), line: OPS_LINES.qFull, msg: 'q.full', vars, args: { ...args, acc: showNum(acc) } };
			stack.pop();
			return;
		}
		const tm = Math.floor((tl + tr) / 2);
		c.mark(v, 'candidate');
		yield { state: frame(v), line: OPS_LINES.qMid, msg: 'q.partial', vars: { ...vars, tm }, args };
		stack[stack.length - 1].mark = 'candidate';
		yield* query(2 * v, tl, tm, l, r);
		yield* query(2 * v + 1, tm + 1, tr, l, r);
		stack.pop();
	}

	yield { state: frame(), line: built ? OPS_LINES.buildHead : OPS_LINES.qHead, msg: built ? 'start.empty' : 'start.built', args: { n } };
	for (const o of ops) {
		op = o;
		c.clearMarks();
		if (o.kind === 'build') {
			yield* build(1, 1, n);
			c.clearMarks();
			yield { state: frame(), line: OPS_LINES.buildHead, msg: 'b.done', args: { nodes: known.size, n, root: showNum(tv[1]) } };
		} else if (o.kind === 'set') {
			changed = 0;
			yield { state: frame(), line: OPS_LINES.setHead, msg: 's.start', args: { p: o.p, x: o.x } };
			if (!known.has(1)) {
				// a set before the build: build first (the tree must exist)
				fill(1, 1, n);
				for (const x of shape.nodes) known.add(x.id);
			}
			yield* update(1, 1, n, o.p, o.x);
			c.clearMarks();
			yield { state: frame(), line: OPS_LINES.setHead, msg: 's.done', args: { p: o.p, x: o.x, changed } };
		} else {
			if (!known.has(1)) {
				fill(1, 1, n);
				for (const x of shape.nodes) known.add(x.id);
			}
			acc = Infinity;
			accItems = [];
			used = [];
			visited = 0;
			yield { state: frame(), line: OPS_LINES.qHead, msg: 'q.start', args: { l: o.l, r: o.r } };
			yield* query(1, 1, n, o.l, o.r);
			answers.push(acc);
			yield { state: frame(), line: OPS_LINES.qCombine, msg: 'q.done', vars: { answer: showNum(acc) }, args: { l: o.l, r: o.r, answer: showNum(acc), pieces: used.length, visited } };
		}
	}
	op = null;
	c.clearMarks();
	yield { state: frame(), msg: 'end', args: { answers: answers.map(showNum).join(', ') || '—' } };
}

export const stOpsMessages: Messages = {
	en: {
		'start.empty': 'A min tree over a[1..n], n = {n}: t[v] will hold the minimum of the range of node v. Nothing is built yet.',
		'start.built': 'A min tree over a[1..n], n = {n}, already built: t[v] is the minimum of the range of node v.',
		'b.leaf': 'Node {v} is a leaf: t[{v}] = a[{i}] = {val}.',
		'b.split': 'Node {v} owns {seg}: build {left} into node {l}, then {right} into node {r}.',
		'b.pull': 'Both children of node {v} are ready: t[{v}] = min({a}, {b}) = {s}, the minimum of {seg}.',
		'b.done': 'Built: {nodes} nodes (2n − 1 for n = {n}), each computed once, O(n). The root holds the minimum of the whole array, {root}.',
		's.start': 'update({p}, {x}): set a[{p}] = {x}. Only the nodes whose range contains {p} can change. Start at the root.',
		's.left': 'Node {v} owns {seg}; tm = {tm} and {pos} ≤ tm: position {pos} is in the left half {half}, go to node {child}.',
		's.right': 'Node {v} owns {seg}; tm = {tm} and {pos} > tm: position {pos} is in the right half {half}, go to node {child}.',
		's.leaf': 'Leaf {v} is a[{pos}]: t[{v}] = {val} (was {old}).',
		's.pull': 'Back at node {v} ({seg}): t[{v}] = min({a}, {b}) = {s} (was {before}). The other child was only read.',
		's.done': 'update({p}, {x}) done: {changed} nodes on one root-to-leaf path were recomputed, O(log n).',
		'q.start': 'query({l}, {r}): the minimum of a[{l}..{r}]. Start at the root with answer = ∞ (the identity of min).',
		'q.out': 'Node {v} owns {seg}, which misses {lr}: return INF, so it cannot change the minimum.',
		'q.full': 'Node {v} owns {seg}, inside {lr}: return t[{v}] = {val} without going deeper. Answer so far: {acc}.',
		'q.partial': 'Node {v} owns {seg}, partly inside {lr}: t[{v}] = {val} may come from outside the range, so ask both children.',
		'q.done': 'query({l}, {r}) = {answer}: {pieces} fully covered nodes, {visited} nodes visited, O(log n).',
		end: 'All operations done. Answers: {answers}.',
	},
	vi: {
		'start.empty': 'Cây min trên a[1..n], n = {n}: t[v] sẽ giữ giá trị nhỏ nhất trên đoạn của nút v. Chưa dựng gì.',
		'start.built': 'Cây min trên a[1..n], n = {n}, đã dựng xong: t[v] là giá trị nhỏ nhất trên đoạn của nút v.',
		'b.leaf': 'Nút {v} là lá: t[{v}] = a[{i}] = {val}.',
		'b.split': 'Nút {v} quản lý {seg}: dựng {left} vào nút {l}, rồi {right} vào nút {r}.',
		'b.pull': 'Hai con của nút {v} đã xong: t[{v}] = min({a}, {b}) = {s}, giá trị nhỏ nhất của {seg}.',
		'b.done': 'Đã dựng: {nodes} nút (2n − 1 với n = {n}), mỗi nút tính một lần, O(n). Gốc giữ giá trị nhỏ nhất của cả mảng, {root}.',
		's.start': 'update({p}, {x}): gán a[{p}] = {x}. Chỉ những nút có đoạn chứa {p} mới có thể đổi. Bắt đầu từ gốc.',
		's.left': 'Nút {v} quản lý {seg}; tm = {tm} và {pos} ≤ tm: vị trí {pos} thuộc nửa trái {half}, đi xuống nút {child}.',
		's.right': 'Nút {v} quản lý {seg}; tm = {tm} và {pos} > tm: vị trí {pos} thuộc nửa phải {half}, đi xuống nút {child}.',
		's.leaf': 'Lá {v} là a[{pos}]: t[{v}] = {val} (trước đó là {old}).',
		's.pull': 'Quay lại nút {v} ({seg}): t[{v}] = min({a}, {b}) = {s} (trước đó là {before}). Con còn lại chỉ được đọc.',
		's.done': 'Xong update({p}, {x}): {changed} nút trên một đường từ gốc xuống lá được tính lại, O(log n).',
		'q.start': 'query({l}, {r}): giá trị nhỏ nhất của a[{l}..{r}]. Bắt đầu từ gốc với kết quả = ∞ (phần tử trung hòa của min).',
		'q.out': 'Nút {v} quản lý {seg}, không giao {lr}: trả về INF, nên không làm đổi giá trị nhỏ nhất.',
		'q.full': 'Nút {v} quản lý {seg}, nằm trọn trong {lr}: trả về t[{v}] = {val}, không đi sâu hơn. Kết quả tạm thời: {acc}.',
		'q.partial': 'Nút {v} quản lý {seg}, giao một phần với {lr}: t[{v}] = {val} có thể đến từ ngoài đoạn, nên hỏi cả hai con.',
		'q.done': 'query({l}, {r}) = {answer}: {pieces} nút nằm trọn, thăm {visited} nút, O(log n).',
		end: 'Xong mọi thao tác. Các kết quả: {answers}.',
	},
};

export const stOpsErrors: Messages = {
	en: {
		...stErrors.en,
		ops: 'Operations are "build", "min l r" (1 ≤ l ≤ r ≤ n) or "set p x" (1 ≤ p ≤ n, -99 ≤ x ≤ 99), 1 to 5 of them separated by ";".',
	},
	vi: {
		...stErrors.vi,
		ops: 'Mỗi thao tác là "build", "min l r" (1 ≤ l ≤ r ≤ n) hoặc "set p x" (1 ≤ p ≤ n, -99 ≤ x ≤ 99), từ 1 đến 5 thao tác cách nhau bởi ";".',
	},
};

export const stOpsDemo: EngineDemo<StOpsInput, StFrame> = {
	id: 'st-ops',
	code: OPS_CODE,
	messages: stOpsMessages,
	errors: stOpsErrors,
	fields: [
		{ key: 'a', label: { en: 'Array a[1..n]', vi: 'Mảng a[1..n]' }, hint: { en: '2–16 integers in -99..99', vi: '2–16 số nguyên trong -99..99' } },
		{ key: 'ops', label: { en: 'Operations', vi: 'Thao tác' }, hint: { en: '"build; min l r; set p x", 1–5', vi: '"build; min l r; set p x", 1–5' } },
	],
	example: EXAMPLE,
	random: (rnd) => {
		const n = randInt(rnd, 5, 10);
		const a = Array.from({ length: n }, () => randInt(rnd, 0, 20));
		const ops: StOp[] = [];
		const k = randInt(rnd, 2, 3);
		for (let i = 0; i < k; i += 1) {
			if (i === k - 2 && rnd() < 0.6) ops.push({ kind: 'set', p: randInt(rnd, 1, n), x: randInt(rnd, 0, 20) });
			else {
				const l = randInt(rnd, 1, n - 1);
				ops.push({ kind: 'min', l, r: randInt(rnd, l + 1, n) });
			}
		}
		return { a, ops };
	},
	format: ({ a, ops }) => ({ a: a.join(' '), ops: formatOps(ops) }),
	parse: (raw) => {
		const a = parseIntList(raw.a ?? '', { min: -99, max: 99, minCount: 2, maxCount: 16 });
		if (!a.ok) return a;
		const ops = parseOps(raw.ops ?? '', a.value.length);
		return ops ? { ok: true, value: { a: a.value, ops } } : { ok: false, error: 'ops' };
	},
	run: stOpsRun,
};

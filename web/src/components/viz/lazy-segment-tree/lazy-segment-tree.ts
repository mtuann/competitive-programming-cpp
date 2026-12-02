import type { Messages, Step } from '../kit/types';

/** Default example from the article's playground: add [2, 6) += 3, then query [3, 5). */
export const EXAMPLE_VALUES = [3, 1, 4, 1, 5, 9, 2, 6];
export const EXAMPLE_OPS = 'add 2 6 3; sum 3 5';
export const MAX_N = 12;
export const MAX_OPS = 3;

export type Op = { kind: 'add'; l: number; r: number; delta: number } | { kind: 'sum'; l: number; r: number };

export interface LazyState {
	n: number;
	/** sum[v] and lazy[v] for heap-numbered nodes (v = 1 is the root). */
	sum: number[];
	lazy: number[];
	/** [lx, rx) for every existing node v (undefined for unused indices). */
	seg: ([number, number] | undefined)[];
	/** True array values (what a brute force would hold right now). */
	a: number[];
	/** Node being processed (0 = none). */
	active: number;
	/** Nodes on the recursion stack above `active`. */
	path: number[];
	/** Nodes fully covered by the current operation (tag applied / sum returned). */
	covered: number[];
	/** Nodes rejected because they do not intersect [l, r). */
	skipped: number[];
	/** Children that just received a pushed tag. */
	pushedTo: number[];
	/** Operation in progress. */
	op: Op | null;
	/** Running answer of a sum query. */
	result: number | null;
}

/** 1-based line of the first line containing `needle` strictly after line `after` (0 when absent). */
export function lineOf(code: string, needle: string, after = 0): number {
	const lines = code.split('\n');
	for (let i = after; i < lines.length; i += 1) if (lines[i].includes(needle)) return i + 1;
	return 0;
}

/** The struct from the template, so the code panel stays in sync with the repository. */
export function extractStruct(template: string): string {
	const start = template.indexOf('struct LazySegTreeRangeAddSum');
	const end = template.indexOf('\n};', start);
	if (start < 0 || end < 0) return template;
	return template.slice(start, end + 3);
}

/** Parses "add 2 6 3; sum 3 5" into operations; returns null on any error. */
export function parseOps(text: string, n: number): Op[] | null {
	const parts = text
		.split(/[;\n]+/)
		.map((p) => p.trim())
		.filter(Boolean);
	if (parts.length === 0 || parts.length > MAX_OPS) return null;
	const ops: Op[] = [];
	for (const p of parts) {
		const [kind, ...rest] = p.split(/[\s,]+/);
		const nums = rest.map(Number);
		if (nums.some((x) => !Number.isInteger(x))) return null;
		const k = kind.toLowerCase();
		if (k === 'add' && nums.length === 3) {
			const [l, r, delta] = nums;
			if (l < 0 || r > n || l >= r || Math.abs(delta) > 99) return null;
			ops.push({ kind: 'add', l, r, delta });
		} else if (k === 'sum' && nums.length === 2) {
			const [l, r] = nums;
			if (l < 0 || r > n || l >= r) return null;
			ops.push({ kind: 'sum', l, r });
		} else return null;
	}
	return ops;
}

export function formatOps(ops: Op[]): string {
	return ops.map((o) => (o.kind === 'add' ? `add ${o.l} ${o.r} ${o.delta}` : `sum ${o.l} ${o.r}`)).join('; ');
}

const fmtDelta = (d: number) => (d >= 0 ? `+${d}` : `${d}`);
const segText = (s: [number, number]) => `[${s[0]}, ${s[1]})`;

export function* run(values: number[], ops: Op[], code: string): Generator<Step<LazyState>> {
	const n = values.length;
	const size = 4 * Math.max(n, 1);
	const sum = Array<number>(size).fill(0);
	const lazy = Array<number>(size).fill(0);
	const seg: ([number, number] | undefined)[] = Array(size).fill(undefined);
	const a = [...values];

	const build = (v: number, lx: number, rx: number) => {
		seg[v] = [lx, rx];
		if (rx - lx === 1) {
			sum[v] = a[lx];
			return;
		}
		const mx = (lx + rx) >> 1;
		build(2 * v, lx, mx);
		build(2 * v + 1, mx, rx);
		sum[v] = sum[2 * v] + sum[2 * v + 1];
	};
	build(1, 0, n);

	const addHead = lineOf(code, 'void range_add(int v');
	const sumHead = lineOf(code, 'long long range_sum(int v');
	const pushHead = lineOf(code, 'void push(int v');
	const L = {
		addOut: lineOf(code, 'if (r <= lx || rx <= l)', addHead),
		addFull: lineOf(code, 'apply(v, rx - lx, delta)', addHead),
		addPull: lineOf(code, 'pull(v);', addHead),
		push: lineOf(code, 'apply(v * 2, mx - lx, lazy[v])', pushHead),
		sumOut: lineOf(code, 'return 0;', sumHead),
		sumFull: lineOf(code, 'return sum[v];', sumHead),
		sumCombine: lineOf(code, 'return range_sum(v * 2', sumHead),
	};

	let op: Op | null = null;
	let path: number[] = [];
	let covered: number[] = [];
	let skipped: number[] = [];
	let result: number | null = null;

	const snap = (active: number, extra: Partial<LazyState> = {}): LazyState => ({
		n,
		sum: [...sum],
		lazy: [...lazy],
		seg,
		a: [...a],
		active,
		path: [...path],
		covered: [...covered],
		skipped: [...skipped],
		pushedTo: [],
		op,
		result,
		...extra,
	});

	yield { state: snap(0), msg: 'start', vars: { n, root: sum[1] } };

	/** Push step shared by both operations. Returns the step (or null when there is nothing to push). */
	function* push(v: number): Generator<Step<LazyState>> {
		if (lazy[v] === 0) return;
		const t = lazy[v];
		const c = [2 * v, 2 * v + 1];
		for (const ch of c) {
			const [cl, cr] = seg[ch]!;
			sum[ch] += t * (cr - cl);
			lazy[ch] += t;
		}
		lazy[v] = 0;
		yield {
			state: snap(v, { pushedTo: c }),
			line: L.push,
			msg: 'push',
			vars: { v, tag: fmtDelta(t), [`sum[${c[0]}]`]: sum[c[0]], [`sum[${c[1]}]`]: sum[c[1]] },
			args: { left: segText(seg[c[0]]!), right: segText(seg[c[1]]!) },
		};
	}

	function* add(v: number, l: number, r: number, delta: number): Generator<Step<LazyState>> {
		const [lx, rx] = seg[v]!;
		const s = segText([lx, rx]);
		if (r <= lx || rx <= l) {
			skipped.push(v);
			yield { state: snap(v), line: L.addOut, msg: 'add.out', vars: { v, seg: s } };
			return;
		}
		if (l <= lx && rx <= r) {
			const before = sum[v];
			sum[v] += delta * (rx - lx);
			lazy[v] += delta;
			for (let i = lx; i < rx; i += 1) a[i] += delta;
			covered.push(v);
			yield {
				state: snap(v),
				line: L.addFull,
				msg: rx - lx === 1 ? 'add.fullLeaf' : 'add.full',
				vars: { v, seg: s, [`sum[${v}]`]: sum[v], [`lazy[${v}]`]: lazy[v] },
				args: { before, delta: fmtDelta(delta), len: rx - lx, after: sum[v] },
			};
			return;
		}
		yield { state: snap(v), line: addHead, msg: lazy[v] ? 'add.partialTag' : 'add.partial', vars: { v, seg: s, [`lazy[${v}]`]: lazy[v] } };
		yield* push(v);
		path.push(v);
		yield* add(2 * v, l, r, delta);
		yield* add(2 * v + 1, l, r, delta);
		path.pop();
		const before = sum[v];
		sum[v] = sum[2 * v] + sum[2 * v + 1];
		yield {
			state: snap(v),
			line: L.addPull,
			msg: 'add.pull',
			vars: { v, seg: s, [`sum[${v}]`]: sum[v] },
			args: { left: sum[2 * v], right: sum[2 * v + 1], before, sum: sum[v] },
		};
	}

	function* query(v: number, l: number, r: number): Generator<Step<LazyState>, number> {
		const [lx, rx] = seg[v]!;
		const s = segText([lx, rx]);
		if (r <= lx || rx <= l) {
			skipped.push(v);
			yield { state: snap(v), line: L.sumOut, msg: 'sum.out', vars: { v, seg: s, result: result ?? 0 } };
			return 0;
		}
		if (l <= lx && rx <= r) {
			covered.push(v);
			result = (result ?? 0) + sum[v];
			yield {
				state: snap(v),
				line: L.sumFull,
				msg: 'sum.full',
				vars: { v, seg: s, [`sum[${v}]`]: sum[v], result },
			};
			return sum[v];
		}
		yield {
			state: snap(v),
			line: sumHead,
			msg: lazy[v] ? 'sum.partialTag' : 'sum.partial',
			vars: { v, seg: s, [`lazy[${v}]`]: lazy[v], result: result ?? 0 },
		};
		yield* push(v);
		path.push(v);
		const left = yield* query(2 * v, l, r);
		const right = yield* query(2 * v + 1, l, r);
		path.pop();
		yield {
			state: snap(v),
			line: L.sumCombine,
			msg: 'sum.combine',
			vars: { v, seg: s, result: result ?? 0 },
			args: { left, right, total: left + right },
		};
		return left + right;
	}

	for (const o of ops) {
		op = o;
		path = [];
		covered = [];
		skipped = [];
		result = null;
		if (o.kind === 'add') {
			yield { state: snap(0), line: lineOf(code, 'void range_add(int l'), msg: 'add.start', vars: { l: o.l, r: o.r, delta: o.delta } };
			yield* add(1, o.l, o.r, o.delta);
			const tags = covered.filter((v) => seg[v]![1] - seg[v]![0] > 1).length;
			yield {
				state: snap(0),
				msg: 'add.done',
				vars: { l: o.l, r: o.r, delta: o.delta },
				args: { pieces: covered.length, tags },
			};
		} else {
			result = 0;
			yield { state: snap(0), line: lineOf(code, 'long long range_sum(int l'), msg: 'sum.start', vars: { l: o.l, r: o.r, result: 0 } };
			const total = yield* query(1, o.l, o.r);
			result = total;
			yield { state: snap(0), msg: 'sum.done', vars: { l: o.l, r: o.r, result: total }, args: { pieces: covered.length } };
		}
	}
}

export const messages: Messages = {
	en: {
		start:
			'Built tree: every node shows sum[v] and its segment [lx, rx). A badge like "+3" is a pending tag: the node is already correct, its children still owe that amount.',
		'add.start': 'range_add({l}, {r}, {delta}): add {delta} to every a[i] with {l} ≤ i < {r}. Start at the root.',
		'add.out': 'Node {seg} does not touch [l, r): nothing to change, return.',
		'add.full':
			'Node {seg} lies fully inside [l, r): fix it in O(1), sum = {before} {delta}·{len} = {after}, and leave the tag {delta} for its children. Do not go deeper.',
		'add.fullLeaf': 'Leaf {seg} lies inside [l, r): sum = {before} {delta} = {after}.',
		'add.partial': 'Node {seg} overlaps [l, r) only partly, so we must go down. It has no tag, so push() has nothing to do.',
		'add.partialTag': 'Node {seg} overlaps [l, r) only partly, so we must go down. But it still holds a tag: push it first, or the children would be stale.',
		push: 'Push down: node {v} hands its tag {tag} to both children {left} and {right} (each updates its sum and keeps the tag), then clears its own tag.',
		'add.pull': 'Back at {seg}: pull, sum = {left} + {right} = {sum}, so the parent stays correct after its children changed.',
		'add.done':
			'Done. [{l}, {r}) was split into {pieces} fully covered nodes; {tags} of them now hold a tag instead of updating their whole subtree.',
		'sum.start': 'range_sum({l}, {r}): add up a[i] for {l} ≤ i < {r}. Start at the root with result = 0.',
		'sum.out': 'Node {seg} is outside [l, r): it contributes 0.',
		'sum.full': 'Node {seg} lies fully inside [l, r): its sum is correct even if it has a tag. Take it: result = {result}.',
		'sum.partial': 'Node {seg} overlaps [l, r) only partly: look at its children. No tag here, so push() has nothing to do.',
		'sum.partialTag': 'Node {seg} overlaps [l, r) only partly and holds a tag: its children are stale, so push the tag down before reading them.',
		'sum.combine': 'Back at {seg}: left part {left} + right part {right} = {total}.',
		'sum.done': 'range_sum = {result}, assembled from {pieces} fully covered nodes.',
	},
	vi: {
		start:
			'Cây đã dựng: mỗi nút ghi sum[v] và đoạn [lx, rx) của nó. Nhãn như "+3" là nhãn chờ (pending tag): bản thân nút đã đúng, các con của nó vẫn còn nợ lượng đó.',
		'add.start': 'range_add({l}, {r}, {delta}): cộng {delta} vào mọi a[i] với {l} ≤ i < {r}. Bắt đầu từ gốc.',
		'add.out': 'Nút {seg} không giao [l, r): không cần sửa gì, quay về.',
		'add.full':
			'Nút {seg} nằm trọn trong [l, r): sửa ngay trong O(1), sum = {before} {delta}·{len} = {after}, và gắn nhãn chờ {delta} cho các con. Không đi xuống nữa.',
		'add.fullLeaf': 'Lá {seg} nằm trong [l, r): sum = {before} {delta} = {after}.',
		'add.partial': 'Nút {seg} chỉ giao một phần với [l, r), nên phải đi xuống. Nút không có nhãn chờ, push() không phải làm gì.',
		'add.partialTag': 'Nút {seg} chỉ giao một phần với [l, r), nên phải đi xuống. Nhưng nút còn nhãn chờ: phải đẩy nhãn xuống trước, nếu không các con sẽ bị sai.',
		push: 'Đẩy nhãn xuống (push): nút {v} chuyển nhãn {tag} cho cả hai con {left} và {right} (mỗi con cập nhật sum và giữ nhãn), rồi xóa nhãn của chính nó.',
		'add.pull': 'Quay lại {seg}: pull, sum = {left} + {right} = {sum}, để nút cha vẫn đúng sau khi các con thay đổi.',
		'add.done':
			'Xong. Đoạn [{l}, {r}) được chia thành {pieces} nút nằm trọn; {tags} nút trong đó giữ nhãn chờ thay vì cập nhật cả cây con.',
		'sum.start': 'range_sum({l}, {r}): tính tổng a[i] với {l} ≤ i < {r}. Bắt đầu từ gốc với result = 0.',
		'sum.out': 'Nút {seg} nằm ngoài [l, r): đóng góp 0.',
		'sum.full': 'Nút {seg} nằm trọn trong [l, r): sum của nó đã đúng kể cả khi đang có nhãn. Lấy luôn: result = {result}.',
		'sum.partial': 'Nút {seg} chỉ giao một phần với [l, r): phải xét các con. Không có nhãn chờ, push() không phải làm gì.',
		'sum.partialTag': 'Nút {seg} chỉ giao một phần với [l, r) và đang giữ nhãn chờ: các con chưa được cập nhật, nên phải đẩy nhãn xuống trước khi đọc chúng.',
		'sum.combine': 'Quay lại {seg}: phần trái {left} + phần phải {right} = {total}.',
		'sum.done': 'range_sum = {result}, ghép từ {pieces} nút nằm trọn trong đoạn.',
	},
};

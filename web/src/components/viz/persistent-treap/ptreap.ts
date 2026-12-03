/**
 * Model of the Persistent Treap page: templates/data-structures/persistent-treap-list-sum.cpp step by step on the
 * Persistent List problem. Lists L1..Ln are single elements; "i+j" merges two lists (also a list with itself), "hi"
 * splits off the head of Li, "ti" its last element. Same node fields and the same order of operations as the
 * template: merge flips a coin weighted by the sizes (a seeded generator stands in for mt19937_64), split and
 * split_back copy every node they visit. Nodes are never changed after the operation that made them.
 * The drawing shows each version as its own tree, nodes labeled by value with their id; a node that appears in two
 * panels with the same id is ONE node in memory, shared by both versions.
 */
import template from '../../../../../templates/data-structures/persistent-treap-list-sum.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineTable, randInt, seeded, type EngineDemo, type ParseResult, type Stat } from '../kit/stepper/demo';
import { drawForest, type BTree } from '../balanced-bsts/bst-draw';

export const CODE = [
	extractBlock(template, 'int merge(int a, int b)'),
	extractBlock(template, 'pair<int, int> split(int v, uint64_t k)'),
	extractBlock(template, 'pair<int, int> split_back(int v, uint64_t k)'),
].join('\n');

export const L = lineTable(CODE, {
	mEmpty: 'if (!a || !b) return a ? a : b;',
	coin: 'if (rng() % (size(a) + size(b)) < size(a)) {',
	copyA: 'int c = copy(a);',
	recR: 'int r = merge(t[a].right, b);',
	copyB: 'int c = copy(b);',
	recL: 'int l = merge(a, t[b].left);',
	sCopy: ['pair<int, int> split(int v', 'int c = copy(v);'],
	sLeft: ['pair<int, int> split(int v', 'if (k <= ls) {'],
	sRight: ['pair<int, int> split(int v', 'auto [a, b] = split(t[v].right, k - ls - 1);'],
	bCopy: ['pair<int, int> split_back(int v', 'int c = copy(v);'],
	bRight: ['pair<int, int> split_back(int v', 'if (k <= rs) {'],
	bLeft: ['pair<int, int> split_back(int v', 'auto [a, b] = split_back(t[v].left, k - rs - 1);'],
});

/** "m": merge lists i and j; "h" / "t": head / tail of list i */
export interface PtOp {
	kind: 'm' | 'h' | 't';
	i: number;
	j: number;
}
export interface PtInput {
	values: number[];
	ops: PtOp[];
}
export interface PtResult {
	/** every list, 1-based (index 0 unused): its elements */
	lists: number[][];
	sums: number[];
	/** printed answers, in order */
	out: number[];
	/** nodes created by each operation */
	created: number[];
	/** total nodes (the n initial ones included) */
	nodes: number;
	/** for every list, the ids of its nodes in in-order (to check sharing) */
	ids: number[][];
}
export interface PtFrame {
	panels: { title: string; tree: BTree }[];
	stats: Stat[];
	legend: { mark: Mark; label: string }[];
	result?: PtResult;
}

const T_ = {
	en: {
		list: 'L',
		sum: 'sum',
		newNodes: 'new nodes in this operation',
		total: 'nodes in memory',
		L: { active: 'the call is at this node', visited: 'copied: the old node stays as it was', done: 'new node (a copy made by this operation)', candidate: 'shared: the same node in the old and the new version' },
	},
	vi: {
		list: 'L',
		sum: 'tổng',
		newNodes: 'số nút mới của thao tác này',
		total: 'số nút trong bộ nhớ',
		L: { active: 'lời gọi đang ở nút này', visited: 'đã sao chép: nút cũ giữ nguyên', done: 'nút mới (bản sao do thao tác này tạo)', candidate: 'dùng chung: cùng một nút trong phiên bản cũ và mới' },
	},
} as const;

export const messages: Messages = {
	en: {
		start: 'Lists L1..L{n} hold one element each (node ids 1..{n}). Operations: {ops}.',
		opMerge: 'merge L{i} and L{j}: a new list L{k}, the concatenation. L{i} and L{j} must not change.',
		opHead: 'head L{i}: split off the first element; the two parts become L{k} and L{k2}.',
		opTail: 'tail L{i}: split off the last element; the two parts become L{k} and L{k2}.',
		mEmpty: 'merge(#{a}, #{b}): one side is empty, so the other root is returned as it is: nothing is rewritten, nothing is copied.',
		coinA: 'merge(#{a}, #{b}): sizes {sa} and {sb}. The coin lands below {sa} out of {s}: #{a} (the left list\'s root) goes on top. Copy it, then merge its right subtree with #{b}.',
		coinB: 'merge(#{a}, #{b}): sizes {sa} and {sb}. The coin lands at {sa} or above out of {s}: #{b} (the right list\'s root) goes on top. Copy it, then merge #{a} with its left subtree.',
		copied: 'The copy #{c} of #{v} gets the new child and recomputes size {size} and sum {sum}. #{v} itself is untouched.',
		sLeft: 'split(#{v}, k = {k}): size(left) = {ls} and k ≤ {ls}: copy #{v} into #{c}, cut inside the left subtree.',
		sRight: 'split(#{v}, k = {k}): size(left) = {ls} and k > {ls}: copy #{v} into #{c}, it goes to the first part; cut the right subtree at {k2}.',
		bRight: 'split_back(#{v}, k = {k}): size(right) = {rs} and k ≤ {rs}: copy #{v} into #{c}, cut inside the right subtree.',
		bLeft: 'split_back(#{v}, k = {k}): size(right) = {rs} and k > {rs}: copy #{v} into #{c}, it goes to the last part; cut the left subtree at {k2}.',
		opDone: 'Done, new nodes: {made}. {res} The old lists still read the same.',
		done: 'All operations done. Printed: {out}. {nodes} nodes in memory for {lists} lists.',
	},
	vi: {
		start: 'Các danh sách L1..L{n} mỗi danh sách một phần tử (nút số 1..{n}). Các thao tác: {ops}.',
		opMerge: 'merge L{i} và L{j}: một danh sách mới L{k}, là phép nối. L{i} và L{j} không được thay đổi.',
		opHead: 'head L{i}: tách phần tử đầu; hai phần thành L{k} và L{k2}.',
		opTail: 'tail L{i}: tách phần tử cuối; hai phần thành L{k} và L{k2}.',
		mEmpty: 'merge(#{a}, #{b}): một bên rỗng, nên trả về nguyên gốc bên kia: không ghi lại gì, không sao chép gì.',
		coinA: 'merge(#{a}, #{b}): kích thước {sa} và {sb}. Đồng xu rơi dưới {sa} trên {s}: #{a} (gốc của danh sách trái) ở trên. Sao chép nó, rồi ghép cây con phải của nó với #{b}.',
		coinB: 'merge(#{a}, #{b}): kích thước {sa} và {sb}. Đồng xu rơi từ {sa} trở lên trên {s}: #{b} (gốc của danh sách phải) ở trên. Sao chép nó, rồi ghép #{a} với cây con trái của nó.',
		copied: 'Bản sao #{c} của #{v} nhận con mới và tính lại kích thước {size}, tổng {sum}. Bản thân #{v} không bị đụng tới.',
		sLeft: 'split(#{v}, k = {k}): size(left) = {ls} và k ≤ {ls}: sao chép #{v} thành #{c}, cắt bên trong cây con trái.',
		sRight: 'split(#{v}, k = {k}): size(left) = {ls} và k > {ls}: sao chép #{v} thành #{c}, nó thuộc phần đầu; cắt cây con phải tại {k2}.',
		bRight: 'split_back(#{v}, k = {k}): size(right) = {rs} và k ≤ {rs}: sao chép #{v} thành #{c}, cắt bên trong cây con phải.',
		bLeft: 'split_back(#{v}, k = {k}): size(right) = {rs} và k > {rs}: sao chép #{v} thành #{c}, nó thuộc phần cuối; cắt cây con trái tại {k2}.',
		opDone: 'Xong: {made} nút mới. {res} Các danh sách cũ vẫn đọc ra như trước.',
		done: 'Xong mọi thao tác. Đã in: {out}. {nodes} nút trong bộ nhớ cho {lists} danh sách.',
	},
};

export const errors: Messages = {
	en: {
		values: 'Values: 1 to 6 integers from 1 to 99.',
		ops: 'Operations: 1 to 8 items, "i+j" (merge), "hi" (head) or "ti" (tail), on lists that exist; head and tail need 2 or more elements; every list at most 16 elements.',
	},
	vi: {
		values: 'Giá trị: 1 đến 6 số nguyên từ 1 đến 99.',
		ops: 'Thao tác: 1 đến 8 mục, "i+j" (merge), "hi" (head) hoặc "ti" (tail), trên các danh sách đã có; head và tail cần từ 2 phần tử; mỗi danh sách tối đa 16 phần tử.',
	},
};

export const opText = (o: PtOp) => (o.kind === 'm' ? `${o.i}+${o.j}` : `${o.kind}${o.i}`);

export function* ptreapSteps(input: PtInput, lang: Lang): Generator<Step<PtFrame>> {
	const tx = T_[lang];
	const rnd = seeded(20261203);
	// node 0 = empty; fields as in the template
	const left: number[] = [0];
	const right: number[] = [0];
	const val: number[] = [0];
	const sum: number[] = [0];
	const sz: number[] = [0];
	const roots: number[] = [0];
	const created: number[] = [];
	const out: number[] = [];
	const MOD = 1000000007;
	const mk = (x: number) => {
		left.push(0), right.push(0), val.push(x), sum.push(x % MOD), sz.push(1);
		return val.length - 1;
	};
	const copy = (v: number) => {
		left.push(left[v]), right.push(right[v]), val.push(val[v]), sum.push(sum[v]), sz.push(sz[v]);
		return val.length - 1;
	};
	const pull = (v: number) => {
		sz[v] = 1 + sz[left[v]] + sz[right[v]];
		sum[v] = (val[v] + sum[left[v]] + sum[right[v]]) % MOD;
	};
	const elems = (v: number): number[] => (v ? [...elems(left[v]), val[v], ...elems(right[v])] : []);
	const idsOf = (v: number): number[] => (v ? [...idsOf(left[v]), v, ...idsOf(right[v])] : []);
	for (const x of input.values) roots.push(mk(x));

	// the panels of the current operation and the marks of this moment
	let show: number[] = [];
	let firstNew = 1;
	const legend = (['active', 'visited', 'done', 'candidate'] as const).map((m) => ({ mark: m as Mark, label: tx.L[m] }));
	const draw = (root: number, mark: (v: number) => Mark | undefined): BTree => {
		const at = new Map<string, number>();
		const st: [string, number][] = root ? [['r', root]] : [];
		while (st.length) {
			const [p, v] = st.pop()!;
			at.set(p, v);
			if (left[v]) st.push([p + '0', left[v]]);
			if (right[v]) st.push([p + '1', right[v]]);
		}
		return drawForest([
			{
				root: 'r',
				left: (p: string) => p + '0',
				right: (p: string) => p + '1',
				label: (p: string) => String(val[at.get(p)!]),
				id: (p: string) => p,
				sub: (p: string) => `#${at.get(p)}`,
				mark: (p: string) => mark(at.get(p)!),
				empty: (p: string) => !at.has(p),
			},
		]);
	};
	const title = (k: number) => {
		const e = elems(roots[k]);
		return `${tx.list}${k} = ${e.join(' ')} · ${tx.sum} ${sum[roots[k]]}`;
	};
	const frame = (marks: Record<number, Mark> = {}, final = false): PtFrame => {
		const panels = show.map((k) => ({
			title: title(k),
			tree: draw(roots[k], (v) => {
				if (marks[v]) return marks[v];
				if (!final) return undefined;
				if (v >= firstNew) return 'done';
				return sharedNow.has(v) ? 'candidate' : undefined;
			}),
		}));
		return {
			panels,
			stats: [
				{ label: tx.newNodes, value: val.length - firstNew },
				{ label: tx.total, value: val.length - 1 },
			],
			legend,
		};
	};
	// nodes of the inputs that the outputs reuse (computed when an operation ends)
	let sharedNow = new Set<number>();

	function* merge(a: number, b: number, seen: Record<number, Mark>): Generator<Step<PtFrame>, number> {
		if (!a || !b) {
			yield { state: frame({ ...seen, ...(a ? { [a]: 'active' as Mark } : {}), ...(b ? { [b]: 'active' as Mark } : {}) }), line: L.mEmpty, msg: 'mEmpty', args: { a: a || '0', b: b || '0' } };
			return a ? a : b;
		}
		const s = sz[a] + sz[b];
		const coin = Math.floor(rnd() * s);
		if (coin < sz[a]) {
			yield { state: frame({ ...seen, [a]: 'active', [b]: 'active' }), line: L.coin, msg: 'coinA', vars: { coin }, args: { a, b, sa: sz[a], sb: sz[b], s } };
			const c = copy(a);
			const r = yield* merge(right[a], b, { ...seen, [a]: 'visited' });
			right[c] = r;
			pull(c);
			yield { state: frame({ ...seen, [a]: 'visited', [c]: 'done' }), line: L.recR, msg: 'copied', args: { c, v: a, size: sz[c], sum: sum[c] } };
			return c;
		}
		yield { state: frame({ ...seen, [a]: 'active', [b]: 'active' }), line: L.coin, msg: 'coinB', vars: { coin }, args: { a, b, sa: sz[a], sb: sz[b], s } };
		const c = copy(b);
		const l = yield* merge(a, left[b], { ...seen, [b]: 'visited' });
		left[c] = l;
		pull(c);
		yield { state: frame({ ...seen, [b]: 'visited', [c]: 'done' }), line: L.recL, msg: 'copied', args: { c, v: b, size: sz[c], sum: sum[c] } };
		return c;
	}

	function* split(v: number, k: number, back: boolean, seen: Record<number, Mark>): Generator<Step<PtFrame>, [number, number]> {
		if (!v) return [0, 0];
		const c = copy(v);
		const m = { ...seen, [v]: 'active' as Mark };
		if (!back) {
			const ls = sz[left[v]];
			if (k <= ls) {
				yield { state: frame(m), line: L.sLeft, msg: 'sLeft', vars: { k, ls }, args: { v, c } };
				const [a, b] = yield* split(left[v], k, back, { ...seen, [v]: 'visited' });
				left[c] = b;
				pull(c);
				return [a, c];
			}
			yield { state: frame(m), line: L.sRight, msg: 'sRight', vars: { k, ls }, args: { v, c, k2: k - ls - 1 } };
			const [a, b] = yield* split(right[v], k - ls - 1, back, { ...seen, [v]: 'visited' });
			right[c] = a;
			pull(c);
			return [c, b];
		}
		const rs = sz[right[v]];
		if (k <= rs) {
			yield { state: frame(m), line: L.bRight, msg: 'bRight', vars: { k, rs }, args: { v, c } };
			const [a, b] = yield* split(right[v], k, back, { ...seen, [v]: 'visited' });
			right[c] = a;
			pull(c);
			return [c, b];
		}
		yield { state: frame(m), line: L.bLeft, msg: 'bLeft', vars: { k, rs }, args: { v, c, k2: k - rs - 1 } };
		const [a, b] = yield* split(left[v], k - rs - 1, back, { ...seen, [v]: 'visited' });
		left[c] = b;
		pull(c);
		return [a, c];
	}

	const finish = (inputs: number[], outs: number[]) => {
		const inIds = new Set(inputs.flatMap((k) => idsOf(roots[k])));
		sharedNow = new Set(outs.flatMap((k) => idsOf(roots[k])).filter((v) => inIds.has(v)));
	};

	show = [];
	yield { state: frame(), msg: 'start', args: { n: input.values.length, ops: input.ops.map(opText).join(' ') } };
	for (const op of input.ops) {
		firstNew = val.length;
		sharedNow = new Set();
		const k = roots.length;
		if (op.kind === 'm') {
			show = op.i === op.j ? [op.i] : [op.i, op.j];
			yield { state: frame(), msg: 'opMerge', args: { i: op.i, j: op.j, k } };
			const r = yield* merge(roots[op.i], roots[op.j], {});
			roots.push(r);
			out.push(sum[r]);
			finish([op.i, op.j], [k]);
			show = [...show, k];
			created.push(val.length - firstNew);
			yield { state: frame({}, true), msg: 'opDone', args: { made: val.length - firstNew, res: `${tx.list}${k} = ${elems(r).join(' ')}.` } };
		} else {
			show = [op.i];
			yield { state: frame(), msg: op.kind === 'h' ? 'opHead' : 'opTail', args: { i: op.i, k, k2: k + 1 } };
			const [a, b] = yield* split(roots[op.i], 1, op.kind === 't', {});
			roots.push(a, b);
			out.push(sum[a], sum[b]);
			finish([op.i], [k, k + 1]);
			show = [op.i, k, k + 1];
			created.push(val.length - firstNew);
			yield { state: frame({}, true), msg: 'opDone', args: { made: val.length - firstNew, res: `${tx.list}${k} = ${elems(a).join(' ')}, ${tx.list}${k + 1} = ${elems(b).join(' ')}.` } };
		}
	}
	const last = frame({}, true);
	const lists = roots.map((r, i) => (i ? elems(r) : []));
	last.result = { lists, sums: roots.map((r) => sum[r]), out, created, nodes: val.length - 1, ids: roots.map((r) => idsOf(r)) };
	yield { state: last, msg: 'done', args: { out: out.join(' '), nodes: val.length - 1, lists: roots.length - 1 } };
}

/** The worked example: the sample of Persistent List (E-olymp 2957 / HSE 12D). */
export const EXAMPLE: PtInput = {
	values: [1, 2, 3, 4],
	ops: [
		{ kind: 'm', i: 1, j: 2 },
		{ kind: 'm', i: 3, j: 4 },
		{ kind: 'm', i: 6, j: 5 },
		{ kind: 'h', i: 7, j: 0 },
		{ kind: 't', i: 9, j: 0 },
		{ kind: 'm', i: 2, j: 3 },
		{ kind: 'm', i: 1, j: 1 },
	],
};

/** Sizes of all lists after the operations, or null when an operation is illegal or a list is too big to draw. */
export function sizesAfter(n: number, ops: PtOp[]): number[] | null {
	const s = [0, ...Array.from({ length: n }, () => 1)];
	for (const o of ops) {
		const k = s.length - 1;
		if (o.i < 1 || o.i > k) return null;
		if (o.kind === 'm') {
			if (o.j < 1 || o.j > k) return null;
			s.push(s[o.i] + s[o.j]);
		} else {
			if (s[o.i] < 2) return null;
			s.push(o.kind === 'h' ? 1 : s[o.i] - 1, o.kind === 'h' ? s[o.i] - 1 : 1);
		}
		if (s[s.length - 1] > 16 || s[s.length - 2] > 16) return null;
	}
	return s;
}

export function parseValues(raw: string): number[] | null {
	const tokens = raw.split(/[\s,;]+/).filter(Boolean);
	if (tokens.length < 1 || tokens.length > 6) return null;
	const out: number[] = [];
	for (const t of tokens) {
		if (!/^\d{1,2}$/.test(t)) return null;
		const v = Number(t);
		if (v < 1 || v > 99) return null;
		out.push(v);
	}
	return out;
}

export function parseOps(raw: string, n: number): PtOp[] | null {
	const tokens = raw.split(/[\s,;]+/).filter(Boolean);
	if (tokens.length < 1 || tokens.length > 8) return null;
	const ops: PtOp[] = [];
	for (const tok of tokens) {
		let m = /^(\d{1,2})\+(\d{1,2})$/.exec(tok);
		if (m) {
			ops.push({ kind: 'm', i: Number(m[1]), j: Number(m[2]) });
			continue;
		}
		m = /^([ht])(\d{1,2})$/i.exec(tok);
		if (m) {
			ops.push({ kind: m[1].toLowerCase() as 'h' | 't', i: Number(m[2]), j: 0 });
			continue;
		}
		return null;
	}
	return sizesAfter(n, ops) ? ops : null;
}

export const ptreapDemo: EngineDemo<PtInput, PtFrame> = {
	id: 'ptreap',
	code: CODE,
	messages,
	errors,
	fields: [
		{ key: 'values', label: { en: 'values', vi: 'giá trị' }, hint: { en: 'L1..Ln, up to 6', vi: 'L1..Ln, tối đa 6' } },
		{ key: 'ops', label: { en: 'operations', vi: 'thao tác' }, hint: { en: '"i+j" merge, "hi" head, "ti" tail; up to 8', vi: '"i+j" là merge, "hi" là head, "ti" là tail; tối đa 8' } },
	],
	example: EXAMPLE,
	random(rnd) {
		const n = randInt(rnd, 2, 5);
		const values = Array.from({ length: n }, () => randInt(rnd, 1, 9));
		const ops: PtOp[] = [];
		const target = randInt(rnd, 3, 6);
		for (let tries = 0; ops.length < target && tries < 200; tries += 1) {
			const s = sizesAfter(n, ops)!;
			const k = s.length - 1;
			const i = randInt(rnd, 1, k);
			const kind = s[i] >= 2 && rnd() < 0.5 ? (rnd() < 0.5 ? 'h' : 't') : 'm';
			const op: PtOp = { kind, i, j: kind === 'm' ? randInt(rnd, 1, k) : 0 };
			if (sizesAfter(n, [...ops, op])) ops.push(op);
		}
		if (!ops.length) ops.push({ kind: 'm', i: 1, j: 2 });
		return { values, ops };
	},
	format: (input) => ({ values: input.values.join(' '), ops: input.ops.map(opText).join(' ') }),
	parse(raw): ParseResult<PtInput> {
		const values = parseValues(raw.values ?? '');
		if (values === null) return { ok: false, error: 'values' };
		const ops = parseOps(raw.ops ?? '', values.length);
		if (ops === null) return { ok: false, error: 'ops' };
		return { ok: true, value: { values, ops } };
	},
	run: ptreapSteps,
};

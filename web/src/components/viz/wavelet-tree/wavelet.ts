/**
 * Wavelet tree demo on the array-pointers engine: one row per level of the tree. A level row is the
 * concatenation of its nodes' subsequences (in node order), so every node is a contiguous bracket and a
 * query range inside a node is a contiguous run of cells. The small number under a cell is left[v][i]:
 * how many of the node's first i elements go to the left child. The query is the template's kth().
 */
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import template from '../../../../../templates/data-structures/wavelet-tree.cpp?raw';
import { extractBlock, lineFinder, parseIntList, randInt, type EngineDemo } from '../kit/stepper/demo';
import { apErrors } from '../engines/array-pointers/labels';
import type { ApBracket, ApFrame, ApRow } from '../engines/array-pointers/types';

export const WAVELET_CODE = extractBlock(template, '    long long kth(int l, int r, int k) const {');
const line = lineFinder(WAVELET_CODE);

export interface WaveletInput {
	a: number[];
	/** 1-based inclusive query and 1-based k, as in the template. */
	q: [number, number, number];
}

export interface WtNode {
	v: number;
	lo: number;
	hi: number;
	/** ranks of the node's subsequence, in array order */
	seq: number[];
	/** original positions (1-based) of the subsequence */
	pos: number[];
	/** left[i] = left-goers among the first i elements */
	left: number[];
	depth: number;
}

export interface WaveletModel {
	vals: number[];
	nodes: Map<number, WtNode>;
	depth: number;
	/** per level: node ids in order and the start column of each */
	levels: { v: number; start: number }[][];
}

export function buildModel(a: number[]): WaveletModel {
	const vals = [...new Set(a)].sort((x, y) => x - y);
	const rank = (x: number) => vals.indexOf(x);
	const nodes = new Map<number, WtNode>();
	const rec = (v: number, lo: number, hi: number, seq: number[], pos: number[], depth: number) => {
		const left = [0];
		const mid = (lo + hi) >> 1;
		for (const r of seq) left.push(left[left.length - 1] + (lo < hi && r <= mid ? 1 : 0));
		nodes.set(v, { v, lo, hi, seq, pos, left, depth });
		if (lo === hi) return;
		const ls: number[] = [], lp: number[] = [], rs: number[] = [], rp: number[] = [];
		seq.forEach((r, i) => (r <= mid ? (ls.push(r), lp.push(pos[i])) : (rs.push(r), rp.push(pos[i]))));
		if (ls.length) rec(2 * v, lo, mid, ls, lp, depth + 1);
		if (rs.length) rec(2 * v + 1, mid + 1, hi, rs, rp, depth + 1);
	};
	rec(1, 0, vals.length - 1, a.map(rank), a.map((_, i) => i + 1), 0);
	const depth = Math.max(...[...nodes.values()].map((n) => n.depth)) + 1;
	const levels: { v: number; start: number }[][] = [];
	for (let d = 0; d < depth; d++) {
		// in-order of value ranges = sort by lo
		// leaves of a smaller depth are carried down (drawn muted) so that every level has n aligned cells
		const list = [...nodes.values()].filter((n) => n.depth === d || (n.lo === n.hi && n.depth < d)).sort((x, y) => x.lo - y.lo);
		let start = 0;
		levels.push(
			list.map((n) => {
				const s = { v: n.v, start };
				start += n.seq.length;
				return s;
			}),
		);
	}
	return { vals, nodes, depth, levels };
}

/** The k-th smallest by sorting (for tests). */
export function bruteKth(a: number[], [l, r, k]: [number, number, number]): number {
	return a.slice(l - 1, r).sort((x, y) => x - y)[k - 1];
}

const text = {
	en: { level: 'level', range: 'value', query: 'query cells in this node', left: 'go to the left child', right: 'go to the right child', answer: 'answer' },
	vi: { level: 'tầng', range: 'giá trị', query: 'ô của truy vấn trong nút này', left: 'đi xuống con trái', right: 'đi xuống con phải', answer: 'đáp án' },
} satisfies Record<Lang, Record<string, string>>;

interface Focus {
	v: number;
	l: number;
	r: number;
	/** which side the query goes next, once decided */
	side?: 'L' | 'R';
	answer?: boolean;
}

function frame(m: WaveletModel, lang: Lang, focus?: Focus): ApFrame {
	const t = text[lang];
	const rows: ApRow[] = [];
	for (let d = 0; d < m.depth; d++) {
		const values: number[] = [];
		const subs: (string | number | undefined)[] = [];
		const marks: Record<number, Mark | undefined> = {};
		const brackets: ApBracket[] = [];
		for (const { v, start } of m.levels[d]) {
			const node = m.nodes.get(v)!;
			node.seq.forEach((r, i) => {
				values.push(m.vals[r]);
				subs.push(node.lo === node.hi ? undefined : node.left[i + 1]);
			});
			if (node.depth < d) {
				node.seq.forEach((_, i) => (marks[start + i] = 'muted'));  // a leaf carried down from above
				continue;
			}
			const label = node.lo === node.hi ? `${m.vals[node.lo]}` : `${m.vals[node.lo]}..${m.vals[node.hi]}`;
			const active = focus && focus.v === v;
			brackets.push({ from: start, to: start + node.seq.length - 1, label: node.seq.length === 1 ? `v${v}` : `v${v}: ${label}`, mark: active ? 'active' : 'muted' });
			if (active && focus) {
				const mid = (node.lo + node.hi) >> 1;
				for (let i = focus.l; i <= focus.r; i++) {
					const goesLeft = node.seq[i - 1] <= mid;
					let mk: Mark = 'range';
					if (focus.answer) mk = 'done';
					else if (focus.side) mk = (focus.side === 'L') === goesLeft ? 'done' : 'muted';
					marks[start + i - 1] = mk;
				}
			}
		}
		rows.push({ title: `${t.level} ${d}`, values, subs, marks, brackets, indexBase: null });
	}
	const legend = focus
		? focus.answer
			? [{ mark: 'done' as Mark, label: t.answer }]
			: focus.side
				? [{ mark: 'done' as Mark, label: focus.side === 'L' ? t.left : t.right }, { mark: 'active' as Mark, label: 'v' }]
				: [{ mark: 'range' as Mark, label: t.query }, { mark: 'active' as Mark, label: 'v' }]
		: undefined;
	return { rows, legend };
}

export const messages: Messages = {
	en: {
		build: 'The tree for {n} values ({sigma} distinct). Level d is all nodes of depth d side by side; a bracket is one node and its value range. The number under a cell is left[v][i]: how many of the node\'s first i elements go left.',
		root: 'Query kth({l}, {r}, {k}): start at the root, where positions are positions in a[].',
		count: 'Node v{v} (values {vlo}..{vhi}, left child takes ..{vmid}): left[v][{lm1}] = {ll}, left[v][{r}] = {lr}, so cnt = {lr} − {ll} = {cnt} of the {len} query elements go left.',
		goLeft: 'k = {k} ≤ cnt = {cnt}: the answer is among the left-goers. New range [{ll} + 1, {lr}] = [{nl}, {nr}] inside the left child, k stays {k}.',
		goRight: 'k = {k} > cnt = {cnt}: the answer is a right-goer. Skip the {cnt} left-goers: k = {k} − {cnt} = {nk}, range [{l} − {ll}, {r} − {lr}] = [{nl}, {nr}] inside the right child.',
		leaf: 'A leaf: every element here has the value {ans}. So kth({l0}, {r0}, {k0}) = {ans}.',
	},
	vi: {
		build: 'Cây cho {n} giá trị ({sigma} giá trị khác nhau). Tầng d gồm mọi nút có độ sâu d đặt cạnh nhau; mỗi ngoặc là một nút và khoảng giá trị của nó. Số dưới mỗi ô là left[v][i]: số phần tử trong i phần tử đầu của nút đi sang trái.',
		root: 'Truy vấn kth({l}, {r}, {k}): bắt đầu từ gốc, nơi vị trí chính là vị trí trong a[].',
		count: 'Nút v{v} (giá trị {vlo}..{vhi}, con trái nhận ..{vmid}): left[v][{lm1}] = {ll}, left[v][{r}] = {lr}, nên cnt = {lr} − {ll} = {cnt} trong {len} phần tử của truy vấn đi sang trái.',
		goLeft: 'k = {k} ≤ cnt = {cnt}: đáp án nằm trong các phần tử đi sang trái. Đoạn mới [{ll} + 1, {lr}] = [{nl}, {nr}] trong con trái, k giữ nguyên {k}.',
		goRight: 'k = {k} > cnt = {cnt}: đáp án là một phần tử đi sang phải. Bỏ qua {cnt} phần tử đi sang trái: k = {k} − {cnt} = {nk}, đoạn [{l} − {ll}, {r} − {lr}] = [{nl}, {nr}] trong con phải.',
		leaf: 'Một lá: mọi phần tử ở đây có giá trị {ans}. Vậy kth({l0}, {r0}, {k0}) = {ans}.',
	},
};

export function* waveletRun(input: WaveletInput, lang: Lang): Generator<Step<ApFrame>> {
	const { a, q } = input;
	const m = buildModel(a);
	yield { state: frame(m, lang), line: line('long long kth'), msg: 'build', vars: {}, args: { n: a.length, sigma: m.vals.length } };
	let [l, r, k] = q;
	let v = 1;
	yield { state: frame(m, lang, { v, l, r }), line: line('int v = 1'), msg: 'root', vars: { v, l, r, k }, args: { l, r, k } };
	for (;;) {
		const node = m.nodes.get(v)!;
		if (node.lo === node.hi) {
			const ans = m.vals[node.lo];
			yield { state: frame(m, lang, { v, l, r, answer: true }), line: line('return vals[lo]'), msg: 'leaf', vars: { v, l, r, k }, args: { ans, k0: q[2], l0: q[0], r0: q[1] } };
			return;
		}
		const mid = (node.lo + node.hi) >> 1;
		const ll = node.left[l - 1], lr = node.left[r], cnt = lr - ll;
		const common = { v, vlo: m.vals[node.lo], vhi: m.vals[node.hi], vmid: m.vals[mid], lm1: l - 1, ll, lr, cnt, len: r - l + 1, l, r, k };
		yield { state: frame(m, lang, { v, l, r }), line: line('int cnt = lr - ll'), msg: 'count', vars: { v, l, r, k, cnt }, args: common };
		if (k <= cnt) {
			const nl = ll + 1, nr = lr;
			yield { state: frame(m, lang, { v, l, r, side: 'L' }), line: line('l = ll + 1'), msg: 'goLeft', vars: { v, l, r, k, cnt }, args: { ...common, nl, nr } };
			l = nl, r = nr, v = 2 * v;
		} else {
			const nl = l - ll, nr = r - lr, nk = k - cnt;
			yield { state: frame(m, lang, { v, l, r, side: 'R' }), line: line('k -= cnt'), msg: 'goRight', vars: { v, l, r, k, cnt }, args: { ...common, nl, nr, nk } };
			l = nl, r = nr, k = nk, v = 2 * v + 1;
		}
	}
}

export const waveletErrors: Messages = {
	en: { ...apErrors.en, query: 'Enter the query as three whole numbers l r k with 1 ≤ l ≤ r ≤ n and 1 ≤ k ≤ r − l + 1.' },
	vi: { ...apErrors.vi, query: 'Bạn nhập truy vấn là ba số nguyên l r k với 1 ≤ l ≤ r ≤ n và 1 ≤ k ≤ r − l + 1.' },
};

export const EXAMPLE: WaveletInput = { a: [1, 5, 2, 6, 3, 7, 4], q: [2, 5, 3] };

export const waveletDemo: EngineDemo<WaveletInput, ApFrame> = {
	id: 'wavelet-kth',
	code: WAVELET_CODE,
	messages,
	errors: waveletErrors,
	fields: [
		{ key: 'a', label: { en: 'Array a (2–12 integers in 0..99)', vi: 'Mảng a (2–12 số nguyên trong 0..99)' } },
		{ key: 'q', label: { en: 'Query l r k (1-based)', vi: 'Truy vấn l r k (đánh số từ 1)' }, size: 'narrow' },
	],
	example: EXAMPLE,
	random: (rnd) => {
		const n = randInt(rnd, 5, 10);
		const a = Array.from({ length: n }, () => randInt(rnd, 0, 9));
		const l = randInt(rnd, 1, n), r = randInt(rnd, l, n);
		return { a, q: [l, r, randInt(rnd, 1, r - l + 1)] };
	},
	format: ({ a, q }) => ({ a: a.join(' '), q: q.join(' ') }),
	parse: (raw) => {
		const a = parseIntList(raw.a ?? '', { min: 0, max: 99, minCount: 2, maxCount: 12 });
		if (!a.ok) return a;
		const q = parseIntList(raw.q ?? '', { min: 1, max: 99, minCount: 3, maxCount: 3 });
		if (!q.ok) return { ok: false, error: 'query' };
		const [l, r, k] = q.value;
		if (r > a.value.length || l > r || k > r - l + 1) return { ok: false, error: 'query' };
		return { ok: true, value: { a: a.value, q: [l, r, k] } };
	},
	run: waveletRun,
};

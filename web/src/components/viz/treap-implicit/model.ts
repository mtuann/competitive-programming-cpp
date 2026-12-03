/**
 * Model of the Implicit Treap page: split / merge / push of templates/data-structures/implicit-treap-sequence.cpp step by
 * step on a short string with given priorities, for "c l r" (cut a[l..r] and paste it at the end) and "r l r" (reverse).
 * The drawing places every node at x = its position in the sequence and y = its depth (a treap is the Cartesian tree of
 * the priorities over the sequence), one tree per current piece, pieces side by side in sequence order.
 */
import template from '../../../../../templates/data-structures/implicit-treap-sequence.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineTable, randInt, type EngineDemo, type ParseResult } from '../kit/stepper/demo';

export const CODE = [
	extractBlock(template, 'void push(int v) {'),
	extractBlock(template, 'void split(int t, int k'),
	extractBlock(template, 'int merge(int a, int b) {'),
	extractBlock(template, 'void reverse(int l, int r) {'),
	extractBlock(template, 'void cut_paste_to_end(int l, int r) {'),
].join('\n');
export const L = lineTable(CODE, {
	push: 'swap(lc[v], rc[v]);',
	splitEmpty: 'if (!t) {',
	splitLeft: 'split(lc[t], k, a, lc[t]);',
	splitRight: 'split(rc[t], k - sz[lc[t]] - 1, rc[t], b);',
	splitPull: ['void split(int t', 'pull(t);'],
	mergeEmpty: 'if (!a || !b) return a ? a : b;',
	mergeA: 'rc[a] = merge(rc[a], b);',
	mergeB: 'lc[b] = merge(a, lc[b]);',
	revTag: 'rev[b] ^= 1;',
	revMerge: ['void reverse(int l', 'root = merge(merge(a, b), c);'],
	cut1: ['void cut_paste_to_end', 'split(root, l - 1, a, b);'],
	cut2: ['void cut_paste_to_end', 'split(b, r - l + 1, b, c);'],
	cutMerge: 'root = merge(merge(a, c), b);',
	rev1: ['void reverse(int l', 'split(root, l - 1, a, b);'],
	rev2: ['void reverse(int l', 'split(b, r - l + 1, b, c);'],
});

export type Op = { t: 'c' | 'r'; l: number; r: number };
export interface TreapInput {
	s: string;
	/** priorities of s[1..n], distinct, 1..99 */
	pr: number[];
	ops: Op[];
}

export interface GNode {
	id: number;
	label: string;
	x: number;
	y: number;
	sub?: string;
	mark?: Mark;
}
export interface GEdge {
	from: number;
	to: number;
	mark?: Mark;
}
export interface TreapFrame {
	nodes: GNode[];
	edges: GEdge[];
	height: number;
	seq: string[];
	seqMarks: Record<number, Mark | undefined>;
	brackets: { from: number; to: number; label: string; mark?: Mark }[];
	stats: { label: string; value: string | number; mark?: Mark }[];
	legend: { mark: Mark; label: string }[];
	result?: { strings: string[]; maxDepth: number };
}

const T_ = {
	en: {
		size: 'n',
		depth: 'depth',
		L: { active: 'node being visited', visited: 'goes to the left piece', candidate: 'goes to the right piece', done: 'merged result so far', range: 'reverse tag waiting' },
	},
	vi: {
		size: 'n',
		depth: 'độ sâu',
		L: { active: 'nút đang thăm', visited: 'thuộc mảnh trái', candidate: 'thuộc mảnh phải', done: 'kết quả đã ghép', range: 'nhãn đảo đang chờ' },
	},
} as const;

export const messages: Messages = {
	en: {
		build: 'The treap of "{s}": each node sits above its position, and every parent has a larger priority than its children. Root {root}, depth {d}. Nodes are named letter(priority).',
		op: '"{op}": {what}',
		cutWhat: 'split off the first {k1} elements, then the next {k2}, and merge as first + last + middle.',
		revWhat: 'split off the first {k1} elements, then the next {k2}, toggle the reverse tag of the middle piece, merge back in order.',
		splitLeft: 'split(node {v}, k = {k}): its left subtree holds {ls} ≥ k elements, so {v} and its right subtree go to the right piece; continue left with k = {k}.',
		splitRight: 'split(node {v}, k = {k}): its left subtree holds {ls} < k elements, so {v} and its left subtree go to the left piece; continue right with k = {k2}.',
		splitEmpty: 'split reaches an empty subtree: both pieces get the empty tree. On the way back each node on the path re-links one child and is pulled.',
		splitDone: 'Split done: the left piece has {la} elements ("{a}"), the right piece {lb} ("{b}"). Only the nodes on one path changed.',
		push: 'push({v}): its reverse tag swaps its children and moves the tag down to them.',
		merge: 'merge: compare the roots {a} and {b}. {win} has the larger priority and stays on top; {rest}',
		mergeRestA: 'merge the rest into its right subtree.',
		mergeRestB: 'merge the rest into its left subtree.',
		mergeDone: 'Merge done: "{s}". The root is the node with the largest priority.',
		tag: 'The middle piece "{m}" gets the reverse tag at its root {v}: it now reads "{after}", but nothing moves; the children are swapped when a later split or merge passes through.',
		opDone: 'After "{op}" the sequence is "{s}". Depth {d}.',
		done: 'Done: "{s}".',
	},
	vi: {
		build: 'Treap của "{s}": mỗi nút nằm trên vị trí của nó, và mọi nút cha có độ ưu tiên lớn hơn các con. Gốc {root}, độ sâu {d}. Nút được gọi là chữ(độ ưu tiên).',
		op: '"{op}": {what}',
		cutWhat: 'tách {k1} phần tử đầu, rồi {k2} phần tử tiếp theo, và ghép theo thứ tự đầu + cuối + giữa.',
		revWhat: 'tách {k1} phần tử đầu, rồi {k2} phần tử tiếp theo, bật nhãn đảo của mảnh giữa, ghép lại theo thứ tự cũ.',
		splitLeft: 'split(nút {v}, k = {k}): cây con trái có {ls} ≥ k phần tử, nên {v} cùng cây con phải thuộc mảnh phải; đi tiếp sang trái với k = {k}.',
		splitRight: 'split(nút {v}, k = {k}): cây con trái có {ls} < k phần tử, nên {v} cùng cây con trái thuộc mảnh trái; đi tiếp sang phải với k = {k2}.',
		splitEmpty: 'split gặp cây con rỗng: cả hai mảnh nhận cây rỗng. Trên đường về, mỗi nút trên đường đi nối lại một con và được pull.',
		splitDone: 'Tách xong: mảnh trái có {la} phần tử ("{a}"), mảnh phải {lb} ("{b}"). Chỉ các nút trên một đường đi thay đổi.',
		push: 'push({v}): nhãn đảo của nó đổi chỗ hai con và chuyển nhãn xuống chúng.',
		merge: 'merge: so sánh hai gốc {a} và {b}. {win} có độ ưu tiên lớn hơn nên ở trên; {rest}',
		mergeRestA: 'ghép phần còn lại vào cây con phải của nó.',
		mergeRestB: 'ghép phần còn lại vào cây con trái của nó.',
		mergeDone: 'Ghép xong: "{s}". Gốc là nút có độ ưu tiên lớn nhất.',
		tag: 'Mảnh giữa "{m}" nhận nhãn đảo ở gốc {v}: giờ nó đọc là "{after}", nhưng chưa có gì di chuyển; hai con được đổi chỗ khi một lần split hay merge sau đi qua.',
		opDone: 'Sau "{op}" dãy là "{s}". Độ sâu {d}.',
		done: 'Xong: "{s}".',
	},
};

export const errors: Messages = {
	en: {
		s: 'String: 2 to 10 capital letters.',
		pr: 'Priorities: one distinct integer from 1 to 99 per letter.',
		ops: 'Operations: 1 to 4, separated by ";": "c l r" (cut and paste to the end) or "r l r" (reverse), 1 ≤ l ≤ r ≤ n.',
	},
	vi: {
		s: 'Xâu: 2 đến 10 chữ cái in hoa.',
		pr: 'Độ ưu tiên: mỗi chữ cái một số nguyên phân biệt từ 1 đến 99.',
		ops: 'Thao tác: 1 đến 4, cách nhau bởi ";": "c l r" (cắt rồi dán vào cuối) hoặc "r l r" (đảo ngược), 1 ≤ l ≤ r ≤ n.',
	},
};

const opText = (o: Op) => `${o.t} ${o.l} ${o.r}`;

export function* treapSteps(input: TreapInput, lang: Lang): Generator<Step<TreapFrame>> {
	const t = T_[lang];
	const M = messages[lang];
	const n = input.s.length;
	// arrays as in the template; node i (1..n) holds s[i]
	const lc = Array(n + 1).fill(0);
	const rc = Array(n + 1).fill(0);
	const sz = Array(n + 1).fill(0);
	const pr = [0, ...input.pr];
	const rev = Array(n + 1).fill(false);
	const ch = ['', ...input.s.split('')];
	const pull = (v: number) => (sz[v] = 1 + sz[lc[v]] + sz[rc[v]]);
	const push = (v: number) => {
		if (v && rev[v]) {
			[lc[v], rc[v]] = [rc[v], lc[v]];
			if (lc[v]) rev[lc[v]] = !rev[lc[v]];
			if (rc[v]) rev[rc[v]] = !rev[rc[v]];
			rev[v] = false;
			return true;
		}
		return false;
	};
	/** in-order of a subtree, honouring pending reverse tags (without pushing) */
	const inorder = (v: number, flip = false): number[] => {
		if (!v) return [];
		const f = flip !== rev[v];
		const L = inorder(lc[v], f);
		const R = inorder(rc[v], f);
		return f ? [...R, v, ...L] : [...L, v, ...R];
	};
	const depthOf = (v: number): number => (v ? 1 + Math.max(depthOf(lc[v]), depthOf(rc[v])) : 0);
	const text = (v: number) => inorder(v).map((x) => ch[x]).join('');
	const name = (v: number) => `${ch[v]}(${pr[v]})`;

	let pieces: { root: number; label: string }[] = [];
	const legend = (['active', 'visited', 'candidate', 'done', 'range'] as const).map((m) => ({ mark: m as Mark, label: t.L[m] }));

	const frame = (marks: Record<number, Mark> = {}): TreapFrame => {
		const nodes: GNode[] = [];
		const edges: GEdge[] = [];
		const seq: string[] = [];
		const seqMarks: Record<number, Mark | undefined> = {};
		const brackets: TreapFrame['brackets'] = [];
		const total = pieces.reduce((s, p) => s + inorder(p.root).length, 0);
		const slots = total + Math.max(0, pieces.length - 1) * 0.7;
		let slot = 0;
		let maxD = 1;
		let idx = 0;
		for (const p of pieces) {
			const order = inorder(p.root);
			const depth = new Map<number, number>();
			const walk = (v: number, d: number) => {
				if (!v) return;
				depth.set(v, d);
				maxD = Math.max(maxD, d + 1);
				walk(lc[v], d + 1);
				walk(rc[v], d + 1);
			};
			walk(p.root, 0);
			if (order.length && pieces.length > 1) brackets.push({ from: idx, to: idx + order.length - 1, label: p.label });
			for (const v of order) {
				nodes.push({ id: v, label: ch[v], x: slots <= 1 ? 0.5 : (slot + 0.5) / slots, y: depth.get(v)!, sub: `${pr[v]}${rev[v] ? ' ↻' : ''}`, mark: marks[v] ?? (rev[v] ? 'range' : undefined) });
				seq.push(ch[v]);
				if (marks[v]) seqMarks[idx] = marks[v];
				slot += 1;
				idx += 1;
			}
			slot += 0.7;
		}
		for (const nd of nodes) nd.y = maxD <= 1 ? 0 : nd.y / (maxD - 1);
		for (const nd of nodes) for (const c of [lc[nd.id], rc[nd.id]]) if (c) edges.push({ from: nd.id, to: c, mark: marks[c] && marks[c] === marks[nd.id] ? marks[c] : undefined });
		return {
			nodes,
			edges,
			height: 40 + Math.max(1, maxD) * 56,
			seq,
			seqMarks,
			brackets,
			stats: [
				{ label: t.size, value: n },
				{ label: t.depth, value: Math.max(...pieces.map((p) => depthOf(p.root)), 0) },
			],
			legend,
		};
	};

	// build by merging one node at a time (the template's push_back), shown as the finished treap
	let root = 0;
	const mergeQuiet = (a: number, b: number): number => {
		if (!a || !b) return a || b;
		if (pr[a] > pr[b]) {
			push(a);
			rc[a] = mergeQuiet(rc[a], b);
			pull(a);
			return a;
		}
		push(b);
		lc[b] = mergeQuiet(a, lc[b]);
		pull(b);
		return b;
	};
	for (let i = 1; i <= n; i += 1) {
		sz[i] = 1;
		root = mergeQuiet(root, i);
	}
	pieces = [{ root, label: '' }];
	yield { state: frame(), msg: 'build', args: { s: input.s, root: name(root), d: depthOf(root) } };

	const strings: string[] = [];
	let maxDepth = depthOf(root);

	/** split with steps; `side` collects which piece each visited node goes to */
	function* split(v: number, k: number, side: Record<number, Mark>, idxOf: number): Generator<Step<TreapFrame>, [number, number]> {
		if (!v) {
			yield { state: frame(side), line: L.splitEmpty, msg: 'splitEmpty' };
			return [0, 0];
		}
		if (push(v)) yield { state: frame({ ...side, [v]: 'active' }), line: L.push, msg: 'push', args: { v: name(v) } };
		const ls = sz[lc[v]];
		if (ls >= k) {
			for (const x of [v, ...collect(rc[v])]) side[x] = 'candidate';
			yield { state: frame({ ...side, [v]: 'active' }), line: L.splitLeft, msg: 'splitLeft', vars: { k, ls }, args: { v: name(v), k, ls } };
			const [a, b] = yield* split(lc[v], k, side, idxOf);
			lc[v] = b;
			pull(v);
			return [a, v];
		}
		for (const x of [v, ...collect(lc[v])]) side[x] = 'visited';
		const k2 = k - ls - 1;
		yield { state: frame({ ...side, [v]: 'active' }), line: L.splitRight, msg: 'splitRight', vars: { k, ls }, args: { v: name(v), k, ls, k2 } };
		const [a, b] = yield* split(rc[v], k2, side, idxOf);
		rc[v] = a;
		pull(v);
		return [v, b];
	}
	const collect = (v: number): number[] => (v ? [v, ...collect(lc[v]), ...collect(rc[v])] : []);

	function* merge(a: number, b: number, done: Record<number, Mark>): Generator<Step<TreapFrame>, number> {
		if (!a || !b) return a || b;
		const pa = pr[a];
		const pb = pr[b];
		if (pa > pb) {
			if (push(a)) yield { state: frame({ ...done, [a]: 'active' }), line: L.push, msg: 'push', args: { v: name(a) } };
			done[a] = 'done';
			yield { state: frame({ ...done, [a]: 'active', [b]: 'candidate' }), line: L.mergeA, msg: 'merge', args: { a: name(a), b: name(b), win: name(a), rest: M.mergeRestA } };
			rc[a] = yield* merge(rc[a], b, done);
			pull(a);
			return a;
		}
		if (push(b)) yield { state: frame({ ...done, [b]: 'active' }), line: L.push, msg: 'push', args: { v: name(b) } };
		done[b] = 'done';
		yield { state: frame({ ...done, [b]: 'active', [a]: 'candidate' }), line: L.mergeB, msg: 'merge', args: { a: name(a), b: name(b), win: name(b), rest: M.mergeRestB } };
		lc[b] = yield* merge(a, lc[b], done);
		pull(b);
		return b;
	}

	for (const op of input.ops) {
		const k1 = op.l - 1;
		const k2 = op.r - op.l + 1;
		yield { state: frame(), line: op.t === 'c' ? L.cut1 : L.rev1, msg: 'op', args: { op: opText(op), what: (op.t === 'c' ? M.cutWhat : M.revWhat).replace('{k1}', String(k1)).replace('{k2}', String(k2)) } };
		// first split
		let side: Record<number, Mark> = {};
		const [a, bc] = yield* split(root, k1, side, 0);
		pieces = [
			{ root: a, label: 'a' },
			{ root: bc, label: 'b' },
		];
		yield { state: frame(), line: op.t === 'c' ? L.cut1 : L.rev1, msg: 'splitDone', args: { la: sz[a], a: text(a), lb: sz[bc], b: text(bc) } };
		// second split, of the right piece
		side = {};
		pieces = [{ root: a, label: 'a' }, { root: bc, label: 'b' }];
		const [b, c] = yield* split(bc, k2, side, 0);
		pieces = [
			{ root: a, label: 'a' },
			{ root: b, label: 'b' },
			{ root: c, label: 'c' },
		];
		yield { state: frame(), line: op.t === 'c' ? L.cut2 : L.rev2, msg: 'splitDone', args: { la: sz[b], a: text(b), lb: sz[c], b: text(c) } };
		let first: number;
		if (op.t === 'c') {
			pieces = [{ root: a, label: 'a' }, { root: c, label: 'c' }, { root: b, label: 'b' }];
			first = yield* merge(a, c, {});
			pieces = [{ root: first, label: 'a + c' }, { root: b, label: 'b' }];
			if (a && c) yield { state: frame(), line: L.cutMerge, msg: 'mergeDone', args: { s: text(first) } };
			root = yield* merge(first, b, {});
		} else {
			const before = text(b);
			rev[b] = !rev[b];
			yield { state: frame({ [b]: 'range' }), line: L.revTag, msg: 'tag', args: { m: before, v: name(b), after: text(b) } };
			first = yield* merge(a, b, {});
			pieces = [{ root: first, label: 'a + b' }, { root: c, label: 'c' }];
			if (a && b) yield { state: frame(), line: L.revMerge, msg: 'mergeDone', args: { s: text(first) } };
			root = yield* merge(first, c, {});
		}
		pieces = [{ root, label: '' }];
		strings.push(text(root));
		maxDepth = Math.max(maxDepth, depthOf(root));
		yield { state: frame(), line: op.t === 'c' ? L.cutMerge : L.revMerge, msg: 'opDone', args: { op: opText(op), s: text(root), d: depthOf(root) } };
	}
	const last = frame();
	last.result = { strings, maxDepth };
	yield { state: last, msg: 'done', args: { s: text(root) } };
}

/** The CSES 2072 sample with fixed priorities: AYBABTU, cut [3, 5] twice (answer AYABTUB). */
export const EXAMPLE: TreapInput = {
	s: 'AYBABTU',
	pr: [41, 77, 25, 90, 12, 63, 30],
	ops: [
		{ t: 'c', l: 3, r: 5 },
		{ t: 'c', l: 3, r: 5 },
	],
};

export function bruteStrings(input: TreapInput): string[] {
	let s = input.s;
	const out: string[] = [];
	for (const o of input.ops) {
		if (o.t === 'c') s = s.slice(0, o.l - 1) + s.slice(o.r) + s.slice(o.l - 1, o.r);
		else s = s.slice(0, o.l - 1) + s.slice(o.l - 1, o.r).split('').reverse().join('') + s.slice(o.r);
		out.push(s);
	}
	return out;
}

export function parseInput(rawS: string, rawPr: string, rawOps: string): TreapInput | 's' | 'pr' | 'ops' {
	const s = rawS.trim();
	if (!/^[A-Z]{2,10}$/.test(s)) return 's';
	const pt = rawPr.split(/[\s,]+/).filter(Boolean);
	if (pt.length !== s.length || pt.some((x) => !/^\d{1,2}$/.test(x))) return 'pr';
	const pr = pt.map(Number);
	if (pr.some((x) => x < 1) || new Set(pr).size !== pr.length) return 'pr';
	const parts = rawOps.split(/[;\n]+/).map((x) => x.trim()).filter(Boolean);
	if (parts.length < 1 || parts.length > 4) return 'ops';
	const ops: Op[] = [];
	for (const p of parts) {
		const m = /^([cr])\s+(\d+)\s+(\d+)$/.exec(p);
		if (!m) return 'ops';
		const l = Number(m[2]);
		const r = Number(m[3]);
		if (l < 1 || l > r || r > s.length) return 'ops';
		ops.push({ t: m[1] as 'c' | 'r', l, r });
	}
	return { s, pr, ops };
}

export const treapDemo: EngineDemo<TreapInput, TreapFrame> = {
	id: 'treap',
	code: CODE,
	messages,
	errors,
	fields: [
		{ key: 's', label: { en: 'string', vi: 'xâu' }, hint: { en: '2 to 10 letters', vi: '2 đến 10 chữ cái' } },
		{ key: 'pr', label: { en: 'priorities', vi: 'độ ưu tiên' }, hint: { en: 'one per letter, 1 to 99', vi: 'mỗi chữ một số, 1 đến 99' } },
		{ key: 'ops', label: { en: 'operations', vi: 'thao tác' }, hint: { en: '"c l r" or "r l r", separated by ;', vi: '"c l r" hoặc "r l r", cách nhau bởi ;' } },
	],
	example: EXAMPLE,
	random(rnd) {
		const n = randInt(rnd, 5, 9);
		const s = Array.from({ length: n }, () => String.fromCharCode(65 + randInt(rnd, 0, 7))).join('');
		const pool = Array.from({ length: 99 }, (_, i) => i + 1);
		const pr: number[] = [];
		for (let i = 0; i < n; i += 1) pr.push(pool.splice(randInt(rnd, 0, pool.length - 1), 1)[0]);
		const ops: Op[] = [];
		const q = randInt(rnd, 1, 2);
		for (let i = 0; i < q; i += 1) {
			const l = randInt(rnd, 1, n);
			ops.push({ t: rnd() < 0.5 ? 'c' : 'r', l, r: randInt(rnd, l, n) });
		}
		return { s, pr, ops };
	},
	format: (input) => ({ s: input.s, pr: input.pr.join(' '), ops: input.ops.map(opText).join('; ') }),
	parse(raw): ParseResult<TreapInput> {
		const r = parseInput(raw.s ?? '', raw.pr ?? '', raw.ops ?? '');
		return typeof r === 'string' ? { ok: false, error: r } : { ok: true, value: r };
	},
	run: treapSteps,
};

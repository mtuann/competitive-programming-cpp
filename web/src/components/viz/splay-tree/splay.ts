/**
 * Model of the Splay Tree page: templates/data-structures/splay-tree-sequence.cpp step by step. The sequence
 * 1..n sits in a splay tree between two sentinels; "l-r" reverses positions l..r (kth with pushes, splay(x, 0),
 * splay(y, x), tag the subtree between them), "?i" reads position i (kth, splay to the root). Same arrays and the
 * same order of operations as the template. The drawing shows the LOGICAL tree: a pending reverse tag is applied
 * on the fly, so x is always the position in the sequence and a push changes memory, not the picture.
 */
import template from '../../../../../templates/data-structures/splay-tree-sequence.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineTable, randInt, type EngineDemo, type ParseResult, type Stat } from '../kit/stepper/demo';
import { drawForest, type BTree } from '../balanced-bsts/bst-draw';

export const CODE = [
	extractBlock(template, 'void push(int v)'),
	extractBlock(template, 'void rotate(int x)'),
	extractBlock(template, 'void splay(int x, int goal)'),
	extractBlock(template, 'int kth(int k)'),
	extractBlock(template, 'int range(int l, int r)'),
	extractBlock(template, 'void reverse(int l, int r)'),
	extractBlock(template, 'int get(int i)'),
].join('\n');

export const L = lineTable(CODE, {
	push: 'swap(ch[v][0], ch[v][1]);',
	zz: 'if (g != goal) rotate(side(x) == side(p) ? p : x);',
	zig: ['void splay(int x, int goal)', 'rotate(x);'],
	splayEnd: 'if (!goal) root = x;',
	kthPush: ['int kth(int k)', 'push(v);'],
	kthLeft: 'if (k <= ls) v = ch[v][0];',
	kthHere: 'else if (k == ls + 1) return v;',
	kthRight: 'else k -= ls + 1, v = ch[v][1];',
	rangeFind: 'int x = kth(l), y = kth(r + 2);',
	rangeX: 'splay(x, 0);',
	rangeY: 'splay(y, x);',
	rangeRet: 'return ch[y][0];',
	tag: 'rev[range(l, r)] ^= 1;',
	getFind: 'int x = kth(i + 1);',
	getRet: 'return val[x];',
});

/** a reverse [l, r] (l <= r) or a read of position l (r = 0) */
export interface SplayOp {
	l: number;
	r: number;
}
export interface SplayInput {
	n: number;
	ops: SplayOp[];
}

export interface SplayFrame {
	panels: { title: string; tree: BTree }[];
	stats: Stat[];
	legend: { mark: Mark; label: string }[];
	result?: { seq: number[]; reads: number[]; rotations: number; zig: number; zigzig: number; zigzag: number };
}

const T_ = {
	en: {
		tree: 'Splay tree over positions: value, under it subtree size (↺ = reverse tag not pushed yet)',
		n: 'sequence',
		rot: 'rotations',
		depth: 'depth of the tree',
		L: { active: 'x: the node being splayed / visited', visited: 'p and g: its parent and grandparent', done: 'just rotated', candidate: 'reverse tag pending', range: 'the subtree holding positions l..r', muted: 'sentinel' },
	},
	vi: {
		tree: 'Cây splay theo vị trí: giá trị, dưới là kích thước cây con (↺ = nhãn đảo ngược chưa đẩy xuống)',
		n: 'dãy',
		rot: 'số phép quay',
		depth: 'độ sâu của cây',
		L: { active: 'x: nút đang splay / đang thăm', visited: 'p và g: cha và ông của nó', done: 'vừa quay', candidate: 'nhãn đảo ngược đang chờ', range: 'cây con chứa các vị trí l..r', muted: 'lính canh' },
	},
} as const;

export const messages: Messages = {
	en: {
		start: 'The sequence 1..{n} between two sentinels, built as a balanced tree. Operations: {ops}.',
		revStart: 'reverse({l}, {r}): find the node just before position {l} (the {a}-th node, sentinels counted) and the node just after {r} (the {b}-th).',
		getStart: 'get({l}): find the {a}-th node (the sentinel is the 1st).',
		kthLeft: 'kth({k}) at {v}: the left subtree has {ls} nodes, {k} ≤ {ls}: go left.',
		kthHere: 'kth({k}) at {v}: the left subtree has {ls} nodes, so this is the {k}-th node.',
		kthRight: 'kth({k}) at {v}: the left subtree has {ls} nodes, {k} > {ls} + 1: go right and look for the {k2}-th there.',
		kthPush: 'kth at {v}: it carries a reverse tag. push swaps its children in memory and hands the tag to both children (the picture already showed them swapped).',
		zig: 'zig: the parent {p} of x = {x} is the top of this splay (its own parent is the goal). One rotation lifts x.',
		zigzig: 'zig-zig: x = {x} and its parent {p} are both {side} children. Rotate the parent {p} first, then x.',
		zigzag: 'zig-zag: x = {x} is a {side} child, its parent {p} is not. Rotate x twice.',
		rotated: 'x = {x} is now at depth {d}. The order of the sequence did not change.',
		splayDone: 'splay({x}, {goal}) done: {x} is {where}.',
		tagged: 'Now the subtree under {y} holds exactly positions {l}..{r}: flip its reverse tag. Nothing else moves; the children are swapped later, when a kth walks through.',
		read: 'get({l}) = {val}: the node is the root now.',
		opDone: 'After "{op}": the sequence is {seq}.',
		done: 'Done: {seq}. {rot} rotations in total ({zz} zig-zig, {zg} zig-zag, {z} zig).',
	},
	vi: {
		start: 'Dãy 1..{n} giữa hai lính canh, dựng thành cây cân bằng. Các thao tác: {ops}.',
		revStart: 'reverse({l}, {r}): tìm nút ngay trước vị trí {l} (nút thứ {a}, tính cả lính canh) và nút ngay sau {r} (nút thứ {b}).',
		getStart: 'get({l}): tìm nút thứ {a} (lính canh là nút thứ 1).',
		kthLeft: 'kth({k}) tại {v}: cây con trái có {ls} nút, {k} ≤ {ls}: đi sang trái.',
		kthHere: 'kth({k}) tại {v}: cây con trái có {ls} nút, nên đây là nút thứ {k}.',
		kthRight: 'kth({k}) tại {v}: cây con trái có {ls} nút, {k} > {ls} + 1: sang phải và tìm nút thứ {k2} ở đó.',
		kthPush: 'kth tại {v}: nút mang nhãn đảo ngược. push đổi chỗ hai con trong bộ nhớ và chuyển nhãn cho cả hai con (hình vẽ đã cho thấy chúng đổi chỗ từ trước).',
		zig: 'zig: cha {p} của x = {x} là đỉnh của lần splay này (cha của nó là đích). Một phép quay đưa x lên.',
		zigzig: 'zig-zig: x = {x} và cha {p} đều là con {side}. Quay cha {p} trước, rồi quay x.',
		zigzag: 'zig-zag: x = {x} là con {side}, cha {p} thì không. Quay x hai lần.',
		rotated: 'x = {x} giờ ở độ sâu {d}. Thứ tự của dãy không đổi.',
		splayDone: 'splay({x}, {goal}) xong: {x} {where}.',
		tagged: 'Giờ cây con dưới {y} chứa đúng các vị trí {l}..{r}: lật nhãn đảo ngược của nó. Không có gì khác di chuyển; hai con được đổi chỗ sau, khi một lần kth đi qua.',
		read: 'get({l}) = {val}: nút đó giờ là gốc.',
		opDone: 'Sau "{op}": dãy là {seq}.',
		done: 'Xong: {seq}. Tổng cộng {rot} phép quay ({zz} zig-zig, {zg} zig-zag, {z} zig).',
	},
};

export const errors: Messages = {
	en: {
		n: 'n: one integer from 1 to 12.',
		ops: 'Operations: 1 to 6 items, each "l-r" (reverse, 1 ≤ l ≤ r ≤ n) or "?i" (read position i, 1 ≤ i ≤ n).',
	},
	vi: {
		n: 'n: một số nguyên từ 1 đến 12.',
		ops: 'Thao tác: 1 đến 6 mục, mỗi mục là "l-r" (đảo, 1 ≤ l ≤ r ≤ n) hoặc "?i" (đọc vị trí i, 1 ≤ i ≤ n).',
	},
};

const opText = (o: SplayOp) => (o.r ? `${o.l}-${o.r}` : `?${o.l}`);
const SIDE = { en: ['left', 'right'], vi: ['trái', 'phải'] } as const;

export function* splaySteps(input: SplayInput, lang: Lang): Generator<Step<SplayFrame>> {
	const t = T_[lang];
	const n = input.n;
	const N = n + 3;
	const ch: [number, number][] = Array.from({ length: N }, () => [0, 0]);
	const par = new Array<number>(N).fill(0);
	const sz = new Array<number>(N).fill(0);
	const val = new Array<number>(N).fill(0);
	const rev = new Array<boolean>(N).fill(false);
	for (let i = 0; i < n; i += 1) val[i + 2] = i + 1;
	let root = 0;
	let rotations = 0;
	let zig = 0;
	let zigzig = 0;
	let zigzag = 0;
	const pull = (v: number) => {
		sz[v] = 1 + sz[ch[v][0]] + sz[ch[v][1]];
	};
	const build = (l: number, r: number, p: number): number => {
		if (l > r) return 0;
		const m = (l + r) >> 1;
		par[m] = p;
		ch[m][0] = build(l, m - 1, m);
		ch[m][1] = build(m + 1, r, m);
		pull(m);
		return m;
	};
	root = build(1, n + 2, 0);
	const push = (v: number) => {
		if (rev[v]) {
			const a = ch[v][0];
			ch[v][0] = ch[v][1];
			ch[v][1] = a;
			if (ch[v][0]) rev[ch[v][0]] = !rev[ch[v][0]];
			if (ch[v][1]) rev[ch[v][1]] = !rev[ch[v][1]];
			rev[v] = false;
		}
	};
	const side = (x: number) => (ch[par[x]][1] === x ? 1 : 0);
	const rotate = (x: number) => {
		const p = par[x];
		const g = par[p];
		const d = side(x);
		const b = ch[x][d ^ 1];
		if (g) ch[g][side(p)] = x;
		else root = x; // the template sets root once, after the loop; the drawing needs it after every rotation
		par[x] = g;
		ch[x][d ^ 1] = p;
		par[p] = x;
		ch[p][d] = b;
		if (b) par[b] = p;
		pull(p), pull(x);
		rotations += 1;
	};
	const isSentinel = (v: number) => v === 1 || v === n + 2;
	const name = (v: number) => (v === 1 ? '⟨' : v === n + 2 ? '⟩' : String(val[v]));
	const depthOf = (x: number) => {
		let d = 0;
		while (par[x]) (d += 1), (x = par[x]);
		return d;
	};

	/** logical children: flips of all ancestors' pending tags applied */
	const logical = () => {
		const L_ = new Map<number, number>();
		const R_ = new Map<number, number>();
		const st: [number, boolean][] = root ? [[root, false]] : [];
		while (st.length) {
			const [v, f0] = st.pop()!;
			const f = f0 !== rev[v];
			const a = ch[v][f ? 1 : 0];
			const b = ch[v][f ? 0 : 1];
			L_.set(v, a), R_.set(v, b);
			if (a) st.push([a, f]);
			if (b) st.push([b, f]);
		}
		return { L_, R_ };
	};
	const seq = () => {
		const { L_, R_ } = logical();
		const out: number[] = [];
		const st: number[] = [];
		let v = root;
		while (v || st.length) {
			while (v) st.push(v), (v = L_.get(v) ?? 0);
			v = st.pop()!;
			if (!isSentinel(v)) out.push(val[v]);
			v = R_.get(v) ?? 0;
		}
		return out;
	};
	const legend = (['active', 'visited', 'done', 'candidate', 'range', 'muted'] as const).map((m) => ({ mark: m as Mark, label: t.L[m] }));
	const subtree = (v: number, into: Record<number, Mark>, m: Mark) => {
		const st = v ? [v] : [];
		while (st.length) {
			const u = st.pop()!;
			into[u] = m;
			for (const c of ch[u]) if (c) st.push(c);
		}
	};
	const height = (v: number): number => (v ? 1 + Math.max(height(ch[v][0]), height(ch[v][1])) : 0);

	const frame = (marks: Record<number, Mark> = {}): SplayFrame => {
		const { L_, R_ } = logical();
		const tree = drawForest([
			{
				root,
				left: (v: number) => L_.get(v) ?? 0,
				right: (v: number) => R_.get(v) ?? 0,
				label: name,
				id: (v: number) => v,
				sub: (v: number) => `${sz[v]}${rev[v] ? ' ↺' : ''}`,
				mark: (v: number) => marks[v] ?? (rev[v] ? 'candidate' : isSentinel(v) ? 'muted' : undefined),
				edgeMark: (p: number, c: number) => (marks[p] === 'range' && marks[c] === 'range' ? 'range' : undefined),
				empty: (v: number) => !v,
			},
		]);
		return {
			panels: [{ title: t.tree, tree }],
			stats: [
				{ label: t.n, value: seq().join(' ') },
				{ label: t.rot, value: rotations },
				{ label: t.depth, value: height(root) },
			],
			legend,
		};
	};

	function* kth(k0: number): Generator<Step<SplayFrame>, number> {
		let v = root;
		let k = k0;
		const seen: number[] = [];
		while (true) {
			if (rev[v]) {
				const m: Record<number, Mark> = {};
				for (const s of seen) m[s] = 'visited';
				m[v] = 'active';
				yield { state: frame(m), line: L.kthPush, msg: 'kthPush', args: { v: name(v) } };
			}
			push(v);
			const ls = sz[ch[v][0]];
			const m: Record<number, Mark> = {};
			for (const s of seen) m[s] = 'visited';
			m[v] = 'active';
			if (k <= ls) {
				yield { state: frame(m), line: L.kthLeft, msg: 'kthLeft', vars: { k, ls }, args: { v: name(v) } };
				seen.push(v);
				v = ch[v][0];
			} else if (k === ls + 1) {
				yield { state: frame(m), line: L.kthHere, msg: 'kthHere', vars: { k, ls }, args: { v: name(v) } };
				return v;
			} else {
				yield { state: frame(m), line: L.kthRight, msg: 'kthRight', vars: { k, ls }, args: { v: name(v), k2: k - ls - 1 } };
				seen.push(v);
				k -= ls + 1;
				v = ch[v][1];
			}
		}
	}

	function* splay(x: number, goal: number, line: number): Generator<Step<SplayFrame>> {
		const keep: Record<number, Mark> = goal ? { [goal]: 'muted' } : {};
		while (par[x] !== goal) {
			const p = par[x];
			const g = par[p];
			let msg: string;
			let sd: number;
			if (g !== goal) {
				const same = side(x) === side(p);
				msg = same ? 'zigzig' : 'zigzag';
				sd = side(x);
			} else {
				msg = 'zig';
				sd = side(x);
			}
			const marks: Record<number, Mark> = { ...keep, [x]: 'active', [p]: 'visited' };
			if (g && g !== goal) marks[g] = 'visited';
			// the side as drawn (logical): every ancestor is pushed, so memory and picture agree here
			yield { state: frame(marks), line: msg === 'zig' ? L.zig : L.zz, msg, args: { x: name(x), p: name(p), side: SIDE[lang][sd] } };
			if (msg === 'zigzig') rotate(p), rotate(x), (zigzig += 1);
			else if (msg === 'zigzag') rotate(x), rotate(x), (zigzag += 1);
			else rotate(x), (zig += 1);
			const after: Record<number, Mark> = { ...keep, [x]: 'done', [p]: 'done' };
			if (g && g !== goal) after[g] = 'done';
			yield { state: frame(after), line: L.zig, msg: 'rotated', args: { x: name(x), d: depthOf(x) } };
		}
		if (!goal) root = x;
		const where =
			lang === 'en'
				? goal
					? `a child of ${name(goal)}`
					: 'the root'
				: goal
					? `là con của ${name(goal)}`
					: 'là gốc';
		yield { state: frame({ ...keep, [x]: 'done' }), line, msg: 'splayDone', args: { x: name(x), goal: goal ? name(goal) : 0, where } };
	}

	yield { state: frame(), msg: 'start', args: { n, ops: input.ops.map(opText).join(' ') } };
	const reads: number[] = [];
	for (const op of input.ops) {
		if (op.r) {
			yield { state: frame(), line: L.rangeFind, msg: 'revStart', args: { l: op.l, r: op.r, a: op.l, b: op.r + 2 } };
			const x = yield* kth(op.l);
			const y = yield* kth(op.r + 2);
			yield* splay(x, 0, L.rangeX);
			yield* splay(y, x, L.rangeY);
			const s = ch[y][0];
			rev[s] = !rev[s];
			const m: Record<number, Mark> = {};
			subtree(s, m, 'range');
			m[x] = 'muted';
			m[y] = 'muted';
			yield { state: frame(m), line: L.tag, msg: 'tagged', args: { y: name(y), l: op.l, r: op.r } };
		} else {
			yield { state: frame(), line: L.getFind, msg: 'getStart', args: { l: op.l, a: op.l + 1 } };
			const x = yield* kth(op.l + 1);
			yield* splay(x, 0, L.getRet);
			reads.push(val[x]);
			yield { state: frame({ [x]: 'done' }), line: L.getRet, msg: 'read', args: { l: op.l, val: val[x] } };
		}
		yield { state: frame(), msg: 'opDone', args: { op: opText(op), seq: seq().join(' ') } };
	}
	const last = frame();
	last.result = { seq: seq(), reads, rotations, zig, zigzig, zigzag };
	yield { state: last, msg: 'done', args: { seq: seq().join(' '), rot: rotations, zz: zigzig, zg: zigzag, z: zig } };
}

/** The worked example: the Luogu P3391 sample (n = 5; reverse 1..3 twice, then 1..4). */
export const EXAMPLE: SplayInput = { n: 5, ops: [{ l: 1, r: 3 }, { l: 1, r: 3 }, { l: 1, r: 4 }] };

export function parseN(raw: string): number | null {
	const s = raw.trim();
	if (!/^\d{1,2}$/.test(s)) return null;
	const v = Number(s);
	return v >= 1 && v <= 12 ? v : null;
}

export function parseOps(raw: string, n: number): SplayOp[] | null {
	const tokens = raw.replace(/[–−]/g, '-').split(/[\s,;]+/).filter(Boolean);
	if (tokens.length < 1 || tokens.length > 6) return null;
	const ops: SplayOp[] = [];
	for (const tok of tokens) {
		let m = /^(\d{1,2})-(\d{1,2})$/.exec(tok);
		if (m) {
			const l = Number(m[1]);
			const r = Number(m[2]);
			if (l < 1 || l > r || r > n) return null;
			ops.push({ l, r });
			continue;
		}
		m = /^\?(\d{1,2})$/.exec(tok);
		if (m) {
			const l = Number(m[1]);
			if (l < 1 || l > n) return null;
			ops.push({ l, r: 0 });
			continue;
		}
		return null;
	}
	return ops;
}

export const splayDemo: EngineDemo<SplayInput, SplayFrame> = {
	id: 'splay',
	code: CODE,
	messages,
	errors,
	fields: [
		{ key: 'n', label: { en: 'n', vi: 'n' }, hint: { en: '1 to 12', vi: '1 đến 12' }, size: 'narrow' },
		{ key: 'ops', label: { en: 'operations', vi: 'thao tác' }, hint: { en: '"l-r" reverses, "?i" reads; up to 6', vi: '"l-r" là đảo, "?i" là đọc; tối đa 6' } },
	],
	example: EXAMPLE,
	random(rnd) {
		const n = randInt(rnd, 4, 9);
		const k = randInt(rnd, 2, 4);
		const ops: SplayOp[] = [];
		for (let i = 0; i < k; i += 1) {
			if (rnd() < 0.2) ops.push({ l: randInt(rnd, 1, n), r: 0 });
			else {
				const a = randInt(rnd, 1, n);
				const b = randInt(rnd, 1, n);
				ops.push({ l: Math.min(a, b), r: Math.max(a, b) });
			}
		}
		return { n, ops };
	},
	format: (input) => ({ n: String(input.n), ops: input.ops.map(opText).join(' ') }),
	parse(raw): ParseResult<SplayInput> {
		const n = parseN(raw.n ?? '');
		if (n === null) return { ok: false, error: 'n' };
		const ops = parseOps(raw.ops ?? '', n);
		if (ops === null) return { ok: false, error: 'ops' };
		return { ok: true, value: { n, ops } };
	},
	run: splaySteps,
};

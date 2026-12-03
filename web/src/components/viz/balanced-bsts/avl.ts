/**
 * Model of the Balanced BSTs page: insert / erase of templates/data-structures/avl-ordered-multiset.cpp step by step
 * on small integer keys ("25" inserts 25, "-25" erases one copy of 25). The same arrays and the same order of
 * operations as the template: descend, then rebalance every node on the way back (pull, then LL / LR / RR / RL).
 */
import template from '../../../../../templates/data-structures/avl-ordered-multiset.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineTable, randInt, type EngineDemo, type ParseResult, type Stat } from '../kit/stepper/demo';
import { drawForest, type BTree } from './bst-draw';

export const CODE = [
	extractBlock(template, 'int rotate_right(int v)'),
	extractBlock(template, 'int rotate_left(int v)'),
	extractBlock(template, 'int rebalance(int v)'),
	extractBlock(template, 'int insert(int v, long long x)'),
	extractBlock(template, 'int detach_min(int v'),
	extractBlock(template, 'int erase(int v, long long x'),
].join('\n');

export const L = lineTable(CODE, {
	rotR: 'int rotate_right(int v)',
	rotL: 'int rotate_left(int v)',
	LR: 'lc[v] = rotate_left(lc[v]);',
	LL: 'return rotate_right(v);',
	RL: 'rc[v] = rotate_right(rc[v]);',
	RR: 'return rotate_left(v);',
	insNew: 'if (!v) return make(x);',
	insDup: '++cnt[v], pull(v);',
	insLeft: 'if (x < key[v]) lc[v] = insert(lc[v], x);',
	insRight: 'else rc[v] = insert(rc[v], x);',
	insBack: ['int insert(int v', 'return rebalance(v);'],
	erMissing: ['int erase(int v', 'if (!v) return 0;'],
	erLeft: 'if (x < key[v]) lc[v] = erase(lc[v], x, found);',
	erRight: 'else if (x > key[v]) rc[v] = erase(rc[v], x, found);',
	erCnt: '--cnt[v], pull(v);',
	erOne: 'if (!lc[v] || !rc[v]) return lc[v] ? lc[v] : rc[v];',
	erSucc: 'rc[v] = detach_min(rc[v], m);',
	erBack: ['int erase(int v', 'return rebalance(v);'],
});

/** an operation: insert x (x > 0) or erase one copy of -x (x < 0) */
export interface AvlInput {
	ops: number[];
}

export interface AvlFrame {
	panels: { title: string; tree: BTree }[];
	stats: Stat[];
	legend: { mark: Mark; label: string }[];
	result?: { inorder: number[]; heights: number[]; rotations: number; maxAbsBalance: number };
}

const T_ = {
	en: {
		tree: 'AVL tree: key (×count), under it height h and balance = h(left) − h(right)',
		n: 'nodes',
		h: 'height',
		rot: 'rotations',
		L: { active: 'node being visited', visited: 'path from the root', bad: 'balance ±2: must be repaired', done: 'just placed / rotated', candidate: 'node being removed' },
	},
	vi: {
		tree: 'Cây AVL: khóa (×số lần), dưới là chiều cao h và độ cân bằng = h(trái) − h(phải)',
		n: 'số nút',
		h: 'chiều cao',
		rot: 'số phép quay',
		L: { active: 'nút đang thăm', visited: 'đường đi từ gốc', bad: 'độ cân bằng ±2: phải sửa', done: 'vừa đặt / vừa quay', candidate: 'nút bị xóa' },
	},
} as const;

export const messages: Messages = {
	en: {
		start: 'The empty tree. Operations: {ops} (a minus sign erases one copy).',
		insLeft: 'insert({x}) at {k}: {x} < {k}, go into the left subtree.',
		insRight: 'insert({x}) at {k}: {x} > {k}, go into the right subtree.',
		insNew: 'insert({x}): the walk reached an empty place; the new node {x} is a leaf of height 1. On the way back every node on the path is pulled and checked.',
		insDup: 'insert({x}): {x} is already here, its count becomes {c}. Sizes change, heights do not.',
		caseLL: 'Back at {k}: left height {hl}, right height {hr}, balance +2, and the left child leans left (or is level): case LL, one right rotation at {k}.',
		caseLR: 'Back at {k}: left height {hl}, right height {hr}, balance +2, and the left child leans right: case LR, rotate the left child left, then {k} right.',
		caseRR: 'Back at {k}: left height {hl}, right height {hr}, balance −2, and the right child leans right (or is level): case RR, one left rotation at {k}.',
		caseRL: 'Back at {k}: left height {hl}, right height {hr}, balance −2, and the right child leans left: case RL, rotate the right child right, then {k} left.',
		rotated: 'After the rotation {r} is the root of this subtree, with height {h}: every balance in it is −1, 0 or +1 again, and the in-order did not change.',
		erLeft: 'erase({x}) at {k}: {x} < {k}, go left.',
		erRight: 'erase({x}) at {k}: {x} > {k}, go right.',
		erMissing: 'erase({x}): the walk fell off the tree, {x} is not stored. Nothing changes.',
		erCnt: 'erase({x}): {x} is stored {c1} times; its count becomes {c}.',
		erOne: 'erase({x}): {x} has at most one child, which takes its place. On the way back every ancestor is rebalanced.',
		erSucc: 'erase({x}): {x} has two children. Its successor {s} (the leftmost node of the right subtree) is detached, rebalancing on the way up, and takes the place of {x}.',
		opDone: 'After "{op}": keys in order {seq}; height {h} with {n} nodes.',
		done: 'Done: {n} nodes, height {h}, {r} rotations in total. Every balance is −1, 0 or +1.',
	},
	vi: {
		start: 'Cây rỗng. Các thao tác: {ops} (dấu trừ là xóa một bản).',
		insLeft: 'insert({x}) tại {k}: {x} < {k}, đi vào cây con trái.',
		insRight: 'insert({x}) tại {k}: {x} > {k}, đi vào cây con phải.',
		insNew: 'insert({x}): đường đi tới một chỗ trống; nút mới {x} là lá có chiều cao 1. Trên đường về, mọi nút trên đường đi được pull và kiểm tra.',
		insDup: 'insert({x}): {x} đã có, số lần của nó thành {c}. Kích thước đổi, chiều cao không đổi.',
		caseLL: 'Quay về {k}: chiều cao trái {hl}, phải {hr}, độ cân bằng +2, và con trái lệch trái (hoặc cân): trường hợp LL, một phép quay phải tại {k}.',
		caseLR: 'Quay về {k}: chiều cao trái {hl}, phải {hr}, độ cân bằng +2, và con trái lệch phải: trường hợp LR, quay trái con trái, rồi quay phải {k}.',
		caseRR: 'Quay về {k}: chiều cao trái {hl}, phải {hr}, độ cân bằng −2, và con phải lệch phải (hoặc cân): trường hợp RR, một phép quay trái tại {k}.',
		caseRL: 'Quay về {k}: chiều cao trái {hl}, phải {hr}, độ cân bằng −2, và con phải lệch trái: trường hợp RL, quay phải con phải, rồi quay trái {k}.',
		rotated: 'Sau phép quay, {r} là gốc của cây con này, chiều cao {h}: mọi độ cân bằng trong đó lại là −1, 0 hoặc +1, và thứ tự giữa không đổi.',
		erLeft: 'erase({x}) tại {k}: {x} < {k}, đi sang trái.',
		erRight: 'erase({x}) tại {k}: {x} > {k}, đi sang phải.',
		erMissing: 'erase({x}): đường đi rơi khỏi cây, {x} không có trong cây. Không có gì thay đổi.',
		erCnt: 'erase({x}): {x} đang có {c1} bản; số lần của nó thành {c}.',
		erOne: 'erase({x}): {x} có nhiều nhất một con, con đó thế chỗ nó. Trên đường về, mọi tổ tiên được cân bằng lại.',
		erSucc: 'erase({x}): {x} có hai con. Nút kế tiếp {s} (nút trái nhất của cây con phải) được tách ra, cân bằng lại trên đường đi lên, rồi thế chỗ {x}.',
		opDone: 'Sau "{op}": các khóa theo thứ tự {seq}; chiều cao {h} với {n} nút.',
		done: 'Xong: {n} nút, chiều cao {h}, tổng cộng {r} phép quay. Mọi độ cân bằng đều là −1, 0 hoặc +1.',
	},
};

export const errors: Messages = {
	en: { ops: 'Operations: 1 to 12 integers, each from 1 to 99 (insert) or from −99 to −1 (erase one copy); at most 10 distinct keys.' },
	vi: { ops: 'Thao tác: 1 đến 12 số nguyên, mỗi số từ 1 đến 99 (chèn) hoặc từ −99 đến −1 (xóa một bản); nhiều nhất 10 khóa khác nhau.' },
};

const opText = (x: number) => (x < 0 ? `−${-x}` : String(x));

export function* avlSteps(input: AvlInput, lang: Lang): Generator<Step<AvlFrame>> {
	const t = T_[lang];
	const lc = [0];
	const rc = [0];
	const ht = [0];
	const sz = [0];
	const cnt = [0];
	const key = [0];
	let root = 0;
	let rotations = 0;
	const make = (x: number) => {
		lc.push(0), rc.push(0), ht.push(1), sz.push(1), cnt.push(1), key.push(x);
		return key.length - 1;
	};
	const pull = (v: number) => {
		ht[v] = 1 + Math.max(ht[lc[v]], ht[rc[v]]);
		sz[v] = cnt[v] + sz[lc[v]] + sz[rc[v]];
	};
	const bal = (v: number) => ht[lc[v]] - ht[rc[v]];
	const rotR = (v: number) => {
		const x = lc[v];
		lc[v] = rc[x];
		rc[x] = v;
		pull(v), pull(x);
		rotations += 1;
		return x;
	};
	const rotL = (v: number) => {
		const x = rc[v];
		rc[v] = lc[x];
		lc[x] = v;
		pull(v), pull(x);
		rotations += 1;
		return x;
	};
	const name = (v: number) => (cnt[v] > 1 ? `${key[v]}×${cnt[v]}` : String(key[v]));
	const legend = (['active', 'visited', 'bad', 'done', 'candidate'] as const).map((m) => ({ mark: m as Mark, label: t.L[m] }));

	const frame = (marks: Record<number, Mark> = {}): AvlFrame => {
		const tree = drawForest([
			{
				root: root,
				left: (v: number) => lc[v],
				right: (v: number) => rc[v],
				label: name,
				id: (v: number) => v,
				sub: (v: number) => `h${ht[v]} ${bal(v) > 0 ? '+' : bal(v) < 0 ? '−' : ''}${Math.abs(bal(v))}`,
				mark: (v: number) => marks[v],
				edgeMark: (p: number, c: number) => (marks[p] === 'visited' && (marks[c] === 'visited' || marks[c] === 'active') ? 'visited' : undefined),
				empty: (v: number) => !v,
			},
		]);
		return {
			panels: [{ title: t.tree, tree }],
			stats: [
				{ label: t.n, value: tree.nodes.length },
				{ label: t.h, value: ht[root] },
				{ label: t.rot, value: rotations },
			],
			legend,
		};
	};

	const path: number[] = [];
	const pathMarks = (extra: Record<number, Mark> = {}) => {
		const m: Record<number, Mark> = {};
		for (const p of path) m[p] = 'visited';
		return { ...m, ...extra };
	};

	/** points the parent of `old` (the top of `path`, or the root) at `nw`, as the caller's assignment will */
	const relink = (old: number, nw: number) => {
		const p = path[path.length - 1];
		if (!p) root = nw;
		else if (lc[p] === old) lc[p] = nw;
		else if (rc[p] === old) rc[p] = nw;
	};

	/** the template's rebalance, with a step when a case fires */
	function* rebalance(v: number, back: number): Generator<Step<AvlFrame>, number> {
		pull(v);
		const b = bal(v);
		if (b > 1 || b < -1) {
			const left = b > 1;
			const child = left ? lc[v] : rc[v];
			const dbl = left ? bal(child) < 0 : bal(child) > 0;
			const c = left ? (dbl ? 'caseLR' : 'caseLL') : dbl ? 'caseRL' : 'caseRR';
			yield { state: frame(pathMarks({ [v]: 'bad' })), line: back, msg: c, vars: { hl: ht[lc[v]], hr: ht[rc[v]] }, args: { k: name(v), hl: ht[lc[v]], hr: ht[rc[v]] } };
			let r: number;
			if (left) {
				if (dbl) lc[v] = rotL(lc[v]);
				r = rotR(v);
			} else {
				if (dbl) rc[v] = rotR(rc[v]);
				r = rotL(v);
			}
			relink(v, r);
			const line = left ? (dbl ? L.LR : L.LL) : dbl ? L.RL : L.RR;
			yield { state: frame(pathMarks({ [r]: 'done', [lc[r]]: 'done', [rc[r]]: 'done' })), line, msg: 'rotated', args: { r: name(r), h: ht[r] } };
			return r;
		}
		return v;
	}

	function* insert(v: number, x: number): Generator<Step<AvlFrame>, number> {
		if (x === key[v]) {
			cnt[v] += 1;
			pull(v);
			yield { state: frame(pathMarks({ [v]: 'done' })), line: L.insDup, msg: 'insDup', args: { x, c: cnt[v] } };
			return v;
		}
		const goLeft = x < key[v];
		yield { state: frame(pathMarks({ [v]: 'active' })), line: goLeft ? L.insLeft : L.insRight, msg: goLeft ? 'insLeft' : 'insRight', vars: { x, k: key[v] }, args: { x, k: name(v) } };
		path.push(v);
		const c = goLeft ? lc[v] : rc[v];
		let child: number;
		if (!c) {
			child = make(x);
			if (goLeft) lc[v] = child;
			else rc[v] = child;
			yield { state: frame(pathMarks({ [child]: 'done' })), line: L.insNew, msg: 'insNew', args: { x } };
		} else child = yield* insert(c, x);
		if (goLeft) lc[v] = child;
		else rc[v] = child;
		path.pop();
		return yield* rebalance(v, L.insBack);
	}

	function* detachMin(v: number, out: { m: number }): Generator<Step<AvlFrame>, number> {
		if (!lc[v]) {
			out.m = v;
			return rc[v];
		}
		path.push(v);
		lc[v] = yield* detachMin(lc[v], out);
		path.pop();
		return yield* rebalance(v, L.erBack);
	}

	function* erase(v: number, x: number): Generator<Step<AvlFrame>, number> {
		if (!v) {
			yield { state: frame(pathMarks()), line: L.erMissing, msg: 'erMissing', args: { x } };
			return 0;
		}
		if (x !== key[v]) {
			const goLeft = x < key[v];
			yield { state: frame(pathMarks({ [v]: 'active' })), line: goLeft ? L.erLeft : L.erRight, msg: goLeft ? 'erLeft' : 'erRight', vars: { x, k: key[v] }, args: { x, k: name(v) } };
			path.push(v);
			const child = yield* erase(goLeft ? lc[v] : rc[v], x);
			if (goLeft) lc[v] = child;
			else rc[v] = child;
			path.pop();
			return yield* rebalance(v, L.erBack);
		}
		if (cnt[v] > 1) {
			cnt[v] -= 1;
			pull(v);
			yield { state: frame(pathMarks({ [v]: 'done' })), line: L.erCnt, msg: 'erCnt', args: { x, c1: cnt[v] + 1, c: cnt[v] } };
			return v;
		}
		if (!lc[v] || !rc[v]) {
			yield { state: frame(pathMarks({ [v]: 'candidate' })), line: L.erOne, msg: 'erOne', args: { x } };
			return lc[v] ? lc[v] : rc[v];
		}
		// the successor: leftmost node of the right subtree
		let s = rc[v];
		while (lc[s]) s = lc[s];
		yield { state: frame(pathMarks({ [v]: 'candidate', [s]: 'active' })), line: L.erSucc, msg: 'erSucc', args: { x, s: name(s) } };
		path.push(v);
		const out = { m: 0 };
		rc[v] = yield* detachMin(rc[v], out);
		path.pop();
		const m = out.m;
		lc[m] = lc[v];
		rc[m] = rc[v];
		relink(v, m);
		return yield* rebalance(m, L.erBack);
	}

	const inorderKeys = (): number[] => {
		const out: number[] = [];
		const walk = (v: number) => {
			if (!v) return;
			walk(lc[v]);
			for (let i = 0; i < cnt[v]; i += 1) out.push(key[v]);
			walk(rc[v]);
		};
		walk(root);
		return out;
	};

	yield { state: frame(), msg: 'start', args: { ops: input.ops.map(opText).join(' ') } };
	for (const op of input.ops) {
		path.length = 0;
		if (op > 0 && !root) {
			root = make(op);
			yield { state: frame({ [root]: 'done' }), line: L.insNew, msg: 'insNew', args: { x: op } };
		} else if (op > 0) root = yield* insert(root, op);
		else root = yield* erase(root, -op);
		const seq = inorderKeys();
		yield { state: frame(), line: op > 0 ? L.insBack : L.erBack, msg: 'opDone', args: { op: opText(op), seq: seq.join(' ') || '∅', h: ht[root], n: countNodes(root) } };
	}
	function countNodes(v: number): number {
		return v ? 1 + countNodes(lc[v]) + countNodes(rc[v]) : 0;
	}
	const last = frame();
	const heights: number[] = [];
	let maxAbs = 0;
	const walk = (v: number) => {
		if (!v) return;
		walk(lc[v]);
		heights.push(ht[v]);
		maxAbs = Math.max(maxAbs, Math.abs(bal(v)));
		walk(rc[v]);
	};
	walk(root);
	last.result = { inorder: inorderKeys(), heights, rotations, maxAbsBalance: maxAbs };
	yield { state: last, msg: 'done', args: { n: countNodes(root), h: ht[root], r: rotations } };
}

/** The worked example: the classic sequence with an RR, an RR and an RL case, then two erases (a single rotation on a level child). */
export const EXAMPLE: AvlInput = { ops: [10, 20, 30, 40, 50, 25, -40, -50] };

export function parseOps(raw: string): AvlInput | 'ops' {
	const tokens = raw.replace(/−/g, '-').split(/[\s,;]+/).filter(Boolean);
	if (tokens.length < 1 || tokens.length > 12) return 'ops';
	const ops: number[] = [];
	for (const tok of tokens) {
		if (!/^-?\d{1,2}$/.test(tok)) return 'ops';
		const v = Number(tok);
		if (v === 0 || v < -99 || v > 99) return 'ops';
		ops.push(v);
	}
	if (new Set(ops.filter((x) => x > 0)).size > 10) return 'ops';
	return { ops };
}

export const avlDemo: EngineDemo<AvlInput, AvlFrame> = {
	id: 'avl',
	code: CODE,
	messages,
	errors,
	fields: [{ key: 'ops', label: { en: 'operations', vi: 'thao tác' }, hint: { en: 'x inserts x, −x erases one copy; up to 12', vi: 'x là chèn x, −x là xóa một bản; tối đa 12' } }],
	example: EXAMPLE,
	random(rnd) {
		const n = randInt(rnd, 5, 9);
		const ops: number[] = [];
		const live: number[] = [];
		for (let i = 0; i < n; i += 1) {
			if (live.length > 2 && rnd() < 0.25) {
				const x = live.splice(randInt(rnd, 0, live.length - 1), 1)[0];
				ops.push(-x);
			} else {
				const x = randInt(rnd, 1, 60);
				ops.push(x);
				live.push(x);
			}
		}
		return { ops };
	},
	format: (input) => ({ ops: input.ops.join(' ') }),
	parse(raw): ParseResult<AvlInput> {
		const r = parseOps(raw.ops ?? '');
		return typeof r === 'string' ? { ok: false, error: r } : { ok: true, value: r };
	},
	run: avlSteps,
};

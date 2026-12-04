/**
 * Model of the Interval Trees page: templates/data-structures/interval-tree-overlap-treap.cpp step by step.
 * Intervals [l, r) are inserted in the given order with the template's priorities (splitmix64 from state 0, one
 * value per insert), so the tree drawn here is the tree the C++ program builds. Then first_overlap(ql, qr) walks
 * the tree exactly like the template (prune a left subtree whose max_r <= ql, stop once l >= qr), and
 * for_each_overlap(ql, qr) lists every overlapping interval. Nodes are drawn in (l, r) order; under each node is
 * its subtree max_r.
 */
import template from '../../../../../templates/data-structures/interval-tree-overlap-treap.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineTable, randInt, type EngineDemo, type ParseResult, type Stat } from '../kit/stepper/demo';
import { drawForest, type BTree } from '../balanced-bsts/bst-draw';

export const CODE = [
	extractBlock(template, 'static bool insert(Node *&t, Node *item)'),
	extractBlock(template, 'static void rotate_right(Node *&t)'),
	extractBlock(template, 'static Node *first_overlap(Node *t, long long ql, long long qr)'),
	extractBlock(template, 'static void report(Node *t, long long ql, long long qr, F &f)'),
].join('\n');

export const L = lineTable(CODE, {
	leaf: 't = item;',
	rotR: 'if (done && t->left->pri > t->pri) rotate_right(t);',
	rotL: 'if (done && t->right->pri > t->pri) rotate_left(t);',
	pull: ['static bool insert(Node *&t, Node *item)', 'pull(t);'],
	goLeft: 'if (t->left && t->left->max_r > ql) {',
	enterLeft: 't = t->left;',
	tooLate: 'if (t->l >= qr) return nullptr;',
	found: 'if (t->r > ql) return t;',
	goRight: 't = t->right;',
	none: ['t = t->right;', 'return nullptr;'],
	repPrune: 'if (!t || t->max_r <= ql) return;',
	repStop: 'if (t->l >= qr) return;',
	repHit: 'if (t->r > ql) f(t->l, t->r);',
});

export interface Iv {
	l: number;
	r: number;
}
export interface ItInput {
	ivs: Iv[];
	q: Iv;
}

interface Node {
	id: number;
	l: number;
	r: number;
	maxR: number;
	pri: bigint;
	left: Node | null;
	right: Node | null;
}

export interface ItFrame {
	panels: { title: string; tree: BTree }[];
	stats: Stat[];
	legend: { mark: Mark; label: string }[];
	result?: { inorder: Iv[]; first: Iv | null; all: Iv[]; height: number; rotations: number; visitedFirst: number };
}

const MASK = (1n << 64n) - 1n;
/** The template's next_priority(): splitmix64 with a state that starts at 0. */
export function splitmix(count: number): bigint[] {
	const out: bigint[] = [];
	let state = 0n;
	for (let i = 0; i < count; i += 1) {
		state = (state + 0x9e3779b97f4a7c15n) & MASK;
		let z = state;
		z = ((z ^ (z >> 30n)) * 0xbf58476d1ce4e5b9n) & MASK;
		z = ((z ^ (z >> 27n)) * 0x94d049bb133111ebn) & MASK;
		out.push(z ^ (z >> 31n));
	}
	return out;
}

const T_ = {
	en: {
		tree: 'Interval tree (treap on (l, r)): each node is [l, r), under it the largest r in its subtree',
		size: 'intervals',
		height: 'height',
		query: 'query',
		answer: 'answer',
		found: 'listed',
		L: { active: 'current node', visited: 'on the search path', done: 'overlaps the query', bad: 'checked, no overlap', muted: 'pruned: never visited', candidate: 'just inserted' },
	},
	vi: {
		tree: 'Cây đoạn (treap theo (l, r)): mỗi nút là [l, r), dưới là r lớn nhất trong cây con',
		size: 'số đoạn',
		height: 'chiều cao',
		query: 'truy vấn',
		answer: 'kết quả',
		found: 'đã liệt kê',
		L: { active: 'nút đang xét', visited: 'trên đường tìm', done: 'giao truy vấn', bad: 'đã xét, không giao', muted: 'bị cắt: không bao giờ thăm', candidate: 'vừa chèn' },
	},
} as const;

export const messages: Messages = {
	en: {
		start: 'Insert {n} intervals in this order: {ivs}. Each gets the next priority of the template, so the shape is the one the C++ code builds.',
		leaf: 'insert {iv}: walk down by (l, r) (smaller goes left) and hang it as a leaf at depth {d}.',
		rotate: '{iv} has a larger priority than its parent {p}: rotate it up. Both nodes recompute max_r: {p} → {pm}, {iv} → {im}.',
		inserted: '{iv} is in. Every node on its path now has max_r = the largest r below it.',
		qStart: 'first_overlap({ql}, {qr}): find the stored interval with the smallest (l, r) that overlaps [{ql}, {qr}), that is l < {qr} and r > {ql}.',
		goLeft: 'At {iv}: the left subtree has max_r = {m} > {ql}, so some interval there ends after {ql}. Either it overlaps, or it starts at or after {qr} and then so do {iv} and everything to its right. The answer is on the left or nowhere: go left and never come back.',
		skipLeft: 'At {iv}: the left subtree has max_r = {m} ≤ {ql}: every interval in it ends by {ql}. Skip it without looking.',
		tooLate: 'At {iv}: it starts at {l} ≥ {qr}. It and its whole right subtree start too late: no overlap here.',
		found: 'At {iv}: {l} < {qr} and {r} > {ql}: it overlaps. Everything smaller was ruled out, so this is the answer.',
		goRight: 'At {iv}: it ends at {r} ≤ {ql}, no overlap. Go right.',
		none: 'The walk fell off the tree: no stored interval overlaps [{ql}, {qr}).',
		answer: 'first_overlap({ql}, {qr}) = {ans}. It looked at {k} of {n} nodes.',
		repStart: 'for_each_overlap({ql}, {qr}): list every overlapping interval in (l, r) order.',
		repPrune: 'Subtree of {iv}: max_r = {m} ≤ {ql}. Nothing in it ends after {ql}: skip its {c} node(s).',
		repStop: 'At {iv}: starts at {l} ≥ {qr}. It and its right subtree start too late: stop this branch.',
		repHit: 'At {iv}: overlaps [{ql}, {qr}): report it.',
		repMiss: 'At {iv}: ends at {r} ≤ {ql}: no overlap, but the right subtree may still have one.',
		repDone: 'Listed {k} interval(s): {all}. Nodes looked at: {v} of {n}.',
	},
	vi: {
		start: 'Chèn {n} đoạn theo thứ tự: {ivs}. Mỗi đoạn nhận độ ưu tiên tiếp theo của template, nên hình dạng cây đúng như chương trình C++ dựng.',
		leaf: 'chèn {iv}: đi xuống theo (l, r) (nhỏ hơn thì sang trái) và treo nó thành lá ở độ sâu {d}.',
		rotate: '{iv} có độ ưu tiên lớn hơn cha {p}: quay nó lên. Cả hai nút tính lại max_r: {p} → {pm}, {iv} → {im}.',
		inserted: 'Đã chèn {iv}. Mọi nút trên đường đi giờ có max_r = r lớn nhất phía dưới nó.',
		qStart: 'first_overlap({ql}, {qr}): tìm đoạn đã lưu có (l, r) nhỏ nhất giao [{ql}, {qr}), tức là l < {qr} và r > {ql}.',
		goLeft: 'Tại {iv}: cây con trái có max_r = {m} > {ql}, nên có một đoạn ở đó kết thúc sau {ql}. Hoặc nó giao truy vấn, hoặc nó bắt đầu từ {qr} trở đi, và khi đó {iv} cùng mọi đoạn bên phải cũng vậy. Đáp án nằm bên trái hoặc không tồn tại: sang trái và không bao giờ quay lại.',
		skipLeft: 'Tại {iv}: cây con trái có max_r = {m} ≤ {ql}: mọi đoạn trong đó kết thúc trước hoặc tại {ql}. Bỏ qua mà không cần xem.',
		tooLate: 'Tại {iv}: bắt đầu tại {l} ≥ {qr}. Nó và cả cây con phải bắt đầu quá muộn: không có đoạn giao ở đây.',
		found: 'Tại {iv}: {l} < {qr} và {r} > {ql}: giao. Mọi đoạn nhỏ hơn đã bị loại, nên đây là đáp án.',
		goRight: 'Tại {iv}: kết thúc tại {r} ≤ {ql}, không giao. Sang phải.',
		none: 'Đường đi rơi ra khỏi cây: không đoạn nào đã lưu giao [{ql}, {qr}).',
		answer: 'first_overlap({ql}, {qr}) = {ans}. Đã xem {k} trên {n} nút.',
		repStart: 'for_each_overlap({ql}, {qr}): liệt kê mọi đoạn giao theo thứ tự (l, r).',
		repPrune: 'Cây con của {iv}: max_r = {m} ≤ {ql}. Không đoạn nào trong đó kết thúc sau {ql}: bỏ qua {c} nút của nó.',
		repStop: 'Tại {iv}: bắt đầu tại {l} ≥ {qr}. Nó và cây con phải bắt đầu quá muộn: dừng nhánh này.',
		repHit: 'Tại {iv}: giao [{ql}, {qr}): báo cáo nó.',
		repMiss: 'Tại {iv}: kết thúc tại {r} ≤ {ql}: không giao, nhưng cây con phải vẫn có thể có.',
		repDone: 'Đã liệt kê {k} đoạn: {all}. Số nút đã xem: {v} trên {n}.',
	},
};

export const errors: Messages = {
	en: {
		ivs: 'Intervals: 1 to 10 distinct items "l-r" with 0 ≤ l < r ≤ 99.',
		q: 'Query: one item "l-r" with 0 ≤ l < r ≤ 99.',
	},
	vi: {
		ivs: 'Các đoạn: 1 đến 10 mục khác nhau dạng "l-r" với 0 ≤ l < r ≤ 99.',
		q: 'Truy vấn: một mục "l-r" với 0 ≤ l < r ≤ 99.',
	},
};

const ivText = (v: { l: number; r: number }) => `[${v.l}, ${v.r})`;
const less = (a: { l: number; r: number }, b: { l: number; r: number }) => a.l < b.l || (a.l === b.l && a.r < b.r);

export function* itSteps(input: ItInput, lang: Lang): Generator<Step<ItFrame>> {
	const t = T_[lang];
	const pris = splitmix(input.ivs.length);
	let root: Node | null = null;
	let rotations = 0;
	const ql = input.q.l;
	const qr = input.q.r;
	let qText = '';
	let answer = '';
	let listed: Iv[] = [];
	let showList = false;

	const maxOf = (v: Node | null) => (v ? v.maxR : -Infinity);
	const pull = (v: Node) => {
		v.maxR = Math.max(v.r, maxOf(v.left), maxOf(v.right));
	};
	const height = (v: Node | null): number => (v ? 1 + Math.max(height(v.left), height(v.right)) : 0);
	const count = (v: Node | null): number => (v ? 1 + count(v.left) + count(v.right) : 0);
	const legend = (['active', 'visited', 'done', 'bad', 'muted', 'candidate'] as const).map((m) => ({ mark: m as Mark, label: t.L[m] }));

	const frame = (marks: Map<Node, Mark> = new Map()): ItFrame => {
		const tree = drawForest<Node | null>([
			{
				root,
				left: (v) => v!.left,
				right: (v) => v!.right,
				label: (v) => `${v!.l},${v!.r}`,
				id: (v) => v!.id,
				sub: (v) => `${v!.maxR}`,
				mark: (v) => marks.get(v!),
				edgeMark: (p, c) => (marks.get(p!) === 'muted' && marks.get(c!) === 'muted' ? 'muted' : undefined),
				empty: (v) => !v,
			},
		]);
		const stats: Stat[] = [
			{ label: t.size, value: count(root) },
			{ label: t.height, value: height(root) },
		];
		if (qText) stats.push({ label: t.query, value: qText });
		if (answer) stats.push({ label: t.answer, value: answer });
		if (showList) stats.push({ label: t.found, value: listed.map(ivText).join(' ') || '–' });
		return { panels: [{ title: t.tree, tree }], stats, legend };
	};

	yield { state: frame(), msg: 'start', args: { n: input.ivs.length, ivs: input.ivs.map(ivText).join(' ') } };

	// insert, bottom-up form of the template's recursion: hang the leaf, then on the way back up rotate it over every
	// parent with a smaller priority and pull each node on the path
	for (let i = 0; i < input.ivs.length; i += 1) {
		const iv = input.ivs[i];
		const item: Node = { id: i + 1, l: iv.l, r: iv.r, maxR: iv.r, pri: pris[i], left: null, right: null };
		const path: Node[] = [];
		let cur = root;
		while (cur) {
			path.push(cur);
			cur = less(item, cur) ? cur.left : cur.right;
		}
		const attach = (parent: Node | null, child: Node) => {
			if (!parent) root = child;
			else if (less(child, parent)) parent.left = child;
			else parent.right = child;
		};
		attach(path.length ? path[path.length - 1] : null, item);
		{
			const m = new Map<Node, Mark>(path.map((p) => [p, 'visited' as Mark]));
			m.set(item, 'active');
			yield { state: frame(m), line: L.leaf, msg: 'leaf', args: { iv: ivText(item), d: path.length } };
		}
		// unwind: path[k] is the parent of the subtree that holds item
		for (let k = path.length - 1; k >= 0; k -= 1) {
			const p = path[k];
			const goesLeft = less(item, p);
			const child = goesLeft ? p.left! : p.right!;
			if (child === item && item.pri > p.pri) {
				const grand = k ? path[k - 1] : null;
				if (goesLeft) {
					p.left = item.right;
					item.right = p;
				} else {
					p.right = item.left;
					item.left = p;
				}
				pull(p);
				pull(item);
				if (!grand) root = item;
				else if (grand.left === p) grand.left = item;
				else grand.right = item;
				rotations += 1;
				const m = new Map<Node, Mark>([
					[item, 'active'],
					[p, 'visited'],
				]);
				yield { state: frame(m), line: goesLeft ? L.rotR : L.rotL, msg: 'rotate', args: { iv: ivText(item), p: ivText(p), pm: p.maxR, im: item.maxR } };
			} else pull(p);
		}
		yield { state: frame(new Map([[item, 'candidate']])), line: L.pull, msg: 'inserted', args: { iv: ivText(item) } };
	}

	// first_overlap
	const n = count(root);
	qText = ivText(input.q);
	const marks = new Map<Node, Mark>();
	const muteSub = (v: Node | null) => {
		const st = v ? [v] : [];
		let c = 0;
		while (st.length) {
			const u = st.pop()!;
			marks.set(u, 'muted');
			c += 1;
			if (u.left) st.push(u.left);
			if (u.right) st.push(u.right);
		}
		return c;
	};
	const look = (v: Node) => marks.set(v, 'active');
	const leave = (v: Node, m: Mark) => marks.set(v, m);
	let looked = new Set<Node>();
	yield { state: frame(), line: L.goLeft, msg: 'qStart', args: { ql, qr } };

	function* first(t0: Node | null): Generator<Step<ItFrame>, Node | null> {
		let tt = t0;
		while (tt) {
			const v = tt;
			looked.add(v);
			look(v);
			if (v.left && v.left.maxR > ql) {
				muteSub(v.right);
				look(v);
				yield { state: frame(marks), line: L.enterLeft, msg: 'goLeft', args: { iv: ivText(v), m: v.left.maxR, ql, qr } };
				leave(v, 'visited');
				tt = v.left;
				continue;
			}
			if (v.left) {
				muteSub(v.left);
				look(v);
				yield { state: frame(marks), line: L.goLeft, msg: 'skipLeft', args: { iv: ivText(v), m: v.left.maxR, ql } };
			}
			if (v.l >= qr) {
				muteSub(v.right);
				look(v);
				yield { state: frame(marks), line: L.tooLate, msg: 'tooLate', args: { iv: ivText(v), l: v.l, qr } };
				leave(v, 'bad');
				stopped = true;
				return null;
			}
			if (v.r > ql) {
				leave(v, 'done');
				yield { state: frame(marks), line: L.found, msg: 'found', args: { iv: ivText(v), l: v.l, r: v.r, ql, qr } };
				return v;
			}
			yield { state: frame(marks), line: L.goRight, msg: 'goRight', args: { iv: ivText(v), r: v.r, ql } };
			leave(v, 'bad');
			tt = v.right;
		}
		return null;
	}
	let stopped = false;
	const hit = yield* first(root);
	if (!hit && !stopped) yield { state: frame(marks), line: L.none, msg: 'none', args: { ql, qr } };
	answer = hit ? ivText(hit) : '–';
	const visitedFirst = looked.size;
	yield { state: frame(marks), msg: 'answer', args: { ql, qr, ans: hit ? ivText(hit) : (lang === 'en' ? 'none' : 'không có'), k: visitedFirst, n } };

	// for_each_overlap
	marks.clear();
	looked = new Set<Node>();
	listed = [];
	showList = true;
	yield { state: frame(marks), line: L.repPrune, msg: 'repStart', args: { ql, qr } };
	function* report(v: Node | null): Generator<Step<ItFrame>> {
		if (!v) return;
		looked.add(v);
		if (v.maxR <= ql) {
			const c = muteSub(v);
			yield { state: frame(marks), line: L.repPrune, msg: 'repPrune', args: { iv: ivText(v), m: v.maxR, ql, c } };
			return;
		}
		leave(v, 'visited');
		yield* report(v.left);
		if (v.l >= qr) {
			muteSub(v.right);
			look(v);
			yield { state: frame(marks), line: L.repStop, msg: 'repStop', args: { iv: ivText(v), l: v.l, qr } };
			leave(v, 'bad');
			return;
		}
		if (v.r > ql) {
			listed.push({ l: v.l, r: v.r });
			leave(v, 'done');
			yield { state: frame(marks), line: L.repHit, msg: 'repHit', args: { iv: ivText(v), ql, qr } };
		} else {
			look(v);
			yield { state: frame(marks), line: L.repHit, msg: 'repMiss', args: { iv: ivText(v), r: v.r, ql } };
			leave(v, 'bad');
		}
		yield* report(v.right);
	}
	yield* report(root);
	const last = frame(marks);
	const inorder: Iv[] = [];
	const walk = (v: Node | null) => {
		if (!v) return;
		walk(v.left);
		inorder.push({ l: v.l, r: v.r });
		walk(v.right);
	};
	walk(root);
	last.result = { inorder, first: hit ? { l: hit.l, r: hit.r } : null, all: listed, height: height(root), rotations, visitedFirst };
	yield { state: last, msg: 'repDone', args: { k: listed.length, all: listed.map(ivText).join(' ') || '–', v: looked.size, n } };
}

/** The worked example: eight meetings, then the query [14, 15) (only the long meeting [3, 18) overlaps it). */
export const EXAMPLE: ItInput = {
	ivs: [
		{ l: 5, r: 10 },
		{ l: 1, r: 3 },
		{ l: 8, r: 12 },
		{ l: 2, r: 6 },
		{ l: 15, r: 20 },
		{ l: 11, r: 14 },
		{ l: 17, r: 19 },
		{ l: 3, r: 18 },
	],
	q: { l: 14, r: 15 },
};

function parseIv(tok: string): Iv | null {
	const m = /^(\d{1,2})-(\d{1,2})$/.exec(tok);
	if (!m) return null;
	const l = Number(m[1]);
	const r = Number(m[2]);
	return l < r && r <= 99 ? { l, r } : null;
}

export function parseIvs(raw: string): Iv[] | null {
	const tokens = raw.replace(/[–−]/g, '-').split(/[\s,;]+/).filter(Boolean);
	if (tokens.length < 1 || tokens.length > 10) return null;
	const out: Iv[] = [];
	for (const tok of tokens) {
		const v = parseIv(tok);
		if (!v || out.some((o) => o.l === v.l && o.r === v.r)) return null;
		out.push(v);
	}
	return out;
}

const fmt = (v: Iv) => `${v.l}-${v.r}`;

export const itDemo: EngineDemo<ItInput, ItFrame> = {
	id: 'interval-tree',
	code: CODE,
	messages,
	errors,
	fields: [
		{ key: 'ivs', label: { en: 'intervals [l, r)', vi: 'các đoạn [l, r)' }, hint: { en: '"l-r", inserted in order; up to 10', vi: '"l-r", chèn theo thứ tự; tối đa 10' } },
		{ key: 'q', label: { en: 'query [l, r)', vi: 'truy vấn [l, r)' }, hint: { en: '"l-r"', vi: '"l-r"' }, size: 'narrow' },
	],
	example: EXAMPLE,
	random(rnd) {
		const k = randInt(rnd, 5, 9);
		const ivs: Iv[] = [];
		while (ivs.length < k) {
			const l = randInt(rnd, 0, 28);
			const r = l + randInt(rnd, 1, rnd() < 0.2 ? 15 : 5);
			if (!ivs.some((o) => o.l === l && o.r === r)) ivs.push({ l, r });
		}
		const l = randInt(rnd, 0, 30);
		return { ivs, q: { l, r: l + randInt(rnd, 1, 4) } };
	},
	format: (input) => ({ ivs: input.ivs.map(fmt).join(' '), q: fmt(input.q) }),
	parse(raw): ParseResult<ItInput> {
		const ivs = parseIvs(raw.ivs ?? '');
		if (!ivs) return { ok: false, error: 'ivs' };
		const q = parseIv((raw.q ?? '').trim().replace(/[–−]/g, '-'));
		if (!q) return { ok: false, error: 'q' };
		return { ok: true, value: { ivs, q } };
	},
	run: itSteps,
};

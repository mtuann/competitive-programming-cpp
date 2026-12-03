/**
 * Binary Trie / XOR Queries: the page's visualizer, a strings-engine demo (rows of bits + the engine's trie
 * view with edge labels 0 / 1). It runs the lines of templates/data-structures/binary-trie-xor.cpp:
 * insert, erase_one and max_xor_value on a small width (2 to 4 bits).
 * Convention (as the template): bit 0 is the least significant, values use bits B-1..0 (max_bit = B - 1),
 * node 0 is the root (the empty prefix), nodes are numbered in creation order, cnt counts a multiset.
 */
import template from '../../../../../templates/data-structures/binary-trie-xor.cpp?raw';
import { extractBlock, lineTable, randInt, type EngineDemo, type ParseResult } from '../kit/stepper/demo';
import type { Lang, Messages } from '../kit/types';
import type { Mark, StrFrame, StrRow, StrStep, StrTrieNode } from '../engines/strings/types';

export type Op = { kind: '+' | '-' | '?'; x: number };
export interface BtxInput {
	bits: number;
	ops: Op[];
}

export const CODE = [
	extractBlock(template, 'void insert(int x)'),
	extractBlock(template, 'bool erase_one(int x)'),
	extractBlock(template, 'int max_xor_value(int x) const'),
].join('\n\n');

export const LINES = lineTable(CODE, {
	insRoot: ['void insert', '++trie[v].cnt;'],
	insCreate: ['void insert', 'trie[v].child[b] = static_cast<int>(trie.size());'],
	insStep: ['void insert', 'v = trie[v].child[b];'],
	insCount: ['trie.push_back(Node());', '++trie[v].cnt;'],
	erCheck: ['bool erase_one', 'if (count_value(x) == 0) return false;'],
	erRoot: ['bool erase_one', '--trie[v].cnt;'],
	erStep: ['bool erase_one', 'v = trie[v].child[(x >> bit) & 1];'],
	erDone: ['bool erase_one', 'return true;'],
	qEmpty: ['int max_xor_value', 'if (empty()) return -1;'],
	qStart: ['int max_xor_value', 'int ans = 0;'],
	qTake: ['int max_xor_value', 'ans |= (1 << bit);'],
	qForced: ['} else {', 'v = trie[v].child[b];'],
	qReturn: ['int max_xor_value', 'return ans;'],
});

/* ------------------------------------------------------------------ model (mirrors the template) */

export interface BNode {
	child: [number, number];
	cnt: number;
	parent: number | null;
	bit: 0 | 1 | null;
	depth: number;
}

export class BitTrie {
	nodes: BNode[] = [{ child: [-1, -1], cnt: 0, parent: null, bit: null, depth: 0 }];
	constructor(public bits: number) {}
	/** The binary prefix a node stands for ("" for the root). */
	prefix(v: number): string {
		let s = '';
		for (let u = v; this.nodes[u].parent !== null; u = this.nodes[u].parent!) s = String(this.nodes[u].bit) + s;
		return s;
	}
	insert(x: number) {
		let v = 0;
		this.nodes[v].cnt += 1;
		for (let bit = this.bits - 1; bit >= 0; bit -= 1) {
			const b = ((x >> bit) & 1) as 0 | 1;
			if (this.nodes[v].child[b] === -1) {
				this.nodes[v].child[b] = this.nodes.length;
				this.nodes.push({ child: [-1, -1], cnt: 0, parent: v, bit: b, depth: this.nodes[v].depth + 1 });
			}
			v = this.nodes[v].child[b];
			this.nodes[v].cnt += 1;
		}
	}
	count(x: number): number {
		let v = 0;
		for (let bit = this.bits - 1; bit >= 0; bit -= 1) {
			const to = this.nodes[v].child[(x >> bit) & 1];
			if (to === -1 || this.nodes[to].cnt === 0) return 0;
			v = to;
		}
		return this.nodes[v].cnt;
	}
	erase(x: number): boolean {
		if (this.count(x) === 0) return false;
		let v = 0;
		this.nodes[v].cnt -= 1;
		for (let bit = this.bits - 1; bit >= 0; bit -= 1) {
			v = this.nodes[v].child[(x >> bit) & 1];
			this.nodes[v].cnt -= 1;
		}
		return true;
	}
	maxXor(x: number): number {
		if (this.nodes[0].cnt === 0) return -1;
		let v = 0;
		let ans = 0;
		for (let bit = this.bits - 1; bit >= 0; bit -= 1) {
			const b = (x >> bit) & 1;
			const to = this.nodes[v].child[b ^ 1];
			if (to !== -1 && this.nodes[to].cnt > 0) (ans |= 1 << bit), (v = to);
			else v = this.nodes[v].child[b];
		}
		return ans;
	}
}

/** max over the multiset of x ^ y by brute force (-1 when empty). */
export const bruteMaxXor = (set: number[], x: number) => set.reduce((m, y) => Math.max(m, x ^ y), -1);

export const toBits = (x: number, bits: number) => x.toString(2).padStart(bits, '0');

/* ------------------------------------------------------------------ texts */

const T = {
	en: { bit: 'bit b', ins: 'insert', er: 'erase_one', q: 'max_xor_value', y: 'stored y (chosen branch)', ans: 'answer x ^ y', trie: 'binary trie (node: id, value at a leaf, c = cnt)', nodes: 'nodes', stored: 'stored values', result: 'answers' },
	vi: { bit: 'bit b', ins: 'insert', er: 'erase_one', q: 'max_xor_value', y: 'y đã lưu (nhánh được chọn)', ans: 'đáp án x ^ y', trie: 'trie nhị phân (nút: số hiệu, giá trị ở lá, c = cnt)', nodes: 'số nút', stored: 'số giá trị đang lưu', result: 'các đáp án' },
} as const;

const LEGEND = {
	en: [
		{ mark: 'active' as Mark, label: 'current node / bit' },
		{ mark: 'visited' as Mark, label: 'path walked' },
		{ mark: 'candidate' as Mark, label: 'node just created' },
		{ mark: 'done' as Mark, label: 'xor bit = 1 / answer' },
		{ mark: 'bad' as Mark, label: 'preferred branch dead (cnt 0) or missing' },
		{ mark: 'muted' as Mark, label: 'node with cnt 0' },
	],
	vi: [
		{ mark: 'active' as Mark, label: 'nút / bit đang xét' },
		{ mark: 'visited' as Mark, label: 'đường đã đi' },
		{ mark: 'candidate' as Mark, label: 'nút vừa tạo' },
		{ mark: 'done' as Mark, label: 'bit xor = 1 / đáp án' },
		{ mark: 'bad' as Mark, label: 'nhánh ưu tiên đã chết (cnt 0) hoặc không có' },
		{ mark: 'muted' as Mark, label: 'nút có cnt 0' },
	],
};

export const messages: Messages = {
	en: {
		start: 'Width B = {B} bits: every value is read from bit {hi} down to bit 0. Node 0 is the root (the empty prefix); each node keeps cnt = how many stored values have its prefix. Operations: {ops}.',
		insert: 'insert({x}): x = {xb} in binary. Start at the root and add 1 to its cnt (now {c}).',
		create: 'Bit {bit} of {x} is {b}: there is no child {b} yet, so create node {v} for the prefix {pre} and move there (cnt {c}).',
		follow: 'Bit {bit} of {x} is {b}: child {b} exists, move to node {v} (prefix {pre}) and add 1 to its cnt (now {c}).',
		inserted: '{x} is stored: the leaf {v} has cnt {c}. The trie has {n} nodes.',
		missing: 'erase_one({x}): count_value({x}) = 0, so there is nothing to erase: return false (no count changes).',
		eraseRoot: 'erase_one({x}): {x} is stored, so walk its path and subtract 1 from every cnt. Root cnt is now {c}.',
		eraseStep: 'Bit {bit} is {b}: node {v} (prefix {pre}) loses one value, cnt {c}.{dead}',
		deadNote: ' The node stays allocated, but with cnt 0 its branch is dead.',
		erased: 'One copy of {x} is erased; nodes are never deleted.',
		empty: 'max_xor_value({x}): the trie is empty, return -1.',
		query: 'max_xor_value({x}): x = {xb}. Walk from the root, bit {hi} first; at each bit prefer the child with the OPPOSITE bit.',
		take: 'Bit {bit}: x has {b}, child {w} is alive (cnt {c}) → take it. Bit {bit} of x ^ y is 1: ans = {ans}.',
		forced: 'Bit {bit}: x has {b}, child {w} is missing → forced to child {b} (node {v}); bit {bit} of x ^ y is 0.',
		dead: 'Bit {bit}: x has {b}, child {w} exists but has cnt 0 (only erased values) → forced to child {b} (node {v}); bit {bit} of x ^ y is 0.',
		answer: 'Leaf reached: y = {y}, answer {ans} = {x} ^ {y}. A 1 at a higher bit beats every lower bit together, so the greedy choice is the maximum.',
		done: 'Done: answers {res}. {n} nodes for {k} insert(s) of width {B}: at most 1 + B · inserts = {bound}.',
	},
	vi: {
		start: 'Độ rộng B = {B} bit: mỗi giá trị được đọc từ bit {hi} xuống bit 0. Nút 0 là gốc (tiền tố rỗng); mỗi nút giữ cnt = số giá trị đang lưu có tiền tố của nút. Các thao tác: {ops}.',
		insert: 'insert({x}): x = {xb} ở hệ nhị phân. Bắt đầu ở gốc và tăng cnt của gốc thêm 1 (giờ là {c}).',
		create: 'Bit {bit} của {x} là {b}: chưa có con {b}, nên tạo nút {v} cho tiền tố {pre} rồi đi xuống đó (cnt {c}).',
		follow: 'Bit {bit} của {x} là {b}: đã có con {b}, đi xuống nút {v} (tiền tố {pre}) và tăng cnt thêm 1 (giờ là {c}).',
		inserted: 'Đã lưu {x}: lá {v} có cnt {c}. Trie có {n} nút.',
		missing: 'erase_one({x}): count_value({x}) = 0, không có gì để xóa: trả về false (không cnt nào đổi).',
		eraseRoot: 'erase_one({x}): {x} đang được lưu, nên đi theo đường của nó và giảm 1 ở mọi cnt. cnt của gốc giờ là {c}.',
		eraseStep: 'Bit {bit} là {b}: nút {v} (tiền tố {pre}) mất một giá trị, cnt {c}.{dead}',
		deadNote: ' Nút vẫn còn trong mảng, nhưng với cnt 0 nhánh của nó đã chết.',
		erased: 'Đã xóa một bản của {x}; không bao giờ xóa nút.',
		empty: 'max_xor_value({x}): trie rỗng, trả về -1.',
		query: 'max_xor_value({x}): x = {xb}. Đi từ gốc, bit {hi} trước; ở mỗi bit ưu tiên con có bit NGƯỢC với bit của x.',
		take: 'Bit {bit}: x có {b}, con {w} còn sống (cnt {c}) → đi vào đó. Bit {bit} của x ^ y bằng 1: ans = {ans}.',
		forced: 'Bit {bit}: x có {b}, không có con {w} → buộc đi vào con {b} (nút {v}); bit {bit} của x ^ y bằng 0.',
		dead: 'Bit {bit}: x có {b}, con {w} tồn tại nhưng cnt 0 (chỉ còn các giá trị đã xóa) → buộc đi vào con {b} (nút {v}); bit {bit} của x ^ y bằng 0.',
		answer: 'Đến lá: y = {y}, đáp án {ans} = {x} ^ {y}. Bit 1 ở vị trí cao thắng mọi bit thấp hơn cộng lại, nên lựa chọn tham lam cho giá trị lớn nhất.',
		done: 'Xong: các đáp án {res}. {n} nút cho {k} lần chèn với độ rộng {B}: không quá 1 + B · số lần chèn = {bound}.',
	},
};

export const errors: Messages = {
	en: {
		bits: 'Width: a whole number of bits from 2 to 4.',
		ops: 'Operations: 1 to 10 items like +5 -5 ?3 separated by spaces.',
		value: 'Every value must fit the width: 0 to 2^B − 1.',
	},
	vi: {
		bits: 'Độ rộng: số bit nguyên từ 2 đến 4.',
		ops: 'Thao tác: 1 đến 10 mục dạng +5 -5 ?3, cách nhau bởi dấu cách.',
		value: 'Mọi giá trị phải vừa độ rộng: từ 0 đến 2^B − 1.',
	},
};

/* ------------------------------------------------------------------ run */

export function* btxRun({ bits, ops }: BtxInput, lang: Lang): Generator<StrStep> {
	const t = T[lang];
	const trie = new BitTrie(bits);
	const hi = bits - 1;
	const answers: number[] = [];
	let inserts = 0;
	const bitRow: StrRow = { title: t.bit, values: Array.from({ length: bits }, (_, k) => hi - k), indexBase: null };

	const frame = (o: {
		title?: string;
		x?: number;
		col?: number; // column of the current bit (0 = bit hi)
		nodeMarks?: Record<number, Mark | undefined>;
		edgeMarks?: Record<number, Mark | undefined>;
		y?: (number | null)[];
		yMarks?: Record<number, Mark | undefined>;
		ans?: (number | null)[];
	}): StrFrame => {
		const rows: StrRow[] = [];
		if (o.x !== undefined) {
			const xm: Record<number, Mark | undefined> = {};
			if (o.col !== undefined) {
				for (let k = 0; k < o.col; k += 1) xm[k] = 'visited';
				if (o.col < bits) xm[o.col] = 'active';
			}
			const bm: Record<number, Mark | undefined> = o.col !== undefined && o.col < bits ? { [o.col]: 'active' } : {};
			rows.push({ ...bitRow, marks: bm });
			rows.push({ title: o.title, values: [...toBits(o.x, bits)], marks: xm, indexBase: null });
			if (o.y) rows.push({ title: t.y, values: [...o.y], marks: { ...o.yMarks }, indexBase: null });
			if (o.ans) {
				const am: Record<number, Mark | undefined> = {};
				o.ans.forEach((v, k) => {
					if (v === 1) am[k] = 'done';
				});
				rows.push({ title: t.ans, values: [...o.ans], marks: am, indexBase: null });
			}
		}
		// nodes in path order so the 0-child is drawn left of the 1-child
		const order = trie.nodes.map((_, id) => id).sort((a, b) => (trie.prefix(a) < trie.prefix(b) ? -1 : 1));
		const nodes: StrTrieNode[] = order.map((id) => {
			const nd = trie.nodes[id];
			const leaf = nd.depth === bits;
			const mark = o.nodeMarks?.[id] ?? (nd.cnt === 0 && id !== 0 ? 'muted' : undefined);
			return {
				id,
				parent: nd.parent,
				label: id,
				sub: leaf ? `=${parseInt(trie.prefix(id), 2)} c${nd.cnt}` : `c${nd.cnt}`,
				edgeLabel: nd.bit === null ? undefined : String(nd.bit),
				mark,
				edgeMark: o.edgeMarks?.[id],
			};
		});
		const used = new Set<Mark | undefined>([
			...rows.flatMap((r) => Object.values(r.marks ?? {})),
			...nodes.flatMap((n) => [n.mark, n.edgeMark]),
			...(answers.length ? ['done' as Mark] : []),
		]);
		return {
			rows,
			trie: { title: t.trie, nodes },
			panels: answers.length ? [{ kind: 'chips', title: t.result, items: answers.map((a) => ({ text: String(a), mark: 'done' as Mark })) }] : [],
			stats: [
				{ label: t.nodes, value: trie.nodes.length },
				{ label: t.stored, value: trie.nodes[0].cnt },
			],
			legend: LEGEND[lang].filter((l) => used.has(l.mark)),
			result: { answers: [...answers], nodes: trie.nodes.length, cnt: trie.nodes.map((n) => n.cnt) },
		};
	};

	const opsText = ops.map((o) => `${o.kind}${o.x}`).join(' ');
	yield { state: frame({}), msg: 'start', args: { B: bits, hi, ops: opsText } };

	for (const op of ops) {
		const x = op.x;
		const xb = toBits(x, bits);
		if (op.kind === '+') {
			inserts += 1;
			const title = `${t.ins}(${x}): x = ${xb}`;
			let v = 0;
			trie.nodes[0].cnt += 1;
			const path: Record<number, Mark | undefined> = { 0: 'active' };
			const edges: Record<number, Mark | undefined> = {};
			yield { state: frame({ title, x, col: 0, nodeMarks: { ...path } }), line: LINES.insRoot, msg: 'insert', vars: { x, v: 0 }, args: { xb, c: trie.nodes[0].cnt } };
			for (let bit = hi; bit >= 0; bit -= 1) {
				const b = ((x >> bit) & 1) as 0 | 1;
				const created = trie.nodes[v].child[b] === -1;
				if (created) {
					trie.nodes[v].child[b] = trie.nodes.length;
					trie.nodes.push({ child: [-1, -1], cnt: 0, parent: v, bit: b, depth: trie.nodes[v].depth + 1 });
				}
				path[v] = 'visited';
				v = trie.nodes[v].child[b];
				trie.nodes[v].cnt += 1;
				path[v] = created ? 'candidate' : 'active';
				for (const id of Object.keys(path)) edges[Number(id)] = 'visited';
				edges[v] = created ? 'candidate' : 'active';
				yield {
					state: frame({ title, x, col: hi - bit, nodeMarks: { ...path }, edgeMarks: { ...edges } }),
					line: created ? LINES.insCreate : LINES.insStep,
					msg: created ? 'create' : 'follow',
					vars: { x, bit, b, v },
					args: { pre: trie.prefix(v), c: trie.nodes[v].cnt },
				};
			}
			path[v] = 'done';
			yield { state: frame({ title, x, col: bits, nodeMarks: { ...path }, edgeMarks: { ...edges } }), line: LINES.insCount, msg: 'inserted', vars: { x, v }, args: { c: trie.nodes[v].cnt, n: trie.nodes.length } };
		} else if (op.kind === '-') {
			const title = `${t.er}(${x}): x = ${xb}`;
			if (trie.count(x) === 0) {
				yield { state: frame({ title, x, col: 0 }), line: LINES.erCheck, msg: 'missing', vars: { x } };
				continue;
			}
			let v = 0;
			trie.nodes[0].cnt -= 1;
			const path: Record<number, Mark | undefined> = { 0: 'active' };
			const edges: Record<number, Mark | undefined> = {};
			yield { state: frame({ title, x, col: 0, nodeMarks: { ...path } }), line: LINES.erRoot, msg: 'eraseRoot', vars: { x, v: 0 }, args: { c: trie.nodes[0].cnt } };
			for (let bit = hi; bit >= 0; bit -= 1) {
				const b = (x >> bit) & 1;
				path[v] = 'visited';
				v = trie.nodes[v].child[b];
				trie.nodes[v].cnt -= 1;
				path[v] = 'active';
				for (const id of Object.keys(path)) edges[Number(id)] = 'visited';
				edges[v] = 'active';
				const deadNote = trie.nodes[v].cnt === 0 ? messages[lang].deadNote : '';
				yield {
					state: frame({ title, x, col: hi - bit, nodeMarks: { ...path }, edgeMarks: { ...edges } }),
					line: LINES.erStep,
					msg: 'eraseStep',
					vars: { x, bit, b, v },
					args: { pre: trie.prefix(v), c: trie.nodes[v].cnt, dead: deadNote },
				};
			}
			yield { state: frame({ title, x, col: bits }), line: LINES.erDone, msg: 'erased', vars: { x } };
		} else {
			const title = `${t.q}(${x}): x = ${xb}`;
			if (trie.nodes[0].cnt === 0) {
				answers.push(-1);
				yield { state: frame({ title, x, col: 0 }), line: LINES.qEmpty, msg: 'empty', vars: { x } };
				continue;
			}
			let v = 0;
			let ans = 0;
			const y: (number | null)[] = Array(bits).fill(null);
			const yMarks: Record<number, Mark | undefined> = {};
			const ansBits: (number | null)[] = Array(bits).fill(null);
			const path: Record<number, Mark | undefined> = { 0: 'active' };
			const edges: Record<number, Mark | undefined> = {};
			yield { state: frame({ title, x, col: 0, nodeMarks: { ...path }, y: [...y], ans: [...ansBits] }), line: LINES.qStart, msg: 'query', vars: { x, v: 0, ans: 0 }, args: { xb, hi } };
			for (let bit = hi; bit >= 0; bit -= 1) {
				const col = hi - bit;
				const b = (x >> bit) & 1;
				const w = b ^ 1;
				const to = trie.nodes[v].child[w];
				const marks: Record<number, Mark | undefined> = { ...path };
				let msg: 'take' | 'forced' | 'dead';
				const from = v;
				if (to !== -1 && trie.nodes[to].cnt > 0) {
					msg = 'take';
					ans |= 1 << bit;
					v = to;
					y[col] = w;
					ansBits[col] = 1;
					yMarks[col] = 'done';
				} else {
					msg = to === -1 ? 'forced' : 'dead';
					if (to !== -1) marks[to] = 'bad';
					v = trie.nodes[v].child[b];
					y[col] = b;
					ansBits[col] = 0;
				}
				path[from] = 'visited';
				path[v] = 'active';
				marks[from] = 'visited';
				marks[v] = 'active';
				for (const id of Object.keys(path)) edges[Number(id)] = 'visited';
				edges[v] = 'active';
				yield {
					state: frame({ title, x, col, nodeMarks: marks, edgeMarks: { ...edges }, y: [...y], yMarks: { ...yMarks }, ans: [...ansBits] }),
					line: msg === 'take' ? LINES.qTake : LINES.qForced,
					msg,
					vars: { x, bit, b, v, ans },
					args: { w, c: to === -1 ? 0 : trie.nodes[to].cnt },
				};
			}
			answers.push(ans);
			path[v] = 'done';
			yield {
				state: frame({ title, x, col: bits, nodeMarks: { ...path }, edgeMarks: { ...edges }, y: [...y], yMarks: { ...yMarks }, ans: [...ansBits] }),
				line: LINES.qReturn,
				msg: 'answer',
				vars: { x, ans },
				args: { y: ans ^ x },
			};
		}
	}
	yield { state: frame({}), msg: 'done', args: { res: answers.join(', ') || '—', n: trie.nodes.length, k: inserts, B: bits, bound: 1 + bits * inserts } };
}

/* ------------------------------------------------------------------ input */

export function parseBtx(raw: Record<string, string>): ParseResult<BtxInput> {
	const bs = (raw.bits ?? '').trim();
	if (!/^\d+$/.test(bs) || +bs < 2 || +bs > 4) return { ok: false, error: 'bits' };
	const bits = +bs;
	const toks = (raw.ops ?? '').split(/[\s,;]+/).filter(Boolean);
	if (toks.length < 1 || toks.length > 10 || toks.some((s) => !/^[+\-?]\d{1,2}$/.test(s))) return { ok: false, error: 'ops' };
	const ops = toks.map((s) => ({ kind: s[0] as Op['kind'], x: Number(s.slice(1)) }));
	if (ops.some((o) => o.x >= 1 << bits)) return { ok: false, error: 'value' };
	return { ok: true, value: { bits, ops } };
}

/** Worked example: 3 bits, insert 5, 2, 6, query 3, erase 5, query 3 again (the dead branch). */
export const EXAMPLE: BtxInput = {
	bits: 3,
	ops: [
		{ kind: '+', x: 5 },
		{ kind: '+', x: 2 },
		{ kind: '+', x: 6 },
		{ kind: '?', x: 3 },
		{ kind: '-', x: 5 },
		{ kind: '?', x: 3 },
	],
};

export const btxDemo: EngineDemo<BtxInput, StrFrame> = {
	id: 'binary-trie-xor',
	code: CODE,
	messages,
	errors,
	fields: [
		{ key: 'bits', label: { en: 'Width B', vi: 'Độ rộng B' }, hint: { en: '2–4 bits', vi: '2–4 bit' }, size: 'narrow' },
		{ key: 'ops', label: { en: 'Operations', vi: 'Thao tác' }, hint: { en: '+x insert, -x erase one, ?x max xor', vi: '+x chèn, -x xóa một, ?x xor lớn nhất' } },
	],
	example: EXAMPLE,
	random: (rnd) => {
		const bits = 3;
		const live: number[] = [];
		const ops: Op[] = [];
		const k = randInt(rnd, 2, 4);
		for (let i = 0; i < k; i += 1) {
			const x = randInt(rnd, 0, 7);
			live.push(x);
			ops.push({ kind: '+', x });
		}
		ops.push({ kind: '?', x: randInt(rnd, 0, 7) });
		ops.push({ kind: '-', x: live[randInt(rnd, 0, live.length - 1)] });
		ops.push({ kind: '?', x: randInt(rnd, 0, 7) });
		return { bits, ops };
	},
	format: (x) => ({ bits: String(x.bits), ops: x.ops.map((o) => `${o.kind}${o.x}`).join(' ') }),
	parse: parseBtx,
	run: btxRun,
};

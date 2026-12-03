/**
 * Model of templates/data-structures/skiplist-ordered-set.cpp for the Skip Lists page: an ordered set of
 * distinct keys whose node heights are typed in (the template flips coins), driven by the operations of the
 * motivating problem ("+ x" with a height "+ x:h", "- x", "? x", "C x" ceil, "F x" floor). The step
 * generator mirrors find_prev / insert / erase line by line; skiplist.test.ts checks the model against a
 * sorted array and the template's invariants.
 */
import template from '../../../../../templates/data-structures/skiplist-ordered-set.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineFinder, parseNumbers, randInt, type EngineDemo } from '../kit/stepper/demo';

export const SKIP_CODE = [
	extractBlock(template, 'int find_prev(long long x, int* upd)'),
	'',
	extractBlock(template, 'bool contains(long long x)', 'bool insert(long long x)'),
	'',
	extractBlock(template, 'bool insert(long long x)'),
	'',
	extractBlock(template, 'bool erase(long long x)'),
].join('\n');

const line = lineFinder(SKIP_CODE);
export const L = {
	loop: line('for (int l = top - 1; l >= 0; --l)'),
	right: line('while (next(v, l) && key[next(v, l)] < x) v = next(v, l);'),
	upd: line('if (upd) upd[l] = v;'),
	contains: line('bool contains(long long x)'),
	ceil: line('int ceil(long long x)'),
	floor: line('int floor(long long x)'),
	insDup: line('if (v && key[v] == x) return false;'),
	insHeight: line('int hv = 1 + __builtin_ctzll'),
	insRaise: line('while (top < hv) upd[top++] = 0;'),
	insLink: line('for (int l = 0; l < hv; ++l) next(v, l) = next(upd[l], l), next(upd[l], l) = v;'),
	erMiss: line('if (!v || key[v] != x) return false;'),
	erLink: line('for (int l = 0; l < h[v]; ++l) next(upd[l], l) = next(v, l);'),
	erShrink: line('while (top > 1 && !next(0, top - 1)) --top;'),
};

export const MAX_SHOWN_H = 5;

export type Op = { t: '+'; x: number; h: number } | { t: '-' | '?' | 'C' | 'F'; x: number };
export interface SkipInput {
	/** Initial keys (distinct) with their heights, in any order. */
	keys: { x: number; h: number }[];
	ops: Op[];
}

/** Worked example of the page. */
export const EXAMPLE: SkipInput = {
	keys: [
		{ x: 5, h: 1 },
		{ x: 12, h: 2 },
		{ x: 18, h: 1 },
		{ x: 25, h: 4 },
		{ x: 31, h: 1 },
		{ x: 38, h: 2 },
		{ x: 44, h: 1 },
		{ x: 50, h: 3 },
		{ x: 57, h: 1 },
	],
	ops: [
		{ t: 'C', x: 40 },
		{ t: '+', x: 40, h: 3 },
		{ t: '-', x: 25 },
		{ t: 'F', x: 30 },
	],
};

/** The template's state: node 0 = head, next = 0 = no node; node ids in insertion order. */
export class SkipList {
	key: number[] = [0];
	h: number[] = [64];
	nxt: number[][] = [[]];
	top = 1;
	comparisons = 0;
	constructor(keys: { x: number; h: number }[] = []) {
		for (const k of keys) this.insert(k.x, k.h);
	}
	next(v: number, l: number) {
		return this.nxt[v][l] ?? 0;
	}
	findPrev(x: number, upd?: number[]) {
		let v = 0;
		for (let l = this.top - 1; l >= 0; l--) {
			for (;;) {
				const w = this.next(v, l);
				if (w) this.comparisons++;
				if (w && this.key[w] < x) v = w;
				else break;
			}
			if (upd) upd[l] = v;
		}
		return v;
	}
	contains(x: number) {
		const v = this.next(this.findPrev(x), 0);
		return v !== 0 && this.key[v] === x;
	}
	ceil(x: number) {
		return this.next(this.findPrev(x), 0);
	}
	floor(x: number) {
		const p = this.findPrev(x);
		const v = this.next(p, 0);
		return v && this.key[v] === x ? v : p;
	}
	insert(x: number, hv: number) {
		const upd: number[] = [];
		const v0 = this.next(this.findPrev(x, upd), 0);
		if (v0 && this.key[v0] === x) return false;
		while (this.top < hv) upd[this.top++] = 0;
		const v = this.key.length;
		this.key.push(x);
		this.h.push(hv);
		this.nxt.push([]);
		for (let l = 0; l < hv; l++) {
			this.nxt[v][l] = this.next(upd[l], l);
			this.nxt[upd[l]][l] = v;
		}
		return true;
	}
	erase(x: number) {
		const upd: number[] = [];
		const v = this.next(this.findPrev(x, upd), 0);
		if (!v || this.key[v] !== x) return false;
		for (let l = 0; l < this.h[v]; l++) this.nxt[upd[l]][l] = this.next(v, l);
		while (this.top > 1 && !this.next(0, this.top - 1)) this.top--;
		return true;
	}
	/** Nodes on level 0 in order. */
	order() {
		const out: number[] = [];
		for (let v = this.next(0, 0); v; v = this.next(v, 0)) out.push(v);
		return out;
	}
}

/** The printed lines of the operations (? -> 1/0, C / F -> key or -1). */
export function runOps(input: SkipInput): number[] {
	const s = new SkipList(input.keys);
	const out: number[] = [];
	for (const op of input.ops) {
		if (op.t === '+') s.insert(op.x, op.h);
		else if (op.t === '-') s.erase(op.x);
		else if (op.t === '?') out.push(s.contains(op.x) ? 1 : 0);
		else {
			const v = op.t === 'C' ? s.ceil(op.x) : s.floor(op.x);
			out.push(v ? s.key[v] : -1);
		}
	}
	return out;
}

export function bruteOps(input: SkipInput): number[] {
	let a = [...new Set(input.keys.map((k) => k.x))].sort((p, q) => p - q);
	const out: number[] = [];
	for (const op of input.ops) {
		if (op.t === '+') {
			if (!a.includes(op.x)) a = [...a, op.x].sort((p, q) => p - q);
		} else if (op.t === '-') a = a.filter((y) => y !== op.x);
		else if (op.t === '?') out.push(a.includes(op.x) ? 1 : 0);
		else if (op.t === 'C') out.push(a.find((y) => y >= op.x) ?? -1);
		else out.push([...a].reverse().find((y) => y <= op.x) ?? -1);
	}
	return out;
}

// ---------------------------------------------------------------- frames

export interface SkipColumn {
	/** Node id (0 = head). */
	id: number;
	/** Key, or 'H' for the head. */
	label: string;
	/** Levels drawn for this column (the head: the current top). */
	h: number;
	/** Mark of the whole tower (cell marks win). */
	mark?: Mark;
	/** Faded tower: the new node before it is linked, or the erased node. */
	ghost?: boolean;
}
export interface SkipFrame {
	title: string;
	cols: SkipColumn[];
	/** Number of level rows drawn. */
	levels: number;
	top: number;
	/** Mark per tower cell, keyed "id,level". */
	cells: Record<string, Mark>;
	/** Links as drawn: from column index to column index (or -1 = the end). */
	arrows: { from: number; to: number; level: number; mark?: Mark }[];
	/** The update[] array as chips: "update[l] = key". */
	upd: string[];
	updTitle: string;
	legend: { mark: Mark; label: string }[];
}

const T = {
	en: { list: 'the skip list (H = head; level 0 at the bottom)', upd: 'update[] (the last node with key < x, per level)', active: 'where the search is now', visited: 'search path', cand: 'update[l] (the predecessor on level l)', done: 'answer / new node', bad: 'erased' },
	vi: { list: 'skip list (H = nút đầu; tầng 0 ở dưới cùng)', upd: 'update[] (nút cuối có khóa < x, theo từng tầng)', active: 'vị trí hiện tại của phép tìm', visited: 'đường tìm kiếm', cand: 'update[l] (nút liền trước ở tầng l)', done: 'đáp án / nút mới', bad: 'bị xóa' },
} satisfies Record<Lang, Record<string, string>>;

export interface DrawOpts {
	cells?: Record<string, Mark>;
	towers?: Record<number, Mark>;
	upd?: number[];
	/** A node that is drawn but not (or no longer) linked: shown faded with its height. */
	ghost?: { id: number; x: number; h: number; mark: Mark };
}

export function drawList(s: SkipList, lang: Lang, o: DrawOpts = {}): SkipFrame {
	const ids = s.order();
	const cols: SkipColumn[] = [{ id: 0, label: 'H', h: s.top, mark: o.towers?.[0] }];
	const g = o.ghost;
	let placed = false;
	for (const v of ids) {
		if (g && !placed && g.x < s.key[v]) {
			cols.push({ id: g.id, label: String(g.x), h: g.h, mark: g.mark, ghost: true });
			placed = true;
		}
		cols.push({ id: v, label: String(s.key[v]), h: s.h[v], mark: o.towers?.[v] });
	}
	if (g && !placed) cols.push({ id: g.id, label: String(g.x), h: g.h, mark: g.mark, ghost: true });
	const colOf = new Map(cols.map((c, i) => [c.id, i]));
	const arrows: SkipFrame['arrows'] = [];
	for (let l = 0; l < s.top; l++) {
		let v = 0;
		for (;;) {
			const w = s.next(v, l);
			arrows.push({ from: colOf.get(v)!, to: w ? colOf.get(w)! : -1, level: l });
			if (!w) break;
			v = w;
		}
	}
	const cells = { ...(o.cells ?? {}) };
	const used = new Set<Mark>([...Object.values(cells), ...Object.values(o.towers ?? {})]);
	if (g) used.add(g.mark);
	const levels = Math.max(s.top, g?.h ?? 0, 1);
	// Only the levels the search has already left: update[l] is set when level l ends.
	const upd: string[] = [];
	(o.upd ?? []).forEach((u, l) => {
		if (u !== undefined) upd.push(`update[${l}] = ${u ? s.key[u] : 'H'}`);
	});
	const legend = (
		[
			['active', T[lang].active],
			['visited', T[lang].visited],
			['candidate', T[lang].cand],
			['done', T[lang].done],
			['bad', T[lang].bad],
		] as [Mark, string][]
	)
		.filter(([m]) => used.has(m))
		.map(([mark, label]) => ({ mark, label }));
	return { title: T[lang].list, cols, levels, top: s.top, cells, arrows, upd: upd.reverse(), updTitle: T[lang].upd, legend };
}

const kOf = (s: SkipList, v: number) => (v ? String(s.key[v]) : 'H');

/** The search of find_prev, one step per move right and per level change. Returns the predecessor on level 0. */
function* searchSteps(s: SkipList, x: number, lang: Lang, upd: number[], cells: Record<string, Mark>): Generator<Step<SkipFrame>, number> {
	let v = 0;
	for (let l = s.top - 1; l >= 0; l--) {
		for (;;) {
			const w = s.next(v, l);
			if (w) s.comparisons++;
			if (w && s.key[w] < x) {
				cells[`${v},${l}`] = 'visited';
				v = w;
				cells[`${v},${l}`] = 'active';
				yield { state: drawList(s, lang, { cells: { ...cells }, upd: [...upd] }), line: L.right, msg: 'right', vars: { l, v: s.key[v] }, args: { l, k: s.key[w], x } };
			} else break;
		}
		upd[l] = v;
		const w = s.next(v, l);
		cells[`${v},${l}`] = 'candidate';
		yield { state: drawList(s, lang, { cells: { ...cells }, upd: [...upd] }), line: L.upd, msg: w ? 'drop' : 'dropnil', vars: { l, u: kOf(s, v) }, args: { l, k: w ? s.key[w] : 0, x, u: kOf(s, v) } };
	}
	return v;
}

export function* skipSteps(input: SkipInput, lang: Lang): Generator<Step<SkipFrame>> {
	const s = new SkipList(input.keys);
	yield { state: drawList(s, lang), msg: 'init', args: { n: s.order().length, top: s.top, m: input.ops.length } };
	for (const op of input.ops) {
		s.comparisons = 0;
		const upd: number[] = [];
		const cells: Record<string, Mark> = { [`0,${s.top - 1}`]: 'active' };
		yield { state: drawList(s, lang, { cells: { ...cells } }), line: L.loop, msg: 'start', vars: { x: op.x }, args: { op: op.t, x: op.x, t: s.top - 1 } };
		const p = yield* searchSteps(s, op.x, lang, upd, cells);
		const v = s.next(p, 0);
		const hit = v !== 0 && s.key[v] === op.x;
		const ans = (u: number) => ({ cells: { ...cells }, upd: [...upd], towers: u ? { [u]: 'done' as Mark } : {} });
		if (op.t === '?') {
			yield { state: drawList(s, lang, ans(hit ? v : 0)), line: L.contains, msg: hit ? 'contains.yes' : 'contains.no', vars: { x: op.x }, args: { x: op.x, c: s.comparisons } };
		} else if (op.t === 'C') {
			yield { state: drawList(s, lang, ans(v)), line: L.ceil, msg: v ? 'ceil.res' : 'ceil.none', vars: { x: op.x }, args: { x: op.x, k: v ? s.key[v] : -1, c: s.comparisons } };
		} else if (op.t === 'F') {
			const f = hit ? v : p;
			yield { state: drawList(s, lang, ans(f)), line: L.floor, msg: f ? (hit ? 'floor.hit' : 'floor.res') : 'floor.none', vars: { x: op.x }, args: { x: op.x, k: f ? s.key[f] : -1, c: s.comparisons } };
		} else if (op.t === '+') {
			if (hit) {
				yield { state: drawList(s, lang, ans(v)), line: L.insDup, msg: 'ins.dup', vars: { x: op.x }, args: { x: op.x } };
				continue;
			}
			const id = s.key.length;
			const ghost = { id, x: op.x, h: op.h, mark: 'done' as Mark };
			yield { state: drawList(s, lang, { cells: { ...cells }, upd: [...upd], ghost }), line: L.insHeight, msg: 'ins.height', vars: { x: op.x }, args: { x: op.x, h: op.h } };
			if (op.h > s.top) {
				const t0 = s.top;
				while (s.top < op.h) {
					upd[s.top] = 0;
					cells[`0,${s.top}`] = 'candidate';
					s.top++;
				}
				yield { state: drawList(s, lang, { cells: { ...cells }, upd: [...upd], ghost }), line: L.insRaise, msg: 'ins.raise', vars: { x: op.x }, args: { t0, t1: op.h - 1, h: op.h } };
			}
			s.key.push(op.x);
			s.h.push(op.h);
			s.nxt.push([]);
			for (let l = 0; l < op.h; l++) {
				const nk = s.next(upd[l], l);
				s.nxt[id][l] = nk;
				s.nxt[upd[l]][l] = id;
				const linked = { ...cells };
				for (let j = 0; j <= l; j++) linked[`${id},${j}`] = 'done';
				yield { state: drawList(s, lang, { cells: linked, upd: [...upd] }), line: L.insLink, msg: 'ins.link', vars: { l, x: op.x }, args: { l, x: op.x, u: kOf(s, upd[l]), nk: nk ? String(s.key[nk]) : '∅' } };
			}
			yield { state: drawList(s, lang, { towers: { [id]: 'done' } }), line: L.insLink, msg: 'ins.done', vars: { x: op.x }, args: { x: op.x, h: op.h, c: s.comparisons } };
		} else {
			if (!hit) {
				yield { state: drawList(s, lang, ans(0)), line: L.erMiss, msg: 'er.miss', vars: { x: op.x }, args: { x: op.x } };
				continue;
			}
			const hv = s.h[v];
			yield { state: drawList(s, lang, { cells: { ...cells }, upd: [...upd], towers: { [v]: 'bad' } }), line: L.erMiss, msg: 'er.found', vars: { x: op.x }, args: { x: op.x, h: hv } };
			for (let l = 0; l < hv; l++) {
				const nk = s.next(v, l);
				s.nxt[upd[l]][l] = nk;
				const ghost = { id: v, x: op.x, h: hv, mark: 'bad' as Mark };
				yield { state: drawList(s, lang, { cells: { ...cells }, upd: [...upd], towers: { [v]: 'bad' }, ghost }), line: L.erLink, msg: 'er.link', vars: { l, x: op.x }, args: { l, x: op.x, u: kOf(s, upd[l]), nk: nk ? String(s.key[nk]) : '∅' } };
			}
			const t0 = s.top;
			while (s.top > 1 && !s.next(0, s.top - 1)) s.top--;
			yield { state: drawList(s, lang), line: L.erShrink, msg: s.top < t0 ? 'er.shrink' : 'er.done', vars: { x: op.x }, args: { x: op.x, t0, t: s.top } };
		}
	}
	yield { state: drawList(s, lang), msg: 'end', args: { out: runOps(input).join(' ') || '—' } };
}

export const messages: Messages = {
	en: {
		init: '{n} keys; the head H has {top} levels (the tallest tower). Then the operations.',
		start: '{op} {x}: start at the head on the top level {t}.',
		right: 'Level {l}: the next key {k} < {x}: move right.',
		drop: 'Level {l}: the next key {k} ≥ {x}: stop here, update[{l}] = {u}, go down one level.',
		dropnil: 'Level {l}: no next node on this level: update[{l}] = {u}, go down one level.',
		'contains.yes': '{x} is the next node on level 0: contains({x}) = 1. {c} key comparisons.',
		'contains.no': 'The next node on level 0 is not {x}: contains({x}) = 0. {c} key comparisons.',
		'ceil.res': 'ceil({x}) = the next node on level 0 = {k}. {c} key comparisons.',
		'ceil.none': 'No node after update[0]: no key ≥ {x}, print -1. {c} key comparisons.',
		'floor.hit': '{x} itself is present: floor({x}) = {k}. {c} key comparisons.',
		'floor.res': 'floor({x}) = update[0] = {k}, the last key < {x}. {c} key comparisons.',
		'floor.none': 'update[0] is the head: no key ≤ {x}, print -1. {c} key comparisons.',
		'ins.dup': '{x} is already in the set: insert returns false.',
		'ins.height': 'The new node {x} gets height {h} (typed in here; the template flips coins).',
		'ins.raise': 'Height {h} is above the top: update[{t0}..{t1}] = head, and top = {h}.',
		'ins.link': 'Level {l}: {x}.next = {nk}; then update[{l}] ({u}).next = {x}.',
		'ins.done': 'Inserted {x} with {h} links. The search made {c} key comparisons.',
		'er.miss': '{x} is not in the set: erase returns false.',
		'er.found': 'The node after update[0] is {x} (height {h}): unlink it on its {h} levels.',
		'er.link': 'Level {l}: update[{l}] ({u}).next = {x}.next = {nk}.',
		'er.shrink': 'Erased {x}. The top levels lost their only node: top {t0} → {t}.',
		'er.done': 'Erased {x}; top stays {t}.',
		end: 'All operations done. Printed: {out}.',
	},
	vi: {
		init: '{n} khóa; nút đầu H có {top} tầng (bằng tháp cao nhất). Sau đó là các thao tác.',
		start: '{op} {x}: bắt đầu ở nút đầu, tầng trên cùng {t}.',
		right: 'Tầng {l}: khóa kế tiếp {k} < {x}: sang phải.',
		drop: 'Tầng {l}: khóa kế tiếp {k} ≥ {x}: dừng ở đây, update[{l}] = {u}, xuống một tầng.',
		dropnil: 'Tầng {l}: tầng này không còn nút kế tiếp: update[{l}] = {u}, xuống một tầng.',
		'contains.yes': '{x} là nút kế tiếp ở tầng 0: contains({x}) = 1. {c} lần so sánh khóa.',
		'contains.no': 'Nút kế tiếp ở tầng 0 không phải {x}: contains({x}) = 0. {c} lần so sánh khóa.',
		'ceil.res': 'ceil({x}) = nút kế tiếp ở tầng 0 = {k}. {c} lần so sánh khóa.',
		'ceil.none': 'Sau update[0] không còn nút: không có khóa ≥ {x}, in -1. {c} lần so sánh khóa.',
		'floor.hit': 'Chính {x} có trong tập: floor({x}) = {k}. {c} lần so sánh khóa.',
		'floor.res': 'floor({x}) = update[0] = {k}, khóa cuối cùng < {x}. {c} lần so sánh khóa.',
		'floor.none': 'update[0] là nút đầu: không có khóa ≤ {x}, in -1. {c} lần so sánh khóa.',
		'ins.dup': '{x} đã có trong tập: insert trả về false.',
		'ins.height': 'Nút mới {x} có chiều cao {h} (ở đây nhập tay; template tung đồng xu).',
		'ins.raise': 'Chiều cao {h} vượt quá top: update[{t0}..{t1}] = nút đầu, và top = {h}.',
		'ins.link': 'Tầng {l}: {x}.next = {nk}; rồi update[{l}] ({u}).next = {x}.',
		'ins.done': 'Đã thêm {x} với {h} liên kết. Phép tìm dùng {c} lần so sánh khóa.',
		'er.miss': '{x} không có trong tập: erase trả về false.',
		'er.found': 'Nút sau update[0] là {x} (chiều cao {h}): gỡ nó ra ở cả {h} tầng.',
		'er.link': 'Tầng {l}: update[{l}] ({u}).next = {x}.next = {nk}.',
		'er.shrink': 'Đã xóa {x}. Các tầng trên cùng mất nút duy nhất: top {t0} → {t}.',
		'er.done': 'Đã xóa {x}; top vẫn là {t}.',
		end: 'Hết thao tác. Đã in: {out}.',
	},
};

// ---------------------------------------------------------------- demo

export function formatOps(ops: Op[]) {
	return ops.map((o) => (o.t === '+' ? `+ ${o.x}:${o.h}` : `${o.t} ${o.x}`)).join(', ');
}
export function formatKeys(keys: { x: number; h: number }[]) {
	return keys.map((k) => `${k.x}:${k.h}`).join(' ');
}

function parsePair(tok: string): { x: number; h: number } | null {
	const m = tok.match(/^(\d{1,2})(?::(\d))?$/);
	if (!m) return null;
	const h = m[2] === undefined ? 1 : Number(m[2]);
	if (h < 1 || h > MAX_SHOWN_H) return null;
	return { x: Number(m[1]), h };
}

export function parseKeys(raw: string): { x: number; h: number }[] | null {
	const toks = raw.split(/[\s,]+/).filter(Boolean);
	if (toks.length > 10) return null;
	const out: { x: number; h: number }[] = [];
	for (const t of toks) {
		const p = parsePair(t);
		if (!p || out.some((q) => q.x === p.x)) return null;
		out.push(p);
	}
	return out;
}

export function parseOps(raw: string): Op[] | null {
	const parts = raw.split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean);
	if (!parts.length || parts.length > 8) return null;
	const ops: Op[] = [];
	for (const p of parts) {
		const m = p.match(/^([+\-?CFcf])\s*(\S+)$/);
		if (!m) return null;
		const t = m[1].toUpperCase() as Op['t'];
		if (t === '+') {
			const q = parsePair(m[2]);
			if (!q) return null;
			ops.push({ t: '+', x: q.x, h: q.h });
		} else {
			const v = parseNumbers(m[2]);
			if (!v || v.length !== 1 || !Number.isInteger(v[0]) || v[0] < 0 || v[0] > 99) return null;
			ops.push({ t, x: v[0] } as Op);
		}
	}
	return ops;
}

/** A coin-flip height capped at MAX_SHOWN_H. */
function coinHeight(rnd: () => number) {
	let h = 1;
	while (h < MAX_SHOWN_H && rnd() < 0.5) h++;
	return h;
}

export const skipDemo: EngineDemo<SkipInput, SkipFrame> = {
	id: 'skiplist',
	code: SKIP_CODE,
	messages,
	errors: {
		en: { keys: 'Keys: up to 10 distinct integers 0..99, each with an optional height 1..5 as "key:height" (e.g. "12:2 25:4").', ops: 'Operations: 1 to 8, comma-separated: "+ x:h" (insert with height h), "- x", "? x", "C x" (smallest ≥ x), "F x" (largest ≤ x), 0 ≤ x ≤ 99.' },
		vi: { keys: 'Khóa: tối đa 10 số nguyên khác nhau trong 0..99, mỗi khóa có thể kèm chiều cao 1..5 dạng "khóa:chiều_cao" (ví dụ "12:2 25:4").', ops: 'Thao tác: từ 1 đến 8, cách nhau bởi dấu phẩy: "+ x:h" (thêm với chiều cao h), "- x", "? x", "C x" (nhỏ nhất ≥ x), "F x" (lớn nhất ≤ x), 0 ≤ x ≤ 99.' },
	},
	fields: [
		{ key: 'keys', label: { en: 'Keys with heights', vi: 'Khóa và chiều cao' }, hint: { en: '"key:height", up to 10', vi: '"khóa:chiều_cao", tối đa 10' } },
		{ key: 'ops', label: { en: 'Operations', vi: 'Thao tác' }, hint: { en: '"+ x:h", "- x", "? x", "C x", "F x"', vi: '"+ x:h", "- x", "? x", "C x", "F x"' } },
	],
	example: EXAMPLE,
	random: (rnd) => {
		const n = randInt(rnd, 4, 8);
		const xs = new Set<number>();
		while (xs.size < n) xs.add(randInt(rnd, 1, 60));
		const keys = [...xs].map((x) => ({ x, h: coinHeight(rnd) }));
		const ops: Op[] = [];
		const m = randInt(rnd, 3, 6);
		for (let k = 0; k < m; k++) {
			const r = rnd();
			const x = randInt(rnd, 0, 62);
			if (r < 0.3) ops.push({ t: '+', x, h: coinHeight(rnd) });
			else if (r < 0.5) ops.push({ t: '-', x: rnd() < 0.7 ? [...xs][randInt(rnd, 0, n - 1)] : x });
			else ops.push({ t: (['?', 'C', 'F'] as const)[randInt(rnd, 0, 2)], x });
		}
		return { keys, ops };
	},
	format: (s) => ({ keys: formatKeys(s.keys), ops: formatOps(s.ops) }),
	parse: (raw) => {
		const keys = parseKeys(raw.keys ?? '');
		if (!keys) return { ok: false, error: 'keys' };
		const ops = parseOps(raw.ops ?? '');
		if (!ops) return { ok: false, error: 'ops' };
		return { ok: true, value: { keys, ops } };
	},
	run: (input, lang) => skipSteps(input, lang),
};

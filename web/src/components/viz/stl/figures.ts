/**
 * Static figures of the STL page (EN and VI), computed from stl.ts so every number is computed,
 * never typed by hand. Each helper returns kit props (ArrayStrip, TreeView, Matrix, Legend).
 */
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';
import {
	BST,
	BUDGETS,
	bitsetFromString,
	bstLowerBound,
	bstParents,
	buckets,
	concertTickets,
	countMap,
	dequeBlocks,
	heapPop,
	heapPush,
	lowerBound,
	nthElement,
	rootPath,
	roomAllocation,
	STAYS,
	TICKETS,
	upperBound,
} from './stl';

type Marks = Record<number, Mark | undefined>;
type CellMarks = Record<string, Mark | undefined>;

const T = {
	en: {
		ms: 'multiset of prices',
		budget: 'budget',
		sell: 'sell',
		none: 'nothing before it: print −1',
		ubIsEnd: 'upper_bound is end()',
		ubIsBegin: 'upper_bound is begin()',
		ovTitle: 'largest price ≤ {t}: one step before upper_bound({t})',
		largestLe: 'answer: the largest value ≤ t',
		firstGt: 'upper_bound(t): the first value > t',
		tooBig: 'values > t',
		full: 'size {n}, capacity {n}: the block is full',
		grow: 'push_back({v}): new block of {c}, copy {n} elements, write {v}',
		freed: 'the old block is freed: pointers, references, iterators into it dangle',
		block: 'block',
		dequeTitle: 'push_back {back}, then push_front {front}',
		stack: 'stack: push {vals}; pop() removes {top}',
		queue: 'queue: push {vals}; pop() removes {front}',
		heapTitle: 'max-heap [{h}]: parent ≥ children',
		heapArray: 'the same heap as the vector it really is',
		pushPath: '{v} enters at [{at}]; the path to the root is {path}',
		afterSwaps: 'after {k} swaps: [{h}]',
		bstTitle: 's = {{keys}}: lower_bound({x}) visits {path}',
		cntTitle: 'cnt, in key order (what a range-for prints)',
		cntAfter: 'after if (cnt[{k}] > 0): operator[] inserted key {k}',
		hashId: 'identity hash, {b} buckets, keys {keys}: one chain',
		hashMix: 'splitmix64(x) % {b}, same keys: chains of length ≤ {m}',
		bitset: 'bitset<{n}> b("{s}"), shown by index: b[0] … b[{last}]',
		bounds: 'a = [{a}]',
		copies: '{k} copies of {v}',
		before: 'before',
		nth: 'one possible result of nth_element(a.begin(), a.begin() + {k}, a.end())',
		current: 'current step',
		onPath: 'on the path / copied',
		final: 'final',
		waiting: 'waiting / candidate',
		rejected: 'rejected, freed, or inserted by mistake',
		unused: 'unused / out of play',
		range: 'range in focus',
		empty: 'empty',
		open: 'open room',
		reuse: 'reuse room',
		no: 'no',
	},
	vi: {
		ms: 'multiset các giá vé',
		budget: 'ngân sách',
		sell: 'bán',
		none: 'không có phần tử nào phía trước: in −1',
		ubIsEnd: 'upper_bound là end()',
		ubIsBegin: 'upper_bound là begin()',
		ovTitle: 'giá lớn nhất ≤ {t}: lùi một bước từ upper_bound({t})',
		largestLe: 'đáp án: giá trị lớn nhất ≤ t',
		firstGt: 'upper_bound(t): giá trị đầu tiên > t',
		tooBig: 'các giá trị > t',
		full: 'size {n}, capacity {n}: khối đã đầy',
		grow: 'push_back({v}): khối mới {c} ô, chép {n} phần tử, ghi {v}',
		freed: 'khối cũ bị giải phóng: con trỏ, tham chiếu, iterator trỏ vào đó đều treo',
		block: 'khối',
		dequeTitle: 'push_back {back}, rồi push_front {front}',
		stack: 'stack: push {vals}; pop() bỏ {top}',
		queue: 'queue: push {vals}; pop() bỏ {front}',
		heapTitle: 'max-heap [{h}]: cha ≥ con',
		heapArray: 'cũng heap đó, dưới dạng vector thật sự lưu nó',
		pushPath: '{v} vào ở [{at}]; đường đi lên gốc là {path}',
		afterSwaps: 'sau {k} lần đổi chỗ: [{h}]',
		bstTitle: 's = {{keys}}: lower_bound({x}) đi qua {path}',
		cntTitle: 'cnt, theo thứ tự khóa (thứ tự range-for in ra)',
		cntAfter: 'sau if (cnt[{k}] > 0): operator[] đã chèn khóa {k}',
		hashId: 'hàm băm đồng nhất, {b} bucket, khóa {keys}: một chuỗi',
		hashMix: 'splitmix64(x) % {b}, cùng các khóa: chuỗi dài ≤ {m}',
		bitset: 'bitset<{n}> b("{s}"), theo chỉ số: b[0] … b[{last}]',
		bounds: 'a = [{a}]',
		copies: '{k} bản sao của {v}',
		before: 'trước',
		nth: 'một kết quả có thể của nth_element(a.begin(), a.begin() + {k}, a.end())',
		current: 'bước đang xét',
		onPath: 'trên đường đi / được chép',
		final: 'kết quả cuối',
		waiting: 'đang chờ / ứng viên',
		rejected: 'bị loại, bị giải phóng, hoặc bị chèn nhầm',
		unused: 'chưa dùng / không còn xét',
		range: 'đoạn đang xét',
		empty: 'rỗng',
		open: 'mở phòng',
		reuse: 'dùng lại phòng',
		no: 'không',
	},
} as const;

const f = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? `{${k}}`));
const all = (n: number, mark: Mark): Marks => Object.fromEntries(Array.from({ length: n }, (_, i) => [i, mark]));

/** The legend of every container figure (Why It Works). */
export function markLegend(lang: Lang) {
	const t = T[lang];
	return [
		{ mark: 'active' as Mark, label: t.current },
		{ mark: 'visited' as Mark, label: t.onPath },
		{ mark: 'done' as Mark, label: t.final },
		{ mark: 'candidate' as Mark, label: t.waiting },
		{ mark: 'bad' as Mark, label: t.rejected },
		{ mark: 'muted' as Mark, label: t.unused },
	];
}

// ---------- Concert Tickets ----------

/** Overview: the multiset, upper_bound(t) and the answer one step before it. */
export function overview(lang: Lang, prices = TICKETS, t = 6) {
	const tt = T[lang];
	const ms = [...prices].sort((a, b) => a - b);
	const ub = upperBound(ms, t);
	const marks: Marks = {};
	ms.forEach((_, i) => (marks[i] = i === ub - 1 ? 'done' : i >= ub ? 'muted' : undefined));
	return {
		strip: {
			values: ms,
			marks,
			pointers: [
				{ at: ub, label: `upper_bound(${t})` },
				{ at: ub - 1, label: '--it' },
			],
			caption: f(tt.ovTitle, { t }),
			cellWidth: 80,
		},
		legend: [
			{ mark: 'done' as Mark, label: tt.largestLe },
			{ mark: 'muted' as Mark, label: tt.tooBig },
		],
		answer: ms[ub - 1],
		ub,
	};
}

/** One customer of the worked example: the multiset before, upper_bound, the sold ticket. */
export function sale(lang: Lang, k: number, prices = TICKETS, budgets = BUDGETS) {
	const t = T[lang];
	const s = concertTickets(prices, budgets)[k];
	const atEnd = s.ub === s.before.length;
	const values: (number | string)[] = atEnd ? [...s.before, 'end'] : [...s.before];
	const marks: Marks = {};
	if (s.sold >= 0) marks[s.sold] = 'done';
	else marks[0] = 'bad';
	if (atEnd) marks[values.length - 1] = 'muted';
	const pointers = [{ at: s.ub, label: 'upper_bound' }];
	if (s.sold >= 0) pointers.push({ at: s.sold, label: '--it' });
	const what =
		s.sold < 0 ? `${t.ubIsBegin}; ${t.none}` : `${atEnd ? `${t.ubIsEnd}; ` : ''}${t.sell} ${s.price}`;
	return {
		strip: { values, marks, pointers, cellWidth: 80, caption: `${t.budget} ${s.budget}: ${what}` },
		sale: s,
	};
}

// ---------- vector ----------

export function vectorGrowth(lang: Lang, values = [3, 1, 4, 1], v = 5) {
	const t = T[lang];
	const n = values.length;
	const c = 2 * n;
	const grownMarks: Marks = { ...all(n, 'visited'), [n]: 'active' };
	for (let i = n + 1; i < c; i++) grownMarks[i] = 'muted';
	return {
		full: { values, marks: all(n, 'done'), caption: f(t.full, { n }) },
		grown: { values: [...values, v, ...Array(c - n - 1).fill('')], marks: grownMarks, caption: f(t.grow, { v, c, n }) },
		freed: { values, marks: all(n, 'bad'), indexBase: null, caption: t.freed },
	};
}

// ---------- deque ----------

export function deque(lang: Lang, back = [1, 2, 3, 4, 5, 6], front = [8, 9]) {
	const t = T[lang];
	const d = dequeBlocks(back, front);
	const marks: CellMarks = {};
	d.cells.forEach((row, r) => row.forEach((v, c) => v === '' && (marks[`${r},${c}`] = 'muted')));
	marks[`${d.front[0]},${d.front[1]}`] = 'active';
	marks[`${d.back[0]},${d.back[1]}`] = 'active';
	return {
		rows: d.cells,
		rowHeaders: d.cells.map((_, r) => `${t.block} ${r}`),
		marks,
		caption: f(t.dequeTitle, { back: `${back[0]}..${back[back.length - 1]}`, front: front.join(', ') }),
		frontValue: d.cells[d.front[0]][d.front[1]],
		backValue: d.cells[d.back[0]][d.back[1]],
	};
}

export function stackQueue(lang: Lang, vals = [4, 7, 2]) {
	const t = T[lang];
	const last = vals.length - 1;
	return {
		stack: { values: vals, marks: { [last]: 'active' } as Marks, pointers: [{ at: last, label: 'top()' }], caption: f(t.stack, { vals: vals.join(', '), top: vals[last] }) },
		queue: {
			values: vals,
			marks: { 0: 'active', [last]: 'candidate' } as Marks,
			pointers: [
				{ at: 0, label: 'front()' },
				{ at: last, label: 'back()' },
			],
			cellWidth: 56,
			caption: f(t.queue, { vals: vals.join(', '), front: vals[0] }),
		},
	};
}

// ---------- heap ----------

export function heapNodes(values: number[], marks: Marks = {}) {
	return values.map((v, i) => ({
		id: i,
		parent: i === 0 ? null : Math.floor((i - 1) / 2),
		label: v,
		sub: `[${i}]`,
		mark: marks[i],
		edgeMark: i > 0 && marks[i] && marks[Math.floor((i - 1) / 2)] ? marks[i] : undefined,
	}));
}

export const HEAP = [9, 7, 8, 3, 5, 6, 4];

export function heapFigures(lang: Lang, h = HEAP, v = 10) {
	const t = T[lang];
	const push = heapPush(h, v);
	const before = [...h, v];
	const path = rootPath(before.length);
	const pathMarks: Marks = Object.fromEntries(path.map((i) => [i, 'active']));
	const doneMarks: Marks = Object.fromEntries(push.path.map((i) => [i, 'done']));
	// cells whose value changed: the swapped path
	for (const i of path) if (push.heap[i] !== before[i]) doneMarks[i] = 'done';
	return {
		tree: { nodes: heapNodes(h), caption: f(t.heapTitle, { h: h.join(', ') }) },
		array: { values: h, caption: t.heapArray },
		pushed: { nodes: heapNodes(before, pathMarks), caption: f(t.pushPath, { v, at: before.length - 1, path: path.map((i) => `[${i}]`).join(' → ') }) },
		after: { nodes: heapNodes(push.heap, doneMarks), caption: f(t.afterSwaps, { k: push.swaps, h: push.heap.join(', ') }) },
		swaps: push.swaps,
		result: push.heap,
		popped: heapPop(push.heap),
	};
}

// ---------- set / map ----------

export function bstWalk(lang: Lang, x = 11) {
	const t = T[lang];
	const w = bstLowerBound(BST, x);
	const marks: Record<number, Mark> = {};
	const edges: Record<number, Mark> = {};
	for (const k of w.visited) marks[k] = 'visited';
	for (const k of w.candidates) marks[k] = 'candidate';
	if (w.answer !== null) marks[w.answer] = 'done';
	w.visited.slice(1).forEach((k) => (edges[k] = 'active'));
	return {
		nodes: bstParents(BST).map((n) => ({ ...n, label: n.id, mark: marks[n.id], edgeMark: edges[n.id] })),
		caption: f(t.bstTitle, { keys: [2, 5, 7, 10, 12, 15, 20].join(', '), x, path: w.visited.join(' → ') }),
		walk: w,
	};
}

export function mapCounter(lang: Lang, a = [5, 1, 5, 9, 1, 5], probe = 7) {
	const t = T[lang];
	const m = countMap(a);
	const m2 = countMap(a);
	m2.set(probe, 0);
	const after = new Map([...m2.entries()].sort((x, y) => x[0] - y[0]));
	const keysAfter = [...after.keys()];
	return {
		before: { values: [...m.keys()], subs: [...m.values()].map((c) => `×${c}`), indexBase: null, caption: t.cntTitle },
		after: {
			values: keysAfter,
			subs: [...after.values()].map((c) => `×${c}`),
			marks: { [keysAfter.indexOf(probe)]: 'bad' } as Marks,
			indexBase: null,
			caption: f(t.cntAfter, { k: probe }),
		},
	};
}

// ---------- hashing ----------

export function hashFigures(lang: Lang, keys = [3, 10, 17, 24, 31], b = 7) {
	const t = T[lang];
	const id = buckets(keys, b, false);
	const mix = buckets(keys, b, true);
	const widthId = Math.max(...id.map((x) => x.length));
	const widthMix = Math.max(...mix.map((x) => x.length));
	const pad = (row: number[], w: number) => [...row, ...Array(w - row.length).fill('')];
	const mixMarks: CellMarks = {};
	mix.forEach((row, r) => row.forEach((_, c) => (mixMarks[`${r},${c}`] = 'done')));
	const headers = id.map((_, r) => `b${r}`);
	return {
		identity: {
			rows: id.map((r) => pad(r, widthId)),
			rowHeaders: headers,
			rowMarks: Object.fromEntries(id.map((r, i) => [i, r.length > 1 ? 'bad' : undefined]).filter(([, m]) => m)),
			cellHeight: 24,
			caption: f(t.hashId, { b, keys: keys.join(', ') }),
		},
		mixed: { rows: mix.map((r) => pad(r, widthMix)), rowHeaders: headers, marks: mixMarks, cellHeight: 24, caption: f(t.hashMix, { b, m: widthMix }) },
		longestIdentity: widthId,
		longestMixed: widthMix,
	};
}

// ---------- bitset ----------

export function bitset(lang: Lang, s = '10110010') {
	const t = T[lang];
	const bits = bitsetFromString(s);
	const marks: Marks = {};
	bits.forEach((b, i) => b && (marks[i] = 'done'));
	return { values: bits, marks, caption: f(t.bitset, { n: s.length, s, last: s.length - 1 }), count: bits.filter(Boolean).length };
}

// ---------- algorithms ----------

export const BOUNDS_A = [1, 3, 3, 3, 7, 9];

export function boundsStrip(lang: Lang, a = BOUNDS_A, v = 3) {
	const t = T[lang];
	const lb = lowerBound(a, v);
	const ub = upperBound(a, v);
	const marks: Marks = {};
	for (let i = lb; i < ub; i++) marks[i] = 'range';
	return {
		values: a,
		marks,
		pointers: [
			{ at: lb, label: `lower_bound(${v})` },
			{ at: ub, label: `upper_bound(${v})` },
		],
		bracket: [lb, ub - 1] as [number, number],
		bracketLabel: f(t.copies, { k: ub - lb, v }),
		caption: f(t.bounds, { a: a.join(', ') }),
		lb,
		ub,
	};
}

export const NTH_A = [7, 2, 9, 4, 1, 8, 3];

export function nthFigures(lang: Lang, a = NTH_A, k = 3) {
	const t = T[lang];
	const r = nthElement(a, k);
	const marks: Marks = {};
	r.forEach((_, i) => (marks[i] = i < k ? 'visited' : i === k ? 'done' : 'candidate'));
	return {
		before: { values: a, caption: t.before },
		after: { values: r, marks, pointers: [{ at: k, label: `k = ${k}` }], caption: f(t.nth, { k }) },
		result: r,
		sorted: [...a].sort((x, y) => x - y),
	};
}

// ---------- Room Allocation ----------

/** Rows of the trace table, as text. */
export function roomRows(lang: Lang, stays = STAYS) {
	const t = T[lang];
	const pair = (p: [number, number]) => `(${p[0]}, ${p[1]})`;
	const r = roomAllocation(stays);
	return {
		rows: r.rows.map((row) => ({
			customer: `${row.customer}: ${pair(row.stay)}`,
			top: row.topBefore ? `${pair(row.topBefore)}${row.reuse ? `: ${row.topBefore[0]} < ${row.stay[0]}` : `: ${row.topBefore[0]} < ${row.stay[0]}? ${t.no}`}` : t.empty,
			action: `${row.reuse ? t.reuse : t.open} ${row.room}`,
			after: row.heapAfter.map(pair).join(', '),
		})),
		rooms: r.rooms,
		room: r.room,
	};
}

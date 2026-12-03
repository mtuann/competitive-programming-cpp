/**
 * Demo of the CDQ Divide And Conquer page: offline 3D dominance sums (templates/data-structures/cdq-3d-dominance.cpp).
 * Points (weight 1, named A, B, ...) and queries (q0, q1, ...) are sorted by (a, b, c, point first). solve(l, r)
 * recurses on both halves, which come back sorted by b; the merge walks the right half in b order, adds every left
 * point with b <= b_right to a Fenwick tree indexed by c, and answers each right query with a prefix sum over c.
 * The code panel is the template's solve(). Convention: keys as given (small integers), c used directly as the
 * 1-based Fenwick index (the template compresses c; here c is already in 1..9), query ids q0.. in input order.
 */
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import template from '../../../../../templates/data-structures/cdq-3d-dominance.cpp?raw';
import { extractBlock, lineFinder, type EngineDemo } from '../kit/stepper/demo';
import { randInt } from '../kit/stepper/rng';
import { apErrors } from '../engines/array-pointers/labels';
import type { ApFrame } from '../engines/array-pointers/types';

export const CDQ_CODE = extractBlock(template, 'void solve(int l, int r)');
const line = lineFinder(CDQ_CODE);
export const CDQ_LINES = {
	solve: line('void solve(int l, int r)'),
	recurse: line('solve(m, r);'),
	add: line('if (v[i].id < 0) bit.add(rc[i], v[i].w);'),
	answer: line('if (v[j].id >= 0) ans[v[j].id] += bit.sum(rc[j]);'),
	undo: line('if (v[t].id < 0) bit.add(rc[t], -v[t].w);'),
	copy: line('for (int t = l; t < r; ++t) v[t] = buf[t]'),
};

export type Triple = [number, number, number];
export interface CdqInput {
	/** Points (a, b, c), weight 1 each, named A, B, ... in input order. */
	points: Triple[];
	/** Queries (a, b, c), ids q0, q1, ... in input order. */
	queries: Triple[];
}
export const CDQ_EXAMPLE: CdqInput = {
	points: [[1, 3, 2], [3, 1, 4], [4, 2, 1], [6, 5, 2], [7, 2, 3]],
	queries: [[2, 4, 3], [5, 3, 3], [8, 4, 4]],
};

interface It {
	a: number;
	b: number;
	c: number;
	id: number; // -1 point
	name: string;
}

const pointName = (i: number) => String.fromCharCode(65 + i);

export function itemsOf({ points, queries }: CdqInput): It[] {
	const items: It[] = [
		...points.map(([a, b, c], i) => ({ a, b, c, id: -1, name: pointName(i) })),
		...queries.map(([a, b, c], j) => ({ a, b, c, id: j, name: `q${j}` })),
	];
	return items.sort((x, y) => x.a - y.a || x.b - y.b || x.c - y.c || x.id - y.id);
}

/** Brute force: for each query, the number of points dominated in all three keys. */
export function bruteDominance({ points, queries }: CdqInput): number[] {
	return queries.map(([A, B, C]) => points.filter(([a, b, c]) => a <= A && b <= B && c <= C).length);
}

/** Plain model of the template; also returns, for each query, its contribution from each merge (l, r). */
export function cdqAnswers(input: CdqInput) {
	const v = itemsOf(input);
	const ans = input.queries.map(() => 0);
	const parts: { l: number; r: number; id: number; got: number }[] = [];
	const solve = (l: number, r: number) => {
		if (r - l <= 1) return;
		const m = (l + r) >> 1;
		solve(l, m);
		solve(m, r);
		const cnt = new Array(10).fill(0);
		const buf: It[] = [];
		let i = l;
		for (let j = m; j < r; j += 1) {
			while (i < m && v[i].b <= v[j].b) {
				if (v[i].id < 0) cnt[v[i].c] += 1;
				buf.push(v[i++]);
			}
			if (v[j].id >= 0) {
				let s = 0;
				for (let c = 0; c <= v[j].c; c += 1) s += cnt[c];
				ans[v[j].id] += s;
				parts.push({ l, r, id: v[j].id, got: s });
			}
			buf.push(v[j]);
		}
		while (i < m) buf.push(v[i++]);
		for (let t = l; t < r; t += 1) v[t] = buf[t - l];
	};
	solve(0, v.length);
	return { ans, parts };
}

const T = {
	en: { item: 'items (a under the name)', b: 'b (merge key)', c: 'c (Fenwick index)', bit: 'Fenwick tree: added points per c', left: 'left', right: 'right', answers: 'query answers', cur: 'query answered now', added: 'left point in the Fenwick tree', ans: 'answered / done', range: 'current solve(l, r)' },
	vi: { item: 'phần tử (a dưới tên)', b: 'b (khóa trộn)', c: 'c (chỉ số Fenwick)', bit: 'cây Fenwick: số điểm đã thêm theo c', left: 'trái', right: 'phải', answers: 'đáp án truy vấn', cur: 'truy vấn đang trả lời', added: 'điểm trái đã vào cây Fenwick', ans: 'đã trả lời / xong', range: 'lời gọi solve(l, r) hiện tại' },
} satisfies Record<Lang, Record<string, string>>;

function* cdqSteps(input: CdqInput, lang: Lang): Generator<Step<ApFrame>> {
	const t_ = T[lang];
	const v = itemsOf(input);
	const n = v.length;
	const ans = input.queries.map(() => 0);
	const answered = input.queries.map(() => false);
	const cnt = new Array(10).fill(0);
	const maxC = Math.max(1, ...v.map((x) => x.c));

	const frame = (opt: { l?: number; m?: number; r?: number; added?: Set<number>; cur?: number; done?: boolean } = {}): ApFrame => {
		const marks: Record<number, Mark | undefined> = {};
		if (opt.l !== undefined && opt.r !== undefined) for (let x = 0; x < n; x += 1) if (x < opt.l || x >= opt.r) marks[x] = 'muted';
		opt.added?.forEach((x) => (marks[x] = 'visited'));
		if (opt.cur !== undefined) marks[opt.cur] = 'active';
		if (opt.done) for (let x = 0; x < n; x += 1) if (v[x].id >= 0) marks[x] = 'done';
		const brackets =
			opt.l !== undefined && opt.m !== undefined && opt.r !== undefined
				? [
						{ from: opt.l, to: opt.m - 1, label: t_.left, mark: 'range' as Mark },
						{ from: opt.m, to: opt.r - 1, label: t_.right, mark: 'range' as Mark },
					]
				: [];
		const bitMarks: Record<number, Mark | undefined> = {};
		if (opt.cur !== undefined) for (let c = 1; c <= v[opt.cur].c; c += 1) bitMarks[c - 1] = 'done';
		return {
			rows: [
				{ title: t_.item, values: v.map((x) => x.name), subs: v.map((x) => `a=${x.a}`), marks, brackets, indexBase: 0 },
				{ title: t_.b, values: v.map((x) => x.b), marks, indexBase: null },
				{ title: t_.c, values: v.map((x) => x.c), marks, indexBase: null },
				{ title: t_.bit, values: cnt.slice(1, maxC + 1), marks: bitMarks, indexBase: 1 },
			],
			stats: [
				{ label: 'l', value: opt.l ?? '—' },
				{ label: 'm', value: opt.m ?? '—' },
				{ label: 'r', value: opt.r ?? '—' },
			],
			panels: [
				{
					title: t_.answers,
					items: input.queries.map((_, j) => ({ text: `q${j}`, sub: answered[j] || opt.done ? `Σ ${ans[j]}` : '?', mark: (opt.cur !== undefined && v[opt.cur].id === j ? 'active' : opt.done ? 'done' : 'candidate') as Mark })),
				},
			],
			legend: [
				{ mark: 'range', label: t_.range },
				{ mark: 'visited', label: t_.added },
				{ mark: 'active', label: t_.cur },
				{ mark: 'done', label: t_.ans },
			],
		};
	};

	yield { state: frame(), line: CDQ_LINES.solve, msg: 'init', vars: { n }, args: { n, order: v.map((x) => x.name).join(' ') } };
	function* solve(l: number, r: number): Generator<Step<ApFrame>> {
		if (r - l <= 1) return;
		const m = (l + r) >> 1;
		yield* solve(l, m);
		yield* solve(m, r);
		yield { state: frame({ l, m, r }), line: CDQ_LINES.recurse, msg: 'halves', vars: { l, m, r }, args: { l, m, r, left: v.slice(l, m).map((x) => x.name).join(' '), right: v.slice(m, r).map((x) => x.name).join(' ') } };
		const added = new Set<number>();
		const buf: It[] = [];
		let i = l;
		for (let j = m; j < r; j += 1) {
			const fresh: string[] = [];
			while (i < m && v[i].b <= v[j].b) {
				if (v[i].id < 0) {
					cnt[v[i].c] += 1;
					added.add(i);
					fresh.push(v[i].name);
				}
				buf.push(v[i++]);
			}
			if (v[j].id >= 0) {
				let s = 0;
				for (let c = 1; c <= v[j].c; c += 1) s += cnt[c];
				ans[v[j].id] += s;
				answered[v[j].id] = true;
				yield {
					state: frame({ l, m, r, added: new Set(added), cur: j }),
					line: CDQ_LINES.answer,
					msg: s > 0 ? 'answer' : 'answer.zero',
					vars: { l, r, [`ans[${v[j].id}]`]: ans[v[j].id] },
					args: { q: v[j].name, b: v[j].b, c: v[j].c, fresh: fresh.length ? fresh.join(', ') : '—', s, total: ans[v[j].id] },
				};
			}
			buf.push(v[j]);
		}
		for (let c = 0; c < cnt.length; c += 1) cnt[c] = 0;
		while (i < m) buf.push(v[i++]);
		for (let t = l; t < r; t += 1) v[t] = buf[t - l];
		yield { state: frame({ l, m: undefined, r }), line: CDQ_LINES.copy, msg: 'merged', vars: { l, r }, args: { l, r, order: v.slice(l, r).map((x) => `${x.name}(${x.b})`).join(' ') } };
	}
	yield* solve(0, n);
	yield { state: frame({ done: true }), line: CDQ_LINES.solve, msg: 'done', vars: {}, args: { out: ans.map((x, j) => `q${j} = ${x}`).join(', ') } };
}

export const cdqMessages: Messages = {
	en: {
		init: '{n} items sorted by (a, b, c), a point before a query with equal keys: {order}. Every left item will have a ≤ every right item.',
		halves: 'solve({l}, {r}): both halves are solved and sorted by b. Left: {left}. Right: {right}. Now only pairs (left point, right query) remain.',
		answer: '{q} (b = {b}, c = {c}): the left points with b ≤ {b} are in the Fenwick tree (new: {fresh}). Those with c ≤ {c} are dominated: +{s}, total {total}.',
		'answer.zero': '{q} (b = {b}, c = {c}): left points added so far: {fresh}. None of the points in the Fenwick tree has c ≤ {c}: +0, total {total}.',
		merged: 'solve({l}, {r}) done: the Fenwick tree is emptied again and the items are merged by b: {order}.',
		done: 'The whole array is merged. Each query collected its points from the merges where it was on the right: {out}.',
	},
	vi: {
		init: '{n} phần tử được sắp theo (a, b, c), điểm đứng trước truy vấn khi các khóa bằng nhau: {order}. Mọi phần tử bên trái sẽ có a ≤ mọi phần tử bên phải.',
		halves: 'solve({l}, {r}): hai nửa đã được giải và sắp theo b. Trái: {left}. Phải: {right}. Giờ chỉ còn các cặp (điểm bên trái, truy vấn bên phải).',
		answer: '{q} (b = {b}, c = {c}): các điểm bên trái có b ≤ {b} đã nằm trong cây Fenwick (mới thêm: {fresh}). Những điểm có c ≤ {c} bị trội: +{s}, tổng {total}.',
		'answer.zero': '{q} (b = {b}, c = {c}): các điểm trái đã thêm: {fresh}. Không điểm nào trong cây Fenwick có c ≤ {c}: +0, tổng {total}.',
		merged: 'solve({l}, {r}) xong: cây Fenwick được làm rỗng lại và các phần tử được trộn theo b: {order}.',
		done: 'Cả mảng đã được trộn. Mỗi truy vấn đã gom các điểm của nó từ những lần trộn mà nó nằm bên phải: {out}.',
	},
};

/** Parses "1,3,2 3,1,4" (triples of 0..9 separated by commas, spaces between triples). */
export function parseTriples(raw: string, maxCount: number, minCount = 0): Triple[] | null {
	const parts = raw.trim().split(/[\s;]+/).filter(Boolean);
	if (parts.length < minCount || parts.length > maxCount) return null;
	const out: Triple[] = [];
	for (const p of parts) {
		const m = p.match(/^(\d),(\d),(\d)$/);
		if (!m) return null;
		const t: Triple = [Number(m[1]), Number(m[2]), Number(m[3])];
		if (t[2] < 1) return null; // c is a 1-based Fenwick index here
		out.push(t);
	}
	return out;
}

export const cdqDemo: EngineDemo<CdqInput, ApFrame> = {
	id: 'cdq',
	code: CDQ_CODE,
	messages: cdqMessages,
	errors: {
		en: { ...apErrors.en, points: 'Points: 1–6 triples a,b,c of digits (c ≥ 1), e.g. 1,3,2 3,1,4.', queries: 'Queries: 1–3 triples a,b,c of digits (c ≥ 1), e.g. 2,4,3.' },
		vi: { ...apErrors.vi, points: 'Điểm: 1–6 bộ ba a,b,c là chữ số (c ≥ 1), ví dụ 1,3,2 3,1,4.', queries: 'Truy vấn: 1–3 bộ ba a,b,c là chữ số (c ≥ 1), ví dụ 2,4,3.' },
	},
	fields: [
		{ key: 'points', label: { en: 'Points a,b,c', vi: 'Điểm a,b,c' }, hint: { en: 'up to 6', vi: 'tối đa 6' } },
		{ key: 'queries', label: { en: 'Queries a,b,c', vi: 'Truy vấn a,b,c' }, hint: { en: 'up to 3', vi: 'tối đa 3' } },
	],
	example: CDQ_EXAMPLE,
	random: (rnd) => {
		const tri = (): Triple => [randInt(rnd, 0, 9), randInt(rnd, 0, 6), randInt(rnd, 1, 6)];
		return { points: Array.from({ length: randInt(rnd, 3, 5) }, tri), queries: Array.from({ length: randInt(rnd, 2, 3) }, tri) };
	},
	format: (s) => ({ points: s.points.map((t) => t.join(',')).join(' '), queries: s.queries.map((t) => t.join(',')).join(' ') }),
	parse: (raw) => {
		const points = parseTriples(raw.points ?? '', 6, 1);
		if (!points) return { ok: false, error: 'points' };
		const queries = parseTriples(raw.queries ?? '', 3, 1);
		if (!queries) return { ok: false, error: 'queries' };
		return { ok: true, value: { points, queries } };
	},
	run: (input, lang) => cdqSteps(input, lang),
};

/**
 * Model of the DSU page: the template's `struct DSU` (templates/data-structures/dsu-basic.cpp) run on a list of
 * operations `u-v` (unite) and `?u-v` (same) on elements 1..n (index 0 of the arrays is unused, as in the template). Every find shows the walk to the root and then, when the walk
 * had more than one edge, the path compression; every unite ends with the link by size or the rejection.
 * Frames are drawn by DsuView.svelte (forest + parent / size rows + counters); figures.ts picks steps for the page.
 */
import template from '../../../../../templates/data-structures/dsu-basic.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineTable, randInt, type EngineDemo, type ParseResult } from '../kit/stepper/demo';

export const DSU_CODE = extractBlock(template, 'struct DSU {');
export const L = lineTable(DSU_CODE, {
	init: 'iota(parent.begin()',
	root: 'if (parent[x] == x) {',
	compress: 'return parent[x] = find(parent[x]);',
	findA: 'a = find(a);',
	findB: 'b = find(b);',
	reject: ['if (a == b) {', 'return false;'],
	swap: 'swap(a, b);',
	link: 'parent[b] = a;',
	size: 'size[a] += size[b];',
	same: 'return find(a) == find(b);',
});

export type Op = { kind: 'unite' | 'same'; a: number; b: number };
export interface DsuInput {
	n: number;
	ops: Op[];
}

export interface DsuFrame {
	n: number;
	/** Length n + 1 like the template; index 0 is unused (parent[0] = 0, size[0] = 0). */
	parent: number[];
	size: number[];
	nodeMarks: Record<number, Mark | undefined>;
	/** Mark of the edge child -> parent, keyed by the child. */
	edgeMarks: Record<number, Mark | undefined>;
	components: number;
	largest: number;
	/** Operations so far, as text (`1-2`, `?3-5`), with the current one marked. */
	ops: string[];
	current: number;
}

export const messages: Messages = {
	en: {
		init: 'Every element is its own set: parent[x] = x and size[x] = 1. {n} sets, the largest has 1 element.',
		walk: '{op}: find({x}) follows the parent arrows {path} and stops at {r}, where parent[{r}] = {r}. {r} is the representative.',
		compress: 'Path compression: on the way back, every node on that path now points straight at {r} ({moved}). The sets did not change; the tree is flatter.',
		reject: '{op}: find({a}) = find({b}) = {r}. Same set: unite returns false and nothing changes (sets: {c}).',
		link: '{op}: find({a}) = {ra}, find({b}) = {rb}: different roots, sizes {sa} and {sb}. The smaller tree goes under the larger: parent[{child}] = {root}, size[{root}] = {s}. Sets: {c}, largest: {big}.',
		linkTie: '{op}: find({a}) = {ra}, find({b}) = {rb}: different roots of equal size {sa}, so no swap: parent[{child}] = {root}, size[{root}] = {s}. Sets: {c}, largest: {big}.',
		sameYes: '{op}: find({a}) = find({b}) = {r}, so same({a}, {b}) is true.',
		sameNo: '{op}: find({a}) = {ra} but find({b}) = {rb}: different roots, so same({a}, {b}) is false.',
		done: 'All operations done. Sets: {c}, largest: {big}, roots: {roots}.',
	},
	vi: {
		init: 'Mỗi phần tử là một tập riêng: parent[x] = x và size[x] = 1. Có {n} tập, tập lớn nhất có 1 phần tử.',
		walk: '{op}: find({x}) đi theo mũi tên cha {path} và dừng ở {r}, nơi parent[{r}] = {r}. {r} là đại diện.',
		compress: 'Nén đường đi: trên đường quay về, mọi nút trên đường đó trỏ thẳng tới {r} ({moved}). Các tập không đổi; cây thấp hơn.',
		reject: '{op}: find({a}) = find({b}) = {r}. Cùng một tập: unite trả về false và không có gì thay đổi (số tập: {c}).',
		link: '{op}: find({a}) = {ra}, find({b}) = {rb}: hai gốc khác nhau, kích thước {sa} và {sb}. Cây nhỏ hơn treo dưới cây lớn hơn: parent[{child}] = {root}, size[{root}] = {s}. Số tập: {c}, lớn nhất: {big}.',
		linkTie: '{op}: find({a}) = {ra}, find({b}) = {rb}: hai gốc khác nhau, cùng kích thước {sa}, nên không đổi chỗ: parent[{child}] = {root}, size[{root}] = {s}. Số tập: {c}, lớn nhất: {big}.',
		sameYes: '{op}: find({a}) = find({b}) = {r}, nên same({a}, {b}) là true.',
		sameNo: '{op}: find({a}) = {ra} nhưng find({b}) = {rb}: hai gốc khác nhau, nên same({a}, {b}) là false.',
		done: 'Xong mọi thao tác. Số tập: {c}, lớn nhất: {big}, các gốc: {roots}.',
	},
};

export const errors: Messages = {
	en: {
		n: 'n must be an integer from 2 to 10.',
		ops: 'Operations are pairs like 1-2 (unite) or ?1-2 (same), at most 12, with elements from 1 to n.',
	},
	vi: {
		n: 'n phải là số nguyên từ 2 đến 10.',
		ops: 'Thao tác là các cặp như 1-2 (unite) hoặc ?1-2 (same), tối đa 12 cặp, phần tử từ 1 đến n.',
	},
};

export const opText = (o: Op) => `${o.kind === 'same' ? '?' : ''}${o.a}-${o.b}`;
const callText = (o: Op) => `${o.kind}(${o.a}, ${o.b})`;

/** Runs the template on the input and yields one step per idea. */
export function* dsuSteps(input: DsuInput): Generator<Step<DsuFrame>> {
	const { n, ops } = input;
	const parent = Array.from({ length: n + 1 }, (_, i) => i);
	const size = Array(n + 1).fill(1);
	size[0] = 0; // index 0 is unused
	let components = n;
	let largest = 1;
	let current = -1;
	const frame = (nodeMarks: Record<number, Mark | undefined> = {}, edgeMarks: Record<number, Mark | undefined> = {}): DsuFrame => ({
		n,
		parent: [...parent],
		size: [...size],
		nodeMarks,
		edgeMarks,
		components,
		largest,
		ops: ops.map(opText),
		current,
	});

	yield { state: frame(), line: L.init, msg: 'init', args: { n } };

	/** find(x) with path compression: a walk step, then a compression step when it changes something. */
	function* find(x: number, op: string, keep: Record<number, Mark | undefined>): Generator<Step<DsuFrame>, number> {
		const path = [x];
		while (parent[path[path.length - 1]] !== path[path.length - 1]) path.push(parent[path[path.length - 1]]);
		const r = path[path.length - 1];
		if (path.length === 1) return r; // a root: reported in the link / reject / same step
		const nm: Record<number, Mark | undefined> = { ...keep };
		const em: Record<number, Mark | undefined> = {};
		for (const v of path.slice(0, -1)) (nm[v] = 'visited'), (em[v] = 'visited');
		nm[x] = 'active';
		nm[r] = 'done';
		yield { state: frame(nm, em), line: L.root, msg: 'walk', vars: { x, [`find(${x})`]: r }, args: { op, x, r, path: path.join(' → ') } };
		const moved = path.slice(0, -1).filter((v) => parent[v] !== r);
		for (const v of path.slice(0, -1)) parent[v] = r;
		if (moved.length) {
			const em2: Record<number, Mark | undefined> = {};
			for (const v of moved) em2[v] = 'active';
			yield {
				state: frame(nm, em2),
				line: L.compress,
				msg: 'compress',
				vars: Object.fromEntries(moved.map((v) => [`parent[${v}]`, r])),
				args: { op, r, moved: moved.map((v) => `parent[${v}] = ${r}`).join(', ') },
			};
		}
		return r;
	}

	for (let k = 0; k < ops.length; k += 1) {
		current = k;
		const o = ops[k];
		const op = callText(o);
		const ra = yield* find(o.a, op, { [o.b]: 'candidate' });
		const keepA: Record<number, Mark | undefined> = { [ra]: 'done' };
		const rb = yield* find(o.b, op, keepA);
		if (o.kind === 'same') {
			const yes = ra === rb;
			yield {
				state: frame({ [ra]: yes ? 'done' : 'bad', [rb]: yes ? 'done' : 'bad' }),
				line: L.same,
				msg: yes ? 'sameYes' : 'sameNo',
				vars: { [`same(${o.a}, ${o.b})`]: yes ? 'true' : 'false' },
				args: { op, a: o.a, b: o.b, r: ra, ra, rb },
			};
			continue;
		}
		if (ra === rb) {
			yield { state: frame({ [ra]: 'bad', [o.a]: 'bad', [o.b]: 'bad' }), line: L.reject, msg: 'reject', args: { op, a: o.a, b: o.b, r: ra, c: components } };
			continue;
		}
		const sa = size[ra];
		const sb = size[rb];
		let root = ra;
		let child = rb;
		if (size[root] < size[child]) [root, child] = [child, root];
		parent[child] = root;
		size[root] += size[child];
		components -= 1;
		largest = Math.max(largest, size[root]);
		const nm: Record<number, Mark | undefined> = { [root]: 'done', [child]: 'active' };
		yield {
			state: frame(nm, { [child]: 'active' }),
			line: L.link,
			msg: sa === sb ? 'linkTie' : 'link',
			vars: { a: ra, b: rb, [`parent[${child}]`]: root, [`size[${root}]`]: size[root] },
			args: { op, a: o.a, b: o.b, ra, rb, sa, sb, child, root, s: size[root], c: components, big: largest },
		};
	}
	current = ops.length;
	const roots = parent.map((p, x) => (p === x ? x : -1)).filter((x) => x >= 1);
	yield { state: frame(Object.fromEntries(roots.map((x) => [x, 'done']))), msg: 'done', args: { c: components, big: largest, roots: roots.join(', ') } };
}

/** The worked example of the page (elements 1..9): two trees of size 4 joined through two deep nodes, a redundant pair, then a singleton joins the big tree. */
export const EXAMPLE: DsuInput = {
	n: 9,
	ops: [
		[1, 2],
		[3, 4],
		[1, 3],
		[5, 6],
		[7, 8],
		[5, 7],
		[4, 8],
		[6, 2],
		[9, 6],
	].map(([a, b]) => ({ kind: 'unite' as const, a, b })),
};

export function parseOps(raw: string, n: number): Op[] | null {
	const tokens = raw.split(/[\s,;]+/).filter(Boolean);
	if (tokens.length === 0 || tokens.length > 12) return null;
	const out: Op[] = [];
	for (const t of tokens) {
		const m = /^(\?)?(\d+)-(\d+)$/.exec(t);
		if (!m) return null;
		const a = Number(m[2]);
		const b = Number(m[3]);
		if (a < 1 || b < 1 || a > n || b > n) return null;
		out.push({ kind: m[1] ? 'same' : 'unite', a, b });
	}
	return out;
}

export const dsuDemo: EngineDemo<DsuInput, DsuFrame> = {
	id: 'dsu',
	code: DSU_CODE,
	messages,
	errors,
	fields: [
		{ key: 'n', label: { en: 'n', vi: 'n' }, hint: { en: '2 to 10', vi: '2 đến 10' }, size: 'narrow' },
		{
			key: 'ops',
			label: { en: 'Operations', vi: 'Thao tác' },
			hint: { en: 'u-v = unite, ?u-v = same, elements 1..n, up to 12', vi: 'u-v = unite, ?u-v = same, phần tử 1..n, tối đa 12' },
		},
	],
	example: EXAMPLE,
	random(rnd) {
		const n = randInt(rnd, 5, 9);
		const m = randInt(rnd, 5, 10);
		const ops: Op[] = [];
		for (let i = 0; i < m; i += 1) {
			const a = randInt(rnd, 1, n);
			let b = randInt(rnd, 1, n - 1);
			if (b >= a) b += 1;
			ops.push({ kind: i >= m - 2 && rnd() < 0.5 ? 'same' : 'unite', a, b });
		}
		return { n, ops };
	},
	format: (input) => ({ n: String(input.n), ops: input.ops.map(opText).join(' ') }),
	parse(raw): ParseResult<DsuInput> {
		const n = Number(raw.n?.trim());
		if (!Number.isInteger(n) || n < 2 || n > 10) return { ok: false, error: 'n' };
		const ops = parseOps(raw.ops ?? '', n);
		if (!ops) return { ok: false, error: 'ops' };
		return { ok: true, value: { n, ops } };
	},
	run: (input: DsuInput, _lang: Lang) => dsuSteps(input),
};

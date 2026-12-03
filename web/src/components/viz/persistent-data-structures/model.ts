/**
 * Model of the Persistent Data Structures page: templates/data-structures/persistent-segment-tree-point-set-sum.cpp
 * step by step on a small CSES 1737 input (an array and queries "1 k a x" set, "2 k a b" sum, "3 k" copy).
 * Every node ever created stays in the pool (ids as the template allocates them: post-order in build, bottom-up in
 * update); a version is a root id. The drawing is the pool as a DAG: originals on one row per depth, copies on a
 * half row below, so a new path and the subtrees it shares are both visible.
 */
import template from '../../../../../templates/data-structures/persistent-segment-tree-point-set-sum.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineTable, randInt, type Chip, type EngineDemo, type ParseResult } from '../kit/stepper/demo';

export const CODE = [
	extractBlock(template, 'int build(int tl, int tr'),
	extractBlock(template, 'int update(int v, int tl, int tr'),
	extractBlock(template, 'long long query(int v, int tl, int tr'),
].join('\n');
export const L = lineTable(CODE, {
	build: 'return new_node(l, r, sum[l] + sum[r]);',
	leaf: 'if (tl == tr) return new_node(0, 0, val);',
	share: 'int l = lc[v], r = rc[v];',
	copy: ['int update(int v', 'return new_node(l, r, sum[l] + sum[r]);'],
	query: 'if (l <= tl && tr <= r) return sum[v];',
});

export type Op = { t: 1; k: number; pos: number; x: number } | { t: 2; k: number; l: number; r: number } | { t: 3; k: number };
export interface PdsInput {
	/** a[1..n] (the list holds a[1], ..., a[n]). */
	a: number[];
	ops: Op[];
}

export interface GNode {
	id: number;
	label: string | number;
	x: number;
	y: number;
	sub?: string;
	mark?: Mark;
}
export interface GEdge {
	from: number;
	to: number;
	mark?: Mark;
	dashed?: boolean;
}
export interface PdsFrame {
	nodes: GNode[];
	edges: GEdge[];
	height: number;
	roots: Chip[];
	array: { title: string; values: number[]; marks: Record<number, Mark | undefined>; bracket: [number, number] | null };
	answers: Chip[];
	stats: { label: string; value: string | number; mark?: Mark }[];
	legend: { mark: Mark; label: string }[];
	result?: { answers: number[]; nodes: number; perUpdate: number[] };
}

interface PNode {
	l: number;
	r: number;
	sum: number;
	tl: number;
	tr: number;
	depth: number;
	copy: number; // 0 = created by build; g >= 1 = the g-th node created later over the same [tl, tr]
}

const T_ = {
	en: {
		arr: 'array {k} (the version in focus)',
		nodes: 'nodes',
		arrays: 'arrays',
		L: { active: 'node created now', done: 'new node of this update', candidate: 'old node on the path (only read)', visited: 'shared subtree / visited by the query', muted: 'no array reaches it any more' },
		Lq: { done: 'node whose whole sum is used' },
	},
	vi: {
		arr: 'mảng {k} (phiên bản đang xét)',
		nodes: 'số nút',
		arrays: 'số mảng',
		L: { active: 'nút vừa tạo', done: 'nút mới của lần cập nhật này', candidate: 'nút cũ trên đường đi (chỉ đọc)', visited: 'cây con dùng chung / nút truy vấn đi qua', muted: 'không mảng nào còn tới được' },
		Lq: { done: 'nút được lấy nguyên tổng' },
	},
} as const;

export const messages: Messages = {
	en: {
		build: 'Build array 1: {cnt} nodes (#1..#{cnt}), created children first; the root #{root} holds the sum {sum}. roots[1] = #{root}.',
		copy: '"3 {k}": array {m} is a copy of array {k}: roots[{m}] = roots[{k}] = #{root}. No node is created.',
		leaf: '"1 {k} {pos} {x}": the path to a[{pos}] is copied from the bottom. New leaf #{id} = {x}; the old leaf #{old} keeps {oldv} for every version that reaches it.',
		copyNode: 'New node #{id} over [{tl}, {tr}]: its child on the path is the new #{child}, the other child #{shared} is shared, not copied. sum = {sum}.',
		root: 'roots[{k}] = #{root}: array {k} now starts at the new root. {cnt} new nodes, one per node on the path; the old root #{old} is {fate}.',
		query: '"2 {k} {l} {r}": an ordinary query from roots[{k}] = #{root}. The green nodes lie inside [{l}, {r}]; their sums give {ans}.',
		done: 'Done: answers {answers}. {nodes} nodes in the pool for {arrays} arrays; every array is just a root id.',
		kept: 'still the root of array {list}',
		lost: 'reached by no array any more (its nodes stay in the pool)',
	},
	vi: {
		build: 'Dựng mảng 1: {cnt} nút (#1..#{cnt}), con được tạo trước cha; gốc #{root} giữ tổng {sum}. roots[1] = #{root}.',
		copy: '"3 {k}": mảng {m} là bản sao của mảng {k}: roots[{m}] = roots[{k}] = #{root}. Không tạo nút nào.',
		leaf: '"1 {k} {pos} {x}": đường đi tới a[{pos}] được sao chép từ dưới lên. Lá mới #{id} = {x}; lá cũ #{old} vẫn giữ {oldv} cho mọi phiên bản tới được nó.',
		copyNode: 'Nút mới #{id} trên [{tl}, {tr}]: con nằm trên đường đi là nút mới #{child}, con còn lại #{shared} được dùng chung, không sao chép. sum = {sum}.',
		root: 'roots[{k}] = #{root}: mảng {k} giờ bắt đầu từ gốc mới. {cnt} nút mới, mỗi nút trên đường đi một nút; gốc cũ #{old} {fate}.',
		query: '"2 {k} {l} {r}": truy vấn bình thường từ roots[{k}] = #{root}. Các nút xanh lá nằm trọn trong [{l}, {r}]; tổng của chúng cho {ans}.',
		done: 'Xong: đáp án {answers}. Vùng nhớ có {nodes} nút cho {arrays} mảng; mỗi mảng chỉ là một mã gốc.',
		kept: 'vẫn là gốc của mảng {list}',
		lost: 'không còn mảng nào tới được (các nút của nó vẫn nằm trong vùng nhớ)',
	},
};

export const errors: Messages = {
	en: {
		a: 'Array: 2 to 6 integers from 0 to 9.',
		ops: 'Queries: 1 to 8, separated by ";": "1 k a x" (0 ≤ x ≤ 9, at most 4 of them), "2 k a b" with a ≤ b, "3 k"; k names an existing array, positions are 1..n.',
	},
	vi: {
		a: 'Mảng: 2 đến 6 số nguyên từ 0 đến 9.',
		ops: 'Truy vấn: 1 đến 8, cách nhau bởi ";": "1 k a x" (0 ≤ x ≤ 9, tối đa 4 truy vấn loại này), "2 k a b" với a ≤ b, "3 k"; k là một mảng đã có, vị trí từ 1 đến n.',
	},
};

export function opText(o: Op): string {
	if (o.t === 1) return `1 ${o.k} ${o.pos} ${o.x}`;
	if (o.t === 2) return `2 ${o.k} ${o.l} ${o.r}`;
	return `3 ${o.k}`;
}

export function* pdsSteps(input: PdsInput, lang: Lang): Generator<Step<PdsFrame>> {
	const t = T_[lang];
	const n = input.a.length;
	const pool: PNode[] = [{ l: 0, r: 0, sum: 0, tl: 0, tr: 0, depth: 0, copy: 0 }]; // node 0 = empty
	const copies = new Map<string, number>();
	let D = 1;
	while (1 << (D - 1) < n) D += 1;
	const newNode = (l: number, r: number, sum: number, tl: number, tr: number, depth: number, isCopy: boolean) => {
		const key = `${tl},${tr}`;
		let g = 0;
		if (isCopy) {
			g = (copies.get(key) ?? 0) + 1;
			copies.set(key, g);
		}
		pool.push({ l, r, sum, tl, tr, depth, copy: g });
		return pool.length - 1;
	};
	const roots: number[] = [0];
	const answers: number[] = [];
	const perUpdate: number[] = [];

	const valuesOf = (root: number) => {
		const out = Array(n).fill(0);
		const walk = (v: number) => {
			const p = pool[v];
			if (p.tl === p.tr) out[p.tl - 1] = p.sum;
			else walk(p.l), walk(p.r);
		};
		walk(root);
		return out;
	};
	const reachable = () => {
		const seen = new Set<number>();
		const walk = (v: number) => {
			if (v === 0 || seen.has(v)) return;
			seen.add(v);
			walk(pool[v].l);
			walk(pool[v].r);
		};
		for (let k = 1; k < roots.length; k += 1) walk(roots[k]);
		return seen;
	};
	const OFF = [0, 1, -1, 2, -2, 3, -3, 4];
	const rows = 2 * D - 1;
	const legend = (q: boolean) =>
		q
			? [
					{ mark: 'visited' as Mark, label: t.L.visited },
					{ mark: 'done' as Mark, label: t.Lq.done },
					{ mark: 'muted' as Mark, label: t.L.muted },
				]
			: (['active', 'done', 'candidate', 'visited', 'muted'] as const).map((m) => ({ mark: m as Mark, label: t.L[m] }));

	const frame = (o: {
		marks?: Record<number, Mark>;
		edgeMarks?: Record<string, Mark>;
		focus: number;
		arrMarks?: Record<number, Mark | undefined>;
		bracket?: [number, number] | null;
		rootMark?: number;
		query?: boolean;
	}): PdsFrame => {
		const live = reachable();
		const nodes: GNode[] = [];
		const edges: GEdge[] = [];
		for (let v = 1; v < pool.length; v += 1) {
			const p = pool[v];
			const cx = (p.tl - 1 + p.tr) / 2 / n;
			const dx = (0.3 / n) * (OFF[p.copy] ?? p.copy);
			const row = 2 * p.depth + (p.copy ? 1 : 0);
			let mark = o.marks?.[v];
			if (!mark && !live.has(v)) mark = 'muted';
			nodes.push({ id: v, label: p.sum, x: Math.min(1, Math.max(0, cx + dx)), y: rows <= 1 ? 0.5 : row / rows, sub: `#${v}`, mark });
			if (p.tl !== p.tr)
				for (const c of [p.l, p.r]) {
					const em = o.edgeMarks?.[`${v}-${c}`] ?? (mark === 'muted' ? 'muted' : undefined);
					edges.push({ from: v, to: c, mark: em });
				}
		}
		const k = o.focus;
		return {
			nodes,
			edges,
			height: 40 + rows * 58,
			roots: roots.slice(1).map((r, i) => ({ text: `#${r}`, sub: `${i + 1}`, mark: i + 1 === o.rootMark ? 'active' : undefined })),
			array: { title: t.arr.replace('{k}', String(k)), values: valuesOf(roots[k]), marks: o.arrMarks ?? {}, bracket: o.bracket ?? null },
			answers: answers.map((x) => ({ text: String(x) })),
			stats: [
				{ label: t.nodes, value: pool.length - 1 },
				{ label: t.arrays, value: roots.length - 1 },
			],
			legend: legend(!!o.query),
		};
	};

	// build (post-order ids, as the template)
	const build = (tl: number, tr: number, depth: number): number => {
		if (tl === tr) return newNode(0, 0, input.a[tl - 1], tl, tr, depth, false);
		const tm = Math.floor((tl + tr) / 2);
		const l = build(tl, tm, depth + 1);
		const r = build(tm + 1, tr, depth + 1);
		return newNode(l, r, pool[l].sum + pool[r].sum, tl, tr, depth, false);
	};
	roots.push(build(1, n, 0));
	yield { state: frame({ focus: 1, rootMark: 1 }), line: L.build, msg: 'build', vars: { nodes: pool.length - 1 }, args: { cnt: pool.length - 1, root: roots[1], sum: pool[roots[1]].sum } };

	for (const op of input.ops) {
		if (op.t === 3) {
			roots.push(roots[op.k]);
			const m = roots.length - 1;
			yield { state: frame({ focus: m, rootMark: m }), line: undefined, msg: 'copy', args: { k: op.k, m, root: roots[op.k] } };
		} else if (op.t === 1) {
			const old = roots[op.k];
			const oldPath: number[] = [];
			const created: number[] = [];
			const edgeMarks: Record<string, Mark> = {};
			const steps: Step<PdsFrame>[] = [];
			const marksNow = (cur: number) => {
				const m: Record<number, Mark> = {};
				for (const v of oldPath) m[v] = 'candidate';
				for (const v of created) m[v] = 'done';
				m[cur] = 'active';
				for (const key of Object.keys(edgeMarks)) {
					const [, c] = key.split('-').map(Number);
					if (edgeMarks[key] === 'visited' && !m[c]) m[c] = 'visited';
				}
				return m;
			};
			const upd = (v: number, tl: number, tr: number, depth: number): number => {
				oldPath.push(v);
				if (tl === tr) {
					const id = newNode(0, 0, op.x, tl, tr, depth, true);
					created.push(id);
					steps.push({
						state: frame({ focus: op.k, marks: marksNow(id), edgeMarks: { ...edgeMarks }, arrMarks: { [op.pos - 1]: 'active' } }),
						line: L.leaf,
						msg: 'leaf',
						vars: { v, tl, tr },
						args: { k: op.k, pos: op.pos, x: op.x, id, old: v, oldv: pool[v].sum },
					});
					return id;
				}
				const tm = Math.floor((tl + tr) / 2);
				let l = pool[v].l;
				let r = pool[v].r;
				let shared: number;
				if (op.pos <= tm) {
					l = upd(l, tl, tm, depth + 1);
					shared = r;
				} else {
					r = upd(r, tm + 1, tr, depth + 1);
					shared = l;
				}
				const id = newNode(l, r, pool[l].sum + pool[r].sum, tl, tr, depth, true);
				created.push(id);
				const child = shared === l ? r : l;
				edgeMarks[`${id}-${child}`] = 'done';
				edgeMarks[`${id}-${shared}`] = 'visited';
				steps.push({
					state: frame({ focus: op.k, marks: marksNow(id), edgeMarks: { ...edgeMarks }, arrMarks: { [op.pos - 1]: 'active' } }),
					line: L.copy,
					msg: 'copyNode',
					vars: { v, tl, tr },
					args: { id, tl, tr, child, shared, sum: pool[id].sum },
				});
				return id;
			};
			// the array strip of the update steps shows the new values: set roots[k] only at the end, so draw from a temp
			const newRoot = upd(old, 1, n, 0);
			// re-render the update steps with the new array values in the strip (the version being built)
			const vals = valuesOf(newRoot);
			for (const s of steps) {
				s.state.array.values = vals;
				yield s;
			}
			roots[op.k] = newRoot;
			perUpdate.push(created.length);
			const still = roots.map((r, i) => (i > 0 && r === old ? i : 0)).filter(Boolean);
			const fate = still.length ? messages[lang].kept.replace('{list}', still.join(', ')) : messages[lang].lost;
			const m: Record<number, Mark> = {};
			for (const v of created) m[v] = 'done';
			m[newRoot] = 'active';
			yield {
				state: frame({ focus: op.k, marks: m, edgeMarks: { ...edgeMarks }, rootMark: op.k, arrMarks: { [op.pos - 1]: 'done' } }),
				line: L.copy,
				msg: 'root',
				args: { k: op.k, root: newRoot, cnt: created.length, old, fate },
			};
		} else {
			const root = roots[op.k];
			const marks: Record<number, Mark> = {};
			const em: Record<string, Mark> = {};
			const q = (v: number, tl: number, tr: number): number => {
				if (op.r < tl || tr < op.l) return 0;
				if (op.l <= tl && tr <= op.r) {
					marks[v] = 'done';
					return pool[v].sum;
				}
				marks[v] = 'visited';
				const tm = Math.floor((tl + tr) / 2);
				const p = pool[v];
				let s = 0;
				if (!(op.r < tl || tm < op.l)) (em[`${v}-${p.l}`] = 'visited'), (s += q(p.l, tl, tm));
				if (!(op.r < tm + 1 || tr < op.l)) (em[`${v}-${p.r}`] = 'visited'), (s += q(p.r, tm + 1, tr));
				return s;
			};
			const ans = q(root, 1, n);
			answers.push(ans);
			const arrMarks: Record<number, Mark> = {};
			for (let i = op.l; i <= op.r; i += 1) arrMarks[i - 1] = 'done';
			yield {
				state: frame({ focus: op.k, marks, edgeMarks: em, arrMarks, bracket: [op.l - 1, op.r - 1], rootMark: op.k, query: true }),
				line: L.query,
				msg: 'query',
				vars: { ans },
				args: { k: op.k, l: op.l, r: op.r, root, ans },
			};
		}
	}
	const last = frame({ focus: roots.length - 1 });
	last.result = { answers: [...answers], nodes: pool.length - 1, perUpdate };
	yield { state: last, line: undefined, msg: 'done', args: { answers: answers.join(' ') || '–', nodes: pool.length - 1, arrays: roots.length - 1 } };
}

/** The CSES sample: a = 2 3 1 2 5; 3 1; 2 1 1 5; 2 2 1 5; 1 2 2 5; 2 1 1 5; 2 2 1 5 (answers 13 13 13 15). */
export const EXAMPLE: PdsInput = {
	a: [2, 3, 1, 2, 5],
	ops: [
		{ t: 3, k: 1 },
		{ t: 2, k: 1, l: 1, r: 5 },
		{ t: 2, k: 2, l: 1, r: 5 },
		{ t: 1, k: 2, pos: 2, x: 5 },
		{ t: 2, k: 1, l: 1, r: 5 },
		{ t: 2, k: 2, l: 1, r: 5 },
	],
};

/** Brute force: a list of plain arrays. */
export function bruteAnswers(input: PdsInput): number[] {
	const arrays = [[...input.a]];
	const out: number[] = [];
	for (const o of input.ops) {
		if (o.t === 1) arrays[o.k - 1][o.pos - 1] = o.x;
		else if (o.t === 2) out.push(arrays[o.k - 1].slice(o.l - 1, o.r).reduce((s, x) => s + x, 0));
		else arrays.push([...arrays[o.k - 1]]);
	}
	return out;
}

export function parseInput(rawA: string, rawOps: string): PdsInput | 'a' | 'ops' {
	const at = rawA.split(/[\s,]+/).filter(Boolean);
	if (at.length < 2 || at.length > 6 || at.some((x) => !/^\d$/.test(x))) return 'a';
	const a = at.map(Number);
	const n = a.length;
	const parts = rawOps.split(/[;\n]+/).map((s) => s.trim()).filter(Boolean);
	if (parts.length < 1 || parts.length > 8) return 'ops';
	const ops: Op[] = [];
	let arrays = 1;
	let updates = 0;
	for (const p of parts) {
		const nums = p.split(/\s+/);
		if (nums.some((x) => !/^\d+$/.test(x))) return 'ops';
		const v = nums.map(Number);
		const k = v[1];
		if (!(k >= 1 && k <= arrays)) return 'ops';
		if (v[0] === 1 && v.length === 4) {
			if (v[2] < 1 || v[2] > n || v[3] > 9) return 'ops';
			updates += 1;
			if (updates > 4) return 'ops';
			ops.push({ t: 1, k, pos: v[2], x: v[3] });
		} else if (v[0] === 2 && v.length === 4) {
			if (v[2] < 1 || v[2] > v[3] || v[3] > n) return 'ops';
			ops.push({ t: 2, k, l: v[2], r: v[3] });
		} else if (v[0] === 3 && v.length === 2) {
			arrays += 1;
			ops.push({ t: 3, k });
		} else return 'ops';
	}
	return { a, ops };
}

export const pdsDemo: EngineDemo<PdsInput, PdsFrame> = {
	id: 'pst',
	code: CODE,
	messages,
	errors,
	fields: [
		{ key: 'a', label: { en: 'array a[1..n]', vi: 'mảng a[1..n]' }, hint: { en: '2 to 6 digits', vi: '2 đến 6 chữ số' } },
		{ key: 'ops', label: { en: 'queries', vi: 'truy vấn' }, hint: { en: '"1 k a x", "2 k a b", "3 k", separated by ;', vi: '"1 k a x", "2 k a b", "3 k", cách nhau bởi ;' } },
	],
	example: EXAMPLE,
	random(rnd) {
		const n = randInt(rnd, 3, 6);
		const a = Array.from({ length: n }, () => randInt(rnd, 1, 9));
		const ops: Op[] = [];
		let arrays = 1;
		let updates = 0;
		const q = randInt(rnd, 4, 7);
		for (let i = 0; i < q; i += 1) {
			const k = randInt(rnd, 1, arrays);
			const t = randInt(rnd, 1, 3);
			if (t === 1 && updates < 3) {
				updates += 1;
				ops.push({ t: 1, k, pos: randInt(rnd, 1, n), x: randInt(rnd, 0, 9) });
			} else if (t === 3 && arrays < 3) {
				arrays += 1;
				ops.push({ t: 3, k });
			} else {
				const l = randInt(rnd, 1, n);
				ops.push({ t: 2, k, l, r: randInt(rnd, l, n) });
			}
		}
		return { a, ops };
	},
	format: (input) => ({ a: input.a.join(' '), ops: input.ops.map(opText).join('; ') }),
	parse(raw): ParseResult<PdsInput> {
		const r = parseInput(raw.a ?? '', raw.ops ?? '');
		return typeof r === 'string' ? { ok: false, error: r } : { ok: true, value: r };
	},
	run: pdsSteps,
};

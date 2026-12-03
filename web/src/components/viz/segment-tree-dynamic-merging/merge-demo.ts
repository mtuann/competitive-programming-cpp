/**
 * Segment tree merging on the Dynamic Segment Tree page: runs `merge` of templates/data-structures/segment-tree-merge.cpp
 * on two count trees over [1, m] (m <= 16). Tree A is drawn; nodes of B that are moved over whole appear in it, nodes of B
 * whose place already exists in A are dropped (listed in a panel). The number above a node is its pool index.
 */
import template from '../../../../../templates/data-structures/segment-tree-merge.cpp?raw';
import { extractBlock, lineTable, parseIntList, randInt, type EngineDemo } from '../kit/stepper/demo';
import type { Lang, Messages } from '../kit/types';
import { stErrors } from '../engines/segment-tree/labels';
import { SegCanvas, type Chip, type LegendItem, type Mark, type StFrame, type StShape, type StShapeNode, type StStep } from '../engines/segment-tree/types';

export interface MergeInput {
	m: number;
	A: number[];
	B: number[];
}

export const MERGE_CODE = extractBlock(template, 'int merge(int a, int b, int tl, int tr)');
export const MERGE_LINES = lineTable(MERGE_CODE, {
	head: 'int merge(int a, int b, int tl, int tr)',
	empty: 'if (a == 0 || b == 0) return a ^ b;',
	leaf: 'cnt[a] += cnt[b];',
	left: 'L[a] = merge(L[a], L[b], tl, tm);',
	right: 'R[a] = merge(R[a], R[b], tm + 1, tr);',
	pull: 'pull(a);',
});

export const MERGE_EXAMPLE: MergeInput = { m: 8, A: [2, 5, 5], B: [5, 7] };

interface PNode {
	tl: number;
	tr: number;
	L: number;
	R: number;
	cnt: number;
}

const cseg = (l: number, r: number) => (l === r ? `[${l}]` : `[${l},${r}]`);

const T = {
	en: { treeA: 'tree A (count of each value)', treeB: 'tree B', merged: 'A after merge(A, B)', array: 'counts', stack: 'call stack', dropped: 'nodes of B dropped', active: 'being merged', moved: 'subtree of B moved over whole', kept: 'only in A: kept as is', path: 'on the call path' },
	vi: { treeA: 'cây A (số lần xuất hiện mỗi giá trị)', treeB: 'cây B', merged: 'A sau merge(A, B)', array: 'số lần', stack: 'ngăn xếp lời gọi', dropped: 'các nút của B bị bỏ', active: 'đang gộp', moved: 'cây con của B được chuyển nguyên sang', kept: 'chỉ có trong A: giữ nguyên', path: 'trên đường gọi' },
} satisfies Record<Lang, Record<string, string>>;

export function* mergeRun({ m, A, B }: MergeInput, lang: Lang): Generator<StStep> {
	const t = T[lang];
	const pool: PNode[] = [{ tl: 0, tr: 0, L: 0, R: 0, cnt: 0 }];
	const insert = (v: number, tl: number, tr: number, x: number): number => {
		if (v === 0) {
			pool.push({ tl, tr, L: 0, R: 0, cnt: 0 });
			v = pool.length - 1;
		}
		if (tl === tr) {
			pool[v].cnt += 1;
			return v;
		}
		const tm = Math.floor((tl + tr) / 2);
		if (x <= tm) pool[v].L = insert(pool[v].L, tl, tm, x);
		else pool[v].R = insert(pool[v].R, tm + 1, tr, x);
		pool[v].cnt = pool[pool[v].L].cnt + pool[pool[v].R].cnt;
		return v;
	};
	let ra = 0;
	for (const x of A) ra = insert(ra, 1, m, x);
	const nodesA = pool.length - 1;
	let rb = 0;
	for (const x of B) rb = insert(rb, 1, m, x);
	const nodesB = pool.length - 1 - nodesA;

	const shapeOf = (root: number): StShape => {
		const nodes: StShapeNode[] = [];
		const walk = (v: number, parent: number | null, depth: number) => {
			if (v === 0) return;
			const x = pool[v];
			nodes.push({
				id: v,
				l: x.tl - 1,
				r: x.tr - 1,
				cover: Array.from({ length: x.tr - x.tl + 1 }, (_, i) => x.tl - 1 + i),
				parent,
				children: [x.L, x.R].filter((c) => c !== 0),
				depth,
				leaf: x.tl === x.tr,
			});
			walk(x.L, v, depth + 1);
			walk(x.R, v, depth + 1);
		};
		walk(root, null, 0);
		nodes.sort((p, q) => p.id - q.id);
		return { layout: 'recursive', n: m, split: 'closed', base: 1, nodes, byId: new Map(nodes.map((x) => [x.id, x])), root };
	};
	const counts = (root: number) => {
		const out = Array(m).fill(0);
		const walk = (v: number) => {
			if (v === 0) return;
			if (pool[v].tl === pool[v].tr) out[pool[v].tl - 1] += pool[v].cnt;
			walk(pool[v].L);
			walk(pool[v].R);
		};
		walk(root);
		return out;
	};

	const c = new SegCanvas(shapeOf(ra), { interval: 'closed' });
	const stack: Chip[] = [];
	const dropped: Chip[] = [];
	let calls = 0;
	const legendMerge: LegendItem[] = [
		{ mark: 'active', label: t.active },
		{ mark: 'visited', label: t.path },
		{ mark: 'candidate', label: t.moved },
		{ mark: 'muted', label: t.kept },
	];
	const frame = (root: number, title: string, cur?: number, legend: LegendItem[] = legendMerge): StFrame => {
		c.shape = shapeOf(root);
		c.values = {};
		for (const x of c.shape.nodes) c.values[x.id] = pool[x.id].cnt;
		const arrayMarks: Record<number, Mark | undefined> = {};
		return c.frame({
			title,
			legend,
			array: { title: t.array, values: counts(root), marks: arrayMarks },
			pointers: cur ? { [cur]: { text: `#${cur}`, mark: 'active' } } : {},
			stack: { title: t.stack, items: stack },
			panels: [{ kind: 'chips', title: t.dropped, items: dropped.map((x) => ({ ...x })) }],
			stats: [{ label: lang === 'en' ? 'calls with two nodes' : 'lời gọi có hai nút', value: calls }],
			result: { calls, dropped: dropped.length, nodesA, nodesB, root: ra, counts: counts(ra), cnt: pool.map((x) => x.cnt) },
		});
	};

	yield { state: frame(ra, t.treeA, undefined, []), line: MERGE_LINES.head, msg: 'treeA', args: { set: A.join(', '), k: nodesA } };
	yield { state: frame(rb, t.treeB, undefined, []), line: MERGE_LINES.head, msg: 'treeB', args: { set: B.join(', '), k: nodesB } };

	const markSubtree = (v: number, mk: Mark) => {
		if (v === 0) return;
		c.mark(v, mk);
		markSubtree(pool[v].L, mk);
		markSubtree(pool[v].R, mk);
	};

	// merge(a, b) where `link` puts the result under a's parent in the drawing
	function* merge(a: number, b: number, tl: number, tr: number, link: (v: number) => void): Generator<StStep, number> {
		const seg = cseg(tl, tr);
		if (a === 0 || b === 0) {
			if (a === 0 && b === 0) {
				yield { state: frame(ra, t.merged), line: MERGE_LINES.empty, msg: 'm.none', vars: { a, b, tl, tr }, args: { seg } };
				return 0;
			}
			if (a === 0) {
				link(b); // shown now; the template links it when the call returns
				markSubtree(b, 'candidate');
				yield { state: frame(ra, t.merged, b), line: MERGE_LINES.empty, msg: 'm.takeB', vars: { a, b, tl, tr }, args: { b, seg } };
				return b;
			}
			markSubtree(a, 'muted');
			yield { state: frame(ra, t.merged, a), line: MERGE_LINES.empty, msg: 'm.keepA', vars: { a, b, tl, tr }, args: { a, seg } };
			return a;
		}
		calls += 1;
		stack.push({ text: `#${a}+#${b}`, sub: seg, mark: 'active' });
		if (tl === tr) {
			pool[a].cnt += pool[b].cnt;
			dropped.push({ text: `#${b}`, sub: seg, mark: 'bad' });
			c.mark(a, 'active');
			yield { state: frame(ra, t.merged, a), line: MERGE_LINES.leaf, msg: 'm.leaf', vars: { a, b, tl, tr }, args: { a, b, x: tl, add: pool[b].cnt, s: pool[a].cnt } };
			c.mark(a, 'visited');
			stack.pop();
			return a;
		}
		c.mark(a, 'active');
		yield { state: frame(ra, t.merged, a), line: MERGE_LINES.left, msg: 'm.both', vars: { a, b, tl, tr }, args: { a, b, seg } };
		c.mark(a, 'visited');
		stack[stack.length - 1].mark = 'candidate';
		const tm = Math.floor((tl + tr) / 2);
		const la = pool[a].L;
		const lb = pool[b].L;
		const ra_ = pool[a].R;
		const rb_ = pool[b].R;
		pool[a].L = yield* merge(la, lb, tl, tm, (v) => (pool[a].L = v));
		pool[a].R = yield* merge(ra_, rb_, tm + 1, tr, (v) => (pool[a].R = v));
		stack[stack.length - 1].mark = 'active';
		pool[a].cnt = pool[pool[a].L].cnt + pool[pool[a].R].cnt;
		dropped.push({ text: `#${b}`, sub: seg, mark: 'bad' });
		c.mark(a, 'active');
		yield { state: frame(ra, t.merged, a), line: MERGE_LINES.pull, msg: 'm.pull', vars: { a, 'cnt[a]': pool[a].cnt }, args: { a, b, seg, s: pool[a].cnt } };
		c.mark(a, 'visited');
		stack.pop();
		return a;
	}

	ra = yield* merge(ra, rb, 1, m, () => {});
	c.clearMarks();
	yield { state: frame(ra, t.merged), line: MERGE_LINES.head, msg: 'm.done', args: { calls, kept: pool.length - 1 - dropped.length, total: pool.length - 1, drop: dropped.length } };
}

export const mergeMessages: Messages = {
	en: {
		treeA: 'Tree A holds the values {set}: {k} nodes, one root-to-leaf path per distinct value, shared at the top.',
		treeB: 'Tree B holds the values {set}: {k} nodes. Both trees cover the same range, so their nodes match position by position.',
		'm.both': 'Both A (#{a}) and B (#{b}) have a node for {seg}: merge the left halves, then the right halves.',
		'm.takeB': 'A has no node for {seg} (0), B has #{b}: return #{b}, so the whole subtree of B moves into A in O(1).',
		'm.none': 'Neither tree has a node for {seg}: return 0.',
		'm.keepA': 'B has no node for {seg} (0): return #{a}, the subtree of A stays as it is.',
		'm.leaf': 'Both trees have the leaf {x}: cnt[#{a}] += {add}, now {s}. Node #{b} is dropped.',
		'm.pull': 'Back at #{a} ({seg}): cnt = {s} from its two children. Node #{b} of B is dropped.',
		'm.done': 'Merged. {calls} calls met two nodes, and each of them dropped one node of B ({drop} dropped), so the work is at most the number of nodes. {kept} of the {total} nodes remain.',
	},
	vi: {
		treeA: 'Cây A chứa các giá trị {set}: {k} nút, mỗi giá trị khác nhau là một đường từ gốc xuống lá, dùng chung phần trên.',
		treeB: 'Cây B chứa các giá trị {set}: {k} nút. Hai cây phủ cùng một đoạn nên các nút khớp nhau theo từng vị trí.',
		'm.both': 'Cả A (#{a}) và B (#{b}) đều có nút cho {seg}: gộp hai nửa trái, rồi hai nửa phải.',
		'm.takeB': 'A không có nút cho {seg} (0), B có #{b}: trả về #{b}, cả cây con của B chuyển sang A trong O(1).',
		'm.none': 'Cả hai cây đều không có nút cho {seg}: trả về 0.',
		'm.keepA': 'B không có nút cho {seg} (0): trả về #{a}, cây con của A giữ nguyên.',
		'm.leaf': 'Hai cây đều có lá {x}: cnt[#{a}] += {add}, giờ là {s}. Nút #{b} bị bỏ.',
		'm.pull': 'Quay lại #{a} ({seg}): cnt = {s} tính từ hai con. Nút #{b} của B bị bỏ.',
		'm.done': 'Đã gộp. {calls} lời gọi gặp hai nút, mỗi lời gọi như vậy bỏ đi một nút của B ({drop} nút bị bỏ), nên tổng công việc không vượt quá số nút. Còn {kept} trên {total} nút.',
	},
};

export const mergeErrors: Messages = {
	en: { ...stErrors.en, m: 'm is a whole number from 2 to 16.', set: 'Each set has 1 to 6 values in 1..m.' },
	vi: { ...stErrors.vi, m: 'm là số nguyên từ 2 đến 16.', set: 'Mỗi tập có 1 đến 6 giá trị trong 1..m.' },
};

export const mergeDemo: EngineDemo<MergeInput, StFrame> = {
	id: 'seg-merge',
	code: MERGE_CODE,
	messages: mergeMessages,
	errors: mergeErrors,
	fields: [
		{ key: 'm', label: { en: 'Values 1..m', vi: 'Giá trị 1..m' }, hint: { en: '2–16', vi: '2–16' }, size: 'narrow' },
		{ key: 'A', label: { en: 'Set A', vi: 'Tập A' }, hint: { en: '1–6 values', vi: '1–6 giá trị' } },
		{ key: 'B', label: { en: 'Set B', vi: 'Tập B' }, hint: { en: '1–6 values', vi: '1–6 giá trị' } },
	],
	example: MERGE_EXAMPLE,
	random: (rnd) => {
		const m = randInt(rnd, 6, 12);
		const pick = () => Array.from({ length: randInt(rnd, 2, 4) }, () => randInt(rnd, 1, m));
		return { m, A: pick(), B: pick() };
	},
	format: ({ m, A, B }) => ({ m: String(m), A: A.join(' '), B: B.join(' ') }),
	parse: (raw) => {
		const s = (raw.m ?? '').trim();
		if (!/^\d+$/.test(s) || Number(s) < 2 || Number(s) > 16) return { ok: false, error: 'm' };
		const m = Number(s);
		const A = parseIntList(raw.A ?? '', { min: 1, max: m, minCount: 1, maxCount: 6 });
		const B = parseIntList(raw.B ?? '', { min: 1, max: m, minCount: 1, maxCount: 6 });
		if (!A.ok || !B.ok) return { ok: false, error: 'set' };
		return { ok: true, value: { m, A: A.value, B: B.value } };
	},
	run: mergeRun,
};

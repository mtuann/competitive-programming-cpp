/**
 * Demo of the Segment Tree Beats page: range chmin + range sum on the core template
 * (templates/data-structures/segment-tree-beats-chmin-sum.cpp, 1-based, inclusive [l, r]), drawn with the
 * segment-tree engine. Each node shows `max1|max2` (max2 "–" when every value is equal), a badge `×c` when the
 * maximum occurs c ≥ 2 times; the current node's sum and fields are in the stats row.
 * Node kinds in one chmin: break (outside, or max1 ≤ x), tag (covered and max2 < x < max1: O(1)),
 * extra (covered but max2 ≥ x: push and go down), partial (not covered: push and go down).
 */
import template from '../../../../../templates/data-structures/segment-tree-beats-chmin-sum.cpp?raw';
import { extractBlock, lineTable, parseIntList, randInt, type EngineDemo } from '../kit/stepper/demo';
import type { Lang, Messages } from '../kit/types';
import { stErrors } from '../engines/segment-tree/labels';
import { SegCanvas, shapeOf, type Chip, type LegendItem, type StFrame, type StStep } from '../engines/segment-tree/types';

export type BeatsOp = { kind: 'chmin'; l: number; r: number; x: number } | { kind: 'sum'; l: number; r: number };
export interface BeatsInput {
	/** a[1..n] in order. */
	a: number[];
	ops: BeatsOp[];
}

export const BEATS_CODE = extractBlock(template, '// Only the maxima of node v change', 'long long range_max(int v');
export const BEATS_LINES = lineTable(BEATS_CODE, {
	apply: 't[v].sum -= (t[v].max1 - x) * t[v].cnt;',
	push: 'apply_chmin(2 * v, t[v].max1);',
	breakIf: 'if (r < tl || tr < l || t[v].max1 <= x) return;',
	tagIf: 'if (l <= tl && tr <= r && t[v].max2 < x) {',
	tagApply: ['if (l <= tl && tr <= r && t[v].max2 < x) {', 'apply_chmin(v, x);'],
	goDown: ['void range_chmin(int v', 'push(v);'],
	pull: ['void range_chmin(int v', 'pull(v);'],
	chminHead: 'void range_chmin(int v',
});

const NONE = -Infinity;
interface Node {
	sum: number;
	max1: number;
	max2: number;
	cnt: number;
}

/** Brute force: the array after all operations and the sum answers. */
export function bruteBeats({ a, ops }: BeatsInput): { a: number[]; answers: number[] } {
	const b = [...a];
	const answers: number[] = [];
	for (const o of ops) {
		if (o.kind === 'chmin') for (let i = o.l; i <= o.r; i += 1) b[i - 1] = Math.min(b[i - 1], o.x);
		else answers.push(b.slice(o.l - 1, o.r).reduce((s, v) => s + v, 0));
	}
	return { a: b, answers };
}

export const formatOps = (ops: BeatsOp[]) => ops.map((o) => (o.kind === 'chmin' ? `chmin ${o.l} ${o.r} ${o.x}` : `sum ${o.l} ${o.r}`)).join('; ');

export function parseOps(raw: string, n: number): BeatsOp[] | null {
	const parts = raw.split(';').map((p) => p.trim()).filter(Boolean);
	if (parts.length < 1 || parts.length > 4) return null;
	const ops: BeatsOp[] = [];
	for (const p of parts) {
		const tok = p.split(/[\s,]+/);
		const nums = tok.slice(1).map((s) => (/^-?\d+$/.test(s) ? Number(s) : NaN));
		if (nums.some((v) => Number.isNaN(v))) return null;
		const [l, r, x] = nums;
		const okRange = (len: number) => nums.length === len && l >= 1 && l <= r && r <= n;
		if (tok[0] === 'chmin' && okRange(3) && x >= 0 && x <= 99) ops.push({ kind: 'chmin', l, r, x });
		else if (tok[0] === 'sum' && okRange(2)) ops.push({ kind: 'sum', l, r });
		else return null;
	}
	return ops;
}

const cseg = (l: number, r: number) => `[${l},${r}]`;
const show2 = (v: number) => (v === NONE ? '–' : String(v));

const UI = {
	en: { tree: 'max tree: max1|max2 (×c = count of max1)', truth: 'a (true values)', stack: 'call stack', answer: 'answer', node: 'node', op: 'operation', root: 'root sum', visits: 'nodes visited' },
	vi: { tree: 'cây max: max1|max2 (×c = số lần xuất hiện của max1)', truth: 'a (giá trị thật)', stack: 'ngăn xếp lời gọi', answer: 'kết quả', node: 'nút', op: 'thao tác', root: 'tổng ở gốc', visits: 'số nút đã thăm' },
};

const LEGEND: Record<Lang, LegendItem[]> = {
	en: [
		{ mark: 'done', label: 'tag: max2 < x < max1, fixed in O(1)' },
		{ mark: 'candidate', label: 'go down: partial, or extra (max2 ≥ x)' },
		{ mark: 'muted', label: 'break: outside, or max1 ≤ x' },
		{ mark: 'visited', label: 'received the parent cap (push)' },
	],
	vi: [
		{ mark: 'done', label: 'gắn nhãn: max2 < x < max1, sửa trong O(1)' },
		{ mark: 'candidate', label: 'đi xuống: giao một phần, hoặc nút thừa (max2 ≥ x)' },
		{ mark: 'muted', label: 'dừng: nằm ngoài, hoặc max1 ≤ x' },
		{ mark: 'visited', label: 'nhận giới hạn của cha (push)' },
	],
};

export type NodeKind = 'out' | 'break' | 'tag' | 'extra' | 'partial';

export function* beatsRun({ a, ops }: BeatsInput, lang: Lang): Generator<StStep> {
	const u = UI[lang];
	const n = a.length;
	const shape = shapeOf(n, 'recursive', 'closed', 1);
	const c = new SegCanvas(shape, { title: u.tree, interval: 'closed', legend: LEGEND[lang] });
	const t: Node[] = Array.from({ length: 4 * n }, () => ({ sum: 0, max1: NONE, max2: NONE, cnt: 0 }));
	const pull = (v: number) => {
		const x = t[2 * v];
		const y = t[2 * v + 1];
		const z = t[v];
		z.sum = x.sum + y.sum;
		if (x.max1 === y.max1) (z.max1 = x.max1), (z.cnt = x.cnt + y.cnt), (z.max2 = Math.max(x.max2, y.max2));
		else if (x.max1 > y.max1) (z.max1 = x.max1), (z.cnt = x.cnt), (z.max2 = Math.max(x.max2, y.max1));
		else (z.max1 = y.max1), (z.cnt = y.cnt), (z.max2 = Math.max(x.max1, y.max2));
	};
	const build = (v: number, tl: number, tr: number) => {
		if (tl === tr) {
			t[v] = { sum: a[tl - 1], max1: a[tl - 1], max2: NONE, cnt: 1 };
			return;
		}
		const tm = Math.floor((tl + tr) / 2);
		build(2 * v, tl, tm);
		build(2 * v + 1, tm + 1, tr);
		pull(v);
	};
	build(1, 1, n);
	const applyChmin = (v: number, x: number) => {
		if (t[v].max1 <= x) return false;
		t[v].sum -= (t[v].max1 - x) * t[v].cnt;
		t[v].max1 = x;
		return true;
	};
	const truth = [...a];
	const stack: Chip[] = [];
	let op: BeatsOp | null = null;
	let acc = 0;
	let accItems: Chip[] = [];
	const answers: number[] = [];
	const kinds: { op: number; v: number; kind: NodeKind }[] = [];
	let opIndex = -1;
	const sync = () => {
		for (const x of shape.nodes) {
			const z = t[x.id];
			c.values[x.id] = x.leaf ? String(z.max1) : `${z.max1}|${show2(z.max2)}`;
			c.tags[x.id] = !x.leaf && z.cnt >= 2 ? { text: `×${z.cnt}` } : undefined;
		}
	};
	const frame = (cur?: number): StFrame => {
		sync();
		const z = cur !== undefined ? t[cur] : null;
		return c.frame({
			array: {
				title: u.truth,
				values: truth,
				marks: op ? Object.fromEntries(truth.map((_, i) => [i, i + 1 >= op!.l && i + 1 <= op!.r ? 'range' : undefined])) : {},
				bracket: op ? { from: op.l - 1, to: op.r - 1, label: cseg(op.l, op.r) } : null,
			},
			pointers: cur !== undefined ? { [cur]: { text: `v=${cur}`, mark: 'active' } } : {},
			edgeMarks: cur !== undefined && cur !== 1 ? { [cur]: 'active' } : {},
			acc: op?.kind === 'sum' ? { title: `${u.answer} = ${acc}`, items: accItems } : undefined,
			stack: { title: u.stack, items: stack },
			stats: [
				...(op ? [{ label: u.op, value: op.kind === 'chmin' ? `range_chmin(${op.l}, ${op.r}, ${op.x})` : `range_sum(${op.l}, ${op.r})` }] : []),
				...(z ? [{ label: `${u.node} ${cur}`, value: `sum ${z.sum}, max1 ${z.max1}, max2 ${show2(z.max2)}, cnt ${z.cnt}` }] : []),
				{ label: u.root, value: t[1].sum },
			],
			result: { answers: [...answers], sum: t[1].sum, kinds: kinds.map((k) => ({ ...k })) },
		});
	};

	yield { state: frame(), line: BEATS_LINES.chminHead, msg: 'start', args: { n, sum: t[1].sum, max1: t[1].max1, max2: show2(t[1].max2) } };

	function* chmin(v: number, tl: number, tr: number, l: number, r: number, x: number): Generator<StStep> {
		stack.push({ text: String(v), sub: cseg(tl, tr), mark: 'active' });
		const z = t[v];
		const args = { v, seg: cseg(tl, tr), lr: cseg(l, r), x, max1: z.max1, max2: show2(z.max2), cnt: z.cnt };
		if (r < tl || tr < l) {
			c.mark(v, 'muted');
			kinds.push({ op: opIndex, v, kind: 'out' });
			yield { state: frame(v), line: BEATS_LINES.breakIf, msg: 'out', vars: { v }, args };
			stack.pop();
			return;
		}
		if (z.max1 <= x) {
			c.mark(v, 'muted');
			kinds.push({ op: opIndex, v, kind: 'break' });
			yield { state: frame(v), line: BEATS_LINES.breakIf, msg: 'break', vars: { v, 'max1': z.max1 }, args };
			stack.pop();
			return;
		}
		const covered = l <= tl && tr <= r;
		if (covered && z.max2 < x) {
			const before = z.sum;
			applyChmin(v, x);
			c.mark(v, 'done');
			kinds.push({ op: opIndex, v, kind: 'tag' });
			yield {
				state: frame(v),
				line: BEATS_LINES.tagApply,
				msg: tl === tr ? 'tag.leaf' : 'tag',
				vars: { v, sum: t[v].sum, max1: t[v].max1 },
				args: { ...args, before, after: t[v].sum, d: args.max1 - x },
			};
			stack.pop();
			return;
		}
		const kind: NodeKind = covered ? 'extra' : 'partial';
		kinds.push({ op: opIndex, v, kind });
		c.mark(v, 'candidate');
		const pushed = [2 * v, 2 * v + 1].filter((ch) => applyChmin(ch, t[v].max1));
		for (const ch of pushed) c.mark(ch, 'visited');
		yield {
			state: frame(v),
			line: pushed.length ? BEATS_LINES.push : BEATS_LINES.goDown,
			msg: pushed.length ? `${kind}.push` : kind,
			vars: { v },
			args: { ...args, kids: pushed.join(', '), cap: t[v].max1 },
		};
		stack[stack.length - 1].mark = 'candidate';
		const tm = Math.floor((tl + tr) / 2);
		yield* chmin(2 * v, tl, tm, l, r, x);
		yield* chmin(2 * v + 1, tm + 1, tr, l, r, x);
		pull(v);
		stack[stack.length - 1].mark = 'active';
		yield { state: frame(v), line: BEATS_LINES.pull, msg: 'pull', vars: { v }, args: { ...args, sum: t[v].sum, nmax1: t[v].max1, nmax2: show2(t[v].max2), ncnt: t[v].cnt } };
		stack.pop();
	}

	function* query(v: number, tl: number, tr: number, l: number, r: number): Generator<StStep> {
		stack.push({ text: String(v), sub: cseg(tl, tr), mark: 'active' });
		const args = { v, seg: cseg(tl, tr), lr: cseg(l, r) };
		if (r < tl || tr < l) {
			c.mark(v, 'muted');
			yield { state: frame(v), msg: 'q.out', vars: { v }, args };
			stack.pop();
			return;
		}
		if (l <= tl && tr <= r) {
			acc += t[v].sum;
			accItems.push({ text: String(t[v].sum), sub: `${v}: ${cseg(tl, tr)}`, mark: 'done' });
			c.mark(v, 'done');
			yield { state: frame(v), msg: 'q.full', vars: { v, sum: t[v].sum }, args: { ...args, val: t[v].sum, acc } };
			stack.pop();
			return;
		}
		c.mark(v, 'candidate');
		const pushed = [2 * v, 2 * v + 1].filter((ch) => applyChmin(ch, t[v].max1));
		for (const ch of pushed) c.mark(ch, 'visited');
		yield { state: frame(v), msg: pushed.length ? 'q.push' : 'q.partial', vars: { v }, args: { ...args, kids: pushed.join(', '), cap: t[v].max1 } };
		stack[stack.length - 1].mark = 'candidate';
		const tm = Math.floor((tl + tr) / 2);
		yield* query(2 * v, tl, tm, l, r);
		yield* query(2 * v + 1, tm + 1, tr, l, r);
		stack.pop();
	}

	for (const o of ops) {
		op = o;
		opIndex += 1;
		c.clearMarks();
		if (o.kind === 'chmin') {
			yield { state: frame(), line: BEATS_LINES.chminHead, msg: 'chmin.start', args: { l: o.l, r: o.r, x: o.x } };
			yield* chmin(1, 1, n, o.l, o.r, o.x);
			for (let i = o.l; i <= o.r; i += 1) truth[i - 1] = Math.min(truth[i - 1], o.x);
			const mine = kinds.filter((k) => k.op === opIndex);
			const count = (k: NodeKind) => mine.filter((m) => m.kind === k).length;
			yield {
				state: frame(),
				line: BEATS_LINES.chminHead,
				msg: 'chmin.done',
				args: { l: o.l, r: o.r, x: o.x, visited: mine.length, tags: count('tag'), extra: count('extra'), stops: count('break') + count('out'), sum: t[1].sum },
			};
		} else {
			acc = 0;
			accItems = [];
			yield { state: frame(), msg: 'sum.start', args: { l: o.l, r: o.r } };
			yield* query(1, 1, n, o.l, o.r);
			answers.push(acc);
			yield { state: frame(), msg: 'sum.done', vars: { result: acc }, args: { l: o.l, r: o.r, result: acc, pieces: accItems.length } };
		}
	}
	op = null;
	c.clearMarks();
	yield { state: frame(), msg: 'end', args: { answers: answers.join(', ') || '—', sum: t[1].sum } };
}

export const beatsMessages: Messages = {
	en: {
		start: 'Built over n = {n} values. Every node keeps sum, max1 (largest value), max2 (largest value below max1) and the count of max1. The root: sum {sum}, max1 {max1}, max2 {max2}.',
		'chmin.start': 'range_chmin({l}, {r}, {x}): every a[i] with {l} ≤ i ≤ {r} becomes min(a[i], {x}). Start at the root.',
		out: 'Node {v} owns {seg}, outside {lr}: break, return.',
		break: 'Node {v} owns {seg}: its max1 = {max1} ≤ {x}, so nothing in it changes. Break, return (even if it is only partly covered).',
		tag: 'Node {v} owns {seg}, covered, and max2 = {max2} < {x} < max1 = {max1}: only the {cnt} maxima change, each by {d}. sum = {before} − {d}·{cnt} = {after}, max1 = {x}. Stop here.',
		'tag.leaf': 'Leaf {v} ({seg}) is covered and {max1} > {x}: it becomes {x}, sum {before} → {after}.',
		extra: 'Node {v} owns {seg}, covered, but max2 = {max2} ≥ {x}: more than one distinct value must change, the O(1) update would be wrong. Go down (an extra node: the potential pays for it).',
		'extra.push': 'Node {v} owns {seg}, covered, but max2 = {max2} ≥ {x}: go down (an extra node). First push: child {kids} still had a maximum above this node\'s max1 = {cap} and takes that cap.',
		partial: 'Node {v} owns {seg}, partly inside {lr}, and max1 = {max1} > {x}: go into both children.',
		'partial.push': 'Node {v} owns {seg}, partly inside {lr}: go down. First push: child {kids} still had a maximum above max1 = {cap} and takes that cap in O(1).',
		pull: 'Back at node {v}: pull from the children: sum {sum}, max1 {nmax1}, max2 {nmax2}, count {ncnt}.',
		'chmin.done': 'range_chmin({l}, {r}, {x}) done: {visited} nodes visited, {tags} fixed by a tag, {extra} extra, {stops} stopped at once. Root sum {sum}.',
		'sum.start': 'range_sum({l}, {r}): the usual range query, with push on the way down.',
		'q.out': 'Node {v} owns {seg}, outside {lr}: 0.',
		'q.full': 'Node {v} owns {seg}, inside {lr}: its sum {val} is exact (caps above it only lowered values above its max1). answer = {acc}.',
		'q.partial': 'Node {v} owns {seg}, partly inside {lr}: go into both children.',
		'q.push': 'Node {v} owns {seg}, partly inside {lr}: push first; child {kids} takes the cap {cap}.',
		'sum.done': 'range_sum({l}, {r}) = {result}, from {pieces} covered nodes.',
		end: 'All operations done. Sum answers: {answers}. The strip is the true array; root sum {sum}.',
	},
	vi: {
		start: 'Đã dựng trên n = {n} giá trị. Mỗi nút giữ sum, max1 (giá trị lớn nhất), max2 (giá trị lớn nhất nhỏ hơn max1) và số lần xuất hiện của max1. Gốc: sum {sum}, max1 {max1}, max2 {max2}.',
		'chmin.start': 'range_chmin({l}, {r}, {x}): mọi a[i] với {l} ≤ i ≤ {r} thành min(a[i], {x}). Bắt đầu từ gốc.',
		out: 'Nút {v} quản lý {seg}, nằm ngoài {lr}: dừng, quay về.',
		break: 'Nút {v} quản lý {seg}: max1 = {max1} ≤ {x}, nên không giá trị nào trong nó thay đổi. Dừng, quay về (kể cả khi nút chỉ giao một phần).',
		tag: 'Nút {v} quản lý {seg}, nằm trọn, và max2 = {max2} < {x} < max1 = {max1}: chỉ {cnt} giá trị lớn nhất thay đổi, mỗi giá trị giảm {d}. sum = {before} − {d}·{cnt} = {after}, max1 = {x}. Dừng tại đây.',
		'tag.leaf': 'Lá {v} ({seg}) nằm trọn và {max1} > {x}: nó thành {x}, sum {before} → {after}.',
		extra: 'Nút {v} quản lý {seg}, nằm trọn, nhưng max2 = {max2} ≥ {x}: hơn một giá trị khác nhau phải đổi, cập nhật O(1) sẽ sai. Đi xuống (một nút thừa: hàm thế trả chi phí cho nó).',
		'extra.push': 'Nút {v} quản lý {seg}, nằm trọn, nhưng max2 = {max2} ≥ {x}: đi xuống (một nút thừa). Trước tiên push: con {kids} vẫn còn giá trị lớn nhất vượt max1 = {cap} của nút này và nhận giới hạn đó.',
		partial: 'Nút {v} quản lý {seg}, chỉ giao một phần với {lr}, và max1 = {max1} > {x}: đi xuống cả hai con.',
		'partial.push': 'Nút {v} quản lý {seg}, chỉ giao một phần với {lr}: đi xuống. Trước tiên push: con {kids} vẫn còn giá trị lớn nhất vượt max1 = {cap} và nhận giới hạn đó trong O(1).',
		pull: 'Quay lại nút {v}: tính lại từ các con: sum {sum}, max1 {nmax1}, max2 {nmax2}, số lần {ncnt}.',
		'chmin.done': 'Xong range_chmin({l}, {r}, {x}): thăm {visited} nút, {tags} nút sửa bằng nhãn, {extra} nút thừa, {stops} nút dừng ngay. Tổng ở gốc {sum}.',
		'sum.start': 'range_sum({l}, {r}): truy vấn đoạn quen thuộc, có push trên đường đi xuống.',
		'q.out': 'Nút {v} quản lý {seg}, nằm ngoài {lr}: 0.',
		'q.full': 'Nút {v} quản lý {seg}, nằm trọn trong {lr}: tổng {val} của nó đã chính xác (giới hạn ở phía trên chỉ hạ các giá trị lớn hơn max1 của nó). kết quả = {acc}.',
		'q.partial': 'Nút {v} quản lý {seg}, chỉ giao một phần với {lr}: đi xuống cả hai con.',
		'q.push': 'Nút {v} quản lý {seg}, chỉ giao một phần với {lr}: push trước; con {kids} nhận giới hạn {cap}.',
		'sum.done': 'range_sum({l}, {r}) = {result}, ghép từ {pieces} nút nằm trọn.',
		end: 'Xong mọi thao tác. Kết quả các truy vấn tổng: {answers}. Dải bên dưới là mảng thật; tổng ở gốc {sum}.',
	},
};

export const beatsDemo: EngineDemo<BeatsInput, StFrame> = {
	id: 'beats',
	code: BEATS_CODE,
	messages: beatsMessages,
	errors: stErrors,
	fields: [
		{ key: 'a', label: { en: 'Array a', vi: 'Mảng a' }, hint: { en: '2–12 integers in 0..99', vi: '2–12 số nguyên trong 0..99' } },
		{ key: 'ops', label: { en: 'Operations', vi: 'Thao tác' }, hint: { en: '"chmin l r x; sum l r", 1–4', vi: '"chmin l r x; sum l r", 1–4' } },
	],
	example: {
		a: [4, 9, 2, 7, 5, 8, 1, 6],
		ops: [
			{ kind: 'chmin', l: 1, r: 8, x: 6 },
			{ kind: 'chmin', l: 2, r: 5, x: 3 },
			{ kind: 'sum', l: 1, r: 4 },
		],
	},
	random: (rnd) => {
		const n = randInt(rnd, 6, 10);
		const a = Array.from({ length: n }, () => randInt(rnd, 0, 9));
		const ops: BeatsOp[] = [];
		for (let i = 0; i < 3; i += 1) {
			const l = randInt(rnd, 1, n - 1);
			const r = randInt(rnd, l + 1, n);
			ops.push(i === 2 ? { kind: 'sum', l, r } : { kind: 'chmin', l, r, x: randInt(rnd, 1, 7) });
		}
		return { a, ops };
	},
	format: ({ a, ops }) => ({ a: a.join(' '), ops: formatOps(ops) }),
	parse: (raw) => {
		const a = parseIntList(raw.a ?? '', { min: 0, max: 99, minCount: 2, maxCount: 12 });
		if (!a.ok) return a;
		const ops = parseOps(raw.ops ?? '', a.value.length);
		return ops ? { ok: true, value: { a: a.value, ops } } : { ok: false, error: 'ops' };
	},
	run: beatsRun,
};

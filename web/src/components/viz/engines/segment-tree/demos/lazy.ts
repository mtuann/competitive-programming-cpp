/**
 * Demo: lazy propagation, range add + range sum (templates/data-structures/segment-tree-lazy-range-add-sum.cpp,
 * 1-based, inclusive [l, r]). Tags are drawn on inner nodes only: the template also writes lazy[] on leaves,
 * but push() is never called on a leaf (a partly covered node always has two children).
 */
import { lineTable, type EngineDemo } from '../../../kit/stepper/demo';
import type { Lang, Messages } from '../../../kit/types';
import { stErrors, stLabels } from '../labels';
import { SegCanvas, type Chip, type Mark, type StFrame, type StStep } from '../types';
import { ARRAY_HINT, cseg, lazyCode, legendOf, parseArray, randomArray, randomRange1, recShape } from './common';

/** 1-based inclusive ranges [l, r]. */
export type LazyOp = { kind: 'add'; l: number; r: number; x: number } | { kind: 'sum'; l: number; r: number };
export interface LazyInput {
	/** a[1..n] in order. */
	a: number[];
	ops: LazyOp[];
}

export const LAZY_CODE = lazyCode();
export const LAZY_LINES = lineTable(LAZY_CODE, {
	pushBody: 'apply(2 * v, tl, tm, lazy[v]);',
	addOut: ['void range_add(int v', 'return;'],
	addFull: 'apply(v, tl, tr, x);',
	addPush: ['void range_add(int v', 'push(v, tl, tr);'],
	addPull: ['void range_add(int v', 't[v] = t[2 * v] + t[2 * v + 1];'],
	sumHead: 'long long range_sum(int v',
	sumOut: 'return 0;',
	sumFull: 'return t[v];',
	sumPush: ['long long range_sum(int v', 'push(v, tl, tr);'],
	sumCombine: 'return range_sum(2 * v',
	addHead: 'void range_add(int v',
});

/** Brute force: answers of the sum operations, in order. */
export function bruteLazy({ a, ops }: LazyInput): number[] {
	const b = [...a];
	const out: number[] = [];
	for (const op of ops) {
		if (op.kind === 'add') for (let i = op.l; i <= op.r; i += 1) b[i - 1] += op.x;
		else out.push(b.slice(op.l - 1, op.r).reduce((s, v) => s + v, 0));
	}
	return out;
}

const signed = (x: number) => (x >= 0 ? `+${x}` : String(x));
export const formatOps = (ops: LazyOp[]) => ops.map((o) => (o.kind === 'add' ? `add ${o.l} ${o.r} ${o.x}` : `sum ${o.l} ${o.r}`)).join('; ');

export function parseOps(raw: string, n: number): LazyOp[] | null {
	const parts = raw.split(';').map((p) => p.trim()).filter(Boolean);
	if (parts.length < 1 || parts.length > 3) return null;
	const ops: LazyOp[] = [];
	for (const p of parts) {
		const tok = p.split(/[\s,]+/);
		const nums = tok.slice(1).map((s) => (/^-?\d+$/.test(s) ? Number(s) : NaN));
		if (nums.some((v) => Number.isNaN(v))) return null;
		const [l, r, x] = nums;
		const okRange = (len: number) => nums.length === len && l >= 1 && l <= r && r <= n;
		if (tok[0] === 'add' && okRange(3) && x >= -9 && x <= 9) ops.push({ kind: 'add', l, r, x });
		else if (tok[0] === 'sum' && okRange(2)) ops.push({ kind: 'sum', l, r });
		else return null;
	}
	return ops;
}

export function* lazyRun({ a, ops }: LazyInput, lang: Lang): Generator<StStep> {
	const t = stLabels[lang];
	const n = a.length;
	const shape = recShape(n);
	const c = new SegCanvas(shape, {
		title: t.lazyTree,
		interval: 'closed',
		legend: legendOf(lang, [
			['candidate', 'partial'],
			['visited', 'pushed'],
			['done', 'used'],
			['muted', 'pruned'],
		]),
	});
	const sum: number[] = Array(4 * n).fill(0);
	const lazy: number[] = Array(4 * n).fill(0);
	const truth = [...a];
	const build = (v: number, tl: number, tr: number): number => {
		if (tl === tr) return (sum[v] = a[tl - 1]);
		const tm = Math.floor((tl + tr) / 2);
		return (sum[v] = build(2 * v, tl, tm) + build(2 * v + 1, tm + 1, tr));
	};
	build(1, 1, n);
	const tagMarks: Record<number, Mark | undefined> = {};
	const sync = () => {
		for (const x of shape.nodes) {
			c.values[x.id] = sum[x.id];
			c.tags[x.id] = !x.leaf && lazy[x.id] !== 0 ? { text: signed(lazy[x.id]), mark: tagMarks[x.id] } : undefined;
		}
	};
	const stack: Chip[] = [];
	let acc = 0;
	let accItems: Chip[] = [];
	const answers: number[] = [];
	let op: LazyOp | null = null;
	const frame = (cur?: number): StFrame => {
		sync();
		return c.frame({
			array: {
				title: t.truth,
				values: truth,
				marks: op ? Object.fromEntries(truth.map((_, i) => [i, i + 1 >= op!.l && i + 1 <= op!.r ? 'range' : undefined])) : {},
				bracket: op ? { from: op.l - 1, to: op.r - 1, label: cseg(op.l, op.r) } : null,
			},
			pointers: cur !== undefined ? { [cur]: { text: `v=${cur}`, mark: 'active' } } : {},
			edgeMarks: cur !== undefined && cur !== 1 ? { [cur]: 'active' } : {},
			acc: op?.kind === 'sum' ? { title: `${t.answer} = ${acc}`, items: accItems } : undefined,
			stack: { title: t.stack, items: stack },
			stats: op ? [{ label: lang === 'en' ? 'operation' : 'thao tác', value: op.kind === 'add' ? `range_add(${op.l}, ${op.r}, ${op.x})` : `range_sum(${op.l}, ${op.r})` }] : [],
			result: { answers: [...answers] },
		});
	};
	const clear = () => {
		c.clearMarks();
		for (const k of Object.keys(tagMarks)) delete tagMarks[Number(k)];
	};

	yield { state: frame(), line: LAZY_LINES.addHead, msg: 'start', args: { n } };

	/** push(v): returns the tag that moved (0 when nothing to do). */
	const push = (v: number, tl: number, tr: number) => {
		if (lazy[v] === 0) return 0;
		const tm = Math.floor((tl + tr) / 2);
		const tag = lazy[v];
		sum[2 * v] += tag * (tm - tl + 1);
		lazy[2 * v] += tag;
		sum[2 * v + 1] += tag * (tr - tm);
		lazy[2 * v + 1] += tag;
		lazy[v] = 0;
		for (const ch of [2 * v, 2 * v + 1]) {
			c.mark(ch, 'visited');
			tagMarks[ch] = 'visited';
		}
		return tag;
	};

	function* add(v: number, tl: number, tr: number, l: number, r: number, x: number): Generator<StStep> {
		stack.push({ text: String(v), sub: cseg(tl, tr), mark: 'active' });
		const args = { v, seg: cseg(tl, tr), lr: cseg(l, r), x: signed(x) };
		if (r < tl || tr < l) {
			c.mark(v, 'muted');
			yield { state: frame(v), line: LAZY_LINES.addOut, msg: 'out', vars: { v, tl, tr }, args };
			stack.pop();
			return;
		}
		if (l <= tl && tr <= r) {
			const before = sum[v];
			sum[v] += x * (tr - tl + 1);
			lazy[v] += x;
			c.mark(v, 'done');
			tagMarks[v] = 'done';
			const leaf = tl === tr;
			yield {
				state: frame(v),
				line: LAZY_LINES.addFull,
				msg: leaf ? 'add.leaf' : 'add.full',
				vars: { v, tl, tr, 't[v]': sum[v], 'lazy[v]': lazy[v] },
				args: { ...args, xn: x < 0 ? `(${x})` : x, before, len: tr - tl + 1, after: sum[v], tag: signed(lazy[v]) },
			};
			stack.pop();
			return;
		}
		c.mark(v, 'candidate');
		const tag = push(v, tl, tr);
		yield {
			state: frame(v),
			line: tag ? LAZY_LINES.pushBody : LAZY_LINES.addPush,
			msg: tag ? 'partial.push' : 'partial',
			vars: { v, tl, tr },
			args: { ...args, tag: signed(tag), left: 2 * v, right: 2 * v + 1 },
		};
		stack[stack.length - 1].mark = 'candidate';
		const tm = Math.floor((tl + tr) / 2);
		yield* add(2 * v, tl, tm, l, r, x);
		yield* add(2 * v + 1, tm + 1, tr, l, r, x);
		sum[v] = sum[2 * v] + sum[2 * v + 1];
		stack[stack.length - 1].mark = 'active';
		yield { state: frame(v), line: LAZY_LINES.addPull, msg: 'pull', vars: { v, 't[v]': sum[v] }, args: { ...args, a: sum[2 * v], b: sum[2 * v + 1], s: sum[v] } };
		stack.pop();
	}

	function* query(v: number, tl: number, tr: number, l: number, r: number): Generator<StStep> {
		stack.push({ text: String(v), sub: cseg(tl, tr), mark: 'active' });
		const args = { v, seg: cseg(tl, tr), lr: cseg(l, r) };
		if (r < tl || tr < l) {
			c.mark(v, 'muted');
			yield { state: frame(v), line: LAZY_LINES.sumOut, msg: 'out', vars: { v, tl, tr }, args };
			stack.pop();
			return;
		}
		if (l <= tl && tr <= r) {
			acc += sum[v];
			accItems.push({ text: String(sum[v]), sub: `${v}: ${cseg(tl, tr)}`, mark: 'done' });
			c.mark(v, 'done');
			yield { state: frame(v), line: LAZY_LINES.sumFull, msg: 'sum.full', vars: { v, tl, tr, 't[v]': sum[v] }, args: { ...args, val: sum[v], acc } };
			stack.pop();
			return;
		}
		c.mark(v, 'candidate');
		const tag = push(v, tl, tr);
		yield {
			state: frame(v),
			line: tag ? LAZY_LINES.pushBody : LAZY_LINES.sumPush,
			msg: tag ? 'partial.push' : 'partial',
			vars: { v, tl, tr },
			args: { ...args, tag: signed(tag), left: 2 * v, right: 2 * v + 1 },
		};
		stack[stack.length - 1].mark = 'candidate';
		const tm = Math.floor((tl + tr) / 2);
		yield* query(2 * v, tl, tm, l, r);
		yield* query(2 * v + 1, tm + 1, tr, l, r);
		stack.pop();
	}

	for (const o of ops) {
		op = o;
		clear();
		if (o.kind === 'add') {
			yield { state: frame(), line: LAZY_LINES.addHead, msg: 'add.start', args: { l: o.l, r: o.r, x: signed(o.x) } };
			yield* add(1, 1, n, o.l, o.r, o.x);
			for (let i = o.l; i <= o.r; i += 1) truth[i - 1] += o.x;
			const tags = shape.nodes.filter((x) => !x.leaf && lazy[x.id] !== 0).length;
			yield { state: frame(), line: LAZY_LINES.addHead, msg: 'add.done', args: { l: o.l, r: o.r, x: signed(o.x), tags } };
		} else {
			acc = 0;
			accItems = [];
			yield { state: frame(), line: LAZY_LINES.sumHead, msg: 'sum.start', args: { l: o.l, r: o.r } };
			yield* query(1, 1, n, o.l, o.r);
			answers.push(acc);
			yield { state: frame(), line: LAZY_LINES.sumCombine, msg: 'sum.done', vars: { result: acc }, args: { l: o.l, r: o.r, result: acc, pieces: accItems.length } };
		}
	}
	op = null;
	clear();
	yield { state: frame(), msg: 'end', args: { answers: answers.join(', ') || '—' } };
}

export const lazyMessages: Messages = {
	en: {
		start: 'A sum tree over n = {n} values with a lazy[] tag per node. A tag like "+3" means: this node is already correct, but its children still owe +3 per element.',
		'add.start': 'range_add({l}, {r}, {x}): add {x} to every a[i] with {l} ≤ i ≤ {r}. Start at the root.',
		out: 'Node {v} owns {seg}, outside {lr}: nothing to do here, return.',
		'add.full': 'Node {v} owns {seg}, fully inside {lr}: fix it in O(1), t[v] = {before} + {xn}·{len} = {after}, and leave the tag {tag} for its children. Do not go deeper.',
		'add.leaf': 'Leaf {v} ({seg}) is inside {lr}: t[{v}] = {before} {x} = {after}.',
		partial: 'Node {v} owns {seg}, partly inside {lr}: go into both children. It carries no tag, so push() has nothing to do.',
		'partial.push': 'Node {v} owns {seg}, partly inside {lr}, and still carries {tag}: push it first. Children {left} and {right} take {tag} (their sums grow, they keep the tag) and node {v} drops it.',
		pull: 'Back at node {v}: t[{v}] = {a} + {b} = {s}, so the parent stays correct after its children changed.',
		'add.done': 'range_add({l}, {r}, {x}) done. Inner nodes holding a tag instead of updating their whole subtree: {tags}. The leaf values under a tag are stale; the strip shows the true array.',
		'sum.start': 'range_sum({l}, {r}): sum of a[i] for {l} ≤ i ≤ {r}, starting with answer = 0.',
		'sum.full': 'Node {v} owns {seg}, fully inside {lr}: its sum {val} is correct even if it carries a tag. Take it: answer = {acc}.',
		'sum.done': 'range_sum({l}, {r}) = {result}, from {pieces} fully covered nodes. Tags were pushed only where the query had to look inside a node.',
		end: 'All operations done. Sum answers: {answers}, equal to the true array (strip) although many leaves were never updated.',
	},
	vi: {
		start: 'Cây tổng trên n = {n} giá trị, mỗi nút có một nhãn chờ lazy[]. Nhãn như "+3" nghĩa là: bản thân nút đã đúng, nhưng các con vẫn còn nợ +3 cho mỗi phần tử.',
		'add.start': 'range_add({l}, {r}, {x}): cộng {x} vào mọi a[i] với {l} ≤ i ≤ {r}. Bắt đầu từ gốc.',
		out: 'Nút {v} quản lý {seg}, nằm ngoài {lr}: không cần làm gì, quay về.',
		'add.full': 'Nút {v} quản lý {seg}, nằm trọn trong {lr}: sửa ngay trong O(1), t[v] = {before} + {xn}·{len} = {after}, và để lại nhãn {tag} cho các con. Không đi sâu hơn.',
		'add.leaf': 'Lá {v} ({seg}) nằm trong {lr}: t[{v}] = {before} {x} = {after}.',
		partial: 'Nút {v} quản lý {seg}, chỉ giao một phần với {lr}: đi xuống cả hai con. Nút không có nhãn, push() không phải làm gì.',
		'partial.push': 'Nút {v} quản lý {seg}, chỉ giao một phần với {lr}, và còn nhãn {tag}: phải đẩy xuống trước. Hai con {left} và {right} nhận {tag} (tổng của chúng tăng, chúng giữ nhãn) và nút {v} xóa nhãn.',
		pull: 'Quay lại nút {v}: t[{v}] = {a} + {b} = {s}, để nút cha vẫn đúng sau khi các con thay đổi.',
		'add.done': 'Xong range_add({l}, {r}, {x}). Số nút trong đang giữ nhãn chờ thay vì cập nhật cả cây con: {tags}. Giá trị lá nằm dưới nhãn đã cũ; dải bên dưới là mảng thật.',
		'sum.start': 'range_sum({l}, {r}): tổng a[i] với {l} ≤ i ≤ {r}, bắt đầu với kết quả = 0.',
		'sum.full': 'Nút {v} quản lý {seg}, nằm trọn trong {lr}: tổng {val} của nó đã đúng kể cả khi đang có nhãn. Lấy luôn: kết quả = {acc}.',
		'sum.done': 'range_sum({l}, {r}) = {result}, ghép từ {pieces} nút nằm trọn. Nhãn chỉ bị đẩy xuống ở những nút mà truy vấn phải nhìn vào bên trong.',
		end: 'Xong mọi thao tác. Kết quả các truy vấn tổng: {answers}, khớp với mảng thật (dải bên dưới) dù nhiều lá chưa bao giờ được cập nhật.',
	},
};

export const lazyDemo: EngineDemo<LazyInput, StFrame> = {
	id: 'st-lazy',
	code: LAZY_CODE,
	messages: lazyMessages,
	errors: stErrors,
	fields: [
		{ key: 'a', label: { en: 'Array a', vi: 'Mảng a' }, hint: ARRAY_HINT },
		{ key: 'ops', label: { en: 'Operations', vi: 'Thao tác' }, hint: { en: '"add l r x; sum l r", 1–3', vi: '"add l r x; sum l r", 1–3' } },
	],
	example: { a: [5, 3, 7, 2, 6, 1, 4, 8], ops: [{ kind: 'add', l: 1, r: 8, x: 2 }, { kind: 'add', l: 3, r: 6, x: 1 }, { kind: 'sum', l: 4, r: 7 }] },
	random: (rnd) => {
		const a = randomArray(rnd, 6, 10);
		const ops: LazyOp[] = [];
		const k = 2 + Math.floor(rnd() * 2);
		for (let i = 0; i < k; i += 1) {
			const [l, r] = randomRange1(rnd, a.length);
			ops.push(i === k - 1 ? { kind: 'sum', l, r } : { kind: 'add', l, r, x: 1 + Math.floor(rnd() * 5) });
		}
		return { a, ops };
	},
	format: ({ a, ops }) => ({ a: a.join(' '), ops: formatOps(ops) }),
	parse: (raw) => {
		const a = parseArray(raw.a);
		if (!a.ok) return a;
		const ops = parseOps(raw.ops ?? '', a.value.length);
		return ops ? { ok: true, value: { a: a.value, ops } } : { ok: false, error: 'ops' };
	},
	run: lazyRun,
};

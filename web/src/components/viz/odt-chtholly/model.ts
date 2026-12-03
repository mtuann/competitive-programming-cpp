/**
 * Model of the ODT / Chtholly page: templates/data-structures/odt-interval-set.cpp step by step. The array is kept as a
 * sorted set of maximal-by-construction intervals [l, r] with one value each; every operation first splits at r + 1 and
 * at l (so [l, r] is a union of whole intervals), then walks only those intervals. Positions are 1-based, as in the
 * template and in CF 896C.
 */
import template from '../../../../../templates/data-structures/odt-interval-set.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineTable, randInt, type Chip, type EngineDemo, type ParseResult } from '../kit/stepper/demo';

export const CODE = [
	extractBlock(template, 'set<Node>::iterator split(int pos) {'),
	extractBlock(template, 'void assign_range(int l, int r'),
	extractBlock(template, 'void add_range(int l, int r'),
	extractBlock(template, 'long long kth_smallest(int l, int r'),
	extractBlock(template, 'long long range_pow_sum(int l, int r'),
].join('\n');
export const L = lineTable(CODE, {
	splitFound: 'if (it->l == pos) {',
	splitCut: 'segments.insert({l, pos - 1, v});',
	splitEnd: 'if (pos > n) {',
	assignSplit: ['void assign_range', 'auto itr = split(r + 1);'],
	assignErase: 'segments.erase(itl, itr);',
	assignInsert: 'segments.insert({l, r, value});',
	addSplit: ['void add_range', 'auto itr = split(r + 1);'],
	addLoop: 'it->v += delta;',
	kthSplit: ['long long kth_smallest', 'auto itr = split(r + 1);'],
	kthSort: 'sort(pieces.begin(), pieces.end());',
	kthRet: ['sort(pieces.begin()', 'return value;'],
	powSplit: ['long long range_pow_sum', 'auto itr = split(r + 1);'],
	powLoop: ['long long range_pow_sum', 'answer += contribution;'],
});

export type Op = { t: 1 | 2 | 3 | 4; l: number; r: number; x: number; y?: number };
export interface OdtInput {
	a: number[];
	ops: Op[];
}
interface Seg {
	l: number;
	r: number;
	v: number;
}

export interface OdtFrame {
	a: number[];
	marks: Record<number, Mark | undefined>;
	brackets: { from: number; to: number; label: string; mark?: Mark }[];
	segs: Chip[];
	stats: { label: string; value: string | number; mark?: Mark }[];
	legend: { mark: Mark; label: string }[];
	result?: { answers: number[]; counts: number[]; touched: number[] };
}

const T_ = {
	en: { S: 'intervals', touched: 'touched so far', L: { active: 'intervals of [l, r]', candidate: 'just split', done: 'new interval' } },
	vi: { S: 'số đoạn', touched: 'đã duyệt (cộng dồn)', L: { active: 'các đoạn của [l, r]', candidate: 'vừa tách', done: 'đoạn mới' } },
} as const;

export const messages: Messages = {
	en: {
		build: 'Start: one interval per element, {S} intervals. Each interval [l, r] stores one value v for all of a[l..r].',
		op: 'Operation "{op}": {what}',
		w1: 'add {x} to a[{l}..{r}].',
		w2: 'assign {x} to a[{l}..{r}].',
		w3: 'the {x}-th smallest of a[{l}..{r}].',
		w4: 'the sum of a[i]^{x} mod {y} over a[{l}..{r}].',
		splitCut: 'split({p}): the interval [{l}, {r}] (value {v}) contains {p}, so it becomes [{l}, {p1}] and [{p}, {r}].',
		splitFound: 'split({p}): an interval already starts at {p}; nothing to cut.',
		splitEnd: 'split({p}): {p} = n + 1, past the end; nothing to cut.',
		cover: 'Now [{l}, {r}] is exactly {k} whole interval(s): {list}. split(r + 1) came first, so the iterator of split(l) stays valid.',
		assign: 'Assign: erase those {k} interval(s) and insert one interval [{l}, {r}] = {x}. {S} intervals now.',
		add: 'Add: {x} to the value of each of the {k} interval(s); no interval is merged. {S} intervals now.',
		kth: 'k-th smallest: collect (value, length) of the {k} piece(s), sort by value: {pieces}. Walk until the lengths reach {x}: the answer is {ans}.',
		pow: 'Power sum: Σ length · v^{x} mod {y} over the {k} piece(s) = {ans}.',
		done: 'Done. Answers: {ans}. Intervals after each operation: {counts}.',
	},
	vi: {
		build: 'Bắt đầu: mỗi phần tử một đoạn, {S} đoạn. Mỗi đoạn [l, r] lưu một giá trị v chung cho cả a[l..r].',
		op: 'Thao tác "{op}": {what}',
		w1: 'cộng {x} vào a[{l}..{r}].',
		w2: 'gán {x} cho a[{l}..{r}].',
		w3: 'phần tử nhỏ thứ {x} của a[{l}..{r}].',
		w4: 'tổng a[i]^{x} mod {y} trên a[{l}..{r}].',
		splitCut: 'split({p}): đoạn [{l}, {r}] (giá trị {v}) chứa {p}, nên nó thành [{l}, {p1}] và [{p}, {r}].',
		splitFound: 'split({p}): đã có một đoạn bắt đầu tại {p}; không cần cắt.',
		splitEnd: 'split({p}): {p} = n + 1, vượt quá cuối mảng; không cần cắt.',
		cover: 'Giờ [{l}, {r}] đúng bằng {k} đoạn nguyên vẹn: {list}. split(r + 1) chạy trước, nên iterator của split(l) vẫn hợp lệ.',
		assign: 'Gán: xóa {k} đoạn đó và chèn một đoạn [{l}, {r}] = {x}. Giờ có {S} đoạn.',
		add: 'Cộng: thêm {x} vào giá trị của từng đoạn trong {k} đoạn; không đoạn nào được gộp. Giờ có {S} đoạn.',
		kth: 'Phần tử thứ k: lấy (giá trị, độ dài) của {k} mảnh, sắp theo giá trị: {pieces}. Đi tới khi tổng độ dài đạt {x}: đáp án là {ans}.',
		pow: 'Tổng lũy thừa: Σ độ dài · v^{x} mod {y} trên {k} mảnh = {ans}.',
		done: 'Xong. Các đáp án: {ans}. Số đoạn sau mỗi thao tác: {counts}.',
	},
};

export const errors: Messages = {
	en: {
		a: 'Array: 1 to 12 integers from 1 to 99.',
		ops: 'Operations: 1 to 10, separated by ";": "1 l r x" (add), "2 l r x" (assign), "3 l r k" (k-th smallest, 1 ≤ k ≤ r − l + 1) or "4 l r x y" (power sum mod y); 1 ≤ l ≤ r ≤ n, 1 ≤ x, y ≤ 99.',
	},
	vi: {
		a: 'Mảng: 1 đến 12 số nguyên từ 1 đến 99.',
		ops: 'Thao tác: 1 đến 10, cách nhau bởi ";": "1 l r x" (cộng), "2 l r x" (gán), "3 l r k" (phần tử thứ k, 1 ≤ k ≤ r − l + 1) hoặc "4 l r x y" (tổng lũy thừa mod y); 1 ≤ l ≤ r ≤ n, 1 ≤ x, y ≤ 99.',
	},
};

const powMod = (b: number, e: number, m: number) => {
	let r = 1n % BigInt(m);
	let bb = BigInt(b) % BigInt(m);
	let ee = e;
	const M = BigInt(m);
	while (ee > 0) {
		if (ee & 1) r = (r * bb) % M;
		bb = (bb * bb) % M;
		ee >>= 1;
	}
	return r;
};

export const opText = (o: Op) => `${o.t} ${o.l} ${o.r} ${o.x}${o.t === 4 ? ` ${o.y}` : ''}`;

export function bruteAnswers(input: OdtInput): number[] {
	const a = [0, ...input.a];
	const out: number[] = [];
	for (const o of input.ops) {
		if (o.t === 1) for (let i = o.l; i <= o.r; i += 1) a[i] += o.x;
		else if (o.t === 2) for (let i = o.l; i <= o.r; i += 1) a[i] = o.x;
		else if (o.t === 3) out.push(a.slice(o.l, o.r + 1).sort((p, q) => p - q)[o.x - 1]);
		else {
			let s = 0n;
			for (let i = o.l; i <= o.r; i += 1) s = (s + powMod(a[i], o.x, o.y!)) % BigInt(o.y!);
			out.push(Number(s));
		}
	}
	return out;
}

export function* odtSteps(input: OdtInput, lang: Lang): Generator<Step<OdtFrame>> {
	const t = T_[lang];
	const M = messages[lang];
	const n = input.a.length;
	let segs: Seg[] = input.a.map((v, i) => ({ l: i + 1, r: i + 1, v }));
	const answers: number[] = [];
	const counts: number[] = [];
	const touchedAll: number[] = [];
	let touched = 0;

	const frame = (active = new Set<number>(), fresh = new Set<number>(), made = new Set<number>()): OdtFrame => {
		const a: number[] = [];
		for (const s of segs) for (let i = s.l; i <= s.r; i += 1) a.push(s.v);
		const markOf = (s: Seg): Mark | undefined => (made.has(s.l) ? 'done' : active.has(s.l) ? 'active' : fresh.has(s.l) ? 'candidate' : undefined);
		const marks: Record<number, Mark | undefined> = {};
		for (const s of segs) for (let i = s.l; i <= s.r; i += 1) marks[i - 1] = markOf(s);
		return {
			a,
			marks,
			brackets: segs.map((s) => ({ from: s.l - 1, to: s.r - 1, label: String(s.v), mark: markOf(s) })),
			segs: segs.map((s) => ({ text: `[${s.l}, ${s.r}]`, sub: `v = ${s.v}`, mark: markOf(s) })),
			stats: [
				{ label: 'n', value: n },
				{ label: t.S, value: segs.length, mark: 'active' },
				{ label: t.touched, value: touched },
			],
			legend: [
				{ mark: 'active', label: t.L.active },
				{ mark: 'candidate', label: t.L.candidate },
				{ mark: 'done', label: t.L.done },
			],
		};
	};

	function* split(p: number, splitLine: number): Generator<Step<OdtFrame>> {
		if (p > n) {
			yield { state: frame(), line: L.splitEnd, msg: 'splitEnd', args: { p } };
			return;
		}
		const k = segs.findIndex((s) => s.l <= p && p <= s.r);
		const s = segs[k];
		if (s.l === p) {
			yield { state: frame(new Set(), new Set([p])), line: L.splitFound, msg: 'splitFound', args: { p } };
			return;
		}
		segs.splice(k, 1, { l: s.l, r: p - 1, v: s.v }, { l: p, r: s.r, v: s.v });
		void splitLine;
		yield { state: frame(new Set(), new Set([s.l, p])), line: L.splitCut, msg: 'splitCut', args: { p, l: s.l, r: s.r, v: s.v, p1: p - 1 } };
	}

	yield { state: frame(), msg: 'build', args: { S: segs.length } };
	for (const o of input.ops) {
		const lines = { 1: L.addSplit, 2: L.assignSplit, 3: L.kthSplit, 4: L.powSplit } as const;
		const what = M[`w${o.t}`].replace('{x}', String(o.x)).replace('{l}', String(o.l)).replace('{r}', String(o.r)).replace('{y}', String(o.y ?? ''));
		yield { state: frame(), line: lines[o.t], msg: 'op', args: { op: opText(o), what } };
		yield* split(o.r + 1, lines[o.t]);
		yield* split(o.l, lines[o.t]);
		const inside = segs.filter((s) => s.l >= o.l && s.r <= o.r);
		const ids = new Set(inside.map((s) => s.l));
		touched += inside.length;
		const k = inside.length;
		yield {
			state: frame(ids),
			line: lines[o.t],
			msg: 'cover',
			args: { l: o.l, r: o.r, k, list: inside.map((s) => `[${s.l}, ${s.r}]=${s.v}`).join(' ') },
		};
		if (o.t === 2) {
			segs = [...segs.filter((s) => s.r < o.l), { l: o.l, r: o.r, v: o.x }, ...segs.filter((s) => s.l > o.r)];
			yield { state: frame(new Set(), new Set(), new Set([o.l])), line: L.assignInsert, msg: 'assign', args: { k, l: o.l, r: o.r, x: o.x, S: segs.length } };
		} else if (o.t === 1) {
			for (const s of inside) s.v += o.x;
			yield { state: frame(ids), line: L.addLoop, msg: 'add', args: { x: o.x, k, S: segs.length } };
		} else if (o.t === 3) {
			const pieces = inside.map((s) => [s.v, s.r - s.l + 1] as [number, number]).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
			let kk = o.x;
			let ans = -1;
			for (const [v, len] of pieces) {
				if (kk <= len) {
					ans = v;
					break;
				}
				kk -= len;
			}
			answers.push(ans);
			yield { state: frame(ids), line: L.kthRet, msg: 'kth', args: { k, x: o.x, ans, pieces: pieces.map(([v, len]) => `${v}×${len}`).join(', ') } };
		} else {
			let s = 0n;
			for (const p of inside) s = (s + BigInt(p.r - p.l + 1) * powMod(p.v, o.x, o.y!)) % BigInt(o.y!);
			answers.push(Number(s));
			yield { state: frame(ids), line: L.powLoop, msg: 'pow', args: { k, x: o.x, y: o.y!, ans: Number(s) } };
		}
		counts.push(segs.length);
		touchedAll.push(k);
	}
	const last = frame();
	last.result = { answers, counts, touched: touchedAll };
	yield { state: last, msg: 'done', args: { ans: answers.join(' ') || '–', counts: counts.join(', ') } };
}

/** CF 896C sample 1 (n = 10, m = 10, seed 7, vmax 9), the array and operations listed in the statement's note. */
export const EXAMPLE: OdtInput = {
	a: [8, 9, 7, 2, 3, 1, 5, 6, 4, 8],
	ops: [
		{ t: 2, l: 6, r: 7, x: 9 },
		{ t: 1, l: 3, r: 10, x: 8 },
		{ t: 4, l: 4, r: 6, x: 2, y: 4 },
		{ t: 1, l: 4, r: 5, x: 8 },
		{ t: 2, l: 1, r: 7, x: 1 },
		{ t: 4, l: 7, r: 9, x: 4, y: 4 },
		{ t: 1, l: 2, r: 7, x: 9 },
		{ t: 4, l: 5, r: 8, x: 1, y: 1 },
		{ t: 2, l: 5, r: 7, x: 5 },
		{ t: 4, l: 3, r: 10, x: 8, y: 5 },
	],
};

export function parseInput(rawA: string, rawOps: string): OdtInput | 'a' | 'ops' {
	const at = rawA.split(/[\s,]+/).filter(Boolean);
	if (at.length < 1 || at.length > 12 || at.some((x) => !/^\d{1,2}$/.test(x) || Number(x) < 1)) return 'a';
	const a = at.map(Number);
	const n = a.length;
	const parts = rawOps.split(/[;\n]+/).map((x) => x.trim()).filter(Boolean);
	if (parts.length < 1 || parts.length > 10) return 'ops';
	const ops: Op[] = [];
	for (const p of parts) {
		const m = /^([1-4])\s+(\d+)\s+(\d+)\s+(\d+)(?:\s+(\d+))?$/.exec(p);
		if (!m) return 'ops';
		const t = Number(m[1]) as Op['t'];
		const l = Number(m[2]);
		const r = Number(m[3]);
		const x = Number(m[4]);
		const y = m[5] === undefined ? undefined : Number(m[5]);
		if (l < 1 || l > r || r > n || x < 1 || x > 99) return 'ops';
		if ((t === 4) !== (y !== undefined)) return 'ops';
		if (y !== undefined && (y < 1 || y > 99)) return 'ops';
		if (t === 3 && x > r - l + 1) return 'ops';
		ops.push({ t, l, r, x, ...(y !== undefined ? { y } : {}) });
	}
	return { a, ops };
}

export const odtDemo: EngineDemo<OdtInput, OdtFrame> = {
	id: 'odt',
	code: CODE,
	messages,
	errors,
	fields: [
		{ key: 'a', label: { en: 'array', vi: 'mảng' }, hint: { en: '1 to 12 values from 1 to 99', vi: '1 đến 12 giá trị từ 1 đến 99' } },
		{ key: 'ops', label: { en: 'operations', vi: 'thao tác' }, hint: { en: '"1 l r x", "2 l r x", "3 l r k", "4 l r x y", separated by ;', vi: '"1 l r x", "2 l r x", "3 l r k", "4 l r x y", cách nhau bởi ;' } },
	],
	example: EXAMPLE,
	random(rnd) {
		const n = randInt(rnd, 5, 12);
		const a = Array.from({ length: n }, () => randInt(rnd, 1, 9));
		const ops: Op[] = [];
		const m = randInt(rnd, 3, 7);
		for (let i = 0; i < m; i += 1) {
			const t = randInt(rnd, 1, 4) as Op['t'];
			let l = randInt(rnd, 1, n);
			let r = randInt(rnd, 1, n);
			if (l > r) [l, r] = [r, l];
			const x = t === 3 ? randInt(rnd, 1, r - l + 1) : randInt(rnd, 1, 9);
			ops.push(t === 4 ? { t, l, r, x, y: randInt(rnd, 1, 9) } : { t, l, r, x });
		}
		return { a, ops };
	},
	format: (input) => ({ a: input.a.join(' '), ops: input.ops.map(opText).join('; ') }),
	parse(raw): ParseResult<OdtInput> {
		const r = parseInput(raw.a ?? '', raw.ops ?? '');
		return typeof r === 'string' ? { ok: false, error: r } : { ok: true, value: r };
	},
	run: odtSteps,
};

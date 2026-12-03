/**
 * Demo of the Offline Tricks page: the right-endpoint sweep of Distinct Values Queries
 * (solutions/data-structures/offline-tricks/distinctvaluesqueries.cpp). The code panel is the solution's
 * sweep loop; a Fenwick tree holds a 1 at the last occurrence (so far) of every value, and every query is
 * answered when i reaches its right end r. Convention: a[1..n] (indices under the cells start at 1),
 * queries [l, r] inclusive and 1-based, query ids q0, q1, ... in input order. The drawing shows the
 * original values; the solution compresses them first, which does not change which positions are equal.
 */
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import solution from '../../../../../solutions/data-structures/offline-tricks/distinctvaluesqueries.cpp?raw';
import { extractBlock, lineFinder, parseIntList, randInt, type EngineDemo } from '../kit/stepper/demo';
import { apErrors } from '../engines/array-pointers/labels';
import type { ApFrame } from '../engines/array-pointers/types';

export const SWEEP_CODE = extractBlock(solution, 'Fenwick bit(n);', 'string out;');
const line = lineFinder(SWEEP_CODE);
export const LINES = {
	init: line('Fenwick bit(n);'),
	remove: line('if (last[a[i]] != 0)'),
	add: line('bit.add(i, +1);'),
	answer: line('ans[qs[p].id] ='),
	loop: line('for (int i = 1; i <= n; ++i)'),
};

export interface SweepInput {
	a: number[];
	/** Queries [l, r], 1-based inclusive, in input order. */
	qs: [number, number][];
}
export const SWEEP_EXAMPLE: SweepInput = { a: [1, 2, 1, 3, 2, 2, 4, 1], qs: [[2, 5], [1, 3], [4, 8], [3, 6]] };

/** Brute force: the number of distinct values of a[l..r] (1-based). */
export const bruteDistinct = (a: number[], l: number, r: number) => new Set(a.slice(l - 1, r)).size;

/** Plain model: the answers in input order, and the order in which queries are answered (sorted by r, stable). */
export function sweepAnswers({ a, qs }: SweepInput) {
	const order = qs.map((_, j) => j).sort((x, y) => qs[x][1] - qs[y][1] || x - y);
	const mark = new Array(a.length + 1).fill(0);
	const last = new Map<number, number>();
	const ans = new Array(qs.length).fill(0);
	let p = 0;
	for (let i = 1; i <= a.length; i += 1) {
		const prev = last.get(a[i - 1]);
		if (prev !== undefined) mark[prev] = 0;
		mark[i] = 1;
		last.set(a[i - 1], i);
		while (p < order.length && qs[order[p]][1] === i) {
			const [l, r] = qs[order[p]];
			ans[order[p]] = mark.slice(l, r + 1).reduce((s, v) => s + v, 0);
			p += 1;
		}
	}
	return { ans, order };
}

const T = {
	en: { a: 'a[1..n]', mark: 'mark (1 = last occurrence so far)', queries: 'queries, sorted by r', cur: 'a[i] being added', counted: '1 in the Fenwick tree', removed: 'older occurrence removed', answer: 'counted for this query', done: 'answered' },
	vi: { a: 'a[1..n]', mark: 'mark (1 = lần xuất hiện cuối tới giờ)', queries: 'truy vấn, sắp theo r', cur: 'a[i] đang được thêm', counted: 'số 1 trong cây Fenwick', removed: 'lần xuất hiện cũ bị xóa', answer: 'được đếm cho truy vấn này', done: 'đã trả lời' },
} satisfies Record<Lang, Record<string, string>>;

function* sweepSteps(input: SweepInput, lang: Lang): Generator<Step<ApFrame>> {
	const { a, qs } = input;
	const n = a.length;
	const t = T[lang];
	const { order } = sweepAnswers(input);
	const mark = new Array(n).fill(0); // 0-based storage of mark[1..n]
	const last = new Map<number, number>();
	const ans: (number | null)[] = new Array(qs.length).fill(null);
	let p = 0;

	const frame = (i: number, extra: { removed?: number; range?: [number, number]; qid?: number; final?: boolean } = {}): ApFrame => {
		const aMarks: Record<number, Mark | undefined> = {};
		const mMarks: Record<number, Mark | undefined> = {};
		for (let x = 0; x < n; x += 1) if (x > i - 1) aMarks[x] = 'muted';
		for (let x = 0; x < n; x += 1) if (mark[x]) mMarks[x] = 'visited';
		if (extra.range) for (let x = extra.range[0] - 1; x <= extra.range[1] - 1; x += 1) if (mark[x]) mMarks[x] = 'done';
		if (extra.removed !== undefined) mMarks[extra.removed - 1] = 'bad';
		if (i >= 1 && i <= n && !extra.range && !extra.final) ((aMarks[i - 1] = 'active'), (mMarks[i - 1] = 'active'));
		return {
			rows: [
				{
					title: t.a,
					values: [...a],
					marks: aMarks,
					indexBase: 1,
					pointers: i >= 1 && i <= n ? [{ at: i - 1, label: 'i', mark: 'active' }] : [],
					brackets: extra.range ? [{ from: extra.range[0] - 1, to: extra.range[1] - 1, label: `q${extra.qid}`, mark: 'done' }] : [],
				},
				{ title: t.mark, values: [...mark], marks: mMarks, indexBase: 1 },
			],
			stats: [
				{ label: 'i', value: i >= 1 && i <= n ? i : '—' },
				{ label: 'p', value: p },
			],
			panels: [
				{
					title: t.queries,
					items: order.map((j) => ({
						text: `q${j} [${qs[j][0]}, ${qs[j][1]}]`,
						sub: ans[j] === null ? '?' : `= ${ans[j]}`,
						mark: (extra.qid === j ? 'done' : ans[j] === null ? 'candidate' : 'visited') as Mark,
					})),
				},
			],
			legend: [
				{ mark: 'active', label: t.cur },
				{ mark: 'visited', label: t.counted },
				{ mark: 'bad', label: t.removed },
				{ mark: 'done', label: t.answer },
			],
		};
	};

	yield { state: frame(0), line: LINES.init, msg: 'init', vars: { n, q: qs.length }, args: { n, q: qs.length, first: order.map((j) => `q${j}`).join(', ') } };
	for (let i = 1; i <= n; i += 1) {
		const v = a[i - 1];
		const prev = last.get(v);
		if (prev !== undefined) {
			mark[prev - 1] = 0;
			yield { state: frame(i, { removed: prev }), line: LINES.remove, msg: 'remove', vars: { i, 'a[i]': v, 'last[a[i]]': prev }, args: { i, v, prev } };
		}
		mark[i - 1] = 1;
		last.set(v, i);
		yield { state: frame(i), line: LINES.add, msg: prev === undefined ? 'add.new' : 'add.again', vars: { i, 'a[i]': v, 'last[a[i]]': i }, args: { i, v } };
		while (p < order.length && qs[order[p]][1] === i) {
			const j = order[p];
			const [l, r] = qs[j];
			let s = 0;
			for (let x = l - 1; x <= r - 1; x += 1) s += mark[x];
			ans[j] = s;
			p += 1;
			yield { state: frame(i, { range: [l, r], qid: j }), line: LINES.answer, msg: 'answer', vars: { i, p, [`ans[${j}]`]: s }, args: { j, l, r, s } };
		}
	}
	yield { state: frame(n + 1, { final: true }), line: LINES.loop, msg: 'done', vars: { p }, args: { out: ans.map((x, j) => `q${j} = ${x}`).join(', ') } };
}

export const sweepMessages: Messages = {
	en: {
		init: 'n = {n}, q = {q}. Queries are sorted by their right end r: they will be answered in the order {first}. The marks are all 0.',
		remove: 'i = {i}: a[i] = {v} was last seen at {prev}. That older position must not count any more: mark[{prev}] = 0 (Fenwick add −1).',
		'add.new': 'i = {i}: a[i] = {v} is new. mark[{i}] = 1: position {i} is now the last occurrence of {v}.',
		'add.again': 'mark[{i}] = 1: position {i} is now the last occurrence of {v}. Each value seen so far has exactly one 1.',
		answer: 'q{j} = [{l}, {r}] ends at r = i: every value of a[{l}..{r}] has its last occurrence (so far) inside the range, so the 1s in [{l}, {r}] count each value once: {s}.',
		done: 'Sweep finished. The answers go back to input order through the ids: {out}.',
	},
	vi: {
		init: 'n = {n}, q = {q}. Các truy vấn được sắp theo đầu mút phải r: chúng sẽ được trả lời theo thứ tự {first}. Mọi mark đều bằng 0.',
		remove: 'i = {i}: a[i] = {v} xuất hiện lần cuối tại {prev}. Vị trí cũ đó không được đếm nữa: mark[{prev}] = 0 (Fenwick cộng −1).',
		'add.new': 'i = {i}: a[i] = {v} xuất hiện lần đầu. mark[{i}] = 1: vị trí {i} giờ là lần xuất hiện cuối của {v}.',
		'add.again': 'mark[{i}] = 1: vị trí {i} giờ là lần xuất hiện cuối của {v}. Mỗi giá trị đã gặp có đúng một số 1.',
		answer: 'q{j} = [{l}, {r}] kết thúc tại r = i: mỗi giá trị của a[{l}..{r}] có lần xuất hiện cuối (tới giờ) nằm trong đoạn, nên các số 1 trong [{l}, {r}] đếm mỗi giá trị đúng một lần: {s}.',
		done: 'Quét xong. Đáp án được trả về đúng thứ tự đầu vào nhờ chỉ số id: {out}.',
	},
};

/** Parses "2-5 1-3" (or "2,5; 1,3") into 1-based ranges inside [1, n]. */
export function parseQueries(raw: string, n: number): [number, number][] | null {
	const parts = raw.trim().split(/[\s;]+/).filter(Boolean);
	if (parts.length < 1 || parts.length > 6) return null;
	const out: [number, number][] = [];
	for (const p of parts) {
		const m = p.match(/^(\d+)[-,:](\d+)$/);
		if (!m) return null;
		const l = Number(m[1]), r = Number(m[2]);
		if (l < 1 || r > n || l > r) return null;
		out.push([l, r]);
	}
	return out;
}

export const sweepDemo: EngineDemo<SweepInput, ApFrame> = {
	id: 'dvq',
	code: SWEEP_CODE,
	messages: sweepMessages,
	errors: {
		en: { ...apErrors.en, qs: 'Queries: 1–6 ranges l-r with 1 ≤ l ≤ r ≤ n, e.g. 2-5 1-3.' },
		vi: { ...apErrors.vi, qs: 'Truy vấn: 1–6 đoạn l-r với 1 ≤ l ≤ r ≤ n, ví dụ 2-5 1-3.' },
	},
	fields: [
		{ key: 'a', label: { en: 'Array a[1..n]', vi: 'Mảng a[1..n]' }, hint: { en: '1–12 values 0..99', vi: '1–12 giá trị 0..99' } },
		{ key: 'qs', label: { en: 'Queries l-r', vi: 'Truy vấn l-r' }, hint: { en: 'up to 6', vi: 'tối đa 6' } },
	],
	example: SWEEP_EXAMPLE,
	random: (rnd) => {
		const n = randInt(rnd, 5, 10);
		const a = Array.from({ length: n }, () => randInt(rnd, 1, 4));
		const qs: [number, number][] = Array.from({ length: randInt(rnd, 2, 4) }, () => {
			const l = randInt(rnd, 1, n);
			return [l, randInt(rnd, l, n)];
		});
		return { a, qs };
	},
	format: (s) => ({ a: s.a.join(' '), qs: s.qs.map(([l, r]) => `${l}-${r}`).join(' ') }),
	parse: (raw) => {
		const a = parseIntList(raw.a ?? '', { min: 0, max: 99, maxCount: 12 });
		if (!a.ok) return a;
		const qs = parseQueries(raw.qs ?? '', a.value.length);
		if (!qs) return { ok: false, error: 'qs' };
		return { ok: true, value: { a: a.value, qs } };
	},
	run: (input, lang) => sweepSteps(input, lang),
};

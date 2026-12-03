/**
 * Quickselect demo for the array-pointers engine: runs the loop of templates/foundations/quickselect.cpp
 * (random pivot, three-way partition) step by step. The C++ template draws its pivot from a clock-seeded
 * mt19937_64; the demo draws it from the kit's seeded PRNG (`seed` > 0) so a share link replays the same
 * run, or takes the middle element of the range (`seed` = 0: a FIXED rule, used for the killer input).
 */
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import template from '../../../../../templates/foundations/quickselect.cpp?raw';
import { extractBlock, lineOf, parseIntList, randInt, seeded, type EngineDemo } from '../kit/stepper/demo';
import { apErrors } from '../engines/array-pointers/labels';
import type { ApFrame } from '../engines/array-pointers/types';

export const QS_CODE = extractBlock(template, 'T quickselect(');

export interface QsInput {
	a: number[];
	k: number;
	/** > 0: seeded random pivot; 0: middle element of [lo, hi) (fixed rule). */
	seed: number;
}

export interface QsRound {
	lo: number;
	hi: number;
	pivotAt: number;
	p: number;
	lt: number;
	gt: number;
	/** the array right after this round's partition */
	after: number[];
}

/** Pivot index for round r of a run (shared by the trace and the demo). */
function pivotPicker(seed: number) {
	const rnd = seed > 0 ? seeded(seed) : null;
	return (lo: number, hi: number) => (rnd ? lo + Math.floor(rnd() * (hi - lo)) : lo + Math.floor((hi - lo) / 2));
}

/** Pure trace of the template's loop: rounds, the answer and the element visits (sum of hi - lo). */
export function trace(input: QsInput): { rounds: QsRound[]; answer: number; visits: number; final: number[] } {
	const a = [...input.a];
	const k = input.k;
	const pick = pivotPicker(input.seed);
	let lo = 0,
		hi = a.length,
		visits = 0;
	const rounds: QsRound[] = [];
	while (hi - lo > 1) {
		visits += hi - lo;
		const pivotAt = pick(lo, hi);
		const p = a[pivotAt];
		let lt = lo,
			i = lo,
			gt = hi;
		while (i < gt) {
			if (a[i] < p) {
				[a[lt], a[i]] = [a[i], a[lt]];
				lt++;
				i++;
			} else if (p < a[i]) {
				gt--;
				[a[i], a[gt]] = [a[gt], a[i]];
			} else i++;
		}
		rounds.push({ lo, hi, pivotAt, p, lt, gt, after: [...a] });
		if (k < lt) hi = lt;
		else if (k >= gt) lo = gt;
		else return { rounds, answer: a[k], visits, final: a };
	}
	return { rounds, answer: a[k], visits, final: a };
}

const text = {
	en: { a: 'array a, range [lo, hi)', less: '< pivot', equal: '= pivot', greater: '> pivot', out: 'outside [lo, hi)', answer: 'the k-th smallest', range: 'range', visits: 'visits' },
	vi: { a: 'mảng a, đoạn [lo, hi)', less: '< chốt', equal: '= chốt', greater: '> chốt', out: 'ngoài [lo, hi)', answer: 'phần tử nhỏ thứ k', range: 'đoạn', visits: 'lượt xét' },
} satisfies Record<Lang, Record<string, string>>;

export function* quickselectSteps({ a: a0, k, seed }: QsInput, lang: Lang, code = QS_CODE): Generator<Step<ApFrame>> {
	const t = text[lang];
	const a = [...a0];
	const n = a.length;
	const pick = pivotPicker(seed);
	const L = {
		init: lineOf(code, 'int lo = 0'),
		pivot: lineOf(code, 'T p = a['),
		less: lineOf(code, 'if (a[i] < p)'),
		greater: lineOf(code, 'else if (p < a[i])'),
		equal: lineOf(code, 'else ++i;'),
		left: lineOf(code, 'if (k < lt) hi = lt;'),
		right: lineOf(code, 'else if (k >= gt) lo = gt;'),
		hit: lineOf(code, 'else return a[k];'),
		last: lineOf(code, 'return a[k];', lineOf(code, 'else return a[k];')),
	};
	let lo = 0,
		hi = n,
		visits = 0,
		round = 0;

	const frame = (s: { lt?: number; i?: number; gt?: number; pivotAt?: number; final?: boolean; discard?: [number, number] }): ApFrame => {
		const marks: Record<number, Mark | undefined> = {};
		for (let x = 0; x < n; x++) if (x < lo || x >= hi) marks[x] = 'muted';
		if (s.lt !== undefined && s.i !== undefined && s.gt !== undefined) {
			for (let x = lo; x < s.lt; x++) marks[x] = 'visited';
			for (let x = s.lt; x < s.i; x++) marks[x] = 'active';
			for (let x = s.gt; x < hi; x++) marks[x] = 'candidate';
		}
		if (s.discard) for (let x = s.discard[0]; x < s.discard[1]; x++) marks[x] = 'muted';
		if (s.pivotAt !== undefined) marks[s.pivotAt] = 'active';
		if (s.final) {
			for (let x = 0; x < n; x++) marks[x] = 'muted';
			marks[k] = 'done';
		}
		const pointers = [{ at: k, label: 'k', mark: (s.final ? 'done' : undefined) as Mark | undefined }];
		if (s.lt !== undefined && !s.final) pointers.push({ at: Math.min(s.lt, n - 1), label: 'lt', mark: undefined });
		if (s.i !== undefined && s.i < n && !s.final) pointers.push({ at: s.i, label: 'i', mark: 'active' });
		if (s.gt !== undefined && s.gt < n && !s.final) pointers.push({ at: s.gt, label: 'gt', mark: 'candidate' });
		const brackets = s.final
			? [
					...(k > 0 ? [{ from: 0, to: k - 1, label: `≤ ${a[k]}` }] : []),
					...(k < n - 1 ? [{ from: k + 1, to: n - 1, label: `≥ ${a[k]}` }] : []),
				]
			: hi - lo >= 1
				? [{ from: lo, to: hi - 1, label: `[${lo}, ${hi})` }]
				: [];
		return {
			rows: [{ title: t.a, values: [...a], marks, pointers, brackets }],
			stats: [
				{ label: 'k', value: k },
				{ label: t.range, value: `[${lo}, ${hi})` },
				{ label: t.visits, value: visits },
			],
			legend: s.final
				? [
						{ mark: 'done', label: t.answer },
						{ mark: 'muted', label: t.out },
					]
				: [
						{ mark: 'visited', label: t.less },
						{ mark: 'active', label: t.equal },
						{ mark: 'candidate', label: t.greater },
						{ mark: 'muted', label: t.out },
					],
		};
	};

	yield { state: frame({}), line: L.init, msg: 'init', vars: { n, k, lo, hi }, args: { n, k } };
	while (hi - lo > 1) {
		round++;
		visits += hi - lo;
		const pivotAt = pick(lo, hi);
		const p = a[pivotAt];
		yield {
			state: frame({ pivotAt }),
			line: L.pivot,
			msg: seed > 0 ? 'pivot' : 'pivot.mid',
			vars: { round, lo, hi, p },
			args: { round, p, at: pivotAt, size: hi - lo },
		};
		let lt = lo,
			i = lo,
			gt = hi;
		while (i < gt) {
			const v = a[i];
			let msg: string, line: number;
			if (v < p) {
				[a[lt], a[i]] = [a[i], a[lt]];
				lt++;
				i++;
				msg = 'less';
				line = L.less;
			} else if (p < v) {
				gt--;
				[a[i], a[gt]] = [a[gt], a[i]];
				msg = 'greater';
				line = L.greater;
			} else {
				i++;
				msg = 'equal';
				line = L.equal;
			}
			yield { state: frame({ lt, i, gt }), line, msg, vars: { p, lt, i, gt }, args: { v, p } };
		}
		if (k < lt) {
			yield { state: frame({ lt, i, gt, discard: [lt, hi] }), line: L.left, msg: 'left', vars: { k, lt, gt }, args: { k, lt, gt } };
			hi = lt;
		} else if (k >= gt) {
			yield { state: frame({ lt, i, gt, discard: [lo, gt] }), line: L.right, msg: 'right', vars: { k, lt, gt }, args: { k, lt, gt } };
			lo = gt;
		} else {
			yield { state: frame({ final: true }), line: L.hit, msg: 'hit', vars: { k, lt, gt, 'a[k]': a[k] }, args: { k, lt, gt, ak: a[k], visits, rounds: round } };
			return;
		}
	}
	yield { state: frame({ final: true }), line: L.last, msg: 'single', vars: { k, 'a[k]': a[k] }, args: { k, ak: a[k], visits, rounds: round } };
}

export const qsMessages: Messages = {
	en: {
		init: 'Find the value of rank k = {k} (0-based) among n = {n} values without sorting. The answer\'s position k is always inside the range [lo, hi).',
		pivot: 'Round {round}: the range has {size} values. Pick a random pivot: a[{at}] = {p}.',
		'pivot.mid': 'Round {round}: the range has {size} values. FIXED rule (not the template): pivot = the middle element a[{at}] = {p}.',
		less: '{v} < {p}: swap it to the "smaller" block, which grows by one (lt and i move right).',
		greater: '{v} > {p}: swap it to the "larger" block at the right end (gt moves left); the value swapped in is checked next.',
		equal: '{v} = {p}: it joins the "equal" block in the middle (i moves right).',
		left: 'Partition done: [lo, {lt}) < pivot. k = {k} < lt = {lt}, so the answer is among the smaller values: keep [lo, {lt}), drop the rest.',
		right: 'Partition done: [{gt}, hi) > pivot. k = {k} ≥ gt = {gt}, so the answer is among the larger values: keep [{gt}, hi).',
		hit: 'k = {k} falls in the "equal" block [{lt}, {gt}): a[{k}] = {ak} is the answer. {rounds} rounds, {visits} element visits; smaller values are left of k, larger ones right of it.',
		single: 'The range has one value left: a[{k}] = {ak} is the answer after {rounds} rounds and {visits} element visits.',
	},
	vi: {
		init: 'Tìm giá trị có hạng k = {k} (đánh số từ 0) trong n = {n} giá trị mà không sắp xếp. Vị trí k của đáp án luôn nằm trong đoạn [lo, hi).',
		pivot: 'Vòng {round}: đoạn có {size} giá trị. Chọn chốt ngẫu nhiên: a[{at}] = {p}.',
		'pivot.mid': 'Vòng {round}: đoạn có {size} giá trị. Quy tắc CỐ ĐỊNH (không phải template): chốt là phần tử giữa a[{at}] = {p}.',
		less: '{v} < {p}: đổi chỗ nó vào khối "nhỏ hơn", khối này dài thêm một (lt và i sang phải).',
		greater: '{v} > {p}: đổi chỗ nó vào khối "lớn hơn" ở đầu phải (gt sang trái); giá trị vừa đổi vào sẽ được xét tiếp.',
		equal: '{v} = {p}: nó vào khối "bằng" ở giữa (i sang phải).',
		left: 'Phân hoạch xong: [lo, {lt}) < chốt. k = {k} < lt = {lt}, nên đáp án nằm trong các giá trị nhỏ hơn: giữ [lo, {lt}), bỏ phần còn lại.',
		right: 'Phân hoạch xong: [{gt}, hi) > chốt. k = {k} ≥ gt = {gt}, nên đáp án nằm trong các giá trị lớn hơn: giữ [{gt}, hi).',
		hit: 'k = {k} rơi vào khối "bằng" [{lt}, {gt}): a[{k}] = {ak} là đáp án. {rounds} vòng, {visits} lượt xét phần tử; giá trị nhỏ hơn nằm bên trái k, lớn hơn nằm bên phải.',
		single: 'Đoạn chỉ còn một giá trị: a[{k}] = {ak} là đáp án sau {rounds} vòng và {visits} lượt xét phần tử.',
	},
};

export const EXAMPLE: QsInput = { a: [7, 2, 9, 4, 4, 1, 8, 5, 3, 6], k: 4, seed: 30 };

const errors: Messages = {
	en: { ...apErrors.en, kRange: 'k must be a whole number from 0 to n − 1.', seed: 'The seed must be a whole number from 0 to 999 (0 = middle pivot).' },
	vi: { ...apErrors.vi, kRange: 'k phải là số nguyên từ 0 đến n − 1.', seed: 'Seed phải là số nguyên từ 0 đến 999 (0 = chốt ở giữa).' },
};

export const quickselectDemo: EngineDemo<QsInput, ApFrame> = {
	id: 'quickselect',
	code: QS_CODE,
	messages: qsMessages,
	errors,
	fields: [
		{ key: 'a', label: { en: 'Array a', vi: 'Mảng a' }, hint: { en: '2–12 integers in 0..99', vi: '2–12 số nguyên trong 0..99' } },
		{ key: 'k', label: { en: 'k (0-based)', vi: 'k (từ 0)' }, size: 'narrow' },
		{ key: 'seed', label: { en: 'Pivot seed', vi: 'Seed của chốt' }, hint: { en: '0 = middle', vi: '0 = phần tử giữa' }, size: 'narrow' },
	],
	example: EXAMPLE,
	random: (rnd) => {
		const n = randInt(rnd, 6, 12);
		return { a: Array.from({ length: n }, () => randInt(rnd, 0, 20)), k: randInt(rnd, 0, n - 1), seed: randInt(rnd, 1, 999) };
	},
	format: (x) => ({ a: x.a.join(' '), k: String(x.k), seed: String(x.seed) }),
	parse: (raw) => {
		const a = parseIntList(raw.a ?? '', { min: 0, max: 99, minCount: 2, maxCount: 12 });
		if (!a.ok) return a;
		const k = Number((raw.k ?? '').trim());
		if (!Number.isInteger(k) || k < 0 || k >= a.value.length) return { ok: false, error: 'kRange' };
		const seed = Number((raw.seed ?? '').trim());
		if (!Number.isInteger(seed) || seed < 0 || seed > 999) return { ok: false, error: 'seed' };
		return { ok: true, value: { a: a.value, k, seed } };
	},
	run: (x, lang) => quickselectSteps(x, lang),
};

/**
 * Random sampling with exact verification on the geometry engine: runs heavy_line() of
 * templates/advanced/random-sample-verify.cpp on a small point set (the problem Finding Lines). The C++
 * template draws the pair from mt19937_64; the demo draws it from the kit's seeded PRNG, so a share link
 * replays the same run. One step per idea: the pair drawn, then the exact check of its line.
 */
import type { Lang, Messages, Step } from '../kit/types';
import template from '../../../../../templates/advanced/random-sample-verify.cpp?raw';
import { extractBlock, lineFinder, parseNumbers, randInt, seeded, type EngineDemo } from '../kit/stepper/demo';
import { geoErrors } from '../engines/geometry/labels';
import { orient, same, type GeoFrame, type GPoint, type Pt } from '../engines/geometry/types';
import { fmtPt, fmtPts, parsePoints } from '../engines/geometry/demos/points';

export const HL_CODE = extractBlock(template, 'bool heavy_line(');

export interface FlInput {
	pts: Pt[];
	/** Percentage 20..100, as in the problem. */
	p: number;
	seed: number;
}

/** need = ceil(n p / 100), computed exactly as the solution does. */
export const needOf = (n: number, p: number) => Math.floor((n * p + 99) / 100);
/** Points on the line through a and b. */
export const onLine = (pts: Pt[], a: Pt, b: Pt) => pts.filter((c) => orient(a, b, c) === 0).length;
/** The largest number of input points on one line (brute force over pairs). */
export function maxLine(pts: Pt[]): number {
	let best = pts.length >= 1 ? 1 : 0;
	for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) best = Math.max(best, onLine(pts, pts[i], pts[j]));
	return best;
}
/** Exact single-trial success probability: ordered pairs i != j whose line holds >= need points. */
export function hitFraction(pts: Pt[], need: number): [number, number] {
	const n = pts.length;
	let good = 0;
	for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j && onLine(pts, pts[i], pts[j]) >= need) good++;
	return [good, n * (n - 1)];
}
/** The smallest T >= 1 with (1 - q)^T <= eps (trials_for of the template). */
export const trialsFor = (q: number, eps: number) => (q >= 1 ? 1 : Math.max(1, Math.ceil(Math.log(eps) / Math.log1p(-q))));
/** The demo's trial budget: error at most 1/1000 when the line exists, using the bound q = need(need-1)/(n(n-1)). */
export const demoTrials = (n: number, need: number) => trialsFor((need * (need - 1)) / (n * (n - 1)), 1e-3);

/** A whole run: the pairs drawn, the count on each line, the verdict. */
export function trace({ pts, p, seed }: FlInput) {
	const n = pts.length;
	const need = needOf(n, p);
	const rnd = seeded(seed);
	const trials: { i: number; j: number; on: number }[] = [];
	if (need <= 2) return { need, T: 0, trials, found: n >= need };
	const T = demoTrials(n, need);
	for (let t = 0; t < T; t++) {
		const i = Math.floor(rnd() * n);
		let j = Math.floor(rnd() * (n - 1));
		if (j >= i) j++;
		const on = onLine(pts, pts[i], pts[j]);
		trials.push({ i, j, on });
		if (on >= need) return { need, T, trials, found: true };
	}
	return { need, T, trials, found: false };
}

const text = {
	en: { pair: 'the random pair', on: 'on the line', off: 'off the line', trial: 'trial', count: 'points on the line', need: 'need', misses: 'misses' },
	vi: { pair: 'cặp điểm ngẫu nhiên', on: 'nằm trên đường thẳng', off: 'ngoài đường thẳng', trial: 'lần thử', count: 'số điểm trên đường', need: 'cần', misses: 'số lần trượt' },
} satisfies Record<Lang, Record<string, string>>;

const VIEW = { x: [-10, 10] as [number, number], y: [-10, 10] as [number, number] };

export function* findLinesSteps(input: FlInput, lang: Lang, code = HL_CODE): Generator<Step<GeoFrame>> {
	const { pts } = input;
	const t = text[lang];
	const L = lineFinder(code);
	const n = pts.length;
	const run = trace(input);
	const { need, T } = run;
	const frame = (o: { i?: number; j?: number; checked?: boolean; trial?: number; misses: number; on?: number; verdict?: boolean }): GeoFrame => {
		const a = o.i === undefined ? undefined : pts[o.i];
		const b = o.j === undefined ? undefined : pts[o.j];
		const points: GPoint[] = pts.map((at, k) => {
			let mark: GPoint['mark'];
			if (k === o.i || k === o.j) mark = 'active';
			else if (o.checked && a && b) mark = orient(a, b, at) === 0 ? 'done' : 'muted';
			return { at, mark, label: `${k}`, dir: 'ne' };
		});
		const lineMark = o.checked ? ((o.on ?? 0) >= need ? 'done' : 'bad') : 'active';
		return {
			scene: {
				points,
				rays: a && b ? [{ from: a, through: b, mark: lineMark }, { from: b, through: a, mark: lineMark }] : [],
				view: VIEW,
			},
			stats: [
				{ label: t.trial, value: o.trial === undefined ? '–' : `${o.trial} / ${T}` },
				{ label: t.count, value: o.on === undefined ? '–' : `${o.on}`, mark: o.on === undefined ? undefined : o.on >= need ? 'done' : 'bad' },
				{ label: t.need, value: `${need}` },
				{ label: t.misses, value: `${o.misses}` },
			],
			legend: [
				{ mark: 'active', label: t.pair },
				...(o.checked ? [{ mark: 'done' as const, label: t.on }, { mark: 'muted' as const, label: t.off }] : []),
			],
		};
	};
	yield { state: frame({ misses: 0 }), line: 1, msg: need <= 2 ? 'init.small' : 'init', vars: { n, need }, args: { n, p: input.p, need, T } };
	if (need <= 2) {
		yield { state: frame({ misses: 0, verdict: true }), line: L('return n >= need'), msg: 'small', vars: { result: 'true' }, args: { need } };
		return;
	}
	let misses = 0;
	for (let k = 0; k < run.trials.length; k++) {
		const { i, j, on } = run.trials[k];
		yield { state: frame({ i, j, trial: k + 1, misses }), line: L('int i = (int)(rng() % n)'), msg: 'pick', vars: { t: k, i, j }, args: { t: k + 1, i, j, a: fmtPt(pts[i]), b: fmtPt(pts[j]) } };
		if (on >= need) {
			yield { state: frame({ i, j, checked: true, trial: k + 1, misses, on }), line: L('return true'), msg: 'hit', vars: { t: k, i, j, result: 'true' }, args: { on, need, t: k + 1 } };
			return;
		}
		misses++;
		yield { state: frame({ i, j, checked: true, trial: k + 1, misses, on }), line: L('if (line_has('), msg: 'miss', vars: { t: k, i, j }, args: { on, need } };
	}
	yield { state: frame({ misses }), line: L('return false'), msg: 'fail', vars: { result: 'false' }, args: { T } };
}

export const flMessages: Messages = {
	en: {
		init: '{n} points, p = {p} percent: a line must hold need = ⌈{n}·{p}/100⌉ = {need} points. Budget: {T} random pairs, enough for an error of at most 1/1000 if such a line exists.',
		'init.small': '{n} points, p = {p} percent: need = ⌈{n}·{p}/100⌉ = {need}. Any one or two points lie on a line.',
		small: 'need = {need} ≤ 2: the answer is "possible" without any randomness.',
		pick: 'Trial {t}: draw a uniform pair i ≠ j: points {i} {a} and {j} {b}. Their line is the candidate.',
		hit: 'The exact check counts {on} points on this line, at least need = {need}: answer "possible" after {t} trials. This answer is certainly right: the line was verified.',
		miss: 'Only {on} points on this line, fewer than {need}: a miss. Draw another pair.',
		fail: 'All {T} trials missed: answer "impossible". It is wrong only if a heavy line exists and every trial missed it (probability ≤ 1/1000 here).',
	},
	vi: {
		init: '{n} điểm, p = {p} phần trăm: đường thẳng cần chứa need = ⌈{n}·{p}/100⌉ = {need} điểm. Ngân sách: {T} cặp ngẫu nhiên, đủ để sai số không quá 1/1000 nếu đường như vậy tồn tại.',
		'init.small': '{n} điểm, p = {p} phần trăm: need = ⌈{n}·{p}/100⌉ = {need}. Một hoặc hai điểm bất kỳ luôn nằm trên một đường thẳng.',
		small: 'need = {need} ≤ 2: đáp án là "possible", không cần ngẫu nhiên.',
		pick: 'Lần thử {t}: rút một cặp đều i ≠ j: điểm {i} {a} và điểm {j} {b}. Đường thẳng qua chúng là ứng viên.',
		hit: 'Kiểm tra chính xác đếm được {on} điểm trên đường này, ít nhất need = {need}: đáp án "possible" sau {t} lần thử. Đáp án này chắc chắn đúng: đường thẳng đã được kiểm chứng.',
		miss: 'Chỉ có {on} điểm trên đường này, ít hơn {need}: trượt. Rút cặp khác.',
		fail: 'Cả {T} lần thử đều trượt: đáp án "impossible". Đáp án chỉ sai nếu có đường thẳng đủ nặng mà mọi lần thử đều trượt nó (xác suất ≤ 1/1000 ở đây).',
	},
};

const flErrors: Messages = {
	en: { ...geoErrors.en, percent: 'p must be an integer from 20 to 100.', seed: 'The seed must be an integer from 0 to 999999.', distinct: 'The points must be distinct.' },
	vi: { ...geoErrors.vi, percent: 'p phải là số nguyên từ 20 đến 100.', seed: 'Hạt giống phải là số nguyên từ 0 đến 999999.', distinct: 'Các điểm phải phân biệt.' },
};

/** Worked example: 8 points, 4 of them on y = x; p = 50 needs 4. Seed 7 misses twice, then hits. */
export const EXAMPLE: FlInput = {
	pts: [
		[-3, -3],
		[-4, 3],
		[2, 2],
		[1, -4],
		[-1, -1],
		[3, -1],
		[4, 4],
		[-2, 5],
	],
	p: 50,
	seed: 7,
};

export const findLinesDemo: EngineDemo<FlInput, GeoFrame> = {
	id: 'find-lines',
	code: HL_CODE,
	messages: flMessages,
	errors: flErrors,
	fields: [
		{ key: 'pts', label: { en: 'Points', vi: 'Các điểm' }, hint: { en: '2..12 pairs "x y", -9..9, distinct', vi: '2..12 cặp "x y", -9..9, phân biệt' } },
		{ key: 'p', label: { en: 'p (percent)', vi: 'p (phần trăm)' }, hint: { en: '20..100', vi: '20..100' } },
		{ key: 'seed', label: { en: 'Seed', vi: 'Hạt giống' }, hint: { en: 'picks the random pairs', vi: 'quyết định các cặp ngẫu nhiên' } },
	],
	example: EXAMPLE,
	random: (rnd) => {
		const n = randInt(rnd, 5, 10);
		const pts: Pt[] = [];
		// a planted line through the origin direction (dx, dy), then random points
		const dx = randInt(rnd, 1, 2), dy = randInt(rnd, -2, 2);
		for (let k = -2; k <= 1 && pts.length < 4; k++) pts.push([k * dx * 2 + 0, k * dy * 2 + 0]); // + 0 turns -0 into 0
		while (pts.length < n) {
			const c: Pt = [randInt(rnd, -8, 8), randInt(rnd, -8, 8)];
			if (!pts.some((q) => same(q, c))) pts.push(c);
		}
		return { pts, p: randInt(rnd, 3, 6) * 10, seed: randInt(rnd, 0, 999) };
	},
	format: (x) => ({ pts: fmtPts(x.pts), p: String(x.p), seed: String(x.seed) }),
	parse: (raw) => {
		const r = parsePoints(raw.pts ?? '', 2, 12);
		if (!r.ok) return r;
		for (let i = 0; i < r.value.length; i++) for (let j = i + 1; j < r.value.length; j++) if (same(r.value[i], r.value[j])) return { ok: false, error: 'distinct' };
		const p = parseNumbers(raw.p ?? '');
		if (!p || p.length !== 1 || !Number.isInteger(p[0]) || p[0] < 20 || p[0] > 100) return { ok: false, error: 'percent' };
		const s = parseNumbers(raw.seed ?? '');
		if (!s || s.length !== 1 || !Number.isInteger(s[0]) || s[0] < 0 || s[0] > 999999) return { ok: false, error: 'seed' };
		return { ok: true, value: { pts: r.value, p: p[0], seed: s[0] } };
	},
	run: (x, lang) => findLinesSteps(x, lang),
};

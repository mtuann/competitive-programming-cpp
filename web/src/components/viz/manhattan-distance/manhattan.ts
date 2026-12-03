/**
 * Manhattan Distance page: the farthest pair after every new point (CSES 3410) on the geometry engine.
 * The code panel is `struct FarthestPair` from templates/geometry/manhattan-distance.cpp; one step per added point.
 * Each frame draws the rotated box u in [min u, max u], v in [min v, max v] (u = x + y, v = x - y): every point
 * so far lies in it, and the answer is its longer side measured in u or v.
 */
import template from '../../../../../templates/geometry/manhattan-distance.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineFinder, randInt, type EngineDemo } from '../kit/stepper/demo';
import { geoErrors } from '../engines/geometry/labels';
import type { GeoFrame, GPoint, Pt } from '../engines/geometry/types';
import { fmtPts, parsePoints } from '../engines/geometry/demos/points';

export const FP_CODE = extractBlock(template, 'struct FarthestPair');

/** CSES 3410 sample (the motivating problem). */
export const SAMPLE: Pt[] = [
	[1, 1],
	[3, 2],
	[2, 4],
	[2, 1],
	[4, 5],
];

export const manhattan = (a: Pt, b: Pt) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
export const rot = (p: Pt): Pt => [p[0] + p[1], p[0] - p[1]];
/** (u, v) back to (x, y). */
export const unrot = (u: number, v: number): Pt => [(u + v) / 2, (u - v) / 2];

/** The answers after every point by the four extremes (the template's FarthestPair). */
export function farthestAnswers(pts: Pt[]): number[] {
	let [mxu, mnu, mxv, mnv] = [-Infinity, Infinity, -Infinity, Infinity];
	return pts.map((p) => {
		const [u, v] = rot(p);
		[mxu, mnu, mxv, mnv] = [Math.max(mxu, u), Math.min(mnu, u), Math.max(mxv, v), Math.min(mnv, v)];
		return Math.max(mxu - mnu, mxv - mnv);
	});
}

/** Brute force: compare every new point with every earlier one. */
export function bruteAnswers(pts: Pt[]): number[] {
	let best = 0;
	return pts.map((p, i) => {
		for (let j = 0; j < i; j++) best = Math.max(best, manhattan(p, pts[j]));
		return best;
	});
}

const text = {
	en: { cur: 'new point', pair: 'farthest pair so far', box: 'box of the u and v ranges', later: 'not added yet', answer: 'answer' },
	vi: { cur: 'điểm mới', pair: 'cặp xa nhất hiện tại', box: 'hình chữ nhật của khoảng u và v', later: 'chưa thêm', answer: 'đáp án' },
	names: {
		en: ['max u', 'min u', 'max v', 'min v'],
		vi: ['max u', 'min u', 'max v', 'min v'],
	},
	and: { en: ' and ', vi: ' và ' },
};

export function* farthestRun(pts: Pt[], lang: Lang): Generator<Step<GeoFrame>> {
	const t = text[lang];
	const line = lineFinder(FP_CODE);
	const L = { init: line('ll mxu = LLONG_MIN'), uv: line('ll u = p.x + p.y'), upd: line('mxu = max(mxu, u)'), best: line('ll best()') };
	const n = pts.length;
	// fixed view: every point plus a margin, so the frames do not jump
	const xs = pts.map((p) => p[0]);
	const ys = pts.map((p) => p[1]);
	const view = { x: [Math.min(...xs) - 2, Math.max(...xs) + 2] as [number, number], y: [Math.min(...ys) - 2, Math.max(...ys) + 2] as [number, number] };
	// arg extremes: index of max u, min u, max v, min v (first point reaching the value)
	const ext = [-1, -1, -1, -1];
	const val = [-Infinity, Infinity, -Infinity, Infinity];
	const answers: number[] = [];
	const frame = (i: number, pair: [number, number] | null, done = false): GeoFrame => {
		const points: GPoint[] = pts.map((at, k) => {
			let mark: Mark | undefined = k > i ? 'muted' : undefined;
			if (pair && (k === pair[0] || k === pair[1])) mark = 'done';
			if (k === i && !done) mark = 'active';
			return { at, label: `${k}`, mark };
		});
		const scene: GeoFrame['scene'] = { points, view };
		if (i >= 0) {
			const box = [unrot(val[0], val[2]), unrot(val[0], val[3]), unrot(val[1], val[3]), unrot(val[1], val[2])];
			scene.polygons = [{ pts: box, mark: 'range' }];
			if (pair && pair[0] !== pair[1]) scene.segments = [{ a: pts[pair[0]], b: pts[pair[1]], mark: 'done' }];
		}
		return {
			scene,
			stats: [
				{ label: 'u = x + y', value: i < 0 ? '—' : `${val[1]}..${val[0]}` },
				{ label: 'v = x − y', value: i < 0 ? '—' : `${val[3]}..${val[2]}` },
				{ label: t.answer, value: i < 0 ? '—' : Math.max(val[0] - val[1], val[2] - val[3]), mark: 'done' },
			],
			legend: [
				...(done ? [] : [{ mark: 'active' as Mark, label: t.cur }]),
				{ mark: 'done', label: t.pair },
				{ mark: 'range', label: t.box },
				...(i < n - 1 ? [{ mark: 'muted' as Mark, label: t.later }] : []),
			],
		};
	};
	const pairOf = (): [number, number] => (val[0] - val[1] >= val[2] - val[3] ? [ext[0], ext[1]] : [ext[2], ext[3]]);
	yield { state: frame(-1, null), line: L.init, msg: 'start', vars: { n }, args: { n } };
	for (let i = 0; i < n; i++) {
		const [u, v] = rot(pts[i]);
		const changed: string[] = [];
		const better = [u > val[0], u < val[1], v > val[2], v < val[3]];
		const nv = [u, u, v, v];
		better.forEach((b, k) => {
			if (b) (val[k] = nv[k]), (ext[k] = i), changed.push(text.names[lang][k]);
		});
		const ans = Math.max(val[0] - val[1], val[2] - val[3]);
		answers.push(ans);
		const pair = pairOf();
		const args = { p: i, x: pts[i][0], y: pts[i][1], u, v, ru: val[0] - val[1], rv: val[2] - val[3], ans, a: pair[0], b: pair[1], changed: changed.join(text.and[lang]) };
		const msg = i === 0 ? 'first' : changed.length ? 'add' : 'same';
		yield { state: frame(i, i === 0 ? null : pair), line: changed.length ? L.upd : L.uv, msg, vars: { i, u, v }, args };
	}
	yield { state: frame(n - 1, n > 1 ? pairOf() : null, true), line: L.best, msg: 'done', vars: { n }, args: { n, answers: answers.join(' ') } };
}

export const messages: Messages = {
	en: {
		start: '{n} points arrive one at a time. After each one, print the largest Manhattan distance so far. Keep only four numbers: the largest and smallest u = x + y and v = x − y.',
		first: 'Point 0 = ({x}, {y}): u = {u}, v = {v}. It sets all four extremes; with one point the answer is 0.',
		add: 'Point {p} = ({x}, {y}): u = {u}, v = {v}. New {changed}. Answer max({ru}, {rv}) = {ans}, between points {a} and {b}.',
		same: 'Point {p} = ({x}, {y}): u = {u}, v = {v}, inside both ranges (inside the box): no extreme changes, the answer stays {ans}.',
		done: 'All {n} answers: {answers}. Each answer took O(1) work.',
	},
	vi: {
		start: '{n} điểm lần lượt đến. Sau mỗi điểm, in khoảng cách Manhattan lớn nhất đến lúc đó. Chỉ cần giữ bốn số: giá trị lớn nhất và nhỏ nhất của u = x + y và v = x − y.',
		first: 'Điểm 0 = ({x}, {y}): u = {u}, v = {v}. Nó đặt cả bốn giá trị cực trị; với một điểm, đáp án là 0.',
		add: 'Điểm {p} = ({x}, {y}): u = {u}, v = {v}. Cập nhật {changed}. Đáp án max({ru}, {rv}) = {ans}, giữa điểm {a} và điểm {b}.',
		same: 'Điểm {p} = ({x}, {y}): u = {u}, v = {v}, nằm trong cả hai khoảng (trong hình chữ nhật): không cực trị nào đổi, đáp án vẫn là {ans}.',
		done: 'Cả {n} đáp án: {answers}. Mỗi đáp án tốn O(1).',
	},
};

export const farthestDemo: EngineDemo<Pt[], GeoFrame> = {
	id: 'manhattan',
	code: FP_CODE,
	messages,
	errors: geoErrors,
	fields: [{ key: 'p', label: { en: 'Points (in arrival order)', vi: 'Các điểm (theo thứ tự đến)' }, hint: { en: 'pairs "x y", 1–10 points, -9..9', vi: 'các cặp "x y", 1–10 điểm, -9..9' } }],
	example: SAMPLE,
	random: (rnd) => {
		const n = randInt(rnd, 4, 8);
		return Array.from({ length: n }, () => [randInt(rnd, -7, 7), randInt(rnd, -7, 7)] as Pt);
	},
	format: (p) => ({ p: fmtPts(p) }),
	parse: (raw) => parsePoints(raw.p ?? '', 1, 10),
	run: (p, lang) => farthestRun(p, lang),
};

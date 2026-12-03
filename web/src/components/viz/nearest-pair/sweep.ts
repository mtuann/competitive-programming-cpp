/**
 * Nearest Pair page: the sweep of templates/geometry/closest-pair-sweep.cpp `closest_pair`, step by step on the
 * geometry engine. Points are relabelled 0..n-1 in (x, y) order, as the template's `ord` does.
 */
import template from '../../../../../templates/geometry/closest-pair-sweep.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineFinder, randInt, type EngineDemo } from '../kit/stepper/demo';
import { geoErrors } from '../engines/geometry/labels';
import type { GeoFrame, GPoint, GPolygon, GSegment, Pt } from '../engines/geometry/types';
import { fmtPt, fmtPts, parsePoints } from '../engines/geometry/demos/points';

export const SWEEP_CODE = extractBlock(template, 'ClosestPair closest_pair(const');

export const dist2 = (a: Pt, b: Pt) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
export const isqrt = (v: number) => {
	let r = Math.floor(Math.sqrt(v));
	while (r > 0 && r * r > v) r--;
	while ((r + 1) * (r + 1) <= v) r++;
	return r;
};
export const sortXY = (pts: Pt[]) => [...pts].sort((p, q) => p[0] - q[0] || p[1] - q[1]);

/** The worked example: 9 points, answer 10 between (-2, 0) and (1, 1). */
export const EXAMPLE: Pt[] = [
	[1, 1],
	[-5, 5],
	[4, 3],
	[-8, 2],
	[3, -4],
	[-1, 6],
	[-6, -3],
	[6, 0],
	[-2, 0],
];

const VIEW = { x: [-10, 10] as [number, number], y: [-10, 10] as [number, number] };

const text = {
	en: { strip: 'strip, ordered by y', cur: 'point p', inStrip: 'in the strip', window: 'checked now (in the window)', gone: 'left the strip', best: 'best pair so far', answer: 'the closest pair', band: 'strip x ≥ p.x − d' },
	vi: { strip: 'dải, sắp theo y', cur: 'điểm p', inStrip: 'trong dải', window: 'đang kiểm tra (trong cửa sổ)', gone: 'đã rời dải', best: 'cặp tốt nhất hiện tại', answer: 'cặp gần nhất', band: 'dải x ≥ p.x − d' },
} satisfies Record<Lang, Record<string, string>>;

export const sweepMessages: Messages = {
	en: {
		input: '{n} points. The sweep visits them from left to right and keeps a strip of recent points ordered by y.',
		sorted: 'Sort by (x, y) and relabel 0..{last}. Start with best = dist²(0, 1) = {best}.',
		point: 'Point {p} {pc}: d = ⌊√{best}⌋ = {d}. A point with x < {xl} is more than d away in x alone.',
		remove: '{q} {qc} has x < {xl}: dx > d, so dx² > best. It can never help a later point either: erase it.',
		window: 'Scan the strip from y = {ylo} to y = {yhi}: {cnt} point(s) in the window, {skip} strip point(s) outside it are never looked at.',
		better: 'dist²({q}, {p}) = {c} < {old}: new best pair ({q}, {p}).',
		worse: 'dist²({q}, {p}) = {c}, not below best = {best}: no change.',
		insert: 'Insert {p} into the strip with key y = {y}.',
		stop: 'best = 0: two equal points. Nothing can be closer; stop.',
		done: 'Done: the closest pair is {a} {ac} and {b} {bc}, squared distance {best}. The sweep computed {checks} distances instead of all {pairs} pairs.',
	},
	vi: {
		input: '{n} điểm. Đường quét đi qua chúng từ trái sang phải và giữ một dải các điểm gần đây, sắp theo y.',
		sorted: 'Sắp theo (x, y) và đánh số lại 0..{last}. Khởi đầu best = dist²(0, 1) = {best}.',
		point: 'Điểm {p} {pc}: d = ⌊√{best}⌋ = {d}. Một điểm có x < {xl} đã cách xa hơn d chỉ riêng theo x.',
		remove: '{q} {qc} có x < {xl}: dx > d nên dx² > best. Nó cũng không thể giúp điểm nào sau này: xóa khỏi dải.',
		window: 'Duyệt dải từ y = {ylo} đến y = {yhi}: {cnt} điểm trong cửa sổ, {skip} điểm của dải nằm ngoài cửa sổ không bao giờ bị xét.',
		better: 'dist²({q}, {p}) = {c} < {old}: cặp tốt nhất mới ({q}, {p}).',
		worse: 'dist²({q}, {p}) = {c}, không nhỏ hơn best = {best}: không đổi.',
		insert: 'Thêm {p} vào dải với khóa y = {y}.',
		stop: 'best = 0: có hai điểm trùng nhau. Không gì gần hơn được nữa; dừng.',
		done: 'Xong: cặp gần nhất là {a} {ac} và {b} {bc}, bình phương khoảng cách {best}. Đường quét chỉ tính {checks} khoảng cách thay vì cả {pairs} cặp.',
	},
};

export interface SweepCounts {
	checks: number;
	removed: number;
	best: number;
	pair: [number, number];
}

/** Runs closest_pair on the input; also used by the page's figures and tests. */
export function* closestPairSweep(input: Pt[], lang: Lang, counts?: SweepCounts): Generator<Step<GeoFrame>> {
	const t = text[lang];
	const L = lineFinder(SWEEP_CODE);
	const line = { sort: L('sort(ord.begin()'), init: L('ClosestPair best{'), d: L('long long d = isqrt'), erase: L('strip.erase('), scan: L('for (auto it = strip.lower_bound'), dist: L('long long c = dist2'), better: L('if (c < best.d2)'), insert: L('strip.insert('), loop: L('for (int k = 0'), ret: L('return best;') };
	const p = sortXY(input);
	const n = p.length;
	let best = dist2(p[0], p[1]);
	let pair: [number, number] = [0, 1];
	let left = 0;
	let checks = 0;
	const strip: number[] = [];
	const name = (i: number) => `${i}`;

	const frame = (o: { k?: number; d?: number; window?: boolean; gone?: number; check?: number; final?: boolean; input?: boolean }): GeoFrame => {
		const inStrip = new Set(strip);
		const points: GPoint[] = (o.input ? input : p).map((at, i) => {
			let mark: Mark | undefined;
			if (!o.input) {
				if (i < left) mark = 'muted';
				if (inStrip.has(i)) mark = 'visited';
				if (o.final) mark = i === pair[0] || i === pair[1] ? 'done' : 'muted';
				if (i === o.gone) mark = 'bad';
				if (i === o.check) mark = 'candidate';
				if (i === o.k) mark = 'active';
			}
			return { at, label: o.input ? undefined : name(i), mark };
		});
		const polygons: GPolygon[] = [];
		if (o.k !== undefined && o.d !== undefined) {
			const [x, y] = p[o.k];
			const xl = Math.max(VIEW.x[0], x - o.d);
			polygons.push({ pts: [[xl, VIEW.y[0]], [x, VIEW.y[0]], [x, VIEW.y[1]], [xl, VIEW.y[1]]], mark: 'range' });
			if (o.window) {
				const [lo, hi] = [Math.max(VIEW.y[0], y - o.d), Math.min(VIEW.y[1], y + o.d)];
				polygons.push({ pts: [[xl, lo], [x, lo], [x, hi], [xl, hi]], mark: 'candidate', fill: false });
			}
		}
		const segments: GSegment[] = [];
		if (!o.input) segments.push({ a: p[pair[0]], b: p[pair[1]], mark: 'done', dashed: !o.final });
		if (o.check !== undefined && o.k !== undefined) segments.push({ a: p[o.check], b: p[o.k], mark: 'active' });
		const chips = [...strip].sort((a, b) => p[a][1] - p[b][1] || a - b).map((i) => ({ text: name(i), sub: `y=${p[i][1]}`, mark: (i === o.check ? 'candidate' : i === o.gone ? 'bad' : 'visited') as Mark }));
		if (o.gone !== undefined) chips.push({ text: name(o.gone), sub: `y=${p[o.gone][1]}`, mark: 'bad' });
		chips.sort((a, b) => Number(a.sub.slice(2)) - Number(b.sub.slice(2)) || Number(a.text) - Number(b.text));
		return {
			scene: { points, segments, polygons, view: VIEW },
			panels: o.input ? [] : [{ title: t.strip, items: chips, ends: ['y ↓', 'y ↑'] }],
			stats: o.input
				? [{ label: 'n', value: input.length }]
				: [
						{ label: 'best = d²', value: best, mark: 'done' },
						{ label: 'd', value: o.d ?? isqrt(best) },
						{ label: 'checks', value: checks },
					],
			legend: o.input
				? []
				: o.final
					? [{ mark: 'done', label: t.answer }]
					: [
							{ mark: 'active', label: t.cur },
							{ mark: 'visited', label: t.inStrip },
							{ mark: 'candidate', label: t.window },
							{ mark: 'muted', label: t.gone },
							{ mark: 'range', label: t.band },
						],
		};
	};

	yield { state: frame({ input: true }), line: 1, msg: 'input', vars: { n } };
	yield { state: frame({}), line: line.init, msg: 'sorted', vars: { 'best.d2': best }, args: { best, last: n - 1 } };
	for (let k = 0; k < n; k++) {
		if (best === 0) {
			yield { state: frame({}), line: line.loop, msg: 'stop', vars: { k } };
			break;
		}
		const d = isqrt(best);
		const xl = p[k][0] - d;
		yield { state: frame({ k, d }), line: line.d, msg: 'point', vars: { k, d }, args: { p: name(k), pc: fmtPt(p[k]), best, xl } };
		while (p[left][0] < xl) {
			const q = left;
			strip.splice(strip.indexOf(q), 1);
			left++;
			yield { state: frame({ k, d, gone: q }), line: line.erase, msg: 'remove', vars: { left }, args: { q: name(q), qc: fmtPt(p[q]), xl } };
		}
		const win = [...strip].sort((a, b) => p[a][1] - p[b][1] || a - b).filter((i) => p[i][1] >= p[k][1] - d && p[i][1] <= p[k][1] + d);
		yield { state: frame({ k, d, window: true }), line: line.scan, msg: 'window', vars: { k, d }, args: { ylo: p[k][1] - d, yhi: p[k][1] + d, cnt: win.length, skip: strip.length - win.length } };
		for (const q of win) {
			const c = dist2(p[q], p[k]);
			checks++;
			const old = best;
			if (c < best) {
				best = c;
				pair = [q, k];
			}
			yield { state: frame({ k, d, window: true, check: q }), line: c < old ? line.better : line.dist, msg: c < old ? 'better' : 'worse', vars: { c, 'best.d2': best }, args: { q: name(q), p: name(k), old, best } };
		}
		strip.push(k);
		yield { state: frame({ k, d }), line: line.insert, msg: 'insert', vars: { 'strip.size()': strip.length }, args: { p: name(k), y: p[k][1] } };
	}
	if (counts) Object.assign(counts, { checks, removed: left, best, pair });
	yield { state: frame({ final: true }), line: line.ret, msg: 'done', vars: { 'best.d2': best }, args: { a: name(pair[0]), b: name(pair[1]), ac: fmtPt(p[pair[0]]), bc: fmtPt(p[pair[1]]), best, checks, pairs: (n * (n - 1)) / 2 } };
}

export const sweepLegend = text;

export const nearestPairDemo: EngineDemo<Pt[], GeoFrame> = {
	id: 'npair',
	code: SWEEP_CODE,
	messages: sweepMessages,
	errors: geoErrors,
	fields: [{ key: 'p', label: { en: 'Points', vi: 'Các điểm' }, hint: { en: 'pairs "x y", 2–12 points, -9..9', vi: 'các cặp "x y", 2–12 điểm, -9..9' } }],
	example: EXAMPLE,
	random: (rnd) => Array.from({ length: randInt(rnd, 5, 10) }, () => [randInt(rnd, -9, 9), randInt(rnd, -9, 9)] as Pt),
	format: (p) => ({ p: fmtPts(p) }),
	parse: (raw) => parsePoints(raw.p ?? '', 2, 12),
	run: (p, lang) => closestPairSweep(p, lang),
};

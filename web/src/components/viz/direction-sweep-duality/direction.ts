/**
 * Direction Sweep And Point-Line Duality page: the template's direction_sweep with the visit function of
 * triangle_with_area2, on the geometry engine. Two steps per event: the question at the direction of the pair
 * (signed doubled areas along the order), then the swap. Collinear points are allowed, as in the template.
 */
import template from '../../../../../templates/geometry/direction-sweep.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineFinder, parseNumbers, randInt, type EngineDemo } from '../kit/stepper/demo';
import { geoErrors } from '../engines/geometry/labels';
import { cross2, orient, sub, type GeoFrame, type GPoint, type GRay, type GTriangle, type Pt } from '../engines/geometry/types';
import { fmtPts, parsePoints } from '../engines/geometry/demos/points';

export const SWEEP_CODE = `${extractBlock(template, 'void direction_sweep(')}\n\n${extractBlock(template, 'bool triangle_with_area2(')}`;

export interface SweepInput {
	pts: Pt[];
	/** The wanted area S (an integer, as in the motivating problem). */
	s: number;
}

/** The worked example: five points, S = 3. */
export const EXAMPLE: SweepInput = {
	pts: [
		[0, 6],
		[2, 1],
		[3, 3],
		[4, 6],
		[6, 3],
	],
	s: 3,
};

export const sortPts = (pts: Pt[]): Pt[] => [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);

/** The pairs i < j of sorted points by direction, ties by (i, j): the template's sorted_pairs. */
export function sortedPairs(p: Pt[]): [number, number][] {
	const ev: [number, number][] = [];
	for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) ev.push([i, j]);
	return ev.sort(([a, b], [c, d]) => -cross2(sub(p[b], p[a]), sub(p[d], p[c])) || a - c || b - d);
}

export interface SweepEvent {
	i: number;
	j: number;
	/** Position of i before the swap (j is at k + 1). */
	k: number;
	d: Pt;
	before: number[];
	after: number[];
	/** Signed doubled area of (i, j, q) for every q, in the order `before`. */
	signed: number[];
}

/** Every event of the sweep; throws when the invariant (neighbors) fails. */
export function sweepEvents(pts: Pt[]): SweepEvent[] {
	const p = sortPts(pts);
	const ord = p.map((_, i) => i);
	return sortedPairs(p).map(([i, j]) => {
		const k = ord.indexOf(i);
		if (ord[k + 1] !== j) throw new Error('the pair is not adjacent');
		const before = [...ord];
		const signed = ord.map((q) => orient(p[i], p[j], p[q]) + 0);
		[ord[k], ord[k + 1]] = [j, i];
		return { i, j, k, d: sub(p[j], p[i]), before, after: [...ord], signed };
	});
}

/** triangle_with_area2: the event index and the three points, or null. */
export function findTriangle(pts: Pt[], area2: number): { event: number; tri: [number, number, number] } | null {
	const ev = sweepEvents(pts);
	for (let e = 0; e < ev.length; e++)
		for (const want of [area2, -area2]) {
			const t = ev[e].signed.indexOf(want);
			if (t >= 0) return { event: e, tri: [ev[e].i, ev[e].j, ev[e].before[t]] };
		}
	return null;
}

export const allAreas2 = (pts: Pt[]) => {
	const p = sortPts(pts);
	const out: { t: [number, number, number]; a: number }[] = [];
	for (let a = 0; a < p.length; a++) for (let b = a + 1; b < p.length; b++) for (let c = b + 1; c < p.length; c++) out.push({ t: [a, b, c], a: Math.abs(orient(p[a], p[b], p[c])) });
	return out;
};

export const num = (v: number) => String(v).replace('-', '−');
const vec = (v: Pt) => `(${num(v[0])}, ${num(v[1])})`;

const text = {
	en: { order: 'right to left; below: signed 2 × area', plain: 'order, right to left', pair: 'the base pair', hit: 'third point with doubled area 2S', line: 'line through the pair', event: 'event', ends: ['right', 'left'], swapped: 'just swapped', tri: 'triangle of area S' },
	vi: { order: 'phải sang trái; số dưới: 2 × diện tích', plain: 'thứ tự từ phải sang trái', pair: 'cặp điểm làm đáy', hit: 'điểm thứ ba có hai lần diện tích bằng 2S', line: 'đường thẳng qua cặp điểm', event: 'sự kiện', ends: ['phải', 'trái'], swapped: 'vừa đổi chỗ', tri: 'tam giác có diện tích S' },
} satisfies Record<Lang, Record<string, string | string[]>>;

export function* sweepRun({ pts, s }: SweepInput, lang: Lang): Generator<Step<GeoFrame>> {
	const t = text[lang];
	const ends = t.ends as [string, string];
	const L = lineFinder(SWEEP_CODE);
	const line = { start: L('iota(ord'), visit: L('if (it != ord.end()'), swap: L('swap(ord[k]'), hit: L('tri = {'), none: L('return found;') };
	const p = sortPts(pts);
	const ev = sweepEvents(pts);
	const need = 2 * s;
	const points = (marks: Record<number, Mark>): GPoint[] => p.map((at, i) => ({ at, label: `${i}`, mark: marks[i] }));
	const stats = (e: number) => [
		{ label: t.event as string, value: `${e}/${ev.length}` },
		{ label: '2S', value: need },
	];
	yield {
		state: { scene: { points: points({}) }, panels: [{ title: t.plain as string, items: p.map((_, i) => ({ text: `${i}` })), ends }], stats: stats(0), legend: [] },
		line: line.start,
		msg: 'start',
		vars: { n: p.length },
		args: { m: ev.length, s, need },
	};
	for (let e = 0; e < ev.length; e++) {
		const { i, j, k, d, before, after, signed } = ev[e];
		const pos = signed.indexOf(need);
		const at = pos >= 0 ? pos : signed.indexOf(-need);
		const third = at >= 0 ? before[at] : -1;
		const rays: GRay[] = [
			{ from: p[i], through: p[j], mark: 'active', dashed: true },
			{ from: p[j], through: p[i], mark: 'active', dashed: true },
		];
		const marks: Record<number, Mark> = { [i]: 'active', [j]: 'active' };
		if (third >= 0) marks[third] = 'done';
		const triangles: GTriangle[] = third >= 0 ? [{ a: p[i], b: p[j], c: p[third], mark: 'done' }] : [];
		yield {
			state: {
				scene: { points: points(marks), rays, triangles },
				panels: [{ title: t.order as string, items: before.map((q, x) => ({ text: `${q}`, sub: num(signed[x]), mark: marks[q] })), ends }],
				stats: stats(e + 1),
				legend: [{ mark: 'active', label: t.pair as string }, ...(third >= 0 ? [{ mark: 'done' as Mark, label: t.hit as string }] : [])],
			},
			line: third >= 0 ? line.hit : line.visit,
			msg: third >= 0 ? 'hit' : 'ask',
			vars: { k },
			args: { i, j, d: vec(d), k1: k + 1, q: third, need, neg: num(-need), v: at >= 0 ? num(signed[at]) : '', s },
		};
		if (third >= 0) return;
		yield {
			state: {
				scene: { points: points({ [i]: 'visited', [j]: 'visited' }), rays: rays.map((r) => ({ ...r, mark: 'visited' as Mark })) },
				panels: [{ title: t.plain as string, items: after.map((q) => ({ text: `${q}`, mark: q === i || q === j ? ('visited' as Mark) : undefined })), ends }],
				stats: stats(e + 1),
				legend: [{ mark: 'visited', label: t.swapped as string }],
			},
			line: line.swap,
			msg: 'swap',
			vars: { k },
			args: { i, j, k1: k + 1 },
		};
	}
	yield {
		state: { scene: { points: points({}) }, panels: [{ title: t.plain as string, items: [...p.keys()].reverse().map((q) => ({ text: `${q}` })), ends }], stats: stats(ev.length), legend: [] },
		line: line.none,
		msg: 'none',
		vars: {},
		args: { m: ev.length, s },
	};
}

export const messages: Messages = {
	en: {
		start: '{n} points, numbered after sorting by (x, y). That is the right-to-left order for a direction just after straight down. {m} pairs are sorted by direction; we look for area S = {s}, so for a doubled area of {need}.',
		ask: 'Direction {d}: points {i} and {j} are neighbors, at positions {k} and {k1}, both at distance 0 from their line. The signed doubled areas (the numbers under the points) never decrease along the order, so binary search for {need} and for {neg}: neither is there.',
		hit: 'Direction {d}: binary search finds {v} at point {q}. Triangle {i}, {j}, {q} has area {s}: stop.',
		swap: 'The direction turns past the pair: {i} and {j} swap, now {j} is at position {k} and {i} at {k1}. No other point moves.',
		none: 'All {m} pairs have swapped once, so the order is fully reversed. No triangle has area {s}: the answer is No.',
	},
	vi: {
		start: '{n} điểm, đánh số sau khi sắp theo (x, y). Đó chính là thứ tự từ phải sang trái của hướng ngay sau hướng thẳng xuống. {m} cặp điểm được sắp theo hướng; ta tìm diện tích S = {s}, tức hai lần diện tích bằng {need}.',
		ask: 'Hướng {d}: hai điểm {i} và {j} kề nhau, ở vị trí {k} và {k1}, đều cách đường thẳng qua chúng một khoảng 0. Hai lần diện tích có dấu (số dưới mỗi điểm) không giảm dọc theo thứ tự, nên tìm nhị phân {need} và {neg}: không có giá trị nào.',
		hit: 'Hướng {d}: tìm nhị phân thấy {v} ở điểm {q}. Tam giác {i}, {j}, {q} có diện tích {s}: dừng.',
		swap: 'Hướng quay qua cặp điểm này: {i} và {j} đổi chỗ, giờ {j} ở vị trí {k} và {i} ở vị trí {k1}. Không điểm nào khác di chuyển.',
		none: 'Cả {m} cặp đều đã đổi chỗ đúng một lần nên thứ tự bị đảo ngược hoàn toàn. Không tam giác nào có diện tích {s}: đáp án là No.',
	},
};

export const sweepErrors: Messages = {
	en: { ...geoErrors.en, distinct: 'The points must be distinct.', area: 'The area S must be a whole number from 1 to 162.' },
	vi: { ...geoErrors.vi, distinct: 'Các điểm phải khác nhau.', area: 'Diện tích S phải là số nguyên từ 1 đến 162.' },
};

export const sweepDemo: EngineDemo<SweepInput, GeoFrame> = {
	id: 'direction-sweep',
	code: SWEEP_CODE,
	messages,
	errors: sweepErrors,
	fields: [
		{ key: 'p', label: { en: 'Points', vi: 'Các điểm' }, hint: { en: 'pairs "x y", 3–6 distinct points, -9..9', vi: 'các cặp "x y", 3–6 điểm phân biệt, -9..9' } },
		{ key: 's', label: { en: 'Area S', vi: 'Diện tích S' }, size: 'narrow' },
	],
	example: EXAMPLE,
	random: (rnd) => {
		const n = randInt(rnd, 4, 6);
		const pts: Pt[] = [];
		while (pts.length < n) {
			const q: Pt = [randInt(rnd, 0, 8), randInt(rnd, 0, 8)];
			if (pts.every((a, x) => pts.every((b, y) => x >= y || orient(a, b, q) !== 0) && (a[0] !== q[0] || a[1] !== q[1]))) pts.push(q);
		}
		return { pts, s: randInt(rnd, 1, 12) };
	},
	format: ({ pts, s }) => ({ p: fmtPts(pts), s: `${s}` }),
	parse: (raw) => {
		const r = parsePoints(raw.p ?? '', 3, 6);
		if (!r.ok) return r;
		if (new Set(r.value.map((q) => `${q}`)).size !== r.value.length) return { ok: false, error: 'distinct' };
		const s = parseNumbers(raw.s ?? '');
		if (!s || s.length !== 1 || !Number.isInteger(s[0]) || s[0] < 1 || s[0] > 162) return { ok: false, error: 'area' };
		return { ok: true, value: { pts: r.value, s: s[0] } };
	},
	run: sweepRun,
};

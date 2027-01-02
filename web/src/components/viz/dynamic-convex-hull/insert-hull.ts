/**
 * Dynamic Convex Hull page: insertion into the upper chain of templates/geometry/insert-only-hull.cpp, then one
 * point-in-hull query, on the geometry engine. The upper chain is shown test by test; the lower chain (the same
 * code on the points (x, -y)) is updated in one step after it.
 */
import template from '../../../../../templates/geometry/insert-only-hull.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineFinder, randInt, type EngineDemo } from '../kit/stepper/demo';
import { geoErrors } from '../engines/geometry/labels';
import { orient, type GeoFrame, type GPoint, type GSegment, type Pt } from '../engines/geometry/types';
import { fmtPt, fmtPts, parsePoints, randPt } from '../engines/geometry/demos/points';

export const ADD_CODE = extractBlock(template, 'bool add(ll x, ll y) {');
const INSERT_HULL = extractBlock(template, 'UpperHull up, down;', '__int128 twice_area() const');
/** The code panel: UpperHull::add, then InsertHull's two members. */
export const HULL_CODE = `${ADD_CODE}\n\n// struct InsertHull\n${INSERT_HULL}`;

export interface HullInput {
	pts: Pt[];
	q: Pt;
}

/** Nine insertions (numbered from 1 in the page) and one query: the worked example. */
export const SAMPLE: HullInput = {
	pts: [
		[0, 0],
		[8, 0],
		[4, -3],
		[2, 4],
		[4, 5],
		[6, 3],
		[4, 1],
		[4, 8],
		[-2, 5],
	],
	q: [0, 6],
};

// ---- the template's chain on plain arrays ---------------------------------------------------------------------

const flip = (p: Pt): Pt => [p[0], 0 - p[1]];

/** UpperHull::covers. */
export function covers(h: Pt[], p: Pt): boolean {
	const r = h.findIndex((c) => c[0] >= p[0]);
	if (r < 0) return false;
	if (h[r][0] === p[0]) return p[1] <= h[r][1];
	return r > 0 && orient(h[r - 1], h[r], p) <= 0;
}

/** UpperHull::add: returns the new chain, the erased corners and the number of turn tests. */
export function addUpper(h: Pt[], p: Pt): { h: Pt[]; erased: Pt[]; changed: boolean; tests: number } {
	if (covers(h, p)) return { h, erased: [], changed: false, tests: 0 };
	const erased: Pt[] = h.filter((c) => c[0] === p[0]);
	const left = h.filter((c) => c[0] < p[0]);
	const right = h.filter((c) => c[0] > p[0]);
	let tests = 0;
	while (right.length >= 2) {
		tests++;
		if (orient(p, right[0], right[1]) < 0) break;
		erased.push(right.shift()!);
	}
	while (left.length >= 2) {
		tests++;
		if (orient(left[left.length - 2], left[left.length - 1], p) < 0) break;
		erased.push(left.pop()!);
	}
	return { h: [...left, p, ...right], erased, changed: true, tests };
}

export const addLower = (h: Pt[], p: Pt) => {
	const r = addUpper(h.map(flip), flip(p));
	return { ...r, h: r.h.map(flip), erased: r.erased.map(flip) };
};
export const contains = (up: Pt[], down: Pt[], q: Pt) => covers(up, q) && covers(down.map(flip), flip(q));

/** Strict upper chain from scratch (for the tests). */
export function staticUpper(pts: Pt[]): Pt[] {
	const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]).filter((p, i, a) => i + 1 === a.length || a[i + 1][0] !== p[0]);
	const h: Pt[] = [];
	for (const p of s) {
		while (h.length >= 2 && orient(h[h.length - 2], h[h.length - 1], p) >= 0) h.pop();
		h.push(p);
	}
	return h;
}

const text = {
	en: { cur: 'new point', chain: 'chains', bad: 'erased', up: 'upper chain', down: 'lower chain', ins: 'inserted', erased: 'erased from the upper chain', old: 'inside', q: 'query point', yes: 'inside or on the border', no: 'outside' },
	vi: { cur: 'điểm mới', chain: 'hai dây', bad: 'bị xóa', up: 'dây trên', down: 'dây dưới', ins: 'đã thêm', erased: 'đã xóa khỏi dây trên', old: 'nằm trong', q: 'điểm hỏi', yes: 'nằm trong hoặc trên biên', no: 'nằm ngoài' },
} satisfies Record<Lang, Record<string, string>>;

export function* insertRun({ pts, q }: HullInput, lang: Lang): Generator<Step<GeoFrame>> {
	const t = text[lang];
	const line = lineFinder(HULL_CODE);
	const L = {
		covers: line('if (covers(x, y)) return false;'),
		same: line('if (same != h.end()) erase(same);'),
		put: line('h.emplace(x, y)'),
		right: line('while (next(it) != h.end()'),
		left: line('while (it != h.begin()'),
		lower: line('b = down.add(x, -y)'),
		query: line('up.covers(x, y) && down.covers(x, -y)'),
	};
	let up: Pt[] = [];
	let down: Pt[] = [];
	let count = 0;
	let erasedTotal = 0;
	const id = (p: Pt) => `${pts.findIndex((c) => c[0] === p[0] && c[1] === p[1]) + 1}`;

	const frame = (o: { shown?: Pt[]; cur?: number; bad?: Pt[]; tri?: [Pt, Pt, Pt]; ask?: Pt; verdict?: boolean }): GeoFrame => {
		const shownUp = o.shown ?? up;
		const on = (h: Pt[], p: Pt) => h.some((c) => c[0] === p[0] && c[1] === p[1]);
		const last = o.cur ?? count - 1;
		const points: GPoint[] = pts.slice(0, last + 1).map((at, i) => {
			let mark: Mark | undefined = on(shownUp, at) || on(down, at) ? 'visited' : 'muted';
			if (o.bad && on(o.bad, at)) mark = 'bad';
			if (i === o.cur) mark = 'active';
			return { at, label: `${i + 1}`, mark };
		});
		if (o.ask) points.push({ at: o.ask, label: 'q', mark: o.verdict === undefined ? 'active' : o.verdict ? 'done' : 'bad' });
		const chain = (h: Pt[]): GSegment[] => h.slice(1).map((b, i) => ({ a: h[i], b, mark: 'visited' }));
		const segments = [...chain(shownUp), ...chain(down)];
		const chip = (h: Pt[]) => h.map((p) => ({ text: id(p), sub: `${p[0]},${p[1]}`, mark: (o.bad && on(o.bad, p) ? 'bad' : 'visited') as Mark }));
		return {
			scene: { points, segments, triangles: o.tri ? [{ a: o.tri[0], b: o.tri[1], c: o.tri[2] }] : [] },
			panels: [
				{ title: t.up, items: chip(shownUp) },
				{ title: t.down, items: down.map((p) => ({ text: id(p), sub: `${p[0]},${p[1]}`, mark: 'visited' as Mark })) },
			],
			stats: [
				{ label: t.ins, value: count },
				{ label: t.erased, value: erasedTotal },
			],
			legend: o.ask
				? [
						{ mark: 'visited', label: t.chain },
						{ mark: 'done', label: `q: ${t.yes}` },
						{ mark: 'bad', label: `q: ${t.no}` },
					]
				: [
						{ mark: 'active', label: t.cur },
						{ mark: 'visited', label: t.chain },
						{ mark: 'bad', label: t.bad },
						{ mark: 'muted', label: t.old },
					],
		};
	};

	for (let i = 0; i < pts.length; i++) {
		const p = pts[i];
		const args = { p: i + 1, pc: fmtPt(p) };
		const lowerMsg = (): Step<GeoFrame> => {
			const d = addLower(down, p);
			down = d.h;
			count = i + 1;
			return {
				state: frame({ cur: i }),
				line: L.lower,
				msg: !d.changed ? 'low.same' : d.erased.length ? 'low.erase' : 'low.add',
				vars: { x: p[0], '-y': 0 - p[1] },
				args: { ...args, gone: d.erased.map(id).join(', ') },
			};
		};
		if (covers(up, p)) {
			yield { state: frame({ cur: i }), line: L.covers, msg: 'covered', vars: { x: p[0], y: p[1] }, args };
			yield lowerMsg();
			continue;
		}
		const same = up.find((c) => c[0] === p[0]);
		if (same) {
			erasedTotal++;
			yield { state: frame({ cur: i, bad: [same] }), line: L.same, msg: 'same', vars: { x: p[0], y: p[1] }, args: { ...args, old: id(same) } };
			up = up.filter((c) => c !== same);
		}
		const outside = up.length > 0 && (p[0] < up[0][0] || p[0] > up[up.length - 1][0]);
		up = [...up.filter((c) => c[0] < p[0]), p, ...up.filter((c) => c[0] > p[0])];
		yield { state: frame({ cur: i }), line: L.put, msg: up.length === 1 ? 'put.first' : outside ? 'put.end' : 'put', vars: { x: p[0], y: p[1] }, args };
		for (const side of ['right', 'left'] as const) {
			for (;;) {
				const k = up.indexOf(p);
				const tri: Pt[] = side === 'right' ? up.slice(k, k + 3) : up.slice(Math.max(0, k - 2), k + 1);
				if (tri.length < 3) break;
				const [a, b, c] = tri as [Pt, Pt, Pt];
				const cr = orient(a, b, c);
				const keep = cr < 0;
				if (!keep) erasedTotal++;
				yield {
					state: frame({ cur: i, tri: [a, b, c], bad: keep ? [] : [b] }),
					line: side === 'right' ? L.right : L.left,
					msg: keep ? 'keep' : cr === 0 ? 'pop.flat' : 'pop',
					vars: { cross: cr },
					args: { a: id(a), b: id(b), c: id(c), cross: cr },
				};
				if (keep) break;
				up = up.filter((v) => v !== b);
			}
		}
		yield lowerMsg();
	}
	const a = covers(up, q);
	const b = covers(down.map(flip), flip(q));
	yield {
		state: frame({ ask: q, verdict: a && b }),
		line: L.query,
		msg: a && b ? 'q.yes' : a ? 'q.low' : b ? 'q.up' : 'q.none',
		vars: { 'up.covers': String(a), 'down.covers': String(b) },
		args: { qc: fmtPt(q), ans: a && b ? 'YES' : 'NO' },
	};
}

export const messages: Messages = {
	en: {
		'put.first': 'Point {p} {pc} is the first one: it is the whole upper chain.',
		covered: 'Point {p} {pc} is on or below the upper chain: the upper chain does not change.',
		same: 'Corner {old} has the same x as the new point {p} {pc} and is lower: erase it.',
		put: 'Point {p} {pc} is above the upper chain: insert it between its two neighbors.',
		'put.end': 'Point {p} {pc} is outside the x-range of the upper chain: it becomes the new end.',
		keep: 'Turn {a} → {b} → {c}: cross = {cross} < 0, a right turn. Corner {b} stays, and every corner behind it stays too.',
		pop: 'Turn {a} → {b} → {c}: cross = {cross} > 0, a left turn. Corner {b} is now below the chain: erase it and test the next one.',
		'pop.flat': 'Turn {a} → {b} → {c}: cross = 0, the three points are collinear. {b} is no longer a corner: erase it and test the next one.',
		'low.same': 'Lower chain, same code with (x, −y): point {p} is on or above it, nothing changes.',
		'low.add': 'Lower chain, same code with (x, −y): point {p} becomes a corner.',
		'low.erase': 'Lower chain, same code with (x, −y): point {p} becomes a corner and erases {gone}.',
		'q.yes': 'Query {qc}: on or below the upper chain and on or above the lower chain. Answer {ans}.',
		'q.low': 'Query {qc}: on or below the upper chain, but below the lower chain. Answer {ans}.',
		'q.up': 'Query {qc}: on or above the lower chain, but above the upper chain. Answer {ans}.',
		'q.none': 'Query {qc}: x is outside the range of both chains. Answer {ans}.',
	},
	vi: {
		'put.first': 'Điểm {p} {pc} là điểm đầu tiên: nó là toàn bộ dây trên.',
		covered: 'Điểm {p} {pc} không nằm phía trên dây trên: dây trên không đổi.',
		same: 'Đỉnh {old} có cùng x với điểm mới {p} {pc} và thấp hơn: xóa nó.',
		put: 'Điểm {p} {pc} nằm phía trên dây trên: chèn nó vào giữa hai láng giềng.',
		'put.end': 'Điểm {p} {pc} nằm ngoài khoảng x của dây trên: nó trở thành đầu mút mới.',
		keep: 'Ngoặt {a} → {b} → {c}: cross = {cross} < 0, rẽ phải. Đỉnh {b} ở lại, và mọi đỉnh phía sau nó cũng ở lại.',
		pop: 'Ngoặt {a} → {b} → {c}: cross = {cross} > 0, rẽ trái. Đỉnh {b} giờ nằm dưới dây: xóa nó rồi kiểm tra đỉnh kế tiếp.',
		'pop.flat': 'Ngoặt {a} → {b} → {c}: cross = 0, ba điểm thẳng hàng. {b} không còn là đỉnh: xóa nó rồi kiểm tra đỉnh kế tiếp.',
		'low.same': 'Dây dưới, cùng đoạn code với (x, −y): điểm {p} không nằm dưới dây, không đổi gì.',
		'low.add': 'Dây dưới, cùng đoạn code với (x, −y): điểm {p} trở thành một đỉnh.',
		'low.erase': 'Dây dưới, cùng đoạn code với (x, −y): điểm {p} trở thành một đỉnh và xóa {gone}.',
		'q.yes': 'Truy vấn {qc}: không nằm phía trên dây trên và không nằm phía dưới dây dưới. Đáp án {ans}.',
		'q.low': 'Truy vấn {qc}: không nằm phía trên dây trên, nhưng nằm dưới dây dưới. Đáp án {ans}.',
		'q.up': 'Truy vấn {qc}: không nằm dưới dây dưới, nhưng nằm phía trên dây trên. Đáp án {ans}.',
		'q.none': 'Truy vấn {qc}: x nằm ngoài khoảng của cả hai dây. Đáp án {ans}.',
	},
};

export const insertDemo: EngineDemo<HullInput, GeoFrame> = {
	id: 'dyn-hull',
	code: HULL_CODE,
	messages,
	errors: geoErrors,
	fields: [
		{ key: 'p', label: { en: 'Points (insertion order)', vi: 'Các điểm (theo thứ tự thêm)' }, hint: { en: 'pairs "x y", 1–10 points, -9..9', vi: 'các cặp "x y", 1–10 điểm, -9..9' } },
		{ key: 'q', label: { en: 'Query point', vi: 'Điểm hỏi' }, size: 'narrow' },
	],
	example: SAMPLE,
	random: (rnd) => ({ pts: Array.from({ length: randInt(rnd, 5, 9) }, () => randPt(rnd)), q: randPt(rnd) }),
	format: ({ pts, q }) => ({ p: fmtPts(pts), q: fmtPts([q]) }),
	parse: (raw) => {
		const p = parsePoints(raw.p ?? '', 1, 10);
		if (!p.ok) return p;
		const q = parsePoints(raw.q ?? '', 1, 1);
		if (!q.ok) return { ok: false, error: q.error === 'range' ? 'range' : 'point' };
		return { ok: true, value: { pts: p.value, q: q.value[0] } };
	},
	run: insertRun,
};

/**
 * Counting Geometry page: `count_right_triangles` of templates/geometry/direction-counting.cpp on the geometry
 * engine. For each anchor: its line-direction classes, then every pair of perpendicular classes found
 * (each pair once, from the smaller key), adding c1 * c2 right triangles with the right angle at the anchor.
 */
import template from '../../../../../templates/geometry/direction-counting.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineFinder, randInt, type EngineDemo, type ParseResult } from '../kit/stepper/demo';
import { geoErrors } from '../engines/geometry/labels';
import type { GeoFrame, GPoint, GRay, GSegment, Pt } from '../engines/geometry/types';
import { fmtPt, fmtPts, parsePoints } from '../engines/geometry/demos/points';

export const RIGHT_CODE = extractBlock(template, 'long long count_right_triangles(');

export type Dir = [number, number];
const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

/** line_dir: reduced by the gcd, sign fixed by dx > 0, or dx = 0 and dy > 0. */
export function lineDir(dx: number, dy: number): Dir {
	const g = gcd(Math.abs(dx), Math.abs(dy));
	let [x, y] = [dx / g, dy / g];
	if (x < 0 || (x === 0 && y < 0)) [x, y] = [-x, -y];
	return [x + 0, y + 0];
}
export const perp = (d: Dir): Dir => lineDir(-d[1], d[0]);
export const less = (a: Dir, b: Dir) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
const same = (a: Dir, b: Dir) => a[0] === b[0] && a[1] === b[1];
export const fmtDir = (d: Dir) => `(${d[0]}, ${d[1]})`;

export interface DirClass {
	d: Dir;
	members: number[];
}

/** direction_classes: the other points grouped by line direction from p[a], in sorted key order. */
export function classesOf(p: Pt[], a: number): DirClass[] {
	const out: DirClass[] = [];
	const items = p
		.map((q, j) => ({ j, d: lineDir(q[0] - p[a][0], q[1] - p[a][1]) }))
		.filter((t) => t.j !== a)
		.sort((u, v) => (less(u.d, v.d) ? -1 : less(v.d, u.d) ? 1 : u.j - v.j));
	for (const t of items) {
		if (!out.length || !same(out[out.length - 1].d, t.d)) out.push({ d: t.d, members: [] });
		out[out.length - 1].members.push(t.j);
	}
	return out;
}

/** O(n^3) definition: a zero dot product at one corner. */
export function bruteRight(p: Pt[]): number {
	const at = (a: number, b: number, c: number) => (p[b][0] - p[a][0]) * (p[c][0] - p[a][0]) + (p[b][1] - p[a][1]) * (p[c][1] - p[a][1]) === 0;
	let c = 0;
	for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) for (let k = j + 1; k < p.length; k++) if (at(i, j, k) || at(j, i, k) || at(k, i, j)) c++;
	return c;
}

/** The worked example: PRAVO sample 3, answer 7. */
export const EXAMPLE: Pt[] = [
	[-1, 1],
	[-1, 0],
	[0, 0],
	[1, 0],
	[1, 1],
];
export const nameOf = (i: number) => String.fromCharCode(65 + i);

const text = {
	en: { anchor: 'anchor', cls: 'line directions from the anchor (key ×count)', leg1: 'class d', leg2: 'class perp(d)', other: 'other points', line: 'the two lines' },
	vi: { anchor: 'điểm neo', cls: 'các hướng đường thẳng từ điểm neo (khóa ×số điểm)', leg1: 'lớp d', leg2: 'lớp perp(d)', other: 'các điểm khác', line: 'hai đường thẳng' },
} satisfies Record<Lang, Record<string, string>>;

export const rightMessages: Messages = {
	en: {
		input: '{n} distinct points. Brute force would test all {triples} triples.',
		anchor: 'Anchor {a} {ac}: the {m} other points fall into {k} line direction(s). A right angle at {a} needs one point from each of two perpendicular classes.',
		match: '{d} ×{c1} and its perpendicular {q} ×{c2}: {c1} · {c2} = {prod} right triangle(s) with the right angle at {a}. total = {total}.',
		none: 'No class at {a} has its perpendicular class present: no right angle at {a}. total = {total}.',
		done: 'Done: {total} right triangles, each counted once at its right-angle vertex.',
	},
	vi: {
		input: '{n} điểm phân biệt. Vét cạn sẽ thử cả {triples} bộ ba.',
		anchor: 'Điểm neo {a} {ac}: {m} điểm còn lại chia thành {k} hướng đường thẳng. Một góc vuông tại {a} cần mỗi lớp trong hai lớp vuông góc góp một điểm.',
		match: '{d} ×{c1} và lớp vuông góc {q} ×{c2}: {c1} · {c2} = {prod} tam giác vuông có góc vuông tại {a}. total = {total}.',
		none: 'Tại {a} không lớp nào có lớp vuông góc với nó: không có góc vuông tại {a}. total = {total}.',
		done: 'Xong: {total} tam giác vuông, mỗi tam giác được đếm một lần tại đỉnh góc vuông của nó.',
	},
};

function viewOf(p: Pt[]) {
	const xs = p.map((q) => q[0]);
	const ys = p.map((q) => q[1]);
	const span = (v: number[]): [number, number] => {
		let [lo, hi] = [Math.min(...v) - 1, Math.max(...v) + 1];
		while (hi - lo < 6) (lo -= 1), (hi += 1);
		return [lo, hi];
	};
	return { x: span(xs), y: span(ys) };
}

export function* rightTriangles(p: Pt[], lang: Lang): Generator<Step<GeoFrame>> {
	const t = text[lang];
	const L = lineFinder(RIGHT_CODE);
	const line = { cls: L('direction_classes(p, a)'), perp: L('Dir q = perp(d)'), add: L('total += c * it->second'), ret: L('return total;') };
	const view = viewOf(p);
	const n = p.length;
	let total = 0;

	const frame = (o: { a?: number; cls?: DirClass[]; d?: DirClass; q?: DirClass; final?: boolean; input?: boolean }): GeoFrame => {
		const in1 = new Set(o.d?.members ?? []);
		const in2 = new Set(o.q?.members ?? []);
		const points: GPoint[] = p.map((at, i) => {
			let mark: Mark | undefined;
			if (o.a !== undefined) mark = i === o.a ? 'active' : in1.has(i) ? 'candidate' : in2.has(i) ? 'done' : 'muted';
			return { at, label: nameOf(i), mark };
		});
		const segments: GSegment[] = [];
		const rays: GRay[] = [];
		if (o.a !== undefined) {
			const A = p[o.a];
			p.forEach((q, i) => {
				if (i !== o.a) segments.push({ a: A, b: q, mark: in1.has(i) ? 'candidate' : in2.has(i) ? 'done' : 'muted' });
			});
			for (const c of [o.d, o.q]) {
				if (!c) continue;
				rays.push({ from: A, through: [A[0] + c.d[0], A[1] + c.d[1]], mark: 'range', dashed: true });
				rays.push({ from: A, through: [A[0] - c.d[0], A[1] - c.d[1]], mark: 'range', dashed: true });
			}
		}
		const chips = (o.cls ?? []).map((c) => ({ text: fmtDir(c.d), sub: `×${c.members.length}`, mark: (c === o.d ? 'candidate' : c === o.q ? 'done' : 'visited') as Mark }));
		return {
			scene: { points, segments, rays, view },
			panels: o.cls ? [{ title: t.cls, items: chips }] : [],
			stats: o.input ? [{ label: 'n', value: n }] : [{ label: 'total', value: total, mark: 'done' }],
			legend:
				o.a === undefined
					? []
					: [
							{ mark: 'active', label: t.anchor },
							{ mark: 'candidate', label: t.leg1 },
							{ mark: 'done', label: t.leg2 },
							{ mark: 'muted', label: t.other },
							{ mark: 'range', label: t.line },
						],
		};
	};

	yield { state: frame({ input: true }), line: 1, msg: 'input', vars: { n }, args: { n, triples: (n * (n - 1) * (n - 2)) / 6 } };
	for (let a = 0; a < n; a++) {
		const cls = classesOf(p, a);
		yield { state: frame({ a, cls }), line: line.cls, msg: 'anchor', vars: { a, 'cls.size()': cls.length }, args: { a: nameOf(a), ac: fmtPt(p[a]), m: n - 1, k: cls.length } };
		let found = false;
		for (const c of cls) {
			const q = perp(c.d);
			if (!less(c.d, q)) continue;
			const other = cls.find((x) => same(x.d, q));
			if (!other) continue;
			found = true;
			const prod = c.members.length * other.members.length;
			total += prod;
			yield { state: frame({ a, cls, d: c, q: other }), line: line.add, msg: 'match', vars: { a, c: c.members.length, 'it->second': other.members.length, total }, args: { a: nameOf(a), d: fmtDir(c.d), q: fmtDir(q), c1: c.members.length, c2: other.members.length, prod, total } };
		}
		if (!found) yield { state: frame({ a, cls }), line: line.perp, msg: 'none', vars: { a, total }, args: { a: nameOf(a), total } };
	}
	yield { state: frame({ final: true }), line: line.ret, msg: 'done', vars: { total }, args: { total } };
}

export const rightErrors: Messages = {
	en: { ...geoErrors.en, distinct: 'The points must be pairwise distinct.' },
	vi: { ...geoErrors.vi, distinct: 'Các điểm phải đôi một phân biệt.' },
};

export function parseDistinct(raw: string): ParseResult<Pt[]> {
	const r = parsePoints(raw, 3, 10);
	if (!r.ok) return r;
	const seen = new Set(r.value.map((q) => `${q[0]},${q[1]}`));
	if (seen.size !== r.value.length) return { ok: false, error: 'distinct' };
	return r;
}

function randomPoints(rnd: () => number): Pt[] {
	const n = randInt(rnd, 4, 8);
	const seen = new Set<string>();
	const out: Pt[] = [];
	while (out.length < n) {
		const q: Pt = [randInt(rnd, -3, 3), randInt(rnd, -3, 3)];
		const k = `${q[0]},${q[1]}`;
		if (!seen.has(k)) seen.add(k), out.push(q);
	}
	return out;
}

export const rightDemo: EngineDemo<Pt[], GeoFrame> = {
	id: 'rtri',
	code: RIGHT_CODE,
	messages: rightMessages,
	errors: rightErrors,
	fields: [{ key: 'p', label: { en: 'Points', vi: 'Các điểm' }, hint: { en: 'pairs "x y", 3–10 distinct points, -9..9', vi: 'các cặp "x y", 3–10 điểm phân biệt, -9..9' } }],
	example: EXAMPLE,
	random: randomPoints,
	format: (p) => ({ p: fmtPts(p) }),
	parse: (raw) => parseDistinct(raw.p ?? ''),
	run: (p, lang) => rightTriangles(p, lang),
};

/**
 * Point Location Test on the geometry engine: one directed line a -> b and several query points p; per query
 * the two vectors u = b - a, v = p - a, then the sign of cross(u, v) (the signed triangle a, b, p).
 * Code panel: the cross function and the query loop of solutions/geometry/vector-orientation/pointlocationtest.cpp.
 */
import solution from '../../../../../solutions/geometry/vector-orientation/pointlocationtest.cpp?raw';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineFinder, type EngineDemo } from '../kit/stepper/demo';
import type { Mark } from '../kit/marks';
import { geoErrors, geoLabels } from '../engines/geometry/labels';
import { fitView, onSegment, same, type GeoFrame, type GPoint, type GTriangle, type Pt } from '../engines/geometry/types';
import { fmtPt, fmtPts, parsePoints, randPt } from '../engines/geometry/demos/points';

const crossLine = solution.split('\n').find((l) => l.startsWith('__int128 cross('))!;
export const PLT_CODE = `${crossLine}\n\n${extractBlock(solution, 'while (t--)')}`;
const L = lineFinder(PLT_CODE);
const LINE = { cross: L('__int128 cross('), loop: L('while (t--)'), read: L('cin >> a.x'), c: L('__int128 c = cross'), left: L('LEFT'), right: L('RIGHT'), touch: L('TOUCH') };

export interface PltInput {
	/** a and b, the directed line */
	line: [Pt, Pt];
	/** query points p (1..6), drawn as q1, q2, ... */
	qs: Pt[];
}

export type Verdict = 'LEFT' | 'RIGHT' | 'TOUCH';
export const verdictOf = (c: number): Verdict => (c > 0 ? 'LEFT' : c < 0 ? 'RIGHT' : 'TOUCH');
const markOf = (v: Verdict): Mark => (v === 'LEFT' ? 'done' : v === 'RIGHT' ? 'bad' : 'muted');

/** One query worked out: the numbers the page prints. */
export function solveQuery(a: Pt, b: Pt, p: Pt) {
	const u: Pt = [b[0] - a[0], b[1] - a[1]];
	const v: Pt = [p[0] - a[0], p[1] - a[1]];
	const c = u[0] * v[1] - u[1] * v[0];
	return { u, v, c, verdict: verdictOf(c), onSeg: onSegment(a, b, p) };
}

/** Independent check: the 3x3 determinant on absolute coordinates (BigInt, exact for any size). */
export function bruteVerdict(a: Pt, b: Pt, p: Pt): Verdict {
	const [x1, y1, x2, y2, x3, y3] = [a[0], a[1], b[0], b[1], p[0], p[1]].map(BigInt);
	const d = x1 * y2 - x2 * y1 + x2 * y3 - x3 * y2 + x3 * y1 - x1 * y3;
	return d > 0n ? 'LEFT' : d < 0n ? 'RIGHT' : 'TOUCH';
}

const text = {
	en: { left: 'left of a → b', line: 'the line through a, b', u: 'u = b − a', v: 'v = p − a', out: 'output' },
	vi: { left: 'bên trái a → b', line: 'đường thẳng qua a, b', u: 'u = b − a', v: 'v = p − a', out: 'kết quả' },
} satisfies Record<Lang, Record<string, string>>;

export function* pointLocation(input: PltInput, lang: Lang): Generator<Step<GeoFrame>> {
	const [a, b] = input.line;
	const qs = input.qs;
	const t = text[lang];
	const g = geoLabels[lang];
	// one fixed view for every frame, so the picture does not jump between queries
	const view = fitView({ points: [a, b, ...qs].map((at) => ({ at })) });
	const answers: (Verdict | undefined)[] = qs.map(() => undefined);
	const outChips = () => answers.map((v, k) => ({ label: `${k + 1}`, value: v ?? '?', mark: v ? markOf(v) : undefined }));

	const frame = (o: { cur?: number; showV?: boolean; tri?: boolean; all?: boolean }): GeoFrame => {
		const points: GPoint[] = [
			{ at: a, label: 'a', mark: 'visited', dir: 'sw' },
			{ at: b, label: 'b', mark: 'visited', dir: 'ne' },
			...qs.map((at, k): GPoint => ({ at, label: `q${k + 1}`, mark: k === o.cur ? 'active' : answers[k] ? markOf(answers[k]!) : undefined, dir: 'n' })),
		];
		const triangles: GTriangle[] = [];
		if (o.tri && o.cur !== undefined) triangles.push({ a, b, c: qs[o.cur] });
		if (o.all) qs.forEach((p, k) => answers[k] !== 'TOUCH' && triangles.push({ a, b, c: p }));
		const segments: { a: Pt; b: Pt; mark: Mark; arrow: boolean; label?: string }[] = [{ a, b, mark: 'visited', arrow: true }];
		if (o.showV && o.cur !== undefined) segments.push({ a, b: qs[o.cur], mark: 'candidate', arrow: true, label: 'v' });
		const legend = o.tri || o.all
			? [{ mark: 'done' as Mark, label: `LEFT: ${g.ccw}` }, { mark: 'bad' as Mark, label: `RIGHT: ${g.cw}` }, { mark: 'muted' as Mark, label: `TOUCH: ${g.collinear}` }]
			: [{ mark: 'range' as Mark, label: t.left }, { mark: 'visited' as Mark, label: t.u }, ...(o.showV ? [{ mark: 'candidate' as Mark, label: t.v }] : [])];
		return {
			scene: {
				view,
				points,
				segments,
				rays: [
					{ from: b, through: [2 * b[0] - a[0], 2 * b[1] - a[1]], dashed: true, mark: 'muted' },
					{ from: a, through: [2 * a[0] - b[0], 2 * a[1] - b[1]], dashed: true, mark: 'muted' },
				],
				halfPlanes: o.tri || o.all ? [] : [{ a, b, mark: 'range' }],
				triangles,
			},
			stats: outChips(),
			legend,
		};
	};

	yield { state: frame({}), line: LINE.loop, msg: 'init', vars: { t: qs.length }, args: { a: fmtPt(a), b: fmtPt(b) } };
	for (let k = 0; k < qs.length; k++) {
		const p = qs[k];
		const q = solveQuery(a, b, p);
		yield {
			state: frame({ cur: k, showV: true }),
			line: LINE.c,
			msg: 'vec',
			vars: { k: k + 1 },
			args: { p: fmtPt(p), q: `q${k + 1}`, u: fmtPt(q.u), v: fmtPt(q.v) },
		};
		answers[k] = q.verdict;
		const msg = q.verdict === 'TOUCH' ? (q.onSeg ? 'touch.in' : 'touch.out') : q.verdict === 'LEFT' ? 'left' : 'right';
		yield {
			state: frame({ cur: k, tri: true }),
			line: q.verdict === 'LEFT' ? LINE.left : q.verdict === 'RIGHT' ? LINE.right : LINE.touch,
			msg,
			vars: { k: k + 1, c: q.c },
			args: { ux: q.u[0], uy: q.u[1], vx: q.v[0], vy: q.v[1], p: `q${k + 1}` },
		};
	}
	yield { state: frame({ all: true }), line: LINE.loop, msg: 'done', vars: {}, args: { out: answers.join(' ') } };
}

export const pltMessages: Messages = {
	en: {
		init: 'The directed line goes from a = {a} to b = {b}. Its left side is shaded; each query asks on which side p lies.',
		vec: 'Query {k}: p = {q} = {p}. Both vectors start at a: u = b − a = {u} and v = p − a = {v}.',
		left: 'cross(u, v) = {ux}·{vy} − {uy}·{vx} = {c} > 0: turning from u to v is counter-clockwise, so {p} is LEFT. The triangle a, b, {p} has positive signed area.',
		right: 'cross(u, v) = {ux}·{vy} − {uy}·{vx} = {c} < 0: turning from u to v is clockwise, so {p} is RIGHT. The signed area is negative.',
		'touch.in': 'cross(u, v) = {ux}·{vy} − {uy}·{vx} = 0: u and v are parallel, {p} lies on the line (here even between a and b). Output TOUCH.',
		'touch.out': 'cross(u, v) = {ux}·{vy} − {uy}·{vx} = 0: {p} is on the line through a and b, outside the segment. Still TOUCH: the problem asks about the infinite line.',
		done: 'All queries answered: {out}. One cross product per query, no division, no floating point.',
	},
	vi: {
		init: 'Đường thẳng có hướng đi từ a = {a} đến b = {b}. Phía bên trái được tô màu; mỗi truy vấn hỏi p nằm ở phía nào.',
		vec: 'Truy vấn {k}: p = {q} = {p}. Hai vectơ cùng gốc a: u = b − a = {u} và v = p − a = {v}.',
		left: 'cross(u, v) = {ux}·{vy} − {uy}·{vx} = {c} > 0: quay từ u sang v là ngược chiều kim đồng hồ, nên {p} ở bên trái (LEFT). Tam giác a, b, {p} có diện tích có dấu dương.',
		right: 'cross(u, v) = {ux}·{vy} − {uy}·{vx} = {c} < 0: quay từ u sang v là cùng chiều kim đồng hồ, nên {p} ở bên phải (RIGHT). Diện tích có dấu âm.',
		'touch.in': 'cross(u, v) = {ux}·{vy} − {uy}·{vx} = 0: u và v cùng phương, {p} nằm trên đường thẳng (ở đây còn nằm giữa a và b). In TOUCH.',
		'touch.out': 'cross(u, v) = {ux}·{vy} − {uy}·{vx} = 0: {p} nằm trên đường thẳng qua a và b, ngoài đoạn. Vẫn là TOUCH: bài hỏi về đường thẳng vô hạn.',
		done: 'Đã trả lời mọi truy vấn: {out}. Mỗi truy vấn một tích có hướng, không phép chia, không số thực.',
	},
};

export const PLT_EXAMPLE: PltInput = {
	line: [
		[1, 1],
		[5, 3],
	],
	qs: [
		[2, 3],
		[4, 1],
		[3, 2],
		[7, 4],
	],
};

export const pointLocationDemo: EngineDemo<PltInput, GeoFrame> = {
	id: 'plt',
	code: PLT_CODE,
	messages: pltMessages,
	errors: geoErrors,
	fields: [
		{ key: 'ab', label: { en: 'Line a, b', vi: 'Đường thẳng a, b' }, hint: { en: '2 pairs "x y", -9..9', vi: '2 cặp "x y", -9..9' } },
		{ key: 'p', label: { en: 'Query points p', vi: 'Các điểm truy vấn p' }, hint: { en: '1 to 6 pairs "x y"', vi: '1 đến 6 cặp "x y"' } },
	],
	example: PLT_EXAMPLE,
	random: (rnd) => {
		let a: Pt, b: Pt;
		do {
			a = randPt(rnd, 6);
			b = randPt(rnd, 6);
		} while (same(a, b));
		const n = 3 + Math.floor(rnd() * 3);
		const qs: Pt[] = [];
		for (let k = 0; k < n; k++) {
			// one query in three on the line (when it stays inside the grid), the rest anywhere
			const m = Math.floor(rnd() * 5) - 2;
			const on: Pt = [a[0] + m * (b[0] - a[0]), a[1] + m * (b[1] - a[1])];
			qs.push(rnd() < 0.34 && Math.abs(on[0]) <= 9 && Math.abs(on[1]) <= 9 ? on : randPt(rnd, 7));
		}
		return { line: [a, b], qs };
	},
	format: (i) => ({ ab: fmtPts(i.line), p: fmtPts(i.qs) }),
	parse: (raw) => {
		const l = parsePoints(raw.ab ?? '', 2, 2);
		if (!l.ok) return l.error === 'count' ? { ok: false, error: 'segment' } : l;
		if (same(l.value[0], l.value[1])) return { ok: false, error: 'segment' };
		const q = parsePoints(raw.p ?? '', 1, 6);
		if (!q.ok) return q;
		return { ok: true, value: { line: [l.value[0], l.value[1]], qs: q.value } };
	},
	run: (i, lang) => pointLocation(i, lang),
};


/**
 * Figures and printed numbers of the Direction Sweep And Point-Line Duality page (EN and VI import the same functions).
 * Step indices are searched in the demo's run, never typed by hand; figures.test.ts asserts every number of the prose.
 */
import type { Lang, Messages, Step } from '../kit/types';
import { collect } from '../kit/types';
import type { Mark } from '../kit/marks';
import type { EngineDemo } from '../kit/stepper/demo';
import type { GeoFrame, GPoint, GSegment, Pt } from '../engines/geometry/types';
import { clipLine, orient } from '../engines/geometry/types';
import { EXAMPLE, num, sortPts, sweepDemo, sweepErrors, sweepEvents } from './direction';

export { sweepDemo };

/** Step indices of the worked example. */
export function workedSteps() {
	const s = collect(sweepDemo.run(EXAMPLE, 'en'));
	const at = (msg: string, i: number, j: number) => s.findIndex((x) => x.msg === msg && x.args?.i === i && x.args?.j === j);
	return { ask01: at('ask', 0, 1), swap01: at('swap', 0, 1), swap34: at('swap', 3, 4), swap02: at('swap', 0, 2), ask03: at('ask', 0, 3), hit: at('hit', 2, 4), total: s.length };
}

/** A figure with one frame (used only with GeometryFrame). */
function still(id: string, msg: Record<Lang, string>, frame: (lang: Lang) => GeoFrame): EngineDemo<null, GeoFrame> {
	const messages: Messages = { en: { fig: msg.en }, vi: { fig: msg.vi } };
	return {
		id,
		code: '// figure',
		messages,
		errors: sweepErrors,
		fields: [],
		example: null,
		random: () => null,
		format: () => ({}),
		parse: () => ({ ok: true, value: null }),
		*run(_: null, lang: Lang): Generator<Step<GeoFrame>> {
			yield { state: frame(lang), line: 1, msg: 'fig', vars: {}, args: {} };
		},
	};
}

/** The part of the line a + t d inside the box. */
function across(a: Pt, d: Pt, x: [number, number], y: [number, number]): [Pt, Pt] {
	const r = clipLine(a, d, { x, y })!;
	return [
		[a[0] + r[0] * d[0], a[1] + r[0] * d[1]],
		[a[0] + r[1] * d[0], a[1] + r[1] * d[1]],
	];
}

// ---- overview: base 1-4 and the lines of constant area ----------------------------------------------------------

const BASE: [number, number] = [1, 4];
const OV = {
	en: { base: 'the base 1–4', lines: 'parallels to the base: equal signed area on each', hit: 'point with doubled area 6', order: 'order, right to left' },
	vi: { base: 'đáy 1–4', lines: 'các đường song song với đáy: mỗi đường một giá trị diện tích có dấu', hit: 'điểm có hai lần diện tích bằng 6', order: 'thứ tự từ phải sang trái' },
} satisfies Record<Lang, Record<string, string>>;

export function overviewNumbers() {
	return sweepEvents(EXAMPLE.pts).find((e) => e.i === BASE[0] && e.j === BASE[1])!;
}

export const overviewDemo = still(
	'direction-overview',
	{
		en: 'The direction of the base 1–4. Every other point lies on a parallel to the base, and the signed doubled area depends only on that parallel, so the order from right to left is the order by area.',
		vi: 'Hướng của đáy 1–4. Mỗi điểm khác nằm trên một đường song song với đáy, và hai lần diện tích có dấu chỉ phụ thuộc vào đường song song đó, nên thứ tự từ phải sang trái chính là thứ tự theo diện tích.',
	},
	(lang) => {
		const t = OV[lang];
		const p = sortPts(EXAMPLE.pts);
		const e = overviewNumbers();
		const box: { x: [number, number]; y: [number, number] } = { x: [-1, 8], y: [-1, 8] };
		const segments: GSegment[] = p
			.map((q, i) => ({ q, i }))
			.filter(({ i }) => i !== BASE[1])
			.map(({ q, i }) => {
				const [a, b] = across(q, e.d, box.x, box.y);
				return { a, b, mark: (i === BASE[0] ? 'active' : 'muted') as Mark, dashed: i !== BASE[0] };
			});
		const val = (q: number) => e.signed[e.before.indexOf(q)];
		const mark = (q: number): Mark | undefined => (q === e.i || q === e.j ? 'active' : Math.abs(val(q)) === 6 ? 'done' : undefined);
		return {
			scene: { points: p.map((at, i): GPoint => ({ at, label: `${i}`, mark: mark(i) })), segments, view: box },
			panels: [{ title: t.order, items: e.before.map((q) => ({ text: `${q}`, sub: num(val(q)), mark: mark(q) })) }],
			legend: [
				{ mark: 'active', label: t.base },
				{ mark: 'muted', label: t.lines },
				{ mark: 'done', label: t.hit },
			],
		};
	},
);

// ---- counterexample: three collinear points with the pairs of one direction in a bad order --------------------------

/** Points 0, 1, 2 on one line: which positions swap for a given order of their three pairs? */
export function collinearSwaps(order: [number, number][]): { ok: boolean; trace: string[] } {
	const ord = [0, 1, 2];
	const trace = ['0 1 2'];
	for (const [i, j] of order) {
		const [a, b] = [ord.indexOf(i), ord.indexOf(j)];
		if (Math.abs(a - b) !== 1) return { ok: false, trace };
		[ord[a], ord[b]] = [ord[b], ord[a]];
		trace.push(ord.join(' '));
	}
	return { ok: true, trace };
}

// ---- duality: four points and their dual lines ------------------------------------------------------------------

/** Point (a, b) <-> line y = a x - b. */
export const DUAL_PTS: Pt[] = [
	[-1, 0],
	[0, 1],
	[1, -1],
	[2, 1],
];
/** The pair shown in the two figures and its slope. */
export const DUAL_PAIR: [number, number] = [0, 3];
export const slope = (i: number, j: number) => (DUAL_PTS[j][1] - DUAL_PTS[i][1]) / (DUAL_PTS[j][0] - DUAL_PTS[i][0]);
export const dualAt = (i: number, t: number) => DUAL_PTS[i][0] * t - DUAL_PTS[i][1];
/** The dual lines from top to bottom at x = t (ties by index). */
export const topToBottom = (t: number) => DUAL_PTS.map((_, i) => i).sort((a, b) => dualAt(b, t) - dualAt(a, t) || a - b);

const DU = {
	en: { pair: 'points 0 and 3, and the line through them', dpair: 'dual lines 0 and 3: they cross at x = 1/3, the slope', cur: 'the vertical line x = 1/3', right: 'right to left', top: 'top to bottom at x = 1/3' },
	vi: { pair: 'hai điểm 0, 3 và đường thẳng qua chúng', dpair: 'hai đường đối ngẫu 0 và 3: cắt nhau tại x = 1/3, chính là hệ số góc', cur: 'đường thẳng đứng x = 1/3', right: 'từ phải sang trái', top: 'từ trên xuống dưới tại x = 1/3' },
} satisfies Record<Lang, Record<string, string>>;

const pairMark = (i: number): Mark | undefined => (DUAL_PAIR.includes(i) ? 'active' : undefined);
const dualChips = (title: string) => ({ title, items: topToBottom(1 / 3).map((i) => ({ text: `${i}`, mark: pairMark(i) })) });

export const primalDemo = still(
	'duality-primal',
	{
		en: 'The points 0 = (−1, 0), 1 = (0, 1), 2 = (1, −1), 3 = (2, 1). The line through 0 and 3 has slope 1/3; point 2 is right of (below) it, point 1 left of (above) it.',
		vi: 'Các điểm 0 = (−1, 0), 1 = (0, 1), 2 = (1, −1), 3 = (2, 1). Đường thẳng qua 0 và 3 có hệ số góc 1/3; điểm 2 ở bên phải (phía dưới), điểm 1 ở bên trái (phía trên).',
	},
	(lang) => {
		const box: { x: [number, number]; y: [number, number] } = { x: [-3, 4], y: [-3, 3] };
		const [a, b] = across(DUAL_PTS[0], [3, 1], box.x, box.y);
		return {
			scene: { points: DUAL_PTS.map((at, i) => ({ at, label: `${i}`, mark: pairMark(i) })), segments: [{ a, b, mark: 'active' }], view: box },
			panels: [dualChips(DU[lang].right)],
			legend: [{ mark: 'active', label: DU[lang].pair }],
		};
	},
);

export const dualDemo = still(
	'duality-dual',
	{
		en: 'The dual lines y = −x, y = −1, y = x + 1, y = 2x − 1. Lines 0 and 3 cross at x = 1/3; from top to bottom the order there is 2, then 0 and 3 together, then 1: the same order.',
		vi: 'Các đường đối ngẫu y = −x, y = −1, y = x + 1, y = 2x − 1. Hai đường 0 và 3 cắt nhau tại x = 1/3; từ trên xuống dưới, thứ tự ở đó là 2, rồi 0 và 3 cùng chỗ, rồi 1: đúng thứ tự cũ.',
	},
	(lang) => {
		const box: { x: [number, number]; y: [number, number] } = { x: [-3, 3], y: [-4, 4] };
		const segments: GSegment[] = DUAL_PTS.map((q, i) => {
			const [a, b] = across([0, -q[1]], [1, q[0]], box.x, box.y);
			return { a, b, mark: pairMark(i), label: `${i}` };
		});
		segments.push({ a: [1 / 3, -4], b: [1 / 3, 4], mark: 'visited', dashed: true });
		return {
			scene: { points: [{ at: [1 / 3, dualAt(0, 1 / 3)], mark: 'active' }], segments, view: box },
			panels: [dualChips(DU[lang].top)],
			legend: [
				{ mark: 'active', label: DU[lang].dpair },
				{ mark: 'visited', label: DU[lang].cur },
			],
		};
	},
);

// ---- numbers of How Far It Scales and the traps ------------------------------------------------------------------

export function scaleNumbers() {
	const C = 10n ** 9n;
	return {
		pairs2000: (2000 * 1999) / 2,
		triples2000: (2000 * 1999 * 1998) / 6,
		pairs5000: (5000 * 4999) / 2,
		pairs2500: (2500 * 2499) / 2,
		comparator: 8n * C * C,
		area2: 4n * C * C,
		safeC: 2n ** 30n - 1n,
		llmax: 2n ** 63n - 1n,
		castleMax: 2500n * ((2499n * 2498n * 2497n * 2496n) / 24n),
		panicOps: 5 * 300 * 300 * 299,
		c300_5: (300n * 299n * 298n * 297n * 296n) / 120n,
	};
}

/** Two directions with cross product 1 that atan2 calls equal. */
export function atanTrap() {
	const B = 1e9;
	const [u, v]: [Pt, Pt] = [
		[B - 1, B],
		[B - 2, B - 1],
	];
	return { equal: Math.atan2(u[1], u[0]) === Math.atan2(v[1], v[0]), cross: BigInt(u[0]) * BigInt(v[1]) - BigInt(u[1]) * BigInt(v[0]) };
}

export const signedArea2 = (i: number, j: number, q: number) => {
	const p = sortPts(EXAMPLE.pts);
	return orient(p[i], p[j], p[q]);
};

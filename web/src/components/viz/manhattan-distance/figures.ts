/**
 * Figures and printed numbers of the Manhattan Distance page (EN and VI import the same functions).
 * Step indices are searched in the demo's run, never typed by hand; figures.test.ts asserts every number.
 */
import type { Lang, Messages, Step } from '../kit/types';
import { collect } from '../kit/types';
import type { EngineDemo } from '../kit/stepper/demo';
import { geoErrors } from '../engines/geometry/labels';
import type { GeoFrame, GPoint, Pt } from '../engines/geometry/types';
import { farthestAnswers, farthestDemo, manhattan, rot, SAMPLE } from './manhattan';

export { farthestDemo, SAMPLE };

const steps = () => collect(farthestDemo.run(SAMPLE, 'en'));

/** Step indices of the worked example (the CSES 3410 sample). */
export function workedSteps() {
	const s = steps();
	const at = (p: number) => s.findIndex((x) => x.args?.p === p);
	return { first: at(0), second: at(1), third: at(2), inside: at(3), last: at(4), total: s.length };
}

/** Numbers of the worked example. */
export function workedNumbers() {
	return { answers: farthestAnswers(SAMPLE), uv: SAMPLE.map(rot) };
}

// ---- static figures: one frame each (or two for the rotation), used only with GeometryFrame ----------------------

function staticDemo(id: string, msgs: Messages, frames: (lang: Lang) => GeoFrame[]): EngineDemo<Pt[], GeoFrame> {
	return {
		id,
		code: '// figure',
		messages: msgs,
		errors: geoErrors,
		fields: [{ key: 'p', label: { en: 'Points', vi: 'Các điểm' } }],
		example: [[0, 0]],
		random: () => [[0, 0]],
		format: () => ({ p: '0 0' }),
		parse: () => ({ ok: true, value: [[0, 0]] }),
		run: function* (_: Pt[], lang: Lang): Generator<Step<GeoFrame>> {
			const fs = frames(lang);
			for (let k = 0; k < fs.length; k++) yield { state: fs[k], line: 1, msg: `f${k}`, vars: {}, args: {} };
		},
	};
}

// The rotation: the Manhattan "circle" |dx| + |dy| = 3 is a diamond; after (x, y) -> (x + y, x - y) it is the square
// max(|u|, |v|) = 3: d1(a, b) = max(|du|, |dv|) exactly, no scaling.
export const ROT_R = 3;
export const ROT_PTS: Pt[] = [
	[3, 0],
	[1, 2],
	[-2, 1],
	[0, -3],
	[2, 0],
];
const rotText = {
	en: { s: 'center s', on: 'Manhattan distance 3 from s', in: 'distance 2 (inside)', d: '|dx| + |dy| = 3', sq: 'max(|du|, |dv|) = 3' },
	vi: { s: 'tâm s', on: 'khoảng cách Manhattan 3 tới s', in: 'khoảng cách 2 (bên trong)', d: '|dx| + |dy| = 3', sq: 'max(|du|, |dv|) = 3' },
} satisfies Record<Lang, Record<string, string>>;
export const rotationDemo = staticDemo(
	'manhattan-rotation',
	{
		en: {
			f0: 'In (x, y): the points at Manhattan distance 3 from s = (0, 0) form a diamond (a square turned by 45°).',
			f1: 'In (u, v) = (x + y, x − y): the same points form an axis-parallel square, max(|u|, |v|) = 3. Manhattan distance became Chebyshev distance.',
		},
		vi: {
			f0: 'Trong (x, y): các điểm có khoảng cách Manhattan 3 tới s = (0, 0) tạo thành một hình thoi (hình vuông xoay 45°).',
			f1: 'Trong (u, v) = (x + y, x − y): cùng các điểm đó tạo thành hình vuông song song trục, max(|u|, |v|) = 3. Khoảng cách Manhattan đã thành khoảng cách Chebyshev.',
		},
	},
	(lang) => {
		const t = rotText[lang];
		const R = ROT_R;
		const pts = (f: (p: Pt) => Pt): GPoint[] => [
			{ at: [0, 0], label: 's', mark: 'active', dir: 'sw' },
			...ROT_PTS.map((p, k) => ({ at: f(p), label: `${k}`, mark: (manhattan(p, [0, 0]) === R ? 'done' : 'candidate') as GPoint['mark'] })),
		];
		const legend = [
			{ mark: 'active' as const, label: t.s },
			{ mark: 'done' as const, label: t.on },
			{ mark: 'candidate' as const, label: t.in },
		];
		const view = { x: [-4, 4] as [number, number], y: [-4, 4] as [number, number] };
		return [
			{ scene: { points: pts((p) => p), polygons: [{ pts: [[R, 0], [0, R], [-R, 0], [0, -R]], mark: 'range' }], view }, legend: [...legend, { mark: 'range' as const, label: t.d }] },
			{ scene: { points: pts(rot), polygons: [{ pts: [[R, R], [-R, R], [-R, -R], [R, -R]], mark: 'range' }], view }, legend: [...legend, { mark: 'range' as const, label: t.sq }] },
		];
	},
);

// The trap: the largest |dx| and the largest |dy| come from different pairs.
export const TRAP: Pt[] = [
	[0, 0],
	[4, 1],
	[1, 4],
];
export function trapNumbers() {
	let mdx = 0;
	let mdy = 0;
	let best = 0;
	for (let i = 0; i < TRAP.length; i++)
		for (let j = 0; j < i; j++) {
			mdx = Math.max(mdx, Math.abs(TRAP[i][0] - TRAP[j][0]));
			mdy = Math.max(mdy, Math.abs(TRAP[i][1] - TRAP[j][1]));
			best = Math.max(best, manhattan(TRAP[i], TRAP[j]));
		}
	return { mdx, mdy, wrong: mdx + mdy, best, uv: TRAP.map(rot) };
}
const trapText = {
	en: { dx: 'largest |dx| = 4 (points 0, 1)', dy: 'largest |dy| = 4 (points 0, 2)', best: 'farthest pair 1–2: 3 + 3 = 6' },
	vi: { dx: '|dx| lớn nhất = 4 (điểm 0, 1)', dy: '|dy| lớn nhất = 4 (điểm 0, 2)', best: 'cặp xa nhất 1–2: 3 + 3 = 6' },
} satisfies Record<Lang, Record<string, string>>;
export const trapDemo = staticDemo(
	'manhattan-trap',
	{
		en: { f0: 'Adding the largest |dx| and the largest |dy| gives 8, but no pair is at distance 8: those maxima come from different pairs. The answer is 6.' },
		vi: { f0: 'Cộng |dx| lớn nhất với |dy| lớn nhất được 8, nhưng không cặp nào cách nhau 8: hai giá trị lớn nhất đó đến từ hai cặp khác nhau. Đáp án là 6.' },
	},
	(lang) => {
		const t = trapText[lang];
		return [
			{
				scene: {
					points: TRAP.map((at, k) => ({ at, label: `${k}`, mark: k === 0 ? undefined : 'done', dir: k === 1 ? 'se' : 'nw' })),
					segments: [
						{ a: TRAP[0], b: [4, 0], mark: 'bad', dashed: true, label: '|dx| = 4' },
						{ a: TRAP[0], b: [0, 4], mark: 'candidate', dashed: true, label: '|dy| = 4' },
						{ a: TRAP[1], b: TRAP[2], mark: 'done' },
					],
					view: { x: [-1, 6], y: [-1, 6] },
				},
				legend: [
					{ mark: 'bad', label: t.dx },
					{ mark: 'candidate', label: t.dy },
					{ mark: 'done', label: t.best },
				],
			},
		];
	},
);

// The octant: from s, the half-open sector of directions [0°, 45°): y_p >= y_s and x_p - y_p > x_s - y_s.
// Inside it the distance is (x_p + y_p) - (x_s + y_s): the nearest point minimises x + y.
export const OCT_S: Pt[] = [[0, 0]];
export const OCT_IN: Pt[] = [
	[5, 1],
	[3, 2],
	[6, 0],
	[5, 4],
	[2, 1],
];
export const OCT_OUT: Pt[] = [
	[2, 2],
	[1, 3],
	[-2, 2],
	[3, -1],
	[0, 5],
];
export const inOctant0 = (p: Pt) => p[1] >= 0 && p[0] - p[1] > 0;
export function octantNumbers() {
	const inside = OCT_IN.filter(inOctant0);
	const best = inside.reduce((b, p) => (p[0] + p[1] < b[0] + b[1] ? p : b));
	return { allIn: inside.length === OCT_IN.length, noneOut: OCT_OUT.every((p) => !inOctant0(p)), nearest: best, dist: best[0] + best[1], sums: OCT_IN.map((p) => p[0] + p[1]) };
}
const octText = {
	en: { s: 'point s', in: 'in the octant [0°, 45°)', near: 'nearest in the octant (smallest x + y)', out: 'other octants', line: 'x + y = 3' },
	vi: { s: 'điểm s', in: 'trong góc tám [0°, 45°)', near: 'gần nhất trong góc tám (x + y nhỏ nhất)', out: 'các góc tám khác', line: 'x + y = 3' },
} satisfies Record<Lang, Record<string, string>>;
export const octantDemo = staticDemo(
	'manhattan-octant',
	{
		en: { f0: 'The 8 octants around s. In the shaded octant (the ray at 0° belongs to it, the diagonal at 45° does not) every point has distance x + y from s, so the nearest one has the smallest x + y: point (2, 1), distance 3.' },
		vi: { f0: '8 góc tám quanh s. Trong góc tám được tô (tia 0° thuộc nó, đường chéo 45° thì không), mọi điểm cách s đúng x + y, nên điểm gần nhất là điểm có x + y nhỏ nhất: điểm (2, 1), khoảng cách 3.' },
	},
	(lang) => {
		const t = octText[lang];
		const { nearest } = octantNumbers();
		const E = 7;
		const dirs: Pt[] = [
			[1, 0],
			[1, 1],
			[0, 1],
			[-1, 1],
			[-1, 0],
			[-1, -1],
			[0, -1],
			[1, -1],
		];
		return [
			{
				scene: {
					polygons: [{ pts: [[0, 0], [E, 0], [E, E]], mark: 'range' }],
					rays: dirs.map((d, k) => ({ from: [0, 0] as Pt, through: d, mark: k === 0 ? ('done' as const) : ('muted' as const), dashed: k === 1 })),
					segments: [{ a: [3, 0], b: [0, 3], mark: 'done', dashed: true, label: t.line }],
					points: [
						{ at: [0, 0], label: 's', mark: 'active', dir: 'sw' },
						...OCT_IN.map((at) => ({ at, mark: (at[0] === nearest[0] && at[1] === nearest[1] ? 'done' : 'candidate') as GPoint['mark'] })),
						...OCT_OUT.map((at) => ({ at, mark: 'muted' as const })),
					],
					view: { x: [-3, E], y: [-2, 6] },
				},
				legend: [
					{ mark: 'active', label: t.s },
					{ mark: 'candidate', label: t.in },
					{ mark: 'done', label: t.near },
					{ mark: 'muted', label: t.out },
				],
			},
		];
	},
);

/** Numbers of How Far It Scales. */
export function bounds() {
	const C = 10n ** 9n;
	return { maxDist: 4n * C, intMax: 2n ** 31n - 1n, u: 2n * C, sumAll: ((2n * 10n ** 5n) / 2n) ** 2n * 2n * C * 2n, llMax: 2n ** 63n - 1n };
}

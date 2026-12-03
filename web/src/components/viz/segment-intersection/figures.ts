/**
 * Figures of the Segment Intersection page (EN and VI import the same functions). Every frame is a step of the
 * geometry engine's segment-intersection demo (it runs templates/geometry/segment-intersection-basic.cpp's
 * segments_intersect) on a test of the CSES 2190 sample, picked by what happens in it, never by a hard-coded index.
 * figures.test.ts asserts every number the page prints about them.
 */
import type { Lang, Step } from '../kit/types';
import { stepsOf, type EngineDemo } from '../kit/stepper/demo';
import { segmentDemo } from '../engines/geometry/demos/segment-intersection';
import { geoErrors, geoLabels } from '../engines/geometry/labels';
import { orient, type GeoFrame, type Pt, type Scene } from '../engines/geometry/types';

/** The CSES 2190 sample: ab = (1, 1)-(5, 3) against five segments cd; expected NO YES YES YES YES. */
export const A: Pt = [1, 1];
export const B: Pt = [5, 3];
export const SAMPLE_CD: [Pt, Pt][] = [
	[[1, 2], [4, 3]],
	[[1, 1], [4, 3]],
	[[2, 3], [4, 1]],
	[[2, 4], [4, 1]],
	[[3, 2], [7, 4]],
];
export const sampleTest = (k: number): Pt[] => [A, B, ...SAMPLE_CD[k - 1]];
/** The counterexample: on the line of ab but past b. */
export const COLLINEAR_GAP: Pt[] = [A, B, [7, 4], [9, 5]];

/** The page's player: the engine demo, opening on sample test 4 (the proper crossing of the worked example). */
export const segPageDemo: EngineDemo<Pt[], GeoFrame> = { ...segmentDemo, id: 'seg-page', example: sampleTest(4) };

type S = Step<GeoFrame>;
const run = (p: Pt[], lang: Lang = 'en') => stepsOf(segPageDemo, p, lang);
const idx = (steps: S[], msg: string, key?: string) => steps.findIndex((s) => s.msg === msg && (key === undefined || s.args?.key === key));

/** Step indices (and inputs) of every figure, in page order. */
export function figureSteps() {
	const t1 = run(sampleTest(1));
	const t2 = run(sampleTest(2));
	const t4 = run(sampleTest(4));
	const t5 = run(sampleTest(5));
	const gap = run(COLLINEAR_GAP);
	return {
		/** overview: test 4, the verdict with all four signs and the crossing point. */
		overview: { input: sampleTest(4), step: t4.length - 1 },
		/** test 1: c and d both left of ab, verdict NO. */
		sameSide: { input: sampleTest(1), step: t1.length - 1 },
		/** test 4: d is right of the line ab (the triangle a, b, d is clockwise). */
		test4abd: { input: sampleTest(4), step: idx(t4, 'orient', 'ab_d') },
		/** test 4: a is right of the line cd. */
		test4cda: { input: sampleTest(4), step: idx(t4, 'orient', 'cd_a') },
		/** test 2: c = a, the shared endpoint. */
		touch: { input: sampleTest(2), step: idx(t2, 'on.yes') },
		/** test 5: c is on ab, collinear overlap. */
		overlap: { input: sampleTest(5), step: idx(t5, 'on.yes') },
		/** counterexample: collinear, disjoint. */
		gap: { input: COLLINEAR_GAP, step: gap.length - 1 },
	};
}

/** The four orientation values ab_c, ab_d, cd_a, cd_b (exact integers) of a test. */
export function orientations(p: Pt[]): [number, number, number, number] {
	const [a, b, c, d] = p;
	return [orient(a, b, c), orient(a, b, d), orient(c, d, a), orient(c, d, b)];
}

/** The steps of a run (tests use them to check messages and verdicts). */
export const stepsFor = (p: Pt[], lang: Lang = 'en') => run(p, lang);

// ---- the bounding-box trap: a 2-step figure --------------------------------------------------------------------

const BOX_P: Pt = [2, 2];
const boxText = {
	en: { box: 'bounding box of ab', p: 'p', ab: 'segment ab' },
	vi: { box: 'hình chữ nhật bao của ab', p: 'p', ab: 'đoạn ab' },
} satisfies Record<Lang, Record<string, string>>;

/** p = (2, 2) is inside the box of ab = (1, 1)-(5, 3) but not on ab: cross(a, b, p) = 2. */
export const boxTrapDemo: EngineDemo<Pt[], GeoFrame> = {
	id: 'seg-box',
	code: 'bool on_segment(a, b, p)',
	messages: {
		en: {
			box: 'Box test only: {p} lies in the box [1, 5] × [1, 3] of ab, so a box-only on_segment would say "on the segment".',
			cross: 'cross(a, b, {p}) = {cr} ≠ 0: {p} is left of the line ab, not on it. The box test is valid only after the collinearity check.',
		},
		vi: {
			box: 'Chỉ kiểm tra hình chữ nhật: {p} nằm trong hình chữ nhật [1, 5] × [1, 3] của ab, nên on_segment chỉ dùng hình chữ nhật sẽ trả lời "nằm trên đoạn".',
			cross: 'cross(a, b, {p}) = {cr} ≠ 0: {p} nằm bên trái đường ab, không nằm trên nó. Phép kiểm tra hình chữ nhật chỉ đúng sau khi đã kiểm tra thẳng hàng.',
		},
	},
	errors: geoErrors,
	fields: [{ key: 'p', label: { en: 'a, b, p', vi: 'a, b, p' } }],
	example: [A, B, BOX_P],
	random: () => [A, B, BOX_P],
	format: (p) => ({ p: p.map(([x, y]) => `${x} ${y}`).join(', ') }),
	parse: () => ({ ok: true, value: [A, B, BOX_P] }),
	*run([a, b, p], lang): Generator<Step<GeoFrame>> {
		const t = boxText[lang];
		const box: Pt[] = [[Math.min(a[0], b[0]), Math.min(a[1], b[1])], [Math.max(a[0], b[0]), Math.min(a[1], b[1])], [Math.max(a[0], b[0]), Math.max(a[1], b[1])], [Math.min(a[0], b[0]), Math.max(a[1], b[1])]];
		const base: Scene = {
			polygons: [{ pts: box, mark: 'range' as const, fill: true }],
			segments: [{ a, b, mark: 'visited' as const, arrow: true, label: 'ab' }],
			points: [
				{ at: a, label: 'a', mark: 'visited' as const, dir: 'sw' as const },
				{ at: b, label: 'b', mark: 'visited' as const },
				{ at: p, label: 'p', mark: 'bad' as const, dir: 'nw' as const },
			],
			view: { x: [0, 6] as [number, number], y: [0, 4] as [number, number] },
		};
		yield { line: 1, msg: 'box', vars: {}, args: { p: `(${p[0]}, ${p[1]})` }, state: { scene: base, legend: [{ mark: 'range', label: t.box }, { mark: 'visited', label: t.ab }, { mark: 'bad', label: 'p' }] } };
		const cr = orient(a, b, p);
		yield {
			line: 1,
			msg: 'cross',
			vars: { cr },
			args: { p: `(${p[0]}, ${p[1]})`, cr },
			state: { scene: { ...base, triangles: [{ a, b, c: p }] }, legend: [{ mark: 'range', label: t.box }, { mark: 'done', label: geoLabels[lang].ccw }, { mark: 'bad', label: 'p' }] },
		};
	},
};

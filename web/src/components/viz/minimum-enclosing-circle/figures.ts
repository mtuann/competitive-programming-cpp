/**
 * Figures and printed numbers of the Minimum Enclosing Circle page (EN and VI import the same functions).
 * Step indices are searched in the demo's run, never typed by hand; figures.test.ts asserts every number.
 */
import type { Lang, Messages, Step } from '../kit/types';
import { collect } from '../kit/types';
import type { EngineDemo } from '../kit/stepper/demo';
import type { GeoFrame, Pt } from '../engines/geometry/types';
import { centerR2, SAMPLE, welzl, welzlDemo, welzlErrors, type Circle } from './welzl';

export { welzlDemo, SAMPLE };

const steps = () => collect(welzlDemo.run(SAMPLE, 'en'));
const find = (s: Step<GeoFrame>[], msg: string, p?: number, a?: number) =>
	s.findIndex((x) => x.msg === msg && (p === undefined || x.args?.p === p) && (a === undefined || x.args?.a === a));

/** Step indices of the worked example (the Library Checker sample in the given order). */
export function workedSteps() {
	const s = steps();
	return {
		firstDiameter: find(s, 'j.first', 0, 1),
		grow: find(s, 'j.out', 2, 3),
		restart: find(s, 'i.out', 7),
		diameter74: find(s, 'j.out', 4, 7),
		three: find(s, 'k.out', 0, 7),
		total: s.length,
	};
}

/** The numbers of the worked example. */
export function workedNumbers() {
	const { C, tests, rebuilds } = welzl(SAMPLE);
	const { c, r2 } = centerR2(C);
	return { tests, rebuilds, center: c, r2, k: C.k };
}

// ---- counterexample: the circle on the farthest pair can miss a point ----------------------------------------

export const TRI: Pt[] = [
	[0, 0],
	[8, 0],
	[4, 7],
];

const cxText = {
	en: { pair: 'circle on the farthest pair 0–2', miss: 'point 1 is outside it', mec: 'minimum circle (through all three)' },
	vi: { pair: 'đường tròn trên cặp xa nhất 0–2', miss: 'điểm 1 nằm ngoài nó', mec: 'đường tròn nhỏ nhất (qua cả ba điểm)' },
} satisfies Record<Lang, Record<string, string>>;

export function counterNumbers() {
	const d2 = (a: Pt, b: Pt) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
	const pair: Circle = { k: 2, p: [TRI[0], TRI[2]] };
	const mec: Circle = { k: 3, p: TRI };
	const P = centerR2(pair);
	return { d01: d2(TRI[0], TRI[1]), d02: d2(TRI[0], TRI[2]), d12: d2(TRI[1], TRI[2]), pairR2: P.r2, dist1: d2(P.c, TRI[1]), mecR2: centerR2(mec).r2, mecCenter: centerR2(mec).c };
}

function* counterRun(_: Pt[], lang: Lang): Generator<Step<GeoFrame>> {
	const t = cxText[lang];
	const pair = centerR2({ k: 2, p: [TRI[0], TRI[2]] });
	const mec = centerR2({ k: 3, p: TRI });
	yield {
		state: {
			scene: {
				circles: [
					{ c: pair.c, r: Math.sqrt(pair.r2), mark: 'bad' },
					{ c: mec.c, r: Math.sqrt(mec.r2), mark: 'done' },
				],
				segments: [{ a: TRI[0], b: TRI[2], mark: 'bad', dashed: true }],
				points: TRI.map((at, i) => ({ at, label: `${i}`, mark: i === 1 ? 'active' : 'done', dir: i === 2 ? 'n' : 'se' })),
			},
			legend: [
				{ mark: 'bad', label: t.pair },
				{ mark: 'active', label: t.miss },
				{ mark: 'done', label: t.mec },
			],
		},
		line: 1,
		msg: 'counter',
		vars: {},
		args: {},
	};
}

const counterMessages: Messages = {
	en: { counter: 'The farthest pair is 0–2 (and 1–2), at distance √65 > 8 = |01|. The circle with diameter 0–2 has r² = 16.25, but point 1 is at squared distance 48.25 from its center. The minimum circle passes through all three points (r² ≈ 21.56).' },
	vi: { counter: 'Cặp xa nhất là 0–2 (và 1–2), cách nhau √65 > 8 = |01|. Đường tròn đường kính 0–2 có r² = 16,25, nhưng điểm 1 cách tâm của nó một khoảng bình phương 48,25. Đường tròn nhỏ nhất đi qua cả ba điểm (r² ≈ 21,56).' },
};

/** One static frame (used only with GeometryFrame). */
export const counterDemo: EngineDemo<Pt[], GeoFrame> = {
	id: 'mec-counter',
	code: '// farthest pair',
	messages: counterMessages,
	errors: welzlErrors,
	fields: [{ key: 'p', label: { en: 'Points', vi: 'Các điểm' } }],
	example: TRI,
	random: () => TRI,
	format: (p) => ({ p: p.map(([x, y]) => `${x} ${y}`).join(', ') }),
	parse: () => ({ ok: true, value: TRI }),
	run: (p, lang) => counterRun(p, lang),
};

// ---- numbers of How Far It Scales and the double trap ----------------------------------------------------------

/** Bounds of the integer predicates with |x|, |y| <= C. */
export function bounds() {
	const L = 10n ** 4n;
	const T = 5n * 10n ** 8n;
	const det = (C: bigint) => 3n * (8n * C * C) * (8n * C * C); // |A| <= 8C^2, |cross| <= 8C^2, three terms
	return {
		detLC: det(L), // 1.92e18 < 9.22e18: long long is enough at 1e4
		detTemplate: det(T), // 1.2e37 < 1.7e38: __int128 at 5e8
		llmax: 2n ** 63n - 1n,
		i128max: 2n ** 127n - 1n,
		intProduct: 8n * L * L * (8n * L * L), // one term at 1e4: 6.4e17, far beyond int
	};
}

/** R = 5e8: (R, 1) is outside the circle x^2 + y^2 = R^2 by a power of exactly 1, and a double cannot see it. */
export function doubleTrap() {
	const R = 5e8;
	return { R, exactPower: (BigInt(R) ** 2n + 1n) - BigInt(R) ** 2n, doubleEqual: R * R + 1 === R * R, distDouble: Math.hypot(R, 1) - R };
}

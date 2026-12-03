/**
 * Figures and printed numbers of the Half-Plane Intersection page (EN and VI import the same functions).
 * Step indices are searched in the demo's run, never typed by hand; figures.test.ts asserts every number.
 */
import type { Lang, Messages, Step } from '../kit/types';
import { collect } from '../kit/types';
import type { EngineDemo } from '../kit/stepper/demo';
import type { GeoFrame, Pt } from '../engines/geometry/types';
import { hpiDemo, hpiErrors, kernelOf, polygonHalfPlanes, SAMPLE, signedArea } from './hpi';

export { hpiDemo, SAMPLE };

const steps = () => collect(hpiDemo.run(SAMPLE, 'en'));
const find = (s: Step<GeoFrame>[], msg: string, arg?: string) =>
	s.findIndex((x) => x.msg === msg && (arg === undefined || x.args?.h === arg || x.args?.a === arg || x.args?.gone === arg));

/** Step indices of the worked example. */
export function workedSteps() {
	const s = steps();
	return {
		start: 0,
		sorted: find(s, 'sorted'),
		dedup: find(s, 'dedup'),
		firstPush: find(s, 'push'),
		lastPush: s.map((x) => x.msg).lastIndexOf('push'),
		closeback: find(s, 'closeback'),
		done: s.length - 1,
		total: s.length,
	};
}

/** The numbers the worked example prints. */
export function workedNumbers() {
	const { hps, box } = polygonHalfPlanes(SAMPLE);
	const kernel = kernelOf(SAMPLE);
	const s = steps();
	return {
		edges: SAMPLE.length,
		hps: hps.length,
		box,
		dedups: s.filter((x) => x.msg === 'dedup').length,
		pushes: s.filter((x) => x.msg === 'push').length,
		pops: s.filter((x) => x.msg === 'popback' || x.msg === 'popfront' || x.msg === 'closeback' || x.msg === 'closefront').length,
		steps: s.length,
		kernelVertices: kernel.length,
		kernelArea: Math.abs(signedArea(kernel)),
		polygonArea: Math.abs(signedArea(SAMPLE)),
	};
}

// ---- counterexample: the same floor with one wall pushed in, so no point sees everything ----------

/** The second Kattis sample, scaled: a zigzag floor whose kernel is empty. */
export const EMPTY_FLOOR: Pt[] = [
	[-6, -4],
	[6, -4],
	[6, 4],
	[2, 4],
	[2, 0],
	[-2, 0],
	[-2, 4],
	[-6, 4],
];

const cxText = {
	en: { floor: 'the floor', none: 'the two inner walls: x ≥ 2 and x ≤ −2' },
	vi: { floor: 'sàn nhà', none: 'hai bức tường trong: x ≥ 2 và x ≤ −2' },
} satisfies Record<Lang, Record<string, string>>;

export function counterNumbers() {
	return { kernel: kernelOf(EMPTY_FLOOR).length, area: Math.abs(signedArea(EMPTY_FLOOR)) };
}

function* counterRun(_: Pt[], lang: Lang): Generator<Step<GeoFrame>> {
	const t = cxText[lang];
	yield {
		state: {
			scene: {
				polygons: [{ pts: EMPTY_FLOOR, fill: false }],
				segments: [
					{ a: [-2, 0], b: [-2, 4], mark: 'bad' },
					{ a: [2, 0], b: [2, 4], mark: 'bad' },
				],
				halfPlanes: [
					{ a: [2, 0], b: [2, 4], mark: 'bad' },
					{ a: [-2, 4], b: [-2, 0], mark: 'bad' },
				],
				points: [
					{ at: [-2, 0], mark: 'bad', dir: 'sw' },
					{ at: [2, 0], mark: 'bad', dir: 'se' },
				],
				view: { x: [-8, 8], y: [-6, 6] },
			},
			legend: [{ mark: 'bad', label: t.none }],
		},
		line: 1,
		msg: 'counter',
		vars: {},
		args: { floor: t.floor },
	};
}

const counterMessages: Messages = {
	en: {
		counter:
			'The pillar between the two alcoves blocks every position. Its right wall runs from (2, 0) up to (2, 4) and keeps the floor on its right, so a camera must have x ≥ 2; its left wall keeps the floor on its left, so the same camera must have x ≤ −2. Those two half-planes are opposite and disjoint: the sweep ends with fewer than three half-planes and the area is 0.',
	},
	vi: {
		counter:
			'Cái cột giữa hai hốc chặn mọi vị trí. Tường bên phải của nó đi từ (2, 0) lên (2, 4) và giữ phần sàn ở bên phải, nên máy quay phải có x ≥ 2; tường bên trái giữ phần sàn ở bên trái, nên cũng máy quay đó phải có x ≤ −2. Hai nửa mặt phẳng này ngược nhau và rời nhau: vòng quét kết thúc với ít hơn ba nửa mặt phẳng và diện tích bằng 0.',
	},
};

/** One static frame (used only with GeometryFrame). */
export const counterDemo: EngineDemo<Pt[], GeoFrame> = {
	id: 'hpi-counter',
	code: '// an empty kernel',
	messages: counterMessages,
	errors: hpiErrors,
	fields: [{ key: 'p', label: { en: 'Floor polygon', vi: 'Đa giác sàn' } }],
	example: EMPTY_FLOOR,
	random: () => EMPTY_FLOOR,
	format: (p) => ({ p: p.map(([x, y]) => `${x} ${y}`).join(', ') }),
	parse: () => ({ ok: true, value: EMPTY_FLOOR }),
	run: (p, lang) => counterRun(p, lang),
};

// ---- numbers of How Far It Scales ----------------------------------------------------------------

/** Sizes at the limits of the motivating problem (n half-planes, coordinates up to C). */
export function scaleNumbers() {
	const n = 500000;
	const C = 1e7;
	return {
		n,
		C,
		pairs: (n * (n - 1)) / 2,            // the brute force over pairs of lines
		sortSteps: Math.round(n * Math.log2(n)),
		bytesPerHalfPlane: 6 * 16,           // p, pq (2 long doubles each) + angle + len, 16 bytes each
		memoryMB: (n * 6 * 16) / 1024 / 1024,
		crossMax: 8 * C * C,                 // |cross(pq, r - p)| with both vectors below 2C
		mantissa: 2 ** 64,                   // long double keeps 64 bits
	};
}

/**
 * Figures and printed numbers of the 3D Convex Hull page (EN and VI import the same functions).
 * Step indices are searched in the demo's run, never typed by hand; figures.test.ts asserts every number.
 */
import type { Lang, Messages, Step } from '../kit/types';
import { collect } from '../kit/types';
import type { EngineDemo } from '../kit/stepper/demo';
import type { GeoFrame, GSegment } from '../engines/geometry/types';
import { areaOf, drawHull, hull3, hullDemo, hullErrors, normal, dotV, project, SAMPLE, startOrder, trueFaces, vol6, type Face, type HullInput, type P3 } from './hull3d';

export { hullDemo, SAMPLE };

const steps = () => collect(hullDemo.run(SAMPLE, 'en'));
const find = (s: Step<GeoFrame>[], p: number, ...msg: string[]) => s.findIndex((x) => msg.includes(x.msg) && x.args?.p === p);

/** Step indices of the worked example. */
export function workedSteps() {
	const s = steps();
	return {
		start: s.findIndex((x) => x.msg === 'start'),
		inside: find(s, 4, 'inside', 'on'),
		seen5: find(s, 5, 'seen', 'seen.flat'),
		new5: find(s, 5, 'new'),
		seen6: find(s, 6, 'seen', 'seen.flat'),
		horizon6: find(s, 6, 'horizon'),
		new6: find(s, 6, 'new'),
		done: s.length - 1,
		total: s.length,
	};
}

// ---- the same decisions in double: five coplanar points whose volumes are not 0 after rounding --------------------

/** In tenths: points 0..4 lie in the plane x + z = 9, point 5 is the apex of a pyramid. */
export const TENTHS: P3[] = [
	[8, 4, 1],
	[1, 4, 8],
	[4, 1, 5],
	[4, 0, 5],
	[7, 9, 2],
	[2, 4, 3],
];

export function counterNumbers() {
	const d = TENTHS.map((q) => q.map((v) => v / 10) as P3); // the doubles a C++ program reads: 0.8 0.4 0.1, ...
	const v = (f: Face, q: number) => vol6(d[f[0]], d[f[1]], d[f[2]], d[q]);
	const exact = hull3(TENTHS).faces;
	// the whole algorithm in double: start order, orientation and visibility from rounded volumes
	const { id } = startOrder(d);
	const rounded = hull3(d).faces;
	return { noise: v([id[0], id[1], id[2]], id[3]), exactVol: vol6(TENTHS[id[0]], TENTHS[id[1]], TENTHS[id[2]], TENTHS[id[3]]), first4: [...id.slice(0, 4)].sort((a, b) => a - b), exact, rounded, areaExact: areaOf(TENTHS, exact) / 100, areaRounded: areaOf(TENTHS, rounded) / 100, trueF: trueFaces(TENTHS, exact) };
}

const cx = {
	en: { bad: 'surface built from rounded signs', good: 'edges of the real hull (a pyramid)', points: 'points 0–4 lie in one plane' },
	vi: { bad: 'bề mặt dựng từ các dấu bị làm tròn', good: 'cạnh của bao lồi thật (một hình chóp)', points: 'các điểm 0–4 cùng nằm trên một mặt phẳng' },
} satisfies Record<Lang, Record<string, string>>;
const COUNTER_YAW = 300;

function* counterRun(_: HullInput, lang: Lang): Generator<Step<GeoFrame>> {
	const { exact, rounded, areaExact, areaRounded } = counterNumbers();
	const at = TENTHS.map((q) => project(q, COUNTER_YAW));
	// real edges only: skip the diagonals between coplanar triangles
	const key = (f: Face) => {
		const n = normal(TENTHS[f[0]], TENTHS[f[1]], TENTHS[f[2]]);
		const l = Math.sqrt(dotV(n, n));
		return n.map((x) => (x / l).toFixed(9)).join();
	};
	const side = new Map<string, string>();
	const real: GSegment[] = [];
	for (const f of exact)
		for (let k = 0; k < 3; k++) {
			const [u, v] = [f[k], f[(k + 1) % 3]];
			const other = side.get(`${v},${u}`);
			if (other !== undefined && other !== key(f)) real.push({ a: at[u], b: at[v], mark: 'done' });
			side.set(`${u},${v}`, key(f));
		}
	const n = (x: number) => (lang === 'vi' ? x.toFixed(3).replace('.', ',') : x.toFixed(3));
	const scene = drawHull(TENTHS, COUNTER_YAW, rounded, () => 'bad', (i) => (i === 5 ? undefined : 'active'), real);
	scene.segments = real;
	yield {
		state: { scene, legend: [{ mark: 'bad', label: cx[lang].bad }, { mark: 'done', label: cx[lang].good }, { mark: 'active', label: cx[lang].points }] },
		line: 1,
		msg: 'counter',
		vars: {},
		args: { good: n(areaExact), bad: n(areaRounded) },
	};
}

const counterMessages: Messages = {
	en: { counter: 'Six points with one decimal. The hull is a pyramid of area {good}; the same program with double coordinates and the test "volume > 0" returns a surface of area {bad}.' },
	vi: { counter: 'Sáu điểm có một chữ số thập phân. Bao lồi là một hình chóp có diện tích {good}; cùng chương trình đó với tọa độ double và phép thử "thể tích > 0" trả về một bề mặt có diện tích {bad}.' },
};

/** One static frame (used only with GeometryFrame). */
export const counterDemo: EngineDemo<HullInput, GeoFrame> = {
	...hullDemo,
	id: 'hull3-counter',
	code: '// rounded signs',
	messages: counterMessages,
	errors: hullErrors,
	example: { pts: TENTHS, yaw: COUNTER_YAW },
	random: () => ({ pts: TENTHS, yaw: COUNTER_YAW }),
	run: counterRun,
};

// ---- numbers of the core sections ------------------------------------------------------------------------------------

/** Bounds with |coordinate| <= C: differences 2C, normal components 8C^2, three products of 16C^3. */
export function bounds() {
	const det = (C: bigint) => 48n * C ** 3n;
	return { int: 2n ** 31n - 1n, ll: 2n ** 63n - 1n, i128: 2n ** 127n - 1n, det, normal: (C: bigint) => 8n * C * C };
}

/** Tests of the O(n^2) algorithm (at most 2t - 4 triangles before point t + 1) and of the brute force (n choose 3 planes times n). */
export function counts(n: number) {
	let tests = 0;
	for (let t = 4; t < n; t++) tests += 2 * t - 4;
	return { tests, brute: ((n * (n - 1) * (n - 2)) / 6) * n, table: 4 * n * n };
}

/**
 * Figures and printed numbers of the Slope Trick page (EN and VI import the same functions).
 * Step indices are searched in the demo's run, never typed by hand; slope-trick.test.ts asserts every number.
 */
import type { Lang, Messages, Step } from '../kit/types';
import { collect } from '../kit/types';
import type { EngineDemo } from '../kit/stepper/demo';
import type { GeoFrame, GPoint, Pt } from '../engines/geometry/types';
import { EXAMPLE, formatOps, frame, parseOps, runOps, Slope, slopeDemo, slopeErrors, type Op } from './slope-trick';

export { slopeDemo, EXAMPLE };

const steps = () => collect(slopeDemo.run(EXAMPLE, 'en'));

/** Step indices of the worked example (Snuketoon sample 1). */
export function workedSteps() {
	const s = steps();
	const first = (msg: string) => s.findIndex((x) => x.msg === msg);
	const last = (msg: string) => s.map((x) => x.msg).lastIndexOf(msg);
	return {
		seed: first('seed'),
		widen1: first('widen'),
		cut1: first('axCut'),
		move1: first('axMove'),
		widen2: s.findIndex((x, i) => x.msg === 'widen' && i > first('axMove')),
		xaFlat: first('xaFlat'),
		xaMove: first('xaMove'),
		cut3: last('axCut'),
		done: s.length - 1,
		total: s.length,
	};
}

/** The numbers of the worked example: min_f after each shot, the final bottom, seed copies. */
export function workedNumbers() {
	const mins: number[] = [];
	for (let k = 1; k <= EXAMPLE.length; k++) mins.push(runOps(EXAMPLE, k).minF);
	const s = runOps(EXAMPLE);
	return { mins, answer: s.minF, argmin: s.argmin(), copies: 4, steps: steps().length };
}

// ---- overview: the template's demo, every breakpoint labeled -------------------------------------

/** |x − 4| + |x − 1|, widened by 2, plus max(0, x − 5): the template's demo (min 3 on [−1, 5]). */
export const OVERVIEW: Op[] = parseOpsOrThrow('abs 4; abs 1; widen 2; xa 5');

function parseOpsOrThrow(raw: string): Op[] {
	const r = parseOps(raw);
	if (!r.ok) throw new Error(r.error);
	return r.value;
}

const ovText = {
	en: { l: 'L', r: 'R' },
	vi: { l: 'L', r: 'R' },
} satisfies Record<Lang, Record<string, string>>;

function* overviewRun(ops: Op[], lang: Lang): Generator<Step<GeoFrame>> {
	const s = runOps(ops);
	const view = { x: [-5, 10] as [number, number], y: [2, 10] as [number, number] };
	const fr = frame(s, view, lang, {});
	const pts: GPoint[] = [];
	const count = (arr: number[]) => arr.reduce<Record<number, number>>((m, v) => ((m[v] = (m[v] ?? 0) + 1), m), {});
	for (const [v, c] of Object.entries(count(s.left()))) pts.push({ at: [Number(v), s.valueAt(Number(v))] as Pt, label: `${ovText[lang].l}${c > 1 ? `×${c}` : ''}`, mark: 'candidate', dir: 'nw' });
	for (const [v, c] of Object.entries(count(s.right()))) pts.push({ at: [Number(v), s.valueAt(Number(v))] as Pt, label: `${ovText[lang].r}${c > 1 ? `×${c}` : ''}`, mark: 'candidate', dir: 'ne' });
	fr.scene.points = pts;
	fr.legend = [...(fr.legend ?? []), { mark: 'candidate', label: lang === 'en' ? 'breakpoint: the slope grows by 1 per copy' : 'điểm gãy: hệ số góc tăng 1 cho mỗi bản sao' }];
	yield { state: fr, msg: 'overview', args: { min: s.minF } };
}

const overviewMessages: Messages = {
	en: {
		overview:
			'f(x) = |x − 4| + |x − 1|, widened by 2, plus max(0, x − 5), stored as min_f = {min}, L = {−1, −1} and R = {5, 6, 6}. Left of every L point the slope is −2, it rises by 1 at each breakpoint, and right of every R point it is +3. Nothing else is stored.',
	},
	vi: {
		overview:
			'f(x) = |x − 4| + |x − 1|, mở rộng 2, cộng thêm max(0, x − 5), được lưu bằng min_f = {min}, L = {−1, −1} và R = {5, 6, 6}. Bên trái mọi điểm của L hệ số góc là −2, nó tăng 1 tại mỗi điểm gãy, và bên phải mọi điểm của R nó là +3. Không lưu gì khác.',
	},
};

export const overviewDemo: EngineDemo<Op[], GeoFrame> = {
	id: 'slope-overview',
	code: '// f = min_f + Σ max(0, l − x) + Σ max(0, x − r)',
	messages: overviewMessages,
	errors: slopeErrors,
	fields: [{ key: 'ops', label: { en: 'Operations', vi: 'Thao tác' } }],
	example: OVERVIEW,
	random: () => OVERVIEW,
	format: (ops) => ({ ops: formatOps(ops) }),
	parse: () => ({ ok: true, value: OVERVIEW }),
	run: (ops, lang) => overviewRun(ops, lang),
};

// ---- counterexample: a minimum of two valleys is not convex --------------------------------------

/** g(x) = min(2|x|, 2|x − 6|): two valleys of depth 0 and a peak of height 6 at x = 3. */
export const twoValleys = (x: number) => Math.min(2 * Math.abs(x), 2 * Math.abs(x - 6));
export const slopesOf = (f: (x: number) => number, xs: number[]) => xs.slice(1).map((x, i) => f(x) - f(xs[i]));

function* counterRun(_: Op[], lang: Lang): Generator<Step<GeoFrame>> {
	const xs = Array.from({ length: 15 }, (_, i) => i - 4);
	const curve: Pt[] = xs.map((x) => [x, twoValleys(x)]);
	yield {
		state: {
			scene: {
				polygons: [{ pts: curve, open: true, mark: 'visited' }],
				points: [
					{ at: [0, 0], mark: 'done', label: lang === 'en' ? 'min 0' : 'min 0', dir: 's' },
					{ at: [6, 0], mark: 'done', label: lang === 'en' ? 'min 0' : 'min 0', dir: 's' },
					{ at: [3, 6], mark: 'bad', label: lang === 'en' ? 'slope +2 → −2' : 'hệ số góc +2 → −2', dir: 'n' },
				],
				view: { x: [-4, 10], y: [-1, 9] },
			},
			legend: [
				{ mark: 'visited', label: 'g(x) = min(2|x|, 2|x − 6|)' },
				{ mark: 'bad', label: lang === 'en' ? 'the slope drops: no heap can store it' : 'hệ số góc giảm: không heap nào lưu được' },
			],
		},
		msg: 'counter',
	};
}

const counterMessages: Messages = {
	en: {
		counter:
			'The minimum of two convex functions: "stand near 0 or near 6". Its slopes read −2, −2, −2, −2, +2, +2, +2, −2, −2, −2, +2, … from left to right: the slope falls at x = 3. Two heaps can only describe slopes that never fall (every breakpoint adds +1), so this function has no slope-trick representation.',
	},
	vi: {
		counter:
			'Min của hai hàm lồi: "đứng gần 0 hoặc gần 6". Hệ số góc từ trái sang phải là −2, −2, −2, −2, +2, +2, +2, −2, −2, −2, +2, …: hệ số góc giảm tại x = 3. Hai heap chỉ mô tả được dãy hệ số góc không bao giờ giảm (mỗi điểm gãy cộng +1), nên hàm này không biểu diễn được bằng slope trick.',
	},
};

export const counterDemo: EngineDemo<Op[], GeoFrame> = {
	id: 'slope-counter',
	code: '// g(x) = min(2|x|, 2|x - 6|)',
	messages: counterMessages,
	errors: slopeErrors,
	fields: [{ key: 'ops', label: { en: 'Operations', vi: 'Thao tác' } }],
	example: [],
	random: () => [],
	format: () => ({ ops: '' }),
	parse: () => ({ ok: true, value: [] }),
	run: (ops, lang) => counterRun(ops, lang),
};

// ---- numbers of How Far It Scales ----------------------------------------------------------------

/** Snuketoon at its limits: N shots, times up to 10^9. */
export function scaleNumbers() {
	const N = 200000;
	const T = 1e9;
	return {
		N,
		bruteCells: (2 * T + 1) * T, // positions [−T, T] times T seconds, one radius-1 min each
		heapOps: Math.round(2 * N * Math.log2(3 * N)), // two heap operations per shot on heaps of up to 2N + 10 values
		breakpoints: 2 * (N + 10) + N, // seeds in both heaps plus one breakpoint per shot
		memoryMB: ((2 * (N + 10) + N) * 8) / 1e6,
		maxAnswer: N * 2e9, // each shot costs at most |X| + T ≤ 2 · 10^9
	};
}

export { Slope };

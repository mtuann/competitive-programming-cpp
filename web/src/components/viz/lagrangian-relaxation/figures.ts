/**
 * Figures and printed numbers of the Lagrangian Relaxation page (EN and VI import the same functions).
 * Step indices are searched in the demo's run, never typed by hand; aliens.test.ts asserts every number.
 */
import type { Lang, Messages, Step } from '../kit/types';
import { collect } from '../kit/types';
import type { EngineDemo } from '../kit/stepper/demo';
import type { GeoFrame, GPoint, GSegment, Pt } from '../engines/geometry/types';
import { aliensDemo, aliensErrors, EXAMPLE, exactAll, relaxedTrace, search, type Input } from './aliens';

export { aliensDemo, EXAMPLE };

const steps = () => collect(aliensDemo.run(EXAMPLE, 'en'));

/** Step indices of the worked example (Red and Blue Lamps sample 1 after the reduction). */
export function workedSteps() {
	const s = steps();
	const probe = (lam: number) => s.findIndex((x) => x.args?.lam === lam && x.msg !== 'answer');
	return { table: 0, p1: 1, p2: 2, tie5: probe(5), tie6: probe(6), done: s.length - 1, total: s.length };
}

/** f, the probes and the answer of the worked example. */
export function workedNumbers() {
	const s = search(EXAMPLE);
	return { f: exactAll(EXAMPLE.w), probes: s.probes.map((p) => [p.lam, p.g, p.count] as const), lam: s.lam, g: s.g, answer: s.answer };
}

/** The (skip, take) table of the relaxed DP at λ = 5 printed on the page. */
export const traceAt5 = () => relaxedTrace(EXAMPLE.w, 5);

// ---- counterexample: a non-concave f ---------------------------------------------------------------

/** Exactly k items of total size at most 6; items (size 6, value 10) and three (size 2, value 3). */
export const NONCONCAVE = [0, 10, 6, 9];

function* counterRun(_: Input, lang: Lang): Generator<Step<GeoFrame>> {
	const f = NONCONCAVE;
	const sx = 3;
	const P = (k: number): Pt => [k * sx, f[k]];
	const points: GPoint[] = f.map((v, k) => ({ at: P(k), label: `k=${k}: ${v}`, mark: k === 2 ? 'bad' : 'visited', dir: k === 2 ? 's' : k === 1 ? 'w' : k === 3 ? 'se' : 'n' }));
	// the trick answers at λ = −1: g = 12 (k = 3), 12 + (−1)·2 = 10
	const lam = -1;
	const g = 12;
	const segments: GSegment[] = [
		{ a: P(0), b: P(1), mark: 'muted' },
		{ a: P(1), b: P(2), mark: 'muted' },
		{ a: P(2), b: P(3), mark: 'muted' },
		{ a: P(1), b: P(3), mark: 'candidate', dashed: true },
		{ a: [-0.6 * sx, g + lam * -0.6], b: [3.6 * sx, g + lam * 3.6], mark: 'active', dashed: true },
	];
	points.push({ at: [2 * sx, 10], label: lang === 'en' ? 'trick: 10' : 'kỹ thuật: 10', mark: 'active', dir: 's' });
	yield {
		state: {
			scene: { points, segments, view: { x: [-0.6 * sx, 3.6 * sx], y: [-2, 14] }, grid: false },
			legend: [
				{ mark: 'visited', label: lang === 'en' ? 'f(k), exactly k items, size ≤ 6' : 'f(k), đúng k món, tổng kích thước ≤ 6' },
				{ mark: 'bad', label: lang === 'en' ? 'f(2) = 6: below the hull, no line touches it' : 'f(2) = 6: dưới bao lồi, không đường nào chạm' },
				{ mark: 'candidate', label: lang === 'en' ? 'upper hull' : 'bao trên' },
				{ mark: 'active', label: lang === 'en' ? 'what the search returns' : 'kết quả của tìm kiếm' },
			],
		},
		msg: 'counter',
	};
}

const counterMessages: Messages = {
	en: {
		counter:
			'f = 0, 10, 6, 9: slopes 10, −4, 3 grow again, so f is not concave. For f(2) − 2λ to beat k = 1 we need λ ≤ −4, to beat k = 3 we need λ ≥ 3: no λ makes k = 2 optimal. The search stops at λ = −1 (count 3) and returns g + 2λ = 12 − 2 = 10, the hull, not f(2) = 6.',
	},
	vi: {
		counter:
			'f = 0, 10, 6, 9: hệ số góc 10, −4, 3 lại tăng, nên f không lõm. Để f(2) − 2λ thắng k = 1 cần λ ≤ −4, để thắng k = 3 cần λ ≥ 3: không λ nào làm k = 2 tối ưu. Việc tìm kiếm dừng ở λ = −1 (count 3) và trả về g + 2λ = 12 − 2 = 10, tức bao lồi, không phải f(2) = 6.',
	},
};

export const counterDemo: EngineDemo<Input, GeoFrame> = {
	id: 'aliens-counter',
	code: '// f = 0 10 6 9: not concave',
	messages: counterMessages,
	errors: aliensErrors,
	fields: [{ key: 'w', label: { en: 'Weights', vi: 'Trọng số' } }],
	example: EXAMPLE,
	random: () => EXAMPLE,
	format: () => ({ w: '' }),
	parse: () => ({ ok: true, value: EXAMPLE }),
	run: (inp, lang) => counterRun(inp, lang),
};

// ---- numbers of How Far It Scales ----------------------------------------------------------------

/** Red and Blue Lamps at its limits: N = 2·10^5, R up to N / 2, A_i up to 10^9. */
export function scaleNumbers() {
	const N = 200000;
	const R = N / 2;
	const sum = 2 * (N - 1) * 1e9; // Σ B_i, B_i = A_{i−1} + A_i
	const range = 3 * sum + 2; // [−2·sum − 1, sum + 1)
	const probes = Math.ceil(Math.log2(range));
	return { N, R, directCells: N * R * 2, probes, relaxedCells: (probes + 1) * N * 2, maxAnswer: (N - 1) * 1e9 };
}

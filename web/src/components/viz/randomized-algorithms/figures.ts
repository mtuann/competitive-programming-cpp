/**
 * Figures and printed numbers of the Randomized Algorithms page (EN and VI import the same functions).
 * figures.test.ts asserts every number the prose prints.
 */
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { collect } from '../kit/types';
import type { EngineDemo } from '../kit/stepper/demo';
import type { DpTableState } from '../engines/dp-table/dp-table';
import { orient, type GeoFrame, type GPoint } from '../engines/geometry/types';
import { EXAMPLE, findLinesSteps, hitFraction, needOf, trialsFor } from './findlines';

type LegendItem = { mark: Mark; label: string };

const T = {
	en: { heavy: 'on the heavy line y = x', other: 'other points', k: 'k', first: 'P(K = k)', miss: 'P(K > k)', cap: 'T' },
	vi: { heavy: 'trên đường thẳng nặng y = x', other: 'các điểm khác', k: 'k', first: 'P(K = k)', miss: 'P(K > k)', cap: 'T' },
} as const;

/** F1 overview: the worked example's points with the one heavy line; one frame, message as caption. */
const ovMessages: Messages = {
	en: { ov: 'The random experiment: draw a pair of the {n} points. The good event: both lie on the heavy line ({good} of the {all} ordered pairs, q = 3/14). The bad event: all T draws miss, probability (1 − q)^T. A hit is verified exactly, so "possible" is never wrong.' },
	vi: { ov: 'Phép thử ngẫu nhiên: rút một cặp trong {n} điểm. Sự kiện tốt: cả hai nằm trên đường thẳng nặng ({good} trong {all} cặp có thứ tự, q = 3/14). Sự kiện xấu: cả T lần rút đều trượt, xác suất (1 − q)^T. Lần trúng được kiểm tra chính xác, nên "possible" không bao giờ sai.' },
};

export const overviewDemo: EngineDemo<null, GeoFrame> = {
	id: 'ra-overview',
	code: '',
	messages: ovMessages,
	errors: { en: {}, vi: {} },
	fields: [],
	example: null,
	random: () => null,
	format: () => ({}),
	parse: () => ({ ok: true, value: null }),
	*run(_x: null, lang: Lang): Generator<Step<GeoFrame>> {
		const pts = EXAMPLE.pts;
		const a = pts[0];
		const b = pts[6];
		const points: GPoint[] = pts.map((at, k) => ({ at, label: `${k}`, mark: orient(a, b, at) === 0 ? 'done' : 'muted', dir: 'ne' }));
		const [good, all] = hitFraction(pts, needOf(pts.length, EXAMPLE.p));
		yield {
			msg: 'ov',
			args: { n: pts.length, good, all },
			state: {
				scene: { points, rays: [{ from: a, through: b, mark: 'done' }, { from: b, through: a, mark: 'done' }], view: { x: [-10, 10], y: [-10, 10] } },
				legend: [
					{ mark: 'done', label: T[lang].heavy },
					{ mark: 'muted', label: T[lang].other },
				],
			},
		};
	},
};

/** Step indices of the worked run (seed 7): the first pick, the first miss, the hit. */
export function stepIndex() {
	const s = collect(findLinesSteps(EXAMPLE, 'en'));
	const at = (m: string) => s.findIndex((x) => x.msg === m);
	return { init: 0, pick1: at('pick'), miss1: at('miss'), hit: at('hit'), total: s.length };
}

/** Worked example, Las Vegas view: P(first hit at trial k) and P(k misses in a row) for q = 3/14, plus the budget T. */
export function trialTable(lang: Lang, ks = [1, 2, 3, 4, 5, 6]) {
	const q = 3 / 14;
	const budget = trialsFor(q, 1e-3);
	const cols = [...ks, budget];
	const fmt = (v: number) => (v < 0.01 ? v.toFixed(4) : v.toFixed(3));
	const marks: Record<string, Mark | undefined> = {};
	marks[`1,${cols.length - 1}`] = 'done';
	marks['0,2'] = 'active';
	return {
		state: {
			cells: [cols.map((k) => fmt(Math.pow(1 - q, k - 1) * q)), cols.map((k) => fmt(Math.pow(1 - q, k)))],
			rowHeaders: [T[lang].first, T[lang].miss],
			colHeaders: cols.map((k, i) => (i === cols.length - 1 ? `${T[lang].cap} = ${k}` : `${k}`)),
			corner: T[lang].k,
			marks,
		} as DpTableState,
		legend: [] as LegendItem[],
		budget,
		missAll: Math.pow(1 - q, budget),
		expected: 1 / q,
	};
}

/** Numbers printed in the prose (Finding Lines limits, amplification, union bound). */
export function numbers() {
	const qSmall = (3 * 2) / (15 * 14);
	const qBig = (20000 * 19999) / (100000 * 99999);
	return {
		qSmall,
		qBig,
		tSmall: trialsFor(qSmall, 1e-12),
		tBig: trialsFor(qBig, 1e-12),
		workBig: trialsFor(qBig, 1e-12) * 100000,
		amplify: Math.pow(1 / 4, 5),
		pairs: (100000 * 99999) / 2,
	};
}

/**
 * Figures for the Sweep Line page (EN and VI import the same functions). Step indices are found from the demo's
 * run, never typed by hand; figures.test.ts asserts every number the page prints.
 */
import { collect } from '../kit/types';
import { EXAMPLE, hvSweep, type Seg } from './sweep';
import { OIL_EXAMPLE, oilSweep, type OilInput } from './angular';

export const stepsOf = (s: Seg[] = EXAMPLE) => collect(hvSweep(s, 'en'));

export function workedSteps() {
	const s = stepsOf();
	const find = (msg: string, seg: string) => s.findIndex((x) => x.msg.startsWith(msg) && x.args?.s === seg);
	return {
		sorted: s.findIndex((x) => x.msg === 'sorted'),
		v1: find('query', 'V1'),
		insH3: find('insert', 'H3'),
		overview: find('query', 'V2'),
		remH3: find('remove', 'H3'),
		v3: find('query', 'V3'),
		v4: find('query', 'V4'),
		total: s.length,
	};
}

/** The union-area slabs of the CSES 1741 sample: [x from, x to, covered length]. */
export function areaSlabs(rects: [number, number, number, number][]) {
	const xs = [...new Set(rects.flatMap((r) => [r[0], r[2]]))].sort((a, b) => a - b);
	const out: [number, number, number][] = [];
	for (let i = 0; i + 1 < xs.length; i++) {
		const mid = (xs[i] + xs[i + 1]) / 2;
		const iv = rects.filter((r) => r[0] <= mid && mid <= r[2]).map((r) => [r[1], r[3]] as [number, number]).sort((a, b) => a[0] - b[0]);
		let len = 0;
		let end = -Infinity;
		for (const [lo, hi] of iv) {
			if (hi > end) len += hi - Math.max(lo, end), (end = hi);
		}
		out.push([xs[i], xs[i + 1], len]);
	}
	return out;
}

export const AREA_SAMPLE: [number, number, number, number][] = [
	[1, 3, 4, 5],
	[3, 1, 7, 4],
	[5, 3, 8, 6],
];

/** Angular Sweep section: step indices of the Oil pivot demo (sample 1 divided by 10, pivot D3). */
export const oilStepsOf = (i: OilInput = OIL_EXAMPLE) => collect(oilSweep(i, 'en'));

export function angularSteps() {
	const s = oilStepsOf();
	const ev = (msg: string, dep: string, k = 0) => s.map((x, i) => [x, i] as const).filter(([x]) => x.msg === msg && x.args?.s === dep)[k][1];
	return {
		fold: s.findIndex((x) => x.msg.startsWith('fold')),
		sorted: s.findIndex((x) => x.msg === 'sorted'),
		addD5: ev('add', 'D5'),
		addD1: ev('add', 'D1'),
		removeD5: ev('remove', 'D5'),
		total: s.length,
	};
}

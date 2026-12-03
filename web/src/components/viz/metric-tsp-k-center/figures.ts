/**
 * Figures and printed numbers of the Metric TSP And k-Center page (EN and VI import the same functions).
 * Step indices are searched in the demos' runs, never typed by hand; figures.test.ts asserts every number.
 */
import { collect } from '../kit/types';
import type { Pt } from '../engines/geometry/types';
import { EXAMPLE, heldKarp, KC_EXAMPLE, kcDemo, kCenterGreedy, kCenterOpt, preorder, prim, tourDemo, tourLength, type KcInput } from './tsp';

export { tourDemo, kcDemo, EXAMPLE, KC_EXAMPLE };

/** Step indices of the worked example (MST doubling on EXAMPLE). */
export function workedSteps() {
	const s = collect(tourDemo.run(EXAMPLE, 'en'));
	const shorts = s.map((x, i) => (x.msg === 'short' ? i : -1)).filter((i) => i >= 0);
	return { mst: s.findIndex((x) => x.msg === 'mst'), firstChild: s.findIndex((x) => x.msg === 'child'), firstShort: shorts[0], lastShort: shorts.at(-1)!, total: s.length };
}

export function workedNumbers() {
	const { weight, par } = prim(EXAMPLE);
	const tour = preorder(prim(EXAMPLE).child);
	return { mst: weight, par, tour, len: tourLength(EXAMPLE, tour), opt: heldKarp(EXAMPLE) };
}

/** k-center worked example. */
export function kcNumbers() {
	const g = kCenterGreedy(KC_EXAMPLE.pts, KC_EXAMPLE.k);
	return { ...g, opt: kCenterOpt(KC_EXAMPLE.pts, KC_EXAMPLE.k) };
}

/** The tight k-center example: three points on a line, k = 1, greedy starts at an end. */
export const KC_TIGHT: KcInput = {
	pts: [
		[-4, 0],
		[0, 0],
		[4, 0],
	],
	k: 1,
};
export function tightNumbers() {
	return { greedy: kCenterGreedy(KC_TIGHT.pts, 1).radius, opt: kCenterOpt(KC_TIGHT.pts, 1) };
}

/** Kattis sample (motivating problem): numbers measured with the template (exact Euclidean lengths). */
export const KATTIS: Pt[] = [
	[95.0129, 61.5432],
	[23.1139, 79.1937],
	[60.6843, 92.1813],
	[48.5982, 73.8207],
	[89.1299, 17.6266],
	[76.2097, 40.5706],
	[45.6468, 93.547],
	[1.8504, 91.6904],
	[82.1407, 41.027],
	[44.4703, 89.365],
];
export function kattisNumbers() {
	const { weight, child } = prim(KATTIS);
	const tour = preorder(child);
	const greedy = [0, 8, 5, 4, 3, 9, 6, 2, 1, 7];
	return { mst: weight, tour, doubling: tourLength(KATTIS, tour), greedy: tourLength(KATTIS, greedy), opt: heldKarp(KATTIS) };
}

/**
 * Figures for the Nearest Pair page (EN and VI import the same functions). Step indices are found from the
 * demo's run, never typed by hand; figures.test.ts asserts every number the page prints.
 */
import { collect } from '../kit/types';
import type { Pt } from '../engines/geometry/types';
import { closestPairSweep, dist2, EXAMPLE, isqrt, sortXY, type SweepCounts } from './sweep';

export const stepsOf = (input: Pt[] = EXAMPLE) => collect(closestPairSweep(input, 'en'));

/** Step indices of the worked example and the overview. */
export function workedSteps() {
	const s = stepsOf();
	const at = (msg: string, k: number) => s.findIndex((x) => x.msg === msg && (x.vars?.k === k || x.args?.p === `${k}`));
	return {
		sorted: s.findIndex((x) => x.msg === 'sorted'),
		firstBetter: s.findIndex((x) => x.msg === 'better'),
		firstRemove: s.findIndex((x) => x.msg === 'remove'),
		overview: at('window', 7),
		best10: s.findIndex((x) => x.msg === 'better' && x.vars?.c === 10),
		emptyWindow: at('window', 6),
		total: s.length,
	};
}

export function exampleCounts(): SweepCounts {
	const c = { checks: 0, removed: 0, best: 0, pair: [0, 0] } as SweepCounts;
	collect(closestPairSweep(EXAMPLE, 'en', c));
	return c;
}

/** All pairs of the example by squared distance (for the brute-force paragraph). */
export function allPairs(pts: Pt[] = EXAMPLE) {
	const p = sortXY(pts);
	const out: { i: number; j: number; d2: number }[] = [];
	for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) out.push({ i, j, d2: dist2(p[i], p[j]) });
	return out.sort((a, b) => a.d2 - b.d2);
}

/**
 * Packing bound: the closed d x 2d rectangle (d = 1 after scaling) cut into 6 cells of d/2 x 2d/3 has cell
 * diameter 5d/6 < d, so it holds at most 6 points that are pairwise >= d apart.
 */
export const CELL_DIAMETER = Math.hypot(1 / 2, 2 / 3);

/** Counterexample: the same sweep fed in input order (no sort by x) erases points a later, more-left point needs. */
export const UNSORTED: Pt[] = [
	[0, 0],
	[3, 0],
	[20, 0],
	[2, 0],
];

/** The template's loop without the sort; returns the best squared distance it finds and what it erased. */
export function sweepInOrder(p: Pt[]) {
	let best = dist2(p[0], p[1]);
	let left = 0;
	const strip = new Set<number>();
	const erased: number[] = [];
	for (let k = 0; k < p.length; k++) {
		const d = isqrt(best);
		while (left < k && p[left][0] < p[k][0] - d) strip.delete(left), erased.push(left++);
		for (const q of strip) if (Math.abs(p[q][1] - p[k][1]) <= d) best = Math.min(best, dist2(p[q], p[k]));
		strip.add(k);
	}
	return { best, erased };
}

/** Checks made by the sweep when the y-window is dropped (scan the whole strip): n(n-1)/2 on one vertical line. */
export function checksWithoutWindow(p: Pt[]) {
	const s = sortXY(p);
	let best = dist2(s[0], s[1]);
	let left = 0;
	let checks = 0;
	for (let k = 0; k < s.length; k++) {
		const d = isqrt(best);
		while (s[left][0] < s[k][0] - d) left++;
		for (let q = left; q < k; q++) (checks += 1), (best = Math.min(best, dist2(s[q], s[k])));
	}
	return { best, checks };
}

/** Memory at n = 2e5: points 16 B, ord 4 B, strip nodes about 48 B (pair 16 B + red-black node 32 B). */
export const MEMORY = { n: 200000, points: 16 * 200000, ord: 4 * 200000, strip: 48 * 200000 };

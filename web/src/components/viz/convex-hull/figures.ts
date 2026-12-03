/**
 * Figures for the Convex Hull page (EN and VI import the same functions). Step indices are found from
 * the engine's run, never typed by hand; figures.test.ts asserts every number the page prints.
 */
import { collect } from '../kit/types';
import { convexHullDemo } from '../engines/geometry/demos/convex-hull';
import { orient, type Pt } from '../engines/geometry/types';
import { hullBoundaryDemo, hullDemo, SAMPLE } from './hull';

const stepsOf = (d: typeof hullDemo, input: Pt[] = SAMPLE) => collect(d.run(input, 'en'));

/** Step indices of the worked example (CSES sample, corners-only run, then the keep-collinear run). */
export function workedSteps() {
	const s = stepsOf(hullDemo);
	const b = stepsOf(hullBoundaryDemo);
	const lowerPushes = s.map((x, i) => [x, i] as const).filter(([x]) => x.msg.startsWith('push') && (x.args as { pass?: string } | undefined)?.pass === 'lower');
	return {
		sorted: s.findIndex((x) => x.msg === 'sorted'),
		firstPop: s.findIndex((x) => x.msg === 'pop.right'),
		lowerDone: lowerPushes.at(-1)![1],
		straight: s.findIndex((x) => x.msg === 'pop.straight'),
		keep: b.findIndex((x) => x.msg === 'push.straight'),
		total: s.length,
		totalBoundary: b.length,
	};
}

/** Overview: the gallery's 9-point example just before the join (lower chain done, upper chain built). */
export function overviewStep() {
	return stepsOf(convexHullDemo, convexHullDemo.example).length - 2;
}

/** Monotone chain written plainly (for tests and the counterexample): pop while cross(...) fails `keep`. */
export function chain(pts: Pt[], keepCollinear: boolean, guardLine: boolean): Pt[] {
	const s = [...pts].sort((p, q) => p[0] - q[0] || p[1] - q[1]).filter((p, i, a) => i === 0 || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1]);
	if (s.length <= (keepCollinear ? 2 : 1)) return s;
	if (keepCollinear && guardLine && s.every((p) => orient(s[0], s[1], p) === 0)) return s;
	const pass = (order: Pt[]) => {
		const st: Pt[] = [];
		for (const p of order) {
			while (st.length >= 2) {
				const c = orient(st[st.length - 2], st[st.length - 1], p);
				if (c > 0 || (keepCollinear && c === 0)) break;
				st.pop();
			}
			st.push(p);
		}
		return st;
	};
	const lower = pass(s);
	const upper = pass([...s].reverse());
	return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

/** Counterexample: keep-collinear rule without the all-collinear branch on (0,0), (1,1), (2,2). */
export const LINE: Pt[] = [
	[0, 0],
	[1, 1],
	[2, 2],
];

/** Largest C such that 4·C² (the worst chain cross, a three-point orientation) fits in a signed 64-bit integer. */
export function longLongBound(): bigint {
	const max = (1n << 63n) - 1n;
	let lo = 0n;
	let hi = 1n << 32n;
	while (hi - lo > 1n) {
		const mid = (lo + hi) / 2n;
		if (4n * mid * mid <= max) lo = mid;
		else hi = mid;
	}
	return lo;
}

/** Memory of the template at n = 2e5: input, sorted copy, lower, upper, joined hull, 16 bytes per point. */
export const MEMORY = { n: 200000, bytesPerPoint: 16, arrays: 5, total: 5 * 200000 * 16 };

/** One pass of the chain in the given order, without sorting (for the counterexample). */
export function lowerPass(order: Pt[], keepCollinear = false): Pt[] {
	const st: Pt[] = [];
	for (const p of order) {
		while (st.length >= 2) {
			const c = orient(st[st.length - 2], st[st.length - 1], p);
			if (c > 0 || (keepCollinear && c === 0)) break;
			st.pop();
		}
		st.push(p);
	}
	return st;
}

/** Counterexample input: the stack fed in input order (not sorted) loses the corner (4, 0). */
export const UNSORTED: Pt[] = [
	[0, 0],
	[4, 0],
	[2, -2],
	[2, 2],
];

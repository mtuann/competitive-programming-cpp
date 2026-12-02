/**
 * Static figures and tables of the ternary search page (EN and VI), computed from ternary-search.ts so every number
 * printed on the page comes from code (asserted in figures.test.ts).
 */
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';
import { collect } from '../kit/types';
import type { GeoFrame, Pt } from '../engines/geometry/types';
import { EXAMPLE_A, EXAMPLE_B, EXAMPLE_F, PLATEAU_F, devuCost, slopeRun, slopeSteps, ternaryRun, ternarySteps, worstCalls } from './ternary-search';

const T = {
	en: {
		curve: 'f(x)',
		kept: 'kept: a minimum is here',
		probe: 'm1 and m2, compared',
		dropped: 'discarded: every x ≤ m1 is worse than m2',
		title: 'f(x) of the worked example, first comparison',
	},
	vi: {
		curve: 'f(x)',
		kept: 'giữ lại: có một điểm nhỏ nhất ở đây',
		probe: 'm1 và m2, đem so sánh',
		dropped: 'đã loại: mọi x ≤ m1 đều tệ hơn m2',
		title: 'f(x) của ví dụ minh họa, phép so sánh đầu tiên',
	},
} satisfies Record<Lang, Record<string, string>>;

/** F1: the worked example's f drawn as a curve, with the first probe pair and the discarded third. */
export function overview(lang: Lang): { frame: GeoFrame; m1: number; m2: number; f1: number; f2: number } {
	const t = T[lang];
	const run = ternaryRun(1, EXAMPLE_F.length, (x) => EXAMPLE_F[x - 1]);
	const { m1, m2, f1, f2 } = run.probes[0];
	const pts: Pt[] = EXAMPLE_F.map((v, i) => [i + 1, v]);
	const markOf = (x: number): Mark => (x === m1 || x === m2 ? 'active' : x <= m1 ? 'muted' : 'range');
	const frame: GeoFrame = {
		scene: {
			view: { x: [0, 13], y: [8, 21] },
			polygons: [{ pts, open: true }],
			segments: [
				{ a: [m1, 8], b: [m1, f1], mark: 'active', dashed: true },
				{ a: [m2, 8], b: [m2, f2], mark: 'active', dashed: true },
			],
			points: pts.map(([x, y]) => ({
				at: [x, y] as Pt,
				mark: markOf(x),
				label: x === m1 ? `m1 = ${m1}` : x === m2 ? `m2 = ${m2}` : undefined,
				dir: x === m1 ? 'ne' : x === m2 ? 'se' : 'n',
			})),
		},
		legend: [
			{ mark: 'active', label: t.probe },
			{ mark: 'range', label: t.kept },
			{ mark: 'muted', label: t.dropped },
		],
	};
	return { frame, m1, m2, f1, f2 };
}

/** The f table of the worked example: x, the a-part, the b-part, f(x), and the slope f(x+1) - f(x). */
export function costRows() {
	return EXAMPLE_F.map((fx, i) => {
		const x = i + 1;
		const up = EXAMPLE_A.reduce((s, v) => s + Math.max(0, x - v), 0);
		const down = EXAMPLE_B.reduce((s, v) => s + Math.max(0, v - x), 0);
		return { x, up, down, f: fx, slope: i + 1 < EXAMPLE_F.length ? EXAMPLE_F[i + 1] - fx : null };
	});
}

/** Step indices of the visualizer's run on the worked example that the page shows as static figures. */
export function workedSteps() {
	const steps = collect(ternarySteps(EXAMPLE_F, 'en'));
	const probes = steps.map((s, k) => (s.msg === 'probe' ? k : -1)).filter((k) => k >= 0);
	const scan = steps.findIndex((s) => s.msg === 'scan');
	return { probes, scan, last: steps.length - 1, run: ternaryRun(1, EXAMPLE_F.length, (x) => EXAMPLE_F[x - 1]) };
}

/** The plateau counterexample: where ternary_min ends and what it misses. */
export function plateau() {
	const run = ternaryRun(1, PLATEAU_F.length, (x) => PLATEAU_F[x - 1]);
	const slope = slopeRun(1, PLATEAU_F.length, (x) => PLATEAU_F[x - 1]);
	const steps = collect(ternarySteps(PLATEAU_F, 'en'));
	const mirror = [...PLATEAU_F].reverse(); // 5 3 3 3 3 3 3 1
	const mSlope = slopeRun(1, mirror.length, (x) => mirror[x - 1]);
	const mTern = ternaryRun(1, mirror.length, (x) => mirror[x - 1]);
	return {
		f: PLATEAU_F,
		run,
		returned: PLATEAU_F[run.best - 1],
		truth: Math.min(...PLATEAU_F),
		slopeBest: slope.best,
		slopeValue: PLATEAU_F[slope.best - 1],
		last: steps.length - 1,
		mirror,
		mirrorSlopeBest: mSlope.best,
		mirrorSlopeValue: mirror[mSlope.best - 1],
		mirrorTernaryValue: mirror[mTern.best - 1],
	};
}

/** The slope search on the worked example. */
export function slopeExample() {
	const run = slopeRun(1, EXAMPLE_F.length, (x) => EXAMPLE_F[x - 1]);
	const steps = collect(slopeSteps(EXAMPLE_F, 'en'));
	return { ...run, value: EXAMPLE_F[run.best - 1], steps: steps.length };
}

/** How Far It Scales: worst-case calls of f for a range of R integers, and the operation counts for the problem. */
export function scaling() {
	const ranges = [1000n, 1000000n, 1000000000n, 1000000000000000000n];
	const rows = ranges.map((R) => ({ R, ...worstCalls(R) }));
	const N = 200000; // n + m at the limits
	const R9 = worstCalls(1000000000n);
	return {
		rows,
		N,
		bruteAllX: 1e9 * N, // every x in [1, 1e9]
		bruteValues: N * N, // every input value as x
		ternaryOps: R9.ternary * N,
		slopeOps: R9.slope * N,
		inputBytes: N * 8, // a and b stored as long long: the only array; the search itself keeps O(1) values
		limitBytes: 256 * 1024 * 1024,
	};
}

/** Real version: interval left after k iterations, per call of f. */
export function realRates() {
	const third = 2 / 3;
	const golden = (Math.sqrt(5) - 1) / 2;
	return {
		after100: Math.pow(third, 100) * 2e9, // [-1e9, 1e9] after 100 ternary iterations
		perCallTernary: Math.sqrt(third), // 2 calls per iteration
		perCallGolden: golden,
		perCallDichotomy: Math.SQRT1_2, // m and m + eps: half per 2 calls
		callsTernary: 2 * Math.ceil(Math.log(1e-9) / Math.log(third)),
		callsGolden: Math.ceil(Math.log(1e-9) / Math.log(golden)) + 1,
		callsDichotomy: 2 * Math.ceil(Math.log2(1e9)),
		ulp1e9: 2 ** -23, // spacing of doubles near 1e9
	};
}

export { devuCost, EXAMPLE_A, EXAMPLE_B, EXAMPLE_F, PLATEAU_F };

/** Codeforces 1288A Deadline: f(x) = x + ceil(d / (x + 1)) looks unimodal but has flat steps; ternary_min fails for d = 9. */
export function deadline(d = 9) {
	const f = (x: number) => x + Math.ceil(d / (x + 1));
	const values = Array.from({ length: d + 1 }, (_, x) => f(x));
	const run = ternaryRun(0, d, f);
	let firstFail = 0;
	for (let dd = 1; dd <= 1000 && !firstFail; dd++) {
		const g = (x: number) => x + Math.ceil(dd / (x + 1));
		const r = ternaryRun(0, dd, g);
		const best = Math.min(...Array.from({ length: dd + 1 }, (_, x) => g(x)));
		if (g(r.best) !== best) firstFail = dd;
	}
	return { values, returned: f(run.best), truth: Math.min(...values), at: values.indexOf(Math.min(...values)), firstFail };
}

/**
 * Static figures and numbers of the functional graphs page (EN and VI), computed from functional-graphs.ts so
 * every number printed on the page comes from code (asserted in figures.test.ts).
 */
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';
import { collect } from '../kit/types';
import {
	EXAMPLE_NEXT,
	EXAMPLE_POSITIONS,
	EXAMPLE_QUERY,
	brentRun,
	floydDef,
	floydRun,
	jumpSteps,
	jumpTable,
	kthTrace,
	levelsFor,
	rhoShape,
	walk,
	wrongOrder,
} from './functional-graphs';

const T = {
	en: {
		cycle: 'on the cycle',
		tail: 'tail of the walk from 0',
		entry: 'cycle entry of 0',
		ov: 'The worked example: every vertex has one outgoing edge',
		path: 'The query of the worked example on the graph',
		walked: 'jump of the query',
		start: 'start x',
		answer: 'answer',
	},
	vi: {
		cycle: 'trên chu trình',
		tail: 'phần đuôi của đường đi từ 0',
		entry: 'điểm vào chu trình của 0',
		ov: 'Ví dụ minh họa: mỗi đỉnh có đúng một cạnh đi ra',
		path: 'Truy vấn của ví dụ minh họa trên đồ thị',
		walked: 'một bước nhảy của truy vấn',
		start: 'đỉnh xuất phát x',
		answer: 'đáp án',
	},
} satisfies Record<Lang, Record<string, string>>;

/** F1: the rho shape of the example, with tail / cycle per vertex under it. */
export function overview(lang: Lang) {
	const t = T[lang];
	const rho = rhoShape(EXAMPLE_NEXT);
	const { mu } = { mu: rho[0].tail };
	const tailOf0 = Array.from({ length: mu }, (_, i) => walk(EXAMPLE_NEXT, 0, i));
	const entry = rho[0].entry;
	const markOf = (v: number): Mark | undefined =>
		v === entry ? 'active' : rho[v].tail === 0 ? 'done' : tailOf0.includes(v) ? 'visited' : undefined;
	const nodes = EXAMPLE_NEXT.map((_, v) => ({
		id: v,
		label: v,
		x: EXAMPLE_POSITIONS[v].x,
		y: EXAMPLE_POSITIONS[v].y,
		sub: `${rho[v].tail}+${rho[v].cyc}`,
		mark: markOf(v),
	}));
	const edges = EXAMPLE_NEXT.map((w, v) => ({ from: v, to: w, mark: rho[v].tail === 0 ? ('done' as Mark) : undefined }));
	const legend = [
		{ mark: 'visited' as Mark, label: t.tail },
		{ mark: 'active' as Mark, label: t.entry },
		{ mark: 'done' as Mark, label: t.cycle },
	];
	return { nodes, edges, legend, title: t.ov, rho, entry, tailOf0 };
}

/** Steps of the jump-table run shown as static figures: row 1 complete, the table complete, the query answered. */
export function workedSteps() {
	const steps = collect(jumpSteps(EXAMPLE_NEXT, EXAMPLE_QUERY.x, EXAMPLE_QUERY.k, 'en'));
	const n = EXAMPLE_NEXT.length;
	const row1 = n; // step 0 is row 0, steps 1..n fill row 1
	const full = steps.findIndex((s) => s.msg === 'rowDone');
	const query = steps.findIndex((s) => s.msg === 'query');
	const last = steps.length - 1;
	const up = jumpTable(EXAMPLE_NEXT, levelsFor(15n));
	const trace = kthTrace(up, EXAMPLE_QUERY.x, EXAMPLE_QUERY.k);
	return { steps: steps.length, row1, full, query, last, up, trace };
}

/** The query path drawn on the graph (static GraphView): start, the jumps, the answer. */
export function queryOnGraph(lang: Lang) {
	const t = T[lang];
	const { trace } = workedSteps();
	const visited = new Set(trace.jumps.map((s) => s.from));
	const nodes = EXAMPLE_NEXT.map((_, v) => ({
		id: v,
		label: v,
		x: EXAMPLE_POSITIONS[v].x,
		y: EXAMPLE_POSITIONS[v].y,
		mark: (v === trace.answer ? 'done' : v === EXAMPLE_QUERY.x ? 'active' : visited.has(v) ? 'visited' : undefined) as Mark | undefined,
	}));
	const edges = [
		...EXAMPLE_NEXT.map((w, v) => ({ from: v, to: w, mark: 'muted' as Mark })),
		...trace.jumps.map((s) => ({ from: s.from, to: s.to, mark: 'visited' as Mark, dashed: true, label: `2^${s.j}` })),
	];
	const legend = [
		{ mark: 'active' as Mark, label: t.start },
		{ mark: 'visited' as Mark, label: t.walked },
		{ mark: 'done' as Mark, label: t.answer },
	];
	return { nodes, edges, legend, title: t.path, trace };
}

/** Floyd and Brent on the worked example from x0 = 0. */
export function cycleFinding() {
	const floyd = floydRun(EXAMPLE_NEXT, 0);
	const brent = brentRun(EXAMPLE_NEXT, 0);
	const meetStep = collect(floydDef.run(floydDef.example, { start: 0 })).findIndex((s) => s.msg === 'meet');
	return { floyd, brent, meetStep };
}

/** The counterexample: the table filled vertex by vertex. */
export function counterexample() {
	return wrongOrder(EXAMPLE_NEXT, levelsFor(15n));
}

/** Numbers of How Far It Scales (CSES 1750: n = q = 2e5, k <= 1e9). */
export function scaling() {
	const n = 200000;
	const q = 200000;
	const K = 1e9;
	const levels = levelsFor(1000000000n);
	const levels18 = levelsFor(1000000000000000000n);
	return {
		levels,
		levels18,
		bruteWalk: q * K, // 2e14
		bruteCycle: q * n, // 4e10
		build: n * levels, // 6e6
		query: q * levels, // 6e6
		tableBytes: levels * n * 4, // 24e6
		table18Bytes: levels18 * n * 4, // 48e6
		table18LongBytes: levels18 * n * 8, // 96e6
		cyclesBrute: n * n, // 4e10 (Planets Cycles brute force)
		cf702: { levels: levelsFor(10000000000n), intBytes: levelsFor(10000000000n) * 100000 * 4, longBytes: levelsFor(10000000000n) * 100000 * 8 },
		reducedLevels: levelsFor(199999n), // k' < n = 2e5
		q4Levels: levelsFor(1000000000000n), // Check Yourself 4: k <= 1e12
		q4Bytes: levelsFor(1000000000000n) * 100000 * 4,
	};
}

/** Answers of the guided exercise (asserted in the test, typed on the page). */
export function exercise() {
	const up = jumpTable(EXAMPLE_NEXT, levelsFor(15n));
	const other = [1, 0, 3, 2, 2];
	const tri = [1, 2, 0, 3];
	return {
		triUp: jumpTable(tri, levelsFor(15n)),
		tri015: kthTrace(jumpTable(tri, levelsFor(15n)), 0, 15),
		up23: up[2][3],
		q015: kthTrace(up, 0, 15),
		other: kthTrace(jumpTable(other, levelsFor(15n)), 4, 9),
		otherRho: rhoShape(other),
	};
}

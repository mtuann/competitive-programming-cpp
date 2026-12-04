/**
 * Figures of the Parameterized Algorithms page (EN and VI import the same functions). Frames are picked by what
 * happens in them (never by a hard-coded index); figures.test.ts asserts every number the page prints.
 *  - vcDef (vc-branch.ts): the worked example, kernel + bounded search tree; also the visualizer.
 *  - ccDef (cc-path.ts): color coding for a 3-vertex path on a 6-vertex example.
 *  - greedyDef: the counterexample to "take a vertex of maximum degree" (a spider with three legs of length 2).
 */
import { collect } from '../kit/types';
import { Canvas, type GAStep, type GraphAlgoDef, type GraphInput } from '../engines/graph-algo/types';
import { VC_EXAMPLE, VC_K, vcDef, vcRun } from './vc-branch';
import { CC_COLORS, CC_EXAMPLE, CC_K, ccDef, ccRun } from './cc-path';

export { vcDef, ccDef };

export const vcSteps = (g: GraphInput = VC_EXAMPLE, k = VC_K): GAStep[] => collect(vcRun(g, k), 5000);
export const ccSteps = (): GAStep[] => collect(ccRun(CC_EXAMPLE, CC_COLORS, CC_K), 500);

const find = (steps: GAStep[], msg: string, args: Record<string, number | string> = {}) =>
	steps.findIndex((s) => s.msg === msg && Object.entries(args).every(([k, v]) => s.args?.[k] === v));

/** Step indices of the worked example, in page order. */
export function workedFrames() {
	const s = vcSteps();
	const c = ccSteps();
	return {
		start: find(s, 'start'),
		force: find(s, 'force', { v: 1 }),
		kernel: find(s, 'kernelOk'),
		dead: find(s, 'dead'),
		found: find(s, 'found'),
		vcCount: s.length,
		ccColors: find(c, 'colors'),
		ccPair: find(c, 'mask', { S: 'AB' }),
		ccFound: find(c, 'found'),
		ccCount: c.length,
	};
}

/** Counterexample: spider with center 1 and legs 1-2-3, 1-4-5, 1-6-7 (vertices 1..7). */
export const SPIDER: GraphInput = {
	n: 7,
	directed: false,
	weighted: false,
	edges: [
		[1, 2],
		[2, 3],
		[1, 4],
		[4, 5],
		[1, 6],
		[6, 7],
	].map(([u, v]) => ({ u: u - 1, v: v - 1, w: 1 })),
};

/** "Repeatedly take a vertex of maximum degree" (smallest id on ties), 1-based picks. */
export function greedyMaxDegree(g: GraphInput): number[] {
	let edges = g.edges.map((e) => [e.u, e.v]);
	const picks: number[] = [];
	while (edges.length) {
		const deg = Array(g.n).fill(0);
		for (const [u, v] of edges) deg[u]++, deg[v]++;
		const best = Math.max(...deg);
		const x = deg.indexOf(best);
		picks.push(x + 1);
		edges = edges.filter(([u, v]) => u !== x && v !== x);
	}
	return picks;
}

/** Minimum vertex cover by brute force (1-based set). */
export function minCover(g: GraphInput): number[] {
	let best = -1;
	for (let m = 0; m < 1 << g.n; m++) {
		if (best >= 0 && popcount(m) >= popcount(best)) continue;
		if (g.edges.every((e) => (m >> e.u) & 1 || (m >> e.v) & 1)) best = m;
	}
	return [...Array(g.n).keys()].filter((v) => (best >> v) & 1).map((v) => v + 1);
}
const popcount = (m: number) => m.toString(2).replace(/0/g, '').length;

export const greedyDef: GraphAlgoDef = {
	key: 'vc-greedy',
	code: '',
	directed: false,
	weighted: false,
	base: 1,
	example: SPIDER,
	positions: [
		{ x: 0.5, y: 0.5 },
		{ x: 0.5, y: 0.2 },
		{ x: 0.5, y: 0.0 },
		{ x: 0.2, y: 0.75 },
		{ x: 0.0, y: 0.95 },
		{ x: 0.8, y: 0.75 },
		{ x: 1.0, y: 0.95 },
	],
	legend: [
		{ mark: 'bad', label: { en: 'maximum degree, taken first by the greedy (which ends with 4 vertices)', vi: 'bậc lớn nhất, bị tham lam lấy đầu tiên (tham lam kết thúc với 4 đỉnh)' } },
		{ mark: 'done', label: { en: 'a minimum cover (3 vertices)', vi: 'một phủ nhỏ nhất (3 đỉnh)' } },
	],
	messages: {
		en: { spider: 'Greedy takes the center 1 (degree 3), then one end of each leg: 4 vertices. The three middle vertices 2, 4, 6 cover all six edges.' },
		vi: { spider: 'Tham lam lấy tâm 1 (bậc 3), rồi một đầu của mỗi chân: 4 đỉnh. Ba đỉnh giữa 2, 4, 6 phủ cả sáu cạnh.' },
	},
	*run(g) {
		const c = new Canvas(g);
		const greedy = greedyMaxDegree(g);
		const opt = minCover(g);
		for (const v of greedy) c.mark[v - 1] = 'bad';
		for (const v of opt) c.mark[v - 1] = 'done';
		for (const v of greedy) c.sub[v - 1] = 'greedy';
		yield c.step('spider', { result: { greedy, opt } });
	},
};

/** Numbers printed in How Far It Scales and the color-coding section. */
export function numbers() {
	const fact = (k: number): number => (k <= 1 ? 1 : k * fact(k - 1));
	const pColorful = (k: number) => fact(k) / k ** k;
	const trials = (k: number, delta = 1e-6) => Math.ceil(Math.exp(k) * Math.log(1 / delta));
	const trialsExact = (k: number, delta = 1e-6) => Math.ceil(Math.log(1 / delta) / pColorful(k));
	return {
		p3: pColorful(3),
		p10: pColorful(10),
		eMinus3: Math.exp(-3),
		eMinus10: Math.exp(-10),
		trials3: trials(3),
		trials10: trials(10),
		trialsExact10: trialsExact(10),
		leaves20: 2 ** 20,
		calls20: 2 ** 21 - 1,
		kernelEdges20: 20 * 20,
		ccMemory: (1 << 10) * 1001 * 4,
	};
}

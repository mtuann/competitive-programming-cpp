/**
 * Figures of the Steiner Tree DP page (EN and VI import the same functions). Frames are picked by what happens in
 * them (never by a hard-coded index); steiner.test.ts asserts every number the page prints.
 *  - stDef (steiner.ts): the worked example, terminals 1, 2, 3; also the visualizer.
 *  - closureDef: the counterexample "the MST of the terminals in the shortest-path metric is optimal" on the same
 *    graph (14 against 12).
 */
import { collect } from '../kit/types';
import { Canvas, type GAStep, type GraphAlgoDef, type GraphInput } from '../engines/graph-algo/types';
import { ST_EXAMPLE, ST_TERMS, maskName, stDef, stRun } from './steiner';

export { stDef };

export const stSteps = (g: GraphInput = ST_EXAMPLE, terms: number[] = ST_TERMS): GAStep[] => collect(stRun(g, terms), 500);

const find = (steps: GAStep[], msg: string, args: Record<string, number | string> = {}) =>
	steps.findIndex((s) => s.msg === msg && Object.entries(args).every(([k, v]) => s.args?.[k] === v));

/** Step indices of the worked example, in page order. */
export function workedFrames() {
	const s = stSteps();
	return {
		base: find(s, 'base'),
		move1: find(s, 'single', { S: '{1}' }),
		merge12: find(s, 'merge', { S: '{1,2}' }),
		move12: find(s, 'move', { S: '{1,2}' }),
		mergeAll: find(s, 'merge', { S: '{1,2,3}' }),
		answer: find(s, 'answer'),
		tree: find(s, 'tree'),
		count: s.length,
	};
}

/** All-pairs shortest paths (Floyd-Warshall) with the edge used last, 0-based. */
function shortest(g: GraphInput) {
	const n = g.n;
	const d = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)));
	const nxt = Array.from({ length: n }, () => Array(n).fill(-1));
	g.edges.forEach((e) => {
		if (e.w < d[e.u][e.v]) (d[e.u][e.v] = d[e.v][e.u] = e.w), (nxt[e.u][e.v] = e.v), (nxt[e.v][e.u] = e.u);
	});
	for (let i = 0; i < n; i++) nxt[i][i] = i;
	for (let m = 0; m < n; m++)
		for (let i = 0; i < n; i++)
			for (let j = 0; j < n; j++)
				if (d[i][m] + d[m][j] < d[i][j]) (d[i][j] = d[i][m] + d[m][j]), (nxt[i][j] = nxt[i][m]);
	return { d, nxt };
}

/** MST of the terminals in the shortest-path metric (Prim), with the graph edges of the chosen paths. */
export function closureMst(g: GraphInput, terms: number[]) {
	const { d, nxt } = shortest(g);
	const inT = [terms[0]];
	const pairs: [number, number, number][] = [];
	let weight = 0;
	while (inT.length < terms.length) {
		let best: [number, number, number] | null = null;
		for (const a of inT) for (const b of terms) if (!inT.includes(b) && (!best || d[a][b] < best[2])) best = [a, b, d[a][b]];
		inT.push(best![1]);
		pairs.push(best!);
		weight += best![2];
	}
	const edgeIds = new Set<number>();
	for (const [a, b] of pairs)
		for (let x = a; x !== b; ) {
			const y = nxt[x][b];
			const id = g.edges.findIndex((e) => ((e.u === x && e.v === y) || (e.u === y && e.v === x)) && e.w === d[x][y]);
			edgeIds.add(id);
			x = y;
		}
	const unionCost = [...edgeIds].reduce((s, id) => s + g.edges[id].w, 0);
	return { pairs: pairs.map(([a, b, w]) => [a + 1, b + 1, w]), weight, edgeIds: [...edgeIds], unionCost, dist: d };
}

export const closureDef: GraphAlgoDef = {
	key: 'st-closure',
	code: '',
	directed: false,
	weighted: true,
	base: 1,
	example: ST_EXAMPLE,
	positions: stDef.positions,
	legend: [
		{ mark: 'bad', label: { en: 'MST of the terminal distances (14)', vi: 'MST trên khoảng cách giữa các đỉnh cuối (14)' } },
		{ mark: 'candidate', label: { en: 'terminal', vi: 'đỉnh cuối (terminal)' } },
	],
	messages: {
		en: { closure: 'Distances between terminals: d(1,2) = {d12}, d(2,3) = {d23}, d(1,3) = {d13}. Their MST takes {pairs}: weight {w}. The Steiner tree through vertex 4 costs {opt}.' },
		vi: { closure: 'Khoảng cách giữa các đỉnh cuối: d(1,2) = {d12}, d(2,3) = {d23}, d(1,3) = {d13}. MST của chúng lấy {pairs}: tổng {w}. Cây Steiner qua đỉnh 4 tốn {opt}.' },
	},
	*run(g) {
		const c = new Canvas(g);
		const r = closureMst(g, ST_TERMS);
		for (const t of ST_TERMS) c.mark[t] = 'candidate';
		for (const id of r.edgeIds) c.edgeMark[id] = 'bad';
		const opt = (stSteps(g).at(-1)!.state.result as { cost: number }).cost;
		const [a, b, cc] = ST_TERMS;
		yield c.step('closure', {
			args: { d12: r.dist[a][b], d23: r.dist[b][cc], d13: r.dist[a][cc], pairs: r.pairs.map(([x, y]) => `${x}-${y}`).join(', '), w: r.weight, opt },
			result: { ...r, opt },
		});
	},
};

/** Numbers printed in How Far It Scales and Implementation. */
export function numbers() {
	const merges = (k: number) => (3 ** k + 1) / 2 - 2 ** k;  // (S, T) pairs with T a proper submask holding the low bit
	return {
		pow3_10: 3 ** 10,
		pow2_10: 2 ** 10,
		merges10: merges(10),
		merges3: merges(3),
		merges7: merges(7),
		merges15: merges(15),
		p6192Merge: merges(10) * 100,
		p3264Merge: merges(10) * 1000,
		p6192Memory: 2 ** 10 * 101 * (8 + 4 + 4),
		p3264Memory: 2 ** 10 * 1001 * 4,
		masks3: maskName(7, ST_TERMS),
	};
}

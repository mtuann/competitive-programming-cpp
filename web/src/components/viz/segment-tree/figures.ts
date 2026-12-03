/**
 * Figures and numbers of the Segment Tree page (EN and VI import the same functions). Step figures are steps
 * of the page visualizer (st-ops.ts, the motivating problem's code) on the worked example, found by what they
 * show; the overview and the descent figure are steps of the engine's demos. figures.test.ts asserts every
 * number the page prints.
 */
import { stepsOf } from '../kit/stepper/demo';
import { descentDemo, type DescentInput } from '../engines/segment-tree/demos/descent';
import { iterQueryDemo } from '../engines/segment-tree/demos/iterative';
import { minQueryDemo, type RangeInput } from '../engines/segment-tree/demos/query';
import { EXAMPLE, stOpsDemo } from './st-ops';

export const exampleSteps = () => stepsOf(stOpsDemo, EXAMPLE, 'en');

function find(msg: string, pred: (args: Record<string, unknown>) => boolean = () => true, nth = 0): number {
	const s = exampleSteps();
	const hits = s.map((x, i) => [x, i] as const).filter(([x]) => x.msg === msg && pred((x.args ?? {}) as Record<string, unknown>));
	if (!hits[nth]) throw new Error(`no step ${msg} #${nth}`);
	return hits[nth][1];
}

/** Step indices of the worked example figures. */
export function workedSteps() {
	return {
		pull4: find('b.pull', (a) => a.v === 4),
		built: find('b.done'),
		full6: find('q.full', (a) => a.v === 6),
		query1: find('q.done'),
		leaf: find('s.leaf'),
		setDone: find('s.done'),
		query2: find('q.done', () => true, 1),
	};
}

/** Overview: a min tree over 16 values and the canonical decomposition of [3, 14]. */
export const OVERVIEW_INPUT: RangeInput = { a: [4, 7, 1, 8, 2, 6, 3, 5, 9, 2, 7, 1, 6, 4, 8, 3], l: 3, r: 14 };
export const overviewDemo = minQueryDemo;

/** Guided exercise 3 and 4: the same 16 values in the page visualizer. */
export const EXERCISE_INPUT = { a: OVERVIEW_INPUT.a, ops: [{ kind: 'min', l: 1, r: 16 }, { kind: 'min', l: 2, r: 15 }, { kind: 'set', p: 11, x: 0 }] } as const;

/** Going Deeper: the descent "first i ≥ 2 with a[i] ≥ 8" (the engine's default example). */
export const DESCENT_INPUT: DescentInput = descentDemo.example;
export const descentFigureDemo = descentDemo;

/** Numbers of the worked example, overview and descent, for the text and the test. */
export function exampleNumbers() {
	const s = exampleSteps();
	const W = workedSteps();
	const tree = (i: number) => s[i].state.result!.tree as Record<number, number>;
	const ov = stepsOf(minQueryDemo, OVERVIEW_INPUT, 'en').at(-1)!.state;
	const ex = stepsOf(stOpsDemo, { a: [...EXERCISE_INPUT.a], ops: EXERCISE_INPUT.ops.map((o) => ({ ...o })) }, 'en').filter((x) => x.msg.endsWith('done')).map((x) => ({ ...x.args, used: x.state.result!.used }));
	const de = stepsOf(descentDemo, DESCENT_INPUT, 'en');
	return {
		built: tree(W.built),
		query1: s[W.query1].args,
		used1: s[W.query1].state.result!.used,
		setDone: s[W.setDone].args,
		after: tree(W.setDone),
		query2: s[W.query2].args,
		overview: { answer: ov.result!.answer, used: ov.result!.used, visited: ov.stats?.find((x) => x.label === 'nodes visited')?.value },
		descent: { answer: de.at(-1)!.state.result!.answer, visited: de.at(-1)!.args?.visited },
		steps: s.length,
		exercise: ex,
	};
}

/** How Far It Scales: the costs at the CSES limits, computed. */
export function scale() {
	const levels = (n: number) => Math.ceil(Math.log2(n)) + 1;
	// largest node index used by the recursive tree on [1, n]
	const maxNode = (n: number) => {
		let best = 1;
		const rec = (v: number, l: number, r: number) => {
			best = Math.max(best, v);
			if (l === r) return;
			const m = Math.floor((l + r) / 2);
			rec(2 * v, l, m);
			rec(2 * v + 1, m + 1, r);
		};
		rec(1, 1, n);
		return best;
	};
	const n = 200000;
	const row = (k: number) => ({ n: k, brute: k * k, tree: 2 * k + 4 * k * levels(k) });
	return {
		levels: levels(n),
		queryNodes: 4 * levels(n),
		updateNodes: levels(n),
		maxNode: maxNode(n),
		treeBytes: 4 * n * 8,
		arrayBytes: (n + 1) * 8,
		totalBytes: 4 * n * 8 + (n + 1) * 8,
		rows: [1000, 100000, 200000, 1000000].map(row),
	};
}

/**
 * Counterexample (Why It Works): the min query with the wrong identity 0 for "outside" nodes, on the worked
 * example, query [2, 7]. Returns the wrong answer and the nodes that returned the fake 0.
 */
export function wrongIdentity(identityOutside = 0) {
	const a = EXAMPLE.a;
	const n = a.length;
	const t: number[] = [];
	const build = (v: number, tl: number, tr: number): number => {
		if (tl === tr) return (t[v] = a[tl - 1]);
		const tm = Math.floor((tl + tr) / 2);
		return (t[v] = Math.min(build(2 * v, tl, tm), build(2 * v + 1, tm + 1, tr)));
	};
	build(1, 1, n);
	const outside: number[] = [];
	const query = (v: number, tl: number, tr: number, l: number, r: number): number => {
		if (r < tl || tr < l) {
			outside.push(v);
			return identityOutside;
		}
		if (l <= tl && tr <= r) return t[v];
		const tm = Math.floor((tl + tr) / 2);
		return Math.min(query(2 * v, tl, tm, l, r), query(2 * v + 1, tm + 1, tr, l, r));
	};
	return { answer: query(1, 1, n, 2, 7), outside };
}

/** Going Deeper, iterative tree: the old page's example a = [2, 1, 3, 4, 5, 7, 6, 8], 0-based half-open [2, 7). */
export const ITER_INPUT: RangeInput = { a: [2, 1, 3, 4, 5, 7, 6, 8], l: 2, r: 7 };
export function iterNumbers() {
	const f = stepsOf(iterQueryDemo, ITER_INPUT, 'en').at(-1)!.state;
	return { answer: f.result!.answer, used: f.result!.used };
}

/** Going Deeper, custom nodes: max-subarray node and (min, count) node, merged as a segment tree merges them. */
export interface SubNode {
	sum: number;
	pref: number;
	suf: number;
	best: number;
}
export const leafNode = (x: number): SubNode => ({ sum: x, pref: x, suf: x, best: x });
export const mergeSub = (L: SubNode, R: SubNode): SubNode => ({
	sum: L.sum + R.sum,
	pref: Math.max(L.pref, L.sum + R.pref),
	suf: Math.max(R.suf, R.sum + L.suf),
	best: Math.max(L.best, R.best, L.suf + R.pref),
});
export function customNodes() {
	const L = mergeSub(leafNode(2), leafNode(-5));
	const R = mergeSub(leafNode(3), leafNode(4));
	const minCnt = (p: [number, number], q: [number, number]): [number, number] => (p[0] < q[0] ? p : q[0] < p[0] ? q : [p[0], p[1] + q[1]]);
	const mc = minCnt(minCnt([2, 1], [1, 1]), minCnt([1, 1], [3, 1]));
	// k-th one by a descent on a sum tree over 0/1 counts
	const ones = [1, 0, 1, 1, 0, 1, 0, 1];
	const kth = (k: number) => {
		let s = 0;
		for (let i = 0; i < ones.length; i += 1) if ((s += ones[i]) >= k) return i + 1;
		return -1;
	};
	return { L, R, root: mergeSub(L, R), minCount: mc, kth3: kth(3) };
}

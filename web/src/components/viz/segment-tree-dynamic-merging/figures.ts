/**
 * Figures and numbers of the Dynamic Segment Tree And Merging page (EN and VI import the same functions). Step figures are
 * steps of the page visualizers (dyn-ops.ts on the template's add / query, merge-demo.ts on the template's merge), found by
 * what they show. figures.test.ts asserts every number the page prints.
 */
import { stepsOf } from '../kit/stepper/demo';
import { ceilLog2, dynDemo, EXAMPLE, nodeBound } from './dyn-ops';
import { mergeDemo, MERGE_EXAMPLE } from './merge-demo';

export { dynDemo, mergeDemo };

const find = (steps: { msg: string; args?: Record<string, unknown> }[], msg: string, pred: (a: Record<string, unknown>) => boolean = () => true, nth = 0) => {
	const hits = steps.map((x, i) => [x, i] as const).filter(([x]) => x.msg === msg && pred(x.args ?? {}));
	if (!hits[nth]) throw new Error(`no step ${msg} #${nth}`);
	return hits[nth][1];
};

/** Step indices of the worked example (dynamic tree over [1, 16]: add 3, add 11, add 12, sum 2 12). */
export function workedSteps() {
	const s = stepsOf(dynDemo, EXAMPLE, 'en');
	return {
		add3: find(s, 'a.done', (a) => a.p === 3),
		add11: find(s, 'a.done', (a) => a.p === 11),
		add12: find(s, 'a.done', (a) => a.p === 12),
		nullRight: find(s, 'q.null', (a) => a.seg === '[5,8]'),
		query: find(s, 'q.done'),
		last: s.length - 1,
	};
}

/** Step indices of the merge figures ({2, 5, 5} merged with {5, 7} over [1, 8]). */
export function mergeSteps() {
	const s = stepsOf(mergeDemo, MERGE_EXAMPLE, 'en');
	return {
		treeA: find(s, 'treeA'),
		treeB: find(s, 'treeB'),
		leaf: find(s, 'm.leaf'),
		take: find(s, 'm.takeB'),
		done: find(s, 'm.done'),
	};
}

/** Guided exercise inputs (tasks 3 and 4). */
export const EXERCISE3 = { N: 16, ops: [{ kind: 'add', p: 1, d: 1 }, { kind: 'add', p: 16, d: 1 }, { kind: 'sum', l: 2, r: 15 }] } as const;
export const EXERCISE4 = { N: 16, ops: [{ kind: 'add', p: 5, d: 2 }, { kind: 'add', p: 5, d: -2 }, { kind: 'sum', l: 1, r: 16 }] } as const;

export function exerciseNumbers() {
	const run = (inp: typeof EXERCISE3 | typeof EXERCISE4) => {
		const s = stepsOf(dynDemo, { N: inp.N, ops: inp.ops.map((o) => ({ ...o })) }, 'en');
		const q = s.find((x) => x.msg === 'q.done')!.args as Record<string, number>;
		const made = s.filter((x) => x.msg === 'a.done').map((x) => (x.args as Record<string, number>).made);
		return { made, answer: q.answer, pieces: q.pieces, visited: q.visited, total: q.total, nulls: s.filter((x) => x.msg === 'q.null').length };
	};
	return { e3: run(EXERCISE3), e4: run(EXERCISE4) };
}

/** Numbers printed by the page (worked example, merge example, How Far It Scales). */
export function pageNumbers() {
	const s = stepsOf(dynDemo, EXAMPLE, 'en');
	const W = workedSteps();
	const made = (i: number) => s[i].args as Record<string, number>;
	const q = s[W.query].args as Record<string, number>;
	const res = s[W.last].state.result as Record<string, unknown>;
	const m = stepsOf(mergeDemo, MERGE_EXAMPLE, 'en');
	const mr = m.at(-1)!.state.result as Record<string, unknown>;
	const h = ceilLog2(1e9);
	const adds = 400000;
	const bound = nodeBound(adds, h);
	const lh = ceilLog2(1e5);
	return {
		example: {
			made: [made(W.add3).made, made(W.add11).made, made(W.add12).made],
			total: res.nodes,
			full: 2 * EXAMPLE.N - 1,
			answer: q.answer,
			pieces: q.pieces,
			visited: q.visited,
			used: res.used,
			nulls: s.filter((x) => x.msg === 'q.null').length,
			steps: s.length,
		},
		merge: { nodesA: mr.nodesA, nodesB: mr.nodesB, calls: mr.calls, dropped: mr.dropped, counts: mr.counts, steps: m.length },
		scale: {
			h,
			pathNodes: h + 1,
			bound,
			simple: 1 + adds * h,
			boundBytes: (bound + 1) * 16,
			simpleBytes: (1 + adds * h + 1) * 16,
			fullNodes: 2 * 1e9 - 1,
			lomsatH: lh,
			lomsatNodes: 1e5 * (lh + 1),
			lomsatBytes: (1e5 * (lh + 1) + 1) * 20,
		},
	};
}

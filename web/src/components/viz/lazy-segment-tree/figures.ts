/**
 * Figures and numbers of the Lazy Segment Tree page (EN and VI import the same functions). Every figure is a step
 * of the segment-tree engine's lazy demo (engines/segment-tree/demos/lazy.ts, which runs the code of
 * templates/data-structures/segment-tree-lazy-range-add-sum.cpp), found by what it shows. figures.test.ts asserts
 * every number the page prints.
 */
import { stepsOf } from '../kit/stepper/demo';
import { lazyDemo, type LazyInput } from '../engines/segment-tree/demos/lazy';

export { lazyDemo };

/** The worked example: a = [5, 3, 7, 2, 6, 1, 4, 8], add(1, 8, +2), add(3, 6, +1), sum(4, 7) = 24. */
export const EXAMPLE: LazyInput = lazyDemo.example;

type Args = Record<string, unknown>;
function finder(input: LazyInput) {
	const s = stepsOf(lazyDemo, input, 'en');
	return (msg: string, pred: (a: Args) => boolean = () => true, nth = 0): number => {
		const hits = s.map((x, i) => [x, i] as const).filter(([x]) => x.msg === msg && pred((x.args ?? {}) as Args));
		if (!hits[nth]) throw new Error(`no step ${msg} #${nth}`);
		return hits[nth][1];
	};
}

/** Step indices of the worked example figures. */
export function workedSteps() {
	const find = finder(EXAMPLE);
	return {
		/** add(1, 8, +2): the root is fully covered, 36 + 2·8 = 52, tag +2. */
		rootFull: find('add.full', (a) => a.v === 1),
		/** add(3, 6, +1): the root is partly covered and carries +2: push to nodes 2 and 3. */
		rootPush: find('partial.push', (a) => a.v === 1),
		/** node 5 ([3, 4]) fully covered by add(3, 6, +1). */
		full5: find('add.full', (a) => a.v === 5),
		/** add(3, 6, +1) done: four inner nodes hold a tag. */
		add2Done: find('add.done', () => true, 1),
		/** sum(4, 7): node 5 is partly covered and carries +3: push to the leaves 10 and 11. */
		push5: find('partial.push', (a) => a.v === 5),
		/** sum(4, 7) = 24 from nodes 11, 6, 14. */
		sumDone: find('sum.done'),
	};
}

/** Overview: one range add on 16 values touches four fully covered nodes and leaves a tag on each. */
export const OVERVIEW_INPUT: LazyInput = {
	a: [4, 7, 1, 8, 2, 6, 3, 5, 9, 2, 7, 1, 6, 4, 8, 3],
	ops: [{ kind: 'add', l: 3, r: 14, x: 1 }],
};
export const overviewStep = () => finder(OVERVIEW_INPUT)('add.done');

/** The steps of one input (used by the tests and by the counts the page prints). */
export const stepsFor = (input: LazyInput) => stepsOf(lazyDemo, input, 'en');

/**
 * Plain-array model of the template, optionally with a bug, for the counterexample and Common Mistakes numbers.
 * Returns the answers of the sum operations.
 */
export function runModel(a: number[], ops: LazyInput['ops'], bug: 'none' | 'noPushInSum' | 'lenMinusOne' = 'none'): number[] {
	const n = a.length;
	const t = Array(4 * n).fill(0);
	const lz = Array(4 * n).fill(0);
	const build = (v: number, tl: number, tr: number): number => {
		if (tl === tr) return (t[v] = a[tl - 1]);
		const tm = Math.floor((tl + tr) / 2);
		return (t[v] = build(2 * v, tl, tm) + build(2 * v + 1, tm + 1, tr));
	};
	build(1, 1, n);
	const apply = (v: number, tl: number, tr: number, x: number) => {
		t[v] += x * (bug === 'lenMinusOne' ? tr - tl : tr - tl + 1);
		lz[v] += x;
	};
	const push = (v: number, tl: number, tr: number) => {
		if (lz[v] === 0) return;
		const tm = Math.floor((tl + tr) / 2);
		apply(2 * v, tl, tm, lz[v]);
		apply(2 * v + 1, tm + 1, tr, lz[v]);
		lz[v] = 0;
	};
	const add = (v: number, tl: number, tr: number, l: number, r: number, x: number) => {
		if (r < tl || tr < l) return;
		if (l <= tl && tr <= r) return apply(v, tl, tr, x);
		push(v, tl, tr);
		const tm = Math.floor((tl + tr) / 2);
		add(2 * v, tl, tm, l, r, x);
		add(2 * v + 1, tm + 1, tr, l, r, x);
		t[v] = t[2 * v] + t[2 * v + 1];
	};
	const sum = (v: number, tl: number, tr: number, l: number, r: number): number => {
		if (r < tl || tr < l) return 0;
		if (l <= tl && tr <= r) return t[v];
		if (bug !== 'noPushInSum') push(v, tl, tr);
		const tm = Math.floor((tl + tr) / 2);
		return sum(2 * v, tl, tm, l, r) + sum(2 * v + 1, tm + 1, tr, l, r);
	};
	const out: number[] = [];
	for (const o of ops) {
		if (o.kind === 'add') add(1, 1, n, o.l, o.r, o.x);
		else out.push(sum(1, 1, n, o.l, o.r));
	}
	return out;
}

/** How Far It Scales: HORRIBLE limits N = C = 1e5. */
export function scale(n = 100000, c = 100000) {
	const levels = Math.ceil(Math.log2(n)) + 1;
	let maxNode = 0;
	const walk = (v: number, tl: number, tr: number) => {
		maxNode = Math.max(maxNode, v);
		if (tl === tr) return;
		const tm = Math.floor((tl + tr) / 2);
		walk(2 * v, tl, tm);
		walk(2 * v + 1, tm + 1, tr);
	};
	walk(1, 1, n);
	return {
		levels,
		perOp: 4 * levels,
		total: c * 4 * levels,
		brute: n * c,
		maxNode,
		bytes: 2 * 4 * n * 8,
	};
}

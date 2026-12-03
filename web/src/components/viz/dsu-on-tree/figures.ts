/**
 * Figures of the DSU On Tree page (EN and VI import the same functions). Every figure is a step of a generator in
 * model.ts, found by what it shows; figures.test.ts asserts every number the page prints.
 */
import { collect, type Lang } from '../kit/types';
import { bfsOrder, children, EXAMPLE, sackSteps, stlSteps, type DotInput } from './model';

export { EXAMPLE };

export const runStl = (input: DotInput = EXAMPLE, lang: Lang = 'en') => collect(stlSteps(input, lang));
export const runSack = (input: DotInput = EXAMPLE, lang: Lang = 'en') => collect(sackSteps(input, lang));

const find = (steps: ReturnType<typeof runStl>, msg: string, args: Record<string, string | number> = {}) => {
	const i = steps.findIndex((s) => s.msg === msg && Object.entries(args).every(([k, v]) => s.args?.[k] === v));
	if (i < 0) throw new Error(`no step ${msg} ${JSON.stringify(args)}`);
	return i;
};

/** Step indices of the worked example, in page order. */
export function frames() {
	const stl = runStl();
	const sack = runSack();
	return {
		stlCount: stl.length,
		sackCount: sack.length,
		/** vertex 2 meets child 4: bag[4] = {1,2,3} is larger than {2}, swap */
		swap2: find(stl, 'swap', { u: 2, v: 4 }),
		/** after the swap, the old bag[2] = {2} is poured into the kept set */
		pour2: find(stl, 'pour', { u: 2, v: 4 }),
		/** the root's answer */
		answer1: find(stl, 'answer', { u: 1 }),
		/** sack: vertex 4 finds the heavy child 7 already counted, then re-adds the light child 6 */
		sackLight4: find(sack, 'light', { v: 6 }),
		/** sack: vertex 5 is a light child of 2, removed after its answer */
		sackClear5: find(sack, 'clear', { u: 5 }),
		/** sack: the root re-adds the light subtree of 3 */
		sackLight1: find(sack, 'light', { v: 3 }),
	};
}

/**
 * Total colors moved by the merge version on (parent, color), with the swap (`swap = true`) or always pouring the
 * child's set into the parent's set as it is (`swap = false`). Distinct colors make every set as large as its subtree.
 */
export function moveCount(parent: number[], color: number[], swap: boolean) {
	const n = parent.length - 1;
	const ch = children(parent);
	const order = bfsOrder(parent);
	const bag: Set<number>[] = Array.from({ length: n + 1 }, () => new Set());
	let moves = 0;
	for (let i = n - 1; i >= 0; i -= 1) {
		const u = order[i];
		bag[u].add(color[u]);
		for (const v of ch[u]) {
			if (swap && bag[u].size < bag[v].size) [bag[u], bag[v]] = [bag[v], bag[u]];
			for (const c of bag[v]) bag[u].add(c);
			moves += bag[v].size;
			bag[v] = new Set();
		}
	}
	return moves;
}

/** A path 1 - 2 - ... - n (root 1) with all colors distinct: without the swap each parent pours its whole child set. */
export const pathInput = (n: number): DotInput => ({
	parent: [0, 0, ...Array.from({ length: n - 1 }, (_, i) => i + 1)],
	color: [0, ...Array.from({ length: n }, (_, i) => i + 1)],
});

/** Rows of the cost table printed on the page. */
export const COST_ROWS = [8, 100, 1000, 100000].map((n) => {
	const p = pathInput(n);
	return { n, noSwap: n <= 1000 ? moveCount(p.parent, p.color, false) : (n * (n - 1)) / 2, swap: n <= 1000 ? moveCount(p.parent, p.color, true) : n - 1 };
});

/** Result of a finished run. */
export function resultOf(input: DotInput, kind: 'stl' | 'sack') {
	const st = kind === 'stl' ? runStl(input) : runSack(input);
	return st[st.length - 1].state.result!;
}

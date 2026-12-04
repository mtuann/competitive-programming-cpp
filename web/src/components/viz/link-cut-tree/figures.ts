/**
 * Figures of the Link-Cut Tree page (EN and VI import the same functions). The worked-example figures are steps of
 * the visualizer's generator (lct.ts) on its example; the overview figure is the last step of a second input.
 * figures.test.ts asserts every number the page prints.
 */
import { collect, type Lang } from '../kit/types';
import { EXAMPLE, Lct, lctSteps, type LctInput } from './lct';

export { EXAMPLE };

export const runLct = (input: LctInput = EXAMPLE, lang: Lang = 'en') => collect(lctSteps(input, lang), 2000);

const find = (msg: string, nth = 0, input: LctInput = EXAMPLE) => {
	const st = runLct(input);
	let seen = 0;
	for (let i = 0; i < st.length; i += 1)
		if (st[i].msg === msg) {
			if (seen === nth) return i;
			seen += 1;
		}
	throw new Error(`no step ${msg} #${nth}`);
};

/** Step indices of the worked example, in page order. */
export function frames() {
	return {
		start: 0,
		accessDone: find('accessDone'),
		flip: find('flip'),
		bigSplay: find('splay', 6),
		answer: find('answer'),
		cut: find('cutOk'),
		link: find('linkOk'),
		answer2: find('answer', 1),
		last: runLct().length - 1,
	};
}

/**
 * The overview: 9 vertices, root 1, after access(7) then access(9) (as "add 0"): the preferred paths are
 * 1-3-6-9, 2-5-7, 4 and 8, each one splay tree, joined by path-parent pointers.
 */
export const OVERVIEW: LctInput = {
	n: 9,
	par: [1, 1, 2, 2, 3, 5, 5, 6],
	vals: [1, 2, 3, 4, 5, 6, 7, 8, 9],
	ops: [
		{ k: 'a', u: 7, v: 0 },
		{ k: 'a', u: 9, v: 0 },
	],
};

/** The preferred paths of a state, top to bottom, sorted by their top vertex. */
export function preferredPaths(input: LctInput): number[][] {
	const st = runLct(input);
	void st;
	// replay with the class to read the final arrays
	const s = new Lct(input.n);
	for (let v = 1; v <= input.n; v += 1) (s.val[v] = input.vals[v - 1]), s.pull(v);
	for (let v = 2; v <= input.n; v += 1) s.par[v] = input.par[v - 2];
	for (const o of input.ops) {
		if (o.k === 'a') access(s, o.u);
	}
	const out: number[][] = [];
	for (let v = 1; v <= input.n; v += 1) if (s.isRoot(v)) out.push(s.pathOf(v));
	return out.sort((a, b) => a[0] - b[0]);
}

function access(s: Lct, x: number) {
	let last = 0;
	for (let y = x; y; last = y, y = s.par[y]) s.splay(y), (s.ch[y][1] = last), s.pull(y);
	s.splay(x);
	return last;
}

/**
 * The counterexample: path 1 - 2 - 3 with values 1, 2, 3, path_sum(2, 3) with and without the flip in make_root.
 * Without it, access(2) leaves the root at 1 and access(3) exposes 1..3.
 */
export function noFlip(): { right: number; wrong: number } {
	const make = () => {
		const s = new Lct(3);
		for (let v = 1; v <= 3; v += 1) (s.val[v] = v), s.pull(v);
		s.par[2] = 1;
		s.par[3] = 2;
		return s;
	};
	const a = make();
	access(a, 2), a.flip(2), access(a, 3);
	const b = make();
	access(b, 2), access(b, 3);
	return { right: a.sum[3], wrong: b.sum[3] };
}

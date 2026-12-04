/**
 * Figures of the Euler Tour Tree page (EN and VI import the same functions). The worked-example figures are steps
 * of the visualizer's generator (ett.ts) on its example; the overview figure is the first step of a second input.
 * figures.test.ts asserts every number the page prints.
 */
import { collect, type Lang } from '../kit/types';
import { EXAMPLE, Ett, ettSteps, type EttInput } from './ett';

export { EXAMPLE };

export const runEtt = (input: EttInput = EXAMPLE, lang: Lang = 'en') => collect(ettSteps(input, lang), 2000);

const find = (msg: string, nth = 0, input: EttInput = EXAMPLE) => {
	const st = runEtt(input);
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
		query: find('between'),
		wrap: find('wrap'),
		cutSplit: find('cutSplit'),
		cutDone: find('cutDone'),
		reroot: find('reroot', 1),
		link: find('linkDone'),
		answer: find('wrap', 1),
		last: runEtt().length - 1,
	};
}

/** The overview: the tree 1-2, 2-3, 2-4, 4-5, 1-6 and the side of 4 below 2. */
export const OVERVIEW: EttInput = { ...EXAMPLE, ops: [{ k: 'q', u: 4, v: 2 }] };

/** The tour of a tree as token labels, for the page's prose. */
export function tourOf(input: EttInput): string[][] {
	const st = runEtt(input);
	return st[st.length - 1].state.result!.tours;
}

/**
 * The counterexample: the subtree query without the wrap case. On the example's tour the arc 4→2 comes before 2→4
 * (the tour starts inside the side of 4), and "sum between the arcs" returns the other side.
 */
export function noWrap(): { right: number; wrong: number } {
	const s = new Ett(EXAMPLE.n);
	for (let v = 1; v <= EXAMPLE.n; v += 1) s.add(v, v);
	for (const [a, b] of EXAMPLE.edges) s.link(a, b);
	const a = s.arc.get(s.key(4, 2))!;
	const b = s.arc.get(s.key(2, 4))!;
	return { right: s.subtreeSum(2, 4), wrong: s.before(b) - s.before(a) };
}

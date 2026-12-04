/**
 * Figures of the Interval Trees page (EN and VI import the same functions). The worked-example figures are steps of
 * the visualizer's generator (itree.ts) on EXAMPLE; the counterexample and the exercise answers come from the small
 * recursive treap below, which mirrors the template line by line. figures.test.ts asserts every number the page prints.
 */
import { collect, type Lang } from '../kit/types';
import { EXAMPLE, itSteps, splitmix, type ItInput, type Iv } from './itree';

export { EXAMPLE };

export const runIt = (input: ItInput = EXAMPLE, lang: Lang = 'en') => collect(itSteps(input, lang), 2000);

const find = (msg: string, nth = 0, input: ItInput = EXAMPLE) => {
	const st = runIt(input);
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
		rotate: find('rotate', 1), // [2, 6) rotates over [5, 10) and becomes the root
		built: find('qStart') - 1,
		skipLeft: find('skipLeft'),
		goRight: find('goRight'),
		goLeft: find('goLeft'),
		found: find('found'),
		repPrune: find('repPrune', 1),
		repStop: find('repStop'),
		last: runIt().length - 1,
	};
}

/** The template's treap as plain recursion (no steps): same keys, same priorities, same rotations. */
export interface TNode {
	l: number;
	r: number;
	maxR: number;
	pri: bigint;
	left: TNode | null;
	right: TNode | null;
}
const mx = (t: TNode | null) => (t ? t.maxR : -Infinity);
const pull = (t: TNode) => {
	t.maxR = Math.max(t.r, mx(t.left), mx(t.right));
};
const less = (a: Iv, b: Iv) => a.l < b.l || (a.l === b.l && a.r < b.r);

export function buildTreap(ivs: Iv[]): TNode | null {
	const pris = splitmix(ivs.length);
	const ins = (t: TNode | null, it: TNode): TNode => {
		if (!t) return it;
		if (less(it, t)) {
			t.left = ins(t.left, it);
			if (t.left.pri > t.pri) {
				const c = t.left;
				t.left = c.right;
				c.right = t;
				pull(t);
				pull(c);
				t = c;
			}
		} else {
			t.right = ins(t.right, it);
			if (t.right.pri > t.pri) {
				const c = t.right;
				t.right = c.left;
				c.left = t;
				pull(t);
				pull(c);
				t = c;
			}
		}
		pull(t);
		return t;
	};
	let root: TNode | null = null;
	ivs.forEach((v, i) => (root = ins(root, { l: v.l, r: v.r, maxR: v.r, pri: pris[i], left: null, right: null })));
	return root;
}

/** Preorder "l,r/max_r" with "." for empty, the format of the C++ probe in figures.test.ts. */
export function preorder(t: TNode | null): string {
	return t ? `${t.l},${t.r}/${t.maxR} ${preorder(t.left)} ${preorder(t.right)}` : '.';
}

const overlaps = (t: TNode, q: Iv) => t.l < q.r && t.r > q.l;

/** The template's first_overlap: smallest (l, r) overlapping q; also counts the nodes it looks at. */
export function firstOverlap(root: TNode | null, q: Iv): { hit: Iv | null; looked: number } {
	let looked = 0;
	let t = root;
	let h: TNode | null = null;
	while (t) {
		looked += 1;
		if (t.left && t.left.maxR > q.l) {
			t = t.left;
			continue;
		}
		if (t.l >= q.r) break;
		if (t.r > q.l) {
			h = t;
			break;
		}
		t = t.right;
	}
	return { hit: h ? { l: h.l, r: h.r } : null, looked };
}

/**
 * Counterexample: the textbook any-overlap search (CLRS INTERVAL-SEARCH order: test the node first, then go left
 * when the left max_r reaches past ql, else right). It always finds AN overlap when one exists, but not the first.
 */
export function anyOverlapClrs(root: TNode | null, q: Iv): Iv | null {
	let t = root;
	while (t && !overlaps(t, q)) t = t.left && t.left.maxR > q.l ? t.left : t.right;
	return t ? { l: t.l, r: t.r } : null;
}

/** The meetings a std::set ordered by l would look at: the predecessor and successor of q.l. */
export function neighbors(ivs: Iv[], q: Iv): Iv[] {
	const s = [...ivs].sort((a, b) => a.l - b.l || a.r - b.r);
	const i = s.findIndex((v) => v.l > q.l);
	const succ = i === -1 ? null : s[i];
	const pred = (i === -1 ? s.length : i) - 1 >= 0 ? s[(i === -1 ? s.length : i) - 1] : null;
	return [pred, succ].filter(Boolean) as Iv[];
}

/** Brute force: every stored interval overlapping q, in (l, r) order. */
export function bruteAll(ivs: Iv[], q: Iv): Iv[] {
	return [...ivs].sort((a, b) => a.l - b.l || a.r - b.r).filter((v) => v.l < q.r && v.r > q.l);
}

export const COUNTER_Q: Iv = { l: 9, r: 10 };

/** Guided exercise: queries on the worked-example tree. */
export const EXERCISES: Iv[] = [
	{ l: 0, r: 2 },
	{ l: 0, r: 1 },
	{ l: 19, r: 25 },
	{ l: 20, r: 30 },
	{ l: 12, r: 13 },
];

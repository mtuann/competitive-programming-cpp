/**
 * Figures of the Persistent Treap page (EN and VI import the same functions). The worked-example figures are steps of
 * the visualizer's generator (ptreap.ts) on the Persistent List sample; the overview is the same generator on six
 * values; the counterexample table comes from the self-merge simulation below. figures.test.ts asserts every number
 * the page prints.
 */
import { collect, type Lang } from '../kit/types';
import { seeded } from '../kit/stepper/rng';
import { EXAMPLE, ptreapSteps, type PtFrame, type PtInput } from './ptreap';

export { EXAMPLE };

export const runPt = (input: PtInput = EXAMPLE, lang: Lang = 'en') => collect(ptreapSteps(input, lang), 3000);

const nth = (msg: string, k: number, input: PtInput = EXAMPLE) => {
	const st = runPt(input);
	let seen = 0;
	for (let i = 0; i < st.length; i += 1)
		if (st[i].msg === msg) {
			if (seen === k) return i;
			seen += 1;
		}
	throw new Error(`no step ${msg} #${k}`);
};

/** Step indices of the worked example, in page order. */
export function frames() {
	return {
		start: 0,
		/** after "1+2" and "3+4": L5 = 1 2, L6 = 3 4 */
		merge34: nth('opDone', 1),
		/** "6+5": the first coin */
		coin65: nth('opMerge', 2) + 1,
		merge65: nth('opDone', 2),
		/** "h7": the first split step, then the result */
		head7: nth('opDone', 3),
		tail9: nth('opDone', 4),
		self11: nth('opDone', 6),
		last: runPt().length - 1,
	};
}

/** The overview: six one-element lists merged into L11 = 1..6, then "t11" cuts off the last element. */
export const OVERVIEW: PtInput = {
	values: [1, 2, 3, 4, 5, 6],
	ops: [
		{ kind: 'm', i: 1, j: 2 },
		{ kind: 'm', i: 3, j: 4 },
		{ kind: 'm', i: 5, j: 6 },
		{ kind: 'm', i: 7, j: 8 },
		{ kind: 'm', i: 10, j: 9 },
		{ kind: 't', i: 11, j: 0 },
	],
};

export function overviewFigure(lang: Lang): PtFrame & { step: number } {
	const st = collect(ptreapSteps(OVERVIEW, lang), 3000);
	let step = -1;
	for (let i = 0; i < st.length; i += 1) if (st[i].msg === 'opDone') step = i;
	return { ...st[step].state, step };
}

/**
 * Self-merge experiment: a list of `base` elements merged with itself `d` times, with two merge rules: "stored" keeps
 * a random priority in every node (a copy keeps it), "coin" is the template's size-weighted coin. Returns the height
 * after each doubling and the nodes created. Heights are computed on the DAG with a memo (nodes never change).
 */
export function selfMerge(rule: 'stored' | 'coin', base: number, d: number, seed = 1) {
	const rnd = seeded(seed);
	const left: number[] = [0];
	const right: number[] = [0];
	const pr: number[] = [0];
	const sz: number[] = [0];
	const h: number[] = [0];
	const pull = (v: number) => {
		sz[v] = 1 + sz[left[v]] + sz[right[v]];
		h[v] = 1 + Math.max(h[left[v]], h[right[v]]);
	};
	const copy = (v: number) => {
		left.push(left[v]), right.push(right[v]), pr.push(pr[v]), sz.push(sz[v]), h.push(h[v]);
		return pr.length - 1;
	};
	// iterative merge (stored-priority trees get deep): walk down, then link the copies bottom-up
	const merge = (a0: number, b0: number): number => {
		const path: [number, 'R' | 'L'][] = [];
		let a = a0;
		let b = b0;
		let tail = 0;
		while (true) {
			if (!a || !b) {
				tail = a || b;
				break;
			}
			const top = rule === 'stored' ? pr[a] > pr[b] : rnd() * (sz[a] + sz[b]) < sz[a];
			if (top) {
				const c = copy(a);
				path.push([c, 'R']);
				a = right[a];
			} else {
				const c = copy(b);
				path.push([c, 'L']);
				b = left[b];
			}
		}
		for (let i = path.length - 1; i >= 0; i -= 1) {
			const [c, side] = path[i];
			if (side === 'R') right[c] = tail;
			else left[c] = tail;
			pull(c);
			tail = c;
		}
		return tail;
	};
	let r = 0;
	for (let i = 0; i < base; i += 1) {
		left.push(0), right.push(0), pr.push(rnd()), sz.push(1), h.push(1);
		r = merge(r, pr.length - 1);
	}
	const heights: number[] = [h[r]];
	const made: number[] = [];
	for (let k = 0; k < d; k += 1) {
		const before = pr.length;
		r = merge(r, r);
		heights.push(h[r]);
		made.push(pr.length - before);
	}
	return { heights, made };
}

/** The rows printed in the counterexample table: a 1000-element list doubled 0, 2, 4, ..., 12 times. */
export const SELF_BASE = 1000;
export const SELF_ROWS = [0, 2, 4, 6, 8, 10, 12];

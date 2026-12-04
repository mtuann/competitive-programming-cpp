/**
 * Figures and numbers of the Segment Tree Beats page (EN and VI import the same functions). Step figures are
 * steps of the page's demo (beats.ts, which runs the code of templates/data-structures/segment-tree-beats-chmin-sum.cpp),
 * found by what they show. figures.test.ts asserts every number the page prints.
 */
import { stepsOf } from '../kit/stepper/demo';
import { beatsDemo, type BeatsInput, type BeatsOp } from './beats';

export { beatsDemo };

/** The worked example: a = [4, 9, 2, 7, 5, 8, 1, 6], chmin(1, 8, 6), chmin(2, 5, 3), sum(1, 4) = 12. */
export const EXAMPLE: BeatsInput = beatsDemo.example;
export const stepsFor = (input: BeatsInput) => stepsOf(beatsDemo, input, 'en');

type Args = Record<string, unknown>;
function finder(input: BeatsInput) {
	const s = stepsFor(input);
	return (msg: string | string[], pred: (a: Args) => boolean = () => true, nth = 0): number => {
		const msgs = Array.isArray(msg) ? msg : [msg];
		const hits = s.map((x, i) => [x, i] as const).filter(([x]) => msgs.includes(x.msg ?? '') && pred((x.args ?? {}) as Args));
		if (!hits[nth]) throw new Error(`no step ${msgs.join('|')} #${nth}`);
		return hits[nth][1];
	};
}

/** Step indices of the worked example figures (each one the state after a key step). */
export function workedSteps() {
	const find = finder(EXAMPLE);
	return {
		/** the built tree */
		start: find('start'),
		/** chmin(1, 8, 6): the root is covered but max2 = 8 ≥ 6: an extra node */
		rootExtra: find(['extra', 'extra.push'], (a) => a.v === 1),
		/** node 4 ([1, 2], 9|4) takes a tag: sum 13 → 10 */
		tag4: find('tag', (a) => a.v === 4),
		/** node 3 ([5, 8], 8|6) is covered but max2 = 6 = x: extra too */
		extra3: find(['extra', 'extra.push'], (a) => a.v === 3),
		/** node 7 ([7, 8], max 6) breaks at once */
		break7: find('break', (a) => a.v === 7),
		/** chmin(1, 8, 6) done */
		done1: find('chmin.done', () => true, 0),
		/** chmin(2, 5, 3): node 4 ([1, 2]) is partly covered and pushes the cap 6 into leaf 9 (still 9) */
		push4: find('partial.push', (a) => a.v === 4),
		/** chmin(2, 5, 3) done */
		done2: find('chmin.done', () => true, 1),
		/** sum(1, 4) = 12 */
		sumDone: find('sum.done'),
	};
}

/** Overview: the first chmin, all three kinds of nodes visible at once. */
export const overviewStep = () => workedSteps().done1;

/**
 * Plain model of the core template, optionally with a bug, for the counterexample and Common Mistakes numbers.
 * Returns the sum answers and the number of nodes visited by chmin.
 */
export function runModel(a: number[], ops: BeatsOp[], bug: 'none' | 'tagOnCover' | 'nonStrictTag' = 'none') {
	const n = a.length;
	type N = { sum: number; max1: number; max2: number; cnt: number };
	const t: N[] = Array.from({ length: 4 * n }, () => ({ sum: 0, max1: -Infinity, max2: -Infinity, cnt: 0 }));
	const pull = (v: number) => {
		const x = t[2 * v], y = t[2 * v + 1], z = t[v];
		z.sum = x.sum + y.sum;
		if (x.max1 === y.max1) (z.max1 = x.max1), (z.cnt = x.cnt + y.cnt), (z.max2 = Math.max(x.max2, y.max2));
		else if (x.max1 > y.max1) (z.max1 = x.max1), (z.cnt = x.cnt), (z.max2 = Math.max(x.max2, y.max1));
		else (z.max1 = y.max1), (z.cnt = y.cnt), (z.max2 = Math.max(x.max1, y.max2));
	};
	const build = (v: number, tl: number, tr: number) => {
		if (tl === tr) return void (t[v] = { sum: a[tl - 1], max1: a[tl - 1], max2: -Infinity, cnt: 1 });
		const tm = Math.floor((tl + tr) / 2);
		build(2 * v, tl, tm);
		build(2 * v + 1, tm + 1, tr);
		pull(v);
	};
	build(1, 1, n);
	const apply = (v: number, x: number) => {
		if (t[v].max1 <= x) return;
		t[v].sum -= (t[v].max1 - x) * t[v].cnt;
		t[v].max1 = x;
	};
	let visits = 0;
	const chmin = (v: number, tl: number, tr: number, l: number, r: number, x: number) => {
		visits += 1;
		if (r < tl || tr < l || t[v].max1 <= x) return;
		const cover = l <= tl && tr <= r;
		const ok = bug === 'tagOnCover' ? cover : bug === 'nonStrictTag' ? cover && t[v].max2 <= x : cover && t[v].max2 < x;
		if (ok) return apply(v, x);
		apply(2 * v, t[v].max1);
		apply(2 * v + 1, t[v].max1);
		const tm = Math.floor((tl + tr) / 2);
		chmin(2 * v, tl, tm, l, r, x);
		chmin(2 * v + 1, tm + 1, tr, l, r, x);
		pull(v);
	};
	const sum = (v: number, tl: number, tr: number, l: number, r: number): number => {
		if (r < tl || tr < l) return 0;
		if (l <= tl && tr <= r) return t[v].sum;
		apply(2 * v, t[v].max1);
		apply(2 * v + 1, t[v].max1);
		const tm = Math.floor((tl + tr) / 2);
		return sum(2 * v, tl, tm, l, r) + sum(2 * v + 1, tm + 1, tr, l, r);
	};
	const answers: number[] = [];
	for (const o of ops) {
		if (o.kind === 'chmin') chmin(1, 1, n, o.l, o.r, o.x);
		else answers.push(sum(1, 1, n, o.l, o.r));
	}
	return { answers, visits, root: { ...t[1] } };
}

/** The counterexample of Why It Works: a = [9, 8], chmin(1, 2, 7) with the tag on full cover. */
export const COUNTER = { a: [9, 8], ops: [{ kind: 'chmin', l: 1, r: 2, x: 7 }, { kind: 'sum', l: 1, r: 2 }] as BeatsOp[] };

/**
 * The potential of the proof, Φ = Σ over nodes of the number of distinct values in the node's range, after each
 * operation of `ops` (index 0 = after the build).
 */
export function potentials(a: number[], ops: BeatsOp[]): number[] {
	const n = a.length;
	const b = [...a];
	const phi = () => {
		let s = 0;
		const rec = (tl: number, tr: number) => {
			s += new Set(b.slice(tl - 1, tr)).size;
			if (tl === tr) return;
			const tm = Math.floor((tl + tr) / 2);
			rec(tl, tm);
			rec(tm + 1, tr);
		};
		rec(1, n);
		return s;
	};
	const out = [phi()];
	for (const o of ops) {
		if (o.kind !== 'chmin') continue;
		for (let i = o.l; i <= o.r; i += 1) b[i - 1] = Math.min(b[i - 1], o.x);
		out.push(phi());
	}
	return out;
}

/** Memory at the motivating problem's limits: 4n nodes of 32 bytes (core) and 56 bytes (full template). */
export function scale(n = 1000000) {
	return { nodes: 4 * n, coreBytes: 4 * n * 32, fullBytes: 4 * n * 56, brute: n * n, levels: Math.ceil(Math.log2(n)) + 1 };
}

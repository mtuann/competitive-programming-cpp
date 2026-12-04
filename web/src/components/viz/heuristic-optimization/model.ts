/**
 * Contest Scheduling (AtCoder Introduction to Heuristics Contest, problem A) on a small instance: K types instead of
 * 26 and a few days, so that every number fits a figure. The model mirrors the kit's scheduling.cpp: the
 * satisfaction from scratch, the day-by-day greedy, the O(log D) change of one day (sorted day lists with the
 * sentinels 0 and D + 1), the two moves (change one day, swap two days at most 16 apart) and the Metropolis rule.
 * Days are 1-based in the text (index d - 1 in arrays); types are 0-based inside and printed 1-based.
 * The annealing here counts iterations (T falls geometrically from t0 to t1 over `iters` steps) so that a run is
 * reproducible from its seed; the contest solution uses the clock instead.
 */
import { randInt, seeded } from '../kit/stepper/rng';

export interface Instance {
	/** Penalty weight of each type. */
	c: number[];
	/** s[d - 1][i]: satisfaction for holding type i on day d. */
	s: number[][];
}

export const days = (x: Instance) => x.s.length;
export const types = (x: Instance) => x.c.length;

/** The small instance of the page: 8 days, 3 types (found by a search: greedy 21 < hill climbing 29, a strict local optimum, < optimum 37). */
export const MINI: Instance = {
	c: [3, 3, 4],
	s: [
		[1, 13, 7],
		[2, 7, 19],
		[15, 18, 13],
		[0, 11, 18],
		[16, 12, 0],
		[0, 14, 7],
		[13, 5, 13],
		[7, 13, 6],
	],
};

/** The statement's definition: satisfaction at the end of the last day. */
export function score(x: Instance, t: number[]): number {
	const K = types(x);
	const last = new Array<number>(K).fill(0);
	let S = 0;
	for (let d = 1; d <= days(x); d++) {
		last[t[d - 1]] = d;
		S += x.s[d - 1][t[d - 1]];
		for (let i = 0; i < K; i++) S -= x.c[i] * (d - last[i]);
	}
	return S;
}

/** Penalty of one gap: held on days a and b, not in between. */
export const gap = (a: number, b: number) => ((b - a) * (b - a - 1)) / 2;

/** Day by day, the type that maximizes the satisfaction at the end of that day (ties: the smallest type). */
export function greedy(x: Instance): number[] {
	const K = types(x);
	const last = new Array<number>(K).fill(0);
	const t: number[] = [];
	for (let d = 1; d <= days(x); d++) {
		let b = 0;
		for (let i = 1; i < K; i++) if (x.s[d - 1][i] + x.c[i] * (d - last[i]) > x.s[d - 1][b] + x.c[b] * (d - last[b])) b = i;
		t.push(b);
		last[b] = d;
	}
	return t;
}

/** Schedule + its satisfaction + the days of each type (sorted, with sentinels), like State in scheduling.cpp. */
export class State {
	t: number[];
	daysOf: number[][];
	score: number;
	constructor(
		readonly x: Instance,
		t0: number[],
	) {
		this.t = [...t0];
		const D = days(x);
		this.daysOf = x.c.map(() => [0, D + 1]);
		for (let d = 1; d <= D; d++) insertSorted(this.daysOf[this.t[d - 1]], d);
		this.score = score(x, this.t);
	}
	/** Hold type q on day d instead of t[d]; returns the change of the satisfaction. */
	change(d: number, q: number): number {
		const p = this.t[d - 1];
		if (p === q) return 0;
		const before = this.score;
		let list = this.daysOf[p];
		let k = list.indexOf(d);
		let a = list[k - 1];
		let b = list[k + 1];
		this.score += this.x.c[p] * (gap(a, d) + gap(d, b) - gap(a, b));
		list.splice(k, 1);
		list = this.daysOf[q];
		k = insertSorted(list, d);
		a = list[k - 1];
		b = list[k + 1];
		this.score -= this.x.c[q] * (gap(a, d) + gap(d, b) - gap(a, b));
		this.score += this.x.s[d - 1][q] - this.x.s[d - 1][p];
		this.t[d - 1] = q;
		return this.score - before;
	}
}

function insertSorted(list: number[], v: number): number {
	let k = 0;
	while (list[k] < v) k++;
	list.splice(k, 0, v);
	return k;
}

/** Every schedule reachable by one move: change one day, or swap two days with different types (at most 16 apart). */
export function* neighbors(x: Instance, t: number[]): Generator<number[]> {
	const D = days(x);
	for (let d = 0; d < D; d++)
		for (let q = 0; q < types(x); q++)
			if (q !== t[d]) {
				const u = [...t];
				u[d] = q;
				yield u;
			}
	for (let a = 0; a < D; a++)
		for (let b = a + 1; b < Math.min(D, a + 17); b++)
			if (t[a] !== t[b]) {
				const u = [...t];
				[u[a], u[b]] = [u[b], u[a]];
				yield u;
			}
}

/** Best-improvement hill climbing: take the best neighbor while it is strictly better. */
export function hillClimb(x: Instance, t0: number[]): { t: number[]; score: number; moves: number } {
	let t = [...t0];
	let cur = score(x, t);
	let moves = 0;
	for (;;) {
		let best: number[] | null = null;
		let bv = cur;
		for (const u of neighbors(x, t)) {
			const v = score(x, u);
			if (v > bv) (bv = v), (best = u);
		}
		if (!best) return { t, score: cur, moves };
		(t = best), (cur = bv), moves++;
	}
}

/** Exhaustive optimum over all K^D schedules (small instances only). */
export function bruteOptimum(x: Instance): { t: number[]; score: number } {
	const D = days(x);
	const K = types(x);
	const t = new Array<number>(D).fill(0);
	let best = { t: [...t], score: score(x, t) };
	for (;;) {
		let k = 0;
		while (k < D && t[k] === K - 1) t[k++] = 0;
		if (k === D) return best;
		t[k]++;
		const v = score(x, t);
		if (v > best.score) best = { t: [...t], score: v };
	}
}

export interface SaOptions {
	seed: number;
	t0: number;
	t1: number;
	iters: number;
}

/** One iteration of the annealing, as the visualizer shows it. */
export interface SaIter {
	k: number;
	kind: 'change' | 'swap' | 'same';
	/** Days touched (1-based): [d] for a change, [d1, d2] for a swap. */
	at: number[];
	/** Types after the move on the touched days (for a change: [q]). */
	to: number[];
	temp: number;
	delta: number;
	/** exp(delta / T) for a worse move; 1 otherwise. */
	prob: number;
	/** The uniform number drawn for a worse move; -1 when none was drawn. */
	u: number;
	accepted: boolean;
	/** Schedule and satisfaction after the decision. */
	t: number[];
	score: number;
	best: number;
	bestT: number[];
	newBest: boolean;
}

/** The annealing of scheduling.cpp with an iteration budget and a seeded generator; starts from `start`. */
export function* anneal(x: Instance, start: number[], o: SaOptions): Generator<SaIter> {
	const rnd = seeded(o.seed);
	const D = days(x);
	const K = types(x);
	const st = new State(x, start);
	let best = st.score;
	let bestT = [...st.t];
	for (let k = 0; k < o.iters; k++) {
		const temp = o.t0 * Math.pow(o.t1 / o.t0, k / o.iters);
		const before = st.score;
		let rec: Omit<SaIter, 't' | 'score' | 'best' | 'bestT' | 'newBest'>;
		if (D === 1 || randInt(rnd, 0, 1) === 0) {
			const d = randInt(rnd, 1, D);
			let q = randInt(rnd, 0, K - 2);
			const old = st.t[d - 1];
			if (q >= old) q++;
			const delta = st.change(d, q);
			const { ok, prob, u } = decide(delta, temp, rnd);
			if (!ok) st.change(d, old);
			rec = { k, kind: 'change', at: [d], to: [q], temp, delta, prob, u, accepted: ok };
		} else {
			const d1 = randInt(rnd, 1, D - 1);
			const d2 = randInt(rnd, d1 + 1, Math.min(D, d1 + 16));
			const a = st.t[d1 - 1];
			const b = st.t[d2 - 1];
			if (a === b) {
				rec = { k, kind: 'same', at: [d1, d2], to: [a, b], temp, delta: 0, prob: 1, u: -1, accepted: false };
			} else {
				st.change(d1, b);
				st.change(d2, a);
				const delta = st.score - before;
				const { ok, prob, u } = decide(delta, temp, rnd);
				if (!ok) st.change(d1, a), st.change(d2, b);
				rec = { k, kind: 'swap', at: [d1, d2], to: [b, a], temp, delta, prob, u, accepted: ok };
			}
		}
		const newBest = st.score > best;
		if (newBest) (best = st.score), (bestT = [...st.t]);
		yield { ...rec, t: [...st.t], score: st.score, best, bestT: [...bestT], newBest };
	}
}

function decide(delta: number, temp: number, rnd: () => number) {
	if (delta >= 0) return { ok: true, prob: 1, u: -1 };
	const prob = Math.exp(delta / temp);
	const u = rnd();
	return { ok: u < prob, prob, u };
}

/** Hill climbing in the same random form (accept only delta >= 0): the annealing at temperature 0. */
export function* randomHill(x: Instance, start: number[], seed: number, iters: number): Generator<SaIter> {
	yield* anneal(x, start, { seed, t0: 1e-12, t1: 1e-12, iters });
}

/**
 * Exact models for the Going Deeper part of the Greedy Proofs And Counterexamples page: every number the
 * page prints about Reading Books, coin systems and the 0/1 knapsack is computed here and asserted in
 * greedy-proofs.test.ts.
 */

// ---- Reading Books (CSES 1631): bound plus construction --------------------------------------------

/** max(sum, 2 * max): the two lower bounds, met by the schedule below. */
export function readingBooks(t: number[]): number {
	const s = t.reduce((p, q) => p + q, 0);
	return Math.max(s, 2 * Math.max(...t));
}

export interface Slot {
	book: number;
	from: number;
	to: number;
}

/**
 * The construction: let b be a longest book. Justiina reads b first, then the others in index order.
 * Kotivalo reads the others in index order from time 0, then b from max(S - t_b, t_b).
 */
export function readingSchedule(t: number[]): { kotivalo: Slot[]; justiina: Slot[]; end: number } {
	const b = t.indexOf(Math.max(...t));
	const s = t.reduce((p, q) => p + q, 0);
	const others = t.map((_, i) => i).filter((i) => i !== b);
	const kotivalo: Slot[] = [];
	const justiina: Slot[] = [{ book: b, from: 0, to: t[b] }];
	let ck = 0;
	let cj = t[b];
	for (const i of others) {
		kotivalo.push({ book: i, from: ck, to: ck + t[i] });
		justiina.push({ book: i, from: cj, to: cj + t[i] });
		ck += t[i];
		cj += t[i];
	}
	const startB = Math.max(s - t[b], t[b]);
	kotivalo.push({ book: b, from: startB, to: startB + t[b] });
	return { kotivalo, justiina, end: Math.max(startB + t[b], cj) };
}

/** A schedule is valid when each person reads every book once, without overlaps, and no book is read by both at once. */
export function scheduleValid(t: number[], sch: { kotivalo: Slot[]; justiina: Slot[] }): boolean {
	for (const person of [sch.kotivalo, sch.justiina]) {
		if (person.length !== t.length) return false;
		const seen = new Set(person.map((x) => x.book));
		if (seen.size !== t.length) return false;
		for (const x of person) if (x.to - x.from !== t[x.book]) return false;
		const sorted = [...person].sort((p, q) => p.from - q.from);
		for (let i = 1; i < sorted.length; i++) if (sorted[i].from < sorted[i - 1].to) return false;
	}
	for (const x of sch.kotivalo) {
		const y = sch.justiina.find((z) => z.book === x.book)!;
		if (x.from < y.to && y.from < x.to) return false;
	}
	return true;
}

/**
 * Exhaustive check of the bound for tiny integer inputs: unit-time simulation of every way to assign, at each
 * time unit, a book (or nothing) to each person, books divisible into unit pieces. Returns the minimum
 * finishing time. Preemption is allowed here, which can only help, so it is a fair test of the lower bound.
 */
export function readingBooksBrute(t: number[]): number {
	const n = t.length;
	const key = (a: number[], b: number[]) => a.join(',') + '|' + b.join(',');
	let frontier = new Map<string, [number[], number[]]>([[key(t, t), [[...t], [...t]]]]);
	for (let time = 0; ; time++) {
		for (const [a, b] of frontier.values()) if (a.every((x) => x === 0) && b.every((x) => x === 0)) return time;
		const next = new Map<string, [number[], number[]]>();
		for (const [a, b] of frontier.values())
			for (let i = -1; i < n; i++)
				for (let j = -1; j < n; j++) {
					if (i >= 0 && a[i] === 0) continue;
					if (j >= 0 && b[j] === 0) continue;
					if (i >= 0 && i === j) continue;
					const a2 = [...a];
					const b2 = [...b];
					if (i >= 0) a2[i]--;
					if (j >= 0) b2[j]--;
					next.set(key(a2, b2), [a2, b2]);
				}
		frontier = next;
	}
}

// ---- coin systems: the classic greedy failure ---------------------------------------------------

/** Largest coin first; Infinity when it gets stuck. */
export function greedyCoins(coins: number[], x: number): number {
	const c = [...coins].sort((p, q) => q - p);
	let count = 0;
	for (const v of c) {
		count += Math.floor(x / v);
		x %= v;
	}
	return x === 0 ? count : Infinity;
}

/** Minimizing Coins by DP (Infinity = impossible). */
export function dpCoins(coins: number[], x: number): number {
	const dp = new Array<number>(x + 1).fill(Infinity);
	dp[0] = 0;
	for (let s = 1; s <= x; s++) for (const v of coins) if (v <= s && dp[s - v] + 1 < dp[s]) dp[s] = dp[s - v] + 1;
	return dp[x];
}

/** Smallest x where the greedy is worse than the optimum, searching x up to `limit`; null if none. */
export function smallestCounterexample(coins: number[], limit: number): number | null {
	for (let x = 1; x <= limit; x++) if (greedyCoins(coins, x) !== dpCoins(coins, x)) return x;
	return null;
}

/** Kozen-Zaks: with a coin 1, a smallest counterexample (if any) is below the sum of the two largest coins. */
export function kozenZaksLimit(coins: number[]): number {
	const c = [...coins].sort((p, q) => q - p);
	return c.length >= 2 ? c[0] + c[1] : c[0];
}

// ---- 0/1 knapsack: best ratio first ---------------------------------------------------------------

export interface Item {
	w: number;
	v: number;
}

export function knapsackRatioGreedy(items: Item[], W: number): number {
	const order = [...items].sort((p, q) => q.v / q.w - p.v / p.w);
	let cap = W;
	let val = 0;
	for (const it of order)
		if (it.w <= cap) {
			cap -= it.w;
			val += it.v;
		}
	return val;
}

export function knapsackBrute(items: Item[], W: number): number {
	let best = 0;
	for (let mask = 0; mask < 1 << items.length; mask++) {
		let w = 0;
		let v = 0;
		items.forEach((it, i) => {
			if (mask >> i & 1) {
				w += it.w;
				v += it.v;
			}
		});
		if (w <= W) best = Math.max(best, v);
	}
	return best;
}

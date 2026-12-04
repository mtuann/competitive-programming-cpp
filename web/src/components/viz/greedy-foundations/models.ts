/**
 * Exact models of the Going Deeper examples of the Greedy Foundations page (each greedy next to a brute
 * force that knows nothing about it), so every number the page prints is asserted in greedy-foundations.test.ts.
 */

// ---- priority-queue greedy: ABC141 D Powerful Discount Tickets ----------------------------------------

/** One ticket at a time to the currently most expensive item; returns the total and the price halved each time. */
export function ticketsGreedy(a: number[], m: number): { total: number; halved: number[] } {
	const p = [...a];
	const halved: number[] = [];
	for (let k = 0; k < m; k++) {
		let j = 0;
		for (let q = 1; q < p.length; q++) if (p[q] > p[j]) j = q;
		halved.push(p[j]);
		p[j] = Math.floor(p[j] / 2);
	}
	return { total: p.reduce((s, v) => s + v, 0), halved };
}

/** Every split of the m tickets among the items, priced as floor(a / 2^y). */
export function ticketsBrute(a: number[], m: number): number {
	let best = Infinity;
	const go = (i: number, left: number, cost: number) => {
		if (i === a.length) {
			best = Math.min(best, cost);
			return;
		}
		for (let y = 0; y <= left; y++) go(i + 1, left - y, cost + Math.floor(a[i] / 2 ** y));
	};
	go(0, m, 0);
	return best;
}

/** "All tickets on the most expensive item" (a tempting wrong rule). */
export function ticketsAllOnTop(a: number[], m: number): number {
	const p = [...a];
	let j = 0;
	for (let q = 1; q < p.length; q++) if (p[q] > p[j]) j = q;
	p[j] = Math.floor(p[j] / 2 ** m);
	return p.reduce((s, v) => s + v, 0);
}

// ---- bound then construct: ABC116 C Grand Garden ------------------------------------------------------

/** Rises h_i - h_{i-1} > 0 with h_0 = 0 (1-based flowers), their sum, and one optimal list of ranges. */
export function garden(h: number[]): { rises: number[]; answer: number; ranges: [number, number][] } {
	const rises = h.map((v, i) => Math.max(0, v - (i ? h[i - 1] : 0)));
	// construction: open rise ranges at flower i, close (drop) ranges at each fall; a stack of open starts
	const open: number[] = [];
	const ranges: [number, number][] = [];
	for (let i = 0; i <= h.length; i++) {
		const prev = i ? h[i - 1] : 0;
		const cur = i < h.length ? h[i] : 0;
		for (let k = prev; k > cur; k--) ranges.push([open.pop()! + 1, i]); // 1-based [start, i]
		for (let k = prev; k < cur; k++) open.push(i);
	}
	return { rises, answer: rises.reduce((s, v) => s + v, 0), ranges };
}

/** BFS over height vectors (the kit's brute force). */
export function gardenBrute(h: number[]): number {
	const key = (v: number[]) => v.join(',');
	const start = h.map(() => 0);
	const dist = new Map<string, number>([[key(start), 0]]);
	const q = [start];
	for (let head = 0; head < q.length; head++) {
		const cur = q[head];
		if (key(cur) === key(h)) return dist.get(key(cur))!;
		for (let l = 0; l < h.length; l++)
			for (let r = l; r < h.length; r++) {
				const nxt = [...cur];
				let ok = true;
				for (let i = l; i <= r; i++) if (++nxt[i] > h[i]) ok = false;
				if (ok && !dist.has(key(nxt))) {
					dist.set(key(nxt), dist.get(key(cur))! + 1);
					q.push(nxt);
				}
			}
	}
	return -1;
}

// ---- regret greedy: ABC250 G Stonks --------------------------------------------------------------------

export interface StonksDay {
	p: number;
	/** The cheapest option sold against today, or null. */
	matched: number | null;
	profit: number;
	/** The heap (sorted) after the day. */
	heap: number[];
}

/** The regret greedy with a trace of each day. */
export function stonks(p: number[]): { profit: number; days: StonksDay[] } {
	const heap: number[] = [];
	const days: StonksDay[] = [];
	let profit = 0;
	for (const x of p) {
		heap.sort((u, v) => u - v);
		let matched: number | null = null;
		if (heap.length && heap[0] < x) {
			matched = heap.shift()!;
			profit += x - matched;
			heap.push(x); // the regret option
		}
		heap.push(x);
		heap.sort((u, v) => u - v);
		days.push({ p: x, matched, profit, heap: [...heap] });
	}
	return { profit, days };
}

/** "Sell as soon as there is a profit", with no way to undo (the sale day is not a buy option). */
export function stonksNoRegret(p: number[]): number {
	const heap: number[] = [];
	let profit = 0;
	for (const x of p) {
		heap.sort((u, v) => u - v);
		if (heap.length && heap[0] < x) profit += x - heap.shift()!;
		else heap.push(x);
	}
	return profit;
}

/** DP over (day, units held): the kit's brute force. */
export function stonksBrute(p: number[]): number {
	const NONE = -Infinity;
	let best = p.map(() => NONE).concat([NONE]);
	best[0] = 0;
	for (const x of p) {
		const nxt = [...best];
		for (let k = 0; k < best.length; k++) {
			if (best[k] === NONE) continue;
			if (k + 1 < best.length) nxt[k + 1] = Math.max(nxt[k + 1], best[k] - x);
			if (k) nxt[k - 1] = Math.max(nxt[k - 1], best[k] + x);
		}
		best = nxt;
	}
	return Math.max(...best);
}

// ---- rearrangement inequality -----------------------------------------------------------------------------

export const pairSum = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0);

/** Largest and smallest sum of a_i * b_sigma(i) over all permutations sigma (brute force). */
export function pairingRange(a: number[], b: number[]): { max: number; min: number } {
	let max = -Infinity;
	let min = Infinity;
	const perm = (rest: number[], acc: number[]) => {
		if (!rest.length) {
			const s = pairSum(a, acc);
			max = Math.max(max, s);
			min = Math.min(min, s);
			return;
		}
		rest.forEach((v, k) => perm([...rest.slice(0, k), ...rest.slice(k + 1)], [...acc, v]));
	};
	perm(b, []);
	return { max, min };
}

// ---- greedy versus DP: non-adjacent picks ----------------------------------------------------------------

/** "Take the largest value whose neighbors are still free", repeatedly. */
export function nonAdjacentGreedy(a: number[]): number {
	const taken = a.map(() => false);
	const blocked = a.map(() => false);
	let total = 0;
	for (;;) {
		let j = -1;
		for (let i = 0; i < a.length; i++) if (!blocked[i] && (j < 0 || a[i] > a[j])) j = i;
		if (j < 0) break;
		taken[j] = true;
		total += a[j];
		for (const q of [j - 1, j, j + 1]) if (q >= 0 && q < a.length) blocked[q] = true;
	}
	return total;
}

/** dp[i] = best using the first i values: max(dp[i-1], dp[i-2] + a_i). */
export function nonAdjacentDp(a: number[]): number {
	let prev2 = 0;
	let prev1 = 0;
	for (const v of a) [prev2, prev1] = [prev1, Math.max(prev1, prev2 + v)];
	return prev1;
}

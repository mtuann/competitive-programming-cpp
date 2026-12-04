/**
 * Exact models of the Simulation And Complete Search page: Circular Barn (the motivating problem, its literal
 * cow-by-cow brute force and the O(n) rotation), Mixing Milk (a process simulated as stated), Swapity Swap (a
 * huge step count reduced by the period), Photoshoot (search the answer space), loop-count budgets, and
 * half-open axis-aligned rectangles. figures.ts and the visualizer draw from here; the vitest file checks every
 * number the page prints. All arrays are 0-based, as in the C++ solutions.
 */

// ---- Circular Barn (USACO 616) -----------------------------------------------------------------------------

/** The USACO sample: rooms r[0..4] (statement rooms 1..5); the best door is room 1 (7 cows), total 48. */
export const BARN_SAMPLE = [4, 7, 8, 6, 4];

/** Total distance walked when the door of room s is unlocked: sum of d * r[(s + d) % n]. */
export function barnTotal(r: number[], s: number): number {
	const n = r.length;
	let total = 0;
	for (let d = 0; d < n; d++) total += d * r[(s + d) % n];
	return total;
}

export const barnTotals = (r: number[]) => r.map((_, s) => barnTotal(r, s));

export function barnBest(r: number[]): { best: number; door: number } {
	const t = barnTotals(r);
	let door = 0;
	for (let s = 1; s < t.length; s++) if (t[s] < t[door]) door = s;
	return { best: t[door], door };
}

/** The statement acted out: cows enter one by one and walk clockwise to the first room that still needs a cow. */
export function barnBrute(r: number[]): number {
	const n = r.length;
	const cows = r.reduce((a, b) => a + b, 0);
	let best = Infinity;
	for (let s = 0; s < n; s++) {
		const need = [...r];
		let walked = 0;
		for (let c = 0; c < cows; c++) {
			let room = s;
			while (need[room] === 0) {
				room = (room + 1) % n;
				walked++;
			}
			need[room]--;
		}
		best = Math.min(best, walked);
	}
	return best;
}

/** Steps of the literal brute force for one door (one per interior door passed), and of all doors. */
export function barnBruteSteps(r: number[]): number {
	return barnTotals(r).reduce((a, b) => a + b, 0);
}

/** O(n): moving the door from s to s + 1 shortens every walk by 1 except room s, which becomes the farthest. */
export function barnRotate(r: number[]): number[] {
	const n = r.length;
	const cows = r.reduce((a, b) => a + b, 0);
	const t = [barnTotal(r, 0)];
	for (let s = 0; s + 1 < n; s++) t.push(t[s] - cows + n * r[s]);
	return t;
}

/** The tempting heuristic "unlock the room with the most cows" (first such room). */
export function barnMostCowsDoor(r: number[]): number {
	let door = 0;
	for (let s = 1; s < r.length; s++) if (r[s] > r[door]) door = s;
	return door;
}

/** Common Mistakes, as the buggy programs compute them (null = would read out of range). */
export const barnBugs = {
	noReset(r: number[]): number {
		let total = 0;
		let best = -1;
		for (let s = 0; s < r.length; s++) {
			for (let d = 0; d < r.length; d++) total += d * r[(s + d) % r.length];
			if (best < 0 || total < best) best = total;
		}
		return best;
	},
	countRooms: (r: number[]) => Math.min(...r.map((_, s) => barnTotal(r, s) + r.reduce((a, b) => a + b, 0))),
	counterClockwise: (r: number[]) =>
		Math.min(...r.map((_, s) => r.reduce((acc, __, d) => acc + d * r[(s - d + r.length) % r.length], 0))),
	bestZero: (r: number[]) => Math.min(0, ...barnTotals(r)),
	/** The first (s, d) whose index s + d is out of range without the wrap-around. */
	firstOutOfRange(r: number[]): { s: number; d: number } | null {
		for (let s = 0; s < r.length; s++) for (let d = 0; d < r.length; d++) if (s + d >= r.length) return { s, d };
		return null;
	},
};

// ---- Mixing Milk (USACO 855) --------------------------------------------------------------------------------

export const MILK_SAMPLE = { cap: [10, 11, 12], milk: [3, 4, 5] };

/** States after 0, 1, ..., pours pours (pour i goes from bucket i % 3 to bucket (i + 1) % 3). */
export function mixMilk(cap: number[], milk: number[], pours = 100): number[][] {
	const m = [...milk];
	const states = [[...m]];
	for (let i = 0; i < pours; i++) {
		const a = i % 3;
		const b = (a + 1) % 3;
		const amount = Math.min(m[a], cap[b] - m[b]); // until a is empty or b is full
		m[a] -= amount;
		m[b] += amount;
		states.push([...m]);
	}
	return states;
}

/** The literal brute force: pour one unit at a time. */
export function mixMilkUnits(cap: number[], milk: number[], pours = 100): number[] {
	const m = [...milk];
	for (let i = 0; i < pours; i++) {
		const a = i % 3;
		const b = (a + 1) % 3;
		while (m[a] > 0 && m[b] < cap[b]) m[a]--, m[b]++;
	}
	return m;
}

// ---- Swapity Swap (USACO 1013) ------------------------------------------------------------------------------

export const SWAP_SAMPLE = { n: 7, k: 2, a: [2, 5] as [number, number], b: [3, 7] as [number, number] };

/** One round on 1-based ranges: reverse A, then reverse B. Returns a new array of labels. */
export function swapRound(line: number[], a: [number, number], b: [number, number]): number[] {
	const v = [...line];
	for (const [l, r] of [a, b]) {
		for (let i = l - 1, j = r - 1; i < j; i++, j--) [v[i], v[j]] = [v[j], v[i]];
	}
	return v;
}

export function swapPeriod(n: number, a: [number, number], b: [number, number]): number {
	const start = Array.from({ length: n }, (_, i) => i + 1);
	let cur = swapRound(start, a, b);
	let p = 1;
	while (cur.some((x, i) => x !== start[i])) {
		cur = swapRound(cur, a, b);
		p++;
	}
	return p;
}

/** The states 0..rounds of the line (rounds applied one by one). */
export function swapStates(n: number, a: [number, number], b: [number, number], rounds: number): number[][] {
	const out = [Array.from({ length: n }, (_, i) => i + 1)];
	for (let k = 0; k < rounds; k++) out.push(swapRound(out[k], a, b));
	return out;
}

/** The answer by the period: K mod p rounds from the start. */
export function swapAnswer(n: number, k: number, a: [number, number], b: [number, number]): number[] {
	const p = swapPeriod(n, a, b);
	return swapStates(n, a, b, k % p)[k % p];
}

/** Period via cycle lengths of the position map (lcm), used to check the exhaustive bound on small n. */
export function swapPeriodByCycles(n: number, a: [number, number], b: [number, number]): number {
	const next = (x: number) => {
		if (a[0] <= x && x <= a[1]) x = a[0] + a[1] - x;
		if (b[0] <= x && x <= b[1]) x = b[0] + b[1] - x;
		return x;
	};
	const seen = new Array<boolean>(n + 1).fill(false);
	const gcd = (x: number, y: number): number => (y ? gcd(y, x % y) : x);
	let l = 1;
	for (let i = 1; i <= n; i++) {
		if (seen[i]) continue;
		let len = 0;
		for (let x = i; !seen[x]; x = next(x)) seen[x] = true, len++;
		l = (l / gcd(l, len)) * len;
	}
	return l;
}

// ---- Photoshoot (USACO 988) ---------------------------------------------------------------------------------

export const PHOTO_SAMPLE = { n: 5, b: [4, 6, 7, 6], answer: [3, 1, 5, 2, 4] };

export interface PhotoCandidate {
	first: number;
	a: number[];
	/** 0-based index of the first value that is out of 1..n or repeated; -1 if a is a permutation. */
	failAt: number;
	reason: 'range' | 'repeat' | null;
}

/** Every first value 1..n, the array it forces, and why it fails. */
export function photoCandidates(n: number, b: number[]): PhotoCandidate[] {
	const out: PhotoCandidate[] = [];
	for (let first = 1; first <= n; first++) {
		const a = [first];
		for (let i = 1; i < n; i++) a.push(b[i - 1] - a[i - 1]);
		const seen = new Set<number>();
		let failAt = -1;
		let reason: PhotoCandidate['reason'] = null;
		for (let i = 0; i < n; i++) {
			if (a[i] < 1 || a[i] > n) {
				failAt = i;
				reason = 'range';
				break;
			}
			if (seen.has(a[i])) {
				failAt = i;
				reason = 'repeat';
				break;
			}
			seen.add(a[i]);
		}
		out.push({ first, a, failAt, reason });
	}
	return out;
}

export function photoSolve(n: number, b: number[]): number[] | null {
	return photoCandidates(n, b).find((c) => c.failAt < 0)?.a ?? null;
}

/** The first permutation of 1..n in lexicographic order whose neighbor sums are b (the kit's brute force). */
export function photoBrute(n: number, b: number[]): number[] | null {
	const a = Array.from({ length: n }, (_, i) => i + 1);
	for (;;) {
		if (a.every((x, i) => i === n - 1 || x + a[i + 1] === b[i])) return [...a];
		let i = n - 2;
		while (i >= 0 && a[i] >= a[i + 1]) i--;
		if (i < 0) return null;
		let j = n - 1;
		while (a[j] <= a[i]) j--;
		[a[i], a[j]] = [a[j], a[i]];
		a.splice(i + 1, n - i - 1, ...a.slice(i + 1).reverse());
	}
}

// ---- loop budgets ------------------------------------------------------------------------------------------

/** Number of (i, j) pairs with i < j, and (i, j, k) triples with i < j < k. */
export const pairs = (n: number) => (n * (n - 1)) / 2;
export const triples = (n: number) => (n * (n - 1) * (n - 2)) / 6;

/** Largest n with f(n) <= budget (f increasing). */
export function largestN(f: (n: number) => number, budget = 1e8): number {
	let n = 1;
	while (f(n + 1) <= budget) n++;
	return n;
}

// ---- axis-aligned rectangles (half-open [x1, x2) x [y1, y2)) ------------------------------------------------

export interface Rect {
	x1: number;
	y1: number;
	x2: number;
	y2: number;
}

export const rect = (x1: number, y1: number, x2: number, y2: number): Rect => ({ x1, y1, x2, y2 });
export const area = (r: Rect) => Math.max(0, r.x2 - r.x1) * Math.max(0, r.y2 - r.y1);
export const intersect = (a: Rect, b: Rect): Rect => rect(Math.max(a.x1, b.x1), Math.max(a.y1, b.y1), Math.min(a.x2, b.x2), Math.min(a.y2, b.y2));
export const unionArea2 = (a: Rect, b: Rect) => area(a) + area(b) - area(intersect(a, b));
export const unionArea3 = (a: Rect, b: Rect, c: Rect) => unionArea2(a, b) + area(c) - (area(intersect(a, c)) + area(intersect(b, c)) - area(intersect(intersect(a, b), c)));
export const boundingBox = (a: Rect, b: Rect): Rect => rect(Math.min(a.x1, b.x1), Math.min(a.y1, b.y1), Math.max(a.x2, b.x2), Math.max(a.y2, b.y2));
/** The bug of Common Mistakes / the pitfall: multiply the raw differences without clamping. */
export const areaNoClamp = (r: Rect) => (r.x2 - r.x1) * (r.y2 - r.y1);
/** Closed convention: count lattice points (x2 - x1 + 1) * (y2 - y1 + 1). */
export const latticePoints = (r: Rect) => Math.max(0, r.x2 - r.x1 + 1) * Math.max(0, r.y2 - r.y1 + 1);

/** Blocked Billboard sample: billboards 1 and 2, then the truck. Visible area 17 (5 + 12). */
export const BILLBOARD_SAMPLE = { b1: rect(1, 2, 3, 5), b2: rect(6, 0, 10, 4), truck: rect(2, 1, 8, 3) };

export const billboardVisible = (b1: Rect, b2: Rect, t: Rect) => area(b1) + area(b2) - area(intersect(b1, t)) - area(intersect(b2, t));

/** Count unit cells (x, y) with x1 <= x < x2 inside the given box that satisfy pred. */
export function countCells(box: Rect, pred: (x: number, y: number) => boolean): number {
	let c = 0;
	for (let x = box.x1; x < box.x2; x++) for (let y = box.y1; y < box.y2; y++) if (pred(x, y)) c++;
	return c;
}

export const inside = (r: Rect, x: number, y: number) => r.x1 <= x && x < r.x2 && r.y1 <= y && y < r.y2;

// ---- The Lost Cow (USACO 735): jump from turn to turn instead of walking unit by unit ------------------------

/** Distance walked by the zig-zag x+1, x-2, x+4, ... until reaching y, simulated one leg at a time. */
export function lostCow(x: number, y: number): { distance: number; legs: number } {
	let pos = x;
	let step = 1;
	let distance = 0;
	let legs = 0;
	for (;;) {
		const target = x + step;
		legs++;
		if ((pos <= y && y <= target) || (target <= y && y <= pos)) return { distance: distance + Math.abs(y - pos), legs };
		distance += Math.abs(target - pos);
		pos = target;
		step *= -2;
	}
}

/** The same walk, one unit step at a time (the literal brute force). */
export function lostCowUnits(x: number, y: number): number {
	let pos = x;
	let step = 1;
	let distance = 0;
	for (;;) {
		const target = x + step;
		const dir = target > pos ? 1 : -1;
		while (pos !== target) {
			pos += dir;
			distance++;
			if (pos === y) return distance;
		}
		step *= -2;
	}
}

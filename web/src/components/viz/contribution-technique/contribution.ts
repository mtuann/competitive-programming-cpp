/**
 * Model of the Contribution Technique page: sum of subarray minimums by owners, the tie rule, the wrong
 * variants of Wrong Reasoning, and the small identities used in Variants. Every number the page prints
 * comes from here and is asserted in contribution.test.ts.
 * Convention: a[1..n] is passed as a 0-based JS array; positions in results are 1-based like the page.
 */

export const EXAMPLE = [2, 1, 3, 1, 2];
export const SAMPLE = [3, 1, 2, 4];
export const SAMPLE2 = [11, 81, 94, 43, 3];
export const MOD = 1_000_000_007;

export type TieRule = 'rightmost' | 'strict-both';

export interface Owner {
	/** 1-based position. */
	i: number;
	value: number;
	/** Nearest j < i with a[j] < a[i] (0 if none). */
	L: number;
	/** Nearest j > i with a[j] <= a[i] (rightmost rule) or a[j] < a[i] (strict-both), n + 1 if none. */
	R: number;
	left: number;
	right: number;
	count: number;
	term: number;
	/** Sum of the terms of positions 1..i. */
	running: number;
}

/** Bounds by direct scans (no stack): the definition itself. */
export function owners(a: number[], rule: TieRule = 'rightmost'): Owner[] {
	const n = a.length;
	const out: Owner[] = [];
	let running = 0;
	for (let i = 1; i <= n; i++) {
		const v = a[i - 1];
		let L = i - 1;
		while (L >= 1 && !(a[L - 1] < v)) L--;
		let R = i + 1;
		const stopsRight = (x: number) => (rule === 'rightmost' ? x <= v : x < v);
		while (R <= n && !stopsRight(a[R - 1])) R++;
		const left = i - L;
		const right = R - i;
		const count = left * right;
		const term = v * count;
		running += term;
		out.push({ i, value: v, L, R, left, right, count, term, running });
	}
	return out;
}

/** The same bounds with the two monotonic-stack passes of the solution (checked against owners()). */
export function stackBounds(a: number[]): { L: number[]; R: number[] } {
	const n = a.length;
	const L = new Array(n + 1).fill(0);
	const R = new Array(n + 1).fill(n + 1);
	let st: number[] = [];
	for (let i = 1; i <= n; i++) {
		while (st.length && a[st[st.length - 1] - 1] >= a[i - 1]) st.pop();
		L[i] = st.length ? st[st.length - 1] : 0;
		st.push(i);
	}
	st = [];
	for (let i = n; i >= 1; i--) {
		while (st.length && a[st[st.length - 1] - 1] > a[i - 1]) st.pop();
		R[i] = st.length ? st[st.length - 1] : n + 1;
		st.push(i);
	}
	return { L, R };
}

export const contributionSum = (a: number[], rule: TieRule = 'rightmost') =>
	owners(a, rule).reduce((s, o) => s + o.term, 0);

/** Sum over the structures themselves. */
export function bruteSum(a: number[]): number {
	let s = 0;
	for (let l = 0; l < a.length; l++) {
		let m = Infinity;
		for (let r = l; r < a.length; r++) {
			m = Math.min(m, a[r]);
			s += m;
		}
	}
	return s;
}

export const subarrayCount = (n: number) => (n * (n + 1)) / 2;

/** min(a[l..r]) for r >= l (1-based l, r), '' below the diagonal. */
export function minTable(a: number[]): (number | '')[][] {
	const n = a.length;
	return Array.from({ length: n }, (_, l) =>
		Array.from({ length: n }, (_, r) => (r < l ? '' : Math.min(...a.slice(l, r + 1)))),
	);
}

/** Owner (1-based) of every subarray [l, r] under the rightmost-minimum rule; 0 below the diagonal. */
export function ownerTable(a: number[]): number[][] {
	const n = a.length;
	return Array.from({ length: n }, (_, l) =>
		Array.from({ length: n }, (_, r) => {
			if (r < l) return 0;
			let best = l;
			for (let k = l; k <= r; k++) if (a[k] <= a[best]) best = k;
			return best + 1;
		}),
	);
}

/** Subarrays counted twice by the strict-both rule: [l, r] (1-based) that contain two or more minimums. */
export function doubleCounted(a: number[]): [number, number][] {
	const out: [number, number][] = [];
	for (let l = 0; l < a.length; l++)
		for (let r = l; r < a.length; r++) {
			const seg = a.slice(l, r + 1);
			const m = Math.min(...seg);
			if (seg.filter((x) => x === m).length >= 2) out.push([l + 1, r + 1]);
		}
	return out;
}

/** Wrong Reasoning 2: "a[i] counts in every subarray that contains it" = the sum of all subarray SUMS. */
export const containsCountSum = (a: number[]) => a.reduce((s, v, k) => s + v * (k + 1) * (a.length - k), 0);

export function bruteSubarraySums(a: number[]): number {
	let s = 0;
	for (let l = 0; l < a.length; l++) for (let r = l; r < a.length; r++) for (let k = l; k <= r; k++) s += a[k];
	return s;
}

/** Wrong Reasoning 3: the largest single term at the limits (valley: 29999 in the middle of 1001 values of 30000). */
export function valleyTerm(n = 1001, big = 30000): number {
	const a = new Array(n).fill(big);
	a[(n - 1) / 2] = big - 1;
	return owners(a)[(n - 1) / 2].term;
}

// ---------- Variants ----------

/** Sum of |a_i - a_j| over pairs: sorted b, b_k counts +(k - 1) times and -(n - k) times. */
export function pairAbsDiff(a: number[]): number {
	const b = [...a].sort((x, y) => x - y);
	const n = b.length;
	return b.reduce((s, v, k) => s + v * (k - (n - 1 - k)), 0);
}
export function brutePairAbsDiff(a: number[]): number {
	let s = 0;
	for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) s += Math.abs(a[i] - a[j]);
	return s;
}

/** Sum of a_i XOR a_j over pairs, bit by bit: ones * zeros * 2^b (small values only). */
export function pairXor(a: number[]): number {
	let s = 0;
	for (let b = 0; b < 31; b++) {
		const ones = a.filter((v) => (v >> b) & 1).length;
		s += ones * (a.length - ones) * 2 ** b;
	}
	return s;
}
export function brutePairXor(a: number[]): number {
	let s = 0;
	for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) s += a[i] ^ a[j];
	return s;
}

/** Sum of the number of distinct values over all subarrays: the first occurrence in the subarray owns it. */
export function distinctSum(a: number[]): number {
	const last = new Map<number, number>();
	const n = a.length;
	let s = 0;
	a.forEach((v, k) => {
		const i = k + 1;
		const prev = last.get(v) ?? 0;
		s += (i - prev) * (n - i + 1);
		last.set(v, i);
	});
	return s;
}
export function bruteDistinctSum(a: number[]): number {
	let s = 0;
	for (let l = 0; l < a.length; l++) for (let r = l; r < a.length; r++) s += new Set(a.slice(l, r + 1)).size;
	return s;
}

/** Sum over all subsets of max: sorted ascending, b_k is the max of 2^(k-1) subsets. */
export function subsetMaxSum(a: number[]): number {
	const b = [...a].sort((x, y) => x - y);
	return b.reduce((s, v, k) => s + v * 2 ** k, 0);
}
export function bruteSubsetMaxSum(a: number[]): number {
	let s = 0;
	for (let m = 1; m < 1 << a.length; m++) {
		let mx = -Infinity;
		a.forEach((v, k) => {
			if ((m >> k) & 1) mx = Math.max(mx, v);
		});
		s += mx;
	}
	return s;
}

/** Tree with vertices 1..n, edges [u, v]. Sum of distances over unordered pairs, by edges: size * (n - size). */
export function treePairDistances(n: number, edges: [number, number][]): { byEdges: number; brute: number; terms: number[] } {
	const adj: number[][] = Array.from({ length: n + 1 }, () => []);
	for (const [u, v] of edges) {
		adj[u].push(v);
		adj[v].push(u);
	}
	const parent = new Array(n + 1).fill(0);
	const order: number[] = [];
	const seen = new Array(n + 1).fill(false);
	const stack = [1];
	seen[1] = true;
	while (stack.length) {
		const u = stack.pop()!;
		order.push(u);
		for (const v of adj[u])
			if (!seen[v]) {
				seen[v] = true;
				parent[v] = u;
				stack.push(v);
			}
	}
	const size = new Array(n + 1).fill(1);
	for (let k = order.length - 1; k > 0; k--) size[parent[order[k]]] += size[order[k]];
	const terms = edges.map(([u, v]) => {
		const child = parent[v] === u ? v : u;
		return size[child] * (n - size[child]);
	});
	const byEdges = terms.reduce((s, t) => s + t, 0);
	let brute = 0;
	for (let s = 1; s <= n; s++) {
		const d = new Array(n + 1).fill(-1);
		d[s] = 0;
		const q = [s];
		for (let h = 0; h < q.length; h++) for (const v of adj[q[h]]) if (d[v] < 0) ((d[v] = d[q[h]] + 1), q.push(v));
		for (let t = s + 1; t <= n; t++) brute += d[t];
	}
	return { byEdges, brute, terms };
}

/** All permutations of 1..n. */
export function permutations(n: number): number[][] {
	if (n === 0) return [[]];
	const out: number[][] = [];
	for (const p of permutations(n - 1))
		for (let k = 0; k <= p.length; k++) out.push([...p.slice(0, k), n, ...p.slice(k)]);
	return out;
}

/** Average number of fixed points and of inversions over all n! permutations (exact fractions as numbers). */
export function permutationAverages(n: number): { fixed: number; inversions: number } {
	const ps = permutations(n);
	let fixed = 0;
	let inv = 0;
	for (const p of ps) {
		p.forEach((v, k) => (fixed += v === k + 1 ? 1 : 0));
		for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (p[i] > p[j]) inv++;
	}
	return { fixed: fixed / ps.length, inversions: inv / ps.length };
}

/** Average of max(X, Y) over two fair dice, and max of the averages: E[max] != max E. */
export function diceMax(): { eMax: number; maxE: number } {
	let s = 0;
	for (let x = 1; x <= 6; x++) for (let y = 1; y <= 6; y++) s += Math.max(x, y);
	return { eMax: s / 36, maxE: 3.5 };
}

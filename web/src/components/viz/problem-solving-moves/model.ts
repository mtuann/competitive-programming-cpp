/**
 * Model of the hub page's motivating problem, CSES 1662 Subarray Divisibility: count the subarrays whose
 * sum is divisible by n. Three solutions on the same input, so the page can compare them:
 *  - brute: every subarray (the definition);
 *  - fixOne: prefix remainders, fix the right index j, count earlier equal remainders (the kit's loop);
 *  - byClass: prefix remainders grouped by class, each class of size c contributes c(c-1)/2.
 * Index convention: a[1..n] (stored 0-based in the array, printed 1-based), P[0] = 0.
 */
export const EXAMPLE_A = [-5, 3, 3, 2, -2, 5];
export const SAMPLE_A = [3, 1, 2, 7, 4];

/** P[0..n]. */
export function prefix(a: number[]): number[] {
	const P = [0];
	for (const x of a) P.push(P[P.length - 1] + x);
	return P;
}

/** The mathematical remainder in [0, n). */
export const mod = (x: number, n: number) => ((x % n) + n) % n;
/** What C++ `x % n` returns (the sign of x). */
export const rawMod = (x: number, n: number) => x % n || 0;

export function remainders(a: number[], raw = false): number[] {
	const n = a.length;
	return prefix(a).map((p) => (raw ? rawMod(p, n) : mod(p, n)));
}

export function brute(a: number[]): number {
	const n = a.length;
	let count = 0;
	for (let l = 0; l < n; l++) {
		let s = 0;
		for (let r = l; r < n; r++) {
			s += a[r];
			if (s % n === 0) count++;
		}
	}
	return count;
}

export interface ScanRow {
	j: number;
	rem: number;
	/** Earlier prefixes with the same remainder, counted at j. */
	added: number;
	total: number;
	/** cnt[] after processing j. */
	cnt: number[];
}

/** The kit's loop: fix the right index j, add cnt[rem], then count rem. */
export function fixOne(a: number[], raw = false): ScanRow[] {
	const n = a.length;
	const r = remainders(a, raw);
	const cnt = new Map<number, number>([[0, 1]]);
	const rows: ScanRow[] = [];
	let total = 0;
	for (let j = 1; j <= n; j++) {
		const added = cnt.get(r[j]) ?? 0;
		total += added;
		cnt.set(r[j], added + 1);
		rows.push({ j, rem: r[j], added, total, cnt: Array.from({ length: n }, (_, k) => cnt.get(k) ?? 0) });
	}
	return rows;
}

export interface ClassRow {
	rem: number;
	/** Prefix indices in this class. */
	members: number[];
	pairs: number;
}

export function byClass(a: number[], raw = false): ClassRow[] {
	const r = remainders(a, raw);
	const m = new Map<number, number[]>();
	r.forEach((x, i) => m.set(x, [...(m.get(x) ?? []), i]));
	return [...m.entries()]
		.sort((x, y) => x[0] - y[0])
		.map(([rem, members]) => ({ rem, members, pairs: (members.length * (members.length - 1)) / 2 }));
}

export const answerByClass = (a: number[], raw = false) => byClass(a, raw).reduce((s, c) => s + c.pairs, 0);

/** The subarrays [l, r] (1-based) found, from each pair i < j of equal remainders: l = i + 1, r = j. */
export function pairs(a: number[]): { i: number; j: number; l: number; r: number; sum: number }[] {
	const P = prefix(a);
	const out: { i: number; j: number; l: number; r: number; sum: number }[] = [];
	for (const c of byClass(a)) {
		for (let x = 0; x < c.members.length; x++)
			for (let y = x + 1; y < c.members.length; y++) {
				const i = c.members[x];
				const j = c.members[y];
				out.push({ i, j, l: i + 1, r: j, sum: P[j] - P[i] });
			}
	}
	return out;
}

/**
 * Reference algorithms of the Lyndon Factorization And Minimum Rotation page, the same loops as
 * templates/strings/lyndon.cpp (0-based std::string, half-open pieces, cut positions 0 = a_0 < ... < a_k = n),
 * plus brute forces for the tests. Pure TypeScript.
 */

/** Strictly smaller than every proper rotation (the definition). */
export function bruteIsLyndon(w: string): boolean {
	if (w.length === 0) return false;
	for (let r = 1; r < w.length; r += 1) if (!(w < w.slice(r) + w.slice(0, r))) return false;
	return true;
}

/** Duval's algorithm: cut positions and the number of letter comparisons. */
export function duval(s: string): { cuts: number[]; comparisons: number; groups: number[] } {
	const n = s.length;
	const cuts = [0];
	const groups: number[] = [];
	let comparisons = 0;
	let i = 0;
	while (i < n) {
		groups.push(i);
		let j = i + 1;
		let k = i;
		while (j < n) {
			comparisons += 1;
			if (!(s[k] <= s[j])) break;
			if (s[k] < s[j]) k = i;
			else k += 1;
			j += 1;
		}
		while (i <= k) {
			i += j - k;
			cuts.push(i);
		}
	}
	return { cuts, comparisons, groups };
}

/** The factors as strings. */
export const factorsOf = (s: string) => {
	const { cuts } = duval(s);
	return cuts.slice(1).map((c, q) => s.slice(cuts[q], c));
};

/** Duval on s + s (indices mod n): the start of the last block that begins below n, and the comparisons. */
export function minRotation(s: string): { ans: number; comparisons: number } {
	const n = s.length;
	let i = 0;
	let ans = 0;
	let comparisons = 0;
	while (i < n) {
		ans = i;
		let j = i + 1;
		let k = i;
		while (j < 2 * n) {
			comparisons += 1;
			if (!(s[k % n] <= s[j % n])) break;
			if (s[k % n] < s[j % n]) k = i;
			else k += 1;
			j += 1;
		}
		while (i <= k) i += j - k;
	}
	return { ans, comparisons };
}

/** The two-pointer minimal representation (min_rotation_two_pointer of the template). */
export function minRotationTwoPointer(s: string): { ans: number; comparisons: number } {
	const n = s.length;
	let i = 0;
	let j = 1;
	let k = 0;
	let comparisons = 0;
	while (i < n && j < n && k < n) {
		comparisons += 1;
		const a = s[(i + k) % n];
		const b = s[(j + k) % n];
		if (a === b) {
			k += 1;
			continue;
		}
		if (a > b) i += k + 1;
		else j += k + 1;
		if (i === j) j += 1;
		k = 0;
	}
	return { ans: Math.min(i, j), comparisons };
}

/** Smallest start index of the smallest rotation, by trying all rotations. */
export function bruteMinRotation(s: string): number {
	let best = 0;
	let bs = s;
	for (let r = 1; r < s.length; r += 1) {
		const t = s.slice(r) + s.slice(0, r);
		if (t < bs) {
			bs = t;
			best = r;
		}
	}
	return best;
}

export const rotate = (s: string, r: number) => s.slice(r) + s.slice(0, r);

/** Number of Lyndon words of length n over m letters: (1/n) sum_{d | n} mu(d) m^(n/d). */
export function countLyndon(n: number, m: number): number {
	const mu = (x: number) => {
		let res = 1;
		for (let p = 2; p * p <= x; p += 1)
			if (x % p === 0) {
				x /= p;
				if (x % p === 0) return 0;
				res = -res;
			}
		return x > 1 ? -res : res;
	};
	let total = 0;
	for (let d = 1; d <= n; d += 1) if (n % d === 0) total += mu(d) * m ** (n / d);
	return total / n;
}

/** Lyndon array by the definition: lam[i] = length of the longest Lyndon word starting at i. */
export function lyndonArrayBrute(s: string): number[] {
	return [...s].map((_, i) => {
		let best = 1;
		for (let e = i + 1; e <= s.length; e += 1) if (bruteIsLyndon(s.slice(i, e))) best = e - i;
		return best;
	});
}

/** Lyndon array from suffix ranks: lam[i] = (next j > i whose suffix is smaller than s[i, n), or n) - i. */
export function lyndonArrayBySuffixes(s: string): number[] {
	const n = s.length;
	return [...s].map((_, i) => {
		let j = i + 1;
		while (j < n && !(s.slice(j) < s.slice(i))) j += 1;
		return j - i;
	});
}

/** The lexicographically smallest non-empty suffix (a proper prefix counts as smaller). */
export function smallestSuffix(s: string): number {
	let best = s.length - 1;
	for (let i = s.length - 2; i >= 0; i -= 1) if (s.slice(i) < s.slice(best)) best = i;
	return best;
}

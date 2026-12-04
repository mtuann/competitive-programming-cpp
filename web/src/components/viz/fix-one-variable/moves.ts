/**
 * Small exact models for the Variants of the Fix One Variable page: every number the page prints about
 * them is computed here and asserted in moves.test.ts.
 */

/** Triangles among sticks (distinct indices, sorted values): fix the largest side c = b[k], count pairs i < j < k with b[i] + b[j] > b[k] by two pointers. */
export function trianglesFixMax(sticks: number[]): number {
	const b = [...sticks].sort((p, q) => p - q);
	let count = 0;
	for (let k = 2; k < b.length; k++) {
		let i = 0;
		let j = k - 1;
		while (i < j) {
			if (b[i] + b[j] > b[k]) {
				count += j - i;
				j--;
			} else i++;
		}
	}
	return count;
}
export function trianglesBrute(sticks: number[]): number {
	let c = 0;
	const n = sticks.length;
	for (let i = 0; i < n; i++)
		for (let j = i + 1; j < n; j++)
			for (let k = j + 1; k < n; k++) {
				const [p, q, r] = [sticks[i], sticks[j], sticks[k]].sort((u, v) => u - v);
				if (p + q > r) c++;
			}
	return c;
}

/** Increasing triples i < j < k with a_i < a_j < a_k: fix the middle j, multiply smaller-left by larger-right. */
export function increasingTriplesFixMiddle(a: number[]): { perMiddle: number[]; total: number } {
	const perMiddle = a.map((v, j) => {
		let left = 0;
		let right = 0;
		for (let i = 0; i < j; i++) if (a[i] < v) left++;
		for (let k = j + 1; k < a.length; k++) if (a[k] > v) right++;
		return left * right;
	});
	return { perMiddle, total: perMiddle.reduce((s, x) => s + x, 0) };
}
export function increasingTriplesBrute(a: number[]): number {
	let c = 0;
	for (let i = 0; i < a.length; i++)
		for (let j = i + 1; j < a.length; j++) for (let k = j + 1; k < a.length; k++) if (a[i] < a[j] && a[j] < a[k]) c++;
	return c;
}

const gcd = (x: number, y: number): number => (y === 0 ? x : gcd(y, x % y));

/** Largest gcd of two elements (CSES Common Divisors): iterate the answer d downward, count the multiples present. */
export function maxPairGcdByAnswer(x: number[]): { answer: number; work: number } {
	const M = Math.max(...x);
	const cnt = new Array(M + 1).fill(0);
	for (const v of x) cnt[v]++;
	let work = 0;
	for (let d = M; d >= 1; d--) {
		let m = 0;
		for (let k = d; k <= M; k += d) {
			work++;
			m += cnt[k];
		}
		if (m >= 2) return { answer: d, work };
	}
	return { answer: 1, work };
}
export function maxPairGcdBrute(x: number[]): number {
	let best = 0;
	for (let i = 0; i < x.length; i++) for (let j = i + 1; j < x.length; j++) best = Math.max(best, gcd(x[i], x[j]));
	return best;
}

/** Sum over d = 1..M of floor(M / d): the harmonic bound of "iterate a value, walk its multiples". */
export const harmonicWork = (M: number) => {
	let s = 0;
	for (let d = 1; d <= M; d++) s += Math.floor(M / d);
	return s;
};

/** Pleasant Pairs (CF 1541B): pairs i < j with a_i * a_j = i + j (1-based, distinct a_i up to 2n). Fix i, walk j over j ≡ -i (mod a_i). */
export function pleasantPairsFix(a: number[]): { count: number; work: number } {
	const n = a.length;
	let count = 0;
	let work = 0;
	for (let i = 1; i <= n; i++) {
		const v = a[i - 1];
		// j = v * a_j - i must be a position > i: start at the first multiple of v that is > 2i
		for (let t = v * Math.ceil((2 * i + 1) / v); t - i <= n; t += v) {
			work++;
			const j = t - i;
			if (j > i && a[i - 1] * a[j - 1] === i + j) count++;
		}
	}
	return { count, work };
}
export function pleasantPairsBrute(a: number[]): number {
	let c = 0;
	for (let i = 1; i <= a.length; i++) for (let j = i + 1; j <= a.length; j++) if (a[i - 1] * a[j - 1] === i + j) c++;
	return c;
}

/** Remainder Problem (CF 1207F) with threshold B: cost of a query "sum over i ≡ y (mod x)" when answered by walking. */
export const walkCost = (N: number, x: number) => Math.ceil(N / x);

/**
 * The three quicksort partition schemes of the page (Lomuto, Hoare, three-way), the cost of a whole
 * quicksort with each one, heapsort and LSD radix sort traces. Same code as the page's C++ snippets.
 */

export interface PartResult {
	after: number[];
	/** Lomuto: the pivot's final index q. Hoare: the split j ([lo, j] and [j + 1, hi)). 3-way: [lt, gt). */
	split: number[];
	/** values compared with the pivot */
	visits: number;
}

/** Lomuto (CLRS): pivot = last element, `a[j] <= p` goes left; returns the pivot's final index. */
export function lomuto(a: number[], lo = 0, hi = a.length): PartResult & { q: number } {
	const p = a[hi - 1];
	let i = lo,
		visits = 0;
	for (let j = lo; j < hi - 1; j++) {
		visits++;
		if (a[j] <= p) {
			[a[i], a[j]] = [a[j], a[i]];
			i++;
		}
	}
	[a[i], a[hi - 1]] = [a[hi - 1], a[i]];
	return { after: [...a], split: [i], visits, q: i };
}

/** Hoare: pivot = a[lo], two indices move inward and stop on values >= p / <= p; returns j. */
export function hoare(a: number[], lo = 0, hi = a.length): PartResult & { j: number } {
	const p = a[lo];
	let i = lo - 1,
		j = hi,
		visits = 0;
	for (;;) {
		do {
			i++;
			visits++;
		} while (a[i] < p);
		do {
			j--;
			visits++;
		} while (a[j] > p);
		if (i >= j) return { after: [...a], split: [j], visits, j };
		[a[i], a[j]] = [a[j], a[i]];
	}
}

/** Three-way (Dijkstra): [lo, lt) < p, [lt, gt) == p, [gt, hi) > p, with p a given value. */
export function threeWay(a: number[], p: number, lo = 0, hi = a.length): PartResult & { lt: number; gt: number } {
	let lt = lo,
		i = lo,
		gt = hi,
		visits = 0;
	while (i < gt) {
		visits++;
		if (a[i] < p) {
			[a[lt], a[i]] = [a[i], a[lt]];
			lt++;
			i++;
		} else if (p < a[i]) {
			gt--;
			[a[i], a[gt]] = [a[gt], a[i]];
		} else i++;
	}
	return { after: [...a], split: [lt, gt], visits, lt, gt };
}

/** Values compared with a pivot during a whole quicksort with the given scheme (first-element / last-element pivots). */
export function quicksortVisits(input: number[], scheme: 'lomuto' | 'hoare' | 'threeway'): { visits: number; sorted: number[] } {
	const a = [...input];
	let visits = 0;
	// explicit stack: the all-equal Lomuto case would recurse n deep
	const stack: [number, number][] = [[0, a.length]];
	while (stack.length) {
		const [lo, hi] = stack.pop()!;
		if (hi - lo <= 1) continue;
		if (scheme === 'lomuto') {
			const r = lomuto(a, lo, hi);
			visits += r.visits;
			stack.push([lo, r.q], [r.q + 1, hi]);
		} else if (scheme === 'hoare') {
			const r = hoare(a, lo, hi);
			visits += r.visits;
			stack.push([lo, r.j + 1], [r.j + 1, hi]);
		} else {
			const r = threeWay(a, a[lo], lo, hi);
			visits += r.visits;
			stack.push([lo, r.lt], [r.gt, hi]);
		}
	}
	return { visits, sorted: a };
}

/** Heapsort (max-heap, sift down): the array after the O(n) build and the number of comparisons in all. */
export function heapsort(input: number[]): { built: number[]; sorted: number[]; comparisons: number } {
	const a = [...input];
	const n = a.length;
	let comparisons = 0;
	const sift = (i: number, size: number) => {
		for (;;) {
			let big = i;
			const l = 2 * i + 1,
				r = 2 * i + 2;
			if (l < size) {
				comparisons++;
				if (a[l] > a[big]) big = l;
			}
			if (r < size) {
				comparisons++;
				if (a[r] > a[big]) big = r;
			}
			if (big === i) return;
			[a[i], a[big]] = [a[big], a[i]];
			i = big;
		}
	};
	for (let i = Math.floor(n / 2) - 1; i >= 0; i--) sift(i, n);
	const built = [...a];
	for (let end = n - 1; end > 0; end--) {
		[a[0], a[end]] = [a[end], a[0]];
		sift(0, end);
	}
	return { built, sorted: a, comparisons };
}

/** LSD radix sort in base `base` (stable counting sort per digit); the array after each pass. */
export function radixPasses(input: number[], base = 10): number[][] {
	let a = [...input];
	let digits = 1;
	for (let m = Math.max(0, ...a); m >= base; m = Math.floor(m / base)) digits++;
	const passes: number[][] = [];
	for (let d = 0, exp = 1; d < digits; d++, exp *= base) {
		const cnt = new Array<number>(base + 1).fill(0);
		for (const x of a) cnt[(Math.floor(x / exp) % base) + 1]++;
		for (let v = 0; v < base; v++) cnt[v + 1] += cnt[v];
		const b = new Array<number>(a.length);
		for (const x of a) b[cnt[Math.floor(x / exp) % base]++] = x;
		a = b;
		passes.push([...a]);
	}
	return passes;
}

/**
 * Model of the STL page: small simulations of the containers and algorithms the page draws
 * (vector growth, deque blocks, binary heap, BST lower_bound walk, hash buckets, bitset, bounds,
 * nth_element, next_permutation) and of the two solved problems (Concert Tickets, Room Allocation).
 * Every number the page prints is computed here and checked in stl.test.ts.
 */

// ---------- vector ----------

/** push_back with capacity doubling (1, 2, 4, ...): total element copies after n pushes. */
export function doublingCopies(n: number): number {
	let cap = 0;
	let copies = 0;
	for (let size = 0; size < n; size++) {
		if (size === cap) {
			copies += size;
			cap = Math.max(1, 2 * cap);
		}
	}
	return copies;
}

/** push_back growing by one cell: the i-th push copies i - 1 elements. */
export const constantGrowthCopies = (n: number) => (n * (n - 1)) / 2;

// ---------- deque ----------

/** A deque with fixed blocks of `B` cells: push_back the values, then push_front the others. */
export function dequeBlocks(back: number[], front: number[], B = 4) {
	// Block 1 starts empty at offset 0; push_front opens block 0 and fills it from the right.
	const cells: (number | '')[][] = [Array(B).fill('')];
	let first = 0; // block, offset of the front element
	let firstOff = 0;
	let lastBlock = 0;
	let lastOff = -1;
	for (const v of back) {
		if (lastOff === B - 1) {
			cells.push(Array(B).fill(''));
			lastBlock++;
			lastOff = -1;
		}
		cells[lastBlock][++lastOff] = v;
	}
	for (const v of front) {
		if (firstOff === 0) {
			cells.unshift(Array(B).fill(''));
			lastBlock++;
			firstOff = B;
			first = 0;
		}
		cells[first][--firstOff] = v;
	}
	return { cells, front: [first, firstOff] as [number, number], back: [lastBlock, lastOff] as [number, number] };
}

// ---------- binary heap (max-heap, like std::priority_queue) ----------

export interface HeapPush {
	heap: number[];
	/** indices of the sift-up path, from the new leaf to where the value stopped */
	path: number[];
	swaps: number;
}

export function heapPush(h: number[], v: number): HeapPush {
	const heap = [...h, v];
	let i = heap.length - 1;
	const path = [i];
	let swaps = 0;
	while (i > 0 && heap[Math.floor((i - 1) / 2)] < heap[i]) {
		const p = Math.floor((i - 1) / 2);
		[heap[p], heap[i]] = [heap[i], heap[p]];
		i = p;
		path.push(i);
		swaps++;
	}
	return { heap, path, swaps };
}

/** The leaf-to-root path of the last cell (what push may touch). */
export function rootPath(size: number): number[] {
	const out = [size - 1];
	while (out[out.length - 1] > 0) out.push(Math.floor((out[out.length - 1] - 1) / 2));
	return out;
}

export function heapPop(h: number[]): number[] {
	const heap = [...h];
	const last = heap.pop()!;
	if (!heap.length) return heap;
	heap[0] = last;
	let i = 0;
	for (;;) {
		const l = 2 * i + 1;
		const r = l + 1;
		let big = i;
		if (l < heap.length && heap[l] > heap[big]) big = l;
		if (r < heap.length && heap[r] > heap[big]) big = r;
		if (big === i) break;
		[heap[i], heap[big]] = [heap[big], heap[i]];
		i = big;
	}
	return heap;
}

export const isMaxHeap = (h: number[]) => h.every((v, i) => i === 0 || h[Math.floor((i - 1) / 2)] >= v);

export function heapFrom(values: number[]): number[][] {
	const out: number[][] = [];
	let h: number[] = [];
	for (const v of values) {
		h = heapPush(h, v).heap;
		out.push(h);
	}
	return out;
}

// ---------- binary search tree ----------

export interface BstNode {
	key: number;
	left?: BstNode;
	right?: BstNode;
}

/** The balanced tree of the page: 10 at the root, 5 and 15 below, 2 7 12 20 at the bottom. */
export const BST: BstNode = {
	key: 10,
	left: { key: 5, left: { key: 2 }, right: { key: 7 } },
	right: { key: 15, left: { key: 12 }, right: { key: 20 } },
};

export function bstKeys(t: BstNode | undefined): number[] {
	return t ? [...bstKeys(t.left), t.key, ...bstKeys(t.right)] : [];
}

export function bstParents(t: BstNode, parent: number | null = null, out: { id: number; parent: number | null }[] = []) {
	out.push({ id: t.key, parent });
	if (t.left) bstParents(t.left, t.key, out);
	if (t.right) bstParents(t.right, t.key, out);
	return out;
}

/** The member lower_bound walk: visited keys in order, and the answer (null = end()). */
export function bstLowerBound(t: BstNode, x: number, strict = false): { visited: number[]; candidates: number[]; answer: number | null } {
	const visited: number[] = [];
	const candidates: number[] = [];
	let answer: number | null = null;
	let node: BstNode | undefined = t;
	while (node) {
		visited.push(node.key);
		if (strict ? node.key > x : node.key >= x) {
			answer = node.key;
			candidates.push(node.key);
			node = node.left;
		} else node = node.right;
	}
	return { visited, candidates, answer };
}

// ---------- sorted-range algorithms ----------

export function lowerBound(a: number[], v: number): number {
	let lo = 0;
	let hi = a.length;
	while (lo < hi) {
		const mid = (lo + hi) >> 1;
		if (a[mid] < v) lo = mid + 1;
		else hi = mid;
	}
	return lo;
}

export function upperBound(a: number[], v: number): number {
	let lo = 0;
	let hi = a.length;
	while (lo < hi) {
		const mid = (lo + hi) >> 1;
		if (a[mid] <= v) lo = mid + 1;
		else hi = mid;
	}
	return lo;
}

/** nth_element by quickselect with the middle element as pivot (one valid result among many). */
export function nthElement(a: number[], k: number): number[] {
	const b = [...a];
	let lo = 0;
	let hi = b.length - 1;
	while (lo < hi) {
		const pivot = b[(lo + hi) >> 1];
		let i = lo;
		let j = hi;
		while (i <= j) {
			while (b[i] < pivot) i++;
			while (b[j] > pivot) j--;
			if (i <= j) {
				[b[i], b[j]] = [b[j], b[i]];
				i++;
				j--;
			}
		}
		if (k <= j) hi = j;
		else if (k >= i) lo = i;
		else break;
	}
	return b;
}

/** All permutations in the order next_permutation visits them from the sorted start. */
export function allPermutations(a: number[]): number[][] {
	const p = [...a].sort((x, y) => x - y);
	const out: number[][] = [];
	for (;;) {
		out.push([...p]);
		let i = p.length - 2;
		while (i >= 0 && p[i] >= p[i + 1]) i--;
		if (i < 0) break;
		let j = p.length - 1;
		while (p[j] <= p[i]) j--;
		[p[i], p[j]] = [p[j], p[i]];
		p.splice(i + 1, p.length - i - 1, ...p.slice(i + 1).reverse());
	}
	return out;
}

// ---------- map counter ----------

export function countMap(a: number[]): Map<number, number> {
	const m = new Map<number, number>();
	for (const x of a) m.set(x, (m.get(x) ?? 0) + 1);
	return new Map([...m.entries()].sort((x, y) => x[0] - y[0]));
}

// ---------- hashing ----------

const MASK = (1n << 64n) - 1n;
export function splitmix64(x: bigint): bigint {
	let z = (x + 0x9e3779b97f4a7c15n) & MASK;
	z = ((z ^ (z >> 30n)) * 0xbf58476d1ce4e5b9n) & MASK;
	z = ((z ^ (z >> 27n)) * 0x94d049bb133111ebn) & MASK;
	return z ^ (z >> 31n);
}

/** Keys per bucket for `bucketCount` buckets; identity hash or splitmix64 (seed 0). */
export function buckets(keys: number[], bucketCount: number, mix: boolean): number[][] {
	const out: number[][] = Array.from({ length: bucketCount }, () => []);
	for (const k of keys) {
		const h = mix ? splitmix64(BigInt(k)) : BigInt(k);
		out[Number(h % BigInt(bucketCount))].push(k);
	}
	return out;
}

// ---------- bitset ----------

/** bitset<N>(s): the last character of the string is bit 0. */
export const bitsetFromString = (s: string) => [...s].reverse().map(Number);

// ---------- Concert Tickets (CSES 1091) ----------

export const TICKETS = [5, 3, 7, 8, 5];
export const BUDGETS = [4, 8, 3];

export interface Sale {
	budget: number;
	/** the multiset before this customer, sorted */
	before: number[];
	/** index of upper_bound(budget) in `before` (before.length = end()) */
	ub: number;
	/** index of the sold ticket, or -1 */
	sold: number;
	price: number;
}

/** The solution's loop: upper_bound, step back, erase that one iterator. */
export function concertTickets(prices: number[], budgets: number[], eraseAllCopies = false): Sale[] {
	let ms = [...prices].sort((a, b) => a - b);
	return budgets.map((t) => {
		const before = [...ms];
		const ub = upperBound(ms, t);
		if (ub === 0) return { budget: t, before, ub, sold: -1, price: -1 };
		const sold = ub - 1;
		const price = ms[sold];
		ms = eraseAllCopies ? ms.filter((v) => v !== price) : ms.filter((_, i) => i !== sold);
		return { budget: t, before, ub, sold, price };
	});
}

/** Brute force: scan the unsold tickets for the most expensive one within budget. */
export function concertBrute(prices: number[], budgets: number[]): number[] {
	const sold = prices.map(() => false);
	return budgets.map((t) => {
		let best = -1;
		prices.forEach((p, i) => {
			if (!sold[i] && p <= t && (best < 0 || p > prices[best])) best = i;
		});
		if (best < 0) return -1;
		sold[best] = true;
		return prices[best];
	});
}

// ---------- Room Allocation (CSES 1164) ----------

export const STAYS: [number, number][] = [
	[1, 2],
	[2, 4],
	[4, 4],
];

export interface RoomRow {
	customer: number;
	stay: [number, number];
	topBefore: [number, number] | null;
	reuse: boolean;
	room: number;
	heapAfter: [number, number][];
}

/** The solution's loop: by arrival, reuse the room of the earliest departure if it is < arrival. */
export function roomAllocation(stays: [number, number][]): { rooms: number; room: number[]; rows: RoomRow[] } {
	const order = stays.map((_, i) => i).sort((i, j) => stays[i][0] - stays[j][0]);
	let heap: [number, number][] = [];
	const cmp = (x: [number, number], y: [number, number]) => x[0] - y[0] || x[1] - y[1];
	const room = stays.map(() => 0);
	let rooms = 0;
	const rows: RoomRow[] = [];
	for (const i of order) {
		const [a, b] = stays[i];
		const top = heap.length ? heap[0] : null;
		const reuse = !!top && top[0] < a;
		if (reuse) {
			room[i] = top![1];
			heap = heap.slice(1);
		} else room[i] = ++rooms;
		heap = [...heap, [b, room[i]] as [number, number]].sort(cmp);
		rows.push({ customer: i + 1, stay: [a, b], topBefore: top, reuse, room: room[i], heapAfter: heap });
	}
	return { rooms, room, rows };
}

/** Lower bound: the largest number of stays that contain one arrival day. */
export function maxPresent(stays: [number, number][]): number {
	return Math.max(...stays.map(([a]) => stays.filter(([s, e]) => s <= a && a <= e).length));
}

import { describe, expect, it } from 'vitest';
import {
	allPermutations,
	BUDGETS,
	concertBrute,
	concertTickets,
	constantGrowthCopies,
	doublingCopies,
	heapFrom,
	heapPop,
	heapPush,
	isMaxHeap,
	lowerBound,
	maxPresent,
	nthElement,
	roomAllocation,
	STAYS,
	TICKETS,
	upperBound,
} from './stl';
import { bitset, boundsStrip, bstWalk, deque, hashFigures, heapFigures, mapCounter, nthFigures, overview, roomRows, sale } from './figures';

function rng(seed: number) {
	let s = seed;
	return (m: number) => {
		s = (s * 1103515245 + 12345) % 2 ** 31;
		return s % m;
	};
}

describe('STL page model', () => {
	it('Concert Tickets: the multiset loop equals the brute force; erase(value) does not', () => {
		for (let seed = 1; seed <= 300; seed++) {
			const r = rng(seed);
			const p = Array.from({ length: 1 + r(7) }, () => 1 + r(6));
			const b = Array.from({ length: 1 + r(7) }, () => 1 + r(7));
			expect(concertTickets(p, b).map((s) => s.price)).toEqual(concertBrute(p, b));
		}
		expect(concertTickets(TICKETS, BUDGETS).map((s) => s.price)).toEqual([3, 8, -1]);
		expect(concertTickets([5, 5, 5], [5, 5]).map((s) => s.price)).toEqual([5, 5]);
		expect(concertTickets([5, 5, 5], [5, 5], true).map((s) => s.price)).toEqual([5, -1]);
		expect(concertTickets([4, 4, 4], [4, 9, 4, 4], true).map((s) => s.price)).toEqual([4, -1, -1, -1]);
		expect(concertTickets([4, 4, 4], [4, 9, 4, 4]).map((s) => s.price)).toEqual([4, 4, 4, -1]);
	});

	it('Concert Tickets figures', () => {
		const o = overview('en');
		expect(o.answer).toBe(5);
		expect(o.ub).toBe(3);
		expect(sale('en', 0).sale).toMatchObject({ before: [3, 5, 5, 7, 8], ub: 1, sold: 0, price: 3 });
		expect(sale('en', 1).sale).toMatchObject({ before: [5, 5, 7, 8], ub: 4, sold: 3, price: 8 });
		expect(sale('en', 2).sale).toMatchObject({ before: [5, 5, 7], ub: 0, sold: -1 });
	});

	it('vector growth: amortized O(1)', () => {
		for (const n of [1, 2, 5, 100, 1000, 200000]) expect(doublingCopies(n)).toBeLessThan(2 * n);
		expect(constantGrowthCopies(200000)).toBe(19999900000);
	});

	it('deque blocks', () => {
		const d = deque('en');
		expect(d.rows).toEqual([
			['', '', 9, 8],
			[1, 2, 3, 4],
			[5, 6, '', ''],
		]);
		expect(d.frontValue).toBe(9);
		expect(d.backValue).toBe(6);
	});

	it('binary heap', () => {
		const h = heapFigures('en');
		expect(h.result).toEqual([10, 9, 8, 7, 5, 6, 4, 3]);
		expect(h.swaps).toBe(3);
		expect(h.popped).toEqual([9, 7, 8, 3, 5, 6, 4]);
		expect(heapFrom([5, 9, 2, 7])).toEqual([[5], [9, 5], [9, 5, 2], [9, 7, 2, 5]]);
		expect(heapPop([9, 7, 2, 5])).toEqual([7, 5, 2]);
		for (let seed = 1; seed <= 200; seed++) {
			const r = rng(seed);
			let heap: number[] = [];
			const all: number[] = [];
			for (let k = 0; k < 12; k++) {
				const v = r(10);
				const p = heapPush(heap, v);
				heap = p.heap;
				all.push(v);
				expect(isMaxHeap(heap)).toBe(true);
				expect(p.swaps).toBeLessThanOrEqual(Math.floor(Math.log2(heap.length)));
			}
			all.sort((x, y) => y - x);
			for (const v of all) {
				expect(heap[0]).toBe(v);
				heap = heapPop(heap);
				expect(isMaxHeap(heap)).toBe(true);
			}
		}
	});

	it('BST lower_bound walk', () => {
		const w = bstWalk('en').walk;
		expect(w.visited).toEqual([10, 15, 12]);
		expect(w.answer).toBe(12);
	});

	it('map counter and hashing', () => {
		const m = mapCounter('en');
		expect(m.before.values).toEqual([1, 5, 9]);
		expect(m.before.subs).toEqual(['×2', '×3', '×1']);
		expect(m.after.values).toEqual([1, 5, 7, 9]);
		const h = hashFigures('en');
		expect(h.longestIdentity).toBe(5);
		expect(h.longestMixed).toBe(2);
		expect(Math.floor(1e9 / 200003)).toBe(4999);
	});

	it('bitset, bounds, nth_element, next_permutation', () => {
		const b = bitset('en');
		expect(b.values).toEqual([0, 1, 0, 0, 1, 1, 0, 1]);
		expect(b.count).toBe(4);
		expect(1e6 / 8 / 1000).toBe(125);
		expect(1e6 / 64).toBe(15625);
		const s = boundsStrip('en');
		expect([s.lb, s.ub, s.ub - s.lb]).toEqual([1, 4, 3]);
		expect([lowerBound(s.values, 5), upperBound(s.values, 5)]).toEqual([4, 4]);
		expect(lowerBound(s.values, 4)).toBe(4);
		const n = nthFigures('en');
		expect(n.sorted).toEqual([1, 2, 3, 4, 7, 8, 9]);
		expect(n.result[3]).toBe(4);
		for (let seed = 1; seed <= 200; seed++) {
			const r = rng(seed);
			const a = Array.from({ length: 1 + r(9) }, () => r(6));
			const k = r(a.length);
			const out = nthElement(a, k);
			const sorted = [...a].sort((x, y) => x - y);
			expect(out[k]).toBe(sorted[k]);
			expect(out.slice(0, k).every((v) => v <= out[k])).toBe(true);
			expect(out.slice(k + 1).every((v) => v >= out[k])).toBe(true);
			expect([...out].sort((x, y) => x - y)).toEqual(sorted);
		}
		expect(allPermutations([1, 2, 3]).map((p) => p.join(''))).toEqual(['123', '132', '213', '231', '312', '321']);
	});

	it('Room Allocation: greedy count equals the most people present on one day', () => {
		const r = roomAllocation(STAYS);
		expect(r.rooms).toBe(2);
		expect(r.room).toEqual([1, 2, 1]);
		expect(roomRows('en').rows.map((x) => x.action)).toEqual(['open room 1', 'open room 2', 'reuse room 1']);
		for (let seed = 1; seed <= 300; seed++) {
			const g = rng(seed);
			const stays = Array.from({ length: 1 + g(8) }, (): [number, number] => {
				const a = 1 + g(8);
				return [a, a + g(4)];
			});
			const res = roomAllocation(stays);
			expect(res.rooms).toBe(maxPresent(stays));
			// no two overlapping stays share a room
			stays.forEach((p, i) =>
				stays.forEach((q, j) => {
					if (i < j && res.room[i] === res.room[j]) expect(p[1] < q[0] || q[1] < p[0]).toBe(true);
				}),
			);
		}
	});

	it('numbers of the limits and mistakes', () => {
		expect(2e5 * 2e5).toBe(4e10);
		expect(Math.round(2e5 * Math.log2(2e5) / 1e5) / 10).toBe(3.5);
		expect((2e5 * 2e5) / 2).toBe(2e10);
		expect(3 * 1e9).toBe(3000000000);
		expect(2n ** 64n - 1n).toBe(18446744073709551615n);
		expect(2 * Math.log2(2e5 + 1)).toBeLessThan(36);
	});
});

describe('memory at the real limits (How Far It Scales)', () => {
	const LIMIT = 256 * 1024 * 1024; // 256 MB memory limit, in bytes
	it('bytes printed on the page', () => {
		const node = 32 + 8; // libstdc++ _Rb_tree_node_base (colour + 3 pointers) + int padded to 8
		const block = Math.ceil((node + 8) / 16) * 16; // glibc malloc: 8-byte header, 16-byte granularity
		expect(node).toBe(40);
		expect(block).toBe(48);
		expect(2e5 * block).toBe(9_600_000); // Concert Tickets multiset: 9.6 MB
		expect(2e5 * 4).toBe(800_000); // sorted vector<int>: 0.8 MB
		expect(1e7 * block).toBe(480_000_000); // 1e7 set elements: about 480 MB > 256 MB
		expect(1e7 * block > LIMIT).toBe(true);
	});
});

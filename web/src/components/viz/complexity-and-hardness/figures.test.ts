import { describe, expect, test } from 'vitest';
import { countTable, dpFrame, fmtWork, mitmFrame, numbers, routeTable, sortedSums, SAMPLE } from './figures';

describe('complexity-and-hardness figures', () => {
	test('overview: work of each route on the four problems, as printed', () => {
		const { state } = routeTable('en');
		expect(state.cells).toEqual([
			['4.4e13', '10^304', '2.1e7', '10^32'],
			['4.2e7', '10^153', '2.0e4', '1.1e17'],
			['4.0e10', '1.0e8', '2.0e11', '1.0e7'],
		]);
		// Exactly one route fits for MITM, Book Shop and Money Sums; two for Apple Division.
		const fits = [0, 1, 2, 3].map((c) => [0, 1, 2].filter((r) => state.marks![`${r},${c}`] === 'done'));
		expect(fits).toEqual([[1], [2], [0, 1], [2]]);
		expect(routeTable('vi').state.cells).toEqual(state.cells);
	});

	test('fmtWork rounding', () => {
		expect(fmtWork(Math.log10(1e8))).toBe('1.0e8');
		expect(fmtWork(Math.log10(9.99e7))).toBe('1e8');
		expect(fmtWork(25.7)).toBe('10^25');
	});

	test('worked example: counting DP on the sample', () => {
		const rows = countTable(SAMPLE.t, SAMPLE.x);
		expect(rows).toEqual([
			[1, 0, 0, 0, 0, 0],
			[1, 1, 0, 0, 0, 0],
			[1, 1, 1, 1, 0, 0],
			[1, 1, 1, 2, 1, 1],
			[1, 1, 2, 3, 2, 3],
		]);
		const f2 = dpFrame('en', 2);
		expect(f2.state.cells[3].every((c) => c === null)).toBe(true);
		expect(f2.state.reads!.map((r) => r.at)).toEqual([
			[1, 5],
			[1, 3],
		]);
		const last = dpFrame('en', 4);
		expect(last.answer).toBe(3);
		expect(last.state.path).toEqual([[4, 5]]);
	});

	test('worked example: meet in the middle on the sample', () => {
		const m = mitmFrame('en');
		expect(m.L).toEqual([0, 1, 2, 3]);
		expect(m.R).toEqual([0, 2, 3, 5]);
		expect(m.pairs).toEqual([
			[0, 5],
			[2, 3],
			[3, 2],
		]);
		// The left sum 1 needs 4, which is not on the right.
		expect(m.state.marks!['0,1']).toBeUndefined();
	});

	test('brute force agrees with both routes on random inputs', () => {
		let seed = 12345;
		const rnd = (k: number) => {
			seed = (seed * 1103515245 + 12345) % 2147483648;
			return seed % k;
		};
		for (let it = 0; it < 300; it++) {
			const n = 1 + rnd(8);
			const t = Array.from({ length: n }, () => 1 + rnd(6));
			const x = 1 + rnd(15);
			let brute = 0;
			for (let m = 0; m < 1 << n; m++) {
				let s = 0;
				for (let i = 0; i < n; i++) if (m & (1 << i)) s += t[i];
				if (s === x) brute++;
			}
			expect(countTable(t, x)[n][x]).toBe(brute);
			const mid = Math.floor(n / 2);
			const L = sortedSums(t.slice(0, mid));
			const R = sortedSums(t.slice(mid));
			let pairs = 0;
			for (const a of L) for (const b of R) if (a + b === x) pairs++;
			expect(pairs).toBe(brute);
		}
	});

	test('numbers in the prose', () => {
		const n = numbers();
		expect(n.bookShopDp).toBe(1e8);
		expect(n.mitmAll).toBe(1099511627776);
		expect(n.mitmHalf).toBe(1048576);
		expect(n.mitmBytes).toBe(8388608);
		expect(n.mitmDpCells).toBe(4e10);
		expect(Math.ceil(n.bitsW)).toBe(30);
		expect(n.appleDiv).toBe(20971520);
		expect(n.moneySums).toBe(1e7);
		expect(n.moneySumsWords).toBe(156250);
	});
});

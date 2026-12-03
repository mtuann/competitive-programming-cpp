import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { collect } from '../kit/types';
import { CE, CODE, EXAMPLE, L, SAMPLE, brute, dropLast, hamiltonSteps, hamiltonian, limits, messages, parseFlights, type Flights } from './bitmask';
import { exampleSteps, figureSteps, overview } from './figures';

const rng = (seed: number) => () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31), seed);

describe('bitmask dp model', () => {
	it('code lines come from the real template', () => {
		for (const [k, v] of Object.entries(L)) expect(v, k).toBeGreaterThan(0);
		expect(CODE).toContain('vector<vector<int>> hamiltonian_paths');
	});

	it('matches brute force on random flight lists', () => {
		const r = rng(11);
		for (let it = 0; it < 300; it++) {
			const n = 2 + (r() % 6);
			const edges: [number, number][] = [];
			const m = 1 + (r() % (n * n));
			for (let i = 0; i < m; i++) edges.push([1 + (r() % n), 1 + (r() % n)]);
			const f: Flights = { n, edges };
			const want = brute(f);
			expect(hamiltonian(f)[(1 << n) - 1][n - 1], JSON.stringify(f)).toBe(want);
			if (n <= 4) expect(collect(hamiltonSteps(f)).at(-1)!.vars!.answer).toBe(want);
		}
	});

	it('numbers printed on the page', () => {
		const dp = hamiltonian(EXAMPLE);
		expect(dp[15]).toEqual([0, 1, 2, 3]);
		expect(dp[0b0011][1]).toBe(2);
		expect(dp[0b0111]).toEqual([0, 1, 2, 0]);
		expect(hamiltonian(SAMPLE)[15][3]).toBe(2);
		expect(hamiltonian(CE)[7][2]).toBe(0);
		expect(dropLast(CE)).toBe(2);
		const lim = limits();
		expect(lim.states).toBe(20_971_520);
		expect(lim.transitions).toBe(419_430_400);
		expect(lim.intBytes).toBe(83_886_080);
		expect(lim.llBytes).toBe(167_772_160);
		expect(lim.halfIntBytes).toBe(41_943_040);
		expect(lim.orders).toBe(6_402_373_705_728_000n); // 18!
		expect(2 ** 20).toBe(1_048_576);
		// the scaling table: (n-2)!, 2^n n^2, int table bytes
		const table = [10, 15, 18, 20, 22, 25].map((n) => [limits(n).orders, 2 ** n * n * n, limits(n).intBytes]);
		expect(table).toEqual([
			[40_320n, 102_400, 40_960],
			[6_227_020_800n, 7_372_800, 1_966_080],
			[20_922_789_888_000n, 84_934_656, 18_874_368],
			[6_402_373_705_728_000n, 419_430_400, 83_886_080],
			[2_432_902_008_176_640_000n, 2_030_043_136, 369_098_752],
			[25_852_016_738_884_976_640_000n, 20_971_520_000, 3_355_443_200],
		]);
		expect(2 ** 21 * 4).toBe(8_388_608); // Matching table, Elevator Rides pairs
		expect(2 ** 16 * 16 * 8).toBe(8_388_608); // TSP at n = 16
		expect(2 ** 16 * 8).toBe(524_288);
		expect(2 ** 20 * 4).toBe(4_194_304);
		expect(3 ** 16).toBe(43_046_721);
		expect(3 ** 20).toBe(3_486_784_401);
		expect(2 ** 16 * 16 ** 2).toBe(16_777_216);
	});

	it('steps of the worked example', () => {
		const s = exampleSteps();
		const F = figureSteps();
		expect(F).toMatchObject({ start: 0, first: 1, skip: 8, merge: 11, end: 22, total: 23, pushes: 12, skips: 9 });
		expect(s[F.first].args).toMatchObject({ m: '0001', nm: '0011', u: 1, c: 2, val: 2 });
		expect(s[F.skip].args).toMatchObject({ m: '0111', v: 1, cu: 3 });
		expect(s[F.merge].args).toMatchObject({ m: '0111', v: 2, nm: '1111', w: 2, val: 3 });
		expect(s[F.end].vars!.answer).toBe(3);
		expect(missingMessages(s, messages)).toEqual([]);
		expect(Object.keys(messages.en).sort()).toEqual(Object.keys(messages.vi).sort());
		expect(overview('en').state.path).toEqual([[7, 3]]);
	});

	it('parses the visualizer input', () => {
		expect(parseFlights('4', '1-2 1>2 2 3')).toEqual({ n: 4, edges: [[1, 2], [1, 2], [2, 3]] });
		expect(parseFlights('5', '1-2')).toBeNull();
		expect(parseFlights('3', '1-4')).toBeNull();
		expect(parseFlights('3', '1')).toBeNull();
	});
});

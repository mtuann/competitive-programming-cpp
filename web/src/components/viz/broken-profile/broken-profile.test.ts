import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { collect } from '../kit/types';
import {
	brokenProfile,
	bruteTilings,
	countGeneral,
	countTilings,
	EXAMPLE_COLS,
	EXAMPLE_ROWS,
	extractCode,
	MAX_LARGE,
	MAX_SMALL,
	maskBin,
	messages,
	MOD,
	profileList,
	transitions,
} from './broken-profile';
import { counterexample, overview, OVERVIEW, stepIndex, steps } from './figures';

const template = readFileSync(
	fileURLToPath(new URL('../../../../../templates/dp/broken-profile-domino-tiling.cpp', import.meta.url)),
	'utf8',
);
const code = extractCode(template);
const run = (r: number, c: number) => collect(brokenProfile(r, c, code));

/** Backtracking with blocked cells and optional 1 × 1 tiles (independent of the profile). */
function bruteGeneral(n: number, m: number, blocked: Set<string>, mono: boolean): number {
	const used = Array.from({ length: n }, (_, r) => Array.from({ length: m }, (_, c) => blocked.has(`${r},${c}`)));
	const go = (k: number): number => {
		while (k < n * m && used[Math.floor(k / m)][k % m]) k++;
		if (k === n * m) return 1;
		const r = Math.floor(k / m);
		const c = k % m;
		let t = 0;
		used[r][c] = true;
		if (mono) t += go(k + 1);
		if (c + 1 < m && !used[r][c + 1]) {
			used[r][c + 1] = true;
			t += go(k + 1);
			used[r][c + 1] = false;
		}
		if (r + 1 < n && !used[r + 1][c]) {
			used[r + 1][c] = true;
			t += go(k + 1);
			used[r + 1][c] = false;
		}
		used[r][c] = false;
		return t;
	};
	return go(0);
}

describe('broken profile model', () => {
	it('code panel lines come from the real template', () => {
		expect(() => run(EXAMPLE_ROWS, EXAMPLE_COLS)).not.toThrow();
		expect(() => run(4, 2)).not.toThrow();
		expect(code.startsWith('int count_domino_tilings')).toBe(true);
	});

	it('final answer = backtracking on every allowed board, and the model = the plain DP', () => {
		for (let r = 1; r <= MAX_LARGE; r++)
			for (let c = 1; c <= MAX_LARGE; c++) {
				if (Math.min(r, c) > MAX_SMALL) continue;
				const final = run(r, c).at(-1)!.state;
				expect(final.result, `${r}x${c}`).toBe(bruteTilings(r, c));
			}
		for (let r = 1; r <= 6; r++) for (let c = 1; c <= 6; c++) expect(countTilings(r, c)).toBe(bruteTilings(r, c));
	});

	it('page numbers: motivating problem, scale, special boards', () => {
		expect(countTilings(4, 7)).toBe(781);
		expect(countTilings(7, 4)).toBe(781);
		expect(countTilings(3, 4)).toBe(11);
		expect(countTilings(2, 3)).toBe(3);
		expect([countTilings(1, 1), countTilings(1, 2), countTilings(1, 7), countTilings(1, 8), countTilings(3, 3)]).toEqual([0, 1, 0, 1, 0]);
		expect(countTilings(8, 8)).toBe(12988816);
		expect(258584046368 % MOD).toBe(584044562);
		expect(countTilings(10, 10)).toBe(584044562);
		expect(countTilings(10, 1000)).toBe(789797918);
		expect(258584046368).toBeGreaterThan(2 ** 31);
		// generator edge cases
		expect([countTilings(2, 10), countTilings(5, 4), countTilings(6, 6), countTilings(8, 1), countTilings(5, 8)]).toEqual([89, 95, 6728, 1, 14824]);
		// 2 × m Fibonacci, 3 × m sequence
		expect(Array.from({ length: 10 }, (_, k) => countTilings(2, k + 1))).toEqual([1, 2, 3, 5, 8, 13, 21, 34, 55, 89]);
		expect([2, 4, 6, 8].map((m) => countTilings(3, m))).toEqual([3, 11, 41, 153]);
	});

	it('How Far It Scales: operation counts at n = 10, m = 1000', () => {
		const n = 10;
		const m = 1000;
		expect(n * m * 2 ** n).toBe(10240000);
		expect(3 ** n * m).toBe(59049000);
		expect(4 ** n * m).toBe(1048576000);
		expect(4 * 2 ** n * 2).toBe(8192); // two int arrays of 2^10
		// (cur, next) column pairs that are compatible: Pell numbers 2, 5, 12, 29, ..., 5741 for n = 10
		const pairs = (k: number) => {
			let cnt = 0;
			for (let cur = 0; cur < 1 << k; cur++)
				for (let nx = 0; nx < 1 << k; nx++) {
					if (cur & nx) continue;
					const free = ~(cur | nx) & ((1 << k) - 1);
					let ok = true;
					for (let r = 0; r < k; ) {
						if ((free >> r) & 1) {
							if (r + 1 < k && (free >> (r + 1)) & 1) r += 2;
							else {
								ok = false;
								break;
							}
						} else r++;
					}
					if (ok) cnt++;
				}
			return cnt;
		};
		expect([1, 2, 3, 4, 5].map(pairs)).toEqual([2, 5, 12, 29, 70]);
		expect(pairs(10)).toBe(5741);
		// (cell, profile) pairs with ways > 0 over the whole 10 × 1000 sweep
		let dp = new Map<number, number>([[0, 1]]);
		let work = 0;
		for (let j = 0; j < m; j++)
			for (let i = 0; i < n; i++) {
				const nx = new Map<number, number>();
				for (const [mask, w] of dp) {
					work++;
					for (const t of transitions(n, i, mask).targets) nx.set(t.to, ((nx.get(t.to) ?? 0) + w) % MOD);
				}
				dp = nx;
			}
		expect(work).toBe(2516154);
		expect(dp.get(0)).toBe(789797918);
	});

	it('worked example (3 × 4): every profile list and every transition printed', () => {
		const S = steps();
		const F = stepIndex(S);
		expect(S.length).toBe(47);
		for (const k of Object.values(F)) expect(k).toBeGreaterThanOrEqual(0);
		const swaps = S.filter((s) => s.msg.startsWith('swap')).map((s) => profileList(s.state.dp, 3));
		expect(swaps.slice(0, 5)).toEqual([
			'001: 1, 010: 1',
			'000: 1, 011: 1, 101: 1',
			'001: 1, 100: 1, 111: 1',
			'000: 1, 101: 1, 110: 2',
			'010: 1, 100: 3, 111: 1',
		]);
		expect(swaps.at(-1)).toBe('000: 11, 011: 4, 110: 4');
		const first = S[F.first].state;
		expect(first.targets.map((t) => [t.kind, maskBin(t.to, 3)])).toEqual([
			['H', '001'],
			['V', '010'],
		]);
		const above = S[F.fromAbove].state;
		expect(above.targets).toEqual([{ kind: 'F', to: 0 }]);
		const blocked = S[F.blocked].state;
		expect(blocked.vBlocked).toBe('covered');
		expect(blocked.targets.map((t) => maskBin(t.to, 3))).toEqual(['111']);
		const merge = S[F.merge];
		expect(merge.state.targets.map((t) => maskBin(t.to, 3))).toEqual(['100']);
		expect(merge.args?.total).toBe(3);
		expect(merge.args?.ways).toBe(2);
		const end = S[F.end];
		expect(end.state.result).toBe(11);
		expect(end.args?.stuck).toBe(8);
		// steps per cell: 2 profiles at cell (0, 0), then 3 at every other cell
		expect(S.filter((s) => s.msg === 'both' || s.msg === 'filled' || s.msg.startsWith('h')).length).toBe(33);
		// guided exercise: the largest board of the visualizer and the 2 × 3 board
		expect(run(3, 6).length).toBe(71);
		expect(run(3, 6).at(-1)!.state.result).toBe(41);
		expect(run(2, 3).at(-1)!.state.result).toBe(3);
		expect(run(3, 3).at(-1)!.state.result).toBe(0);
		expect(run(3, 3).at(-1)!.args?.stuck).toBeGreaterThan(0);
		expect(run(4, 2)[0].msg).toBe('startRotated');
	});

	it('figures: overview and counterexample numbers', () => {
		const ov = overview('en');
		expect(OVERVIEW.mask).toBe(9);
		expect(ov.caption).toContain('1001₂ = 9');
		const cx = counterexample('en');
		expect(cx.state.targets.map((t) => maskBin(t.to, 3))).toEqual(['111', '101']);
	});

	it('common mistakes and the counterexample: wrong answers on tiny tests', () => {
		// dropping the check on bit i+1 (overlap): 12 instead of 11 on 3 × 4; 2 × m boards never notice it
		expect(countTilings(3, 4, { checkBelow: false })).toBe(12);
		expect(countTilings(4, 7, { checkBelow: false })).toBe(1414);
		for (let m = 1; m <= 8; m++) expect(countTilings(2, m, { checkBelow: false })).toBe(countTilings(2, m));
		// summing every final profile instead of dp[0]
		expect(countTilings(1, 1, { sumAll: true })).toBe(1);
		expect(countTilings(3, 4, { sumAll: true })).toBe(19);
		// setting bit i instead of bit i+1 for the vertical domino
		expect(countTilings(2, 3, { wrongBit: true })).toBe(0);
		expect(countTilings(2, 2, { wrongBit: true })).toBe(2);
		expect(countTilings(2, 10, { wrongBit: true })).toBe(32);
	});

	it('Going Deeper variants: obstacles and 1 × 1 tiles agree with backtracking', () => {
		const centre = new Set(['1,1']);
		expect(countGeneral(3, 3, { blocked: centre })).toBe(2);
		expect(bruteGeneral(3, 3, centre, false)).toBe(2);
		expect(countGeneral(3, 3, { blocked: new Set(['0,0']) })).toBe(4);
		expect(countGeneral(2, 2, { mono: true })).toBe(7);
		expect(countGeneral(2, 3, { mono: true })).toBe(22);
		let seed = 7;
		const rnd = (k: number) => ((seed = (seed * 1103515245 + 12345) % 2147483648), seed % k);
		for (let t = 0; t < 200; t++) {
			const n = 1 + rnd(4);
			const m = 1 + rnd(5);
			const blocked = new Set<string>();
			for (let r = 0; r < n; r++) for (let c = 0; c < m; c++) if (rnd(4) === 0) blocked.add(`${r},${c}`);
			const mono = rnd(2) === 1;
			expect(countGeneral(n, m, { blocked, mono })).toBe(bruteGeneral(n, m, blocked, mono));
		}
	});

	it('exact counts, scale table, plug states, check-yourself numbers', () => {
		const exact = (n: number, m: number): bigint => {
			let dp = new Map<number, bigint>([[0, 1n]]);
			for (let j = 0; j < m; j++)
				for (let i = 0; i < n; i++) {
					const nx = new Map<number, bigint>();
					for (const [mask, w] of dp) for (const t of transitions(n, i, mask).targets) nx.set(t.to, (nx.get(t.to) ?? 0n) + w);
					dp = nx;
				}
			return dp.get(0) ?? 0n;
		};
		const big = exact(10, 1000).toString();
		expect(big.length).toBe(1206);
		expect(big.slice(0, 2)).toBe('97');
		expect(exact(10, 10)).toBe(258584046368n);
		expect(exact(8, 8)).toBe(12988816n);
		expect(exact(8, 10)).toBe(1031151241n);
		expect(exact(10, 11)).toBe(3852472573499n);
		expect(exact(10, 11) < 2n ** 63n).toBe(true);
		// operation table at m = 1000
		const row = (n: number) => [n * 1000 * 2 ** n, 3 ** n * 1000, 4 ** n * 1000, (8 * 2 ** n) / 1024];
		expect(row(8)).toEqual([2048000, 6561000, 65536000, 2]);
		expect(row(10)).toEqual([10240000, 59049000, 1048576000, 8]);
		expect(row(12)).toEqual([49152000, 531441000, 16777216000, 32]);
		expect(row(14)).toEqual([229376000, 4782969000, 268435456000, 128]);
		expect(12 * 1e5 * 4096).toBe(4915200000);
		// Motzkin number M_13 (balanced sequences of 13 plugs over {none, (, )}) and 4^13
		const motzkin = (len: number) => {
			let ways = new Map<number, number>([[0, 1]]);
			for (let t = 0; t < len; t++) {
				const nx = new Map<number, number>();
				for (const [d, w] of ways) for (const e of [d, d + 1, d - 1]) if (e >= 0) nx.set(e, (nx.get(e) ?? 0) + w);
				ways = nx;
			}
			return ways.get(0) ?? 0;
		};
		expect(motzkin(13)).toBe(41835);
		expect(4 ** 13).toBe(67108864);
		// parity: k + popcount(mask) is even for every live profile; reachable set before (2, 0)
		const pop = (x: number) => x.toString(2).split('1').length - 1;
		for (const [r, c] of [[3, 4], [3, 6], [2, 5], [3, 3]] as const) {
			for (const s of run(r, c)) if (s.state.phase === 'cell') expect((s.state.j * s.state.n + s.state.i + pop(s.state.mask!)) % 2).toBe(0);
		}
		const before20 = run(3, 4).filter((s) => s.state.phase === 'cell' && s.state.i === 2 && s.state.j === 0).map((s) => maskBin(s.state.mask!, 3));
		expect(before20).toEqual(['000', '011', '101']);
		// final profiles of the exercise boards
		const fin = (r: number, c: number) => profileList(run(r, c).at(-1)!.state.dp, Math.min(r, c));
		expect(fin(2, 3)).toBe('00: 3, 11: 2');
		expect(fin(3, 3)).toBe('001: 4, 100: 4, 111: 3');
		expect(run(4, 2).at(-1)!.state.result).toBe(5);
		// check yourself 1: not clearing the bit -> 1 x 2 gives 0
		const noClear = (n: number, m: number) => {
			let dp = [1, 0];
			for (let j = 0; j < m; j++) {
				const nx = [0, 0];
				for (let mask = 0; mask < 2; mask++) {
					if (!dp[mask]) continue;
					if (mask & 1) nx[mask] += dp[mask];
					else nx[mask | 1] += dp[mask];
				}
				dp = nx;
			}
			return n === 1 ? dp[0] : -1;
		};
		expect(noClear(1, 2)).toBe(0);
		expect(countTilings(1, 2)).toBe(1);
	});

	it('every step message exists in both languages', () => {
		const all = [run(3, 4), run(4, 2), run(3, 3), run(2, 2), run(1, 2), run(1, 1), run(3, 6)].flat();
		expect(missingMessages(all, messages)).toEqual([]);
		expect(Object.keys(messages.vi).sort()).toEqual(Object.keys(messages.en).sort());
	});
});

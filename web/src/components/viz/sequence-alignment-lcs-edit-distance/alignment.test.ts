import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { seeded, randInt } from '../kit/stepper/rng';
import {
	CODE,
	EXAMPLE,
	LCS_EXAMPLE,
	LINES,
	bitWords,
	bruteEdit,
	bruteLcs,
	cells,
	delannoy,
	editSteps,
	editTable,
	editWalk,
	hirschberg,
	isSubseq,
	lcsBits,
	lcsTable,
	lcsWalk,
	messages,
	opText,
	parseInput,
	tableBytes,
	twoRowBytes,
} from './alignment';
import { HIRSCHBERG, hirschbergFigure, lcsFigure, stepIndex, steps } from './figures';

const word = (r: () => number, n: number, k: number) => Array.from({ length: n }, () => 'ABCD'[randInt(r, 0, k - 1)]).join('');

describe('edit distance model', () => {
	it('matches the BFS brute force and the walk back is a valid script', () => {
		const r = seeded(7);
		for (let it = 0; it < 300; it++) {
			const k = randInt(r, 1, 3);
			const a = word(r, randInt(r, 0, 5), k);
			const b = word(r, randInt(r, 0, 5), k);
			const dp = editTable(a, b);
			expect(dp[a.length][b.length]).toBe(bruteEdit(a, b));
			const ops = editWalk(a, b, dp);
			// replay: keep/replace consume a letter of a and emit one of b; delete consumes; insert emits
			let ia = 0;
			let out = '';
			for (const op of ops) {
				if (op.kind === 'keep' || op.kind === 'replace') (expect(a[ia]).toBe(op.ca), (out += op.cb), ia++);
				else if (op.kind === 'delete') (expect(a[ia]).toBe(op.ca), ia++);
				else out += op.cb;
			}
			expect(ia).toBe(a.length);
			expect(out).toBe(b);
			expect(ops.filter((o) => o.kind !== 'keep').length).toBe(dp[a.length][b.length]);
		}
	});

	it('worked example numbers (LOVE -> MOVIE)', () => {
		const dp = editTable(EXAMPLE.a, EXAMPLE.b);
		expect(dp).toEqual([
			[0, 1, 2, 3, 4, 5],
			[1, 1, 2, 3, 4, 5],
			[2, 2, 1, 2, 3, 4],
			[3, 3, 2, 1, 2, 3],
			[4, 4, 3, 2, 2, 2],
		]);
		const paid = editWalk(EXAMPLE.a, EXAMPLE.b).filter((o) => o.kind !== 'keep');
		expect(paid.map((o) => opText(o, 'en'))).toEqual(['replace L by M', 'insert I']);
		// cell (3, 4): replace 3, delete 4, insert 2
		expect([dp[2][3] + 1, dp[2][4] + 1, dp[3][3] + 1]).toEqual([3, 4, 2]);
		// cell (4, 5): keep 2, delete 4, insert 3
		expect([dp[3][4], dp[3][5] + 1, dp[4][4] + 1]).toEqual([2, 4, 3]);
		// Common mistakes: forgetting the base column (two-row version) gives 3 instead of 4 on ABCD / DCBA.
		expect(editTable('ABCD', 'DCBA')[4][4]).toBe(4);
		expect(editTable('AB', 'ABAB')[2][4]).toBe(2);
		expect(editTable('ABCDE', 'BCDEA')[5][5]).toBe(2);
	});

	it('the buggy two-row version without cur[0] = i (mistake 1)', () => {
		const bug = (a: string, b: string) => {
			let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
			let cur = Array<number>(b.length + 1).fill(0);
			for (let i = 1; i <= a.length; i++) {
				for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j - 1] + (a[i - 1] !== b[j - 1] ? 1 : 0), prev[j] + 1, cur[j - 1] + 1);
				[prev, cur] = [cur, prev];
			}
			return prev[b.length];
		};
		expect(bug('LOVE', 'MOVIE')).toBe(2); // the sample still passes
		expect(bug('ABCD', 'DCBA')).toBe(3); // edge case 6 catches it (expected 4)
	});

	it('steps: messages, code lines, step figures, size', () => {
		for (const lang of ['en', 'vi'] as const) {
			const S = steps(lang);
			expect(missingMessages(S, messages)).toEqual([]);
			expect(S.length).toBeGreaterThanOrEqual(8);
			expect(S.length).toBeLessThanOrEqual(80);
			const F = stepIndex(S);
			for (const v of Object.values(F)) expect(v).toBeGreaterThanOrEqual(0);
			expect(S[F.c11].args).toMatchObject({ d: 1, u: 2, l: 2, v: 1 });
			expect(S[F.c22].args).toMatchObject({ d: 1, u: 3, l: 3, v: 1 });
			expect(S[F.c34].args).toMatchObject({ d: 3, u: 4, l: 2, v: 2 });
			expect(S[F.c45].args).toMatchObject({ d: 2, u: 4, l: 3, v: 2 });
		}
		expect(steps('en').length).toBe(28);
		expect(steps('en').at(-1)!.args).toEqual({ ops: 'replace L by M, insert I' });
		expect(Object.values(LINES).every((l) => l >= 1)).toBe(true);
		expect(CODE).toContain('edit_script');
		for (const it of collect(editSteps('A', 'B'))) expect(it.line).toBeGreaterThan(0);
	});

	it('numbers of the guided exercise, check yourself and common mistakes', () => {
		const paid = (a: string, b: string) => editWalk(a, b).filter((o) => o.kind !== 'keep').map((o) => opText(o, 'en'));
		expect(editTable('ABCDE', 'BCDEA')[5][5]).toBe(2);
		expect(paid('ABCDE', 'BCDEA')).toEqual(['delete A', 'insert A']);
		expect(editTable('KITTEN', 'SITTING')[6][7]).toBe(3);
		expect(paid('KITTEN', 'SITTING')).toEqual(['replace K by S', 'replace E by I', 'insert G']);
		expect(paid('AB', 'BA')).toEqual(['replace A by B', 'replace B by A']);
		expect(editTable('SUNDAY', 'SATURDAY')[6][8]).toBe(3);
		// Hamming distance of the counterexample
		expect([...'ABCDE'].filter((c, i) => c !== 'BCDEA'[i]).length).toBe(5);
		// mistake 2: comparing a[i] with b[j] (prefix length used as an index)
		const shifted = (a: string, b: string) => {
			const n = a.length;
			const m = b.length;
			const dp = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
			for (let i = 1; i <= n; i++)
				for (let j = 1; j <= m; j++) dp[i][j] = Math.min(dp[i - 1][j - 1] + ((a[i] ?? '') !== (b[j] ?? '') ? 1 : 0), dp[i - 1][j] + 1, dp[i][j - 1] + 1);
			return dp[n][m];
		};
		expect(shifted('LOVE', 'MOVIE')).toBe(1);
		expect(shifted('A', 'B')).toBe(0);
		// mistake 5: returning cur[m] after the last swap = dp[n - 1][m]
		expect(editTable('LOVE', 'MOVIE')[3][5]).toBe(3);
		// mistake 4: walking back on dp values instead of letters
		const a = 'dbbadacd';
		const b = 'c';
		const dp = lcsTable(a, b);
		expect(dp[8][1] === dp[7][0] + 1 && a[7] !== b[0]).toBe(true);
		// greedy LCS (match the next occurrence) on XAB / ABX gets 1, the LCS is 2
		expect(lcsTable('XAB', 'ABX')[3][3]).toBe(2);
		expect(tableBytes(20_000, 20_000)).toBe(1_600_160_004);
		expect([tableBytes(10, 10), twoRowBytes(10), tableBytes(20, 20), twoRowBytes(20), twoRowBytes(20_000)]).toEqual([484, 88, 1764, 168, 160_008]);
		expect(4 * 201 ** 3).toBe(32_482_404);
		expect(2 * 5001 ** 2).toBe(50_020_002);
		// identities: indel distance and shortest common supersequence on the LCS example
		expect(6 + 5 - 2 * 3).toBe(5);
		// fewest insertions to make edbabcd a palindrome = n - LCS(s, reverse s) = 2 (VNOI Wiki example)
		expect(7 - lcsTable('edbabcd', 'dcbabde')[7][7]).toBe(2);
	});

	it('parses visualizer input', () => {
		expect(parseInput('love movie')).toEqual({ a: 'LOVE', b: 'MOVIE' });
		expect(parseInput('ABCDEFGH A')).toBeNull();
		expect(parseInput('A1 B')).toBeNull();
		expect(parseInput('ONE')).toBeNull();
	});
});

describe('LCS model, Hirschberg, bit-parallel', () => {
	it('LCS table and walk back vs brute force', () => {
		const r = seeded(11);
		for (let it = 0; it < 300; it++) {
			const k = randInt(r, 1, 4);
			const a = word(r, randInt(r, 0, 8), k);
			const b = word(r, randInt(r, 0, 8), k);
			const L = bruteLcs(a, b);
			const { s } = lcsWalk(a, b);
			expect(lcsTable(a, b)[a.length][b.length]).toBe(L);
			expect(s.length).toBe(L);
			expect(isSubseq(s, a) && isSubseq(s, b)).toBe(true);
			const h = hirschberg(a, b);
			expect(h.length).toBe(L);
			expect(isSubseq(h, a) && isSubseq(h, b)).toBe(true);
			expect(lcsBits(a, b)).toBe(L);
			// identities of the page: insert/delete-only distance and shortest common supersequence
			expect(a.length + b.length - 2 * L).toBeGreaterThanOrEqual(editTable(a, b)[a.length][b.length]);
		}
	});

	it('figure numbers', () => {
		const f = lcsFigure('en');
		expect(f.lcs).toBe('BCB');
		expect(lcsTable(LCS_EXAMPLE.a, LCS_EXAMPLE.b)[6][5]).toBe(3);
		const h = hirschbergFigure('en');
		expect([h.mid, h.k, h.best]).toEqual([3, 3, 4]);
		expect(h.state.cells).toEqual([
			[0, 1, 1, 2, 2, 2, 2, 2],
			[2, 2, 2, 2, 1, 1, 1, 0],
			[2, 3, 3, 4, 3, 3, 3, 2],
		]);
		expect(hirschberg(HIRSCHBERG.a, HIRSCHBERG.b)).toBe('MJAU');
		expect(f.caption).not.toContain('undefined');
		expect(hirschbergFigure('vi').caption).not.toContain('undefined');
	});

	it('How Far It Scales numbers', () => {
		expect(tableBytes(1000, 1000)).toBe(4_008_004);
		expect(tableBytes(3000, 3000)).toBe(36_024_004);
		expect(tableBytes(5000, 5000)).toBe(100_040_004);
		expect(tableBytes(10_000, 10_000)).toBe(400_080_004);
		expect(tableBytes(100_000, 100_000)).toBe(40_000_800_004);
		expect(twoRowBytes(5000)).toBe(40_008);
		expect(twoRowBytes(100_000)).toBe(800_008);
		expect(cells(5000, 5000)).toBe(25_000_000);
		expect(cells(20_000, 20_000)).toBe(400_000_000);
		expect(cells(100_000, 100_000)).toBe(10_000_000_000);
		expect(bitWords(100_000, 100_000)).toBe(156_300_000);
		expect(bitWords(5000, 5000)).toBe(395_000);
		// brute force: number of alignments of two strings of length 5 and 10 (Delannoy numbers)
		expect(delannoy(4, 5)).toBe(681n);
		expect(delannoy(10, 10)).toBe(8_097_453n);
		expect(delannoy(20, 20)).toBe(260_543_813_797_441n);
		// Hirschberg recursion depth for n = 5000 and n = 100000: ceil(log2 n)
		expect(Math.ceil(Math.log2(5000))).toBe(13);
		expect(Math.ceil(Math.log2(100_000))).toBe(17);
	});
});

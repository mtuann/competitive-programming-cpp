import { describe, expect, it } from 'vitest';
import { lineOf, missingMessages } from '../kit/stepper/code';
import { collect } from '../kit/types';
import { BALLOT_CODE, EXAMPLE, ballotSteps, ballotTable, balances, bellBig, binomBig, catalanBig, derangementsBig, eulerianBig, factorialBig, isValid, messages, partitionsBig, reflect, stirling1Big, stirling2Big, wordsWith } from './seq';
import { exampleNumbers, exampleSteps, overview, reflectionFrame, scaleNumbers, stepIndex } from './figures';

/** Brute force: every word of length n over ( ), count those balanced with depth <= cap. */
function brute(n: number, cap: number): number {
	let c = 0;
	for (let mask = 0; mask < 1 << n; mask++) {
		let h = 0;
		let ok = true;
		for (let i = 0; i < n && ok; i++) {
			h += (mask >> i) & 1 ? 1 : -1;
			if (h < 0 || h > cap) ok = false;
		}
		if (ok && h === 0) c++;
	}
	return c;
}

describe('ballot table model', () => {
	it('matches enumeration for every n <= 12 and cap <= 6', () => {
		for (let n = 0; n <= 12; n++) for (let cap = 0; cap <= 6; cap++) expect(ballotTable(n, cap)[n][0]).toBe(brute(n, cap));
		for (let m = 0; m <= 8; m++) expect(ballotTable(2 * m, m)[2 * m][0]).toBe(Number(catalanBig(m)));
	});
	it('steps: messages, code lines, bounds', () => {
		for (const input of [EXAMPLE, { n: 8, maxH: 4 }, { n: 6, maxH: 1 }, { n: 7, maxH: 3 }, { n: 1, maxH: 0 }, { n: 8, maxH: 0 }]) {
			const steps = collect(ballotSteps(input));
			expect(missingMessages(steps, messages)).toEqual([]);
			expect(steps.length).toBeLessThanOrEqual(80);
			expect(steps.at(-1)!.state.cells.at(-1)!.at(-1)).toBe(ballotTable(input.n, input.maxH)[input.n][0]);
		}
		expect(Object.keys(messages.en).sort()).toEqual(Object.keys(messages.vi).sort());
		for (const needle of ['dp[0][0] = 1 % mod;', 'dp[i][h] = (open + close) % mod;', 'return dp;']) expect(lineOf(BALLOT_CODE, needle)).toBeGreaterThan(0);
		expect(collect(ballotSteps({ n: 6, maxH: 2 })).at(-1)!.msg).toBe('bounded');
		expect(collect(ballotSteps({ n: 7, maxH: 3 })).at(-1)!.msg).toBe('odd');
	});
	it('reflection is a bijection from bad words onto words with m - 1 opening brackets', () => {
		for (let m = 1; m <= 7; m++) {
			const all = wordsWith(2 * m, m);
			const bad = all.filter((w) => !isValid(w));
			const img = new Set(bad.map(reflect));
			expect(img.size).toBe(bad.length);
			expect(wordsWith(2 * m, m - 1).every((w) => img.has(w))).toBe(true);
			expect(all.length - bad.length).toBe(Number(catalanBig(m)));
		}
	});
});

describe('numbers printed on the page', () => {
	it('worked example', () => {
		const e = exampleNumbers();
		expect([e.all, e.bad, e.good, e.c63, e.c64, e.imagesDistinct]).toEqual([20, 15, 5, 20, 15, 15]);
		expect(e.imagesAreTwoOpen).toBe(true);
		expect(e.validWords).toEqual(['((()))', '(()())', '(())()', '()(())', '()()()']);
		expect(e.overviewImage).toBe('())))(');
		expect(e.reflectImages).toEqual(['))()()', '())())', '(())))']);
		expect(balances('())(()')).toEqual([1, 0, -1, 0, 1, 0]);
		expect(balances('())))(')).toEqual([1, 0, -1, -2, -3, -2]);
		expect(ballotTable(6, 2)[6][0]).toBe(e.depth2);
		const ix = stepIndex();
		const steps = exampleSteps();
		expect(ix.total).toBe(26);
		expect(steps[ix.col2].vars!.i).toBe(2);
		expect(steps[ix.col4].vars!.i).toBe(4);
		expect(steps[ix.final].msg).toBe('catalan');
		expect([ix.c20, ix.c31, ix.c51]).toEqual([5, 10, 18]);
		expect([steps[ix.c20].msg, steps[ix.c20].args!.close, steps[ix.c20].args!.v]).toEqual(['bottom', 1, 1]);
		expect([steps[ix.c31].args!.open, steps[ix.c31].args!.close, steps[ix.c31].args!.v]).toEqual([1, 1, 2]);
		expect([steps[ix.c51].args!.open, steps[ix.c51].args!.close, steps[ix.c51].args!.v]).toEqual([2, 3, 5]);
		expect(ballotTable(8, 4).map((r) => r[0])).toEqual([1, 0, 1, 0, 2, 0, 5, 0, 14]);
		expect(ballotTable(6, 1)[6][0]).toBe(1);
		// column values after the worked example (h = 0..3)
		const dp = ballotTable(6, 3);
		expect(dp.map((col) => col.slice(0, 4))).toEqual([
			[1, 0, 0, 0],
			[0, 1, 0, 0],
			[1, 0, 1, 0],
			[0, 2, 0, 1],
			[2, 0, 3, 0],
			[0, 5, 0, 3],
			[5, 0, 8, 0],
		]);
		expect(overview('en').rows.length).toBe(6);
		expect(reflectionFrame('vi').rows.length).toBe(3);
	});
	it('limits: overflow boundaries and memory', () => {
		const s = scaleNumbers();
		expect(s.lastCat).toBe(35);
		expect(s.catValue).toBe('3116285494907301262');
		expect(s.lastBell).toBe(25);
		expect(s.bellValue).toBe('4638590332229999353');
		expect(s.lastS2Row).toBe(25);
		expect(s.lastS1Row).toBe(20);
		expect(s.lastEulerRow).toBe(20);
		expect(s.lastD).toBe(20);
		expect(s.dValue).toBe('895014631192902121');
		expect(s.lastP).toBe(405);
		expect(s.lastFact).toBe(20);
		expect(s.factBytes1e6).toBe(16_000_016);
		expect(s.dpFullBytes1e6).toBe(4_000_020_000_016);
		expect(s.dpRollingBytes1e6).toBe(8_000_032);
		expect(s.bruteOps1e6).toBe(5e11);
		expect(s.s2SquareInt).toBe(100_040_004);
		expect(s.s2SquareLL).toBe(200_080_008);
		expect(s.s2JaggedInt).toBe(50_030_004);
		expect(s.s2JaggedLL).toBe(100_060_008);
		expect(s.s2Row).toBe(40_008);
		expect(s.pentagonalTerms5e5).toBe(1154);
	});
	it('first values of every sequence', () => {
		const n = (xs: bigint[]) => xs.map(Number);
		expect(Array.from({ length: 11 }, (_, m) => Number(catalanBig(m)))).toEqual([1, 1, 2, 5, 14, 42, 132, 429, 1430, 4862, 16796]);
		expect(n(bellBig(10))).toEqual([1, 1, 2, 5, 15, 52, 203, 877, 4140, 21147, 115975]);
		expect(n(derangementsBig(10))).toEqual([1, 0, 1, 2, 9, 44, 265, 1854, 14833, 133496, 1334961]);
		expect(n(partitionsBig(10))).toEqual([1, 1, 2, 3, 5, 7, 11, 15, 22, 30, 42]);
		expect(partitionsBig(100)[100]).toBe(190569292n);
		expect(n(stirling2Big(5)[5]).slice(0, 6)).toEqual([0, 1, 15, 25, 10, 1]);
		expect(n(stirling1Big(5)[5]).slice(0, 6)).toEqual([0, 24, 50, 35, 10, 1]);
		expect(n(eulerianBig(4)[4]).slice(0, 4)).toEqual([1, 11, 11, 1]);
		expect(factorialBig(20)[20]).toBe(2432902008176640000n);
		expect(partitionsBig(405)[405]).toBe(BigInt(scaleNumbers().pValue));
	});
	it('rows, identities and the counterexamples printed in the variants', () => {
		const n = (xs: bigint[]) => xs.map(Number);
		const S2 = stirling2Big(6).map((r, i) => n(r).slice(0, i + 1));
		expect(S2.slice(0, 6)).toEqual([[1], [0, 1], [0, 1, 1], [0, 1, 3, 1], [0, 1, 7, 6, 1], [0, 1, 15, 25, 10, 1]]);
		const c = stirling1Big(6).map((r, i) => n(r).slice(0, i + 1));
		expect(c.slice(1, 6)).toEqual([[0, 1], [0, 1, 1], [0, 2, 3, 1], [0, 6, 11, 6, 1], [0, 24, 50, 35, 10, 1]]);
		const E = eulerianBig(6).map((r, i) => n(r).slice(0, Math.max(1, i)));
		expect(E.slice(1, 6)).toEqual([[1], [1, 1], [1, 4, 1], [1, 11, 11, 1], [1, 26, 66, 26, 1]]);
		// row sums: Bell and n!
		for (let k = 0; k <= 6; k++) {
			expect(stirling2Big(6)[k].reduce((a, b) => a + b, 0n)).toBe(bellBig(6)[k]);
			expect(stirling1Big(6)[k].reduce((a, b) => a + b, 0n)).toBe(factorialBig(6)[k]);
			if (k >= 1) expect(eulerianBig(6)[k].reduce((a, b) => a + b, 0n)).toBe(factorialBig(6)[k]);
		}
		// Bell triangle rows
		const rows: bigint[][] = [[1n]];
		for (let i = 1; i <= 4; i++) {
			const r = [rows[i - 1].at(-1)!];
			for (const x of rows[i - 1]) r.push(r.at(-1)! + x);
			rows.push(r);
		}
		expect(rows.map(n)).toEqual([[1], [1, 2], [2, 3, 5], [5, 7, 10, 15], [15, 20, 27, 37, 52]]);
		// Bell recurrence, Catalan convolution, the surjection formula for S2(5, 2)
		expect([0, 1, 2, 3, 4].reduce((a, k) => a + binomBig(4, k) * bellBig(4)[k], 0n)).toBe(52n);
		expect([0, 1, 2, 3].reduce((a, i) => a + catalanBig(i) * catalanBig(3 - i), 0n)).toBe(14n);
		expect((2n ** 5n - 2n) / 2n).toBe(stirling2Big(5)[5][2]);
		// pentagonal steps for p(5) and p(7)
		const P = partitionsBig(7);
		expect(P[4] + P[3] - P[0]).toBe(7n);
		expect(P[6] + P[5] - P[2] - P[0]).toBe(15n);
		// derangements: recurrence, D(4) = 3 (2 + 1), the n! / e rounding, the buggy recurrence D'(4) = 32
		const D = derangementsBig(20);
		expect(D[4]).toBe(3n * (D[3] + D[2]));
		for (let k = 1; k <= 15; k++) expect(BigInt(Math.round(Number(factorialBig(15)[k]) / Math.E))).toBe(D[k]);
		let [a, b] = [1n, 0n];
		for (let i = 2n; i <= 4n; i++) [a, b] = [b, i * (a + b)];
		expect(b).toBe(32n);
		// integer division instead of an inverse, m = 20
		const P7 = 1_000_000_007n;
		expect((binomBig(40, 20) % P7) / 21n).toBe(40_310_850n);
		expect(catalanBig(20) % P7).toBe(564_120_378n);
		expect(binomBig(32, 16) < P7 && binomBig(34, 17) > P7).toBe(true);
		// check yourself: completions of '((' to length 8, p(6), S(5, 3), D(10)
		expect(binomBig(6, 2) - binomBig(6, 5)).toBe(9n);
		expect(partitionsBig(6)[5] + partitionsBig(6)[4] - partitionsBig(6)[1]).toBe(partitionsBig(6)[6]);
		expect(partitionsBig(6)[6]).toBe(11n);
		expect(stirling2Big(5)[5][3] * 6n).toBe(150n);
		expect(derangementsBig(10)[10]).toBe(1_334_961n);
		expect(catalanBig(4)).toBe(14n);
		// bounded depth in the visualizer
		expect(ballotTable(8, 1)[8][0]).toBe(1);
		// odd n without the check prints C_((n-1)/2)
		expect([Number(catalanBig(0)), Number(catalanBig(3))]).toEqual([1, 5]);
	});
});

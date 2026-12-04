import { describe, expect, it } from 'vitest';
import {
	COMPLEXITIES,
	LADDER,
	arcPoint,
	estimate,
	formatLog10,
	formatN,
	gaugeFraction,
	log10Factorial,
	log10Ops,
	parseComplexity,
	prettyComplexity,
	zoneOf,
} from './will-it-pass';

const close = (a: number, b: number, eps = 1e-9) => expect(Math.abs(a - b)).toBeLessThan(eps);

describe('parseComplexity', () => {
	it('accepts every listed id and common spellings', () => {
		for (const c of COMPLEXITIES) expect(parseComplexity(c)).toBe(c);
		expect(parseComplexity('N LOG N')).toBe('n log n');
		expect(parseComplexity('O(n^2)')).toBe('n^2');
		expect(parseComplexity('n²')).toBe('n^2');
		expect(parseComplexity('n√n')).toBe('n sqrt n');
		expect(parseComplexity('nlog^2n')).toBe('n log^2 n');
		expect(parseComplexity('n * 2^n')).toBe('n 2^n');
	});
	it('rejects unknown ids', () => {
		expect(() => parseComplexity('n^4')).toThrow(/unknown complexity/);
	});
});

describe('log10Ops', () => {
	it('matches direct computation', () => {
		close(log10Ops('n', 2e5), Math.log10(2e5));
		close(log10Ops('n log n', 1 << 20), Math.log10((1 << 20) * 20));
		close(log10Ops('n^2', 5000), Math.log10(25e6));
		close(log10Ops('n sqrt n', 1e4), 6);
		close(log10Ops('n log^2 n', 1024), Math.log10(1024 * 100));
		close(log10Ops('2^n', 20), Math.log10(1 << 20));
		close(log10Ops('n 2^n', 20), Math.log10(20 * (1 << 20)));
		close(log10Ops('n^3', 500), Math.log10(1.25e8));
		close(log10Ops('n!', 10), Math.log10(3628800));
		close(log10Ops('1', 1e18), 0);
	});
	it('does not overflow for huge exponentials', () => {
		expect(log10Ops('2^n', 1e5)).toBeCloseTo(1e5 * Math.log10(2), 6);
		expect(Number.isFinite(log10Ops('n!', 1e6))).toBe(true);
	});
	it('Stirling agrees with the exact sum where they meet', () => {
		let s = 0;
		for (let i = 2; i <= 2000; i++) s += Math.log10(i);
		expect(log10Factorial(2000)).toBeCloseTo(s, 6);
	});
	it('rejects n below 1', () => {
		expect(() => log10Ops('n', 0)).toThrow();
	});
});

describe('estimate and zones', () => {
	it('uses 10^8 ops per second by default', () => {
		const e = estimate({ n: 2e5, complexity: 'n log n' });
		expect(e.zone).toBe('comfortable');
		expect(e.color).toBe('green');
		close(e.log10Ratio, Math.log10(2e5 * Math.log2(2e5)) - 8);
	});
	it('classifies the four zones', () => {
		expect(zoneOf(-2)).toBe('comfortable');
		expect(zoneOf(0)).toBe('fits');
		expect(zoneOf(Math.log10(2))).toBe('fits');
		expect(zoneOf(1)).toBe('tight');
		expect(zoneOf(2)).toBe('slow');
	});
	it('a longer limit and a constant shift the ratio', () => {
		const base = estimate({ n: 1e4, complexity: 'n^2' });
		const longer = estimate({ n: 1e4, complexity: 'n^2', limit: 2 });
		const heavy = estimate({ n: 1e4, complexity: 'n^2', constant: 10 });
		close(longer.log10Ratio, base.log10Ratio - Math.log10(2));
		close(heavy.log10Ratio, base.log10Ratio + 1);
		expect(heavy.zone).toBe('tight');
	});
	it('accepts a raw op count', () => {
		const e = estimate({ ops: 4e10 });
		expect(e.zone).toBe('slow');
		expect(e.complexity).toBeNull();
	});
	it('brute force vs intended on Increasing Array (reasoning page numbers)', () => {
		// n(n-1)/2 ≈ 2·10^10 for the rescan; the scan does 2·10^5.
		expect(estimate({ n: 2e5, complexity: 'n^2', constant: 0.5 }).zone).toBe('slow');
		expect(estimate({ n: 2e5, complexity: 'n' }).zone).toBe('comfortable');
	});
	it('5000² log 5000 ≈ 3·10^8 is tight, as the reasoning page says (borderline)', () => {
		expect(estimate({ n: 5000, complexity: 'n^2 log n' }).zone).toBe('tight');
	});
	it('rejects bad input', () => {
		expect(() => estimate({ n: 10 })).toThrow();
		expect(() => estimate({ ops: -1 })).toThrow();
		expect(() => estimate({ ops: 10, limit: 0 })).toThrow();
	});
});

describe('formatting', () => {
	it('prints counts the way the pages do', () => {
		expect(formatLog10(Math.log10(3.6e6))).toBe('3.6·10⁶');
		expect(formatLog10(Math.log10(3.6e6), 'vi')).toBe('3,6·10⁶');
		expect(formatLog10(8)).toBe('10⁸');
		expect(formatLog10(Math.log10(2e10))).toBe('2·10¹⁰');
		expect(formatLog10(Math.log10(9.96e7))).toBe('10⁸');
		expect(formatLog10(Math.log10(20))).toBe('20');
		expect(formatLog10(Math.log10(1234))).toBe('1 234');
		expect(formatLog10(150.5)).toBe('10¹⁵⁰');
		expect(formatN(200000)).toBe('2·10⁵');
		expect(formatN(5000)).toBe('5000');
	});
	it('pretty complexities', () => {
		expect(prettyComplexity('n log^2 n')).toBe('O(n log² n)');
		expect(prettyComplexity('2^n')).toBe('O(2ⁿ)');
	});
});

describe('gauge geometry', () => {
	it('clamps and maps the ends of the semicircle', () => {
		expect(gaugeFraction(-99)).toBe(0);
		expect(gaugeFraction(99)).toBe(1);
		expect(gaugeFraction(0)).toBe(0.5);
		expect(arcPoint(100, 100, 50, 0)).toEqual([50, 100]);
		expect(arcPoint(100, 100, 50, 1)).toEqual([150, 100]);
		expect(arcPoint(100, 100, 50, 0.5)).toEqual([100, 50]);
	});
});

describe('complexity ladder', () => {
	it('every rung fits at its own limit and the next slower one does not', () => {
		for (const r of LADDER) {
			const fit = estimate({ n: r.n, complexity: r.complexity });
			expect(['comfortable', 'fits'], `${r.complexity} at ${r.n}`).toContain(fit.zone);
			if (r.slower) expect(estimate({ n: r.n, complexity: r.slower }).zone, `${r.slower} at ${r.n}`).toBe('slow');
		}
	});
	it('rungs go from small n to large n and from slow to fast growth', () => {
		for (let i = 1; i < LADDER.length; i++) expect(LADDER[i].n).toBeGreaterThan(LADDER[i - 1].n);
		// Each rung's "slower" is the complexity of the rung above it.
		for (let i = 1; i < LADDER.length; i++) expect(LADDER[i].slower).toBe(LADDER[i - 1].complexity);
	});
	it('thresholds match the reasoning page table', () => {
		const m = Object.fromEntries(LADDER.map((r) => [r.complexity, r.n]));
		expect(m).toMatchObject({ 'n!': 11, '2^n': 25, 'n^3': 500, 'n^2': 1e4, 'n log n': 1e6, n: 1e8 });
	});
	it('the side notes on the rungs hold: n log² n and n√n fit at 10^5, n·2^n at 20', () => {
		expect(estimate({ n: 1e5, complexity: 'n log^2 n' }).color).toBe('green');
		expect(estimate({ n: 1e5, complexity: 'n sqrt n' }).color).toBe('green');
		expect(estimate({ n: 20, complexity: 'n 2^n' }).color).toBe('green');
	});
});

import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { lineOf, missingMessages } from '../kit/stepper/code';
import { CODE, bruteAnswers, buildPhases, forestQueries, messages, parseForest, prefix, gridToText, opsToText, type Forest } from './fenwick2d';
import { exampleSteps, overviewMatrix, scaleNumbers, updateMatrix, workedSteps } from './figures';
import { legendFor, viewProps } from './view';

function rng(seed: number) {
	let s = seed >>> 0;
	return (k: number) => {
		s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
		return s % k;
	};
}

describe('2D Fenwick model', () => {
	it('answers like a brute force on random grids', () => {
		const r = rng(7);
		for (let t = 0; t < 300; t++) {
			const n = 1 + r(6);
			const rows = Array.from({ length: n }, () => Array.from({ length: n }, () => (r(2) ? '*' : '.')).join(''));
			const ops: string[] = [];
			for (let k = 0; k < 1 + r(6); k++) {
				if (r(2)) ops.push(`1 ${1 + r(n)} ${1 + r(n)}`);
				else {
					const a = [1 + r(n), 1 + r(n)].sort((p, q) => p - q);
					const b = [1 + r(n), 1 + r(n)].sort((p, q) => p - q);
					ops.push(`2 ${a[0]} ${b[0]} ${a[1]} ${b[1]}`);
				}
			}
			const f = parseForest(rows.join(' '), ops.join('; ')) as Forest;
			expect(f).not.toBeNull();
			const steps = collect(forestQueries(f));
			expect(steps[steps.length - 1].state.answers).toEqual(bruteAnswers(f));
			expect(parseForest(gridToText(f), opsToText(f.ops))).toEqual(f);
			// build() equals the definition: bit[i][j] = sum of its block
			const bit = buildPhases(f.a).full;
			for (let i = 1; i <= n; i++) for (let j = 1; j <= n; j++) {
				let s = 0;
				for (let y = i - (i & -i) + 1; y <= i; y++) for (let x = j - (j & -j) + 1; x <= j; x++) s += f.a[y][x];
				expect(bit[i][j]).toBe(s);
			}
			expect(prefix(bit, n, n)).toBe(f.a.flat().reduce((p, q) => p + q, 0));
		}
	});
	it('rejects bad input', () => {
		expect(parseForest('.* *', '')).toBeNull();
		expect(parseForest('.*. *.. ...', '2 3 3 2 2')).toBeNull();
		expect(parseForest('.. ..', '1 3 1')).toBeNull();
		expect(parseForest('.'.repeat(7) + (' ' + '.'.repeat(7)).repeat(6), '')).toBeNull();
	});
	it('messages and code lines', () => {
		const steps = exampleSteps();
		expect(missingMessages(steps, messages)).toEqual([]);
		for (const s of steps) expect(s.line).toBeGreaterThan(0);
		expect(lineOf(CODE, 'void build(')).toBeGreaterThan(0);
		expect(steps.length).toBeGreaterThanOrEqual(8);
		expect(steps.length).toBeLessThanOrEqual(80);
	});
});

describe('numbers printed on the page', () => {
	it('worked example', () => {
		const steps = exampleSteps();
		const W = workedSteps();
		expect(W.count).toBe(33);
		expect(steps[W.built].state.bit).toEqual([[0, 0, 0, 0, 0], [0, 0, 1, 0, 1], [0, 1, 2, 1, 4], [0, 1, 2, 0, 2], [0, 3, 6, 2, 10]]);
		expect(steps[W.read2].vars).toMatchObject({ r: 3, c: 4, i: 2, j: 4, s: 6 });
		expect(steps[W.term1].vars).toMatchObject({ r: 3, c: 4, s: 6 });
		expect(steps[W.answer1].args).toMatchObject({ A: 6, B: 1, C: 2, D: 0, ans: 3 });
		expect(steps[W.write4].vars).toMatchObject({ i: 4, j: 4, 'bit[i][j]': 11 });
		expect(steps[W.write4].state.used.length).toBe(3);
		expect(steps[W.answer2].args).toMatchObject({ A: 7, B: 1, C: 2, D: 0, ans: 4 });
		expect(steps[W.answer2].state.answers).toEqual([3, 4]);
		// reads per question: 2 + 1 + 2 + 1
		expect(steps.slice(3, W.answer1).filter((s) => s.msg === 'sum.read').length).toBe(6);
	});
	it('overview and update figures', () => {
		const o = overviewMatrix('en');
		expect(o.blocks).toBe(6);
		expect(o.terms).toEqual(['bit[7][6]', 'bit[7][4]', 'bit[6][6]', 'bit[6][4]', 'bit[4][6]', 'bit[4][4]']);
		expect(o.matrix.rows.flat().filter(Boolean).length).toBe(42);
		expect(o.legend[0].label).toBe('blocks of bit[7][6], bit[6][4], bit[4][6]');
		expect(updateMatrix('en').rowsPath).toEqual([3, 4, 8]);
		expect(updateMatrix('en').colsPath).toEqual([5, 6, 8]);
		expect(updateMatrix('vi').writes).toBe(9);
	});
	it('how far it scales', () => {
		const s = scaleNumbers();
		expect(s.down).toBe(9);
		expect(s.up).toBe(10);
		expect(s.queryReads).toBe(324);
		expect(s.updateWrites).toBe(100);
		expect(s.worstOps).toBe(64_800_000);
		expect(s.bruteOps).toBe(2e11);
		expect(s.addBuildOps).toBe(1e8);
		expect(s.table).toBe(8_016_008);
		expect(s.tableInt).toBe(4_008_004);
		expect(s.solutionBytes).toBe(16_080_064);
		expect(s.grid5000).toBe(200_080_008);
		expect(s.grid5000Int).toBe(100_040_004);
		expect(s.grid1e4).toBe(800_160_008);
		expect(s.mstValues).toBe(3_737_856);
		expect(s.mstValueBytes).toBe(14_951_424);
		expect(s.mstHeaders).toBe(19_200_000);
		expect(s.seg2dBytes).toBe(128_000_000);
		expect(s.seg2dIterBytes).toBe(32_000_000);
		expect(s.mstNodes).toBeLessThan(4 * s.mstN);
		expect(s.limits.map((t) => [t.side, t.down, t.fenwick, t.brute])).toEqual([
			[100, 6, 28_800_000, 2e9],
			[1000, 9, 64_800_000, 2e11],
			[5000, 12, 115_200_000, 5e12],
		]);
		expect(s.rangeAddBytes).toBe(32_064_032);
	});
	it('view marks stay within four', () => {
		for (const s of exampleSteps()) {
			const v = viewProps(s.state, 'vi');
			const used = new Set([...Object.values(v.grid.marks), ...Object.values(v.bit.marks)]);
			expect(used.size).toBeLessThanOrEqual(4);
		}
		expect(legendFor(exampleSteps().map((s) => s.state), 'en').length).toBe(4);
	});
});

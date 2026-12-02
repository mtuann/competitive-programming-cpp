import { describe, expect, it } from 'vitest';
import { bruteForce } from './difference-arrays';
import {
	arithmetic,
	bruteCheck,
	coverSample,
	diffAfterUpdates,
	EXAMPLE,
	exerciseAnswers,
	fromArray,
	grid2D,
	maxCounter,
	noStopMark,
	overview,
	rebuildRows,
	rebuildStep,
	rebuilt,
	selfCheck,
	updateSteps,
} from './figures';

/** Every number the topic page (EN and VI) prints is asserted here. */
describe('difference-arrays figures', () => {
	it('motivating sample: cover, admissible temperatures, answers 3 3 0 4', () => {
		const c = coverSample('en');
		expect(c.cover).toEqual([0, 1, 2, 2, 2, 1, 1, 2, 1, 1, 0]);
		expect(c.admissible).toEqual([92, 93, 94, 97]);
		expect(c.answers).toEqual([3, 3, 0, 4]);
	});

	it('overview: +x at l, -x at r + 1, x on a[l..r]', () => {
		const o = overview('en');
		expect(o.diffValues).toEqual([0, 0, 1, 0, 0, 0, -1, 0, 0]);
		expect(o.aValues).toEqual([0, 0, 1, 1, 1, 1, 0, 0]);
	});

	it('worked example: diff after each update, spare cell, rebuild', () => {
		const d = diffAfterUpdates(EXAMPLE.n, EXAMPLE.updates);
		expect(d[1]).toEqual([0, 2, 0, 0, -2, 0, 0]);
		expect(d[2]).toEqual([1, 2, 0, -1, -2, 0, 0]);
		expect(d[3]).toEqual([1, 2, 0, 3, -2, 0, -4]);
		expect(updateSteps('vi')).toHaveLength(3);
		expect(updateSteps('en')[0].title).toBe('diff after update 1: add 2 to a[2..4]');
		expect(rebuildRows()[0].i).toBe(1);
		expect(overview('en').diff.pointers.map((p) => p.label)).toEqual(['l = 3', 'r + 1 = 7']);
		const rows = rebuildRows();
		expect(rows.map((r) => r.after)).toEqual([1, 3, 3, 6, 4, 4]);
		expect(rows.map((r) => r.text)).toEqual(['0 + 1 = 1', '1 + 2 = 3', '3 + 0 = 3', '3 + 3 = 6', '6 − 2 = 4', '4 + 0 = 4']);
		const s = rebuildStep();
		expect([s.prev, s.d, s.value]).toEqual([3, 3, 6]);
		const b = bruteCheck('en');
		expect(b.final).toEqual([1, 3, 3, 6, 4, 4]);
		expect(b.lens).toEqual([3, 3, 3]);
		expect(b.bruteCells).toBe(9);
		expect(b.marksWritten).toBe(6);
	});

	it('counterexamples', () => {
		const c = noStopMark('en');
		expect(c.wrongValues).toEqual([0, 1, 1, 1]);
		expect(c.rightValues).toEqual([0, 1, 1, 0]);
		expect(maxCounter()).toEqual([5, 5, 3]);
		expect(c.wrong.title).toBe('only diff[l] += 1: prefix sums of the marks');
	});

	it('guided exercise answers', () => {
		const e = exerciseAnswers();
		expect(e.afterFirst).toEqual([0, 0, 5, -5, 0, 0, 0]);
		expect(e.afterSecond).toEqual([-3, 0, 5, -5, 0, 0, 3]);
		expect(e.final).toEqual([-3, -3, 2, -3, -3, -3]);
		expect(e.startDiff).toEqual([3, -1, 2, 1, -4, -1, 0]);
	});

	it('self-check and variants', () => {
		const s = selfCheck();
		expect(s.diff).toEqual([-1, 0, 4, 0, 0, -3]);
		expect(s.final).toEqual([-1, -1, 3, 3, 3]);
		expect(fromArray()).toEqual([3, -1, 2, 1, -4, 0]);
		const ap = arithmetic('en');
		expect(ap.pass1Values).toEqual([0, 0, 1, 1, 1, 1, -4]);
		expect(ap.pass2Values).toEqual([0, 0, 1, 2, 3, 4, 0]);
		expect(ap.pass2Values).toEqual(ap.expected);
		const g = grid2D('en');
		expect(g.Dvalues).toEqual([
			[0, 5, 0, -5, 0],
			[0, 0, 0, 0, 0],
			[0, -5, 0, 5, 0],
			[0, 0, 0, 0, 0],
		]);
		expect(g.Gvalues).toEqual([
			[0, 5, 5, 0],
			[0, 5, 5, 0],
			[0, 0, 0, 0],
		]);
	});

	it('2D pitfall: without the fourth corner', () => {
		expect(grid2D('en', 2, 2, 1, 1, 1, 1, 1).Gvalues).toEqual([
			[1, 0],
			[0, 0],
		]);
		expect(grid2D('en', 2, 2, 1, 1, 1, 1, 1, false).Gvalues).toEqual([
			[1, 0],
			[0, -1],
		]);
	});

	it('model rebuild equals the brute force on random inputs', () => {
		let s = 7;
		const rand = (m: number) => ((s = (s * 1103515245 + 12345) % 2 ** 31), s % m);
		for (let t = 0; t < 200; t++) {
			const n = 1 + rand(10);
			const start = Array.from({ length: n }, () => rand(21) - 10);
			const updates = Array.from({ length: rand(5) }, () => {
				const l = 1 + rand(n);
				return { l, r: l + rand(n - l + 1), x: rand(21) - 10 };
			});
			expect(rebuilt(n, updates, start)).toEqual(bruteForce(start, updates));
		}
	});
});

describe('memory at the real limits (How Far It Scales)', () => {
	it('bytes printed on the page', () => {
		const T = 200_000;
		expect(4 * (T + 2 + T + 1)).toBe(1_600_012); // Karen and Coffee: diff + good as int
		expect(8 * 1e7).toBe(80_000_000); // 1e7 long long: 80 MB
	});
});

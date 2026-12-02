import { describe, expect, it } from 'vitest';
import { counterFigure, counterRows, ferris, gaps, maxExaminedTrap, overview, scan, tasks, workedInput, workedStep } from './figures';
import { bruteForce, greedyCount, PRESETS, toMovies } from './sorting';

describe('sorting figures (the numbers printed on the page)', () => {
	it('overview: CSES sample 3 5 / 4 9 / 5 8 answers 2', () => {
		const ov = overview('en');
		expect(ov.answer).toBe(2);
		expect(ov.gantt.rowHeaders).toEqual(['A [3,5)', 'C [5,8)', 'B [4,9)']);
		expect(ov.gantt.colHeaders).toEqual([3, 4, 5, 6, 7, 8]);
	});

	it('worked example: sorted order, scan table, step figures', () => {
		const rows = scan();
		expect(rows.map((r) => r.movie.name).join('')).toBe('BCDAEF');
		expect(rows.map((r) => r.taken)).toEqual([true, false, true, false, true, false]);
		expect(rows.map((r) => r.answer)).toEqual([1, 1, 2, 2, 3, 3]);
		expect(rows.map((r) => r.lastAfter)).toEqual([4, 4, 7, 7, 10, 10]);
		expect(rows.map((r) => r.lastBefore)).toEqual([0, 4, 4, 7, 7, 10]);
		// "a brute force over all 2^6 = 64 subsets confirms that 4 is impossible"
		expect(bruteForce(toMovies([...PRESETS.example])).best).toBe(3);
		// "Earliest start first would take A and then F: only 2"
		expect(scan(PRESETS.example, 'start').filter((r) => r.taken).map((r) => r.movie.name)).toEqual(['A', 'F']);
		expect(workedInput('en').colHeaders).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
		expect(workedStep('en', 1).marks['1,2']).toBe('active'); // C [3,6) at t = 3
		expect(workedStep('en', 3).marks['3,0']).toBe('active'); // A [1,8) at t = 1
		expect(workedStep('vi', 6).title).toBe('kết thúc: đáp án 3');
		expect(workedStep('en', 0).title).toBe('sorted by end time');
	});

	it('counterexample table', () => {
		const [start, length, tie] = counterRows();
		expect([start.count, start.best]).toEqual([1, 2]);
		expect(start.picked.map((m) => [m.a, m.b])).toEqual([[0, 10]]);
		expect([length.count, length.best]).toEqual([1, 2]);
		expect(length.picked.map((m) => [m.a, m.b])).toEqual([[4, 7]]);
		expect([tie.count, tie.best]).toEqual([1, 2]);
		expect(tie.picked.map((m) => [m.a, m.b])).toEqual([[3, 5]]);
		const fig = counterFigure('en');
		expect(fig.gantt.marks['0,0']).toBe('bad');
		expect(fig.gantt.marks['1,1']).toBe('done');
	});

	it('guided exercise answers', () => {
		const ex = scan(PRESETS.exercise);
		expect(ex.map((r) => `${r.movie.a},${r.movie.b}`)).toEqual(['1,3', '3,4', '2,5', '4,7', '6,8']);
		expect(ex[0].lastAfter).toBe(3);
		expect(ex.at(-1)!.answer).toBe(3);
		expect(scan(PRESETS.exercise, 'end', true).map((r) => r.taken)).toEqual([true, false, false, true, false]);
		expect(greedyCount(PRESETS.exercise, 'end', '>')).toBe(2);
		const fooled = scan(PRESETS.fooled, 'length');
		expect(fooled.map((r) => `${r.movie.a},${r.movie.b}`)).toEqual(['5,6', '0,2', '1,3']);
		expect(fooled[1].taken).toBe(false);
		expect(fooled[0].lastAfter).toBe(6);
	});

	it('variants and self-check numbers', () => {
		const g = gaps('en');
		expect(g.sorted).toEqual([2, 4, 5, 9, 11, 14]);
		expect(g.best).toBe(1);
		expect(g.pair).toEqual([4, 5]);
		const f = ferris(10, [7, 2, 3, 9]);
		expect(f.sorted).toEqual([2, 3, 7, 9]);
		expect(f.steps.map((s) => [s.light, s.heavy, s.sum, s.pair])).toEqual([
			[2, 9, 11, false],
			[2, 7, 9, true],
			[3, 3, 3, false],
		]);
		expect(f.gondolas).toBe(3);
		expect(ferris(10, [1, 2, 8, 9]).gondolas).toBe(2);
		const t = tasks();
		expect(t.order.map(([d]) => d)).toEqual([5, 6, 8]);
		expect(t.finish).toEqual([5, 11, 19]);
		expect(t.reward).toBe(2);
		// Check Yourself: "largest end among examined movies" takes only B.
		expect(maxExaminedTrap()).toEqual({ answer: 1, taken: ['B'] });
		// Check Yourself: gaps of [1, 4, 6, 7, 11].
		const h = gaps('en', [1, 4, 6, 7, 11]);
		expect(h.strip.subs).toEqual(['', '+3', '+2', '+1', '+4']);
		expect(h.best).toBe(1);
		// Common mistakes: plain sort of pairs is by start, answer 1 on [0,10), [1,2), [3,4).
		expect(greedyCount(PRESETS.start, 'start', '>=')).toBe(1);
	});
});

describe('memory at the real limits (How Far It Scales)', () => {
	it('bytes printed on the page', () => {
		expect(8 * 2e5).toBe(1_600_000); // Movie Festival: vector<pair<int, int>>, 1.6 MB
	});
});

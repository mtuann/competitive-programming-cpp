import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { collect, format } from '../kit/types';
import {
	bruteForce,
	codeFor,
	EXAMPLE,
	extractSolution,
	greedyCount,
	lineOf,
	messages,
	movieFestival,
	parseMovies,
	PRESETS,
	toMovies,
	type SortKey,
	type TieRule,
} from './sorting';

const source = readFileSync(
	fileURLToPath(new URL('../../../../../solutions/foundations/sorting/moviefestival.cpp', import.meta.url)),
	'utf8',
);
const base = extractSolution(source);
const KEYS: SortKey[] = ['end', 'start', 'length'];
const TIES: TieRule[] = ['>=', '>'];

function randomPairs(seed: number, size: number, span: number): [number, number][] {
	let s = seed;
	const next = () => {
		s = (s * 1103515245 + 12345) % 2 ** 31;
		return s;
	};
	return Array.from({ length: size }, () => {
		const a = next() % span;
		return [a, a + 1 + (next() % 5)] as [number, number];
	});
}

function run(pairs: [number, number][], key: SortKey, tie: TieRule) {
	return collect(movieFestival(pairs, key, tie, codeFor(base, key, tie)));
}

describe('sorting (movie festival) visualizer model', () => {
	it('code panel is the sort and scan from the real solution', () => {
		expect(base.startsWith('sort(movies.begin()')).toBe(true);
		for (const needle of ['sort(movies.begin()', 'int last_finish', 'if (start >= last_finish)', 'last_finish = finish', 'cout << answer'])
			expect(lineOf(base, needle), needle).toBeGreaterThan(0);
		expect(codeFor(base, 'end', '>=')).toBe(base);
		// Every rewrite must really change the panel (catches template edits that break the replacements).
		expect(codeFor(base, 'start', '>=')).toContain('if (a.first != b.first) {  // changed');
		expect(codeFor(base, 'start', '>=')).toContain('return a.second < b.second;\n});');
		expect(codeFor(base, 'length', '>=')).toContain('return a.second - a.first < b.second - b.first;');
		expect(codeFor(base, 'end', '>')).toContain('if (start > last_finish) {  // changed');
		for (const key of KEYS)
			for (const tie of TIES) {
				const code = codeFor(base, key, tie);
				for (const needle of ['sort(movies.begin()', 'int last_finish', 'if (start ', 'last_finish = finish', 'cout << answer'])
					expect(lineOf(code, needle), `${key} ${tie} ${needle}`).toBeGreaterThan(0);
			}
	});

	it('key = end with >= equals brute force on random inputs', () => {
		for (let seed = 1; seed <= 300; seed++) {
			const size = 1 + (seed % 12);
			const pairs = randomPairs(seed * 31, size, 4 + (seed % 15));
			const steps = run(pairs, 'end', '>=');
			const final = steps.at(-1)!.state;
			const best = bruteForce(toMovies(pairs)).best;
			expect(final.answer).toBe(best);
			expect(final.best).toBe(best);
			expect(final.optimal).toBeNull();
			expect(steps.at(-1)!.msg).toBe('final.ok');
		}
	});

	it('every key gives a valid (pairwise compatible) set and never beats the optimum', () => {
		for (let seed = 1; seed <= 100; seed++) {
			const pairs = randomPairs(seed * 7, 2 + (seed % 10), 12);
			for (const key of KEYS)
				for (const tie of TIES) {
					const final = run(pairs, key, tie).at(-1)!.state;
					expect(final.answer).toBe(greedyCount(pairs, key, tie));
					const taken = final.movies.filter((_, i) => final.verdict[i] === 'taken');
					for (let i = 0; i < taken.length; i++)
						for (let j = i + 1; j < taken.length; j++) expect(taken[i].a < taken[j].b && taken[j].a < taken[i].b).toBe(false);
					expect(final.answer).toBeLessThanOrEqual(final.best!);
					if (final.optimal) expect(final.optimal.length).toBe(final.best);
				}
		}
	});

	it('the page counterexamples give the stated wrong counts', () => {
		// | earliest start | [0,10), [1,2), [3,4) | 1 | optimum 2 |
		expect(greedyCount(PRESETS.start, 'start', '>=')).toBe(1);
		expect(greedyCount(PRESETS.start, 'end', '>=')).toBe(2);
		// | shortest first | [1,5), [4,7), [6,10) | 1 | optimum 2 |
		expect(greedyCount(PRESETS.length, 'length', '>=')).toBe(1);
		expect(greedyCount(PRESETS.length, 'end', '>=')).toBe(2);
		// | end order, but > | [3,5), [5,8), [4,9) | 1 | optimum 2 |
		expect(greedyCount(PRESETS.tie, 'end', '>')).toBe(1);
		expect(greedyCount(PRESETS.tie, 'end', '>=')).toBe(2);
		for (const [pairs, key, tie, msg] of [
			[PRESETS.start, 'start', '>=', 'final.wrong.start'],
			[PRESETS.length, 'length', '>=', 'final.wrong.length'],
			[PRESETS.tie, 'end', '>', 'final.wrong.tie'],
		] as const) {
			const last = run([...pairs], key, tie).at(-1)!;
			expect(last.msg).toBe(msg);
			expect(last.state.best).toBe(2);
			expect(last.state.optimal).toHaveLength(2);
		}
		// Worked example: 3 by end; "earliest start would take A and then F: only 2".
		expect(greedyCount(EXAMPLE, 'end', '>=')).toBe(3);
		expect(greedyCount(EXAMPLE, 'start', '>=')).toBe(2);
		// Guided exercise: answer 3, and 2 when touching is rejected.
		expect(greedyCount(PRESETS.exercise, 'end', '>=')).toBe(3);
		expect(greedyCount(PRESETS.exercise, 'end', '>')).toBe(2);
		// Generate-tests section: `>` fails on 2 3 / 2 3 / 1 2 (answer 2, buggy 1).
		expect(greedyCount([[2, 3], [2, 3], [1, 2]], 'end', '>')).toBe(1);
	});

	it('worked example matches the page table', () => {
		const steps = run(EXAMPLE, 'end', '>=');
		const final = steps.at(-1)!.state;
		expect(final.movies.map((m) => m.name).join('')).toBe('BCDAEF');
		expect(final.verdict).toEqual(['taken', 'rejected', 'taken', 'rejected', 'taken', 'rejected']);
		expect(final.lastFinish).toBe(10);
	});

	it('parses input and reports errors', () => {
		expect(parseMovies('1 8, 2 4')).toEqual({ pairs: [[1, 8], [2, 4]] });
		expect(parseMovies('1 8 2')).toEqual({ error: 'odd' });
		expect(parseMovies('')).toEqual({ error: 'count' });
		expect(parseMovies(Array(13).fill('1 2').join(', '))).toEqual({ error: 'count' });
		expect(parseMovies('5 5')).toEqual({ error: 'order' });
		expect(parseMovies('1 100')).toEqual({ error: 'range' });
		expect(parseMovies('-1 3')).toEqual({ error: 'range' });
	});

	it('step count and messages in both languages', () => {
		expect(run(EXAMPLE, 'end', '>=').length).toBeGreaterThanOrEqual(8);
		expect(run(EXAMPLE, 'end', '>=').length).toBeLessThanOrEqual(80);
		const keys = new Set<string>();
		const inputs: [number, number][][] = [EXAMPLE, ...Object.values(PRESETS), [[0, 2], [5, 6], [1, 3]], [[0, 1]]];
		for (const pairs of inputs)
			for (const key of KEYS)
				for (const tie of TIES)
					for (const s of run(pairs, key, tie)) {
						keys.add(s.msg);
						for (const lang of ['en', 'vi'] as const) {
							expect(messages[lang][s.msg], s.msg).toBeTruthy();
							expect(format(messages[lang][s.msg], { ...s.vars, ...s.args }), s.msg).not.toMatch(/\{\w+\}/);
						}
					}
		expect(keys).toContain('reject.fooled');
		expect(keys).toContain('reject.touch');
		expect(Object.keys(messages.vi).sort()).toEqual(Object.keys(messages.en).sort());
	});
});

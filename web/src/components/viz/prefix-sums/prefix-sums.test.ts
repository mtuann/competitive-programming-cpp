import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { collect, format } from '../kit/types';
import {
	bruteSum,
	errorText,
	EXAMPLE_A,
	EXAMPLE_QUERIES,
	extractStruct,
	inputErrors,
	lineOf,
	messages,
	parseInput,
	prefixSum,
	prefixSums,
	type PrefixInput,
} from './prefix-sums';
import { buildRows, buildStep, grid2D, overview, prefix2D, queryParts, querySetup, remainders } from './figures';

const template = readFileSync(fileURLToPath(new URL('../../../../../templates/foundations/prefix-sum-1d.cpp', import.meta.url)), 'utf8');
const code = extractStruct(template);

function rng(seed: number) {
	let s = seed;
	return (m: number) => {
		s = (s * 1103515245 + 12345) % 2 ** 31;
		return s % m;
	};
}

function randomInput(seed: number): PrefixInput {
	const rand = rng(seed);
	const n = 1 + rand(12);
	const a = Array.from({ length: n }, () => rand(41) - 20);
	const queries = Array.from({ length: rand(5) }, () => {
		const l = rand(n + 1); // l = n with r = n - 1 is the empty range at the end
		const r = l === n ? n - 1 : l + rand(n - l);
		return { l, r };
	});
	return { a, queries };
}

describe('prefix sums model', () => {
	it('code panel lines exist in the template', () => {
		for (const needle of ['explicit PrefixSum1D', 'pref[i + 1] = pref[i] + a[i]', 'return pref[r + 1] - pref[l]']) {
			expect(lineOf(code, needle)).toBeGreaterThan(0);
		}
	});

	it('answers every query like the brute force (random inputs)', () => {
		for (let seed = 1; seed <= 300; seed++) {
			const input = randomInput(seed);
			const steps = collect(prefixSum(input, code));
			const last = steps[steps.length - 1].state;
			expect(last.pref).toEqual(prefixSums(input.a));
			input.queries.forEach((q, k) => expect(last.answers[k]).toBe(bruteSum(input.a, q.l, q.r)));
			expect(steps.some((s) => s.msg === 'query.bad')).toBe(false);
			expect(steps.length).toBe(2 + input.a.length + 2 * input.queries.length);
		}
	});

	it('default example stays within 8..80 steps and every message resolves', () => {
		const parsed = parseInput(EXAMPLE_A.join(' '), EXAMPLE_QUERIES);
		expect(parsed.ok).toBe(true);
		if (!parsed.ok) return;
		const steps = collect(prefixSum(parsed.input, code));
		expect(steps.length).toBeGreaterThanOrEqual(8);
		expect(steps.length).toBeLessThanOrEqual(80);
		for (const lang of ['en', 'vi'] as const) {
			for (const s of steps) {
				const text = format(messages[lang][s.msg], { ...s.vars, ...s.args });
				expect(text).not.toMatch(/\{\w+\}/);
			}
		}
		const answers = steps[steps.length - 1].state.answers;
		expect(answers).toEqual([19, 8, 17]);
	});

	it('rejects bad input with a message in both languages', () => {
		expect(parseInput('', '')).toEqual({ ok: false, error: { code: 'n' } });
		expect(parseInput('1 2 300', '')).toEqual({ ok: false, error: { code: 'value' } });
		expect(parseInput('1 2 3', '0 3')).toEqual({ ok: false, error: { code: 'range', k: 1 } });
		expect(parseInput('1 2 3', '0')).toEqual({ ok: false, error: { code: 'syntax', k: 1 } });
		expect(parseInput('1 2 3', '0 0; 1 1; 2 2; 0 2; 1 2')).toEqual({ ok: false, error: { code: 'count' } });
		expect(parseInput('1 2 3', '2 1').ok).toBe(true); // empty range l = r + 1
		for (const lang of ['en', 'vi'] as const) {
			for (const key of Object.keys(inputErrors.en)) expect(inputErrors[lang][key]).toBeTruthy();
			expect(errorText(lang, { code: 'range', k: 2 }, 3)).toContain('2');
		}
	});
});

describe('prefix sums figures (the numbers printed on the page)', () => {
	it('worked example', () => {
		expect(prefixSums(EXAMPLE_A)).toEqual([0, 3, 4, 8, 9, 14, 23, 25, 31]);
		expect(buildRows().map((r) => r.after)).toEqual([3, 4, 8, 9, 14, 23, 25, 31]);
		const b = buildStep();
		expect([b.prev, b.ai, b.value]).toEqual([9, 5, 14]);
		const q = queryParts('en');
		expect(q.result.bracketLabel).toBe('pref[6] − pref[2] = 23 − 4 = 19');
		expect(q.prefR.bracketLabel).toBe('pref[6] = 23');
		expect(q.prefL.bracketLabel).toBe('pref[2] = 4');
		expect(querySetup('en').bracketLabel).toBe('query sum(2, 5): 4 + 1 + 5 + 9 = 19');
		expect(overview('en').strip.bracketLabel).toBe('pref[r + 1] = pref[6]');
		expect(q.pref[3] - q.pref[0]).toBe(8);
		expect(q.pref[8] - q.pref[5]).toBe(17);
	});

	it('guided exercise and self-check numbers', () => {
		expect(prefixSums([2, -1, 3, 0, 4])).toEqual([0, 2, 1, 4, 4, 8]);
		const p = prefixSums(EXAMPLE_A);
		expect(p[7] - p[3]).toBe(17);
	});

	it('divisible-by-m example', () => {
		const r = remainders('en');
		expect(r.pref).toEqual([0, 3, 4, 8, 9, 14]);
		expect(r.rem).toEqual([0, 0, 1, 2, 0, 2]);
		expect(r.pairs).toBe(4);
		// brute force: count subarrays with sum divisible by 3
		const a = [3, 1, 4, 1, 5];
		let count = 0;
		for (let l = 0; l < a.length; l++) for (let rr = l; rr < a.length; rr++) if (bruteSum(a, l, rr) % 3 === 0) count++;
		expect(count).toBe(4);
	});

	it('2D example matches the brute force', () => {
		const f = grid2D('en');
		expect(f.P).toBeDefined();
		expect([f.A, f.B, f.C, f.D]).toEqual([37, 8, 13, 3]);
		expect(f.A - f.B - f.C + f.D).toBe(f.brute);
		expect(f.brute).toBe(19);
		expect(f.terms).toEqual([9, 2, 3, 5]);
		expect(prefix2D([[1, 1], [1, 1]])[2][2]).toBe(4);
		const g = [[1, 2], [3, 4]];
		const P = prefix2D(g);
		expect(P[2][2] - P[1][2] - P[2][1]).toBe(3); // the bug in Common Mistakes: missing + P[1][1]
		expect(P[2][2] - P[1][2] - P[2][1] + P[1][1]).toBe(4);
	});
});

describe('memory at the real limits (How Far It Scales)', () => {
	const LIMIT = 256 * 1024 * 1024; // 256 MB memory limit, in bytes
	it('bytes printed on the page', () => {
		expect(8 * (2e5 + 1)).toBe(1_600_008); // prefix array of long long: 1.6 MB
		expect(1_600_008 / LIMIT < 0.01).toBe(true); // under 1% of 256 MB
		expect(8 * 1001 * 1001).toBe(8_016_008); // 2D, 1000 x 1000: about 8 MB
		expect(8 * 5001 * 5001).toBe(200_080_008); // 2D, 5000 x 5000: about 200 MB
	});
});

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { collect, format } from '../kit/types';
import { EXAMPLE_TARGET, EXAMPLE_VALUES, extractFunction, lineOf, messages, search, type Variant } from './binary-search';

const read = (file: string) =>
	readFileSync(fileURLToPath(new URL(`../../../../../templates/foundations/${file}`, import.meta.url)), 'utf8');
const codes: Record<Variant, string> = {
	first: extractFunction(read('binary-search-first-true.cpp'), 'long long first_true('),
	last: extractFunction(read('binary-search-last-false.cpp'), 'long long last_false('),
};

function randomSorted(seed: number, size: number) {
	let s = seed;
	const out = Array.from({ length: size }, () => {
		s = (s * 1103515245 + 12345) % 2 ** 31;
		return s % 20;
	});
	return out.sort((a, b) => a - b);
}

describe('binary search visualizer model', () => {
	it('extracts a short function and every needle exists', () => {
		for (const v of ['first', 'last'] as const) {
			const code = codes[v];
			expect(code.split('\n').length).toBeLessThan(15);
			for (const needle of ['while (r - l > 1)', 'if (is_good(mid))', 'r = mid;', 'l = mid;', v === 'first' ? 'return r;' : 'return l;']) {
				expect(lineOf(code, needle), needle).toBeGreaterThan(0);
			}
		}
	});

	it('returns lower_bound (first) and lower_bound - 1 (last) on random inputs', () => {
		for (let size = 1; size <= 16; size++) {
			const a = randomSorted(size * 31, size);
			for (let x = -1; x <= 21; x++) {
				let lb = a.findIndex((v) => v >= x);
				if (lb < 0) lb = size;
				expect(collect(search(a, x, 'first', codes.first)).at(-1)!.state.answer).toBe(lb);
				expect(collect(search(a, x, 'last', codes.last)).at(-1)!.state.answer).toBe(lb - 1);
			}
		}
	});

	it('keeps the invariant l bad, r good at every step', () => {
		const a = randomSorted(7, 13);
		for (const s of collect(search(a, 9, 'first', codes.first))) {
			const { l, r } = s.state;
			expect(l === -1 || a[l] < 9).toBe(true);
			expect(r === a.length || a[r] >= 9).toBe(true);
		}
	});

	it('default example has a reasonable step count and messages in both languages', () => {
		const steps = collect(search(EXAMPLE_VALUES, EXAMPLE_TARGET, 'first', codes.first));
		expect(steps.length).toBeGreaterThanOrEqual(8);
		expect(steps.length).toBeLessThanOrEqual(80);
		expect(steps.at(-1)!.state.answer).toBe(4);
		const keys = new Set<string>();
		for (const v of ['first', 'last'] as const)
			for (const x of [0, 7, 99])
				for (const s of collect(search(EXAMPLE_VALUES, x, v, codes[v]))) {
					keys.add(s.msg);
					for (const lang of ['en', 'vi'] as const)
						expect(format(messages[lang][s.msg], { ...s.vars, ...s.args }), s.msg).not.toMatch(/\{\w+\}/);
				}
		for (const key of keys) {
			expect(messages.en[key], key).toBeTruthy();
			expect(messages.vi[key], key).toBeTruthy();
		}
		expect(Object.keys(messages.vi).sort()).toEqual(Object.keys(messages.en).sort());
	});
});

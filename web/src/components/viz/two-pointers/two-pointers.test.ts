import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { collect, format } from '../kit/types';
import { bruteLongest, EXAMPLE_LIMIT, EXAMPLE_VALUES, extractLoop, lineOf, messages, slidingWindow } from './two-pointers';

const template = readFileSync(
	fileURLToPath(new URL('../../../../../templates/foundations/two-pointers-variable-window.cpp', import.meta.url)),
	'utf8',
);
const code = extractLoop(template);

function randomValues(seed: number, size: number) {
	let s = seed;
	return Array.from({ length: size }, () => {
		s = (s * 1103515245 + 12345) % 2 ** 31;
		return s % 7;
	});
}

describe('two pointers visualizer model', () => {
	it('code panel is the loop from the real template', () => {
		expect(code.startsWith('int best = 0;')).toBe(true);
		for (const needle of ['int best = 0', 'current_sum += a[r]', 'while (current_sum > limit)', 'current_sum -= a[l]', 'best = max(', 'cout << best']) {
			expect(lineOf(code, needle), needle).toBeGreaterThan(0);
		}
	});

	it('final best equals brute force and the best window is valid', () => {
		for (let size = 1; size <= 16; size++) {
			const a = randomValues(size * 17, size);
			for (const limit of [0, 3, 6, 10, 40]) {
				const steps = collect(slidingWindow(a, limit, code));
				const final = steps.at(-1)!.state;
				expect(final.best).toBe(bruteLongest(a, limit));
				if (final.bestRange) {
					const [l, r] = final.bestRange;
					expect(r - l + 1).toBe(final.best);
					expect(a.slice(l, r + 1).reduce((x, y) => x + y, 0)).toBeLessThanOrEqual(limit);
				}
				for (const s of steps) {
					const { l, r, sum } = s.state;
					if (r >= 0 && s.state.phase !== 'done') expect(sum).toBe(a.slice(l, r + 1).reduce((x, y) => x + y, 0));
				}
				expect(steps.length).toBeLessThanOrEqual(4 * size + 2);
			}
		}
	});

	it('default example step count and messages in both languages', () => {
		const steps = collect(slidingWindow(EXAMPLE_VALUES, EXAMPLE_LIMIT, code));
		expect(steps.length).toBeGreaterThanOrEqual(8);
		expect(steps.length).toBeLessThanOrEqual(80);
		const keys = new Set<string>();
		for (const [a, k] of [[EXAMPLE_VALUES, EXAMPLE_LIMIT], [[5, 9, 1], 4], [[9], 1]] as const)
			for (const s of collect(slidingWindow([...a], k, code))) {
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

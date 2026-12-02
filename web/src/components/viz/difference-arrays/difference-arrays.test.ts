import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { collect, format } from '../kit/types';
import {
	brokenCells,
	bruteForce,
	differenceArray,
	EXAMPLE_N,
	EXAMPLE_UPDATES,
	errorText,
	extractStruct,
	inputErrors,
	lineOf,
	messages,
	parseInput,
	type DiffInput,
	type Update,
} from './difference-arrays';

const template = readFileSync(
	fileURLToPath(new URL('../../../../../templates/foundations/difference-array.cpp', import.meta.url)),
	'utf8',
);
const code = extractStruct(template);

function rng(seed: number) {
	let s = seed;
	return (m: number) => {
		s = (s * 1103515245 + 12345) % 2 ** 31;
		return s % m;
	};
}

function randomInput(seed: number): DiffInput {
	const rand = rng(seed);
	const n = 1 + rand(12);
	const start = rand(2) ? Array.from({ length: n }, () => rand(41) - 20) : Array<number>(n).fill(0);
	const updates: Update[] = Array.from({ length: rand(7) }, () => {
		const l = rand(n + 1); // l = n gives an empty range at the end
		const r = l === n ? n - 1 : l + rand(n - l + 1) - 1; // r = l - 1 is an empty range
		return { l, r, x: rand(199) - 99 };
	});
	return { n, start, fromArray: start.some((v) => v !== 0), updates };
}

describe('difference arrays visualizer model', () => {
	it('code panel is the struct from the real template and every needle exists', () => {
		expect(code.startsWith('struct DifferenceArray')).toBe(true);
		expect(code.trimEnd().endsWith('};')).toBe(true);
		for (const needle of [
			'explicit DifferenceArray(int n)',
			'explicit DifferenceArray(const vector',
			'diff[i] = a[i] - (i > 0',
			'diff[l] += x',
			'diff[r + 1] -= x',
			'long long running = 0',
			'running += diff[i]',
			'return a;',
		]) {
			expect(lineOf(code, needle), needle).toBeGreaterThan(0);
		}
	});

	it('default example is the worked example of the page', () => {
		const parsed = parseInput(String(EXAMPLE_N), '', EXAMPLE_UPDATES);
		expect(parsed.ok).toBe(true);
		if (!parsed.ok) return;
		const steps = collect(differenceArray(parsed.input, code));
		const final = steps.at(-1)!.state;
		expect(final.diff).toEqual([1, 2, 0, 3, -2, 0, -4]);
		expect(final.built).toEqual([1, 3, 3, 6, 4, 4]);
		expect(steps.length).toBeGreaterThanOrEqual(8);
		expect(steps.length).toBeLessThanOrEqual(80);
	});

	it('final array equals brute force on random inputs, and the invariant holds after every update', () => {
		for (let seed = 1; seed <= 300; seed++) {
			const input = randomInput(seed);
			const steps = collect(differenceArray(input, code));
			const final = steps.at(-1)!.state;
			expect(final.phase).toBe('check');
			expect(steps.at(-1)!.msg).toBe('check.ok');
			expect(final.built).toEqual(bruteForce(input.start, input.updates));
			for (const s of steps) {
				if (s.state.phase === 'mark-r') expect(brokenCells(s.state.diff, s.state.cur)).toEqual([]);
				if (s.state.phase === 'mark-l') {
					const { l, r, x } = input.updates[s.state.k];
					expect(brokenCells(s.state.diff, s.state.cur)).toEqual(x === 0 ? [] : l > r ? (l < input.n ? [l] : []) : r + 1 < input.n ? [r + 1] : []);
				}
			}
			expect(steps.length).toBeLessThanOrEqual(1 + 12 + 2 * 6 + 1 + 12 + 1);
		}
	});

	it('rejects bad input with an error code instead of throwing', () => {
		const err = (n: string, a: string, u: string) => {
			const r = parseInput(n, a, u);
			return r.ok ? null : r.error;
		};
		expect(err('0', '', '')).toEqual({ code: 'n' });
		expect(err('13', '', '')).toEqual({ code: 'n' });
		expect(err('2.5', '', '')).toEqual({ code: 'n' });
		expect(err('abc', '', '')).toEqual({ code: 'n' });
		expect(err('3', '1 2', '')).toEqual({ code: 'start', count: 2 });
		expect(err('2', '1 100', '')).toEqual({ code: 'value' });
		expect(err('2', '1 x', '')).toEqual({ code: 'value' });
		expect(err('4', '', '0 1')).toEqual({ code: 'syntax', k: 1 });
		expect(err('4', '', '0 1 2; 0 1 a')).toEqual({ code: 'syntax', k: 2 });
		expect(err('4', '', '0 4 1')).toEqual({ code: 'range', k: 1 });
		expect(err('4', '', '-1 2 1')).toEqual({ code: 'range', k: 1 });
		expect(err('4', '', '3 1 1')).toEqual({ code: 'range', k: 1 });
		expect(err('4', '', '0 1 100')).toEqual({ code: 'x', k: 1 });
		expect(err('4', '', '0 0 1;0 0 1;0 0 1;0 0 1;0 0 1;0 0 1;0 0 1')).toEqual({ code: 'count' });
		// Valid edge cases: empty range, no updates, newline separators, negative x.
		expect(parseInput('4', '', '2 1 5').ok).toBe(true);
		expect(parseInput('4', '', '').ok).toBe(true);
		expect(parseInput('4', '1, 2, 3, 4', '0 3 -5\n1 1 2').ok).toBe(true);
		for (const lang of ['en', 'vi'] as const) {
			expect(errorText(lang, { code: 'range', k: 2 }, 6)).toContain('5');
			expect(errorText(lang, { code: 'start', count: 2 }, 3)).not.toMatch(/\{\w+\}/);
		}
		expect(Object.keys(inputErrors.vi).sort()).toEqual(Object.keys(inputErrors.en).sort());
	});

	it('messages exist in both languages and every placeholder is filled', () => {
		const keys = new Set<string>();
		const inputs: DiffInput[] = [
			{ n: 6, start: Array(6).fill(0), fromArray: false, updates: [{ l: 1, r: 3, x: 2 }, { l: 0, r: 2, x: 1 }, { l: 3, r: 5, x: 4 }] },
			{ n: 3, start: [3, 2, 4], fromArray: true, updates: [{ l: 2, r: 1, x: 5 }, { l: 0, r: 2, x: -3 }] },
		];
		for (let seed = 1; seed <= 40; seed++) inputs.push(randomInput(seed));
		for (const input of inputs)
			for (const s of collect(differenceArray(input, code))) {
				keys.add(s.msg);
				for (const lang of ['en', 'vi'] as const)
					expect(format(messages[lang][s.msg], { ...s.vars, ...s.args }), s.msg).not.toMatch(/\{[^}]*\}/);
			}
		for (const key of keys) {
			expect(messages.en[key], key).toBeTruthy();
			expect(messages.vi[key], key).toBeTruthy();
		}
		expect(Object.keys(messages.vi).sort()).toEqual(Object.keys(messages.en).sort());
	});
});

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { collect, format } from '../kit/types';
import { EXAMPLE_A, EXAMPLE_B, MOD, ROOT, bitReverse, bruteConvolution, extractCode, lineOf, messages, modPow, parseList, poly, run, validPair } from './fft';

const template = readFileSync(fileURLToPath(new URL('../../../../../templates/math/ntt.cpp', import.meta.url)), 'utf8');
const code = extractCode(template);

function rng(seed: number) {
	let s = seed;
	return () => {
		s = (s * 1103515245 + 12345) % 2 ** 31;
		return s / 2 ** 31;
	};
}

describe('ntt visualizer model', () => {
	it('code panel lines come from the real template', () => {
		for (const needle of [
			'while (n < result_size) n <<= 1',
			'ntt(a, false)',
			'ntt(b, false)',
			'ntt(a, true)',
			'if (i < j) swap(a[i], a[j])',
			'int wlen = mod_pow(PRIMITIVE_ROOT, (MOD - 1) / len)',
			'if (invert) wlen = mod_pow(wlen, MOD - 2)',
			'a[i + j] = u + v',
			'x = static_cast<int>(1LL * x * inv_n % MOD)',
			'a[i] = static_cast<int>(1LL * a[i] * b[i] % MOD)',
			'a.resize(result_size)',
		]) {
			expect(lineOf(code, needle), needle).toBeGreaterThan(0);
		}
	});

	it('the small modulus supports the transform sizes used', () => {
		// ROOT is a primitive root of MOD: its order is exactly MOD - 1
		for (const q of [2, 3]) expect(modPow(ROOT, (MOD - 1) / q)).not.toBe(1);
		expect((MOD - 1) % 16).toBe(0);
	});

	it('bit reversal is an involution', () => {
		for (let bits = 1; bits <= 4; bits++)
			for (let i = 0; i < 1 << bits; i++) expect(bitReverse(bitReverse(i, bits), bits)).toBe(i);
		expect([0, 1, 2, 3, 4, 5, 6, 7].map((i) => bitReverse(i, 3))).toEqual([0, 4, 2, 6, 1, 5, 3, 7]);
	});

	it('example from the article: (1 + 2x + 3x²)(4 + 5x)', () => {
		const steps = collect(run(EXAMPLE_A, EXAMPLE_B, code));
		expect(steps.length).toBeGreaterThanOrEqual(8);
		expect(steps.length).toBeLessThanOrEqual(80);
		const final = steps.at(-1)!.state;
		expect(final.c!.slice(0, final.resultSize)).toEqual([4, 13, 22, 15]);
		expect(poly([4, 13, 22, 15])).toBe('4 + 13x + 22x² + 15x³');
	});

	it('forward transform values are evaluations at powers of w, and the result is the convolution', () => {
		const r = rng(9);
		let tested = 0;
		while (tested < 120) {
			const a = Array.from({ length: 1 + Math.floor(r() * 5) }, () => Math.floor(r() * 7));
			const b = Array.from({ length: 1 + Math.floor(r() * 5) }, () => Math.floor(r() * 7));
			if (!validPair(a, b)) continue;
			tested++;
			const steps = collect(run(a, b, code));
			expect(steps.length).toBeLessThanOrEqual(80);
			const final = steps.at(-1)!.state;
			const n = final.n;
			const w = modPow(ROOT, (MOD - 1) / n);
			for (let k = 0; k < n; k++) {
				const x = modPow(w, k);
				const evalA = a.reduce((acc, coef, i) => (acc + coef * modPow(x, i)) % MOD, 0);
				expect(final.A![k]).toBe(evalA);
			}
			expect(final.c!.slice(0, final.resultSize)).toEqual(bruteConvolution(a, b));
			expect(final.c!.slice(final.resultSize).every((x) => x === 0)).toBe(true);
		}
	});

	it('validates input', () => {
		expect(parseList('1, 2, 3')).toEqual([1, 2, 3]);
		expect(parseList('')).toBeNull();
		expect(parseList('1 2 3 4 5 6')).toBeNull();
		expect(parseList('-1')).toBeNull();
		expect(validPair([1], [2])).toBe(false);
		expect(validPair([20, 20, 20], [20, 20])).toBe(false);
		expect(validPair([1, 2, 3, 4, 5], [1, 2, 3, 4, 5])).toBe(false);
	});

	it('every step message exists in both languages and is fully interpolated', () => {
		expect(Object.keys(messages.vi).sort()).toEqual(Object.keys(messages.en).sort());
		for (const [a, b] of [[EXAMPLE_A, EXAMPLE_B], [[1, 1], [1, 1]], [[1, 2, 3, 4], [5, 6, 0, 1, 2]], [[3], [1, 2]]]) {
			for (const s of collect(run(a, b, code)))
				for (const lang of ['en', 'vi'] as const) {
					const tpl = messages[lang][s.msg];
					expect(tpl, s.msg).toBeTruthy();
					expect(format(tpl, { ...s.vars, ...s.args }), s.msg).not.toMatch(/\{\w+\}/);
				}
		}
	});
});

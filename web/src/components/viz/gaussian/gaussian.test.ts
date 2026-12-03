import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { EXAMPLE_MOD, EXAMPLE_ROWS, MODS, bruteSolutions, extractCode, formatMatrix, gauss, lineOf, messages, norm, parseMatrix, powMod, randomMatrix } from './gaussian';

const template = readFileSync(
	fileURLToPath(new URL('../../../../../templates/math/gaussian-elimination-mod-prime.cpp', import.meta.url)),
	'utf8',
);
const code = extractCode(template);

function seeded(seed: number) {
	let s = seed;
	return () => {
		s = (s * 1103515245 + 12345) % 2 ** 31;
		return s / 2 ** 31;
	};
}

describe('gaussian elimination visualizer model', () => {
	it('code panel lines come from the real template', () => {
		expect(code.startsWith('GaussResult gauss_mod_prime')).toBe(true);
		for (const needle of ['vector<int> where(m, -1)', 'while (sel < n && a[sel][col] == 0)', 'if (sel == n) continue;', 'swap(a[sel], a[row])', 'long long inv = pow_mod', 'a[i][j] = (a[i][j] - factor * a[row][j] % mod + mod) % mod', 'return {0, row, {}, where}', 'return {row < m ? 2 : 1, row, x, where}']) {
			expect(lineOf(code, needle), needle).toBeGreaterThan(0);
		}
	});

	it('the worked example: rank 2, z free, x = (3, 4, 0) (mod 7)', () => {
		const steps = collect(gauss(EXAMPLE_ROWS, EXAMPLE_MOD, code));
		expect(steps.map((s) => s.msg)).toEqual(['start', 'search', 'swap', 'normalize', 'eliminate', 'searchHere', 'normalize', 'eliminate', 'eliminate', 'noPivot', 'many']);
		const final = steps.at(-1)!;
		expect(final.state.x).toEqual([3, 4, 0]);
		expect(final.state.where).toEqual([0, 1, -1]);
		expect(final.state.a).toEqual([
			[1, 0, 1, 3],
			[0, 1, 2, 4],
			[0, 0, 0, 0],
		]);
		expect(bruteSolutions(EXAMPLE_ROWS, 7).length).toBe(7);
		const bad = collect(gauss([[0, 3, 6, 5], [2, 1, 4, 3], [4, 5, 0, 5]], 7, code));
		expect(bad.at(-1)!.msg).toBe('inconsistent');
		expect(bad.at(-1)!.state.a[2]).toEqual([0, 0, 0, 1]);
	});

	it('powMod gives inverses', () => {
		for (const p of MODS) for (let a = 1; a < p; a++) expect((a * powMod(a, p - 2, p)) % p).toBe(1);
	});

	it('agrees with brute force on random systems', () => {
		for (let seed = 1; seed <= 400; seed++) {
			const rand = seeded(seed);
			const mod = [2, 3, 5, 7][seed % 4];
			const rows = seed % 5 === 0 ? [[0, 0, 1], [0, 0, 0]] : randomMatrix(mod, rand);
			const steps = collect(gauss(rows, mod, code));
			expect(steps.length).toBeLessThanOrEqual(80);
			const final = steps.at(-1)!;
			const sols = bruteSolutions(rows, mod);
			if (sols.length === 0) expect(final.msg, `seed ${seed}`).toBe('inconsistent');
			else {
				expect(final.msg).toBe(sols.length === 1 ? 'unique' : 'many');
				const x = final.state.x!;
				for (const r of rows) {
					const m = r.length - 1;
					expect(norm(r.slice(0, m).reduce((acc, c, k) => acc + c * x[k], 0) - r[m], mod)).toBe(0);
				}
			}
		}
	});

	it('parses and validates input', () => {
		expect(parseMatrix('0 3 6 5; 2 1 4 3; 4 5 0 4')).toEqual(EXAMPLE_ROWS);
		expect(formatMatrix(EXAMPLE_ROWS)).toBe('0 3 6 5; 2 1 4 3; 4 5 0 4');
		expect(parseMatrix('1 2; 3')).toBeNull();
		expect(parseMatrix('1')).toBeNull();
		expect(parseMatrix('1 a 3')).toBeNull();
		expect(parseMatrix('1 1;1 1;1 1;1 1;1 1;1 1')).toBeNull();
		expect(parseMatrix('1 1 1 1 1 1 1')).toBeNull();
	});

	it('every step message exists in both languages', () => {
		const keys = new Set<string>();
		for (let seed = 1; seed <= 100; seed++) for (const s of collect(gauss(randomMatrix(5, seeded(seed)), 5, code))) keys.add(s.msg);
		for (const s of collect(gauss([[0, 1, 1], [0, 2, 2]], 7, code))) keys.add(s.msg);
		for (const s of collect(gauss(EXAMPLE_ROWS, 7, code))) keys.add(s.msg);
		for (const key of keys) {
			expect(messages.en[key], key).toBeTruthy();
			expect(messages.vi[key], key).toBeTruthy();
		}
		expect(Object.keys(messages.vi).sort()).toEqual(Object.keys(messages.en).sort());
		expect(keys.size).toBe(Object.keys(messages.en).length);
	});
});

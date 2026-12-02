import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { brokenProfile, bruteTilings, EXAMPLE_COLS, EXAMPLE_ROWS, extractCode, lineOf, MAX_LARGE, MAX_SMALL, messages } from './broken-profile';

const template = readFileSync(
	fileURLToPath(new URL('../../../../../templates/dp/broken-profile-domino-tiling.cpp', import.meta.url)),
	'utf8',
);
const code = extractCode(template);
const run = (r: number, c: number) => collect(brokenProfile(r, c, code));

describe('broken profile visualizer model', () => {
	it('code panel lines come from the real template', () => {
		for (const needle of [
			'(rows * cols) & 1',
			'dp[0] = 1;',
			'generate_next_masks(0, height, mask, 0, dp[mask], next_dp);',
			'next_dp[next_mask] += ways;',
			'if (cur_mask & (1 << row))',
			'next_mask | (1 << row)',
			'generate_next_masks(row + 2',
			'dp.swap(next_dp)',
			'return dp[0];',
		]) {
			expect(lineOf(code, needle), needle).toBeGreaterThan(0);
		}
	});

	it('final answer matches brute force on every allowed board', () => {
		for (let r = 1; r <= MAX_LARGE; r++) {
			for (let c = 1; c <= MAX_LARGE; c++) {
				if (Math.min(r, c) > MAX_SMALL) continue;
				const final = run(r, c).at(-1)!.state;
				expect(final.result, `${r}x${c}`).toBe(bruteTilings(r, c));
			}
		}
		expect(bruteTilings(3, 4)).toBe(11);
	});

	it('next_mask only has bits where a horizontal domino was placed', () => {
		for (const s of run(4, 4)) {
			let m = 0;
			for (const p of s.state.placed) if (p.kind === 'h') m |= 1 << p.row;
			if (s.state.curMask !== null && s.state.row >= 0) expect(s.state.nextMask).toBe(m);
		}
	});

	it('default example has a reasonable number of steps', () => {
		const n = run(EXAMPLE_ROWS, EXAMPLE_COLS).length;
		expect(n).toBeGreaterThanOrEqual(8);
		expect(n).toBeLessThanOrEqual(80);
	});

	it('every step message exists in both languages', () => {
		const keys = new Set<string>();
		for (const [r, c] of [
			[3, 4],
			[4, 2],
			[3, 3],
			[2, 2],
			[1, 2],
		])
			for (const s of run(r, c)) keys.add(s.msg);
		for (const key of keys) {
			expect(messages.en[key], key).toBeTruthy();
			expect(messages.vi[key], key).toBeTruthy();
		}
		expect(Object.keys(messages.vi).sort()).toEqual(Object.keys(messages.en).sort());
	});
});

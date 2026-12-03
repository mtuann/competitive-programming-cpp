import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { bruteCount, digitDp, EXAMPLE_BOUND, extractCode, lineOf, messages, type Rule } from './digit-dp';

const template = readFileSync(
	fileURLToPath(new URL('../../../../../templates/dp/digit-dp-skeleton.cpp', import.meta.url)),
	'utf8',
);

const run = (bound: string, rule: Rule) => collect(digitDp(bound, rule, extractCode(template, rule)));

describe('digit dp visualizer model', () => {
	it('code panel lines come from the real template', () => {
		for (const rule of ['adj', 'all'] as Rule[]) {
			const code = extractCode(template, rule);
			for (const needle of ['long long solve(', 'int limit = tight', 'ans += solve(', 'return ans;', 'return 1;']) {
				expect(lineOf(code, needle), needle).toBeGreaterThan(0);
			}
		}
		for (const rule of ['adj', 'all'] as Rule[])
			expect(lineOf(extractCode(template, rule), 'if (!allowed(started, prev, dig)) continue;')).toBeGreaterThan(0);
		expect(lineOf(extractCode(template, 'adj'), 'return !(started && dig == prev);')).toBeGreaterThan(0);
		expect(lineOf(extractCode(template, 'all'), 'return !(started && dig == prev);')).toBe(0);
		expect(lineOf(extractCode(template, 'all'), 'return true;  // panel only')).toBeGreaterThan(0);
	});

	it('final answer matches brute force', () => {
		let s = 7;
		const bounds = ['1', '9', '10', '11', '99', '100', '325', '1000', '999', '2023', '3254'];
		for (let k = 0; k < 15; k++) {
			s = (s * 1103515245 + 12345) % 2 ** 31;
			bounds.push(String(1 + (s % 9999)));
		}
		for (const b of bounds) {
			for (const rule of ['adj', 'all'] as Rule[]) {
				const final = run(b, rule).at(-1)!.state;
				expect(final.result, `${b} ${rule}`).toBe(bruteCount(Number(b), rule));
			}
		}
	});

	it('memo values equal what the step shows and hits only read stored cells', () => {
		for (const step of run('3254', 'adj')) {
			for (const h of step.state.hits) {
				const [r, c] = h.split(',').map(Number);
				expect(step.state.memo[r][c]).not.toBeNull();
			}
		}
	});

	it('default example has a reasonable number of steps', () => {
		const n = run(EXAMPLE_BOUND, 'adj').length;
		expect(n).toBeGreaterThanOrEqual(8);
		expect(n).toBeLessThanOrEqual(80);
		expect(run(EXAMPLE_BOUND, 'all').length).toBeLessThanOrEqual(80);
		expect(run('9999', 'adj').length).toBeLessThanOrEqual(120);
	});

	it('every step message exists in both languages', () => {
		const keys = new Set<string>();
		for (const b of ['325', '7', '3254', '100', '11'])
			for (const rule of ['adj', 'all'] as Rule[]) for (const st of run(b, rule)) keys.add(st.msg);
		for (const key of keys) {
			expect(messages.en[key], key).toBeTruthy();
			expect(messages.vi[key], key).toBeTruthy();
		}
		expect(Object.keys(messages.vi).sort()).toEqual(Object.keys(messages.en).sort());
	});
});

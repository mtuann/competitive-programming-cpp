import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LEVELS, MAX_LEVEL, MIN_LEVEL, levelText } from './levels';

describe('curriculum levels', () => {
	it('are 0..4 in order, each with a name, summary and benchmark in both languages', () => {
		expect(LEVELS.map((l) => l.level)).toEqual([0, 1, 2, 3, 4]);
		expect([MIN_LEVEL, MAX_LEVEL]).toEqual([0, 4]);
		for (const l of LEVELS)
			for (const lang of ['en', 'vi'] as const) {
				expect(l[lang].name.length).toBeGreaterThan(0);
				expect(l[lang].summary.length).toBeGreaterThan(20);
				expect(l[lang].benchmark).toMatch(/Codeforces/);
			}
	});
	it('falls back to a bare label for unknown levels', () => {
		expect(levelText(1, 'vi').name).toBe('Bộ công cụ cốt lõi');
		expect(levelText(9, 'en')).toEqual({ name: 'Level 9', summary: '', benchmark: '' });
	});
	it('match the README "Curriculum Map By Level" table', () => {
		const readme = readFileSync(new URL('../../../README.md', import.meta.url), 'utf8');
		const section = readme.split('## Curriculum Map By Level')[1]?.split('\n## ')[0] ?? '';
		for (const l of LEVELS) {
			const row = section.split('\n').find((line) => line.startsWith(`| \`Level ${l.level}\``));
			expect(row, `README row for level ${l.level}`).toBeDefined();
			expect(row).toContain(l.en.name);
			expect(row).toContain(l.en.benchmark);
		}
		expect(section).not.toMatch(/^\| `Level [5-9]`/m);
	});
});

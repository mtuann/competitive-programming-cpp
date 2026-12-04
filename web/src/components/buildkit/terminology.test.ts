import { describe, expect, it } from 'vitest';
import { foldText, parseGlossary, parseTerm, sectionTitle } from './terminology';
import glossary from '../../i18n/glossary.yml?raw';

describe('terminology parser', () => {
	it('skips the header block, keeps sections, merges repeats and drops empty ones', () => {
		const s = parseGlossary(
			[
				'# English -> Vietnamese terminology',
				'# Rule: first use is "Vietnamese (English)".',
				'',
				'# general',
				'tree: cây',
				'template: template (keep)',
				'',
				'# added with Level 2 (terms as used on the Level 2 Vietnamese pages)',
				'# data structures: skip lists (Level 4, wave 4a)',
				'skip list: danh sách nhảy (skip list)',
				'# general',
				'seed / flush: keep',
			].join('\n'),
		);
		expect(s.map((x) => [x.title, x.id, x.terms.length])).toEqual([
			['General', 'terms-general', 3],
			['Data structures: skip lists', 'terms-data-structures-skip-lists', 1],
		]);
		expect(s[0].terms[1]).toEqual({ en: 'template', vi: 'template', keep: true });
		expect(s[0].terms[2]).toEqual({ en: 'seed / flush', vi: 'seed / flush', keep: true });
	});
	it('splits at the first ": " and keeps alternatives', () => {
		expect(parseTerm('contest: kỳ thi / contest')).toEqual({ en: 'contest', vi: 'kỳ thi / contest', keep: false });
		expect(parseTerm('no colon here')).toBeNull();
	});
	it('folds Vietnamese diacritics, including đ', () => {
		expect(foldText('Cây phân đoạn')).toBe('cay phan doan');
		expect(foldText('ĐỒ THỊ')).toBe('do thi');
	});
	it('keeps titles without provenance notes', () => {
		expect(sectionTitle('greedy')).toBe('Greedy');
		expect(sectionTitle('DP')).toBe('DP');
		expect(sectionTitle('math: FFT / NTT, Lucas (Level 3, wave 3e)')).toBe('Math: FFT / NTT, Lucas');
		expect(sectionTitle('thinking: problem-solving moves (wave 1) and learning paths')).toBe('Thinking: problem-solving moves and learning paths');
		expect(sectionTitle('added with the area overview pages')).toBe('From the area overview pages');
	});
	it('parses the real glossary with unique ids and no empty values', () => {
		const s = parseGlossary(glossary);
		expect(s.length).toBeGreaterThan(10);
		expect(new Set(s.map((x) => x.id)).size).toBe(s.length);
		const terms = s.flatMap((x) => x.terms);
		expect(terms.length).toBeGreaterThan(700);
		expect(terms.every((t) => t.en && t.vi)).toBe(true);
		expect(s.some((x) => /^(Style rules|English ->)/.test(x.title))).toBe(false);
	});
});

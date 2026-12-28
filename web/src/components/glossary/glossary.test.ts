import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
	cleanValue,
	groupByLetter,
	letterId,
	letterOf,
	matches,
	normalize,
	parseGlossary,
	searchText,
	sortEntries,
	viCellLang,
} from './glossary';

const realText = readFileSync(new URL('../../i18n/glossary.yml', import.meta.url), 'utf8');

const sample = `# header comment
# general
algorithm: thuật toán
brute force: vét cạn (brute force)
template: template (keep)
grader / codebook / seed / flush: keep
mex: mex (keep; giá trị tự nhiên nhỏ nhất không có trong tập)
hack / anti-hack: hack (keep) / chống hack

# geometry
Minkowski sum: tổng Minkowski
dịch: not a key: still parsed at the first colon
2-SAT: 2-SAT
đường đi: path
# later batch
Minkowski sum: tổng Minkowski (Minkowski sum)
competitive ratio: tỉ số cạnh tranh
Competitive ratio: tỉ lệ cạnh tranh
`;

describe('cleanValue', () => {
	it('drops a trailing copy of the English term', () => {
		expect(cleanValue('brute force', 'vét cạn (brute force)')).toEqual({ vi: 'vét cạn', kept: false });
	});
	it('keeps other parentheticals', () => {
		expect(cleanValue('upsolve', 'upsolve (giải lại sau kỳ thi)').vi).toBe('upsolve (giải lại sau kỳ thi)');
	});
	it('handles keep forms', () => {
		expect(cleanValue('template', 'template (keep)')).toEqual({ vi: 'template', kept: true });
		expect(cleanValue('grader / seed', 'keep')).toEqual({ vi: 'grader / seed', kept: true });
		expect(cleanValue('mex', 'mex (keep; giá trị nhỏ nhất)')).toEqual({ vi: 'mex (giá trị nhỏ nhất)', kept: true });
		expect(cleanValue('hack / anti-hack', 'hack (keep) / chống hack')).toEqual({
			vi: 'hack / chống hack',
			kept: true,
			keptPart: 'hack',
		});
		expect(cleanValue('offline / online', 'offline / online (keep)')).toEqual({ vi: 'offline / online', kept: true });
		expect(cleanValue('wavelet tree', 'wavelet tree (giữ nguyên tiếng Anh)')).toEqual({ vi: 'wavelet tree', kept: true });
		expect(cleanValue('interval tree', 'interval tree (giữ tên tiếng Anh; "IT" là khác)')).toEqual({
			vi: 'interval tree ("IT" là khác)',
			kept: true,
		});
	});
	it('drops a trailing parenthetical that is a piece of the English term', () => {
		expect(cleanValue('reachable (state)', 'trạng thái đạt tới được (reachable)').vi).toBe('trạng thái đạt tới được');
		expect(cleanValue('DSU / disjoint set union', 'DSU (disjoint set union)').vi).toBe('DSU');
		expect(cleanValue('x', '(x)').vi).toBe('(x)');
	});
	it('escapes regex characters in the term', () => {
		expect(cleanValue('C++ (x)', 'foo (C++ (x))').vi).toBe('foo');
	});
});

describe('parseGlossary', () => {
	const entries = parseGlossary(sample);
	it('skips comments and blank lines and keeps file order', () => {
		expect(entries[0]).toEqual({ en: 'algorithm', vi: 'thuật toán', kept: false, line: 3 });
		expect(entries.map((e) => e.en)).not.toContain('# general');
	});
	it('merges duplicate keys (case-insensitive), joining distinct values', () => {
		const mink = entries.filter((e) => e.en === 'Minkowski sum');
		expect(mink).toHaveLength(1);
		expect(mink[0].vi).toBe('tổng Minkowski');
		const ratio = entries.filter((e) => e.en.toLowerCase() === 'competitive ratio');
		expect(ratio).toHaveLength(1);
		expect(ratio[0].vi).toBe('tỉ số cạnh tranh / tỉ lệ cạnh tranh');
	});
	it('splits at the first colon', () => {
		expect(entries.find((e) => e.en === 'dịch')?.vi).toBe('not a key: still parsed at the first colon');
	});
});

describe('real glossary.yml', () => {
	const entries = parseGlossary(realText);
	const rawLines = realText.split('\n').filter((l) => /^[^#\s][^:]*:\s/.test(l)).length;
	it('parses every entry line, minus merged duplicates', () => {
		expect(entries.length).toBeGreaterThan(1000);
		expect(entries.length).toBeLessThanOrEqual(rawLines);
		const keys = entries.map((e) => e.en.toLowerCase());
		expect(new Set(keys).size).toBe(keys.length);
	});
	it('merges the known duplicates', () => {
		for (const k of ['Minkowski sum', 'competitive ratio', 'in-circle test']) {
			expect(entries.filter((e) => e.en === k)).toHaveLength(1);
		}
	});
	it('has no empty values and no leftover keep markers', () => {
		for (const e of entries) {
			expect(e.vi.length).toBeGreaterThan(0);
			expect(e.vi).not.toMatch(/\bkeep\b|giữ (nguyên|tên) tiếng Anh/i);
		}
		expect(entries.filter((e) => e.kept).length).toBeGreaterThan(25);
	});
	it('shows no editor note: no comment, no "not ...", no unpaired quote', () => {
		for (const e of entries) {
			expect(e.vi, e.en).not.toMatch(/#|not "/);
			expect((e.vi.match(/"/g) ?? []).length % 2, e.en).toBe(0);
		}
	});
	it('drops a comment at the end of a line', () => {
		expect(parseGlossary('a: b  # not "c"')[0]).toMatchObject({ en: 'a', vi: 'b' });
	});
	it('groups every entry exactly once in both languages', () => {
		for (const lang of ['en', 'vi'] as const) {
			const groups = groupByLetter(entries, lang);
			expect(groups.reduce((n, g) => n + g.entries.length, 0)).toBe(entries.length);
			const ids = groups.map((g) => letterId(g.letter));
			expect(new Set(ids).size).toBe(ids.length);
		}
	});
});

describe('sorting and letters', () => {
	const entries = parseGlossary(sample);
	it('sorts by the English term on the EN page', () => {
		const en = sortEntries(entries, 'en').map((e) => e.en);
		expect(en.indexOf('algorithm')).toBeLessThan(en.indexOf('brute force'));
		expect(en[0]).toBe('2-SAT');
	});
	it('sorts by the Vietnamese term on the VI page, with đ after d', () => {
		const vi = sortEntries(
			[
				{ en: 'a', vi: 'đường', kept: false, line: 1 },
				{ en: 'b', vi: 'dãy', kept: false, line: 2 },
				{ en: 'c', vi: 'e', kept: false, line: 3 },
			],
			'vi',
		).map((e) => e.vi);
		expect(vi).toEqual(['dãy', 'đường', 'e']);
	});
	it('assigns jump letters', () => {
		expect(letterOf('ánh xạ', 'vi')).toBe('A');
		expect(letterOf('đỉnh', 'vi')).toBe('Đ');
		expect(letterOf('2-SAT', 'en')).toBe('#');
		expect(letterOf('Ågren', 'en')).toBe('A');
		expect(letterOf('ứng viên', 'vi')).toBe('Ư');
		expect(letterOf('ô đơn vị', 'vi')).toBe('Ô');
		expect(letterOf('ánh xạ', 'en')).toBe('A');
		expect(letterId('Ư')).toBe('glossary-uw');
		expect(letterId('Ô')).toBe('glossary-oo');
		expect(letterId('Đ')).toBe('glossary-dd');
		expect(letterId('#')).toBe('glossary-num');
	});
	it('puts # first and Đ right after D', () => {
		const letters = groupByLetter(
			[
				{ en: 'x', vi: 'đỉnh', kept: false, line: 1 },
				{ en: 'y', vi: 'dãy', kept: false, line: 2 },
				{ en: 'z', vi: '3SUM', kept: false, line: 3 },
				{ en: 'w', vi: 'e', kept: false, line: 4 },
			],
			'vi',
		).map((g) => g.letter);
		expect(letters).toEqual(['#', 'D', 'Đ', 'E']);
	});
	it('puts Ô and Ơ after O, and Ư after U', () => {
		const letters = groupByLetter(
			[
				{ en: 'a', vi: 'ứng viên', kept: false, line: 1 },
				{ en: 'b', vi: 'upsolve', kept: false, line: 2 },
				{ en: 'c', vi: 'ô đơn vị', kept: false, line: 3 },
				{ en: 'd', vi: 'oracle', kept: false, line: 4 },
				{ en: 'e', vi: 'ơ', kept: false, line: 5 },
				{ en: 'f', vi: 'vét cạn', kept: false, line: 6 },
			],
			'vi',
		).map((g) => g.letter);
		expect(letters).toEqual(['O', 'Ô', 'Ơ', 'U', 'Ư', 'V']);
	});
	it('marks a kept cell English only when it has no Vietnamese text', () => {
		expect(viCellLang({ en: 'template', vi: 'template', kept: true, line: 1 })).toBe('en');
		expect(viCellLang({ en: 'hack', vi: 'hack / chống hack', kept: true, line: 1 })).toBe('vi');
		expect(viCellLang({ en: 'brute force', vi: 'vét cạn', kept: false, line: 1 })).toBe('vi');
	});
	it('puts no Vietnamese term under # in the real file', () => {
		const groups = groupByLetter(parseGlossary(realText), 'vi');
		const num = groups.find((g) => g.letter === '#');
		for (const e of num?.entries ?? []) expect(e.vi).toMatch(/^[0-9]/);
	});
});

describe('filter', () => {
	const entry = { en: 'segment tree', vi: 'cây phân đoạn', kept: false, line: 1 };
	const hay = searchText(entry);
	it('normalizes accents and đ', () => {
		expect(normalize('Cây Phân Đoạn')).toBe('cay phan doan');
	});
	it('matches either language, accents optional, all words required', () => {
		expect(matches(hay, '')).toBe(true);
		expect(matches(hay, 'segment')).toBe(true);
		expect(matches(hay, 'phân đoạn')).toBe(true);
		expect(matches(hay, 'phan doan')).toBe(true);
		expect(matches(hay, 'TREE cay')).toBe(true);
		expect(matches(hay, 'fenwick')).toBe(false);
		expect(matches(hay, 'segment fenwick')).toBe(false);
	});
});

import { describe, expect, it } from 'vitest';
import { pageKind, splitNoteMeta } from './page-kind';

describe('page-kind', () => {
	it('names the kind of a page, EN and VI', () => {
		expect(pageKind('practice/ladders/graphs/lca/companyqueriesi')).toBe('note');
		expect(pageKind('vi/practice/ladders/graphs/lca/companyqueriesi')).toBe('note');
		expect(pageKind('practice/ladders/graphs/lca')).toBeUndefined();
		expect(pageKind('notebook/lca-hot-sheet')).toBe('sheet');
		expect(pageKind('vi/notebook/graph-cheatsheet')).toBe('cheatsheet');
		expect(pageKind('notebook/cpp-stl-cheatsheet')).toBeUndefined();
		expect(pageKind('practice/self-checks/level-3')).toBe('self-check');
		expect(pageKind('practice/self-checks')).toBeUndefined();
	});
	it('splits the metadata list of a note and drops the title item', () => {
		const html =
			'<ul>\n<li>Tên bài: <code dir="auto">A</code></li>\n<li>Judge / nguồn: <code dir="auto">CSES</code></li>\n<li>Link gốc: <a href="https://cses.fi/x">https://cses.fi/x</a></li>\n<li>Độ khó: <code>easy</code></li>\n<li>Khác:\n<ul>\n<li>b</li>\n</ul>\n</li>\n</ul>\n<div><h2 id="a">Tóm tắt</h2></div><ul><li>x</li></ul>';
		const m = splitNoteMeta(html)!;
		expect([m.judge, m.url, m.difficulty]).toEqual(['CSES', 'https://cses.fi/x', 'easy']);
		expect(m.list).not.toContain('Tên bài');
		expect(m.list).toContain('<li>b</li>');
		expect(m.rest).toBe('\n<div><h2 id="a">Tóm tắt</h2></div><ul><li>x</li></ul>');
	});
	it('leaves a body alone that does not start with the list', () => {
		expect(splitNoteMeta('<p>x</p><h2 id="a">A</h2><ul><li>x</li></ul>')).toBeUndefined();
		expect(splitNoteMeta('<ul><li>x</li></ul>')).toBeUndefined();
	});
});

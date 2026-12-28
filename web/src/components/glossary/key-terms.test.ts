import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseGlossary } from './glossary';
import { parseKeyTerms, shortMeaning, termForms, termPages, type TopicSource } from './key-terms';

const EN = `Intro

**Key terms**

- **maximum flow:** the largest value of a flow.
- **distance** \`dist(s, v)\`: the fewest edges
  on a path.
- **parent / child:** two ends of a tree edge.
- **run:** equal neighbors.

## Next

- **not a term:** outside the block
`;
const VI = `**Thuật ngữ chính**

| Tiếng Anh | Tiếng Việt | Nghĩa |
| --- | --- | --- |
| maximum flow | luồng cực đại | giá trị lớn nhất của một luồng |
| distance | khoảng cách \`dist(s, v)\` | số cạnh ít nhất, $a \\| b$ |
| parent / child | nút cha / nút con | hai đầu của một cạnh cây |
| run | khối | các phần tử bằng nhau |

## Tiếp
`;
const pages: TopicSource[] = [
	{ id: 'topics/graphs/flow', title: 'Flow', body: EN, level: 3 },
	{ id: 'vi/topics/graphs/flow', title: 'Luồng', body: VI, level: 3 },
	{ id: 'topics/graphs/draft', title: 'Maximum Flow', body: EN, draft: true },
];

describe('parseKeyTerms', () => {
	it('reads the English list, with wrapped lines, and stops at the next heading', () => {
		expect(parseKeyTerms(EN).map((r) => r.en)).toEqual(['maximum flow', 'distance', 'parent / child', 'run']);
		expect(parseKeyTerms(EN)[1].meaning).toBe('the fewest edges on a path.');
	});
	it('reads the Vietnamese table without its header, and keeps an escaped bar', () => {
		const rows = parseKeyTerms(VI);
		expect(rows).toHaveLength(4);
		expect(rows[0]).toEqual({ en: 'maximum flow', vi: 'luồng cực đại', meaning: 'giá trị lớn nhất của một luồng' });
		expect(rows[1].meaning).toContain('$a | b$');
	});
	it('returns nothing for a page without the block', () => {
		expect(parseKeyTerms('text')).toEqual([]);
	});
});

describe('termForms and shortMeaning', () => {
	it('splits names and drops code, formulas and notes', () => {
		expect(termForms('DSU / disjoint set union (keep)')).toEqual(['dsu', 'disjoint set union']);
		expect(termForms('khoảng cách `d(s, v)`')).toEqual(['khoang cach']);
	});
	it('keeps plain text and code, drops formulas, cuts long text at a clause', () => {
		expect(shortMeaning('see [the page](../x/), **bold** `a*` *b*.')).toBe('see the page, bold `a*` b');
		expect(shortMeaning('at most $n$')).toBeUndefined();
		expect(shortMeaning(`short clause; ${'long '.repeat(60)}`)).toBe('short clause');
		expect(shortMeaning('long '.repeat(60))).toBeUndefined();
	});
});

describe('termPages', () => {
	const entries = parseGlossary('maximum flow: luồng cực đại\ndistance: khoảng cách\nchild: nút con\nrun: lượt chạy\nother: khác\n');
	it('gives the page and the meaning in the page language', () => {
		expect(termPages(entries, pages, 'en', '/cp').get('maximum flow')).toEqual({
			pages: [{ route: 'topics/graphs/flow', title: 'Flow', href: '/cp/topics/graphs/flow/' }],
			meaning: 'the largest value of a flow',
		});
		const vi = termPages(entries, pages, 'vi', '/cp/');
		expect(vi.get('maximum flow')).toMatchObject({ pages: [{ title: 'Luồng', href: '/cp/vi/topics/graphs/flow/' }], meaning: 'giá trị lớn nhất của một luồng' });
		expect(vi.get('distance')?.meaning).toBeUndefined();
	});
	it('links one word of a pair without the meaning of the pair', () => {
		expect(termPages(entries, pages, 'en', '/cp/').get('child')).toEqual({ pages: [{ route: 'topics/graphs/flow', title: 'Flow', href: '/cp/topics/graphs/flow/' }] });
	});
	it('gives no meaning when several pages define the word and none is named after it', () => {
		const more = [...pages, { ...pages[0], id: 'topics/dp/other' }, { ...pages[1], id: 'vi/topics/dp/other' }];
		const got = termPages(entries, more, 'en', '/cp/').get('maximum flow');
		expect(got?.pages).toHaveLength(2);
		expect(got?.meaning).toBeUndefined();
	});
	it('needs the note of an entry to fit the page', () => {
		const noted = parseGlossary('distance (strings): khoảng cách\ndistance (graph): khoảng cách\n');
		expect([...termPages(noted, pages, 'en', '/cp/').keys()]).toEqual(['distance (graph)']);
	});
	it('skips a term whose Vietnamese word differs, unknown terms and drafts', () => {
		const got = termPages(entries, pages, 'en', '/cp/');
		expect(got.has('run')).toBe(false);
		expect(got.has('other')).toBe(false);
	});
	it('finds many pages in the real files', () => {
		const root = new URL('../../content/docs/', import.meta.url);
		const real: TopicSource[] = ['topics', 'vi/topics'].flatMap((dir) =>
			readdirSync(new URL(`${dir}/`, root), { recursive: true, encoding: 'utf8' })
				.filter((f) => f.endsWith('.mdx'))
				.map((f) => ({ id: `${dir}/${f.replace(/(\/index)?\.mdx$/, '')}`, title: f, body: readFileSync(new URL(`${dir}/${f}`, root), 'utf8') })),
		);
		const glossary = parseGlossary(readFileSync(new URL('../../i18n/glossary.yml', import.meta.url), 'utf8'));
		for (const lang of ['en', 'vi'] as const) {
			const got = [...termPages(glossary, real, lang, '/').values()];
			expect(got.length).toBeGreaterThan(300);
			for (const p of got) expect(p.meaning ?? '').not.toMatch(/\$|\*\*|\]\(/);
		}
	});
});

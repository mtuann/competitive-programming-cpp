import { describe, expect, it } from 'vitest';
import catalog from '../../../data/problem-catalog.json';
import sidebar from '../sidebar.json';
import { firstEasyNotes, hubChildren, urlOrder, type CatalogNote, type SidebarItem } from './hub-lists';

const note = (code: string, topic: string, url: string, difficulty = 'easy'): CatalogNote => ({
	code,
	title: code,
	judge: 'CSES',
	judge_url: url,
	difficulty,
	note_path: `practice/ladders/x/${code.toLowerCase()}`,
	tutorial_path: topic,
});

describe('firstEasyNotes', () => {
	const cat = [
		note('B', 'topics/g/a', 'https://cses.fi/problemset/task/2'),
		note('A', 'topics/g/a', 'https://cses.fi/problemset/task/1/'),
		note('M', 'topics/g/a', 'https://cses.fi/problemset/task/0', 'medium'),
		note('C', 'topics/g/b', 'https://cses.fi/problemset/task/3'),
		note('Z', 'topics/g/c', 'https://cses.fi/problemset/task/9'),
		note('Y', 'topics/g/c', 'https://cses.fi/problemset/task/8'),
	];
	const bodies: Record<string, string> = {
		'topics/g/a': "{ url: 'https://cses.fi/problemset/task/0' } { url: 'https://cses.fi/problemset/task/2' } { url: 'https://cses.fi/problemset/task/1' }",
	};
	it('takes per topic, in the given order, the Easy note the page names first', () => {
		const got = firstEasyNotes(['topics/g/c', 'topics/g/a', 'topics/g/none', 'topics/g/b'], cat, (t) => bodies[t]);
		expect(got.map((g) => [g.topic, g.note.code])).toEqual([
			['topics/g/c', 'Y'], // not named on the page: by title
			['topics/g/a', 'B'], // named first (task 0 is Medium, skipped)
			['topics/g/b', 'C'],
		]);
	});
	it('stops at the limit', () => {
		expect(firstEasyNotes(['topics/g/a', 'topics/g/b', 'topics/g/c'], cat, () => '', 2)).toHaveLength(2);
	});
	it('reads URLs with trailing slashes and punctuation', () => {
		const o = urlOrder('see https://cses.fi/problemset/task/5/, then (https://cses.fi/problemset/task/6).');
		expect([...o.keys()]).toEqual(['https://cses.fi/problemset/task/5', 'https://cses.fi/problemset/task/6']);
	});
	it('finds an Easy note for real topics of the catalog', () => {
		const topics = [...new Set((catalog as CatalogNote[]).filter((n) => n.difficulty === 'easy').map((n) => n.tutorial_path))];
		const got = firstEasyNotes(topics, catalog as CatalogNote[], () => '', 1000);
		expect(got.length).toBe(topics.length);
		for (const g of got) expect(g.note.difficulty).toBe('easy');
	});
});

describe('hubChildren', () => {
	const tree: SidebarItem[] = [
		{ label: 'Start', slug: 'docs/start-here' },
		{
			label: 'Practice',
			items: [
				{ label: 'Hub', slug: 'practice' },
				{ label: 'Paths', items: [{ label: 'Overview', slug: 'practice/paths' }, { label: 'P1', slug: 'practice/paths/p1' }] },
				{ label: 'Ladders', slug: 'practice/ladders' },
				{ label: 'Out', link: 'https://example.com' },
			],
		},
	];
	it('lists the siblings of the hub entry, a sub-group by its first page', () => {
		expect(hubChildren(tree, 'practice')).toEqual(['practice/paths', 'practice/ladders']);
		expect(hubChildren(tree, '/practice/paths/')).toEqual(['practice/paths/p1']);
		expect(hubChildren(tree, 'nowhere')).toEqual([]);
	});
	it('finds the real Practice hub and the Learning Paths in sidebar.json', () => {
		const practice = hubChildren(sidebar as SidebarItem[], 'practice');
		expect(practice).toContain('practice/paths');
		expect(practice).toContain('practice/ladders');
		expect(hubChildren(sidebar as SidebarItem[], 'practice/paths').every((s) => s.startsWith('practice/paths/'))).toBe(true);
	});
});

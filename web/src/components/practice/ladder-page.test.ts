import { describe, expect, it } from 'vitest';
import levels from '../../lib/levels.json';
import {
	cheatsheetOf,
	cleanId,
	fill,
	finderSlugOfLadder,
	hotSheetOf,
	ladderOfPage,
	ladderOfTopic,
	laddersOfArea,
	notesOfLadder,
	templateHref,
	topicOfLadder,
	type AreaDef,
	type CatalogNote,
	type SidebarGroups,
} from './ladder-page';

describe('path rule', () => {
	it('drops group folders', () => {
		expect(ladderOfTopic('topics/foundations/patterns/prefix-sums')).toBe('practice/ladders/foundations/prefix-sums');
		expect(ladderOfTopic('vi/topics/graphs/two-sat/')).toBe('practice/ladders/graphs/two-sat');
		expect(ladderOfTopic('topics/graphs')).toBeUndefined();
		expect(ladderOfTopic('notebook/x')).toBeUndefined();
	});
	it('recognizes ladder pages only (not notes, not area indexes)', () => {
		expect(ladderOfPage('vi/practice/ladders/graphs/two-sat')).toBe('practice/ladders/graphs/two-sat');
		expect(ladderOfPage('practice/ladders/graphs/two-sat/giantpizza')).toBeUndefined();
		expect(ladderOfPage('practice/ladders/graphs')).toBeUndefined();
		expect(cleanId('/vi/practice/ladders/dp/lis/index.mdx')).toBe('practice/ladders/dp/lis');
	});
	it('finds the topic of a ladder', () => {
		const topics = ['topics/foundations/patterns/prefix-sums', 'topics/graphs/two-sat'];
		expect(topicOfLadder('practice/ladders/foundations/prefix-sums', topics)).toBe('topics/foundations/patterns/prefix-sums');
		expect(topicOfLadder('practice/ladders/advanced/contest-engineering', topics)).toBeUndefined();
		expect(finderSlugOfLadder('practice/ladders/graphs/two-sat')).toBe('graphs/two-sat');
	});
});

describe('hot sheet', () => {
	const sheets = [
		{ id: 'notebook/two-sat-hot-sheet', body: '' },
		{ id: 'notebook/cht-li-chao-hot-sheet', body: '<TopicCore topic="topics/dp/convex-hull-trick" />' },
		{ id: 'notebook/pfx-hot-sheet', body: "<TopicCore lang=\"en\" topic='foundations/patterns/prefix-sums'/>" },
	];
	it('prefers <leaf>-hot-sheet', () => expect(hotSheetOf('topics/graphs/two-sat', sheets)).toBe('notebook/two-sat-hot-sheet'));
	it('falls back to the TopicCore tag, with or without topics/', () => {
		expect(hotSheetOf('topics/dp/convex-hull-trick', sheets)).toBe('notebook/cht-li-chao-hot-sheet');
		expect(hotSheetOf('topics/foundations/patterns/prefix-sums', sheets)).toBe('notebook/pfx-hot-sheet');
	});
	it('does not match a longer topic path', () => expect(hotSheetOf('topics/dp/convex-hull', sheets)).toBeUndefined());
});

describe('area cheatsheet', () => {
	const areas = levels.areas as AreaDef[];
	const sidebar = levels.sidebarGroups as unknown as SidebarGroups;
	const all = () => true;
	it('uses the folder group by default', () => {
		expect(cheatsheetOf('topics/graphs/two-sat', areas, sidebar, all)).toBe('notebook/graph-cheatsheet');
	});
	it('skips a cheatsheet that does not exist', () => {
		expect(cheatsheetOf('topics/graphs/two-sat', areas, sidebar, () => false)).toBeUndefined();
	});
	it('uses the part cheatsheet of a sub-group, then the area one', () => {
		const fake: AreaDef[] = [
			{ slug: 'math', en: 'Math', vi: 'Toán', folders: ['math'], sidebarGroup: 'math', cheatsheet: 'math-cheatsheet', parts: [{ slug: 'nt', subgroups: ['Number Theory'], cheatsheet: 'number-theory-cheatsheet' }] },
		];
		const sb: SidebarGroups = { groups: { math: { subgroups: [{ label: 'Number Theory', routes: ['topics/math/sieve'] }] } } };
		expect(cheatsheetOf('topics/math/sieve', fake, sb, all)).toBe('notebook/number-theory-cheatsheet');
		expect(cheatsheetOf('topics/math/sieve', fake, sb, (r) => r === 'notebook/math-cheatsheet')).toBe('notebook/math-cheatsheet');
		expect(cheatsheetOf('topics/math/fft', fake, sb, all)).toBe('notebook/math-cheatsheet');
	});
});

describe('notes and lists', () => {
	const n = (title: string, difficulty: string, ladder = 'practice/ladders/graphs/two-sat'): CatalogNote => ({
		code: title,
		title,
		judge: 'CSES',
		judge_url: 'https://cses.fi/',
		difficulty,
		note_path: `${ladder}/${title.toLowerCase()}`,
		ladder_path: ladder,
		tutorial_path: 'topics/graphs/two-sat',
	});
	it('keeps the ladder notes, easy to hard then by title', () => {
		const list = notesOfLadder([n('Zed', 'easy'), n('Hard', 'hard'), n('Alpha', 'easy'), n('Other', 'easy', 'practice/ladders/graphs/lca'), n('Mid', 'medium')], 'practice/ladders/graphs/two-sat');
		expect(list.map((x) => x.title)).toEqual(['Alpha', 'Zed', 'Mid', 'Hard']);
	});
	it('orders the ladders of an area like the sidebar', () => {
		const ladders = ['practice/ladders/graphs/b', 'practice/ladders/graphs/a', 'practice/ladders/graphs/c', 'practice/ladders/dp/x', 'practice/ladders/graphs/a/note'];
		expect(laddersOfArea('graphs', ladders, ['topics/graphs/c', 'topics/graphs/b'])).toEqual([
			'practice/ladders/graphs/c',
			'practice/ladders/graphs/b',
			'practice/ladders/graphs/a',
		]);
	});
	it('fills labels and template links', () => {
		expect(fill('Thang bài: {topic}', '2-SAT')).toBe('Thang bài: 2-SAT');
		expect(templateHref('templates/graphs/two-sat.cpp')).toBe('https://github.com/mtuann/competitive-programming-cpp/blob/main/templates/graphs/two-sat.cpp');
	});
});

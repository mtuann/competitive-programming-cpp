import { describe, expect, it } from 'vitest';
import repo from '../../../../../data/problem-catalog.json';
import external from '../../../../../data/external-problem-catalog.json';
import { LOG_KEY, normalizeExternal, normalizeRepo, parseLog, type ExternalRow, type RepoRow } from '../../finder/finder';
import { BELTS, BELT_LINE, BELT_NAME, computeBelt, finderQuery, slugFromPageId, tierOf, type LadderItem, type Status } from './belt';

const ladder = (e: number, m: number, h: number): LadderItem[] => [
	...Array.from({ length: e }, (_, i) => ({ id: `e${i}`, tier: 'easy' as const })),
	...Array.from({ length: m }, (_, i) => ({ id: `m${i}`, tier: 'medium' as const })),
	...Array.from({ length: h }, (_, i) => ({ id: `h${i}`, tier: 'hard' as const })),
];
const solve = (ids: string[], status: Status = 'solved') => Object.fromEntries(ids.map((id) => [id, status])) as Record<string, Status>;

describe('computeBelt, fraction mode', () => {
	const items = ladder(3, 4, 3); // 10 problems

	it('no data: empty belt, nothing breaks', () => {
		const r = computeBelt(items, {});
		expect(r).toMatchObject({ belt: 'none', solved: 0, total: 10, stripes: 0, fraction: 0, next: 'white' });
		expect(computeBelt([], {}).belt).toBe('none');
	});

	it('todo and attempted do not count; reviewed does', () => {
		expect(computeBelt(items, solve(['e0', 'e1'], 'attempted')).belt).toBe('none');
		expect(computeBelt(items, solve(['e0', 'e1'], 'attempted')).attempted).toBe(2);
		expect(computeBelt(items, solve(['e0'], 'todo')).belt).toBe('none');
		expect(computeBelt(items, solve(['e0'], 'reviewed')).belt).toBe('white');
	});

	it('climbs white → yellow → green → blue → brown → black by fraction', () => {
		const ids = items.map((i) => i.id);
		const beltAt = (k: number) => computeBelt(items, solve(ids.slice(0, k))).belt;
		expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(beltAt)).toEqual(['white', 'yellow', 'yellow', 'green', 'green', 'blue', 'blue', 'brown', 'brown', 'black']);
	});

	it('stripes count progress toward the next belt, never at black', () => {
		const big = ladder(10, 10, 0); // 20 problems: yellow at 4, green at 8
		const ids = big.map((i) => i.id);
		expect(computeBelt(big, solve(ids.slice(0, 4))).stripes).toBe(0);
		expect(computeBelt(big, solve(ids.slice(0, 7))).stripes).toBe(3);
		expect(computeBelt(big, solve(ids)).stripes).toBe(0);
		expect(computeBelt(big, solve(ids)).next).toBeUndefined();
	});

	it('ignores statuses of problems that are not on this ladder', () => {
		expect(computeBelt(items, solve(['x:other', 'r:FOO'])).belt).toBe('none');
	});
});

describe('computeBelt, tiers mode', () => {
	const items = ladder(4, 4, 2);
	const r = (ids: string[]) => computeBelt(items, solve(ids), 'tiers').belt;

	it('earns belts by tier', () => {
		expect(r([])).toBe('none');
		expect(r(['h0'])).toBe('white');
		expect(r(['e0', 'e1'])).toBe('yellow');
		expect(r(['e0', 'e1', 'e2', 'e3'])).toBe('green');
		expect(r(['e0', 'e1', 'e2', 'e3', 'm0', 'm1'])).toBe('blue');
		expect(r(['e0', 'e1', 'e2', 'e3', 'm0', 'm1', 'm2', 'm3'])).toBe('brown');
		expect(r(items.map((i) => i.id))).toBe('black');
	});

	it('an empty tier counts as done', () => {
		const noEasy = ladder(0, 2, 1);
		expect(computeBelt(noEasy, solve(['m0']), 'tiers').belt).toBe('blue');
	});

	it('Hard solves alone do not skip the Easy tier', () => {
		expect(r(['h0', 'h1'])).toBe('white');
	});
});

describe('texts and helpers', () => {
	it('has a name and an encouraging line for every belt in both languages', () => {
		for (const lang of ['en', 'vi'] as const)
			for (const b of BELTS) {
				expect(BELT_NAME[lang][b]).toBeTruthy();
				expect(BELT_LINE[lang][b]).toBeTruthy();
			}
	});

	it('maps Finder difficulties to tiers', () => {
		expect(['easy', 'easy-medium', 'medium', 'medium-hard', 'theory', 'hard', 'very-hard', ''].map(tierOf)).toEqual([
			'easy',
			'easy',
			'medium',
			'medium',
			'medium',
			'hard',
			'hard',
			'medium',
		]);
	});

	it('finds the Finder topic slug from a page id', () => {
		expect(slugFromPageId('topics/foundations/patterns/prefix-sums')).toBe('foundations/prefix-sums');
		expect(slugFromPageId('vi/topics/graphs/lca')).toBe('graphs/lca');
		expect(slugFromPageId('vi/topics/foundations/thinking/fix-one-variable')).toBe('foundations/fix-one-variable');
		expect(slugFromPageId('practice/ladders/graphs/lca')).toBe('graphs/lca');
		expect(slugFromPageId('practice/ladders/graphs/lca/lcaqueries')).toBeUndefined();
		expect(slugFromPageId('topics/graphs')).toBeUndefined();
		expect(finderQuery('graphs/lca')).toBe('?area=graphs&topic=graphs%2Flca');
	});

	it('reads the exact storage format the Finder writes', () => {
		expect(LOG_KEY).toBe('cp-finder-log-v1');
		const item = normalizeRepo((repo as RepoRow[])[0], '/', 'en');
		const log = parseLog(JSON.stringify({ [item.id]: 'solved', junk: 'bogus' })) as Record<string, Status>;
		expect(computeBelt([{ id: item.id, tier: 'easy' }], log).belt).toBe('black');
	});

	it('every topic page with a ladder gets problems from the catalogs', () => {
		const slugs = new Set<string>();
		for (const row of repo as RepoRow[]) normalizeRepo(row, '/', 'en').slugs.forEach((s) => slugs.add(s));
		for (const row of external as ExternalRow[]) normalizeExternal(row).slugs.forEach((s) => slugs.add(s));
		for (const id of ['topics/foundations/patterns/prefix-sums', 'topics/graphs/lca', 'topics/dp/knapsack-family', 'topics/strings/kmp'])
			expect(slugs.has(slugFromPageId(id)!), id).toBe(true);
	});
});

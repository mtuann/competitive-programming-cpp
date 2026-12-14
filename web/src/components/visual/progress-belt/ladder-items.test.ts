import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { ladderEntries, resolveRoute } from './ladder-items';
import { computeBelt, itemStatus } from './belt';

const page = `# T

## Practice Ladder

Intro text with url: 'https://not-a-list.example' outside any list.

<ProblemList
	title="Easy"
	problems={[
		{ judge: 'Repo', name: 'Bench', url: '../../../practice/ladders/advanced/x/bench/', note: 'a' },
		{ judge: 'CSES', name: "It's", url: 'https://cses.fi/problemset/task/1068' },
	]}
/>

<ProblemList title="Medium" problems={[{ judge: 'Codeforces', name: 'A', url: 'https://codeforces.com/problemset/problem/1/A' }]} />

<ProblemList title="Hard" problems={[]} />

## Summary

<ProblemList title="Easy" problems={[{ judge: 'X', name: 'not ladder', url: 'https://x.example/1' }]} />
`;

describe('ladderEntries', () => {
	it('reads the Easy / Medium / Hard lists of the Practice Ladder section only', () => {
		expect(ladderEntries(page)).toEqual([
			{ tier: 'easy', url: '../../../practice/ladders/advanced/x/bench/' },
			{ tier: 'easy', url: 'https://cses.fi/problemset/task/1068' },
			{ tier: 'medium', url: 'https://codeforces.com/problemset/problem/1/A' },
		]);
	});
	it('gives nothing without the section', () => {
		expect(ladderEntries('# T\n\n## Other\n')).toEqual([]);
	});
	it('counts the quantum-algorithms ladder (2 Easy repo benchmarks, 2 Medium Codeforces problems)', () => {
		const file = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../content/docs/topics/advanced/quantum-algorithms.mdx');
		const tiers = ladderEntries(readFileSync(file, 'utf-8')).map((e) => e.tier);
		expect(tiers.filter((t) => t === 'easy').length).toBe(2);
		expect(tiers.filter((t) => t === 'medium').length).toBe(2);
	});
});

describe('resolveRoute', () => {
	it('resolves a repo note link against the topic route', () => {
		expect(resolveRoute('topics/advanced/x', '../../../practice/ladders/advanced/x/bench/')).toBe('practice/ladders/advanced/x/bench');
		expect(resolveRoute('topics/foundations/patterns/prefix-sums', '../../../../practice/ladders/foundations/prefix-sums/a/')).toBe(
			'practice/ladders/foundations/prefix-sums/a',
		);
	});
	it('ignores absolute links', () => {
		expect(resolveRoute('topics/a/b', 'https://cses.fi/x')).toBeUndefined();
	});
});

describe('alternative ids', () => {
	it('an item is solved when any of its ids is solved', () => {
		const item = { id: 'x:a', tier: 'easy' as const, alt: ['u:https://cses.fi/problemset/task/1068'] };
		expect(itemStatus(item, { 'u:https://cses.fi/problemset/task/1068': 'solved' })).toBe('solved');
		expect(computeBelt([item], { 'u:https://cses.fi/problemset/task/1068': 'reviewed' }).solved).toBe(1);
		expect(computeBelt([item], { 'x:a': 'attempted' }).attempted).toBe(1);
		expect(computeBelt([item], {}).solved).toBe(0);
	});
});

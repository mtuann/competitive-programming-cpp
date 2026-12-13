import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractTopicCore, rebaseLink, topicCoreNodes } from './remark-topic-core.mjs';

const docs = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../content/docs');

const EN = `---
title: "X"
---

## Summary

\`\`\`cpp
**Core to know by heart:**
\`\`\`

<Aside type="tip" title="X: contest checklist">

**Core to know by heart:**

\`\`\`cpp
int x = 1; // keep
\`\`\`

**Before submitting:**

- check

**Limits ↔ complexity:** $n \\le 10^5$ → $O(n \\log n)$
([numbers](#how-far-it-scales)), see [binary search](../binary-search/#check).

</Aside>
`;

describe('extractTopicCore', () => {
	it('takes the core block and the whole limits paragraph, skipping labels inside code', () => {
		const { core, limits } = extractTopicCore(EN, 'en');
		expect(core).toBe('**Core to know by heart:**\n\n```cpp\nint x = 1; // keep\n```');
		expect(limits).toBe(
			'**Limits ↔ complexity:** $n \\le 10^5$ → $O(n \\log n)$\n([numbers](#how-far-it-scales)), see [binary search](../binary-search/#check).',
		);
	});
	it('uses the Vietnamese labels on VI pages', () => {
		const vi = '**Đoạn code cần thuộc:**\n\n```cpp\nf();\n```\n\n**Giới hạn ↔ độ phức tạp:** nhỏ.\n';
		expect(extractTopicCore(vi, 'vi')).toEqual({ core: '**Đoạn code cần thuộc:**\n\n```cpp\nf();\n```', limits: '**Giới hạn ↔ độ phức tạp:** nhỏ.' });
		expect(extractTopicCore(vi, 'en')).toEqual({ core: null, limits: null });
	});
	it('returns only the limits line when there is no core block', () => {
		expect(extractTopicCore('**Limits ↔ complexity:** small.\n</Aside>\n', 'en')).toEqual({ core: null, limits: '**Limits ↔ complexity:** small.' });
	});
});

describe('rebaseLink', () => {
	const topic = 'topics/foundations/patterns/prefix-sums';
	const page = 'notebook/prefix-sums-hot-sheet';
	it('points in-page anchors at the topic page', () => {
		expect(rebaseLink('#how-far-it-scales', topic, page)).toBe('../../topics/foundations/patterns/prefix-sums/#how-far-it-scales');
	});
	it('resolves relative links against the topic route', () => {
		expect(rebaseLink('../binary-search/#check', topic, page)).toBe('../../topics/foundations/patterns/binary-search/#check');
		expect(rebaseLink('../../../graphs/bfs-dfs/', topic, page)).toBe('../../topics/graphs/bfs-dfs/');
	});
	it('keeps absolute links', () => {
		expect(rebaseLink('https://cses.fi/problemset/task/1646', topic, page)).toBe('https://cses.fi/problemset/task/1646');
		expect(rebaseLink('/competitive-programming-cpp/x/', topic, page)).toBe('/competitive-programming-cpp/x/');
	});
});

describe('topicCoreNodes', () => {
	it('parses the label, the code block and the limits paragraph with math and rebased links', () => {
		const nodes: any[] = topicCoreNodes(EN, 'en', 'foundations/patterns/prefix-sums', 'notebook/prefix-sums-hot-sheet');
		expect(nodes.map((n) => n.type)).toEqual(['paragraph', 'code', 'paragraph']);
		expect(nodes[0].children[0].type).toBe('strong');
		expect(nodes[1]).toMatchObject({ lang: 'cpp', value: 'int x = 1; // keep' });
		const kinds = nodes[2].children.map((c: any) => c.type);
		expect(kinds).toContain('inlineMath');
		const links = nodes[2].children.filter((c: any) => c.type === 'link').map((c: any) => c.url);
		expect(links).toEqual([
			'../../topics/foundations/patterns/prefix-sums/#how-far-it-scales',
			'../../topics/foundations/patterns/binary-search/#check',
		]);
		expect(nodes.every((n) => n.position === undefined)).toBe(true);
	});
	it('fails with a clear message when the topic has neither part', () => {
		expect(() => topicCoreNodes('## Nothing\n', 'vi', 'a/b', 'notebook/b-hot-sheet', 'vi/notebook/b-hot-sheet.mdx')).toThrow(
			/TopicCore topic="a\/b" \/> in vi\/notebook\/b-hot-sheet\.mdx: the VI topic page has neither/,
		);
	});
	it('finds a core block or a limits line on every topic page that names one', () => {
		for (const [dir, lang] of [['topics', 'en'], ['vi/topics', 'vi']] as const) {
			const walk = (d: string): string[] =>
				fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.mdx') ? [path.join(d, e.name)] : []));
			for (const f of walk(path.join(docs, dir))) {
				const src = fs.readFileSync(f, 'utf8');
				const { core } = extractTopicCore(src, lang);
				const label = lang === 'en' ? '**Core to know by heart:**' : '**Đoạn code cần thuộc:**';
				if (src.includes(`\n${label}\n`)) expect(core, f).not.toBeNull();
				if (core) expect(core.trimEnd().endsWith('```') || core.trimEnd().endsWith('~~~'), f).toBe(true);
			}
		}
	});
});

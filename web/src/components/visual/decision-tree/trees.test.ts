import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { G, layoutTree, textWidth, wrap } from './layout';
import { trees } from './trees';
import { isLeaf, leafTopics, type TreeNode } from './types';

const docs = fileURLToPath(new URL('../../../content/docs/', import.meta.url));
const page = (id: string, vi = false) => `${docs}${vi ? 'vi/' : ''}topics/${id}.mdx`;
const titleOf = (id: string) => /^title:\s*"?(.+?)"?\s*$/m.exec(readFileSync(page(id), 'utf8'))?.[1] ?? id;

const nodes = (n: TreeNode): TreeNode[] => (isLeaf(n) ? [n] : [n, ...n.answers.flatMap((a) => nodes(a.to))]);

describe('area decision trees', () => {
	it('has a tree for every core area and the audited extra areas', () => {
		for (const area of ['foundations', 'data-structures', 'graphs', 'dp', 'greedy', 'math', 'combinatorics', 'strings', 'geometry', 'advanced']) {
			expect(trees[area], area).toBeDefined();
			expect(trees[area].area).toBe(area);
			expect(existsSync(`${docs}topics/${area}.mdx`), `overview page of ${area}`).toBe(true);
		}
	});

	for (const [name, spec] of Object.entries(trees)) {
		describe(name, () => {
			it('every leaf links to an existing topic page, in EN and VI', () => {
				const ids = leafTopics(spec.root);
				expect(ids.length).toBeGreaterThan(0);
				for (const id of ids) {
					expect(existsSync(page(id)), `topics/${id}.mdx`).toBe(true);
					expect(existsSync(page(id, true)), `vi/topics/${id}.mdx`).toBe(true);
				}
			});

			it('mostly points inside its own area', () => {
				const ids = leafTopics(spec.root);
				const own = ids.filter((id) => id.split('/')[0] === spec.area).length;
				expect(own / ids.length).toBeGreaterThanOrEqual(0.5);
			});

			it('every question has 2 to 8 answers, and every text is set in both languages', () => {
				for (const n of nodes(spec.root)) {
					if (isLeaf(n)) {
						expect(n.topics.length).toBeGreaterThan(0);
						if (n.note) expect(n.note.en && n.note.vi).toBeTruthy();
						continue;
					}
					expect(n.answers.length).toBeGreaterThanOrEqual(2);
					expect(n.answers.length).toBeLessThanOrEqual(8);
					expect(n.q.en && n.q.vi).toBeTruthy();
					for (const a of n.answers) expect(a.a.en && a.a.vi, a.a.en).toBeTruthy();
				}
				expect(spec.title.en && spec.title.vi).toBeTruthy();
			});

			it('MDX-safe text: no bare <= or <digit', () => {
				const all = JSON.stringify(spec);
				expect(all).not.toMatch(/<=|<\d/);
			});

			for (const lang of ['en', 'vi'] as const) {
				it(`${lang} layout: fits the content column and nothing overlaps`, () => {
					const L = layoutTree(spec.root, lang, titleOf);
					expect(L.width).toBeLessThanOrEqual(740);
					const boxes = [
						...L.questions.map((b) => ({ ...b, k: 'q' })),
						...L.leaves.map((b) => ({ ...b, k: 'leaf' })),
						...L.tags.map((b) => ({ ...b, k: 'tag' })),
					];
					for (let i = 0; i < boxes.length; i++)
						for (let j = i + 1; j < boxes.length; j++) {
							const a = boxes[i];
							const b = boxes[j];
							const overlap = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
							expect(overlap, `${a.k} ${JSON.stringify(a).slice(0, 60)} vs ${b.k}`).toBe(false);
						}
					for (const c of L.leaves) for (const ch of c.chips) expect(ch.x + ch.w).toBeLessThanOrEqual(c.x + c.w);
					for (const q of L.questions)
						for (const line of q.lines) expect(textWidth(line, G.qFont)).toBeLessThanOrEqual(G.qw - 2 * G.qPoint - 8);
				});
			}
		});
	}
});

describe('wrap', () => {
	it('keeps every line under the width unless one word is longer', () => {
		const lines = wrap('Range adds first, the array is read once at the end', 120, 12);
		expect(lines.length).toBeGreaterThan(1);
		for (const l of lines) expect(textWidth(l, 12)).toBeLessThanOrEqual(120);
		expect(wrap('', 100, 12)).toEqual(['']);
	});
});

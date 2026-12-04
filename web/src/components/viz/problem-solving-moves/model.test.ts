import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { layoutTree } from '../../visual/decision-tree/layout';
import { isLeaf, leafTopics, type TreeNode } from '../../visual/decision-tree/types';
import { classStrip, inputAndPrefix, remainderStrip, scanAt } from './figures';
import { answerByClass, brute, byClass, EXAMPLE_A, fixOne, pairs, prefix, remainders, SAMPLE_A } from './model';
import { stuckTree } from './tree';

function rng(seed: number) {
	let s = seed;
	return (m: number) => {
		s = (s * 1103515245 + 12345) % 2 ** 31;
		return s % m;
	};
}

describe('Subarray Divisibility model', () => {
	it('the three counts agree on random arrays with negative values', () => {
		for (let seed = 1; seed <= 500; seed++) {
			const r = rng(seed);
			const a = Array.from({ length: 1 + r(8) }, () => r(21) - 10);
			const want = brute(a);
			expect(fixOne(a).at(-1)!.total).toBe(want);
			expect(answerByClass(a)).toBe(want);
		}
	});

	it('official sample: answer 1', () => {
		expect(brute(SAMPLE_A)).toBe(1);
		expect(prefix(SAMPLE_A)).toEqual([0, 3, 4, 6, 13, 17]);
		expect(remainders(SAMPLE_A)).toEqual([0, 3, 4, 1, 3, 2]);
	});

	it('worked example: the numbers the page prints', () => {
		expect(EXAMPLE_A).toEqual([-5, 3, 3, 2, -2, 5]);
		expect(prefix(EXAMPLE_A)).toEqual([0, -5, -2, 1, 3, 1, 6]);
		expect(remainders(EXAMPLE_A)).toEqual([0, 1, 4, 1, 3, 1, 0]);
		expect(remainders(EXAMPLE_A, true)).toEqual([0, -5, -2, 1, 3, 1, 0]);
		expect(brute(EXAMPLE_A)).toBe(4);
		expect(fixOne(EXAMPLE_A).map((r) => r.added)).toEqual([0, 0, 1, 0, 2, 1]);
		expect(fixOne(EXAMPLE_A).map((r) => r.total)).toEqual([0, 0, 1, 1, 3, 4]);
		expect(byClass(EXAMPLE_A).map((c) => [c.rem, c.members.length, c.pairs])).toEqual([
			[0, 2, 1],
			[1, 3, 3],
			[3, 1, 0],
			[4, 1, 0],
		]);
		expect(pairs(EXAMPLE_A).map((p) => [p.l, p.r, p.sum])).toEqual([
			[1, 6, 6],
			[2, 3, 6],
			[2, 5, 6],
			[4, 5, 0],
		]);
	});

	it('trap: the raw C++ remainder splits class 1 and counts 2 instead of 4', () => {
		expect(fixOne(EXAMPLE_A, true).at(-1)!.total).toBe(2);
		expect(answerByClass(EXAMPLE_A, true)).toBe(2);
	});

	it('trap: forgetting P[0] loses the subarrays that start at 1', () => {
		// pairs with i = 0: only (0, 6)
		expect(pairs(EXAMPLE_A).filter((p) => p.i === 0).length).toBe(1);
	});

	it('confusions: i <= j, missing P[0], complement', () => {
		const cls = byClass(EXAMPLE_A).map((c) => c.members.length);
		expect(cls.reduce((s, c) => s + ((c + 1) * c) / 2, 0)).toBe(11);
		expect(answerByClass(EXAMPLE_A) - pairs(EXAMPLE_A).filter((p) => p.i === 0).length).toBe(3);
		expect((7 * 6) / 2 - brute(EXAMPLE_A)).toBe(17);
		expect(fixOne([5]).at(-1)!.total).toBe(1);
		expect(answerByClass([0, 0, 0, 0])).toBe(10);
		// the regions of a circle cut by all chords: 1 + C(n,2) + C(n,4)
		const c = (n: number, k: number): number => (k < 0 || k > n ? 0 : k === 0 ? 1 : (c(n - 1, k - 1) * n) / k);
		expect([1, 2, 3, 4, 5, 6].map((n) => 1 + c(n, 2) + c(n, 4))).toEqual([1, 2, 4, 8, 16, 31]);
	});

	it('pigeonhole: n + 1 prefixes in n classes, so the answer is never 0', () => {
		for (let seed = 1; seed <= 300; seed++) {
			const r = rng(seed);
			const a = Array.from({ length: 1 + r(8) }, () => r(41) - 20);
			expect(brute(a)).toBeGreaterThanOrEqual(1);
		}
	});
});

describe('hub figures', () => {
	it('figures print the model numbers', () => {
		expect(inputAndPrefix('en').P.values).toEqual([0, -5, -2, 1, 3, 1, 6]);
		const rs = remainderStrip('en');
		expect(rs.rem.values).toEqual([0, 1, 4, 1, 3, 1, 0]);
		expect(Object.entries(rs.raw.marks).filter(([, m]) => m === 'bad').map(([k]) => +k)).toEqual([1, 2]);
		expect(scanAt('en', 5).title).toBe('j = 5, remainder 1: +2, total 3');
		expect(scanAt('en', 5).arcs).toEqual([
			{ from: 1, to: 5 },
			{ from: 3, to: 5 },
		]);
		expect(scanAt('en', 6).title).toBe('j = 6, remainder 0: +1, total 4');
		expect(classStrip('en').caption).toBe('class 0: 2 prefixes, 1 pair; class 1: 3 prefixes, 3 pairs');
		expect(classStrip('vi').caption).toBe('lớp 0: 2 tiền tố, 1 cặp; lớp 1: 3 tiền tố, 3 cặp');
	});
});

const docs = fileURLToPath(new URL('../../../content/docs/', import.meta.url));
const nodes = (n: TreeNode): TreeNode[] => (isLeaf(n) ? [n] : [n, ...n.answers.flatMap((a) => nodes(a.to))]);

describe('stuck tree', () => {
	it('every leaf is an existing EN topic page', () => {
		for (const id of leafTopics(stuckTree.root)) expect(existsSync(`${docs}topics/${id}.mdx`), id).toBe(true);
	});
	it('2..8 answers per question, both languages, MDX-safe', () => {
		for (const n of nodes(stuckTree.root)) {
			if (isLeaf(n)) continue;
			expect(n.answers.length).toBeGreaterThanOrEqual(2);
			expect(n.answers.length).toBeLessThanOrEqual(8);
			for (const a of n.answers) expect(a.a.en && a.a.vi).toBeTruthy();
		}
		expect(JSON.stringify(stuckTree)).not.toMatch(/<=|<\d/);
	});
	it('lays out in both languages', () => {
		for (const lang of ['en', 'vi'] as const) expect(layoutTree(stuckTree.root, lang, (id) => id).width).toBeGreaterThan(0);
	});
});

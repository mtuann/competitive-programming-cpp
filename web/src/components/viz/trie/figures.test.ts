import { describe, expect, it } from 'vitest';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { seeded, stepsOf } from '../kit/stepper/demo';
import { collect } from '../kit/types';
import { DICT, MOD, triePageDemo, WC_CODE, WC_LINES, wordCombBrute, wordCombDemo, type WcResult } from './demos';
import { NODE_BYTES, SCALE, numbers, overview, overviewTrie, trieSteps, wcSteps } from './figures';

const last = <F,>(steps: { state: F }[]) => steps[steps.length - 1].state;

describe('trie page: numbers printed in the text', () => {
	it('overview: apple apply apt bat', () => {
		const t = overviewTrie();
		expect(t.nodes.length).toBe(11); // "", a, ap, app, appl, apple, apply, apt, b, ba, bat
		expect(t.nodes[t.find('ap')].pass).toBe(3);
		expect(t.nodes[0].pass).toBe(4);
		expect('apple apply apt bat'.replace(/ /g, '').length).toBe(16); // total length 16
		for (const lang of ['en', 'vi'] as const) expect(overview(lang).tree.nodes.length).toBe(11);
	});

	it('worked example: dictionary ab abab c cb', () => {
		const st = collect(triePageDemo.run(triePageDemo.example, 'en'), 400);
		const r = last(st).result as { nodes: { word: string; pass: number; end: number }[]; found: boolean[] };
		expect(r.nodes.length).toBe(7);
		expect(r.nodes.map((x) => x.word)).toEqual(['', 'a', 'ab', 'aba', 'abab', 'c', 'cb']);
		expect(r.nodes.map((x) => x.pass)).toEqual([4, 2, 2, 1, 1, 2, 1]);
		expect(r.nodes.map((x) => x.end)).toEqual([0, 0, 1, 0, 1, 1, 1]);
		expect(r.found).toEqual([true, false, false]); // ab yes, aba prefix only, ca no edge
		expect(DICT.join('').length).toBe(9); // total length 9, so at most 10 nodes
		const idx = trieSteps();
		expect(idx.endAb).toBeLessThan(idx.followAbab);
		expect(idx.followAbab).toBeLessThan(idx.endAbab);
		expect(idx.prefixAba).toBeLessThan(idx.noEdgeCa);
		expect(idx.total).toBeGreaterThanOrEqual(8);
		expect(idx.total).toBeLessThanOrEqual(80);
	});

	it('word combinations: sample ababc gives dp = [2, 0, 1, 0, 1, 1]', () => {
		const st = stepsOf(wordCombDemo, wordCombDemo.example, 'en');
		const r = last(st).result as unknown as WcResult;
		expect(r.dp).toEqual([2, 0, 1, 0, 1, 1]);
		expect(r.nodes).toBe(7);
		expect(r.walked).toBe(11); // i=4: 1, i=3: 1, i=2: 3, i=1: 1, i=0: 5
		const idx = wcSteps();
		expect(idx.stop3).toBeLessThan(idx.word2);
		expect(idx.word2).toBeLessThan(idx.word0b);
		expect(idx.total).toBeGreaterThanOrEqual(8);
		expect(idx.total).toBeLessThanOrEqual(80);
	});

	it('How Far It Scales: memory and operation counts', () => {
		const x = numbers();
		expect(NODE_BYTES).toBe(112);
		expect(x.maxNodes).toBe(1_000_001);
		expect(x.trieBytes).toBe(112_000_112); // about 112 MB of 256 MB
		expect(x.cap).toBe(1_048_576);
		expect(x.peakBytes).toBe(176_160_768); // about 176 MB during the last reallocation
		expect(x.bruteOps).toBe(5e9);
		expect(x.walkOps).toBe(12_502_500);
		expect(x.dpBytes).toBe(40_008);
		expect(SCALE.map((r) => [r.brute, r.trie])).toEqual([
			[1_000_000, 15_050],
			[100_000_000, 600_500],
			[5_000_000_000, 13_502_500],
		]);
	});
});

describe('trie page demos', () => {
	it('contracts', () => {
		checkDemoContract(expect, triePageDemo, { minSteps: 8, maxSteps: 80 });
		checkDemoContract(expect, wordCombDemo, { minSteps: 8, maxSteps: 80 });
	});

	it('code panel lines exist', () => {
		for (const [k, v] of Object.entries(WC_LINES)) {
			expect(v, k).toBeGreaterThan(0);
			expect(v, k).toBeLessThanOrEqual(WC_CODE.split('\n').length);
		}
	});

	it('word combinations walk = brute force on random inputs', () => {
		const rnd = seeded(7);
		for (let round = 0; round < 200; round += 1) {
			const x = wordCombDemo.random(rnd);
			const r = last(stepsOf(wordCombDemo, x, 'en')).result as unknown as WcResult;
			expect(r.dp).toEqual(wordCombBrute(x.s, x.words));
		}
		const r = last(stepsOf(wordCombDemo, { s: 'aaaaaaaaaaaa', words: ['a', 'aa', 'a'] }, 'en')).result as unknown as WcResult;
		expect(r.dp[0]).toBe(wordCombBrute('aaaaaaaaaaaa', ['a', 'aa', 'a'])[0] % MOD); // duplicate words count twice
	});

	it('guided exercise and mistake answers', () => {
		expect(wordCombBrute('aaaa', ['a', 'aa'])).toEqual([5, 3, 2, 1, 1]);
		expect(wordCombBrute('abab', ['ab', 'ba', 'aba'])).toEqual([1, 0, 1, 0, 1]);
		expect(wordCombBrute('abba', ['ab', 'aa', 'b'])[0]).toBe(0);
	});

	it('parse errors', () => {
		expect(wordCombDemo.parse({ s: 'ABC', words: 'a' }).ok).toBe(false);
		expect(wordCombDemo.parse({ s: 'abc', words: '' }).ok).toBe(false);
		expect(wordCombDemo.parse({ s: 'abcabcabcabca', words: 'a' }).ok).toBe(false);
		expect(wordCombDemo.parse({ s: 'abc', words: 'a b' }).ok).toBe(true);
	});
});

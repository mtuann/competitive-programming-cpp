import { describe, expect, test } from 'vitest';
import { collect } from '../kit/types';
import { bruteMatches, run, sortMatches } from './aho';
import { CE, CODE, counterexample, counterexampleData, exampleSteps, overview, scale, stepFigure } from './figures';

const byPrefix = (nodes: { prefix: string; id: number }[]) => new Map(nodes.map((n) => [n.prefix, n.id]));

describe('Aho-Corasick page: numbers printed on the page', () => {
	test('worked example he, she, his, hers / ushers', () => {
		const st = exampleSteps();
		const nodes = st.built.state.nodes;
		expect(nodes.length).toBe(10);
		const id = byPrefix(nodes);
		const link = (p: string) => nodes[nodes[id.get(p)!].link!].prefix;
		// every failure link the page prints
		expect(link('h')).toBe('');
		expect(link('s')).toBe('');
		expect(link('he')).toBe('');
		expect(link('hi')).toBe('');
		expect(link('sh')).toBe('h');
		expect(link('she')).toBe('he');
		expect(link('his')).toBe('s');
		expect(link('her')).toBe('');
		expect(link('hers')).toBe('s');
		const out = (p: string) => nodes[id.get(p)!].out;
		expect(out('she')).toBe(2);
		expect(out('he')).toBe(1);
		expect(out('hers')).toBe(1);
		expect(out('his')).toBe(1);
		// output links: only she -> he is not to the root
		expect(nodes.filter((n) => n.id !== 0 && n.dict).map((n) => [n.prefix, nodes[n.dict!].prefix])).toEqual([['she', 'he']]);
		// the link of "she" is computed from link(sh) = h
		expect(st.linkShe.args).toMatchObject({ lv: 'h', linku: 'he' });
		// scan of ushers
		expect(st.scanShe.state.pos).toBe(3);
		expect(st.scanShe.state.reported.map((v) => nodes[v].prefix)).toEqual(['she', 'he']);
		expect(st.scanR.state.pos).toBe(4);
		expect(st.scanR.args).toMatchObject({ from: 'she', via: 'she → he' });
		expect(nodes[st.scanR.state.active!].prefix).toBe('her');
		expect(st.scanHers.state.reported.map((v) => nodes[v].prefix)).toEqual(['hers']);
		const matches = sortMatches(st.done.state.matches).map((m) => `${m.word}@${m.start}`);
		expect(matches).toEqual(['she@1', 'he@2', 'hers@2']);
		expect(st.total).toBeLessThanOrEqual(80);
		for (const name of ['trie', 'linkShe', 'built', 'scanShe', 'scanR', 'scanHers'] as const) {
			expect(stepFigure(name, 'vi').title.length).toBeGreaterThan(0);
		}
		expect(overview('en').allDict).toBe(true);
	});

	test('counterexample: ba, a in ba', () => {
		const { final, own, pushed } = counterexampleData();
		const id = byPrefix(final.nodes);
		expect(own[id.get('a')!]).toBe(0);
		expect(pushed[id.get('a')!]).toBe(1);
		expect(own[id.get('ba')!]).toBe(1);
		expect(own[id.get('b')!]).toBe(1);
		expect(sortMatches(bruteMatches(CE.patterns, CE.text)).map((m) => m.word)).toEqual(['ba', 'a']);
		expect(counterexample('vi').nodes.length).toBe(4);
	});

	test('the model matches brute force on more inputs from the page', () => {
		for (const [p, t] of [
			[['a', 'aa', 'aaa', 'aaaa'], 'aaaaa'],
			[['abd', 'abcabd', 'bd', 'd'], 'abcabd'],
		] as [string[], string][]) {
			const f = collect(run(p, t, CODE)).at(-1)!.state;
			expect(sortMatches(f.matches)).toEqual(sortMatches(bruteMatches(p, t)));
		}
		// counts 5 4 3 2 for a, aa, aaa, aaaa in aaaaa
		const m = bruteMatches(['a', 'aa', 'aaa', 'aaaa'], 'aaaaa');
		expect(['a', 'aa', 'aaa', 'aaaa'].map((w) => m.filter((x) => x.word === w).length)).toEqual([5, 4, 3, 2]);
	});

	test('how far it scales', () => {
		const s = scale();
		expect(s.NODE).toBe(112);
		expect(s.trieBytes).toBe(56_000_112);
		expect(s.rows.map((r) => r.perPattern)).toEqual([1e7 + 5e5, 1e8 + 5e5, 1e9 + 5e5, 5e10 + 5e5]);
		expect(s.rows[0].aho).toBe(13_100_026);
	});
});

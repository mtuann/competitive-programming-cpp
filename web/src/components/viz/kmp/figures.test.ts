import { describe, expect, test } from 'vitest';
import { collect } from '../kit/types';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { bruteMatches, brutePrefix, kmpSearch, prefixFunction } from '../engines/strings/types';
import { kmpPagePrefixDemo, kmpPageSearchDemo, PI_EXAMPLE, SEARCH_EXAMPLE } from './demos';
import { counterexample, overview, piSteps, scale, searchSteps } from './figures';

describe('KMP page demos', () => {
	test('engine contract', () => {
		checkDemoContract(expect, kmpPagePrefixDemo, { minSteps: 8, maxSteps: 120 });
		checkDemoContract(expect, kmpPageSearchDemo, { minSteps: 8, maxSteps: 120 });
	});
	test('open on the worked examples', () => {
		expect(kmpPagePrefixDemo.example).toBe('ababaca');
		expect(kmpPageSearchDemo.example).toEqual({ text: 'abababcababab', pattern: 'abab' });
	});
});

describe('numbers printed on the page', () => {
	test('prefix function of ababaca and its fall-back chain', () => {
		expect(prefixFunction(PI_EXAMPLE).pi).toEqual([0, 0, 1, 2, 3, 0, 1]);
		expect(brutePrefix(PI_EXAMPLE)).toEqual([0, 0, 1, 2, 3, 0, 1]);
		const st = piSteps();
		const s = collect(kmpPagePrefixDemo.run(PI_EXAMPLE, 'en'));
		expect(s[st.set4].args).toMatchObject({ b: 'aba' });
		expect(s[st.fall3].args).toMatchObject({ si: 'c', sj: 'b', p: 2, to: 1 });
		expect(s[st.fall1].args).toMatchObject({ si: 'c', sj: 'b', p: 0, to: 0 });
		expect(st.fall1).toBeGreaterThan(st.fall3);
		expect(st.zero5).toBeGreaterThan(st.fall1);
		const last = s[st.done].state.result as { pi: number[]; comparisons: number };
		expect(last.pi).toEqual([0, 0, 1, 2, 3, 0, 1]);
		// comparisons of the build on ababaca: 8, within 2n = 14; 2 fall-backs
		expect(last.comparisons).toBe(8);
		expect(s[st.done].args).toMatchObject({ c: 8, n2: 14, f: 2 });
	});
	test('search abab in abababcababab', () => {
		const { text, pattern } = SEARCH_EXAMPLE;
		expect(prefixFunction(pattern).pi).toEqual([0, 0, 1, 2]);
		expect(kmpSearch(text, pattern).pos).toEqual([0, 2, 7, 9]);
		expect(bruteMatches(text, pattern)).toEqual([0, 2, 7, 9]);
		const st = searchSteps();
		const s = collect(kmpPageSearchDemo.run(SEARCH_EXAMPLE, 'en'));
		expect(s[st.found0].args).toMatchObject({ at: 0, p: 3, to: 2 });
		expect(s[st.found2].args).toMatchObject({ at: 2, to: 2 });
		expect(s[st.fallC].args).toMatchObject({ ti: 'c', pj: 'a', j: 2, p: 1, to: 0, sh: 2 });
		expect(s[st.done].args).toMatchObject({ k: 4, pos: '0, 2, 7, 9', n2: 26 });
		const c = (s[st.done].state.result as { comparisons: number }).comparisons;
		expect(c).toBe(kmpSearch(text, pattern).comparisons);
		expect(c).toBe(14);
		// other examples on the page
		expect(kmpSearch('ababa', 'aba').pos).toEqual([0, 2]);
		expect(kmpSearch('aaab', 'aab').pos).toEqual([1]);
		expect(kmpSearch('saippuakauppias', 'pp').pos.length).toBe(2);
		expect(prefixFunction('aab').pi).toEqual([0, 1, 0]);
	});
	test('overview: abababc / ababc slides by 2', () => {
		const o = overview('en');
		expect(o.result).toEqual({ pi: [0, 0, 1, 2, 0], border: 2, shift: 2 });
		expect(kmpSearch('abababc', 'ababc').pos).toEqual([2]);
		expect(overview('vi').rows[2].shift?.label).toContain('trượt');
		expect(counterexample('vi').rows.length).toBe(3);
	});
	test('how far it scales', () => {
		const sc = scale();
		expect(sc.rows.map((r) => r.naive)).toEqual([250500, 25005000, 2500050000, 250000500000]);
		expect(sc.rows.map((r) => r.kmp)).toEqual([3000, 30000, 300000, 3000000]);
		expect(sc.memory).toBe(6_000_000);
		expect(sc.memoryConcat).toBe(10_000_005);
	});
	test('pi from the template matches the definition on many strings', () => {
		for (const s of ['aabaaab', 'abcabcabc', 'aaaa', 'abacaba', 'abcd']) expect(prefixFunction(s).pi).toEqual(brutePrefix(s));
		expect(prefixFunction('aabaaab').pi).toEqual([0, 1, 0, 1, 2, 2, 3]);
		expect(prefixFunction('abacaba').pi).toEqual([0, 0, 1, 0, 1, 2, 3]);
		expect(prefixFunction('abcabcabc').pi).toEqual([0, 0, 0, 1, 2, 3, 4, 5, 6]);
	});
});

import { automaton, borders, distinctSubstrings, periods, prefixOccurrences } from './model';

const bruteBorders = (s: string) => {
	const out: number[] = [];
	for (let b = s.length - 1; b > 0; b -= 1) if (s.slice(0, b) === s.slice(s.length - b)) out.push(b);
	return out;
};
const bruteCount = (s: string, w: string) => {
	let c = 0;
	for (let i = 0; i + w.length <= s.length; i += 1) if (s.slice(i, i + w.length) === w) c += 1;
	return c;
};

describe('Going Deeper numbers', () => {
	test('borders and periods', () => {
		expect(borders('abcababcab')).toEqual([5, 2]);
		expect(periods('abcabca')).toEqual([3, 6, 7]);
		expect(prefixFunction('abcabcab').pi[7]).toBe(5);
		expect(periods('abcabcab')[0]).toBe(3);
		expect(periods('abcabc')[0]).toBe(3);
		for (const s of ['aaaa', 'abacaba', 'aabaaab', 'abcd', 'a']) expect(borders(s)).toEqual(bruteBorders(s));
	});
	test('prefix occurrences', () => {
		expect(prefixOccurrences('ababa')).toEqual([0, 3, 2, 2, 1, 1]);
		for (const s of ['ababa', 'aaaa', 'abacaba', 'aabaaab']) {
			const c = prefixOccurrences(s);
			for (let k = 1; k <= s.length; k += 1) expect(c[k]).toBe(bruteCount(s, s.slice(0, k)));
		}
	});
	test('automaton of aab over {a, b}', () => {
		expect(automaton('aab', 'ab')).toEqual([
			[1, 0],
			[2, 0],
			[2, 3],
			[1, 0],
		]);
	});
	test('distinct substrings', () => {
		const brute = (s: string) => {
			const set = new Set<string>();
			for (let i = 0; i < s.length; i += 1) for (let j = i + 1; j <= s.length; j += 1) set.add(s.slice(i, j));
			return set.size;
		};
		expect(distinctSubstrings('abab')).toBe(7);
		for (const s of ['abab', 'aaaa', 'abcab', 'abacaba']) expect(distinctSubstrings(s)).toBe(brute(s));
	});
});

describe('concatenation and mistakes', () => {
	test('pi of aba#ababa, aaa', () => {
		expect(prefixFunction('aba#ababa').pi).toEqual([0, 0, 1, 0, 1, 2, 3, 2, 3]);
		expect(prefixFunction('aaa').pi[2]).toBe(2);
		expect(prefixFunction('aaaab').pi).toEqual([0, 1, 2, 3, 0]);
		expect(prefixFunction('aab').pi).toEqual([0, 1, 0]);
		expect(prefixFunction('pp').pi).toEqual([0, 1]);
		expect(kmpSearch('xab', 'ab').pos).toEqual([1]);
		expect(kmpSearch('aaaaa', 'aa').pos.length).toBe(4);
		expect(kmpSearch('saippuakauppias', 'pp').pos).toEqual([3, 10]);
	});
});

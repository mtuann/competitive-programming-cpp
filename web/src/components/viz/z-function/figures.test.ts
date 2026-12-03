import { describe, expect, test } from 'vitest';
import { collect } from '../kit/types';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { naiveZ, prefixFunction, zFunction } from '../engines/strings/types';
import { zPageCompareDemo, zPageDemo, COMPARE_EXAMPLE, Z_EXAMPLE } from './demos';
import { compareLast, counterexample, overview, scale, zSteps } from './figures';
import { lcpWithPattern, oneMismatch, piFromZ, zBorders, zMatches, zPeriods } from './model';

describe('Z page demos', () => {
	test('engine contract', () => {
		checkDemoContract(expect, zPageDemo, { minSteps: 8, maxSteps: 120 });
		checkDemoContract(expect, zPageCompareDemo, { minSteps: 8, maxSteps: 120 });
	});
});

describe('numbers printed on the page', () => {
	test('worked example aabcaabxaaaz', () => {
		expect(zFunction(Z_EXAMPLE).z).toEqual([0, 1, 0, 0, 3, 1, 0, 0, 2, 2, 1, 0]);
		const st = zSteps();
		const s = collect(zPageDemo.run(Z_EXAMPLE, 'en'));
		expect(s[st.box1].vars).toMatchObject({ l: 1, r: 2, 'z[i]': 1 });
		expect(s[st.box4].vars).toMatchObject({ l: 4, r: 7, 'z[i]': 3 });
		expect(s[st.copy5].vars).toMatchObject({ l: 4, r: 7, 'z[i]': 1 });
		expect(s[st.copy5].args).toMatchObject({ k: 1, zk: 1, ri: 2 });
		expect(s[st.edge9].vars).toMatchObject({ l: 8, r: 10, 'z[i]': 1 });
		expect(s[st.edge9].args).toMatchObject({ k: 1, zk: 1, ri: 1 });
		expect(s[st.box9].vars).toMatchObject({ 'z[i]': 2, l: 9, r: 11 });
		expect(s[st.done].args).toMatchObject({ z: '0 1 0 0 3 1 0 0 2 2 1 0', n2: 24 });
		const c = (s[st.done].state.result as { comparisons: number }).comparisons;
		expect(c).toBe(zFunction(Z_EXAMPLE).comparisons);
		expect(c).toBe(18);
	});
	test('naive vs Z on aaaaaaaaaaab', () => {
		const s = collect(zPageCompareDemo.run(COMPARE_EXAMPLE, 'en'));
		expect(s[compareLast()].args).toMatchObject({ a: 66, b: 21, n2: 24 });
		expect(naiveZ(COMPARE_EXAMPLE).comparisons).toBe(66);
	});
	test('motivating sample and overview', () => {
		expect(zFunction('abcabca').z).toEqual([0, 0, 0, 4, 0, 0, 1]);
		expect(zPeriods('abcabca')).toEqual({ all: [3, 6, 7], full: [7] });
		expect(overview('en').result).toMatchObject({ l: 4, r: 7, i: 5, k: 1, zi: 1 });
		expect(zFunction('aaab').z).toEqual([0, 2, 1, 0]);
		expect(counterexample('vi').rows.length).toBe(3);
	});
	test('how far it scales', () => {
		const sc = scale();
		expect(sc.rows.map((r) => r.naive)).toEqual([499500, 49995000, 4999950000, 499999500000]);
		expect(naiveZ('a'.repeat(1000)).comparisons).toBe(499500);
		expect(sc.memory).toBe(5_000_000);
		expect(sc.memoryBoth).toBe(9_000_000);
		expect(sc.memoryConcat).toBe(10_000_005);
	});
});

const bruteCount = (p: string, t: string) => {
	const out: number[] = [];
	for (let i = 0; i + p.length <= t.length; i += 1) if (t.slice(i, i + p.length) === p) out.push(i);
	return out;
};
const bruteBorders = (s: string) => {
	const out: number[] = [];
	for (let b = 1; b < s.length; b += 1) if (s.slice(0, b) === s.slice(s.length - b)) out.push(b);
	return out;
};

describe('Going Deeper numbers', () => {
	test('matching by concatenation', () => {
		expect(zFunction('aba#cababac').z).toEqual([0, 0, 1, 0, 0, 3, 0, 3, 0, 1, 0]);
		expect(zMatches('aba', 'cababac')).toEqual([1, 3]);
		expect(lcpWithPattern('aba', 'cababac')).toEqual([0, 3, 0, 3, 0, 1, 0]);
		for (const [p, t] of [['aa', 'aaaa'], ['ab', 'abab'], ['abc', 'xabcabc']]) expect(zMatches(p, t)).toEqual(bruteCount(p, t));
	});
	test('borders, periods', () => {
		expect(zBorders('abcababcab')).toEqual([2, 5]);
		expect(zPeriods('abcabc')).toEqual({ all: [3, 6], full: [3, 6] });
		expect(zPeriods('aaaa').all).toEqual([1, 2, 3, 4]);
		for (const s of ['abacaba', 'aaaa', 'aabaaab', 'abcd']) expect(zBorders(s)).toEqual(bruteBorders(s));
	});
	test('pi from z', () => {
		for (const s of ['abacaba', 'aabaaab', 'ababaca', 'aaaa', 'abcabcab', 'aabcaabxaaaz']) expect(piFromZ(s)).toEqual(prefixFunction(s).pi);
		expect(piFromZ('abacaba')).toEqual([0, 0, 1, 0, 1, 2, 3]);
	});
	test('one mismatch', () => {
		expect(oneMismatch('abc', 'abdabcxbc')).toEqual([0, 3, 6]);
		const brute = (p: string, t: string) => {
			const out: number[] = [];
			for (let i = 0; i + p.length <= t.length; i += 1) {
				let d = 0;
				for (let j = 0; j < p.length; j += 1) if (p[j] !== t[i + j]) d += 1;
				if (d <= 1) out.push(i);
			}
			return out;
		};
		for (const [p, t] of [['abc', 'abdabcxbc'], ['aa', 'abab'], ['aba', 'aaabbaba'], ['a', 'bbb']]) expect(oneMismatch(p, t)).toEqual(brute(p, t));
	});
});

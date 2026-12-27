import { describe, expect, test } from 'vitest';
import { collect } from '../kit/types';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { bruteRadii, EXAMPLE, longest, manacher, manacherDemo } from './demo';
import { bruteCountAll, counterexample, EVEN_EXAMPLE, evenMirrorStep, exampleSteps, overview, scale } from './figures';

const isPal = (w: string) => w === [...w].reverse().join('');

describe('Manacher demo', () => {
	test('engine contract', () => {
		checkDemoContract(expect, manacherDemo, { minSteps: 8, maxSteps: 120 });
		expect(manacherDemo.example).toBe('abaxabaxabb');
	});
	test('radii vs brute force, 2n bound per pass', () => {
		let seed = 5;
		const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
		for (let t = 0; t < 2000; t++) {
			const n = Math.floor(rnd() * 16);
			const sig = 1 + Math.floor(rnd() * 3);
			let s = '';
			for (let i = 0; i < n; i++) s += 'abc'[Math.floor(rnd() * sig)];
			const m = manacher(s);
			expect(m.d1).toEqual(bruteRadii(s).d1);
			expect(m.d2).toEqual(bruteRadii(s).d2);
			expect(m.c1).toBeLessThanOrEqual(2 * n);
			expect(m.c2).toBeLessThanOrEqual(2 * n);
			const L = longest(s);
			if (n) expect(isPal(L.text)).toBe(true);
			let best = 0;
			for (let a = 0; a < n; a++) for (let b = a + 1; b <= n; b++) if (isPal(s.slice(a, b))) best = Math.max(best, b - a);
			expect(L.len).toBe(best);
		}
	});
});

describe('numbers printed on the Palindromes page', () => {
	test('worked example abaxabaxabb', () => {
		const m = manacher(EXAMPLE);
		expect(m.d1).toEqual([1, 2, 1, 4, 1, 5, 1, 3, 1, 1, 1]);
		expect(m.d2).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1]);
		expect(m.c1).toBe(14);
		expect(m.c2).toBe(10);
		expect(longest(EXAMPLE)).toEqual({ start: 1, len: 9, text: 'baxabaxab' });
		const st = exampleSteps();
		const s = collect(manacherDemo.run(EXAMPLE, 'en'));
		expect(s[st.set3].args).toMatchObject({ k: 4, p: 'abaxaba', l: 0, r: 6 });
		expect(s[st.inside4].args).toMatchObject({ j: 2, dj: 1, ri: 3, k: 1 });
		expect(s[st.edge5].args).toMatchObject({ j: 1, dj: 2, ri: 2, k: 2 });
		expect(s[st.moved5].args).toMatchObject({ k: 5, p: 'baxabaxab', l: 1, r: 9 });
		expect(s[st.clip7].args).toMatchObject({ j: 3, dj: 4, ri: 3, k: 3, l: 1, r: 9 });
		expect(s[st.doneOdd].args).toMatchObject({ d: '1 2 1 4 1 5 1 3 1 1 1', c: 14, n2: 22 });
		expect(s[st.done].args).toMatchObject({ p: 'baxabaxab', len: 9, st: 1, c: 10 });
		expect(st.total).toBeLessThanOrEqual(120);
		// comparisons of the moves at i = 5: x=x, a=a, b=b, then a != b
		expect(s.slice(st.edge5, st.moved5).filter((x) => x.msg === 'match').length).toBe(3);
		expect(s.slice(st.edge5, st.moved5).filter((x) => x.msg === 'mismatch').length).toBe(1);
		// counterexample: d1[3] = 4 copied to i = 7 would claim s[4, 10] = abaxabb
		expect(EXAMPLE.slice(4, 11)).toBe('abaxabb');
		expect(isPal(EXAMPLE.slice(4, 11))).toBe(false);
		expect(isPal(EXAMPLE.slice(0, 7))).toBe(true);
		expect(counterexample('vi').rows.length).toBe(1);
		expect(overview('en').rows[0].box?.to).toBe(6);
	});
	test('even mirror step abbaabba', () => {
		const s = collect(manacherDemo.run(EVEN_EXAMPLE, 'en'));
		expect(s[evenMirrorStep()].args).toMatchObject({ a: 'd2', j: 2, dj: 2, ri: 2, k: 2, l: 0, r: 7 });
		expect(manacher(EVEN_EXAMPLE).d2[6]).toBe(2);
	});
	test('other examples on the page', () => {
		expect(longest('aybabtu').text).toBe('bab');
		expect(manacher('abacaba').d1).toEqual([1, 2, 1, 4, 1, 2, 1]);
		expect(manacher('abba').d2).toEqual([0, 0, 2, 0]);
		expect(longest('abba').text).toBe('abba');
		// CSES All Palindromes sample: longest palindrome ending at each position
		const s = 'ababbababaa';
		const ends = [...s].map((_, e) => {
			for (let a = 0; a <= e; a++) if (isPal(s.slice(a, e + 1))) return e + 1 - a;
			return 0;
		});
		expect(ends).toEqual([1, 1, 3, 3, 2, 4, 6, 8, 5, 5, 2]);
		// number of palindromic substrings = sum d1 + sum d2
		const m = manacher('aaa');
		expect(m.d1.reduce((a, b) => a + b, 0) + m.d2.reduce((a, b) => a + b, 0)).toBe(6);
	});
	test('how far it scales', () => {
		const sc = scale();
		expect(sc.memory).toBe(9_000_000);
		expect(sc.rows.map((r) => r.manacher)).toEqual([4e3, 4e4, 4e5, 4e6]);
		// expanding around every center of a^n: exactly n(n-1)/2 comparisons
		expect(bruteCountAll('a'.repeat(1000))).toBe(499500);
		expect(sc.rows.map((r) => (r.n * (r.n - 1)) / 2)).toEqual([499500, 49995000, 4999950000, 499999500000]);
	});
});

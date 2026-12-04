import { describe, expect, test } from 'vitest';
import { collect } from '../kit/types';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { seeded } from '../kit/stepper/demo';
import { DUVAL_EXAMPLE, ROTATION_EXAMPLE, duvalDemo, rotationDemo } from './duval';
import { counterexample, duvalSteps, overview, rotationSteps } from './figures';
import { bruteIsLyndon, bruteMinRotation, countLyndon, duval, factorsOf, lyndonArrayBrute, lyndonArrayBySuffixes, minRotation, minRotationTwoPointer, rotate, smallestSuffix } from './model';

describe('demos', () => {
	test('engine contract', () => {
		checkDemoContract(expect, duvalDemo, { minSteps: 8, maxSteps: 80 });
		checkDemoContract(expect, rotationDemo, { minSteps: 6, maxSteps: 80 });
	});
	test('demo results equal the model on random inputs', () => {
		const rnd = seeded(11);
		for (let r = 0; r < 200; r += 1) {
			const s = duvalDemo.random(rnd);
			const st = collect(duvalDemo.run(s, 'en'));
			expect((st[st.length - 1].state.result as { cuts: number[] }).cuts).toEqual(duval(s).cuts);
			const t = rotationDemo.random(rnd);
			const sr = collect(rotationDemo.run(t, 'en'));
			expect((sr[sr.length - 1].state.result as { ans: number }).ans).toBe(bruteMinRotation(t));
		}
	});
});

describe('model against brute force', () => {
	test('exhaustive over {a, b} up to length 11 and {a, b, c} up to 6', () => {
		for (const [alpha, maxN] of [['ab', 11], ['abc', 6]] as const) {
			for (let n = 1; n <= maxN; n += 1) {
				const total = alpha.length ** n;
				for (let code = 0; code < total; code += 1) {
					let s = '';
					for (let c = code, q = 0; q < n; q += 1, c = Math.floor(c / alpha.length)) s += alpha[c % alpha.length];
					const f = factorsOf(s);
					expect(f.join('')).toBe(s);
					for (let q = 0; q < f.length; q += 1) {
						expect(bruteIsLyndon(f[q])).toBe(true);
						if (q) expect(f[q - 1] >= f[q]).toBe(true);
					}
					expect(duval(s).comparisons).toBeLessThan(2 * n);
					const r = bruteMinRotation(s);
					expect(minRotation(s).ans).toBe(r);
					expect(minRotation(s).comparisons).toBeLessThan(4 * n);
					expect(minRotationTwoPointer(s).ans).toBe(r);
					expect(minRotationTwoPointer(s).comparisons).toBeLessThanOrEqual(3 * n);
					// the last factor is the smallest suffix
					expect(smallestSuffix(s)).toBe(s.length - f[f.length - 1].length);
					// Lyndon array = distance to the next smaller suffix (n <= 8 to keep it fast)
					if (n <= 8) expect(lyndonArrayBySuffixes(s)).toEqual(lyndonArrayBrute(s));
				}
			}
		}
	});
});

describe('numbers printed on the page', () => {
	test('motivating samples', () => {
		expect(duval('babaabaab').cuts).toEqual([0, 1, 3, 6, 9]);
		expect(factorsOf('babaabaab')).toEqual(['b', 'ab', 'aab', 'aab']);
		expect(duval('ababacaca').cuts).toEqual([0, 8, 9]);
		expect(factorsOf('ababacaca')).toEqual(['ababacac', 'a']);
		expect(rotate('acab', minRotation('acab').ans)).toBe('abac');
		expect(minRotation('acab').ans).toBe(2);
	});
	test('worked example abcabcabab', () => {
		expect(DUVAL_EXAMPLE).toBe('abcabcabab');
		expect(factorsOf(DUVAL_EXAMPLE)).toEqual(['abc', 'abc', 'ab', 'ab']);
		expect(duval(DUVAL_EXAMPLE).comparisons).toBe(11);
		const st = duvalSteps();
		const s = collect(duvalDemo.run(DUVAL_EXAMPLE, 'en'));
		expect(st.total).toBe(20);
		expect(s[st.greater].vars).toMatchObject({ i: 0, j: 2, k: 0 });
		expect(s[st.greater].args).toMatchObject({ p: 3 });
		expect(s[st.equal].vars).toMatchObject({ i: 0, j: 7, k: 4 });
		expect(s[st.less].vars).toMatchObject({ i: 0, j: 8, k: 5 });
		expect(s[st.less].args).toMatchObject({ p: 3, a: 'c', b: 'a' });
		expect(s[st.emit2].args).toMatchObject({ w: 'abc', rest: 2 });
		expect(s[st.end].vars).toMatchObject({ i: 6, j: 10, k: 8 });
		expect(s[st.done].args).toMatchObject({ cuts: '0 3 6 8 10', c: 11, n2: 20 });
		expect(overview('en').result).toMatchObject({ cuts: [0, 3, 6, 8, 10], k: 5, j: 8, p: 3 });
	});
	test('rotation example acab', () => {
		const st = rotationSteps();
		const s = collect(rotationDemo.run(ROTATION_EXAMPLE, 'en'));
		expect(s[st.done].args).toMatchObject({ ans: 2, rot: 'abac' });
		expect(minRotation('acab').comparisons).toBe(s[st.done].args!.c);
		expect(minRotation('acab').comparisons).toBe(8);
		expect(factorsOf('acabacab')).toEqual(['ac', 'abac', 'ab']);
	});
	test('counterexample baaba', () => {
		expect(factorsOf('baaba')).toEqual(['b', 'aab', 'a']);
		expect(counterexample('vi').result).toMatchObject({ last: 4, right: 1, wrong: 'abaab', best: 'aabab' });
		expect(factorsOf('baababaaba')).toEqual(['b', 'aabab', 'aab', 'a']);
	});
	test('other examples on the page', () => {
		expect(factorsOf('abaabaab')).toEqual(['ab', 'aab', 'aab']);
		expect(factorsOf('cba')).toEqual(['c', 'b', 'a']);
		expect(factorsOf('aaa')).toEqual(['a', 'a', 'a']);
		expect(factorsOf('banana')).toEqual(['b', 'an', 'an', 'a']);
		expect(minRotation('banana').ans).toBe(5);
		expect(rotate('banana', 5)).toBe('abanan');
		expect(bruteIsLyndon('aab') && bruteIsLyndon('ababb') && bruteIsLyndon('abacabb')).toBe(true);
		expect(bruteIsLyndon('abab') || bruteIsLyndon('aba') || bruteIsLyndon('ba')).toBe(false);
		expect([1, 2, 3, 4, 5, 6].map((n) => countLyndon(n, 2))).toEqual([2, 1, 2, 3, 6, 9]);
		expect(countLyndon(4, 26)).toBe(114075);
		expect(lyndonArrayBrute('abaab')).toEqual([2, 1, 3, 2, 1]);
	});
});

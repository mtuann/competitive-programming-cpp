import { describe, expect, test } from 'vitest';
import { collect } from '../kit/types';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import { seeded } from '../kit/stepper/demo';
import { countLetters, EXAMPLE, isPalindrome, L, poDemo, reorder } from './palindrome-reorder';
import { compare, letterCodes, naiveComparisons, nextFigure, nextTable, overview, runsFigure, walk, workedSteps } from './figures';

/** Every distinct order of the letters (brute force). */
function anyPalindrome(s: string): boolean {
	const seen = new Set<string>();
	const go = (prefix: string, rest: string): boolean => {
		if (seen.has(prefix + '|' + rest)) return false;
		seen.add(prefix + '|' + rest);
		if (!rest) return isPalindrome(prefix);
		return [...rest].some((c, i) => go(prefix + c, rest.slice(0, i) + rest.slice(i + 1)));
	};
	return go('', [...s].sort().join(''));
}

describe('palindrome reorder demo', () => {
	test('engine contract', () => {
		checkDemoContract(expect, poDemo, { minSteps: 8, maxSteps: 40 });
		checkErrors(expect, poDemo, [{ s: '' }, { s: 'abc' }, { s: 'AB CD' }, { s: 'ABCDEFGHIJKLM' }]);
		for (const v of Object.values(L)) expect(v).toBeGreaterThan(0);
	});
	test('answers agree with the brute force and with the last step', () => {
		const rnd = seeded(5);
		for (let k = 0; k < 200; k++) {
			const n = 1 + Math.floor(rnd() * 6);
			const s = Array.from({ length: n }, () => 'ABC'[Math.floor(rnd() * 3)]).join('');
			const ans = reorder(s);
			expect(ans !== null, s).toBe(anyPalindrome(s));
			if (ans !== null) {
				expect(isPalindrome(ans)).toBe(true);
				expect([...ans].sort()).toEqual([...s].sort());
			}
			const steps = collect(poDemo.run(s, 'en'));
			const last = steps[steps.length - 1];
			if (ans === null) expect(last.msg).toBe('none');
			else expect(last.args).toMatchObject({ ans });
		}
	});
});

describe('numbers printed on the page', () => {
	test('worked example AAAACACBA', () => {
		const cnt = countLetters(EXAMPLE);
		expect([cnt[0], cnt[1], cnt[2]]).toEqual([6, 1, 2]);
		expect(cnt.reduce((a, b) => a + b)).toBe(9);
		expect(reorder(EXAMPLE)).toBe('AAACBCAAA');
		const w = workedSteps();
		expect(w.steps.length).toBe(18);
		expect(w.steps[w.firstCount].args).toMatchObject({ code: 65, k: 0, x: 1 });
		expect(w.steps[w.pair1].args).toMatchObject({ c: 'A', l: 0, r: 8 });
		expect(w.steps[w.pairsA].args).toMatchObject({ c: 'A', l: 2, r: 6 });
		expect(w.steps[w.middle].args).toMatchObject({ c: 'B', m: 4 });
		// each frame shows ans as it is at that step, not the final string
		expect(w.steps[w.pairsA].state.rows[2].values.join('')).toBe('AAA???AAA');
		expect(w.steps[w.middle].state.rows[2].values.join('')).toBe('AAA?B?AAA');
		expect(w.steps[w.counted].state.rows[1].values).toEqual([6, 1, 2]);
	});
	test('guided exercise', () => {
		expect(reorder('NOON')).toBe('NOON');
		expect(reorder('BANANA')).toBe(null);
		expect(reorder('ANANAS')).toBe(null);
		expect(reorder('LEVEL')).toBe('ELVLE');
		expect(collect(poDemo.run('LEVEL', 'en')).map((s) => s.msg).filter((m) => m === 'pair' || m === 'middle')).toEqual(['pair', 'pair', 'middle']);
	});
	test('figures', () => {
		expect(overview('en').ans).toBe('AAACBCAAA');
		expect(letterCodes('vi').subs).toEqual([97, 98, 99, 100, 101, 102, 122]);
		const c = compare('en', '10', '9');
		expect([c.first, c.less]).toEqual([0, true]);
		const d = compare('en', 'care', 'cat');
		expect([d.first, d.less]).toEqual([2, true]);
		expect(d.a.subs).toEqual([99, 97, 114, 101]);
		const r = runsFigure('en');
		expect(r.runs.map((x) => x.len)).toEqual([1, 2, 1, 3, 1]);
		expect(r.best).toBe(3);
	});
	test('next-occurrence table of abcab', () => {
		const f = nextFigure('en');
		expect(f.table.rows).toEqual([
			[0, 3, 3, 3, 5, 5],
			[1, 1, 4, 4, 4, 5],
			[2, 2, 2, 5, 5, 5],
		]);
		expect(f.walk.cells.map((c) => [c.row, c.j])).toEqual([[0, 0], [1, 2], [3, 4]]);
		expect(walk('abcab', 'cc')).toMatchObject({ ok: false, cells: [{ row: 0, j: 2 }, { row: 3, j: 5 }] });
		expect(nextTable('abcab').length).toBe(6);
	});
	test('naive search', () => {
		// (n - m + 1) * m comparisons on a^n against a^(m-1) b
		expect(naiveComparisons('a'.repeat(10), 'aaab')).toBe(7 * 4);
		expect(naiveComparisons('aaaaaaaaaa', 'aaab')).toBe(28);
	});
});

import { describe, expect, test } from 'vitest';
import { collect } from '../kit/types';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { bruteSA, doubling, EXAMPLE, kasai, lcpOf, longestRepeat, saDemo } from './demo';
import { COUNTER, counterexample, exampleSteps, overview, scale } from './figures';

const occurrences = (s: string, w: string) => [...s].filter((_, i) => s.startsWith(w, i)).length;
function bruteRepeat(s: string) {
	for (let L = s.length - 1; L >= 1; L--) for (let a = 0; a + L <= s.length; a++) if (occurrences(s, s.slice(a, a + L)) >= 2) return L;
	return 0;
}

describe('Suffix array demo', () => {
	test('engine contract', () => {
		checkDemoContract(expect, saDemo, { minSteps: 8, maxSteps: 160 });
		expect(saDemo.example).toBe('banana');
	});
	test('doubling and Kasai vs the definitions, Kasai 2n bound', () => {
		let seed = 7;
		const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
		for (let t = 0; t < 2000; t++) {
			const n = Math.floor(rnd() * 14);
			const sig = 1 + Math.floor(rnd() * 3);
			let s = '';
			for (let i = 0; i < n; i++) s += 'abc'[Math.floor(rnd() * sig)];
			const { sa, rounds } = doubling(s);
			const b = bruteSA(s);
			expect(sa).toEqual(b.sa);
			const k = kasai(s, sa);
			expect(k.lcp).toEqual(b.lcp);
			expect(k.comparisons).toBeLessThanOrEqual(2 * n);
			expect(rounds.length - 1).toBeLessThanOrEqual(Math.ceil(Math.log2(n + 1)));
			const w = longestRepeat(s);
			const best = bruteRepeat(s);
			if (best === 0) expect(w).toBe('-1');
			else {
				expect(w.length).toBe(best);
				expect(occurrences(s, w)).toBeGreaterThanOrEqual(2);
			}
			// the LCP-RMQ view: LCP of any two suffixes = min of lcp between their ranks
			for (let i = 0; i < n; i++)
				for (let j = 0; j < n; j++) {
					if (i === j) continue;
					const a = Math.min(k.rank[i], k.rank[j]);
					const c = Math.max(k.rank[i], k.rank[j]);
					expect(Math.min(...k.lcp.slice(a, c))).toBe(lcpOf(s, i, j));
				}
		}
	});
	test('every demo run ends with the right arrays', () => {
		for (const s of ['a', 'aaaa', 'abab', 'banana', 'mississipp', 'bbabbab']) {
			const st = collect(saDemo.run(s, 'en'));
			const last = st[st.length - 1].state.result!;
			expect(last.sa).toEqual(bruteSA(s).sa);
			expect(last.lcp).toEqual(bruteSA(s).lcp);
		}
	});
});

describe('numbers printed on the Suffix Array page', () => {
	test('worked example banana', () => {
		const { sa, rounds } = doubling(EXAMPLE);
		expect(sa).toEqual([5, 3, 1, 0, 4, 2]);
		expect(rounds.map((r) => r.len)).toEqual([1, 2, 4]);
		expect(rounds[0].c).toEqual([2, 1, 3, 1, 3, 1, 0]);
		expect(rounds[0].p).toEqual([6, 1, 3, 5, 0, 2, 4]);
		expect(rounds[1].p).toEqual([6, 5, 1, 3, 0, 2, 4]);
		expect(rounds[1].c).toEqual([3, 2, 4, 2, 4, 1, 0]);
		expect(rounds[2].p).toEqual([6, 5, 3, 1, 0, 4, 2]);
		expect(rounds[2].c).toEqual([4, 3, 6, 2, 5, 1, 0]);
		expect(new Set(rounds[2].c).size).toBe(7);
		const k = kasai(EXAMPLE, sa);
		expect(k.lcp).toEqual([1, 3, 0, 0, 2]);
		expect(k.rank).toEqual([3, 2, 5, 1, 4, 0]);
		expect(k.comparisons).toBe(5);
		expect(longestRepeat(EXAMPLE)).toBe('ana');
		const st = exampleSteps();
		const s = collect(saDemo.run(EXAMPLE, 'en'));
		expect(s[st.round1].args).toMatchObject({ len2: 2, k: 5, ties: 2 });
		expect(s[st.round2].args).toMatchObject({ len2: 4, k: 7, ties: 0 });
		expect(s[st.saDone].args).toMatchObject({ sa: '5 3 1 0 4 2', r: 2 });
		expect(s[st.set3].args).toMatchObject({ r: 1, h: 3, j: 1, w: 'ana' });
		expect(s[st.reuse4].args).toMatchObject({ r: 4, j: 2, h: 2 });
		expect(s[st.done].args).toMatchObject({ lcp: '1 3 0 0 2', c: 5, w: 'ana' });
		expect(st.total).toBeLessThanOrEqual(160);
		expect(overview('en').result).toEqual({ sa: [5, 3, 1, 0, 4, 2], lcp: [1, 3, 0, 0, 2] });
		// distinct substrings = n(n+1)/2 - sum lcp
		expect(21 - [1, 3, 0, 0, 2].reduce((a, b) => a + b, 0)).toBe(15);
		const subs = new Set<string>();
		for (let a = 0; a < 6; a++) for (let b = a + 1; b <= 6; b++) subs.add(EXAMPLE.slice(a, b));
		expect(subs.size).toBe(15);
	});
	test('other examples on the page', () => {
		expect(longestRepeat('cabababc')).toBe('abab');
		expect(longestRepeat('abcdef')).toBe('-1');
		expect(longestRepeat('aaaaaa')).toBe('aaaaa');
		// LCP query anana vs ana via the minimum over lcp[1..1]
		expect(lcpOf(EXAMPLE, 1, 3)).toBe(3);
		// banana: LCP(suffix 5 = a, suffix 1 = anana) = min(lcp[0], lcp[1]) = 1
		expect(lcpOf(EXAMPLE, 5, 1)).toBe(1);
		// CSES Distinct Substrings sample abaa -> 8
		const s = 'abaa';
		const { sa } = doubling(s);
		const { lcp } = kasai(s, sa);
		expect((4 * 5) / 2 - lcp.reduce((a, b) => a + b, 0)).toBe(8);
	});
	test('counterexample: one round too few on bbabbab', () => {
		const ce = counterexample('en');
		expect(ce.result!.tied).toEqual(expect.arrayContaining([0, 3]));
		expect((ce.result!.tied as number[]).length).toBe(2);
		const s = `${COUNTER}$`;
		expect(s.slice(0, 4)).toBe(s.slice(3, 7));
		// with the rounds of the template the order is right: bbab$ < bbabbab$
		const { sa } = doubling(COUNTER);
		expect(sa.indexOf(3)).toBeLessThan(sa.indexOf(0));
		expect(doubling(COUNTER).rounds.length).toBe(4);
		// the repeat bbab has length 4; babb occurs once
		expect(longestRepeat(COUNTER)).toBe('bbab');
		expect(occurrences(COUNTER, 'babb')).toBe(1);
	});
	test('how far it scales', () => {
		const sc = scale();
		expect(sc.rows.map((r) => r.rounds)).toEqual([10, 14, 17, 20]);
		expect(sc.memorySA).toBe(2_000_020);
		expect(sc.memoryKasai).toBe(800_000);
		expect(sc.sparse).toBe(6_800_000);
	});
});

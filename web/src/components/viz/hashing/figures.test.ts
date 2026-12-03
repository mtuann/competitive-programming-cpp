import { describe, expect, it } from 'vitest';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import { seeded } from '../kit/stepper/rng';
import { collect } from '../kit/types';
import { directHash, U64 } from '../engines/strings/types';
import { BORDERS_EXAMPLE, BORDERS_CODE, WINDOWS_EXAMPLE, bordersDemo, hashPageDemo } from './demos';
import { borderSteps, collisionStep, overview } from './figures';
import * as m from './model';

const res = (st: { state: { result?: Record<string, unknown> } }) => st.state.result as { borders: number[]; collisions: number };

describe('borders demo', () => {
	it('contract', () => checkDemoContract(expect, bordersDemo));
	it('code panel comes from the template and the solution', () => {
		for (const needle of ['explicit StringHash(const string &str)', 'pref[i + 1] = mul(pref[i], BASE)', 'uint64_t sub = mul(pref[l], power[r - l]);', 'if (h.get(0, len) == h.get(n - len, n))']) expect(BORDERS_CODE).toContain(needle);
	});
	it('rejects bad input', () => checkErrors(expect, bordersDemo, [{ s: 'a', base: '31', mod: '61' }, { s: 'AB', base: '31', mod: '61' }, { s: 'ab', base: '61', mod: '61' }, { s: 'ab', base: '31', mod: '2^64' }, { s: 'ab', base: '1', mod: '61' }]));
	it('finds exactly the brute-force borders when M = 2^61 - 1', () => {
		const rnd = seeded(5);
		for (let t = 0; t < 80; t++) {
			const s = bordersDemo.random(rnd).s;
			const steps = collect(bordersDemo.run({ s, base: 1_000_003, mod: '2^61-1' }, 'en'));
			expect(res(steps.at(-1)!).borders).toEqual(m.bruteBorders(s));
			expect(res(steps.at(-1)!).collisions).toBe(0);
		}
	});
	it('worked example: abcababcab, B = 31, M = 10007', () => {
		const steps = collect(bordersDemo.run(BORDERS_EXAMPLE, 'en'));
		const st = borderSteps();
		expect(st.total).toBe(21);
		expect(res(steps[st.done])).toEqual(expect.objectContaining({ borders: [2, 5], collisions: 0 }));
		const pref = (steps[st.built].state.result as { pref: string[] }).pref;
		expect(pref.map(Number)).toEqual([0, 98, 3137, 7284, 5748, 8168, 3131, 7097, 9960, 8648, 8005]);
		expect(steps[st.len1].msg).toBe('differ');
		expect(steps[st.len1].args).toEqual(expect.objectContaining({ h1: '98', h2: '99' }));
		expect(steps[st.len2].msg).toBe('border');
		expect(steps[st.len2].args).toEqual(expect.objectContaining({ h1: '3137', h2: '3137' }));
		expect(steps[st.len3].args).toEqual(expect.objectContaining({ h1: '7284', h2: '9174' }));
		expect(steps[st.len5].msg).toBe('border');
		expect(steps[st.len5].args).toEqual(expect.objectContaining({ h1: '8168' }));
	});
	it('overview: get(8, 10) = pref[10] - pref[8]·B^2 = get(0, 2)', () => {
		const r = overview('en').result as Record<string, bigint>;
		expect([r.pref8, r.pref10, r.power2, r.get, r.get02].map(Number)).toEqual([9960, 8005, 961, 3137, 3137]);
		expect((((8005n - 9960n * 961n) % 10007n) + 10007n) % 10007n).toBe(3137n);
		expect(overview('vi').rows.length).toBe(3);
	});
});

describe('window demo (counterexample)', () => {
	it('contract', () => checkDemoContract(expect, hashPageDemo));
	it('M = 61 makes bab and bca collide at hash 5', () => {
		const steps = collect(hashPageDemo.run(WINDOWS_EXAMPLE, 'en'));
		const k = collisionStep();
		expect(steps[k].args).toEqual(expect.objectContaining({ a: 'bab', b: 'bca', v: '5' }));
		expect(steps.at(-1)!.args).toEqual(expect.objectContaining({ w: 8, e: 2, rp: 1, c: 1 }));
	});
});

describe('attacks and probabilities', () => {
	it('Thue-Morse: v2 of the difference meets the bound, k = 10 breaks every odd base mod 2^64', () => {
		expect(m.tmBreakK()).toBe(10);
		expect([1, 2, 3, 9, 10, 11].map(m.tmBound)).toEqual([1, 4, 8, 53, 64, 76]);
		const rnd = seeded(9);
		for (let t = 0; t < 6; t++) {
			const b = BigInt(Math.floor(rnd() * 2 ** 31)) * 2n + 1n;
			for (const k of [3, 5, 8]) expect(m.v2(m.tmDifference(k, b))).toBeGreaterThanOrEqual(m.tmBound(k));
			expect(m.hash64(m.thueMorse(1024), b)).toBe(m.hash64(m.thueMorse(1024, true), b));
		}
		expect(m.hash64(m.thueMorse(1024), 911382323n)).toBe(m.hash64(m.thueMorse(1024, true), 911382323n));
		// mod 2^61 - 1 separates them
		expect(m.hashMod(m.thueMorse(1024), 911382323n, m.MOD61)).not.toBe(m.hashMod(m.thueMorse(1024, true), 911382323n, m.MOD61));
	});
	it('even base: B^64 = 0 mod 2^64', () => {
		for (const b of [2n, 10n, 1000000006n]) expect(directHash('x' + 'q'.repeat(64), { base: b, mod: U64 })).toBe(directHash('y' + 'q'.repeat(64), { base: b, mod: U64 }));
	});
	it('a real collision for B = 31, M = 10^9 + 7', () => {
		const [a, b] = m.BIRTHDAY_PAIR;
		expect(a).not.toBe(b);
		expect(m.hashMod(a, 31n, m.MOD_1E9)).toBe(550397278n);
		expect(m.hashMod(b, 31n, m.MOD_1E9)).toBe(550397278n);
		expect(Math.round(m.expectedDraws(m.P1E9))).toBe(39633);
	});
	it('the safety and birthday tables', () => {
		const s = m.safety();
		expect(s.single.one).toBeCloseTo(1e-3, 6);
		expect(s.single.all).toBe(1);
		expect(s.double.one).toBeCloseTo(1.0e-6, 8);
		expect(s.double.all).toBe(1);
		expect(s.m61.one / 4.34e-13).toBeCloseTo(1, 2);
		expect(s.m61.all / 4.34e-7).toBeCloseTo(1, 2);
		const b = m.birthdayTable();
		expect(b.map((r) => +r.single.toPrecision(2))).toEqual([0.0005, 0.049, 0.99, 1]);
		expect(b.map((r) => +r.m61.toPrecision(2))).toEqual([2.2e-13, 2.2e-11, 2.2e-9, 2.2e-7]);
		expect(b.map((r) => +r.double.toPrecision(2))).toEqual([5e-13, 5e-11, 5e-9, 5e-7]);
		expect(b.map((r) => +r.u64.toPrecision(2))).toEqual([2.7e-14, 2.7e-12, 2.7e-10, 2.7e-8]);
		// DTKSUB: 5e4 windows in one sorted list
		expect(+m.birthday(5e4, m.P1E9).toFixed(2)).toBe(0.71);
		expect(+m.birthday(5e4, m.P61).toPrecision(1)).toBe(5e-10);
	});
	it('LCP by binary search and palindromes', () => {
		const p = { base: 31n, mod: m.MOD61 };
		expect(m.lcpProbes('abcababcab', 2, 7, p)).toEqual({ lcp: 3, probes: [{ mid: 2, equal: true }, { mid: 3, equal: true }] });
		expect(m.lcpProbes('abcababcab', 0, 5, p).lcp).toBe(5);
		const rnd = seeded(3);
		for (let t = 0; t < 200; t++) {
			const n = 1 + Math.floor(rnd() * 12);
			let s = '';
			for (let i = 0; i < n; i++) s += 'ab'[Math.floor(rnd() * 2)];
			const a = Math.floor(rnd() * n);
			const c = Math.floor(rnd() * n);
			expect(m.lcpProbes(s, a, c, p).lcp).toBe(m.bruteLcp(s, a, c));
			const l = Math.floor(rnd() * n);
			const r = l + 1 + Math.floor(rnd() * (n - l));
			const piece = s.slice(l, r);
			expect(m.isPalindromeByHash(s, l, r, p)).toBe(piece === [...piece].reverse().join(''));
		}
	});
	it('How Far It Scales', () => {
		const sc = m.scale();
		expect(sc.rows.map((r) => r.naive)).toEqual([499500, 49995000, 4999950000, 499999500000]);
		expect(sc.memorySolution).toBe(17000016);
		expect(sc.memoryTemplate).toBe(18000016);
		expect(sc.memoryDouble).toBe(33000032);
	});
});

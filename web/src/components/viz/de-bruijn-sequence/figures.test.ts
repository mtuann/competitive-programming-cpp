import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import * as F from './figures';
import { dbLines, messages, preferGreedy, windows } from './debruijn';

/** the template's output, computed independently: lexicographically smallest de Bruijn sequence (FKM) */
function fkm(n: number): string {
	const a = Array(n + 1).fill(0);
	const out: number[] = [];
	const gen = (t: number, p: number) => {
		if (t > n) {
			if (n % p === 0) for (let i = 1; i <= p; i += 1) out.push(a[i]);
			return;
		}
		a[t] = a[t - p];
		gen(t + 1, p);
		for (let c = a[t - p] + 1; c < 2; c += 1) {
			a[t] = c;
			gen(t + 1, t);
		}
	};
	gen(1, 1);
	const s = out.join('');
	return s + s.slice(0, n - 1);
}

describe('de-bruijn-sequence figures', () => {
	it('code panel finds every line', () => {
		for (const [k, v] of Object.entries(dbLines)) expect(v, k).toBeGreaterThan(0);
	});

	it('every n: valid sequence, equal to the C++ template output, 8..80 steps for the player', () => {
		for (const n of [2, 3, 4]) {
			const st = F.run(n);
			const seq = st.at(-1)!.state.seq!;
			expect(seq.length).toBe((1 << n) + n - 1);
			expect(new Set(windows(seq, n)).size).toBe(1 << n);
			expect(seq).toBe(fkm(n));
			expect(st.length).toBeGreaterThanOrEqual(8);
			expect(st.length).toBeLessThanOrEqual(80);
			expect(missingMessages(st, messages)).toEqual([]);
			// 2^n pushes, 2^n + 1 pops, start and done
			expect(st.length).toBe(2 * (1 << n) + 3);
		}
		expect(Object.keys(messages.en).sort()).toEqual(Object.keys(messages.vi).sort());
	});

	it('worked example n = 3: numbers printed on the page', () => {
		const f = F.frames();
		const st = F.run();
		expect([f.count, f.earlyCount]).toEqual([19, 2]);
		expect([f.firstStuck, f.firstEarly, f.detourStuck, f.lastPush]).toEqual([4, 5, 8, 10]);
		expect(st[f.firstStuck].state.edges.filter((e) => e.mark === 'visited' || e.mark === 'active').map((e) => e.word)).toEqual(['000', '001', '010', '100']);
		expect(st[f.firstEarly].args).toMatchObject({ u: '00', b: 0, w: '100', left: 4 });
		expect(st[f.detourStuck].state.stack.map((e) => e.u)).toEqual([0, 0, 1, 2, 1, 3, 2]);
		expect(st[f.detourStuck + 1].args).toMatchObject({ u: '10', b: 0, w: '110', left: 1 });
		expect(st[f.lastPush].args).toMatchObject({ u: '11', w: '111', v: '11' });
		expect(st[f.lastPush].state.cycleBits).toEqual([0, 0]);
		expect(st.at(-2)!.msg).toBe('popRoot');
		expect(st.at(-3)!.state.cycleBits).toEqual([0, 0, 1, 1, 1, 0, 1, 0]);
		expect(st.at(-1)!.state.seq).toBe('0001011100');
		expect(F.run(2).at(-1)!.state.seq).toBe('00110');
		expect(F.run(4).at(-1)!.state.seq).toBe('0000100110101111000');
		expect([F.frames(2).earlyCount, F.frames(4).earlyCount]).toEqual([1, 3]);
	});

	it('counterexamples: the cycle without its prefix, the prefer-zero greedy', () => {
		expect(F.missingWords('01011100', 3)).toEqual(['000', '001']);
		expect(windows('01011100', 3)).toEqual(['010', '101', '011', '111', '110', '100']);
		expect(preferGreedy(3, 0)).toEqual({ s: '000100', stuck: true });
		expect(F.missingWords('000100', 3)).toEqual(['011', '101', '110', '111']);
		const one = preferGreedy(3, 1);
		expect(one).toEqual({ s: '0001110100', stuck: false });
		for (let n = 1; n <= 10; n += 1) {
			const g = preferGreedy(n, 1);
			expect(g.stuck, `prefer-one n=${n}`).toBe(false);
			expect(g.s.length).toBe((1 << n) + n - 1);
		}
		const z = F.windowStrip('0001011100', 3, 'en');
		expect(z.subs.slice(0, 8)).toEqual(['000', '001', '010', '101', '011', '111', '110', '100']);
	});
});

/**
 * Static figures and printed numbers of the Expected Value DP page (EN and VI), computed from wheels.ts.
 * expected-value-dp.test.ts asserts every number the prose prints.
 */
import { collect, type Lang, type Step } from '../kit/types';
import type { DpTableState } from '../engines/dp-table/dp-table';
import { EXAMPLE, fixedRule, Q, solve, wheelsDp, type Instance } from './wheels';

/** Every step of the worked example (M = 4, wheels A = {1, 2}, B = {0, 3}, both cost 1). */
export function workedSteps(lang: Lang): Step<DpTableState>[] {
	return collect(wheelsDp(EXAMPLE, lang));
}

/** Indices of the step figures. */
export function stepIndex() {
	const s = workedSteps('en');
	const act = (x: number, w: string) => s.findIndex((st) => st.msg === 'ev.action' && st.args?.x === x && st.args?.w === w);
	const best = (x: number) => s.findIndex((st) => st.msg === 'ev.best' && st.args?.x === x);
	return {
		total: s.length,
		init: 0,
		a3: act(3, 'A'),
		best3: best(3),
		b1: act(1, 'B'),
		best1: best(1),
		best0: best(0),
		done: s.length - 1,
	};
}

/** Numbers the worked example prints. */
export function workedNumbers(inst: Instance = EXAMPLE) {
	const r = solve(inst);
	return {
		e: r.e.map((q) => q.toString()),
		eA: r.per[0].map((q) => (q ? q.toString() : null)),
		eB: r.per[1].map((q) => (q ? q.toString() : null)),
		policy: r.best.map((b) => 'AB'[b]).join(' '),
		answer: r.e[0].toString(),
		alwaysA: fixedRule(inst, 0).toString(),
		alwaysB: fixedRule(inst, 1).toString(),
	};
}

/** Restart example (two-level speedrun): F(x) = 1/2 (1 + 2) + 1/2 (3 + min(2 + x/2, x)); the answer is 16/3. */
export function speedrun() {
	const half = new Q(1, 2);
	const F = (x: Q) => {
		const cont = new Q(2).add(half.mul(x));
		const slow = new Q(3).add(cont.lt(x) ? cont : x);
		return half.mul(new Q(3)).add(half.mul(slow));
	};
	const xs = [new Q(4), new Q(6), new Q(16, 3)];
	return {
		rows: xs.map((x) => ({ x: x.toString(), F: F(x).toString(), cont: new Q(2).add(half.mul(x)).toString() })),
		alwaysContinue: new Q(4).div(new Q(3, 4)).toString(), // attempts of 4 s on average, success 3/4
		answer: '16/3',
	};
}

/** Stop-or-continue: V_1 = 7/2, V_k = E[max(D, V_{k-1})] for a fair die; and the paid reroll value for c = 1. */
export function thresholds() {
	const V: Q[] = [new Q(7, 2)];
	for (let k = 1; k < 3; k++) {
		let s = new Q(0);
		for (let f = 1; f <= 6; f++) s = s.add(new Q(f).lt(V[k - 1]) ? V[k - 1] : new Q(f));
		V.push(s.div(new Q(6)));
	}
	// v = E[max(D, v)] - c: check v = 3 for c = 1 (tie at 3).
	const v = new Q(3);
	let s = new Q(0);
	for (let f = 1; f <= 6; f++) s = s.add(new Q(f).lt(v) ? v : new Q(f));
	return { V: V.map((q) => q.toString()), paidCheck: s.div(new Q(6)).sub(new Q(1)).toString() };
}

/** How Far It Scales: operations of the DP and of value iteration with a 99/100 self-loop. */
export function scaling() {
	const rounds = Math.ceil(Math.log(1e-10) / Math.log(0.99)); // rounds to shrink the error by 10^10
	const dp = (m: number, np: number) => m * np;
	return {
		rounds,
		dp100: dp(100, 100 * 100),
		vi100: rounds * dp(100, 100 * 100),
		rows: [100, 1000, 10000].map((m) => ({ m, dp: dp(m, 1e4), vi: rounds * dp(m, 1e4) })),
		memoryBytes: 101 * 8 + 100 * 100 * 4, // e[0..M] in double + the outcomes as int
	};
}

/** Check Yourself: one wheel of cost 2 showing {0, 0, 1}, M = 2 (self-loop 2/3): E(1) = 6, E(0) = 12. */
export function selfLoopCheck() {
	const r = solve({ m: 2, wheels: [{ cost: 2, faces: [0, 0, 1] }] });
	// the friend's bug: e[x] = C + sum / P over the positive outcomes only
	const wrong1 = new Q(2);
	const wrong0 = new Q(2).add(wrong1.div(new Q(3)));
	return { e1: r.e[1].toString(), e0: r.e[0].toString(), wrong0: wrong0.toString() };
}

/** Sushi (EDPC J) by the state (c1, c2, c3) with the self-loop of the empty dishes. */
export function sushi(a: number[]): number {
	const n = a.length;
	const cnt = [0, 0, 0, 0];
	for (const v of a) cnt[v]++;
	const memo = new Map<string, number>();
	const go = (c1: number, c2: number, c3: number): number => {
		if (c1 + c2 + c3 === 0) return 0;
		const key = `${c1},${c2},${c3}`;
		if (memo.has(key)) return memo.get(key)!;
		const s = c1 + c2 + c3;
		let r = n;
		if (c1) r += c1 * go(c1 - 1, c2, c3);
		if (c2) r += c2 * go(c1 + 1, c2 - 1, c3);
		if (c3) r += c3 * go(c1, c2 + 1, c3 - 1);
		r /= s;
		memo.set(key, r);
		return r;
	};
	return go(cnt[1], cnt[2], cnt[3]);
}

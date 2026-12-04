import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { randInt, seeded } from '../kit/stepper/rng';
import { adversaryTable, exampleSteps, workedNumbers } from './figures';
import { CODE, EXAMPLE, EXAMPLE_TEXT, hedgeProbs, hedgeSteps, messages, parseHedge, regretBound, runHedge } from './hedge';

describe('hedge model', () => {
	it('code panel comes from the template', () => {
		expect(CODE).toContain('expected += p[i] * loss[i];');
		expect(CODE).toContain('exp(-eta * (L[i] - best))');
	});
	it('probabilities follow the definition and the regret bound holds (random losses)', () => {
		const rnd = seeded(11);
		for (let it = 0; it < 400; it++) {
			const n = randInt(rnd, 1, 6);
			const T = randInt(rnd, 1, 10);
			const eta = 0.05 + 3 * rnd();
			const rounds = Array.from({ length: T }, () => Array.from({ length: n }, () => randInt(rnd, 0, 1)));
			const rows = runHedge(rounds, eta);
			const L = Array(n).fill(0);
			for (const r of rows) {
				const w = L.map((x) => Math.exp(-eta * x));
				const s = w.reduce((a, b) => a + b, 0);
				r.p.forEach((x, i) => expect(Math.abs(x - w[i] / s)).toBeLessThan(1e-12));
				r.loss.forEach((x, i) => (L[i] += x));
			}
			const last = rows[T - 1];
			expect(last.alg - Math.min(...last.L)).toBeLessThanOrEqual(regretBound(n, T, eta) + 1e-9);
			const steps = collect(hedgeSteps(rounds, eta, 'en'));
			expect(steps.length).toBe(T + 2);
			expect(missingMessages(steps, messages)).toEqual([]);
		}
		expect(hedgeProbs([5000, 5001], 1)[0]).toBeCloseTo(1 / (1 + Math.exp(-1)), 12);
	});
	it('messages: same keys in both languages, no leftover placeholder', () => {
		expect(Object.keys(messages.en).sort()).toEqual(Object.keys(messages.vi).sort());
		for (const lang of ['en', 'vi'] as const)
			for (const s of collect(hedgeSteps(EXAMPLE.rounds, EXAMPLE.eta, lang))) {
				const all = { ...s.vars, ...s.args };
				const text = messages[lang][s.msg].replace(/\{(\w+)\}/g, (_, x: string) => String(all[x] ?? `{${x}}`));
				expect(text).not.toMatch(/\{\w+\}/);
			}
	});
	it('parse', () => {
		expect(parseHedge(EXAMPLE_TEXT)).toEqual({ eta: Math.LN2, rounds: EXAMPLE.rounds });
		expect(parseHedge('0.5; 10 01')).toEqual({ eta: 0.5, rounds: [[1, 0], [0, 1]] });
		for (const bad of ['', 'ln2', '0; 1', '6; 1', 'x; 1', '1; ', '1; 10 1', '1; 1234', '1; 1111111', '1; 1 1 1 1 1 1 1 1 1 1 1']) expect(parseHedge(bad)).toBeNull();
	});
});

describe('page numbers', () => {
	it('worked example (4 experts, 6 rounds, eta = ln 2)', () => {
		const w = workedNumbers();
		const r2 = (v: number[]) => v.map((x) => Math.round(x * 1000) / 1000);
		expect(r2(w.p[0])).toEqual([0.25, 0.25, 0.25, 0.25]);
		expect(r2(w.p[1])).toEqual([0.167, 0.333, 0.333, 0.167]);
		expect(r2(w.p[2])).toEqual([0.222, 0.222, 0.444, 0.111]);
		expect(r2(w.p[3])).toEqual([0.333, 0.167, 0.333, 0.167]);
		expect(r2(w.p[4])).toEqual([0.444, 0.222, 0.222, 0.111]);
		expect(r2(w.p[5])).toEqual([0.571, 0.143, 0.143, 0.143]);
		expect(r2(w.expected)).toEqual([0.5, 0.5, 0.667, 0.5, 0.444, 0.286]);
		expect(w.L).toEqual([1, 3, 4, 4]);
		expect(w.best).toBe(1);
		expect(w.alg).toBeCloseTo(1 + 2 / 3 + 1 / 2 + 4 / 9 + 2 / 7 + 0, 12);
		expect(w.alg.toFixed(2)).toBe('2.90');
		expect(w.regret.toFixed(2)).toBe('1.90');
		expect(w.bound.toFixed(2)).toBe('4.08');
		expect(w.steps).toBe(8);
		expect(exampleSteps('en')[6].args!.p).toBe('0.57, 0.14, 0.14, 0.14');
	});
});

describe('adversary figure', () => {
	it('the deterministic majority errs every round, Hedge 3.5 in expectation', () => {
		const a = adversaryTable('en');
		expect(a.majority).toBe(6);
		expect(a.best).toBe(3);
		expect(a.hedge).toBeCloseTo(3.5, 12);
		expect(a.state.cells[4].slice(0, 6)).toEqual(['0.50', '0.67', '0.50', '0.67', '0.50', '0.67']);
		for (let T = 1; T <= 40; T++) expect(adversaryTable('vi', T).majority).toBe(T);
	});
});

describe('guided exercise answers', () => {
	const alt = [[1, 0], [0, 1], [1, 0], [0, 1], [1, 0], [0, 1]];
	const regret = (rounds: number[][], eta: number) => {
		const last = runHedge(rounds, eta)[rounds.length - 1];
		return [last.alg, last.alg - Math.min(...last.L)];
	};
	it('check 1 and 2', () => {
		expect(runHedge([[1, 0], [1, 0], [1, 0], [1, 0]], Math.LN2)[3].p.map((x) => x * 9)).toEqual([expect.closeTo(1, 9), expect.closeTo(8, 9)]);
		expect(regret(alt, Math.LN2).map((x) => x.toFixed(2))).toEqual(['3.50', '0.50']);
		expect(regret(alt, 5).map((x) => x.toFixed(2))).toEqual(['4.48', '1.48']);
		expect(regret(alt, 0.01).map((x) => x.toFixed(2))).toEqual(['3.01', '0.01']);
		expect(regret(Array(6).fill([1, 0]), 0.01)[0].toFixed(2)).toBe('2.96');
	});
	it('check 4: the largest regret over all 0/1 losses, 2 experts, T = 8', () => {
		let best = 0;
		for (let m = 0; m < 1 << 16; m++) {
			const rounds = Array.from({ length: 8 }, (_, t) => [(m >> (2 * t)) & 1, (m >> (2 * t + 1)) & 1]);
			best = Math.max(best, regret(rounds, Math.LN2)[1]);
		}
		expect(best.toFixed(2)).toBe('1.48');
		const r = regret([[0, 1], [1, 0], [0, 1], [1, 0], [1, 0], [1, 0], [1, 0], [1, 0]], Math.LN2)[1];
		expect(r).toBeCloseTo(best, 12);
		expect(regretBound(2, 8, Math.LN2).toFixed(2)).toBe('3.77');
	});
});

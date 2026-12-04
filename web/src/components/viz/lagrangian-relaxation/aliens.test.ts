import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { seeded } from '../kit/stepper/demo';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { aliensDemo, EXAMPLE, exactAll, LN, messages, optima, parseInput, relaxed, search } from './aliens';
import { counterDemo, NONCONCAVE, scaleNumbers, traceAt5, workedNumbers, workedSteps } from './figures';

describe('model', () => {
	it('search returns f(k) for every k on random arrays, f is concave', () => {
		const rnd = seeded(11);
		for (let it = 0; it < 600; it++) {
			const n = 1 + Math.floor(rnd() * 10);
			const w = Array.from({ length: n }, () => Math.floor(rnd() * (it % 2 ? 4 : 10)));
			const f = exactAll(w);
			for (let k = 1; k + 1 < f.length; k++) expect(f[k - 1] + f[k + 1]).toBeLessThanOrEqual(2 * f[k]);
			for (let k = 0; k < f.length; k++) expect(search({ w, k }).answer).toBe(f[k]);
		}
	});
	it('relaxed returns the largest optimal count', () => {
		const rnd = seeded(3);
		for (let it = 0; it < 300; it++) {
			const w = Array.from({ length: 1 + Math.floor(rnd() * 8) }, () => Math.floor(rnd() * 5));
			const f = exactAll(w);
			for (let lam = -3; lam <= 6; lam++) {
				const o = optima(f, lam);
				const r = relaxed(w, lam);
				expect(r.count).toBe(Math.max(...o));
				expect(r.value).toBe(f[o[0]] - lam * o[0]);
			}
		}
	});
	it('parses and rejects inputs', () => {
		expect(parseInput({ w: '3 4 5', k: '2' }).ok).toBe(true);
		expect(parseInput({ w: '3 4 5', k: '3' }).ok).toBe(false);
		expect(parseInput({ w: '3 10', k: '1' }).ok).toBe(false);
		expect(parseInput({ w: '', k: '1' }).ok).toBe(false);
		expect(parseInput({ w: '1 2', k: 'x' }).ok).toBe(false);
	});
});

describe('visualizer', () => {
	it('satisfies the demo contract', () => {
		checkDemoContract(expect, aliensDemo, { minSteps: 3, maxSteps: 80 });
		checkDemoContract(expect, counterDemo, { minSteps: 1, maxSteps: 1 });
	});
	it('every emitted message exists and the code lines are found', () => {
		const S = collect(aliensDemo.run(EXAMPLE, 'en'));
		expect(missingMessages(S, messages)).toEqual([]);
		for (const v of Object.values(LN)) expect(v).toBeGreaterThan(0);
	});
});

describe('numbers printed on the page', () => {
	it('worked example: Red and Blue Lamps sample 1', () => {
		const n = workedNumbers();
		expect(n.f).toEqual([0, 6, 11, 14]);
		expect(n.probes).toEqual([
			[-14, 56, 3],
			[7, 0, 0],
			[-4, 26, 3],
			[1, 11, 3],
			[4, 3, 2],
			[5, 1, 2],
			[6, 0, 1],
		]);
		expect([n.lam, n.g, n.answer]).toEqual([5, 1, 11]);
		const w = workedSteps();
		expect([w.table, w.p1, w.p2, w.tie5, w.tie6, w.done, w.total]).toEqual([0, 1, 2, 6, 7, 8, 9]);
		const S = collect(aliensDemo.run(EXAMPLE, 'en'));
		expect(S[w.tie5].msg).toBe('upTie');
		expect(S[w.tie6].msg).toBe('downTie');
	});
	it('the relaxed DP at λ = 5', () => {
		const t = traceAt5().map((x) => [x.skip.value, x.skip.count, x.take.value, x.take.count]);
		expect(t).toEqual([
			[0, 0, -2, 1],
			[0, 0, -1, 1],
			[0, 0, 0, 1],
			[0, 1, 0, 1],
			[0, 1, 1, 2],
			[1, 2, 0, 2],
		]);
	});
	it('counterexample', () => {
		const f = NONCONCAVE;
		for (let lam = -50; lam <= 50; lam++) expect(optima(f, lam)).not.toContain(2);
		expect(optima(f, -1)).toEqual([3]);
		expect(Math.max(...f.map((v, k) => v + k)) - 2).toBe(10);
	});
	it('how far it scales', () => {
		const n = scaleNumbers();
		expect(n.directCells).toBe(4e10);
		expect(n.probes).toBe(51);
		expect(n.relaxedCells).toBe(52 * 400000);
		expect(n.maxAnswer).toBe(199999e9);
	});
});

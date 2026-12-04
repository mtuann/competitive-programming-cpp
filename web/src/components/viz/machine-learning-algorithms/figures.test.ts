import { describe, expect, it } from 'vitest';
import ptemplate from '../../../../../templates/advanced/perceptron-linear-separable.cpp?raw';
import ktemplate from '../../../../../templates/advanced/kmeans-lloyd.cpp?raw';
import { collect } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { randInt, seeded } from '../kit/stepper/demo';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import type { Pt } from '../engines/geometry/types';
import { K_GOOD, kmeansNumbers, perceptronNumbers, perceptronStepAfterUpdate } from './figures';
import { K_EXAMPLE, K_STUCK, kmeansDemo, kMessages, kmeansOptimum, LLOYD_CODE, lloydRun, novikoff, P_EXAMPLE, PERCEPTRON_CODE, perceptronDemo, perceptronRun, pMessages } from './ml';

describe('demos', () => {
	it('code panels come from the templates', () => {
		expect(PERCEPTRON_CODE).toContain('bool train_perceptron(');
		expect(LLOYD_CODE).toContain('KMeansResult lloyd(');
		expect(ptemplate).toContain('if (ys[i] * m.score(xs[i]) > 0) continue;');
		expect(ktemplate).toContain('if (dist2(pts[i], centers[c]) < dist2(pts[i], centers[assign[i]])) assign[i] = c, moved = true;');
	});
	it('contract', () => {
		checkDemoContract(expect, perceptronDemo, { minSteps: 3, maxSteps: 400 });
		checkDemoContract(expect, kmeansDemo, { minSteps: 3, maxSteps: 25 });
	});
	it('rejects bad input', () => {
		checkErrors(expect, perceptronDemo, [{ p: '', q: '1 1', k: '5' }, { p: '1 1', q: '', k: '5' }, { p: '1 1', q: '2 2', k: '0' }, { p: '1 1', q: '2 2', k: '61' }, { p: '1 10', q: '2 2', k: '5' }]);
		checkErrors(expect, kmeansDemo, [{ p: '1 1, 2 2', k: '3', r: '5' }, { p: '1 1, 2 2', k: '0', r: '5' }, { p: '1 1, 2 2', k: '1', r: '0' }, { p: '1 1, 2 2', k: '1', r: '11' }, { p: '1', k: '1', r: '5' }]);
	});
	it('every message key exists in both languages', () => {
		const xor = { pos: [[0, 0], [1, 1]] as Pt[], neg: [[0, 1], [1, 0]] as Pt[], maxUpdates: 10 };
		for (const inp of [P_EXAMPLE, xor]) expect(missingMessages(collect(perceptronDemo.run(inp, 'en')), pMessages)).toEqual([]);
		for (const inp of [K_EXAMPLE, K_STUCK, { ...K_EXAMPLE, maxRounds: 1 }]) expect(missingMessages(collect(kmeansDemo.run(inp, 'en')), kMessages)).toEqual([]);
		expect(Object.keys(pMessages.en).sort()).toEqual(Object.keys(pMessages.vi).sort());
		expect(Object.keys(kMessages.en).sort()).toEqual(Object.keys(kMessages.vi).sort());
	});
});

describe('theorems on random inputs', () => {
	it('perceptron: stops within (R / gamma)^2 updates on separable data, every point strictly on its side', () => {
		const rnd = seeded(5);
		for (let t = 0; t < 400; t++) {
			const u: Pt = [randInt(rnd, -3, 3), randInt(rnd, -3, 3)];
			if (!u[0] && !u[1]) continue;
			const c = randInt(rnd, -4, 4);
			const pos: Pt[] = [];
			const neg: Pt[] = [];
			for (let i = 0; i < 10; i++) {
				const p: Pt = [randInt(rnd, -9, 9), randInt(rnd, -9, 9)];
				const s = u[0] * p[0] + u[1] * p[1] + c;
				if (s > 0) pos.push(p);
				else if (s < 0) neg.push(p);
			}
			if (!pos.length || !neg.length) continue;
			const inp = { pos, neg, maxUpdates: 1e9 };
			const r = perceptronRun(inp);
			expect(r.stopped).toBe(true);
			expect(r.updates).toBeLessThanOrEqual(novikoff(inp, u, c).bound + 1e-9);
			[...pos, ...neg].forEach((p, i) => expect((i < pos.length ? 1 : -1) * (r.w[0] * p[0] + r.w[1] * p[1] + r.b)).toBeGreaterThan(0));
		}
	});
	it('Lloyd: the cost never increases, and it is never below the optimum', () => {
		const rnd = seeded(9);
		for (let t = 0; t < 200; t++) {
			const pts: Pt[] = Array.from({ length: randInt(rnd, 3, 8) }, () => [randInt(rnd, -9, 9), randInt(rnd, -9, 9)] as Pt);
			const k = randInt(rnd, 1, 3);
			const r = lloydRun({ pts, k, maxRounds: 50 });
			for (let i = 1; i < r.states.length; i++) expect(r.states[i].cost).toBeLessThanOrEqual(r.states[i - 1].cost + 1e-9);
			expect(r.states.at(-1)!.cost).toBeGreaterThanOrEqual(kmeansOptimum(pts, k) - 1e-9);
		}
	});
});

describe('numbers printed on the page', () => {
	it('perceptron worked example', () => {
		const n = perceptronNumbers();
		expect(n.ups).toEqual([
			{ pass: 1, i: 0, score: 0, w: [1, 2], b: 1 },
			{ pass: 1, i: 1, score: -3, w: [-1, 1], b: 2 },
			{ pass: 1, i: 3, score: 1, w: [-3, 0], b: 1 },
			{ pass: 1, i: 5, score: 4, w: [-2, 4], b: 0 },
			{ pass: 2, i: 1, score: 0, w: [-4, 3], b: 1 },
		]);
		expect([n.updates, n.passes, n.checks]).toEqual([5, 3, 18]);
		expect([n.nov.R2, Math.round(n.nov.gamma * 1000) / 1000, Math.round(n.nov.bound * 100) / 100]).toEqual([42, 0.588, 121.33]);
		expect([1, 2, 3, 4, 5].map((u) => perceptronStepAfterUpdate(u))).toEqual([1, 2, 4, 6, 8]);
		const steps = collect(perceptronDemo.run(P_EXAMPLE, 'en'));
		expect(steps.length).toBe(20);
		expect(steps.at(-1)!.msg).toBe('done');
		// the scores of pass 3 (all correct): P1 3, P2 6, P3 33, N1 -4, N2 -21, N3 -7
		const r = perceptronRun(P_EXAMPLE);
		expect(r.events.filter((e) => e.pass === 3).map((e) => e.score)).toEqual([3, 6, 33, -4, -21, -7]);
	});
	it('k-means figures', () => {
		const k = kmeansNumbers();
		expect(k.ex.rounds).toBe(2);
		expect(k.ex.costs).toEqual([212, 72.5, 43, 15.75, 15.75]);
		expect(k.ex.last.centers).toEqual([
			[-5.5, 4.25],
			[2, 6],
			[5, -4],
		]);
		expect(k.ex.opt).toBe(15.75);
		expect(lloydRun(K_EXAMPLE).states[2].moved).toEqual([1, 4]);
		expect([k.stuck.rounds, k.stuck.cost, k.stuck.opt]).toEqual([1, 144, 4]);
		expect([k.good.rounds, k.good.cost]).toEqual([1, 4]);
		expect(K_GOOD.pts[1]).toEqual([6, 1]);
		expect(collect(kmeansDemo.run(K_STUCK, 'en')).at(-1)!.args!.verdict).toContain('local optimum');
	});
	it('exercise answers', () => {
		const rev = perceptronRun({ ...P_EXAMPLE, pos: [...P_EXAMPLE.pos].reverse() });
		expect([rev.updates, rev.passes, rev.w, rev.b]).toEqual([1, 2, [-5, 4], 1]);
		const xor = perceptronRun({ pos: [[0, 0], [1, 1]], neg: [[0, 1], [1, 0]], maxUpdates: 20 });
		expect([xor.stopped, xor.updates]).toEqual([false, 20]);
		const line: Pt[] = [[-8, 0], [-4, 0], [-3, 0], [7, 0]];
		const r = lloydRun({ pts: line, k: 2, maxRounds: 10 });
		expect([r.rounds, r.states.at(-1)!.cost, kmeansOptimum(line, 2)]).toEqual([1, 74, 14]);
		expect(r.states.at(-1)!.centers).toEqual([[-8, 0], [0, 0]]);
	});
});

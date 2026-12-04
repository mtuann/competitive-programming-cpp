import { describe, expect, it } from 'vitest';
import source from '../../../../../solutions/geometry/sweep-line/oil.cpp?raw';
import { collect } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import { randInt, seeded } from '../kit/stepper/rng';
import { OIL_CODE, OIL_EXAMPLE, OIL_SAMPLE, oilAnswer, oilBrute, oilDemo, oilEvents, oilMessages, oilSweep, pivotBest, type Dep } from './angular';
import { angularSteps, oilStepsOf } from './figures';

const evText = (deps: Dep[], p: number) => oilEvents(deps, p).map((e) => `${e.d[0]},${e.d[1]}:${e.w > 0 ? '+' : ''}${e.w}D${e.dep + 1}`).join(' ');

describe('sweep line page: angular sweep (Oil)', () => {
	it('the demo passes the engine contract and shows the solution loop', () => {
		checkDemoContract(expect, oilDemo);
		checkErrors(expect, oilDemo, [{ d: '', p: '1' }, { d: '0 1', p: '1' }, { d: '0 30 1', p: '1' }, { d: '0 3 1, 3 5 1', p: '1' }, { d: '0 3 1', p: '2' }, { d: '0 x 1', p: '1' }]);
		expect(OIL_CODE.startsWith('for (int p = 0; p < n; ++p) {')).toBe(true);
		expect(source).toContain('return e.w > f.w;');
		expect(source).toContain('if (a.y < 0) a = {-a.x, -a.y}, b = {-b.x, -b.y};');
	});
	it('the official samples', () => {
		expect(oilAnswer([[100, 180, 20], [30, 60, 30], [70, 110, 40], [10, 40, 50], [0, 80, 70]])).toBe(200);
		expect(oilAnswer([[50, 60, 10], [-42, -42, 20], [25, 0, 10]])).toBe(25);
		expect(oilAnswer(OIL_SAMPLE)).toBe(20);
	});
	it('numbers printed in the worked example (pivot D3 = (7, 4))', () => {
		expect(evText(OIL_SAMPLE, 2)).toBe('4,1:+3D2 1,1:-3D2 1,3:+8D5 -3,2:+8D1 -7,3:-8D5 -3,1:+3D4 -11,2:-8D1 -6,1:-3D4');
		expect(OIL_SAMPLE.map((_, p) => pivotBest(OIL_SAMPLE, p))).toEqual([20, 14, 20, 11, 20]);
		const w = angularSteps();
		expect(w).toEqual({ fold: 1, sorted: 2, addD5: 5, addD1: 6, removeD5: 7, total: 12 });
		const s = oilStepsOf();
		expect(s[0].args).toMatchObject({ n: 5, P: '(7, 4)', s: 'D3', w: 4 });
		expect(s[w.fold].args).toMatchObject({ k: 2, z: 0 });
		expect(s[w.sorted].args).toMatchObject({ e: 8 });
		expect(s[w.addD5].args).toMatchObject({ sum: 12, best: 12 });
		expect(s[w.addD1].args).toMatchObject({ sum: 20, best: 20, d: '(−3, 2)' });
		expect(s.at(-1)!.args).toMatchObject({ best: 20, answer: 20, d: '(−3, 2)' });
		expect(missingMessages(s, oilMessages)).toEqual([]);
		// the best line through (7, 4) with direction (-3, 2) meets y = 2 at x = 10 (left end of D1) and y = 7 at 2.5
		expect(7 + ((2 - 4) / 2) * -3).toBe(10);
		expect(7 + ((7 - 4) / 2) * -3).toBe(2.5);
	});
	it('ties: the endpoint-only case needs additions before removals; folding is needed', () => {
		const touch: Dep[] = [[-5, 0, 1], [1, 6, 2], [-3, 2, 3]];
		expect(oilBrute(touch)).toBe(15);
		expect(oilAnswer(touch)).toBe(15);
		expect(evText(touch, 1)).toBe('6,1:+5D1 1,1:+5D3 1,1:-5D1 -4,1:-5D3');
		// removals first at equal directions
		const wrong = (deps: Dep[], p: number) => {
			const ev = oilEvents(deps, p).sort((e, f) => {
				const c = e.d[0] * f.d[1] - e.d[1] * f.d[0];
				return c !== 0 ? (c > 0 ? -1 : 1) : e.w - f.w;
			});
			let cur = Math.abs(deps[p][1] - deps[p][0]);
			let best = cur;
			for (const e of ev) best = Math.max(best, (cur += e.w));
			return best;
		};
		expect(Math.max(...touch.map((_, p) => wrong(touch, p)))).toBe(10);
		// near miss (generator edge 10)
		expect(oilBrute([[-5, 0, 1], [2, 7, 2], [-3, 2, 3]])).toBe(10);
		// opposite directions (generator edge 11)
		expect(oilAnswer([[0, 4, 1], [2, 6, 3], [-2, 2, 5]])).toBe(12);
	});
	it('the sweep agrees with the brute force on random inputs', () => {
		const rnd = seeded(2016);
		for (let t = 0; t < 1500; t++) {
			const n = randInt(rnd, 1, 7);
			const deps: Dep[] = [];
			for (let k = 0; deps.length < n && k < 100; k++) {
				const a = randInt(rnd, -6, 6);
				const q: Dep = [a, randInt(rnd, 0, 4) === 0 ? a : randInt(rnd, -6, 6), randInt(rnd, 1, 5)];
				if (!deps.some((d) => d[2] === q[2] && Math.max(Math.min(d[0], d[1]), Math.min(q[0], q[1])) <= Math.min(Math.max(d[0], d[1]), Math.max(q[0], q[1])))) deps.push(q);
			}
			expect(oilAnswer(deps)).toBe(oilBrute(deps));
		}
	});
	it('every random demo run ends on the pivot best', () => {
		const rnd = seeded(5);
		for (let t = 0; t < 200; t++) {
			const i = oilDemo.random(rnd);
			const last = collect(oilSweep(i, 'vi')).at(-1)!;
			expect(last.args?.best).toBe(pivotBest(i.deps, i.pivot));
		}
	});
	it('the figure aria-label names the pivot deposit (title before the point list)', () => {
		const first = collect(oilSweep(OIL_EXAMPLE, 'en'))[0];
		expect(first.state.scene.title).toBe('Plane, pivot on D3');
		expect(collect(oilSweep(OIL_EXAMPLE, 'vi'))[0].state.scene.title).toBe('Mặt phẳng, điểm chốt trên D3');
	});
	it('numbers of How Far It Scales and the atan2 remark', () => {
		expect(2000 * 2e6).toBe(4e9);
		expect(4e9 > 2 ** 31 - 1).toBe(true);
		expect(Math.round(2000 * 4000 * Math.log2(4000))).toBe(95726274);
		// at 1e9 two different directions with cross -1 get the same atan2; at 2e6 they do not
		expect(10n ** 9n * 999999998n - 999999999n * 999999999n).toBe(-1n);
		expect(1e9 * 999999998 - 999999999 * 999999999).toBe(0); // the cross product in doubles is wrong too
		expect(Math.atan2(999999999, 1e9) === Math.atan2(999999998, 999999999)).toBe(true);
		expect(Math.atan2(1999999, 2000000) === Math.atan2(1999998, 1999999)).toBe(false);
		expect(OIL_EXAMPLE.pivot).toBe(2);
	});
});

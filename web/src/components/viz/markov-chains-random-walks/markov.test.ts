import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { collect } from '../kit/types';
import {
	CODE,
	EXAMPLE,
	F,
	formatWalk,
	gamblerChain,
	graph,
	harmonic,
	hittingTimes,
	messages,
	parseWalk,
	SAMPLE1,
	SAMPLE2,
	SPLIT,
	stationary,
	survival,
	walkDist,
	walkMatrix,
	WALK_T,
} from './markov';
import { gaussFigures, overview, pageNumbers, splitFigure, walkSteps } from './figures';

describe('hitting times (Kattis Lost In The Woods)', () => {
	it('samples: 2, 74/11 = 6.727273, 10/3 = 3.333333', () => {
		expect(hittingTimes(SAMPLE1)[0]!.toString()).toBe('2');
		expect(hittingTimes(SAMPLE2)[0]!.toString()).toBe('74/11');
		expect(hittingTimes(SAMPLE2)[0]!.toNumber().toFixed(6)).toBe('6.727273');
		expect(hittingTimes(EXAMPLE).map((x) => x!.toString())).toEqual(['10/3', '8/3', '13/3', '0']);
	});
	it('kit edge cases: path 361, lollipop 1153, lollipop + 1-14 = 38854/41, K20 19, star 37', () => {
		const path = graph(20, Array.from({ length: 19 }, (_, i) => [i, i + 1] as [number, number]));
		expect(hittingTimes(path)[0]!.toString()).toBe('361');
		const lolli: [number, number][] = [];
		for (let a = 0; a < 13; a++) for (let b = a + 1; b < 13; b++) lolli.push([a, b]);
		for (let i = 12; i < 19; i++) lolli.push([i, i + 1]);
		expect(hittingTimes(graph(20, lolli))[0]!.toString()).toBe('1153');
		const plus = hittingTimes(graph(20, [...lolli, [1, 14]]))[0]!;
		expect(plus.toString()).toBe('38854/41');
		expect(plus.toNumber().toFixed(6)).toBe('947.658537');
		expect(String(Number(plus.toNumber().toPrecision(6)))).toBe('947.659'); // default cout precision
		expect(Number(F(74, 11).toNumber().toPrecision(6))).toBe(6.72727);
		const k20: [number, number][] = [];
		for (let a = 0; a < 20; a++) for (let b = a + 1; b < 20; b++) k20.push([a, b]);
		expect(hittingTimes(graph(20, k20))[0]!.toString()).toBe('19');
		expect(hittingTimes(graph(20, Array.from({ length: 19 }, (_, i) => [0, i + 1] as [number, number])))[0]!.toString()).toBe('37');
	});
	it('counterexample: the other component and the isolated vertex are infinite, h(0) = 4', () => {
		const h = hittingTimes(SPLIT);
		expect(h.map((x) => (x ? x.toString() : null))).toEqual(['4', '3', null, null, null, '0']);
		expect(splitFigure('en').h).toEqual(['4', '3', null, null, null, '0']);
	});
});

describe('figures', () => {
	it('overview: h labels and the transition matrix', () => {
		const ov = overview('en');
		expect(ov.h).toEqual(['10/3', '8/3', '13/3', '0']);
		expect(ov.matrix.rows).toEqual([
			['0', '1/3', '1/3', '1/3'],
			['1/2', '0', '0', '1/2'],
			['1', '0', '0', '0'],
			['0', '0', '0', '1'],
		]);
	});
	it('Gaussian elimination snapshots of the worked example', () => {
		const f = gaussFigures('en');
		expect(f.length).toBe(4);
		expect(f[0].rows).toEqual([
			['1', '-1/3', '-1/3', '1'],
			['-1/2', '1', '0', '1'],
			['-1', '0', '1', '1'],
		]);
		expect(f[1].rows).toEqual([
			['1', '-1/3', '-1/3', '1'],
			['0', '5/6', '-1/6', '3/2'],
			['0', '-1/3', '2/3', '2'],
		]);
		expect(f[2].rows[2]).toEqual(['0', '0', '3/5', '13/5']);
		expect(f[3].rows.map((r) => r.at(-1))).toEqual(['10/3', '8/3', '13/3']);
		expect(gaussFigures('vi').length).toBe(4);
	});
	it('distribution steps: P(T > t) = 1, 2/3, 1/2, 1/3, 1/4, 1/6, 1/8 and the partial sum', () => {
		const n = pageNumbers();
		expect(n.survival).toEqual(['1', '2/3', '1/2', '1/3', '1/4', '1/6', '1/8']);
		expect(n.partial6).toBe('73/24');
		expect(n.partial6dec).toBe('3.0417');
		// closed form: P(T > 2j) = 2^-j, P(T > 2j+1) = (2/3) 2^-j, total 10/3
		let s = F(0);
		for (const x of survival(EXAMPLE, 80)) s = s.add(x);
		expect(Math.abs(s.toNumber() - 10 / 3)).toBeLessThan(1e-9);
		expect(survival(EXAMPLE, 2)[2].toString()).toBe('1/2');
	});
});

describe('walk visualizer', () => {
	it('messages, step count, code lines', () => {
		const steps = walkSteps('en');
		expect(missingMessages(steps, messages)).toEqual([]);
		expect(steps.length).toBe(1 + WALK_T * 5 + 1);
		for (const st of steps) expect(st.line).toBeGreaterThan(0);
		expect(steps.at(-1)!.args!.sum).toBe('73/24');
		expect(steps.at(-1)!.args!.h).toBe('10/3');
		expect(steps.at(-1)!.args!.dec).toBe('3.0417');
		expect(walkSteps('vi').at(-1)!.args!.dec).toBe('3,0417');
		expect(walkSteps('vi').at(-1)!.args!.hdec).toBe('3,3333');
		expect(CODE).toContain('nxt[y] += p[x] * P[x][y]');
	});
	it('parse and round trip', () => {
		const r = parseWalk(formatWalk(EXAMPLE, WALK_T))!;
		expect(r.T).toBe(WALK_T);
		expect(r.g.edges).toEqual(EXAMPLE.edges);
		expect(parseWalk('4 6 0-0')).toBeNull();
		expect(parseWalk('7 6 0-1')).toBeNull();
		expect(parseWalk('4 9 0-1')).toBeNull();
		expect(parseWalk('4 3 1-2 2-3')).toBeNull(); // vertex 0 has no edge
		expect(parseWalk('4 3 0-1 1-0')).toBeNull();
		const inf = collect(walkDist(parseWalk('4 3 0-1 2-3')!.g, 3, 'en'));
		expect(inf.at(-1)!.msg).toBe('mw.sumInf');
	});
});

describe('Going Deeper numbers', () => {
	it('stationary distribution of the random walk on sample 2 is deg / 2m = 3/12, 2/12, 3/12, 2/12, 2/12', () => {
		const pi = stationary(walkMatrix(SAMPLE2)).map((x) => x.toString());
		expect(pi).toEqual(['1/4', '1/6', '1/4', '1/6', '1/6']);
	});
	it("gambler's ruin: fair n = 4 gives durations 3, 4, 3 and win k/4; p = 2/3, n = 4 from 1", () => {
		const fair = gamblerChain(4, F(1, 2));
		expect(fair.duration.map((x) => x.toString())).toEqual(['0', '3', '4', '3', '0']);
		expect(fair.win.map((x) => x.toString())).toEqual(['0', '1/4', '1/2', '3/4', '1']);
		const up = gamblerChain(4, F(2, 3));
		// r = q/p = 1/2: win from 1 = (1 - 1/2)/(1 - 1/16) = 8/15
		expect(up.win[1].toString()).toBe('8/15');
		// duration = k/(q-p) - n/(q-p) * win = 1/(-1/3) - 4/(-1/3) * 8/15 = -3 + 32/5 = 17/5
		expect(up.duration[1].toString()).toBe('17/5');
		for (let n = 2; n <= 12; n++) {
			const g = gamblerChain(n, F(1, 2));
			for (let k = 0; k <= n; k++) expect(g.duration[k].toString()).toBe(String(k * (n - k)));
		}
	});
	it('coupon collector: n H_n for n = 6 is 14.7, for n = 50 about 224.96; ABC194 D sample N = 3 gives 4.5', () => {
		expect(F(6).mul(harmonic(6)).toString()).toBe('147/10');
		expect(F(50).mul(harmonic(50)).toNumber().toFixed(2)).toBe('224.96');
		// Journey: sum over k = 1..N-1 of N/(N-k)
		const journey = (N: number) => {
			let s = F(0);
			for (let k = 1; k < N; k++) s = s.add(F(N, N - k));
			return s;
		};
		expect(journey(2).toString()).toBe('2');
		expect(journey(3).toString()).toBe('9/2');
	});
});

describe('guided exercise answers', () => {
	const last = (raw: string) => {
		const r = parseWalk(raw)!;
		return collect(walkDist(r.g, r.T, 'en')).at(-1)!;
	};
	it('rows 1 to 3 of the example', () => {
		const st = walkSteps('en');
		const row = (t: number) => st.filter((s) => s.msg === 'mw.layer' && s.vars?.t === t).at(-1)!.state.cells[t];
		expect(row(1)).toEqual(['0', '1/3', '1/3', '1/3', '2/3']);
		expect(row(2)).toEqual(['1/2', '0', '0', '1/2', '1/2']);
		expect(row(3)).toEqual(['0', '1/6', '1/6', '2/3', '1/3']);
	});
	it('triangle without 0-2: exact 2; path 0-1-2: 61/16 after 8 steps, exact 4; split graph: infinite', () => {
		expect(last('4 6 0-1 1-3 3-0').args!.h).toBe('2');
		expect(last('4 6 0-1 1-3 3-0').args!.sum).toBe('127/64');
		const path = last('3 8 0-1 1-2');
		expect(path.args!.sum).toBe('61/16');
		expect(path.args!.h).toBe('4');
		expect(last('4 4 0-1 2-3').msg).toBe('mw.sumInf');
		expect(last('4 4 0-1 2-3').args!.sum).toBe('5');
	});
});

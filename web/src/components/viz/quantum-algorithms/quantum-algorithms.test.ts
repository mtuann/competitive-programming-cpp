import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { seeded, randInt } from '../kit/stepper/rng';
import { collect } from '../kit/types';
import {
	DJ_BALANCED,
	DJ_CONSTANT,
	closedForm,
	deutschJozsa,
	djFigures,
	gcd,
	groverFigureSteps,
	groverState,
	groverSteps,
	groverTheta,
	hadamardAll,
	messages,
	optimalIterations,
	order,
	overview,
	powMod,
	shorSplit,
	successProbability,
} from './grover';

const close = (a: number, b: number, eps = 1e-9) => expect(Math.abs(a - b)).toBeLessThanOrEqual(eps);

describe('models', () => {
	it('H^n matches its definition and Deutsch-Jozsa / Bernstein-Vazirani behave as proved', () => {
		const rng = seeded(11);
		for (let n = 1; n <= 6; n++) {
			const N = 2 ** n;
			const v = Array.from({ length: N }, () => randInt(rng, -9, 9));
			const h = hadamardAll(v);
			for (let z = 0; z < N; z++) {
				let s = 0;
				for (let x = 0; x < N; x++) s += (popcount(x & z) % 2 ? -1 : 1) * v[x];
				close(h[z], s / Math.sqrt(N));
			}
			for (let s = 0; s < N; s++) {
				const f = Array.from({ length: N }, (_, x) => popcount(x & s) % 2);
				const out = deutschJozsa(f).out;
				for (let x = 0; x < N; x++) close(Math.abs(out[x]), x === s ? 1 : 0);
			}
			close(deutschJozsa(Array(N).fill(1)).probZero, 1);
		}
	});
	it('Grover simulation equals sin^2((2k+1) theta); k_opt gives at least 1 - M/N', () => {
		for (let n = 1; n <= 8; n++) {
			const N = 2 ** n;
			for (let M = 0; M <= N; M++) {
				const marked = Array.from({ length: N }, (_, x) => x < M);
				for (let k = 0; k <= 6; k++) close(successProbability(groverState(marked, k), marked), closedForm(N, M, k));
				const ko = optimalIterations(N, M);
				if (M > 0) expect(closedForm(N, M, ko)).toBeGreaterThanOrEqual(1 - M / N - 1e-9);
			}
		}
	});
	it('Shor reduction: at least half of the a coprime to N split an odd composite non-prime-power N', () => {
		for (let N = 9; N <= 300; N += 2) {
			if (isPrimePower(N)) continue;
			let good = 0;
			let total = 0;
			for (let a = 1; a < N; a++) {
				if (gcd(a, N) !== 1) continue;
				total++;
				const s = shorSplit(a, N);
				if (s) {
					expect(s[0] * s[1] % N === 0 || s[0] > 1).toBe(true);
					expect(s[0] > 1 && s[0] < N).toBe(true);
					good++;
				}
			}
			expect(good * 2).toBeGreaterThanOrEqual(total);
		}
	});
});

describe('numbers printed on the page', () => {
	it('Grover worked example N = 8, marked 5', () => {
		const m = Array.from({ length: 8 }, (_, x) => x === 5);
		const a1 = groverState(m, 1);
		close(a1[0], 0.1767767, 1e-6);
		close(a1[5], 0.8838835, 1e-6);
		const a2 = groverState(m, 2);
		close(a2[0], -0.0883883, 1e-6);
		close(a2[5], 0.9722718, 1e-6);
		const a3 = groverState(m, 3);
		close(a3[0], -0.3093592, 1e-6);
		close(a3[5], 0.5745243, 1e-6);
		close(successProbability(a1, m), 25 / 32);
		close(successProbability(a2, m), 121 / 128);
		close(successProbability(a3, m), 169 / 512);
		close((groverTheta(8, 1) * 180) / Math.PI, 20.7048, 1e-4);
		expect(optimalIterations(8, 1)).toBe(2);
		// N = 4: one iteration is exact
		close(closedForm(4, 1, 1), 1);
		expect(optimalIterations(4, 1)).toBe(1);
	});
	it('How far it scales table', () => {
		const rows: [number, number, number, number][] = [
			[16, 1, 3, 0.9613],
			[1024, 1, 25, 0.9995],
			[2 ** 20, 1, 804, 1.0],
			[2 ** 20, 4, 402, 1.0],
			[2 ** 40, 1, 823549, 1.0],
		];
		for (const [N, M, k, p] of rows) {
			expect(optimalIterations(N, M)).toBe(k);
			close(closedForm(N, M, k), p, 5e-5);
		}
		close(closedForm(2 ** 20, 1, 804), 1, 1e-6);
		// N = 2 and M = N/2: k_opt = 1 by the special case
		expect(optimalIterations(2, 1)).toBe(1);
		expect(optimalIterations(16, 12)).toBe(0);
		expect(optimalIterations(16, 4)).toBe(1);
		close(closedForm(16, 4, 1), 1);
	});
	it('Shor examples', () => {
		expect(order(7, 15)).toBe(4);
		expect(powMod(7, 2, 15)).toBe(4);
		expect(shorSplit(7, 15)).toEqual([3, 5]);
		expect(order(2, 21)).toBe(6);
		expect(powMod(2, 3, 21)).toBe(8);
		expect(shorSplit(2, 21)).toEqual([7, 3]);
		expect(order(14, 15)).toBe(2);
		expect(shorSplit(14, 15)).toBeNull(); // 14 = -1 mod 15
		expect(order(4, 21)).toBe(3);
		expect(shorSplit(4, 21)).toBeNull(); // odd order
	});
	it('Deutsch-Jozsa figures', () => {
		close(deutschJozsa(DJ_CONSTANT).probZero, 1);
		const b = deutschJozsa(DJ_BALANCED).out;
		close(b[0], 0);
		close(b[4], 1);
		const f = djFigures('en');
		expect(f.balanced.state.cells[2][4]).toBe('1.0000');
		expect(f.constant.state.cells[2][0]).toBe('1.0000');
	});
});

describe('visualizer', () => {
	it('one step per oracle / diffusion, messages complete, overview rows', () => {
		const S = groverFigureSteps();
		expect(S.length).toBe(2 * 3 + 2);
		expect(S[S.length - 1].state.cells.length).toBe(7);
		expect(S[S.length - 1].state.cells[4][8]).toBe('0.9453');
		expect(S[S.length - 1].state.cells[6][8]).toBe('0.3301');
		expect(missingMessages(S, messages)).toEqual([]);
		const vi = collect(groverSteps(3, [5], 3, 'vi'));
		expect(missingMessages(vi, messages)).toEqual([]);
		const ov = overview('vi');
		expect(ov.state.marks?.['4,8']).toBe('done');
		const empty = collect(groverSteps(2, [], 2));
		expect(empty[empty.length - 1].state.cells[4][4]).toBe('0.0000');
	});
});

function popcount(x: number) {
	let c = 0;
	for (; x; x &= x - 1) c++;
	return c;
}
function isPrimePower(N: number) {
	for (let p = 2; p * p <= N; p++)
		if (N % p === 0) {
			while (N % p === 0) N /= p;
			return N === 1;
		}
	return true;
}

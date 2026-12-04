import { describe, expect, it } from 'vitest';
import {
	BIRTHDAY_MARKS,
	DNC_A,
	HASHES,
	INT_TYPES,
	KNUTH_W,
	LANDMARKS,
	MONGE_C,
	MONGE_ROWS,
	ZOO,
	collisionProb,
	crossData,
	factorial,
	halfwayM,
	isqrt,
	knuthOptTable,
	log10Big,
	mongeA,
	probText,
	sci,
	type Pt,
} from './posters';

const byId = (id: string) => INT_TYPES.find((t) => t.id === id)!;

describe('integer size chart', () => {
	it('ranges are the C++ limits', () => {
		expect(byId('int').max).toBe(2147483647n);
		expect(byId('ll').max).toBe(9223372036854775807n);
		expect(byId('i128').max).toBe(170141183460469231731687303715884105727n);
		expect(byId('double').max).toBe(BigInt(Number.MAX_SAFE_INTEGER) + 1n);
		// 2^53 is exact in a double, 2^53 + 1 is not
		expect(BigInt(2 ** 53 + 1)).toBe(2n ** 53n);
		expect(sci(byId('int').log10Max)).toBe('2.1·10⁹');
		expect(sci(byId('ll').log10Max)).toBe('9.2·10¹⁸');
		expect(sci(byId('i128').log10Max)).toBe('1.7·10³⁸');
		expect(sci(byId('double').log10Max)).toBe('9.0·10¹⁵');
		expect(Number.MAX_VALUE).toBeCloseTo(1.7976931348623157e308, -300);
	});
	it('largest factorials', () => {
		expect([byId('int').factN, byId('ll').factN, byId('i128').factN]).toEqual([12, 20, 33]);
		expect(factorial(12)).toBe(479001600n);
		expect(factorial(13) > byId('int').max).toBe(true);
		expect(factorial(21) > byId('ll').max).toBe(true);
		expect(factorial(34) > byId('i128').max).toBe(true);
		// double: 170! ≈ 7.3·10³⁰⁶ is finite, 171! overflows to Infinity
		expect(byId('double').factN).toBe(170);
		let f = 1;
		for (let i = 2; i <= 170; i++) f *= i;
		expect(Number.isFinite(f)).toBe(true);
		expect(f * 171).toBe(Infinity);
		expect(sci(Math.log10(f))).toBe('7.3·10³⁰⁶');
	});
	it('largest squares', () => {
		for (const t of INT_TYPES) {
			expect(t.sqrtMax * t.sqrtMax <= t.max).toBe(true);
			expect((t.sqrtMax + 1n) * (t.sqrtMax + 1n) > t.max).toBe(true);
		}
		expect(isqrt(2n ** 31n - 1n)).toBe(46340n);
		expect(isqrt(2n ** 63n - 1n)).toBe(3037000499n);
		expect(isqrt(2n ** 53n)).toBe(94906265n);
	});
	it('landmarks land in the right type', () => {
		const f = Object.fromEntries(LANDMARKS.map((l) => [l.id, l]));
		expect(f.sum.value).toBe(2000000000n);
		expect(f.sum.fits).toBe('int');
		expect(f.tri.value).toBe(20000100000n);
		expect(f.tri.fits).toBe('ll');
		expect(f.mod.value).toBe(1000000012000000036n);
		expect(f.mod.fits).toBe('ll');
		expect(f.f20.value).toBe(2432902008176640000n);
		expect(f.f20.fits).toBe('ll');
		expect(f.f21.value).toBe(51090942171709440000n);
		expect(f.f21.fits).toBe('i128');
		expect(f.m61.fits).toBe('i128');
		expect(sci(log10Big(f.f20.value))).toBe('2.4·10¹⁸');
		expect(sci(log10Big(f.f21.value))).toBe('5.1·10¹⁹');
		expect(sci(log10Big(f.m61.value))).toBe('5.3·10³⁶');
		expect(sci(log10Big(f.mod.value))).toBe('1.0·10¹⁸');
		for (const l of LANDMARKS) if (l.text.startsWith('≈')) expect(l.text).toBe(`≈ ${sci(log10Big(l.value))}`);
	});
});

describe('Degenerate Zoo', () => {
	// brute force: sample both closed segments on a fine rational grid (denominator 120) and look for a common point
	const common = (a: Pt, b: Pt, c: Pt, d: Pt) => {
		const N = 120;
		const P = (p: Pt, q: Pt, t: number) => [p[0] * (N - t) + q[0] * t, p[1] * (N - t) + q[1] * t].join(',');
		const s = new Set<string>();
		for (let t = 0; t <= N; t++) s.add(P(a, b, t));
		let hit = false;
		let interior = false;
		for (let t = 0; t <= N; t++)
			if (s.has(P(c, d, t))) {
				hit = true;
				for (let u = 1; u < N; u++) if (P(a, b, u) === P(c, d, t) && t > 0 && t < N) interior = true;
			}
		return { hit, interior };
	};
	it('verdicts agree with a brute force', () => {
		for (const z of ZOO) {
			const { hit } = common(...z.pts);
			expect(z.closed, z.id).toBe(hit);
			expect(z.proper, z.id).toBe(false); // every animal here is degenerate: no proper crossing
		}
		expect(ZOO.filter((z) => z.closed).map((z) => z.id)).toEqual(['overlap', 'end-to-end', 'shared', 'point', 'tee']);
	});
	it('signs', () => {
		const s = Object.fromEntries(ZOO.map((z) => [z.id, z.signs.join(',')]));
		expect(s.overlap).toBe('0,0,0,0');
		expect(s['end-to-end']).toBe('0,0,0,0');
		expect(s.point).toBe('0,0,0,0');
		expect(s.parallel).toBe('1,1,-1,-1');
		expect(s.shared.split(',').filter((x) => x === '0').length).toBe(2);
		expect(s.tee.split(',')[0]).toBe('0');
		const m = Object.fromEntries(ZOO.map((z) => [z.id, JSON.stringify(z.meet)]));
		expect(m).toEqual({
			overlap: '[[2,1],[4,2]]',
			'end-to-end': '[[3,1]]',
			shared: '[[3,3]]',
			point: '[[4,2]]',
			parallel: '[]',
			tee: '[[3,0]]',
		});
		expect(ZOO.find((z) => z.id === 'point')!.pts[2]).toEqual(ZOO.find((z) => z.id === 'point')!.pts[3]);
	});
});

describe('birthday collision', () => {
	it('matches the page table', () => {
		const want: Record<string, string[]> = {
			p1: ['0.0005', '0.049', '0.99', '1'],
			p2: ['5.0·10⁻¹³', '5.0·10⁻¹¹', '5.0·10⁻⁹', '5.0·10⁻⁷'],
			m61: ['2.2·10⁻¹³', '2.2·10⁻¹¹', '2.2·10⁻⁹', '2.2·10⁻⁷'],
		};
		for (const h of HASHES) expect(BIRTHDAY_MARKS.map((m) => probText(collisionProb(m, h.M)))).toEqual(want[h.id]);
	});
	it('agrees with k²/(2M) and with the exact product', () => {
		for (const h of HASHES)
			for (const m of BIRTHDAY_MARKS) {
				const p = collisionProb(m, h.M);
				const q = -Math.expm1((-m * m) / (2 * h.M));
				expect(Math.abs(p - q) / q).toBeLessThan(2e-3);
			}
		// exact P(no collision) = prod (1 − i/M) for the one-prime case at m = 10^4 and 10^5
		const M = 1e9 + 7;
		for (const m of [1e4, 1e5]) {
			let logNo = 0;
			for (let i = 1; i < m; i++) logNo += Math.log1p(-i / M);
			expect(Math.abs(-Math.expm1(logNo) - collisionProb(m, M))).toBeLessThan(1e-4);
		}
	});
	it('halfway points', () => {
		for (const h of HASHES) expect(collisionProb(halfwayM(h.M), h.M)).toBeCloseTo(0.5, 9);
		expect(Math.round(halfwayM(1e9 + 7))).toBe(37233);
		// the footnote: coin flip at about 1.18·√M
		expect(Math.sqrt(2 * Math.LN2).toFixed(2)).toBe('1.18');
		expect(Math.abs(halfwayM(1e9 + 7) / Math.sqrt(1e9 + 7) - 1.18)).toBeLessThan(0.005);
		expect(sci(Math.log10(halfwayM(HASHES[1].M)))).toBe('1.2·10⁹');
		expect(sci(Math.log10(halfwayM(2 ** 61 - 1)))).toBe('1.8·10⁹');
		expect(HASHES[1].M).toBeCloseTo(1.000000016e18, -6);
	});
});

describe('strings never cross', () => {
	const monotone = (a: number[]) => a.every((x, i) => i === 0 || a[i - 1] <= x);
	it('every instance has monotone optima', () => {
		for (const v of ['dnc', 'knuth', 'monge'] as const) {
			const d = crossData(v);
			expect(d.opt.length).toBe(d.tops.length);
			expect(monotone(d.opt), v).toBe(true);
			expect(new Set(d.opt).size, v).toBeGreaterThan(3); // the picture shows real movement
			for (const o of d.opt) expect(o >= 0 && o < d.bottoms.length).toBe(true);
		}
	});
	it('D&C optima are true argmins (brute force over all splits)', () => {
		const d = crossData('dnc');
		const S = [0];
		for (const x of DNC_A) S.push(S[S.length - 1] + x);
		d.tops.forEach((ti, t) => {
			const i = Number(ti);
			const k = Number(d.bottoms[d.opt[t]]);
			const cost = (j: number) => S[j] ** 2 + (S[i] - S[j]) ** 2;
			for (let j = 1; j < i; j++) expect(cost(k)).toBeLessThanOrEqual(cost(j));
			expect(k).toBeLessThan(i);
		});
	});
	it('Knuth: the whole table is monotone (opt[l][r−1] ≤ opt[l][r] ≤ opt[l+1][r])', () => {
		const o = knuthOptTable();
		const n = KNUTH_W.length;
		for (let l = 0; l <= n; l++)
			for (let r = l + 3; r <= n; r++) {
				expect(o[l][r - 1]).toBeLessThanOrEqual(o[l][r]);
				expect(o[l][r]).toBeLessThanOrEqual(o[l + 1][r]);
			}
	});
	it('Monge: the 2×2 test holds and opt is the leftmost row minimum', () => {
		for (let i = 0; i + 1 < MONGE_ROWS; i++)
			for (let j = 0; j + 1 < MONGE_C.length; j++) expect(mongeA(i, j) + mongeA(i + 1, j + 1)).toBeLessThanOrEqual(mongeA(i, j + 1) + mongeA(i + 1, j));
		const d = crossData('monge');
		d.opt.forEach((j, i) => {
			const row = MONGE_C.map((_, c) => mongeA(i, c));
			expect(row.indexOf(Math.min(...row))).toBe(j);
		});
	});
});

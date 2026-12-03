/**
 * Static figures and computed numbers of the Modular Square Root / Discrete Root page (EN and VI share
 * them). Every number the page prints is computed here and asserted in tonelli-shanks.test.ts.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang } from '../kit/types';
import type { DpTableState } from '../engines/dp-table/dp-table';
import { EXAMPLE, euler, gcd, mulMod, powMod, primitiveRoot, tonelli, tsSteps } from './tonelli-shanks';

/** Overview: for p = 13, every a, its square roots and Euler's criterion a^6 mod 13. */
export const OV_P = 13;
export function overview(lang: Lang): DpTableState {
	const p = OV_P;
	const roots: string[] = [];
	const crit: number[] = [];
	const marks: Record<string, Mark> = {};
	for (let a = 0; a < p; a++) {
		const xs = [];
		for (let x = 0; x < p; x++) if ((x * x) % p === a) xs.push(x);
		roots.push(xs.length ? xs.join(', ') : '—');
		crit.push(euler(a, p));
		const m: Mark = a === 0 ? 'visited' : xs.length ? 'done' : 'bad';
		marks[`0,${a}`] = m;
		marks[`1,${a}`] = m;
	}
	return {
		cells: [roots, crit],
		rowHeaders: lang === 'en' ? ['x with x² ≡ a', 'a⁶ mod 13'] : ['x với x² ≡ a', 'a⁶ mod 13'],
		colHeaders: Array.from({ length: p }, (_, a) => String(a)),
		corner: 'a',
		marks,
		title: lang === 'en' ? 'Squares modulo 13: six nonzero squares with two roots each; Euler’s criterion a⁶ tells them apart' : 'Số chính phương modulo 13: sáu số khác 0, mỗi số hai căn; tiêu chuẩn Euler a⁶ phân biệt chúng',
	};
}

export const exampleSteps = () => collect(tsSteps(EXAMPLE.a, EXAMPLE.p));
/** Indices of the worked-example step figures. */
export function stepIndex() {
	const s = exampleSteps();
	const at = (msg: string, k = 0) => s.map((x, i) => (x.msg === msg ? i : -1)).filter((i) => i >= 0)[k];
	return { crit: at('crit'), z: at('zTried'), init: at('init'), round1: at('update', 0), round2: at('update', 1), done: at('done'), total: s.length };
}

/** Counterexample: the loop without Euler's criterion on the non-residue a = 3 modulo 41 (first rounds). */
export const CE = { a: 3, p: 41, rounds: 4 };
export function counterexample(lang: Lang): DpTableState {
	const t = tonelli(CE.a, CE.p, true);
	const rows = t.rows.slice(0, CE.rounds + 1);
	const marks: Record<string, Mark> = {};
	rows.forEach((r, i) => {
		if (i > 0) marks[`${i},4`] = 'bad';
	});
	return {
		cells: rows.map((r) => [r.m, r.c, r.t, r.r, r.i ?? null, r.b ?? null]),
		rowHeaders: rows.map((_, i) => `k = ${i}`),
		colHeaders: ['m', 'c', 't', 'r', 'i', 'b'],
		corner: `a = ${CE.a}, p = ${CE.p}`,
		marks,
		title: lang === 'en' ? 'Tonelli-Shanks on a non-residue: i stays equal to m, t never reaches 1' : 'Tonelli-Shanks với số không chính phương: i luôn bằng m, t không bao giờ về 1',
	};
}

/** Discrete-root example: x^10 ≡ 9 (mod 13), g = 2. Row 0: x = g^e; row 1: x^10. */
export const DR = { k: 10, y: 9, p: 13 };
export function kthRootJs(y: number, k: number, p: number): number {
	y = ((y % p) + p) % p;
	if (k === 0) return y === 1 ? 1 : -1;
	if (y === 0) return 0;
	const d = gcd(k, p - 1),
		m = (p - 1) / d;
	if (powMod(y, m, p) !== 1) return -1;
	const inv = (a: number, mod: number) => {
		for (let x = 0; x < mod; x++) if ((a * x) % mod === 1 % mod) return x;
		return 0;
	};
	let w: number;
	if (gcd(d, m) === 1) w = powMod(y, inv(d % m, m), p);
	else {
		const g = primitiveRoot(p),
			h = powMod(g, d, p);
		let u = 0;
		while (powMod(h, u, p) !== y) u++;
		w = powMod(g, u, p);
	}
	return powMod(w, inv((k / d) % m, m), p);
}
export function discreteRootFigure(lang: Lang): DpTableState {
	const { k, y, p } = DR;
	const g = primitiveRoot(p);
	const xs = Array.from({ length: p - 1 }, (_, e) => powMod(g, e, p));
	const pw = xs.map((x) => powMod(x, k, p));
	const marks: Record<string, Mark> = {};
	pw.forEach((v, e) => {
		if (v === y) {
			marks[`0,${e}`] = 'done';
			marks[`1,${e}`] = 'done';
		}
	});
	return {
		cells: [xs, pw],
		rowHeaders: [`x = ${g}^e`, `x^${k} mod ${p}`],
		colHeaders: xs.map((_, e) => String(e)),
		corner: 'e',
		marks,
		title: lang === 'en' ? `x^${k} ≡ ${y} (mod ${p}) with every x written as ${g}^e: the roots are the green columns` : `x^${k} ≡ ${y} (mod ${p}) khi viết mọi x dạng ${g}^e: các căn là các cột xanh`,
	};
}

/** Numbers of the page. */
export function numbers() {
	const t = tonelli(EXAMPLE.a, EXAMPLE.p);
	const { k, y, p } = DR;
	const g = primitiveRoot(p);
	const d = gcd(k, p - 1);
	const h = powMod(g, d, p);
	let u = 0;
	while (powMod(h, u, p) !== y) u++;
	const roots10: number[] = [];
	for (let x = 0; x < p; x++) if (powMod(x, k, p) === y) roots10.push(x);
	const sq13: number[] = [];
	for (let a = 1; a < 13; a++) if (euler(a, 13) === 1) sq13.push(a);
	return {
		trace: t,
		ce: tonelli(CE.a, CE.p, true),
		sq13,
		dr: { g, d, m: (p - 1) / d, h, u, w: powMod(g, u, p), x: kthRootJs(y, k, p), roots: roots10 },
		/** x^2 = 10 mod 13 (the old page's example) */
		root10: tonelli(10, 13).result,
		mul: mulMod(13, 13, 41),
	};
}

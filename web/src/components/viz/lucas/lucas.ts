/**
 * Model and visualizer steps of the Lucas Theorem page (dp-table engine): LucasCombPrime::binom exactly as
 * in templates/math/lucas-binomial.cpp. One column per base-p digit (lowest first, the order of the loop);
 * rows n_i, k_i, C(n_i, k_i) mod p and the running product.
 */
import type { Messages, Step } from '../kit/types';
import template from '../../../../../templates/math/lucas-binomial.cpp?raw';
import { dedent, extractBlock, lineTable } from '../kit/stepper/code';
import { emptyTable, type DpTableState } from '../engines/dp-table/dp-table';

export const LUCAS_CODE = dedent(extractBlock(template, 'long long small_binom(int n, int k) const {', '};'));
/** Worked example: C(1000, 456) mod 7; 1000 = 2626 and 456 = 1221 in base 7; answer 2 * 1 * 1 * 6 = 12 = 5. */
export const EXAMPLE = { n: 1000, k: 456, p: 7 };
/** A digit of k exceeds the digit of n: C(1000, 123) mod 7 = 0 (123 = 234 in base 7, digit 3 > 2). */
export const ZERO_EXAMPLE = { n: 1000, k: 123, p: 7 };
export const MAX_N = 1e12;

/** Exact C(n, k) for small arguments (BigInt). */
export function binomExact(n: number, k: number): bigint {
	if (k < 0 || k > n) return 0n;
	let r = 1n;
	for (let i = 0; i < k; i++) r = (r * BigInt(n - i)) / BigInt(i + 1);
	return r;
}
export const smallBinom = (n: number, k: number, p: number) => Number(binomExact(n, k) % BigInt(p));
export function digits(n: number, p: number): number[] {
	const d: number[] = [];
	while (n > 0) {
		d.push(n % p);
		n = Math.floor(n / p);
	}
	return d;
}
export function isPrime(n: number): boolean {
	if (n < 2) return false;
	for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
	return true;
}
export interface LucasTrace {
	nd: number[];
	kd: number[];
	terms: number[];
	/** running product after each processed digit */
	partial: number[];
	/** index of the digit with k_i > n_i, or -1 */
	zeroAt: number;
	answer: number;
}
/** LucasCombPrime::binom with every intermediate value. */
export function lucas(n: number, k: number, p: number): LucasTrace {
	const t: LucasTrace = { nd: [], kd: [], terms: [], partial: [], zeroAt: -1, answer: 0 };
	if (k < 0 || k > n) return t;
	let r = 1;
	while (n > 0 || k > 0) {
		const ni = n % p;
		const ki = k % p;
		t.nd.push(ni);
		t.kd.push(ki);
		if (ki > ni) {
			t.zeroAt = t.nd.length - 1;
			return t;
		}
		const c = smallBinom(ni, ki, p);
		t.terms.push(c);
		r = (r * c) % p;
		t.partial.push(r);
		n = Math.floor(n / p);
		k = Math.floor(k / p);
	}
	t.answer = r;
	return t;
}
/** Pascal's triangle mod p: rows 0..rows-1 (entries with k > n are null). */
export function pascalMod(rows: number, p: number): (number | null)[][] {
	const c: (number | null)[][] = [];
	for (let n = 0; n < rows; n++) {
		c.push(Array.from({ length: rows }, (_, k) => (k > n ? null : k === 0 || k === n ? 1 % p : ((c[n - 1][k - 1] as number) + (c[n - 1][k] as number)) % p)));
	}
	return c;
}

export const messages: Messages = {
	en: {
		start: 'Write n = {n} and k = {k} in base {p}, lowest digit first. Lucas: C(n, k) ≡ product of C(n_i, k_i) (mod {p}).',
		digit: 'Digit {i}: n_{i} = {ni}, k_{i} = {ki}. C({ni}, {ki}) ≡ {c} (mod {p}); result = {r}.',
		zero: 'Digit {i}: k_{i} = {ki} > n_{i} = {ni}, so C({ni}, {ki}) = 0 and the whole product is 0: p divides C(n, k).',
		done: 'No digits left: C({n}, {k}) ≡ {r} (mod {p}).',
		outside: 'k > n (or k < 0): C(n, k) = 0.',
	},
	vi: {
		start: 'Viết n = {n} và k = {k} trong hệ cơ số {p}, chữ số thấp nhất trước. Lucas: C(n, k) ≡ tích các C(n_i, k_i) (mod {p}).',
		digit: 'Chữ số {i}: n_{i} = {ni}, k_{i} = {ki}. C({ni}, {ki}) ≡ {c} (mod {p}); kết quả = {r}.',
		zero: 'Chữ số {i}: k_{i} = {ki} > n_{i} = {ni}, nên C({ni}, {ki}) = 0 và cả tích bằng 0: p là ước của C(n, k).',
		done: 'Hết chữ số: C({n}, {k}) ≡ {r} (mod {p}).',
		outside: 'k > n (hoặc k < 0): C(n, k) = 0.',
	},
};

export function* lucasSteps(n: number, k: number, p: number, code = LUCAS_CODE): Generator<Step<DpTableState>> {
	const L = lineTable(code, {
		outside: ['long long binom(long long n, long long k) const {', 'return 0;'],
		start: 'long long result = 1;',
		digit: 'result = result * small_binom(ni, ki) % p;',
		zero: ['if (ki > ni) {', 'return 0;'],
		done: 'return result;',
	});
	const t = lucas(n, k, p);
	if (k < 0 || k > n) {
		yield { state: { cells: [[0]], rowHeaders: ['C(n, k)'], colHeaders: ['mod p'], path: [[0, 0]] }, line: L.outside, msg: 'outside', vars: { n, k, p } };
		return;
	}
	const nd = digits(n, p);
	const kd = digits(k, p);
	const D = Math.max(nd.length, 1);
	const cells = emptyTable(4, D);
	for (let i = 0; i < D; i++) {
		cells[0][i] = nd[i] ?? 0;
		cells[1][i] = kd[i] ?? 0;
	}
	const st = (extra: Partial<DpTableState>): DpTableState => ({
		cells: cells.map((r) => [...r]),
		rowHeaders: ['n_i', 'k_i', `C(n_i,k_i) mod ${p}`, 'result'],
		colHeaders: Array.from({ length: D }, (_, i) => `${p}^${i}`),
		corner: 'digit',
		...extra,
	});
	yield { state: st({}), line: L.start, msg: 'start', vars: { n, k, p } };
	for (let i = 0; i < t.nd.length; i++) {
		if (i === t.zeroAt) {
			cells[2][i] = 0;
			cells[3][i] = 0;
			yield { state: st({ bad: [[0, i], [1, i], [2, i], [3, i]], focusCol: i }), line: L.zero, msg: 'zero', vars: { i, ni: t.nd[i], ki: t.kd[i] }, args: { p } };
			return;
		}
		cells[2][i] = t.terms[i];
		cells[3][i] = t.partial[i];
		yield {
			state: st({ active: [3, i], reads: [{ at: [2, i] }, ...(i > 0 ? [{ at: [3, i - 1] as const }] : [])], focusCol: i }),
			line: L.digit,
			msg: 'digit',
			vars: { i, ni: t.nd[i], ki: t.kd[i], c: t.terms[i], r: t.partial[i] },
			args: { p },
		};
	}
	yield { state: st({ path: [[3, Math.max(t.partial.length - 1, 0)]] }), line: L.done, msg: 'done', vars: { n, k, p, r: t.answer } };
}

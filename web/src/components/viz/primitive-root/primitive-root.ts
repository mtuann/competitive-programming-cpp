/**
 * Model and visualizer steps of the Primitive Root page (dp-table engine): primitive_root_prime exactly as
 * in templates/math/primitive-root-prime.cpp. One row per candidate g; one column per distinct prime q of
 * p - 1 holding g^((p-1)/q) mod p, and a verdict column. A cell equal to 1 rejects the candidate.
 */
import type { Messages, Step } from '../kit/types';
import template from '../../../../../templates/math/primitive-root-prime.cpp?raw';
import { extractBlock, lineFinder } from '../kit/stepper/code';
import { copyTable, emptyTable, type DpTableState } from '../engines/dp-table/dp-table';

export const PR_CODE = extractBlock(template, 'u64 primitive_root_prime(', 'int main(');
/** Worked example: p = 41, p - 1 = 40 = 2^3 * 5; 2, 3, 4, 5 are rejected and 6 is the smallest root. */
export const EXAMPLE = 41;

export function powMod(a: number, e: number, m: number): number {
	let r = 1 % m;
	let b = a % m;
	while (e > 0) {
		if (e & 1) r = Number((BigInt(r) * BigInt(b)) % BigInt(m));
		b = Number((BigInt(b) * BigInt(b)) % BigInt(m));
		e = Math.floor(e / 2);
	}
	return r;
}
export function isPrime(n: number): boolean {
	if (n < 2) return false;
	for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
	return true;
}
/** distinct_prime_divisors_trial of the template. */
export function primeDivisors(n: number): number[] {
	const out: number[] = [];
	for (let d = 2; d * d <= n; d++)
		if (n % d === 0) {
			out.push(d);
			while (n % d === 0) n /= d;
		}
	if (n > 1) out.push(n);
	return out;
}
/** Definition: the order of g modulo p (smallest k >= 1 with g^k = 1). */
export function order(g: number, p: number): number {
	let x = g % p;
	for (let k = 1; k < p; k++) {
		if (x === 1) return k;
		x = (x * g) % p;
	}
	return p - 1;
}

export interface Trial {
	g: number;
	/** g^((p-1)/q) for the q tested so far (stops at the first 1). */
	values: number[];
	ok: boolean;
}
/** primitive_root_prime with every tested value. */
export function search(p: number): { factors: number[]; trials: Trial[]; root: number } {
	if (p === 2) return { factors: [], trials: [], root: 1 };
	const phi = p - 1;
	const factors = primeDivisors(phi);
	const trials: Trial[] = [];
	for (let g = 2; g < p; g++) {
		const values: number[] = [];
		let ok = true;
		for (const q of factors) {
			const v = powMod(g, phi / q, p);
			values.push(v);
			if (v === 1) {
				ok = false;
				break;
			}
		}
		trials.push({ g, values, ok });
		if (ok) return { factors, trials, root: g };
	}
	return { factors, trials, root: 0 };
}

export const messages: Messages = {
	en: {
		factor: 'p − 1 = {phi}; its distinct prime divisors are {qs}. A candidate g is a primitive root iff g^((p−1)/q) ≠ 1 for each of them.',
		two: 'p = 2: the only nonzero residue is 1, so the answer is 1.',
		pow: 'g = {g}, q = {q}: {g}^({phi}/{q}) = {g}^{e} ≡ {v} (mod {p}). Not 1, so the order of {g} does not divide {e}.',
		reject: 'g = {g}, q = {q}: {g}^{e} ≡ 1 (mod {p}). The order of {g} divides {e} < {phi}: {g} is rejected.',
		found: 'Every test passed: {g} has order {phi} = p − 1, so {g} is the smallest primitive root modulo {p}.',
	},
	vi: {
		factor: 'p − 1 = {phi}; các ước nguyên tố phân biệt là {qs}. Một ứng viên g là căn nguyên thủy khi và chỉ khi g^((p−1)/q) ≠ 1 với mọi ước đó.',
		two: 'p = 2: số dư khác 0 duy nhất là 1, nên đáp án là 1.',
		pow: 'g = {g}, q = {q}: {g}^({phi}/{q}) = {g}^{e} ≡ {v} (mod {p}). Khác 1, nên cấp của {g} không phải là ước của {e}.',
		reject: 'g = {g}, q = {q}: {g}^{e} ≡ 1 (mod {p}). Cấp của {g} là ước của {e} < {phi}: loại {g}.',
		found: 'Mọi phép thử đều qua: {g} có cấp {phi} = p − 1, nên {g} là căn nguyên thủy nhỏ nhất theo modulo {p}.',
	},
};

export function* prSteps(p: number, code = PR_CODE): Generator<Step<DpTableState>> {
	const line = lineFinder(code);
	const L = {
		factor: line('vector<u64> factors = distinct_prime_divisors_trial(phi);'),
		test: line('if (pow_mod(g, phi / q, p) == 1) {'),
		reject: line('ok = false;'),
		found: line('return g;'),
		two: line('return 1;'),
	};
	const { factors, trials } = search(p);
	const phi = p - 1;
	if (p === 2) {
		yield { state: { cells: [[1]], rowHeaders: ['g'], colHeaders: ['root'], path: [[0, 0]] }, line: L.two, msg: 'two', vars: { p } };
		return;
	}
	const C = factors.length;
	const cells = emptyTable(trials.length, C + 1);
	const rowHeaders = trials.map((t) => `g = ${t.g}`);
	const colHeaders = [...factors.map((q) => `g^${phi / q}`), "ok?"];
	const st = (extra: Partial<DpTableState>): DpTableState => ({ cells: copyTable(cells), rowHeaders, colHeaders, corner: `p = ${p}`, ...extra });
	const qs = factors.join(', ');
	yield { state: st({}), line: L.factor, msg: 'factor', vars: { p, phi }, args: { qs } };
	const bad: [number, number][] = [];
	const muted: [number, number][] = [];
	for (let r = 0; r < trials.length; r++) {
		const t = trials[r];
		for (let c = 0; c < t.values.length; c++) {
			const q = factors[c];
			const v = t.values[c];
			const e = phi / q;
			cells[r][c] = v;
			if (v === 1) {
				for (let k = c + 1; k < C; k++) muted.push([r, k]);
				cells[r][C] = 'no';
				bad.push([r, c], [r, C]);
				yield { state: st({ active: [r, c], bad: [...bad], muted: [...muted], focusRow: r }), line: L.reject, msg: 'reject', vars: { g: t.g, q, p, e }, args: { phi } };
			} else {
				yield { state: st({ active: [r, c], bad: [...bad], muted: [...muted], focusRow: r }), line: L.test, msg: 'pow', vars: { g: t.g, q, p, v, e }, args: { phi } };
			}
		}
		if (t.ok) {
			cells[r][C] = 'yes';
			const path: [number, number][] = Array.from({ length: C + 1 }, (_, c) => [r, c]);
			yield { state: st({ bad: [...bad], muted: [...muted], path }), line: L.found, msg: 'found', vars: { g: t.g, p }, args: { phi } };
		}
	}
}

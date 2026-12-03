/**
 * Model and visualizer steps of the Berlekamp-Massey / Kitamasa page (dp-table engine): kitamasa_xk and
 * kth_term exactly as in templates/math/berlekamp-massey-kitamasa.cpp, modulo 998244353 (BigInt).
 * Row 0 holds a_0..a_{d-1}; every later row is the remainder r = x^e mod f after one squaring or one
 * multiplication by x; the last row holds a_k.
 */
import type { Messages, Step } from '../kit/types';
import template from '../../../../../templates/math/berlekamp-massey-kitamasa.cpp?raw';
import { extractBlock, lineFinder } from '../kit/stepper/code';
import { copyTable, emptyTable, type Cell, type DpTableState } from '../engines/dp-table/dp-table';
import type { Mark } from '../kit/marks';
import { MOD, bal, md } from './bm';

export const KIT_CODE = extractBlock(template, 'vector<Mint> kitamasa_xk(');

export interface KitInput {
	/** c[1..d], c[0] unused. */
	c: number[];
	/** a[0..d-1]. */
	a: number[];
	k: number;
}
/** The worked example: c = (1, 0, 1), a = 0 1 1, k = 12 (a_12 = 41). */
export const KIT_EXAMPLE: KitInput = { c: [0, 1, 0, 1], a: [0, 1, 1], k: 12 };

/** The template's mul_mod: raw product, then fold degrees t = 2d-2 .. d. Returns the raw product too. */
export function mulMod(p: bigint[], q: bigint[], c: bigint[]) {
	const d = c.length - 1;
	const prod: bigint[] = Array(2 * d - 1).fill(0n);
	for (let i = 0; i < d; i++) for (let j = 0; j < d; j++) prod[i + j] = (prod[i + j] + p[i] * q[j]) % MOD;
	const raw = prod.slice();
	const folds: bigint[][] = [];
	for (let t = 2 * d - 2; t >= d; t--) {
		for (let j = 1; j <= d; j++) prod[t - j] = (prod[t - j] + prod[t] * c[j]) % MOD;
		folds.push(prod.slice(0, t));
	}
	return { raw, folds, res: prod.slice(0, d) };
}

export function timesX(p: bigint[], c: bigint[]): bigint[] {
	const d = c.length - 1;
	const top = p[d - 1];
	const r = [0n, ...p.slice(0, d - 1)];
	for (let j = 1; j <= d; j++) r[d - j] = (r[d - j] + top * c[j]) % MOD;
	return r;
}

export interface KitOp {
	op: 'init' | 'square' | 'times';
	e: number;
	bit: number;
	r: bigint[];
}

/** kitamasa_xk with every operation recorded (exponent as a JS number: keep k below 2^53). */
export function kitamasaTrace(cIn: number[], k: number) {
	const c = cIn.map((x) => md(BigInt(x)));
	const d = c.length - 1;
	let r: bigint[] = Array(d).fill(0n);
	r[0] = 1n;
	const ops: KitOp[] = [{ op: 'init', e: 0, bit: -1, r: r.slice() }];
	const bits = k > 0 ? k.toString(2) : '';
	let e = 0;
	for (let i = 0; i < bits.length; i++) {
		const bit = bits.length - 1 - i;
		r = mulMod(r, r, c).res;
		e *= 2;
		ops.push({ op: 'square', e, bit, r: r.slice() });
		if (bits[i] === '1') {
			r = timesX(r, c);
			e += 1;
			ops.push({ op: 'times', e, bit, r: r.slice() });
		}
	}
	return { r, ops };
}

export function kthTerm(a: number[], c: number[], k: number): bigint {
	const d = c.length - 1;
	if (d === 0) return 0n;
	const { r } = kitamasaTrace(c, k);
	return r.reduce((s, x, i) => (s + x * md(BigInt(a[i]))) % MOD, 0n);
}

/** Plain DP a_0..a_k (for tests). */
export function dpTerms(a: number[], c: number[], k: number): bigint[] {
	const d = c.length - 1;
	const out = a.map((x) => md(BigInt(x)));
	for (let i = d; i <= k; i++) {
		let s = 0n;
		for (let j = 1; j <= d; j++) s = (s + md(BigInt(c[j])) * out[i - j]) % MOD;
		out.push(s);
	}
	return out;
}

/** "x^3 = x^2 + 1" for c = (1, 0, 1). */
export function fText(c: number[]): string {
	const d = c.length - 1;
	const terms: string[] = [];
	for (let j = 1; j <= d; j++) {
		const v = bal(md(BigInt(c[j])));
		if (v === 0) continue;
		const pw = d - j;
		const mono = pw === 0 ? '1' : pw === 1 ? 'x' : `x${sup(pw)}`;
		const s = Math.abs(v) === 1 ? mono : pw === 0 ? `${Math.abs(v)}` : `${Math.abs(v)}${mono}`;
		terms.push(terms.length === 0 ? (v < 0 ? `−${s}` : s) : v < 0 ? `− ${s}` : `+ ${s}`);
	}
	return `x${sup(d)} = ${terms.length ? terms.join(' ') : '0'}`;
}

export const sup = (n: number) => String(n).replace(/\d/g, (ch) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(ch)]);

export const messages: Messages = {
	en: {
		init: 'Start: r = x⁰ = 1. Row "a" holds the known terms a(0..{dm1}). Every row below is r = x^e reduced with {f}. k = {k} is {bin} in binary.',
		square: 'Bit {bit} of k: square, r = x^{eh} · x^{eh} = x^{e}, then fold every power ≥ {d} back with {f}.',
		times: 'Bit {bit} of k is 1: multiply by x, r = x^{e} (shift up, fold the top coefficient back).',
		combine: 'x^{k} = Σ p(i) x^i, so a({k}) = Σ p(i) a(i) = {sum} = {ans}.',
	},
	vi: {
		init: 'Bắt đầu: r = x⁰ = 1. Hàng "a" là các số hạng đã biết a(0..{dm1}). Mỗi hàng bên dưới là r = x^e đã rút gọn bằng {f}. k = {k} viết ở hệ nhị phân là {bin}.',
		square: 'Bit {bit} của k: bình phương, r = x^{eh} · x^{eh} = x^{e}, rồi gập mọi lũy thừa ≥ {d} về bằng {f}.',
		times: 'Bit {bit} của k bằng 1: nhân với x, r = x^{e} (dịch lên, gập hệ số cao nhất về).',
		combine: 'x^{k} = Σ p(i) x^i, nên a({k}) = Σ p(i) a(i) = {sum} = {ans}.',
	},
};

export function* kitamasaSteps(inp: KitInput, code = KIT_CODE): Generator<Step<DpTableState>> {
	const line = lineFinder(code);
	const Ln = {
		init: line('r[0] = 1;'),
		square: line('r = mul_mod(r, r, c);'),
		times: line('r = times_x(r, c);'),
		ret: line('return r;'),
	};
	const d = inp.c.length - 1;
	const { ops, r } = kitamasaTrace(inp.c, inp.k);
	const rows = ops.length + 2;
	const cols = Array.from({ length: d }, (_, i) => (i === 0 ? '1' : i === 1 ? 'x' : `x${sup(i)}`));
	const cells = emptyTable(rows, d);
	const rowHeaders: string[] = ['a', ...ops.map((o) => `x${sup(o.e)}`), `a(${inp.k})`];
	for (let i = 0; i < d; i++) cells[0][i] = bal(md(BigInt(inp.a[i])));
	const st = (extra: Partial<DpTableState>): DpTableState => ({ cells: copyTable(cells), rowHeaders, colHeaders: cols, corner: 'e', ...extra });
	const f = fText(inp.c);
	const rowCells = (row: number): Cell[] => Array.from({ length: d }, (_, i) => [row, i] as Cell);
	const marksOf = (cs: Cell[], m: Mark) => Object.fromEntries(cs.map((x) => [`${x[0]},${x[1]}`, m]));
	for (let s = 0; s < ops.length; s++) {
		const o = ops[s];
		const row = s + 1;
		o.r.forEach((v, i) => (cells[row][i] = bal(v)));
		const prev = row - 1;
		yield {
			state: st({
				focusRow: row,
				marks: { ...(s > 0 ? marksOf(rowCells(prev), 'visited') : {}), ...marksOf(rowCells(row), 'active') },
			}),
			line: o.op === 'init' ? Ln.init : o.op === 'square' ? Ln.square : Ln.times,
			msg: o.op,
			vars: { e: o.e, ...(o.bit >= 0 ? { bit: o.bit } : {}) },
			args: { e: o.e, eh: o.e / 2, bit: o.bit, d, f, k: inp.k, bin: inp.k.toString(2), dm1: d - 1 },
		};
	}
	const ans = r.reduce((s, x, i) => (s + x * md(BigInt(inp.a[i]))) % MOD, 0n);
	const lastRow = ops.length;
	const sum = r.map((x, i) => `${bal(x)}·${bal(md(BigInt(inp.a[i])))}`).join(' + ');
	cells[rows - 1][0] = bal(ans);
	for (let i = 1; i < d; i++) cells[rows - 1][i] = '';
	yield {
		state: st({
			active: [rows - 1, 0],
			reads: [...rowCells(0), ...rowCells(lastRow)].map((at) => ({ at })),
			arrows: [],
			path: [[rows - 1, 0]],
			marks: { ...marksOf(rowCells(0), 'visited'), ...marksOf(rowCells(lastRow), 'visited') },
		}),
		line: Ln.ret,
		msg: 'combine',
		vars: { k: inp.k },
		args: { k: inp.k, sum, ans: bal(ans) },
	};
}

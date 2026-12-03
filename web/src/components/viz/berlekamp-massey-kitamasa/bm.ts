/**
 * Model and visualizer steps of the Berlekamp-Massey / Kitamasa page (dp-table engine):
 * berlekamp_massey exactly as in templates/math/berlekamp-massey-kitamasa.cpp, modulo 998244353 (BigInt).
 * One table row per term a_i: the term, the discrepancy d, the length L after the step, and the
 * recurrence c_1..c_L after the step (coefficients shown in balanced form: 998244352 is shown as -1).
 */
import type { Messages, Step } from '../kit/types';
import template from '../../../../../templates/math/berlekamp-massey-kitamasa.cpp?raw';
import { extractBlock, lineFinder, lineOf } from '../kit/stepper/code';
import { copyTable, emptyTable, type Cell, type DpTableState } from '../engines/dp-table/dp-table';
import type { Mark } from '../kit/marks';

export const MOD = 998244353n;
export const BM_CODE = extractBlock(template, 'vector<Mint> berlekamp_massey(');

/** The worked example: a_n = a_{n-1} + a_{n-3} starting 0, 1, 1. */
export const BM_EXAMPLE = [0, 1, 1, 1, 2, 3, 4, 6];

export const md = (x: bigint) => ((x % MOD) + MOD) % MOD;
export const modPow = (b: bigint, e: bigint): bigint => {
	let r = 1n;
	b = md(b);
	for (; e > 0n; e >>= 1n, b = (b * b) % MOD) if (e & 1n) r = (r * b) % MOD;
	return r;
};
/** Balanced representative for display: values above MOD / 2 are shown as negative numbers. */
export const bal = (x: bigint): number => Number(x > MOD / 2n ? x - MOD : x);

export type BmKind = 'ok' | 'grow' | 'fix';
export interface BmIter {
	i: number;
	a: bigint;
	d: bigint;
	pred: bigint;
	kind: BmKind;
	Lbefore: number;
	L: number;
	m: number;
	coef: bigint;
	/** c[1..L] after the step (index 0 unused, = 0). */
	c: bigint[];
	/** c[1..] before the step. */
	cBefore: bigint[];
	b: bigint;
}

/** The template's berlekamp_massey, recording every iteration. Returns c (c[0] = 0) and the trace. */
export function berlekampMassey(input: (number | bigint)[]) {
	const a = input.map((x) => md(BigInt(x)));
	const n = a.length;
	let C: bigint[] = Array(n + 1).fill(0n);
	let B: bigint[] = Array(n + 1).fill(0n);
	C[0] = B[0] = 1n;
	let L = 0;
	let m = 1;
	let b = 1n;
	const recOf = (Cx: bigint[], len: number) => [0n, ...Array.from({ length: len }, (_, j) => md(-Cx[j + 1]))];
	const iters: BmIter[] = [];
	for (let i = 0; i < n; i++) {
		let d = 0n;
		for (let j = 0; j <= L; j++) d = (d + C[j] * a[i - j]) % MOD;
		const cBefore = recOf(C, L);
		const Lbefore = L;
		const pred = md(a[i] - d);
		if (d === 0n) {
			iters.push({ i, a: a[i], d, pred, kind: 'ok', Lbefore, L, m, coef: 0n, c: cBefore, cBefore, b });
			m++;
			continue;
		}
		const T = C.slice();
		const coef = (d * modPow(b, MOD - 2n)) % MOD;
		const mUsed = m;
		for (let j = m; j <= n; j++) C[j] = md(C[j] - coef * B[j - m]);
		let kind: BmKind;
		if (2 * L <= i) {
			L = i + 1 - L;
			B = T;
			b = d;
			m = 1;
			kind = 'grow';
		} else {
			m++;
			kind = 'fix';
		}
		iters.push({ i, a: a[i], d, pred, kind, Lbefore, L, m: mUsed, coef, c: recOf(C, L), cBefore, b });
	}
	return { c: recOf(C, L), L, iters };
}

/** "a_i = a_{i-1} + a_{i-3}" in plain text, balanced coefficients. */
export function recText(c: bigint[]): string {
	const terms: string[] = [];
	for (let j = 1; j < c.length; j++) {
		const v = bal(c[j]);
		if (v === 0) continue;
		const t = `a(i−${j})`;
		const s = Math.abs(v) === 1 ? t : `${Math.abs(v)}·${t}`;
		terms.push(terms.length === 0 ? (v < 0 ? `−${s}` : s) : v < 0 ? `− ${s}` : `+ ${s}`);
	}
	return `a(i) = ${terms.length ? terms.join(' ') : '0'}`;
}

export const messages: Messages = {
	en: {
		init: 'Start with C(x) = 1: the empty recurrence (L = 0), which predicts that every term is 0. B(x) = 1 is the saved older guess.',
		ok: 'i = {i}: the guess {rec} predicts {pred} and a({i}) = {a}: discrepancy d = 0, nothing changes.',
		disc: 'i = {i}: the guess {rec} predicts {pred} but a({i}) = {a}: discrepancy d = {d} ≠ 0.',
		grow: '2L = {twoL} ≤ i = {i}: no recurrence of length {Lb} can be repaired. Subtract d/b = {coef} times B shifted by m = {m}; L becomes i + 1 − L = {L}. New guess: {rec}. The old C is saved as B (with b = {d}).',
		fix: '2L = {twoL} > i = {i}: the length {L} is enough. Subtract d/b = {coef} times B shifted by m = {m}. New guess: {rec}; L stays {L}.',
		done: 'All {n} terms are explained by {rec}: the shortest recurrence has d = {L}.',
	},
	vi: {
		init: 'Bắt đầu với C(x) = 1: hệ thức rỗng (L = 0), dự đoán mọi số hạng đều bằng 0. B(x) = 1 là phỏng đoán cũ được lưu lại.',
		ok: 'i = {i}: phỏng đoán {rec} dự đoán {pred} và a({i}) = {a}: độ lệch d = 0, không có gì thay đổi.',
		disc: 'i = {i}: phỏng đoán {rec} dự đoán {pred} nhưng a({i}) = {a}: độ lệch d = {d} ≠ 0.',
		grow: '2L = {twoL} ≤ i = {i}: không hệ thức độ dài {Lb} nào sửa được. Trừ d/b = {coef} lần B dịch m = {m} vị trí; L thành i + 1 − L = {L}. Phỏng đoán mới: {rec}. C cũ được lưu làm B (với b = {d}).',
		fix: '2L = {twoL} > i = {i}: độ dài {L} vẫn đủ. Trừ d/b = {coef} lần B dịch m = {m} vị trí. Phỏng đoán mới: {rec}; L giữ nguyên {L}.',
		done: 'Cả {n} số hạng đều thỏa {rec}: hệ thức ngắn nhất có d = {L}.',
	},
};

/** Columns: a, d, L, c1..cM. */
export function bmColumns(M: number) {
	return ['a', 'd', 'L', ...Array.from({ length: M }, (_, j) => `c${j + 1}`)];
}

export function* bmSteps(input: number[], code = BM_CODE): Generator<Step<DpTableState>> {
	const line = lineFinder(code);
	const Ln = {
		init: line('C[0] = B[0] = 1;'),
		disc: line('for (int j = 0; j <= L; ++j) d += C[j] * a[i - j];'),
		ok: line('if (d.v == 0) { ++m; continue; }'),
		grow: line('L = i + 1 - L;'),
		fix: lineOf(code, '++m;', line('} else {')),
		ret: line('for (int j = 1; j <= L; ++j) c[j] = Mint(0) - C[j];'),
	};
	const { iters, L, c } = berlekampMassey(input);
	const n = input.length;
	const M = Math.max(1, ...iters.map((t) => t.L));
	const cols = bmColumns(M);
	const cells = emptyTable(n, cols.length);
	for (let i = 0; i < n; i++) cells[i][0] = bal(md(BigInt(input[i])));
	const rowHeaders = Array.from({ length: n }, (_, i) => `i=${i}`);
	const st = (extra: Partial<DpTableState>): DpTableState => ({ cells: copyTable(cells), rowHeaders, colHeaders: cols, corner: 'i', ...extra });
	const fillRow = (t: BmIter) => {
		cells[t.i][1] = bal(t.d);
		cells[t.i][2] = t.L;
		for (let j = 1; j <= M; j++) cells[t.i][2 + j] = j <= t.L ? bal(t.c[j]) : '';
	};
	const readsOf = (t: BmIter) =>
		Array.from({ length: t.Lbefore + 1 }, (_, j) => ({ at: [t.i - j, 0] as Cell, label: j === 0 ? 'a(i)' : `c${j}` }));

	yield { state: st({}), line: Ln.init, msg: 'init', vars: { L: 0, m: 1, b: 1 } };
	let bShown = 1n;
	let mShown = 1;
	for (const t of iters) {
		const recBefore = recText(t.cBefore);
		const base = { i: t.i, a: bal(t.a), pred: bal(t.pred), d: bal(t.d), rec: recBefore };
		if (t.kind === 'ok') {
			fillRow(t);
			mShown = t.m + 1;
			yield {
				state: st({ active: [t.i, 1], reads: readsOf(t), focusRow: t.i }),
				line: Ln.ok,
				msg: 'ok',
				vars: { i: t.i, d: 0, L: t.L, m: mShown, b: bal(bShown) },
				args: base,
			};
			continue;
		}
		cells[t.i][1] = bal(t.d);
		yield {
			state: st({ active: [t.i, 1], reads: readsOf(t), focusRow: t.i, marks: { [`${t.i},1`]: 'bad' as Mark } }),
			line: Ln.disc,
			msg: 'disc',
			vars: { i: t.i, d: bal(t.d), L: t.Lbefore, m: t.m, b: bal(bShown) },
			args: base,
		};
		fillRow(t);
		if (t.kind === 'grow') {
			bShown = t.d;
			mShown = 1;
		} else mShown = t.m + 1;
		const marks: Record<string, Mark> = {};
		for (let j = 1; j <= t.L; j++) if (t.c[j] !== (t.cBefore[j] ?? 0n)) marks[`${t.i},${2 + j}`] = 'active';
		if (t.L !== t.Lbefore) marks[`${t.i},2`] = 'active';
		yield {
			state: st({ marks, focusRow: t.i }),
			line: t.kind === 'grow' ? Ln.grow : Ln.fix,
			msg: t.kind,
			vars: { i: t.i, d: bal(t.d), L: t.L, m: mShown, b: bal(bShown) },
			args: { i: t.i, twoL: 2 * t.Lbefore, Lb: t.Lbefore, L: t.L, coef: bal(t.coef), m: t.m, d: bal(t.d), rec: recText(t.c) },
		};
	}
	const last = n - 1;
	const path: Cell[] = last >= 0 ? Array.from({ length: L }, (_, j) => [last, 3 + j] as Cell) : [];
	yield { state: st({ path }), line: Ln.ret, msg: 'done', vars: { L }, args: { n, L, rec: recText(c) } };
}

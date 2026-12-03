/**
 * Model of the Special Counting Sequences page.
 * - ballotSteps: the dp-table engine runs ballot_table of templates/combinatorics/catalan-ballot.cpp
 *   (rows = balance h from max_h down to 0, columns = prefix length i).
 * - bracket words, balances, the reflection of a bad word, and exact (BigInt) sequences used for the
 *   numbers the page prints (overflow boundaries, memory).
 */
import type { Messages, Step } from '../kit/types';
import template from '../../../../../templates/combinatorics/catalan-ballot.cpp?raw';
import { extractBlock, lineFinder } from '../kit/stepper/code';
import { copyTable, emptyTable, type DpTableState } from '../engines/dp-table/dp-table';

export const BALLOT_CODE = extractBlock(template, 'vector<vector<long long>> ballot_table');

export interface BallotInput {
	n: number;
	maxH: number;
}
/** Worked example: length 6 (the CSES sample), depth not limited (max_h = n / 2 = 3). */
export const EXAMPLE: BallotInput = { n: 6, maxH: 3 };

/** The table exactly as ballot_table builds it (exact integers; small n only). dp[i][h], h in 0..maxH+1. */
export function ballotTable(n: number, maxH: number): number[][] {
	const dp = Array.from({ length: n + 1 }, () => Array<number>(maxH + 2).fill(0));
	dp[0][0] = 1;
	for (let i = 1; i <= n; i++)
		for (let h = 0; h <= maxH; h++) dp[i][h] = (h > 0 ? dp[i - 1][h - 1] : 0) + dp[i - 1][h + 1];
	return dp;
}

export function binomBig(n: number, k: number): bigint {
	if (k < 0 || k > n) return 0n;
	let r = 1n;
	for (let i = 1; i <= k; i++) r = (r * BigInt(n - k + i)) / BigInt(i);
	return r;
}
export const catalanBig = (m: number) => binomBig(2 * m, m) - binomBig(2 * m, m + 1);

export const messages: Messages = {
	en: {
		start: 'dp[0][0] = 1: the empty prefix has balance 0. Column i is the prefix length, row h the balance; the table stops at h = {maxH}.',
		cell: 'dp[{i}][{h}] = {open} + {close} = {v}: {open} prefixes end with "(" (from balance {hm}), {close} end with ")" (from balance {hp}).',
		bottom: 'dp[{i}][0] = {v}: at balance 0 the last bracket must be ")" (from dp[{i1}][1] = {close}); a "(" would come from balance −1.',
		top: 'dp[{i}][{h}] = {open} + 0 = {v}: a ")" would come from balance {hp} > max_h = {maxH}, the column of zeros.',
		catalan: 'dp[{n}][0] = {v}: every balanced sequence of length {n}. Nothing was cut (max_h ≥ n/2), so this is the Catalan number C_{m} = C({n}, {m}) − C({n}, {m1}) = {v}.',
		bounded: 'dp[{n}][0] = {v}: balanced sequences of length {n} with depth at most {maxH}. Without the cap there are C_{m} = {c}; the {cut} deeper ones were cut.',
		odd: 'dp[{n}][0] = 0: an odd length can never return to balance 0.',
	},
	vi: {
		start: 'dp[0][0] = 1: tiền tố rỗng có độ cân bằng 0. Cột i là độ dài tiền tố, hàng h là độ cân bằng; bảng dừng ở h = {maxH}.',
		cell: 'dp[{i}][{h}] = {open} + {close} = {v}: {open} tiền tố kết thúc bằng "(" (từ độ cân bằng {hm}), {close} tiền tố kết thúc bằng ")" (từ độ cân bằng {hp}).',
		bottom: 'dp[{i}][0] = {v}: ở độ cân bằng 0, dấu cuối phải là ")" (từ dp[{i1}][1] = {close}); một "(" sẽ phải đến từ độ cân bằng −1.',
		top: 'dp[{i}][{h}] = {open} + 0 = {v}: một ")" sẽ phải đến từ độ cân bằng {hp} > max_h = {maxH}, cột toàn số 0.',
		catalan: 'dp[{n}][0] = {v}: mọi dãy ngoặc đúng độ dài {n}. Không có gì bị cắt (max_h ≥ n/2), nên đây là số Catalan C_{m} = C({n}, {m}) − C({n}, {m1}) = {v}.',
		bounded: 'dp[{n}][0] = {v}: các dãy ngoặc đúng độ dài {n} có độ sâu không quá {maxH}. Nếu không giới hạn thì có C_{m} = {c}; {cut} dãy sâu hơn đã bị cắt.',
		odd: 'dp[{n}][0] = 0: độ dài lẻ không bao giờ quay về độ cân bằng 0.',
	},
};

export function* ballotSteps({ n, maxH }: BallotInput, code = BALLOT_CODE): Generator<Step<DpTableState>> {
	const line = lineFinder(code);
	const L = {
		start: line('dp[0][0] = 1 % mod;'),
		cell: line('dp[i][h] = (open + close) % mod;'),
		ret: line('return dp;'),
	};
	const rows = maxH + 1;
	const cells = emptyTable(rows, n + 1);
	const R = (h: number) => maxH - h; // row of balance h (largest balance on top)
	const st = (extra: Partial<DpTableState>): DpTableState => ({
		cells: copyTable(cells),
		rowHeaders: Array.from({ length: rows }, (_, r) => `h=${maxH - r}`),
		colHeaders: Array.from({ length: n + 1 }, (_, i) => i),
		corner: 'h \\ i',
		...extra,
	});
	const dp = ballotTable(n, maxH);
	for (let h = 0; h <= maxH; h++) cells[R(h)][0] = dp[0][h];
	yield { state: st({ active: [R(0), 0] }), line: L.start, msg: 'start', vars: { 'dp[0][0]': 1 }, args: { maxH } };
	for (let i = 1; i <= n; i++)
		for (let h = 0; h <= maxH; h++) {
			const open = h > 0 ? dp[i - 1][h - 1] : 0;
			const close = dp[i - 1][h + 1];
			const v = dp[i][h];
			cells[R(h)][i] = v;
			const reads: DpTableState['reads'] = [];
			if (h > 0) reads.push({ at: [R(h - 1), i - 1], label: '(' });
			if (h + 1 <= maxH) reads.push({ at: [R(h + 1), i - 1], label: ')' });
			const msg = h === 0 ? 'bottom' : h === maxH ? 'top' : 'cell';
			yield {
				state: st({ active: [R(h), i], reads }),
				line: L.cell,
				msg,
				vars: { i, h, [`dp[${i}][${h}]`]: v },
				args: { open, close, v, hm: h - 1, hp: h + 1, i1: i - 1, maxH },
			};
		}
	const v = dp[n][0];
	const m = n / 2;
	const finalState = st({ path: [[R(0), n]] });
	if (n % 2 === 1) {
		yield { state: finalState, line: L.ret, msg: 'odd', vars: { [`dp[${n}][0]`]: 0 }, args: { n } };
		return;
	}
	const c = Number(catalanBig(m));
	yield {
		state: finalState,
		line: L.ret,
		msg: maxH >= m ? 'catalan' : 'bounded',
		vars: { [`dp[${n}][0]`]: v },
		args: { n, v, m, m1: m + 1, maxH, c, cut: c - v },
	};
}

/* ---------- bracket words ---------- */

/** Balances after each bracket (prefix sums of +1 / -1), starting from `start`. */
export function balances(word: string, start = 0): number[] {
	const out: number[] = [];
	let h = start;
	for (const ch of word) out.push((h += ch === '(' ? 1 : -1));
	return out;
}
/** Index of the first bracket after which the balance is -1, or -1 when the word never dips. */
export const firstTouch = (word: string) => balances(word).findIndex((b) => b === -1);
/** Flip every bracket after the first touch of -1 (the reflection). */
export function reflect(word: string): string {
	const t = firstTouch(word);
	if (t < 0) return word;
	return word.slice(0, t + 1) + [...word.slice(t + 1)].map((c) => (c === '(' ? ')' : '(')).join('');
}
/** All words of length len with exactly `opens` '(' , in lexicographic order ('(' < ')'). */
export function wordsWith(len: number, opens: number): string[] {
	const out: string[] = [];
	const rec = (w: string, o: number) => {
		if (w.length === len) return void (o === opens && out.push(w));
		if (o < opens) rec(w + '(', o + 1);
		if (w.length - o < len - opens) rec(w + ')', o);
	};
	rec('', 0);
	return out;
}
export const isValid = (w: string) => balances(w).every((b) => b >= 0) && balances(w).at(-1) === 0;

/* ---------- exact sequences (BigInt) for the boundaries ---------- */

export const LL_MAX = (1n << 63n) - 1n;

export function stirling2Big(N: number): bigint[][] {
	const S = Array.from({ length: N + 1 }, () => Array<bigint>(N + 2).fill(0n));
	S[0][0] = 1n;
	for (let n = 1; n <= N; n++) for (let k = 1; k <= n; k++) S[n][k] = BigInt(k) * S[n - 1][k] + S[n - 1][k - 1];
	return S;
}
export function stirling1Big(N: number): bigint[][] {
	const c = Array.from({ length: N + 1 }, () => Array<bigint>(N + 2).fill(0n));
	c[0][0] = 1n;
	for (let n = 1; n <= N; n++) for (let k = 1; k <= n; k++) c[n][k] = BigInt(n - 1) * c[n - 1][k] + c[n - 1][k - 1];
	return c;
}
export function eulerianBig(N: number): bigint[][] {
	const A = Array.from({ length: N + 1 }, () => Array<bigint>(N + 1).fill(0n));
	A[0][0] = 1n;
	for (let n = 1; n <= N; n++)
		for (let k = 0; k < n; k++) A[n][k] = BigInt(k + 1) * A[n - 1][k] + (k > 0 ? BigInt(n - k) * A[n - 1][k - 1] : 0n);
	return A;
}
export const bellBig = (N: number) => stirling2Big(N).map((row) => row.reduce((a, b) => a + b, 0n));
export function derangementsBig(N: number): bigint[] {
	const D = [1n, 0n];
	for (let n = 2; n <= N; n++) D.push(BigInt(n - 1) * (D[n - 1] + D[n - 2]));
	return D;
}
export function partitionsBig(N: number): bigint[] {
	const p = Array<bigint>(N + 1).fill(0n);
	p[0] = 1n;
	for (let part = 1; part <= N; part++) for (let n = part; n <= N; n++) p[n] += p[n - part];
	return p;
}
export function factorialBig(N: number): bigint[] {
	const f = [1n];
	for (let i = 1; i <= N; i++) f.push(f[i - 1] * BigInt(i));
	return f;
}
/** Largest index whose value (a bigint, or the max of a row) is at most LL_MAX. Assumes the sequence grows. */
export function lastFitting(values: (bigint | bigint[])[]): number {
	const v = (x: bigint | bigint[]) => (Array.isArray(x) ? x.reduce((a, b) => (a > b ? a : b), 0n) : x);
	let last = -1;
	values.forEach((x, i) => {
		if (v(x) <= LL_MAX && last === i - 1) last = i;
	});
	return last;
}

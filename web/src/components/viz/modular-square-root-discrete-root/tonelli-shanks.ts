/**
 * Model and visualizer steps of the Modular Square Root / Discrete Root page (dp-table engine):
 * sqrt_mod exactly as in templates/math/mod-sqrt-tonelli-shanks.cpp (Euler's criterion, p - 1 = q * 2^s,
 * the smallest non-residue z, then the Tonelli-Shanks loop). One table row per state of (m, c, t, r);
 * the columns r² and a·t show the invariant r² ≡ a·t (mod p) that the loop keeps.
 * Also the small helpers of the discrete-root figures (primitive root, powers).
 */
import type { Messages, Step } from '../kit/types';
import template from '../../../../../templates/math/mod-sqrt-tonelli-shanks.cpp?raw';
import { extractBlock, lineFinder } from '../kit/stepper/code';
import type { DpTableState } from '../engines/dp-table/dp-table';

export const TS_CODE = extractBlock(template, 'long long sqrt_mod(');
/** Worked example: a = 5, p = 41 (p - 1 = 5 * 2^3, two rounds, root 13). */
export const EXAMPLE = { a: 5, p: 41 };
/** The visualizer accepts primes up to P_MAX (products stay below 2^53). */
export const P_MAX = 1_000_000;
/** Safety cap on loop rounds (the counterexample without the criterion never ends). */
export const ROUND_CAP = 8;

export const mulMod = (a: number, b: number, p: number) => Number((BigInt(a) * BigInt(b)) % BigInt(p));
export function powMod(a: number, e: number, p: number): number {
	let r = 1 % p;
	a = ((a % p) + p) % p;
	while (e > 0) {
		if (e & 1) r = mulMod(r, a, p);
		a = mulMod(a, a, p);
		e = Math.floor(e / 2);
	}
	return r;
}
export function isPrime(n: number): boolean {
	if (n < 2) return false;
	for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
	return true;
}
export const euler = (a: number, p: number) => powMod(a, (p - 1) / 2, p);

/** p - 1 = q * 2^s with q odd. */
export function split(p: number): { q: number; s: number } {
	let q = p - 1,
		s = 0;
	while (q % 2 === 0) {
		q /= 2;
		s++;
	}
	return { q, s };
}
/** The smallest non-residue z and the residues tried before it. */
export function smallestNonResidue(p: number): { z: number; tried: number[] } {
	const tried: number[] = [];
	let z = 2;
	while (euler(z, p) !== p - 1) tried.push(z++);
	return { z, tried };
}

export interface Round {
	/** state after this row: m, c, t, r */
	m: number;
	c: number;
	t: number;
	r: number;
	/** for a loop round: the order exponent i of the old t, the squares t, t², ..., and b */
	i?: number;
	squares?: number[];
	b?: number;
}
export interface Trace {
	a: number;
	p: number;
	/** 'zero' (a = 0 or p = 2: return a), 'none' (criterion fails), 'root' */
	kind: 'zero' | 'none' | 'root';
	crit?: number;
	q?: number;
	s?: number;
	z?: number;
	tried?: number[];
	/** rows[0] is the initial state; one more row per loop round */
	rows: Round[];
	result: number;
	/** the loop was cut at ROUND_CAP rounds (only without the criterion) */
	capped?: boolean;
}

/**
 * sqrt_mod of the template. With `skipCriterion` it runs the loop on a non-residue too (the bug of the
 * counterexample): then i = m every round and the loop never ends, so it stops after `cap` rounds.
 */
export function tonelli(a0: number, p: number, skipCriterion = false, cap = ROUND_CAP): Trace {
	const a = ((a0 % p) + p) % p;
	if (a === 0 || p === 2) return { a, p, kind: 'zero', rows: [], result: a };
	const crit = euler(a, p);
	if (crit !== 1 && !skipCriterion) return { a, p, kind: 'none', crit, rows: [], result: -1 };
	const { q, s } = split(p);
	const { z, tried } = smallestNonResidue(p);
	let m = s,
		c = powMod(z, q, p),
		t = powMod(a, q, p),
		r = powMod(a, (q + 1) / 2, p);
	const rows: Round[] = [{ m, c, t, r }];
	while (t !== 1) {
		if (rows.length > cap) return { a, p, kind: 'root', crit, q, s, z, tried, rows, result: -1, capped: true };
		const squares = [t];
		let i = 0;
		for (let u = t; u !== 1; u = mulMod(u, u, p)) {
			i++;
			squares.push(mulMod(u, u, p));
			if (i > 64) break;
		}
		let b = c;
		for (let j = 0; j < m - i - 1; j++) b = mulMod(b, b, p);
		m = i;
		c = mulMod(b, b, p);
		t = mulMod(t, c, p);
		r = mulMod(r, b, p);
		rows.push({ m, c, t, r, i, squares, b });
	}
	return { a, p, kind: 'root', crit, q, s, z, tried, rows, result: Math.min(r, p - r) };
}

export const messages: Messages = {
	en: {
		zero: 'a = {a}, p = {p}: a = 0 or p = 2, so x = a is the root ({a}² ≡ {a}).',
		start: 'Solve x² ≡ {a} (mod {p}). First Euler’s criterion: a^((p−1)/2) mod p.',
		none: 'a^((p−1)/2) = {a}^{h} ≡ {crit} = p − 1 (mod {p}): {a} is a non-residue, return −1.',
		crit: '{a}^{h} ≡ 1 (mod {p}): {a} is a square. Split p − 1 = {pm1} = {q} · 2^{s} (q odd).',
		z: 'The smallest non-residue is z = {z}: z^((p−1)/2) ≡ p − 1.',
		zTried: 'The smallest non-residue is z = {z}: z^((p−1)/2) ≡ p − 1 ({tried} gave 1: squares).',
		skip: 'Criterion skipped (the bug): {a}^{h} ≡ {crit} = p − 1, so {a} is NOT a square, but the code goes on. p − 1 = {pm1} = {q} · 2^{s}.',
		init: 'Start: m = s = {m}, c = z^q = {c}, t = a^q = {t}, r = a^((q+1)/2) = {r}. Check r² ≡ {r2} ≡ a·t. t ≠ 1: the loop runs.',
		initDone: 'Start: m = s = {m}, c = z^q = {c}, t = a^q = 1, r = a^((q+1)/2) = {r}. t = 1 already: r² ≡ a.',
		order: 'Round {k}: square t until 1: {chain}. So the order of t is 2^i with i = {i} (< m = {mOld}).',
		orderBad: 'Round {k}: square t until 1: {chain}. i = {i} = m: no smaller order to aim for; the loop cannot shrink m.',
		update: 'b = c^(2^(m−i−1)) = {b}; m = i = {m}, c = b² = {c}, t = t·c = {t}, r = r·b = {r}. Check r² ≡ {r2} ≡ a·t.',
		done: 't = 1, so r² ≡ a: {r}² ≡ {a} (mod {p}). Return min(r, p − r) = {x}; the other root is {y}.',
		cap: 'Stopped after {k} rounds: without the criterion the loop runs forever on a non-residue.',
	},
	vi: {
		zero: 'a = {a}, p = {p}: a = 0 hoặc p = 2, nên x = a là căn ({a}² ≡ {a}).',
		start: 'Giải x² ≡ {a} (mod {p}). Trước hết là tiêu chuẩn Euler: a^((p−1)/2) mod p.',
		none: 'a^((p−1)/2) = {a}^{h} ≡ {crit} = p − 1 (mod {p}): {a} không là số chính phương modulo p, trả về −1.',
		crit: '{a}^{h} ≡ 1 (mod {p}): {a} là số chính phương. Tách p − 1 = {pm1} = {q} · 2^{s} (q lẻ).',
		z: 'Số không chính phương nhỏ nhất là z = {z}: z^((p−1)/2) ≡ p − 1.',
		zTried: 'Số không chính phương nhỏ nhất là z = {z}: z^((p−1)/2) ≡ p − 1 ({tried} cho 1: là số chính phương).',
		skip: 'Bỏ qua tiêu chuẩn Euler (lỗi): {a}^{h} ≡ {crit} = p − 1, nên {a} KHÔNG là số chính phương, nhưng code vẫn chạy tiếp. p − 1 = {pm1} = {q} · 2^{s}.',
		init: 'Khởi tạo: m = s = {m}, c = z^q = {c}, t = a^q = {t}, r = a^((q+1)/2) = {r}. Kiểm tra r² ≡ {r2} ≡ a·t. t ≠ 1: vòng lặp chạy.',
		initDone: 'Khởi tạo: m = s = {m}, c = z^q = {c}, t = a^q = 1, r = a^((q+1)/2) = {r}. t = 1 ngay: r² ≡ a.',
		order: 'Vòng {k}: bình phương t đến khi bằng 1: {chain}. Vậy cấp của t là 2^i với i = {i} (< m = {mOld}).',
		orderBad: 'Vòng {k}: bình phương t đến khi bằng 1: {chain}. i = {i} = m: không có cấp nhỏ hơn để nhắm tới; vòng lặp không giảm được m.',
		update: 'b = c^(2^(m−i−1)) = {b}; m = i = {m}, c = b² = {c}, t = t·c = {t}, r = r·b = {r}. Kiểm tra r² ≡ {r2} ≡ a·t.',
		done: 't = 1 nên r² ≡ a: {r}² ≡ {a} (mod {p}). Trả về min(r, p − r) = {x}; căn còn lại là {y}.',
		cap: 'Dừng sau {k} vòng: thiếu tiêu chuẩn Euler, vòng lặp chạy mãi với số không chính phương.',
	},
};

export const COLS = ['m', 'c', 't', 'r', 'r² mod p', 'a·t mod p', 'i', 'b'];

/** The steps of sqrt_mod(a, p) for the visualizer and the step figures. Row k = 0 is the start state, row k the state after round k. */
export function* tsSteps(a0: number, p: number, skipCriterion = false, code = TS_CODE): Generator<Step<DpTableState>> {
	const line = lineFinder(code);
	const L = {
		start: line('a %= p;'),
		zero: line('if (a == 0 || p == 2) return a;'),
		crit: line('if (euler_criterion(a, p) != 1) return -1;'),
		split: line('long long q = p - 1;'),
		z: line('while (euler_criterion(z, p) != p - 1) ++z;'),
		init: line('long long r = pow_mod(a, (q + 1) / 2, p);'),
		order: line('for (long long u = t; u != 1; u = mul_mod(u, u, p)) ++i;'),
		update: line('r = mul_mod(r, b, p);'),
		ret: line('return min(r, p - r);'),
	};
	const tr = tonelli(a0, p, skipCriterion);
	const a = tr.a;
	const cells: (string | number | null)[][] = [];
	const rowHeaders: string[] = [];
	const st = (extra: Partial<DpTableState>): DpTableState => ({
		cells: cells.map((r) => [...r]),
		rowHeaders: [...rowHeaders],
		colHeaders: COLS,
		corner: `a = ${a}, p = ${p}`,
		...extra,
	});
	if (tr.kind === 'zero') {
		yield { state: st({}), line: L.zero, msg: 'zero', vars: { a, p } };
		return;
	}
	const h = (p - 1) / 2;
	yield { state: st({}), line: L.start, msg: 'start', vars: { a, p } };
	if (tr.kind === 'none') {
		yield { state: st({}), line: L.crit, msg: 'none', vars: { a, p, crit: tr.crit! }, args: { h } };
		return;
	}
	const skipped = tr.crit !== 1;
	yield { state: st({}), line: L.split, msg: skipped ? 'skip' : 'crit', vars: { q: tr.q!, s: tr.s! }, args: { a, p, h, pm1: p - 1, crit: tr.crit! } };
	const tried = tr.tried!.join(', ');
	yield { state: st({}), line: L.z, msg: tried ? 'zTried' : 'z', vars: { z: tr.z! }, args: { tried } };
	const r2 = (r: number) => mulMod(r, r, p);
	const at = (t: number) => mulMod(a, t, p);
	const r0 = tr.rows[0];
	cells.push([r0.m, r0.c, r0.t, r0.r, r2(r0.r), at(r0.t), null, null]);
	rowHeaders.push('k = 0');
	yield {
		state: st({ active: [0, 3], marks: { '0,4': 'done', '0,5': 'done' } }),
		line: L.init,
		msg: r0.t === 1 ? 'initDone' : 'init',
		vars: { m: r0.m, c: r0.c, t: r0.t, r: r0.r },
		args: { r2: r2(r0.r) },
	};
	for (let k = 1; k < tr.rows.length; k++) {
		const prev = tr.rows[k - 1];
		const row = tr.rows[k];
		const chain = row.squares!.map((v, j) => `t^(2^${j}) = ${v}`).join(', ');
		const bad = row.i! >= prev.m;
		cells.push([prev.m, prev.c, prev.t, prev.r, r2(prev.r), at(prev.t), row.i!, null]);
		rowHeaders.push(`k = ${k}`);
		const ri = cells.length - 1;
		yield {
			state: st({ active: [ri, 6], focusRow: ri, bad: bad ? [[ri, 6]] : undefined }),
			line: L.order,
			msg: bad ? 'orderBad' : 'order',
			vars: { i: row.i! },
			args: { k, chain, mOld: prev.m },
		};
		cells[ri] = [row.m, row.c, row.t, row.r, r2(row.r), at(row.t), row.i!, row.b!];
		yield {
			state: st({ active: [ri, 3], focusRow: ri, marks: { [`${ri},4`]: 'done', [`${ri},5`]: 'done' }, bad: bad ? [[ri, 6]] : undefined }),
			line: L.update,
			msg: 'update',
			vars: { m: row.m, c: row.c, t: row.t, r: row.r, b: row.b! },
			args: { r2: r2(row.r) },
		};
	}
	if (tr.capped) {
		yield { state: st({}), line: L.order, msg: 'cap', args: { k: tr.rows.length - 1 } };
		return;
	}
	const last = tr.rows[tr.rows.length - 1];
	yield {
		state: st({ path: [[tr.rows.length - 1, 3]] }),
		line: L.ret,
		msg: 'done',
		vars: { x: tr.result },
		args: { r: last.r, a, p, y: p - tr.result },
	};
}

/** Visualizer input "a p": p prime, 2 <= p <= P_MAX, any integer a (reduced mod p). */
export function parseInput(s: string): { a: number; p: number } | null {
	const t = s.trim().split(/[\s,]+/).map(Number);
	if (t.length !== 2 || t.some((v) => !Number.isInteger(v))) return null;
	const [a, p] = t;
	if (p < 2 || p > P_MAX || !isPrime(p) || Math.abs(a) > 1e15) return null;
	return { a, p };
}

/** The smallest primitive root of a prime p (small p only). */
export function primitiveRoot(p: number): number {
	if (p === 2) return 1;
	const qs: number[] = [];
	let n = p - 1;
	for (let d = 2; d * d <= n; d++)
		if (n % d === 0) {
			qs.push(d);
			while (n % d === 0) n /= d;
		}
	if (n > 1) qs.push(n);
	for (let g = 2; ; g++) if (qs.every((q) => powMod(g, (p - 1) / q, p) !== 1)) return g;
}
export const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

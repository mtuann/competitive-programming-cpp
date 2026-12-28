/**
 * Model and visualizer steps of the BSGS / Discrete Log page (dp-table engine): discrete_log and
 * bsgs_coprime exactly as in templates/math/discrete-log-bsgs.cpp, for small moduli.
 * Reduction phase: one row per gcd step (g, b, m, add, k). BSGS phase: row 0 holds the baby steps a^q
 * (q = 0..n), row 1 the giant steps b * a^(-p n) (p = 0..n); a giant value found in row 0 gives x = p n + q.
 */
import type { Messages, Step } from '../kit/types';
import type { Mark } from '../kit/marks';
import template from '../../../../../templates/math/discrete-log-bsgs.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import { emptyTable, type DpTableState } from '../engines/dp-table/dp-table';

export const BSGS_CODE = extractBlock(template, 'optional<long long> bsgs_coprime(', 'int main(');
/** Worked example: 2^x = 10 (mod 29); n = 6, the answer is 23 = 3 * 6 + 5. */
export const EXAMPLE = { a: 2, b: 10, m: 29 };
/** Reduction example (sample case 3 of the motivating problem): 8^x = 6 (mod 10), answer 4. */
export const REDUCE_EXAMPLE = { a: 8, b: 6, m: 10 };
export const MAX_M = 300;

export const norm = (x: number, m: number) => ((x % m) + m) % m;
export const mulMod = (a: number, b: number, m: number) => Number((BigInt(a) * BigInt(b)) % BigInt(m));
export function powMod(a: number, e: number, m: number): number {
	let r = 1 % m;
	let b = norm(a, m);
	while (e > 0) {
		if (e & 1) r = mulMod(r, b, m);
		b = mulMod(b, b, m);
		e = Math.floor(e / 2);
	}
	return r;
}
export const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
export function inverse(a: number, m: number): number {
	let [r0, r1, s0, s1] = [norm(a, m), m, 1, 0];
	while (r1 !== 0) {
		const q = Math.floor(r0 / r1);
		[r0, r1] = [r1, r0 - q * r1];
		[s0, s1] = [s1, s0 - q * s1];
	}
	return r0 === 1 ? norm(s0, m) : -1;
}
/** The brute force: walk a^0, a^1, ... (0^0 = 1). */
export function bruteLog(a: number, b: number, m: number): number {
	let cur = 1 % m;
	for (let k = 0; k <= m + 31; k++) {
		if (cur === b) return k;
		cur = mulMod(cur, norm(a, m), m);
	}
	return -1;
}
/** floor(sqrt(m)) + 1, the table size of the template. */
export const tableSize = (m: number) => Math.floor(Math.sqrt(m)) + 1;

export interface ReduceRow {
	g: number;
	b: number;
	m: number;
	add: number;
	k: number;
}
export interface Trace {
	kind: 'trivial' | 'zero' | 'hit' | 'modone' | 'nosol' | 'bsgs';
	/** a, b, m after normalization */
	a: number;
	b: number;
	m: number;
	reduce: ReduceRow[];
	/** BSGS phase (kind = 'bsgs'): modulus, target, n, baby values, factor, giant values, matches */
	mod?: number;
	target?: number;
	k?: number;
	n?: number;
	baby?: number[];
	factor?: number;
	giant?: number[];
	matches?: { p: number; q: number; x: number }[];
	rest?: number;
	answer: number;
}

/** discrete_log of the template with every intermediate value. */
export function trace(a0: number, b0: number, m0: number): Trace {
	const base = { reduce: [] as ReduceRow[] };
	if (m0 === 1) return { ...base, kind: 'trivial', a: 0, b: 0, m: 1, answer: 0 };
	const a = norm(a0, m0);
	let b = norm(b0, m0);
	let mod = m0;
	if (b === 1 % mod) return { ...base, kind: 'trivial', a, b, m: m0, answer: 0 };
	if (a === 0) return { ...base, kind: 'zero', a, b, m: m0, answer: b === 0 ? 1 : -1 };
	const reduce: ReduceRow[] = [];
	let add = 0;
	let k = 1 % mod;
	for (;;) {
		const g = gcd(a, mod);
		if (g === 1) break;
		if (b === k) return { reduce, kind: 'hit', a, b: norm(b0, m0), m: m0, answer: add, mod, k };
		if (b % g !== 0) {
			reduce.push({ g, b, m: mod, add, k });
			return { reduce, kind: 'nosol', a, b: norm(b0, m0), m: m0, answer: -1, mod, k };
		}
		b /= g;
		mod /= g;
		add++;
		k = mulMod(k, a / g, mod);
		reduce.push({ g, b, m: mod, add, k });
		if (mod === 1) return { reduce, kind: 'modone', a, b: norm(b0, m0), m: m0, answer: add, mod, k };
	}
	const invK = inverse(k, mod);
	const target = mulMod(b, invK, mod);
	const t: Trace = { reduce, kind: 'bsgs', a, b: norm(b0, m0), m: m0, answer: -1, mod, target, k };
	// bsgs_coprime(a, target, mod)
	const aa = norm(a, mod);
	if (mod === 1 || target === 1 % mod) {
		t.rest = 0;
		t.answer = add;
		return t;
	}
	const n = tableSize(mod);
	const baby: number[] = [];
	let cur = 1 % mod;
	for (let q = 0; q <= n; q++) {
		baby.push(cur);
		cur = mulMod(cur, aa, mod);
	}
	const factor = powMod(inverse(aa, mod), n, mod);
	const giant: number[] = [];
	const matches: { p: number; q: number; x: number }[] = [];
	cur = target;
	for (let p = 0; p <= n; p++) {
		giant.push(cur);
		const q = baby.indexOf(cur);
		if (q >= 0) matches.push({ p, q, x: p * n + q });
		cur = mulMod(cur, factor, mod);
	}
	Object.assign(t, { n, baby, factor, giant, matches });
	if (matches.length) {
		t.rest = Math.min(...matches.map((x) => x.x));
		t.answer = add + t.rest;
	}
	return t;
}
export const discreteLog = (a: number, b: number, m: number) => trace(a, b, m).answer;

export const messages: Messages = {
	en: {
		trivial: 'b ≡ 1 (mod m) (or m = 1): a⁰ = 1 already works, so x = 0.',
		zero: 'a ≡ 0: the powers are 1, 0, 0, … So x = 1 when b = 0, and there is no solution otherwise.',
		gcd: 'g = gcd(a, m) = {g} > 1. b is divisible by g, so one factor a is forced: divide b and m by g, add = {add}, k = k · (a/g) = {k} (mod {m}).',
		hit: 'b = k: the {add} forced factors already give a^{add} ≡ b. The answer is x = {add}.',
		modone: 'The modulus became 1: after {add} forced factors every residue matches. The answer is x = {add}.',
		nosol: 'g = {g} does not divide b = {b}, but every a^x with x ≥ 1 is a multiple of g modulo m: no solution.',
		target: 'gcd(a, {m}) = 1. Remaining equation: a^y ≡ b · k⁻¹ = {t} (mod {m}), and x = {add} + y. Table size n = {n}.',
		baby: 'Baby step q = {q}: a^{q} ≡ {v} (mod {m}). Store {v} → {q}.',
		dup: 'Baby step q = {q}: a^{q} ≡ {v} again. Keep the first q = {first}, so the answer stays minimal.',
		factor: 'Giant factor a^(−n) = a^(−{n}) ≡ {f} (mod {m}). Each giant step multiplies by it.',
		giant: 'Giant step p = {p}: b · a^(−{n}·{p}) ≡ {v}. Not among the baby values.',
		match: 'Giant step p = {p}: b · a^(−{n}·{p}) ≡ {v} = a^{q}. So a^({n}·{p} + {q}) ≡ b: candidate y = {y}.',
		done: 'Smallest candidate y = {y}, so x = {add} + {y} = {x}.',
		none: 'No giant value met a baby value: a^x ≡ b has no solution.',
	},
	vi: {
		trivial: 'b ≡ 1 (mod m) (hoặc m = 1): a⁰ = 1 đã thỏa, nên x = 0.',
		zero: 'a ≡ 0: các lũy thừa là 1, 0, 0, … Nên x = 1 khi b = 0, ngược lại vô nghiệm.',
		gcd: 'g = gcd(a, m) = {g} > 1. b chia hết cho g, nên buộc phải có một thừa số a: chia b và m cho g, add = {add}, k = k · (a/g) = {k} (mod {m}).',
		hit: 'b = k: {add} thừa số bắt buộc đã cho a^{add} ≡ b. Đáp án x = {add}.',
		modone: 'Modulo đã thành 1: sau {add} thừa số bắt buộc mọi số dư đều khớp. Đáp án x = {add}.',
		nosol: 'g = {g} không phải là ước của b = {b}, nhưng mọi a^x với x ≥ 1 đều là bội của g theo modulo m: vô nghiệm.',
		target: 'gcd(a, {m}) = 1. Phương trình còn lại: a^y ≡ b · k⁻¹ = {t} (mod {m}), và x = {add} + y. Kích thước bảng n = {n}.',
		baby: 'Bước nhỏ q = {q}: a^{q} ≡ {v} (mod {m}). Lưu {v} → {q}.',
		dup: 'Bước nhỏ q = {q}: lại gặp a^{q} ≡ {v}. Giữ q = {first} đầu tiên để đáp án nhỏ nhất.',
		factor: 'Hệ số bước lớn a^(−n) = a^(−{n}) ≡ {f} (mod {m}). Mỗi bước lớn nhân thêm số này.',
		giant: 'Bước lớn p = {p}: b · a^(−{n}·{p}) ≡ {v}. Không có trong các giá trị bước nhỏ.',
		match: 'Bước lớn p = {p}: b · a^(−{n}·{p}) ≡ {v} = a^{q}. Vậy a^({n}·{p} + {q}) ≡ b: ứng viên y = {y}.',
		done: 'Ứng viên nhỏ nhất y = {y}, nên x = {add} + {y} = {x}.',
		none: 'Không giá trị bước lớn nào gặp giá trị bước nhỏ: a^x ≡ b vô nghiệm.',
	},
};

export function* bsgsSteps(a0: number, b0: number, m0: number, code = BSGS_CODE): Generator<Step<DpTableState>> {
	const L = lineTable(code, {
		trivial: ['optional<long long> discrete_log(', 'if (b == 1 % mod) {'],
		zero: 'if (a == 0) {',
		gcd: 'long long g = gcd(a, mod);',
		divide: 'b /= g;',
		hit: '        if (b == k) {',
		modone: ['++add;', 'return add;'],
		nosol: 'if (b % g != 0) {',
		target: 'long long target = mul_mod(b, inv_k, mod);',
		baby: 'baby[cur] = q;',
		dup: 'if (!baby.count(cur)) {',
		factor: 'long long factor = pow_mod(inv_a, n, mod);',
		giant: 'auto it = baby.find(cur);',
		match: 'long long candidate = p * n + it->second;',
		done: 'return add + *rest;',
		none: ['auto rest = bsgs_coprime(a, target, mod);', 'return nullopt;'],
	});
	const t = trace(a0, b0, m0);
	const one = (msg: string, line: number, vars: Record<string, number>) =>
		({ state: { cells: [[t.answer]], rowHeaders: ['x'], colHeaders: [`${t.a}^x ≡ ${t.b} (mod ${t.m})`], path: [[0, 0]] }, line, msg, vars }) as Step<DpTableState>;
	if (t.kind === 'trivial') return yield one('trivial', L.trivial, { x: 0 });
	if (t.kind === 'zero') return yield one('zero', L.zero, { x: t.answer });

	// reduction phase
	const red = t.reduce;
	const rcols = ['g', 'b', 'm', 'add', 'k'];
	const rcells = (upto: number) => [[null, t.b, t.m, 0, 1 % t.m] as (number | null)[], ...red.slice(0, upto).map((r) => [r.g, r.b, r.m, r.add, r.k])];
	const rstate = (upto: number, extra: Partial<DpTableState> = {}): DpTableState => ({
		cells: rcells(upto),
		rowHeaders: ['start', ...red.slice(0, upto).map((_, i) => `step ${i + 1}`)],
		colHeaders: rcols,
		corner: `a = ${t.a}`,
		...extra,
	});
	const okSteps = t.kind === 'nosol' ? red.length - 1 : red.length;
	for (let i = 0; i < okSteps; i++) {
		const r = red[i];
		yield { state: rstate(i + 1, { focusRow: i + 1, active: [i + 1, 0] }), line: L.divide, msg: 'gcd', vars: { g: r.g, add: r.add, k: r.k, m: r.m } };
	}
	if (t.kind === 'nosol') {
		const r = red[red.length - 1];
		const s = rstate(okSteps);
		s.cells.push([r.g, r.b, r.m, null, null]);
		s.rowHeaders = [...(s.rowHeaders ?? []), 'stop'];
		s.bad = [[okSteps + 1, 0], [okSteps + 1, 1]];
		return yield { state: s, line: L.nosol, msg: 'nosol', vars: { g: r.g, b: r.b } };
	}
	if (t.kind === 'hit' || t.kind === 'modone') {
		const hit = t.kind === 'hit';
		return yield { state: rstate(red.length, { path: hit ? [[red.length, 1], [red.length, 4], [red.length, 3]] : [[red.length, 2], [red.length, 3]] }), line: hit ? L.hit : L.modone, msg: t.kind, vars: { add: t.answer } };
	}

	// BSGS phase
	const mod = t.mod!;
	const add = red.length;
	if (t.n === undefined) {
		return yield { state: rstate(red.length, { path: [[red.length, 3]] }), line: L.done, msg: 'done', vars: { add, y: 0, x: t.answer } };
	}
	const n = t.n;
	const cells = emptyTable(2, n + 1);
	const st = (extra: Partial<DpTableState>): DpTableState => ({
		cells: cells.map((r) => [...r]),
		rowHeaders: ['a^q', `b·a^(−${n}p)`],
		colHeaders: Array.from({ length: n + 1 }, (_, i) => String(i)),
		corner: 'q / p',
		...extra,
	});
	yield { state: st({}), line: L.target, msg: 'target', vars: { t: t.target!, n, m: mod, add } };
	const first = new Map<number, number>();
	const marks: Record<string, Mark> = {};
	t.baby!.forEach((v, q) => {
		cells[0][q] = v;
		if (first.has(v)) {
			marks[`0,${q}`] = 'muted';
			return void 0;
		}
		first.set(v, q);
	});
	// replay baby steps one at a time
	for (let q = 0; q <= n; q++) {
		const v = t.baby![q];
		const c = emptyTable(2, n + 1);
		for (let j = 0; j <= q; j++) c[0][j] = t.baby![j];
		const m2: Record<string, Mark> = {};
		for (let j = 0; j < q; j++) if (marks[`0,${j}`]) m2[`0,${j}`] = marks[`0,${j}`]!;
		const dup = first.get(v)! < q;
		if (dup) m2[`0,${first.get(v)}`] = 'visited';
		yield {
			state: { ...st({}), cells: c, active: [0, q], marks: m2, focusRow: 0 },
			line: dup ? L.dup : L.baby,
			msg: dup ? 'dup' : 'baby',
			vars: { q, v, m: mod },
			args: { first: first.get(v)! },
		};
	}
	const babyMarks = { ...marks };
	yield { state: st({ marks: babyMarks }), line: L.factor, msg: 'factor', vars: { n, f: t.factor!, m: mod } };
	const best = t.rest;
	for (let p = 0; p <= n; p++) {
		const v = t.giant![p];
		cells[1][p] = v;
		const mt = t.matches!.find((x) => x.p === p);
		if (mt) {
			marks[`1,${p}`] = 'done';
			marks[`0,${mt.q}`] = 'done';
			yield {
				state: st({ marks: { ...marks }, arrows: [{ from: [1, p], to: [0, mt.q], label: `y = ${mt.x}`, mark: 'done' }] }),
				line: L.match,
				msg: 'match',
				vars: { p, v, q: mt.q, y: mt.x },
				args: { n },
			};
		} else {
			yield { state: st({ marks: { ...marks }, active: [1, p] }), line: L.giant, msg: 'giant', vars: { p, v }, args: { n } };
		}
	}
	if (best === undefined) {
		return yield { state: st({ marks: { ...marks } }), line: L.none, msg: 'none', vars: {} };
	}
	const win = t.matches!.find((x) => x.x === best)!;
	yield {
		state: st({ marks: { ...babyMarks }, path: [[1, win.p], [0, win.q]] }),
		line: L.done,
		msg: 'done',
		vars: { add, y: best, x: t.answer },
	};
}

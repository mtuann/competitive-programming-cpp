/**
 * Model and visualizer steps of the Counting Basics page (dp-table engine): the Comb struct of
 * templates/math/factorial-binomial-mod.cpp. Row 0 = fact[0..max_n], row 1 = inv_fact[0..max_n],
 * filled forward, one Fermat inverse, filled backward, then one query binom(n, k).
 */
import type { Messages, Step } from '../kit/types';
import template from '../../../../../templates/math/factorial-binomial-mod.cpp?raw';
import { extractBlock, lineFinder } from '../kit/stepper/code';
import { copyTable, emptyTable, type DpTableState } from '../engines/dp-table/dp-table';

export const COMB_CODE = extractBlock(template, 'struct Comb');

export interface CombInput {
	maxN: number;
	mod: number;
	n: number;
	k: number;
}
/** Worked example: Distributing Apples with n = 3 children, m = 4 apples -> C(6, 2), modulo the small prime 11. */
export const EXAMPLE: CombInput = { maxN: 6, mod: 11, n: 6, k: 2 };
/** Counterexample: the table modulo 5 is asked for C(6, 1) although 6 >= 5. */
export const BAD: CombInput = { maxN: 6, mod: 5, n: 6, k: 1 };

export function powMod(a: number, e: number, m: number): number {
	let r = 1 % m;
	let b = a % m;
	while (e > 0) {
		if (e & 1) r = (r * b) % m;
		b = (b * b) % m;
		e = Math.floor(e / 2);
	}
	return r;
}

export function isPrime(x: number): boolean {
	if (x < 2) return false;
	for (let d = 2; d * d <= x; d++) if (x % d === 0) return false;
	return true;
}

/** The two tables exactly as the template builds them (small numbers only: products stay below 2^53). */
export function tables(maxN: number, mod: number) {
	const fact = [1 % mod];
	for (let i = 1; i <= maxN; i++) fact.push((fact[i - 1] * i) % mod);
	const inv = Array<number>(maxN + 1).fill(0);
	inv[maxN] = powMod(fact[maxN], mod - 2, mod);
	for (let i = maxN; i > 0; i--) inv[i - 1] = (inv[i] * i) % mod;
	return { fact, inv };
}

/** binom(n, k) of the template. */
export function binomTable(maxN: number, mod: number, n: number, k: number): number {
	if (n < 0 || n > maxN || k < 0 || k > n) return 0;
	const { fact, inv } = tables(maxN, mod);
	return (((fact[n] * inv[k]) % mod) * inv[n - k]) % mod;
}

/** Exact C(n, k) as a bigint (brute force for the tests and the true value in messages). */
export function binomExact(n: number, k: number): bigint {
	if (k < 0 || k > n) return 0n;
	let r = 1n;
	for (let i = 1; i <= k; i++) r = (r * BigInt(n - k + i)) / BigInt(i);
	return r;
}

export const messages: Messages = {
	en: {
		start: 'fact[0] = 1: the empty product. The table is indexed by the value itself, 0..{maxN}, modulo p = {mod}.',
		fact: 'fact[{i}] = fact[{prev}] · {i} mod {mod} = {pv} · {i} mod {mod} = {v}.',
		factZero: 'fact[{i}] = {pv} · {i} mod {mod} = 0: the factor {i} is a multiple of p = {mod}, so every later factorial is 0 too.',
		fermat: 'One inverse by Fermat: inv_fact[{maxN}] = fact[{maxN}]^(p−2) = {f}^{e} mod {mod} = {v}. Check: {f} · {v} mod {mod} = {chk}.',
		fermatZero: 'fact[{maxN}] = 0 has no inverse: pow(0, p − 2) returns 0, and every inv_fact below inherits the 0. The table is broken because max_n ≥ p.',
		back: 'inv_fact[{i}] = inv_fact[{next}] · {next} mod {mod} = {nv} · {next} mod {mod} = {v}, because 1/{i}! = (1/{next}!) · {next}.',
		query: 'binom({n}, {k}) = fact[{n}] · inv_fact[{k}] · inv_fact[{nk}] mod {mod} = {a} · {b} · {c} mod {mod} = {v}. The exact C({n}, {k}) = {exact}, and {exact} mod {mod} = {want}.',
		queryBad: 'binom({n}, {k}) reads fact[{n}] = 0 and returns 0, but C({n}, {k}) = {exact} ≡ {want} (mod {mod}). Wrong: for n ≥ p use Lucas.',
		range: 'binom({n}, {k}) = 0: the query is outside 0 ≤ k ≤ n ≤ max_n = {maxN}.',
	},
	vi: {
		start: 'fact[0] = 1: tích rỗng. Bảng được đánh chỉ số bằng chính giá trị, 0..{maxN}, theo modulo p = {mod}.',
		fact: 'fact[{i}] = fact[{prev}] · {i} mod {mod} = {pv} · {i} mod {mod} = {v}.',
		factZero: 'fact[{i}] = {pv} · {i} mod {mod} = 0: thừa số {i} là bội của p = {mod}, nên mọi giai thừa phía sau cũng bằng 0.',
		fermat: 'Một nghịch đảo bằng Fermat: inv_fact[{maxN}] = fact[{maxN}]^(p−2) = {f}^{e} mod {mod} = {v}. Kiểm tra: {f} · {v} mod {mod} = {chk}.',
		fermatZero: 'fact[{maxN}] = 0 không có nghịch đảo: pow(0, p − 2) trả về 0, và mọi inv_fact bên dưới đều thành 0. Bảng hỏng vì max_n ≥ p.',
		back: 'inv_fact[{i}] = inv_fact[{next}] · {next} mod {mod} = {nv} · {next} mod {mod} = {v}, vì 1/{i}! = (1/{next}!) · {next}.',
		query: 'binom({n}, {k}) = fact[{n}] · inv_fact[{k}] · inv_fact[{nk}] mod {mod} = {a} · {b} · {c} mod {mod} = {v}. Giá trị đúng C({n}, {k}) = {exact}, và {exact} mod {mod} = {want}.',
		queryBad: 'binom({n}, {k}) đọc fact[{n}] = 0 và trả về 0, nhưng C({n}, {k}) = {exact} ≡ {want} (mod {mod}). Sai: khi n ≥ p hãy dùng Lucas.',
		range: 'binom({n}, {k}) = 0: truy vấn nằm ngoài 0 ≤ k ≤ n ≤ max_n = {maxN}.',
	},
};

export function* combSteps({ maxN, mod, n, k }: CombInput, code = COMB_CODE): Generator<Step<DpTableState>> {
	const line = lineFinder(code);
	const L = {
		start: line('fact[0] = 1;'),
		fact: line('fact[i] = fact[i - 1] * i % mod;'),
		fermat: line('inv_fact[max_n] = mod_pow('),
		back: line('inv_fact[i - 1] = inv_fact[i] * i % mod;'),
		query: line('return fact[n] * inv_fact[k] % mod * inv_fact[n - k] % mod;'),
		range: line('if (n < 0 || n > max_n || k < 0 || k > n) return 0;'),
	};
	const cols = maxN + 1;
	const cells = emptyTable(2, cols);
	const st = (extra: Partial<DpTableState>): DpTableState => ({
		cells: copyTable(cells),
		rowHeaders: ['fact', 'inv_fact'],
		colHeaders: Array.from({ length: cols }, (_, i) => i),
		corner: 'i',
		...extra,
	});
	const { fact, inv } = tables(maxN, mod);
	cells[0][0] = fact[0];
	yield { state: st({ active: [0, 0] }), line: L.start, msg: 'start', vars: { maxN, mod } };
	for (let i = 1; i <= maxN; i++) {
		cells[0][i] = fact[i];
		const zero = fact[i] === 0 && fact[i - 1] !== 0;
		yield {
			state: st({ active: [0, i], reads: [{ at: [0, i - 1], label: `·${i}` }], ...(fact[i] === 0 ? { bad: [[0, i]] } : {}) }),
			line: L.fact,
			msg: zero ? 'factZero' : 'fact',
			vars: { i, [`fact[${i}]`]: fact[i] },
			args: { prev: i - 1, pv: fact[i - 1], v: fact[i], mod },
		};
	}
	cells[1][maxN] = inv[maxN];
	const f = fact[maxN];
	yield {
		state: st({ active: [1, maxN], reads: [{ at: [0, maxN], label: 'p−2', mark: f === 0 ? 'bad' : 'visited' }], ...(f === 0 ? { bad: [[0, maxN]] } : {}) }),
		line: L.fermat,
		msg: f === 0 ? 'fermatZero' : 'fermat',
		vars: { [`inv_fact[${maxN}]`]: inv[maxN] },
		args: { maxN, f, e: mod - 2, mod, v: inv[maxN], chk: (f * inv[maxN]) % mod },
	};
	for (let i = maxN; i > 0; i--) {
		cells[1][i - 1] = inv[i - 1];
		yield {
			state: st({ active: [1, i - 1], reads: [{ at: [1, i], label: `·${i}` }] }),
			line: L.back,
			msg: 'back',
			vars: { i: i - 1, [`inv_fact[${i - 1}]`]: inv[i - 1] },
			args: { next: i, nv: inv[i], v: inv[i - 1], mod },
		};
	}
	if (n < 0 || n > maxN || k < 0 || k > n) {
		yield { state: st({}), line: L.range, msg: 'range', vars: { n, k }, args: { maxN } };
		return;
	}
	const v = (((fact[n] * inv[k]) % mod) * inv[n - k]) % mod;
	const exact = binomExact(n, k);
	const want = Number(exact % BigInt(mod));
	const cellsUsed: [number, number][] = [
		[0, n],
		[1, k],
		[1, n - k],
	];
	yield {
		state: st(v === want ? { path: cellsUsed } : { bad: [...cellsUsed, ...fact.flatMap((f, i) => (f === 0 && (i === 0 || fact[i - 1] !== 0) ? [[0, i] as [number, number]] : []))] }),
		line: L.query,
		msg: v === want ? 'query' : 'queryBad',
		vars: { n, k, [`binom(${n}, ${k})`]: v },
		args: { nk: n - k, a: fact[n], b: inv[k], c: inv[n - k], v, mod, exact: exact.toString(), want },
	};
}

/** Legend of the page's figures and visualizer (replaces the engine's DP wording). */
export const combLegend = {
	en: [
		{ mark: 'active', label: 'cell being computed' },
		{ mark: 'visited', label: 'cell it reads' },
		{ mark: 'done', label: 'cells of the answer' },
		{ mark: 'bad', label: 'a 0 that breaks the table / a wrong read' },
	],
	vi: [
		{ mark: 'active', label: 'ô đang tính' },
		{ mark: 'visited', label: 'ô được đọc' },
		{ mark: 'done', label: 'các ô cho đáp án' },
		{ mark: 'bad', label: 'số 0 làm hỏng bảng / ô đọc sai' },
	],
} as const;

/**
 * Model of the Primality Testing page: the strong (Miller-Rabin) test of templates/math/miller-rabin.cpp,
 * step by step on the dp-table engine. Row = one base a, column k = x_k = a^(2^k d) mod n.
 * BigInt everywhere, so the same code checks 64-bit numbers in the tests.
 */
import template from '../../../../../templates/math/miller-rabin.cpp?raw';
import { extractBlock, lineFinder, lineTable } from '../kit/stepper/code';
import type { Lang, Messages, Step } from '../kit/types';
import { copyTable, type Cell, type DpTableState } from '../engines/dp-table/dp-table';

export const CODE = `${extractBlock(template, 'bool is_composite_witness(')}\n\n${extractBlock(template, 'bool is_prime(')}`;

/** The template's bases, in order. */
export const BASES = [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n];

/** The worked example: a Carmichael number (41 * 61 * 101) for which base 2 lies and base 3 is a witness. */
export const EXAMPLE = 252601n;
export const MAX_INPUT = 10_000_000n;
export const MAX_S = 5;

export function mulMod(a: bigint, b: bigint, m: bigint): bigint {
	return (a * b) % m;
}
export function powMod(a: bigint, e: bigint, m: bigint): bigint {
	let r = 1n % m;
	a %= m;
	while (e > 0n) {
		if (e & 1n) r = (r * a) % m;
		a = (a * a) % m;
		e >>= 1n;
	}
	return r;
}
/** n - 1 = d * 2^s with d odd (n odd, n >= 3). */
export function split(n: bigint): { d: bigint; s: number } {
	let d = n - 1n;
	let s = 0;
	while ((d & 1n) === 0n) {
		d >>= 1n;
		s += 1;
	}
	return { d, s };
}
/** x_0 .. x_s with x_k = a^(2^k d) mod n; x_s = a^(n-1), the only value the Fermat test looks at. */
export function chain(n: bigint, a: bigint): bigint[] {
	const { d, s } = split(n);
	const out = [powMod(a, d, n)];
	for (let k = 1; k <= s; k++) out.push(mulMod(out[k - 1], out[k - 1], n));
	return out;
}
/** Base a passes the strong test (n odd > 2): the template's is_composite_witness is false. */
export function strongPass(n: bigint, a: bigint): boolean {
	const { d, s } = split(n);
	let x = powMod(a, d, n);
	if (x === 1n || x === n - 1n) return true;
	for (let r = 1; r < s; r++) {
		x = mulMod(x, x, n);
		if (x === n - 1n) return true;
	}
	return false;
}
/** The template's is_prime. */
export function isPrime(n: bigint): boolean {
	if (n < 2n) return false;
	if (n % 2n === 0n) return n === 2n;
	for (const a of BASES) {
		if (n === a) return true;
		if (!strongPass(n, a)) return false;
	}
	return true;
}
/** Trial division (the brute force), for small n only. */
export function isPrimeTrial(n: bigint): boolean {
	if (n < 2n) return false;
	for (let i = 2n; i * i <= n; i++) if (n % i === 0n) return false;
	return true;
}

/** Number-only counters for n < 9e7 (n^2 stays below 2^53): strong liars, Fermat liars, phi. */
export function liarCounts(n: number): { strong: number; fermat: number; phi: number } {
	const pw = (a: number, e: number) => {
		let r = 1;
		a %= n;
		while (e > 0) {
			if (e & 1) r = (r * a) % n;
			a = (a * a) % n;
			e = Math.floor(e / 2);
		}
		return r;
	};
	let d = n - 1;
	let s = 0;
	while (d % 2 === 0) (d /= 2), (s += 1);
	const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
	let strong = 0;
	let fermat = 0;
	let phi = 0;
	for (let a = 1; a < n; a++) {
		if (gcd(a, n) === 1) phi += 1;
		if (pw(a, n - 1) === 1) fermat += 1;
		let x = pw(a, d);
		let ok = x === 1 || x === n - 1;
		for (let r = 1; r < s && !ok; r++) {
			x = (x * x) % n;
			ok = x === n - 1;
		}
		if (ok) strong += 1;
	}
	return { strong, fermat, phi };
}

export const messages: Messages = {
	en: {
		lt2: 'n = {n} < 2: not prime by definition. is_prime returns false.',
		even: 'n = {n} is even: it is prime only when n = 2. is_prime returns {res}.',
		split: 'n − 1 = {nm1} = {d} · 2^{s}: d = {d} is odd, s = {s}. Every base computes a^d and then squares up to s − 1 = {s1} times.',
		isBase: 'n = {n} is one of the bases, and every smaller base passed: n is prime.',
		pow: 'Base a = {a}: x = a^d mod n = {a}^{d} mod {n} = {x}.',
		pass0: 'x = {x} is {which}: every later square is 1, the chain never shows a wrong square root of 1. Base {a} passes; try the next base.',
		square: 'Square: x = {prev}² mod {n} = {x}.',
		passR: 'x = n − 1 = {x}: the next square is 1, and the square root of 1 just before it is −1, as in a prime. Base {a} passes.',
		root: 'x = 1, but the value before it, {prev}, is neither 1 nor n − 1 = {nm1}: a square root of 1 that cannot exist modulo a prime. Base {a} will be a witness.',
		witness: 'The chain ended at x = {x} without reaching n − 1 = {nm1}. Base {a} is a witness: n = {n} is composite.',
		composite: 'is_composite_witness returned true, so is_prime({n}) returns false: {n} is composite (certain).',
		prime: 'All {k} bases passed. For n < 3.18 · 10^23 these bases have no common liar, so {n} is prime.',
	},
	vi: {
		lt2: 'n = {n} < 2: theo định nghĩa không phải số nguyên tố. is_prime trả về false.',
		even: 'n = {n} chẵn: chỉ là số nguyên tố khi n = 2. is_prime trả về {res}.',
		split: 'n − 1 = {nm1} = {d} · 2^{s}: d = {d} lẻ, s = {s}. Mỗi cơ sở tính a^d rồi bình phương tối đa s − 1 = {s1} lần.',
		isBase: 'n = {n} chính là một cơ sở, và mọi cơ sở nhỏ hơn đều qua: n là số nguyên tố.',
		pow: 'Cơ sở a = {a}: x = a^d mod n = {a}^{d} mod {n} = {x}.',
		pass0: 'x = {x} là {which}: mọi bình phương sau đều bằng 1, dãy không lộ ra căn bậc hai sai nào của 1. Cơ sở {a} qua; thử cơ sở tiếp theo.',
		square: 'Bình phương: x = {prev}² mod {n} = {x}.',
		passR: 'x = n − 1 = {x}: bình phương kế tiếp bằng 1, và căn bậc hai của 1 ngay trước nó là −1, đúng như với số nguyên tố. Cơ sở {a} qua.',
		root: 'x = 1, nhưng giá trị ngay trước, {prev}, không phải 1 cũng không phải n − 1 = {nm1}: một căn bậc hai của 1 không thể có khi modulo số nguyên tố. Cơ sở {a} sẽ là nhân chứng.',
		witness: 'Dãy dừng ở x = {x} mà không gặp n − 1 = {nm1}. Cơ sở {a} là nhân chứng: n = {n} là hợp số.',
		composite: 'is_composite_witness trả về true nên is_prime({n}) trả về false: {n} là hợp số (chắc chắn).',
		prime: 'Cả {k} cơ sở đều qua. Với n < 3,18 · 10^23 các cơ sở này không có kẻ nói dối chung, nên {n} là số nguyên tố.',
	},
};

const WHICH = { en: { one: '1', minus: 'n − 1' }, vi: { one: '1', minus: 'n − 1' } };

/** Column headers x_k = a^(2^k d). */
export function colHeaders(s: number): string[] {
	return Array.from({ length: s }, (_, k) => (k === 0 ? 'a^d' : `a^${2 ** k}d`));
}

export function* mrSteps(n: bigint, lang: Lang = 'en'): Generator<Step<DpTableState>> {
	const line = lineFinder(CODE);
	const L = lineTable(CODE, {
		witnessTrue: ['for (int r = 1; r < s; ++r)', 'return true;'],
		primeTrue: ['if (is_composite_witness(n, a, d, s))', 'return true;'],
	});
	const empty: DpTableState = { cells: [[null]], rowHeaders: ['a'], colHeaders: ['a^d'], corner: 'a \\ x' };
	if (n < 2n) {
		yield { state: empty, line: line('if (n < 2)'), msg: 'lt2', vars: { n: String(n) } };
		return;
	}
	if (n % 2n === 0n) {
		yield { state: empty, line: line('if (n % 2 == 0)'), msg: 'even', vars: { n: String(n) }, args: { res: n === 2n ? 'true' : 'false' } };
		return;
	}
	const { d, s } = split(n);
	const cols = Math.max(1, s);
	const cells: (string | null)[][] = [];
	const heads: string[] = [];
	const marks: Record<string, 'done' | 'bad' | undefined> = {};
	const snap = (extra: Partial<DpTableState> = {}): DpTableState => ({
		cells: cells.length ? copyTable(cells) : [Array(cols).fill(null)],
		rowHeaders: heads.length ? [...heads] : ['a = 2'],
		colHeaders: colHeaders(cols),
		corner: 'a \\ x',
		marks: { ...marks },
		...extra,
	});
	const base = { n: String(n), d: String(d), s };
	yield { state: snap(), line: line('++s;'), msg: 'split', vars: base, args: { nm1: String(n - 1n), s1: s - 1 } };
	let k = 0;
	for (const a of BASES) {
		k += 1;
		if (n === a) {
			yield { state: snap(), line: line('if (n == a) return true;'), msg: 'isBase', vars: { ...base, a: String(a) } };
			return;
		}
		const i = cells.length;
		cells.push(Array(cols).fill(null));
		heads.push(`a = ${a}`);
		let x = powMod(a, d, n);
		cells[i][0] = String(x);
		const v = (extra: Record<string, string | number>) => ({ ...base, a: String(a), x: String(x), ...extra });
		yield { state: snap({ active: [i, 0] }), line: line('u64 x = pow_mod(a, d, n);'), msg: 'pow', vars: v({}) };
		let passed = x === 1n || x === n - 1n;
		if (passed) {
			marks[`${i},0`] = 'done';
			yield {
				state: snap(),
				line: line('if (x == 1 || x == n - 1) return false;'),
				msg: 'pass0',
				vars: v({}),
				args: { which: x === 1n ? WHICH[lang].one : WHICH[lang].minus },
			};
			continue;
		}
		let rootShown = false;
		for (let r = 1; r < s; r++) {
			const prev = x;
			x = mulMod(x, x, n);
			cells[i][r] = String(x);
			const reads = [{ at: [i, r - 1] as Cell, label: '²' }];
			yield { state: snap({ active: [i, r], reads }), line: line('x = mul_mod(x, x, n);'), msg: 'square', vars: v({ r }), args: { prev: String(prev) } };
			if (x === n - 1n) {
				marks[`${i},${r}`] = 'done';
				passed = true;
				yield { state: snap(), line: line('if (x == n - 1) return false;'), msg: 'passR', vars: v({ r }) };
				break;
			}
			if (x === 1n && !rootShown) {
				rootShown = true;
				marks[`${i},${r - 1}`] = 'bad';
				yield { state: snap({ active: [i, r] }), line: line('if (x == n - 1) return false;'), msg: 'root', vars: v({ r }), args: { prev: String(prev), nm1: String(n - 1n) } };
			}
		}
		if (passed) continue;
		marks[`${i},${cols - 1}`] = 'bad';
		yield { state: snap(), line: L.witnessTrue, msg: 'witness', vars: v({}), args: { nm1: String(n - 1n) } };
		yield { state: snap(), line: line('if (is_composite_witness(n, a, d, s)) return false;'), msg: 'composite', vars: v({}) };
		return;
	}
	yield { state: snap(), line: L.primeTrue, msg: 'prime', vars: base, args: { k } };
}

/** Parses the visualizer input: an integer 1 <= n <= MAX_INPUT whose n - 1 has at most MAX_S factors 2. */
export function parseInput(raw: string): bigint | null {
	const t = raw.trim();
	if (!/^\d{1,8}$/.test(t)) return null;
	const n = BigInt(t);
	if (n < 1n || n > MAX_INPUT) return null;
	if (n % 2n === 1n && n > 2n && split(n).s > MAX_S) return null;
	return n;
}

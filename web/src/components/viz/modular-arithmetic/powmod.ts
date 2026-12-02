/**
 * Model and visualizer steps of the Modular Arithmetic page (bits engine): pow_mod(a, e, m) from
 * templates/math/modular-arithmetic.cpp, one exponent bit at a time. The bit row is the exponent e;
 * the strip lists the squares a^(2^i) mod m, the ones multiplied into the result marked.
 */
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import template from '../../../../../templates/math/modular-arithmetic.cpp?raw';
import { extractBlock, lineFinder } from '../kit/stepper/code';
import type { BitsState } from '../engines/bits/bits';

export const POW_CODE = extractBlock(template, 'long long pow_mod(long long a, long long e, long long m) {');
export const EXAMPLE = { a: 3, e: 13, m: 17 };

/** Exact a^e mod m by e multiplications (BigInt), the reference for every number on the page. */
export function slowPow(a: number, e: number, m: number): number {
	let r = 1n % BigInt(m);
	const A = ((BigInt(a) % BigInt(m)) + BigInt(m)) % BigInt(m);
	for (let i = 0; i < e; i++) r = (r * A) % BigInt(m);
	return Number(r);
}

/** Binary exponentiation with BigInt, any size (used for the page's large checks). */
export function powBig(a: bigint, e: bigint, m: bigint): bigint {
	let r = 1n % m;
	a = ((a % m) + m) % m;
	while (e > 0n) {
		if (e & 1n) r = (r * a) % m;
		a = (a * a) % m;
		e >>= 1n;
	}
	return r;
}

const sup = (n: number) => String(n).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]);
export const bitLength = (e: number) => (e === 0 ? 0 : Math.floor(Math.log2(e)) + 1);

export interface Trace {
	k: number; // loop round (bit index)
	bit: number;
	a: number; // a^(2^k) mod m at the start of the round
	before: number;
	result: number;
}

/** One row per loop round of pow_mod. */
export function trace(a0: number, e0: number, m: number): Trace[] {
	let result = 1 % m;
	let a = ((a0 % m) + m) % m;
	let e = e0;
	const out: Trace[] = [];
	for (let k = 0; e > 0; k++) {
		const before = result;
		if (e & 1) result = (result * a) % m;
		out.push({ k, bit: e & 1, a, before, result });
		a = (a * a) % m;
		e = Math.floor(e / 2);
	}
	return out;
}

export const messages: Messages = {
	en: {
		init: 'Start: result = 1 % m = {result}, a = {a0} mod {m} = {a}, e = {e}. Invariant: result · a^e ≡ {a0}^{e} (mod {m}).',
		take: 'Bit {k} of e is 1: multiply result by a = {a0}^{p} mod {m} = {a}. result = {before} · {a} mod {m} = {result}.',
		skip: 'Bit {k} of e is 0: result stays {result}; the power {a0}^{p} is not part of the answer.',
		square: 'Square a: {a} · {a} mod {m} = {next} (now {a0}^{p2}), and shift e right: e = {rest}.',
		done: 'e = 0: done. {a0}^{e} mod {m} = {result}, after {rounds} rounds instead of {e} multiplications.',
	},
	vi: {
		init: 'Bắt đầu: result = 1 % m = {result}, a = {a0} mod {m} = {a}, e = {e}. Bất biến: result · a^e ≡ {a0}^{e} (mod {m}).',
		take: 'Bit {k} của e bằng 1: nhân result với a = {a0}^{p} mod {m} = {a}. result = {before} · {a} mod {m} = {result}.',
		skip: 'Bit {k} của e bằng 0: result giữ nguyên {result}; lũy thừa {a0}^{p} không thuộc đáp án.',
		square: 'Bình phương a: {a} · {a} mod {m} = {next} (giờ là {a0}^{p2}), và dịch e sang phải: e = {rest}.',
		done: 'e = 0: xong. {a0}^{e} mod {m} = {result}, sau {rounds} vòng thay vì {e} phép nhân.',
	},
};

const T = {
	en: { e: 'e (exponent)', rest: 'e (remaining)', squares: 'a^(2^i) mod m', a: 'a', result: 'result' },
	vi: { e: 'e (số mũ)', rest: 'e (còn lại)', squares: 'a^(2^i) mod m', a: 'a', result: 'result' },
} satisfies Record<Lang, Record<string, string>>;

export function* powMod(a0: number, e0: number, m: number, lang: Lang = 'en', code = POW_CODE): Generator<Step<BitsState>> {
	const t = T[lang];
	const line = lineFinder(code);
	const L = { init: line('long long result = 1 % m;'), take: line('if (e & 1) result = mul_mod(result, a, m);'), sq: line('a = mul_mod(a, a, m);'), ret: line('return result;') };
	const width = Math.max(1, bitLength(e0));
	const rows = trace(a0, e0, m);
	const squares: number[] = [];
	const used = new Set<number>();
	let result = 1 % m;
	let a = ((a0 % m) + m) % m;

	// k: the bit handled in this step (or null); processed: rounds already finished.
	const state = (k: number | null, rest: number, processed: number, active: 'take' | 'skip' | null): BitsState => {
		const bitMarks: Record<number, Mark | null> = {};
		for (let i = 0; i < width; i++) {
			if (i === k) bitMarks[i] = 'active';
			else if (i < processed) bitMarks[i] = (e0 >> i) & 1 ? 'done' : null;
		}
		const stripMarks: Record<number, Mark | undefined> = {};
		squares.forEach((_, i) => (stripMarks[i] = used.has(i) ? 'done' : i === k ? (active === 'skip' ? 'muted' : 'active') : undefined));
		return {
			width,
			rows: [
				{ label: t.e, value: e0, bitMarks, cells: [a, result], cellMarks: [undefined, active === 'take' ? 'active' : undefined] },
				{ label: t.rest, value: rest, setMark: 'range', muted: rest === 0 },
			],
			cellHeaders: [t.a, t.result],
			strip: { title: t.squares, values: [...squares], marks: stripMarks, subs: squares.map((_, i) => `${a0}${sup(2 ** i)}`) },
		};
	};

	yield { state: state(null, e0, 0, null), line: L.init, msg: 'init', vars: { a, e: e0, m, result }, args: { a0, e: e0, m } };
	let e = e0;
	for (const r of rows) {
		squares.push(r.a);
		if (r.bit) used.add(r.k);
		result = r.result;
		yield {
			state: state(r.k, e, r.k, r.bit ? 'take' : 'skip'),
			line: L.take,
			msg: r.bit ? 'take' : 'skip',
			vars: { a, e, result },
			args: { k: r.k, a0, p: 2 ** r.k, m, before: r.before },
		};
		const next = (a * a) % m;
		const rest = Math.floor(e / 2);
		yield {
			state: state(null, rest, r.k + 1, null),
			line: L.sq,
			msg: 'square',
			vars: { a: next, e: rest, result },
			args: { a, next, m, a0, p2: 2 ** (r.k + 1), rest },
		};
		a = next;
		e = rest;
	}
	yield { state: state(null, 0, rows.length, null), line: L.ret, msg: 'done', vars: { result }, args: { a0, e: e0, m, result, rounds: rows.length } };
}

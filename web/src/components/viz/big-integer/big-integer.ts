/**
 * Big integers (templates/math/big-integer.cpp): the visualizer runs the template's add_abs, sub_abs,
 * mul_abs and divmod_small line by line on magnitudes, with BASE = 100 (two decimal digits per limb)
 * instead of 10^9, so every limb is readable. Limbs are stored least significant first, as in the template:
 * the row shows mag[0] on the left.
 */
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import template from '../../../../../templates/math/big-integer.cpp?raw';
import { extractBlock, lineTable, randInt, type EngineDemo } from '../kit/stepper/demo';
import type { ApFrame, ApRow } from '../engines/array-pointers/types';

export const BASE = 100;
export const WIDTH = 2;

/** The four magnitude routines of the template, in file order. */
export const CODE = extractBlock(template, 'Limbs add_abs', 'Limbs mul_small');
export const L = lineTable(CODE, {
	addInit: ['Limbs add_abs', 'Limbs c;'],
	addPush: 'c.push_back(carry ? s - BASE : s);',
	addRet: ['c.push_back(carry ? s - BASE : s);', 'return c;'],
	subLimb: 'c[i] = borrow ? s + BASE : s;',
	subTrim: ['c[i] = borrow ? s + BASE : s;', 'trim(c);'],
	mulEmpty: 'if (a.empty() || b.empty()) return {};',
	mulInit: 'Limbs c(a.size() + b.size(), 0);',
	mulCell: 'c[i + j] = int(cur % BASE);',
	mulTrim: ['c[i + j] = int(cur % BASE);', 'trim(c);'],
	divCell: 'a[i] = int(cur / m);',
	divTrim: ['a[i] = int(cur / m);', 'trim(a);'],
	divRet: 'return rem;',
});

export type Op = '+' | '-' | '*' | '/';
export interface BigInput {
	a: string;
	b: string;
	op: Op;
}

/** Worked example of the page: 9876543 and 345678 (the divisor 7 for short division). */
export const EXAMPLE: BigInput = { a: '9876543', b: '345678', op: '*' };
export const DIV_EXAMPLE: BigInput = { a: '9876543', b: '7', op: '/' };

/** Decimal string (no sign, no leading zeros) -> limbs in base 100, least significant first; "0" -> []. */
export function toLimbs(s: string, width = WIDTH): number[] {
	const out: number[] = [];
	for (let end = s.length; end > 0; end -= width) out.push(Number(s.slice(Math.max(0, end - width), end)));
	while (out.length && out[out.length - 1] === 0) out.pop();
	return out;
}

/** Limbs -> decimal string with inner limbs padded to WIDTH digits. */
export function print(l: number[], width = WIDTH): string {
	if (!l.length) return '0';
	let s = String(l[l.length - 1]);
	for (let i = l.length - 2; i >= 0; i--) s += String(l[i]).padStart(width, '0');
	return s;
}

/** The wrong printer (no padding), for the counterexample. */
export function printUnpadded(l: number[]): string {
	if (!l.length) return '0';
	return [...l].reverse().map(String).join('');
}

const big = (s: string) => BigInt(s);
const strip = (s: string) => s.replace(/^0+(?=\d)/, '');

const text = {
	en: { a: 'a (limb 0 first)', b: 'b', m: 'm', sum: 'c = a + b', diff: 'c = a − b', prod: 'c = a · b', quot: 'a := a / m', carry: 'carry', borrow: 'borrow', rem: 'rem', cur: 'cur', value: 'value', cmpSwap: 'swapped: |a| < |b|' },
	vi: { a: 'a (limb 0 trước)', b: 'b', m: 'm', sum: 'c = a + b', diff: 'c = a − b', prod: 'c = a · b', quot: 'a := a / m', carry: 'carry', borrow: 'borrow', rem: 'rem', cur: 'cur', value: 'giá trị', cmpSwap: 'đã đổi chỗ: |a| < |b|' },
} satisfies Record<Lang, Record<string, string>>;

type Marks = Record<number, Mark | undefined>;
const pad = (v: number) => String(v).padStart(WIDTH, '0');

/** Runs one operation; every Step carries the frame after the line it highlights. */
export function* bigSteps(input: BigInput, lang: Lang): Generator<Step<ApFrame>> {
	const t = text[lang];
	let a = toLimbs(input.a);
	let b = toLimbs(input.b);
	const row = (title: string, values: number[], marks: Marks = {}, extra: Partial<ApRow> = {}): ApRow => ({ title, values: [...values], marks, empty: '0', ...extra });

	if (input.op === '+') {
		const c: number[] = [];
		let carry = 0;
		const frame = (ma: Marks = {}, mb: Marks = {}, mc: Marks = {}, i?: number): ApFrame => ({
			rows: [
				row(t.a, a, ma, i !== undefined && i < a.length ? { pointers: [{ at: i, label: 'i' }] } : {}),
				row(t.b, b, mb, i !== undefined && i < b.length ? { pointers: [{ at: i, label: 'i' }] } : {}),
				row(t.sum, c, mc),
			],
			stats: [{ label: t.carry, value: carry }],
		});
		yield { state: frame(), line: L.addInit, msg: 'add.init', args: { a: input.a, b: input.b, na: a.length, nb: b.length } };
		for (let i = 0; i < Math.max(a.length, b.length) || carry; i++) {
			const ai = i < a.length ? a[i] : 0;
			const bi = i < b.length ? b[i] : 0;
			const cin = carry;
			const s = cin + ai + bi;
			carry = s >= BASE ? 1 : 0;
			c.push(carry ? s - BASE : s);
			const marks = (n: number): Marks => (i < n ? { [i]: 'visited' } : {});
			yield {
				state: frame(marks(a.length), marks(b.length), { [i]: 'active' }, i),
				line: L.addPush,
				msg: carry ? 'add.carry' : 'add.nocarry',
				vars: { i, s, carry },
				args: { i, cin, ai, bi, s, v: c[i] },
			};
		}
		yield { state: frame({}, {}, Object.fromEntries(c.map((_, k) => [k, 'done' as Mark]))), line: L.addRet, msg: 'done', args: { out: print(c), limbs: c.map(pad).reverse().join(' ') } };
		return;
	}

	if (input.op === '-') {
		let swapped = false;
		if (big(input.a) < big(input.b)) {
			[a, b] = [b, a];
			swapped = true;
		}
		const c: number[] = new Array(a.length).fill(0);
		const shown: number[] = [];
		let borrow = 0;
		const frame = (ma: Marks = {}, mb: Marks = {}, mc: Marks = {}, i?: number, cvals: number[] = shown): ApFrame => ({
			rows: [
				row(swapped ? `${t.a}, ${t.cmpSwap}` : t.a, a, ma, i !== undefined ? { pointers: [{ at: i, label: 'i' }] } : {}),
				row(t.b, b, mb, i !== undefined && i < b.length ? { pointers: [{ at: i, label: 'i' }] } : {}),
				row(t.diff, cvals, mc),
			],
			stats: [{ label: t.borrow, value: borrow }],
		});
		if (swapped) yield { state: frame(), msg: 'sub.swap', args: { a: input.a, b: input.b } };
		for (let i = 0; i < a.length; i++) {
			const bi = i < b.length ? b[i] : 0;
			const bin = borrow;
			const s = a[i] - bin - bi;
			borrow = s < 0 ? 1 : 0;
			c[i] = borrow ? s + BASE : s;
			shown.push(c[i]);
			yield {
				state: frame({ [i]: 'visited' }, i < b.length ? { [i]: 'visited' } : {}, { [i]: borrow ? 'bad' : 'active' }, i),
				line: L.subLimb,
				msg: borrow ? 'sub.borrow' : 'sub.noborrow',
				vars: { i, s, borrow },
				args: { i, ai: a[i], bin, bi, s, v: c[i] },
			};
		}
		const trimmed = [...c];
		while (trimmed.length && trimmed[trimmed.length - 1] === 0) trimmed.pop();
		const dropped = c.length - trimmed.length;
		yield {
			state: frame({}, {}, Object.fromEntries(trimmed.map((_, k) => [k, 'done' as Mark])), undefined, trimmed),
			line: L.subTrim,
			msg: dropped ? 'sub.trim' : 'sub.notrim',
			args: { k: dropped },
		};
		yield {
			state: frame({}, {}, Object.fromEntries(trimmed.map((_, k) => [k, 'done' as Mark])), undefined, trimmed),
			msg: swapped ? 'done.neg' : 'done',
			args: { out: print(trimmed), limbs: trimmed.map(pad).reverse().join(' ') },
		};
		return;
	}

	if (input.op === '*') {
		if (!a.length || !b.length) {
			yield { state: { rows: [row(t.a, a), row(t.b, b), row(t.prod, [])] }, line: L.mulEmpty, msg: 'mul.zero' };
			return;
		}
		const c: number[] = new Array(a.length + b.length).fill(0);
		let carry = 0;
		let cur = 0;
		const frame = (ma: Marks = {}, mb: Marks = {}, mc: Marks = {}, i?: number, j?: number, cvals: number[] = c): ApFrame => ({
			rows: [
				row(t.a, a, ma, i !== undefined ? { pointers: [{ at: i, label: 'i' }] } : {}),
				row(t.b, b, mb, j !== undefined && j < b.length ? { pointers: [{ at: j, label: 'j' }] } : {}),
				row(t.prod, cvals, mc, i !== undefined && j !== undefined ? { pointers: [{ at: i + j, label: 'i+j' }] } : {}),
			],
			stats: [
				{ label: t.cur, value: cur },
				{ label: t.carry, value: carry },
			],
		});
		yield { state: frame(), line: L.mulInit, msg: 'mul.init', args: { na: a.length, nb: b.length, n: a.length + b.length } };
		for (let i = 0; i < a.length; i++) {
			carry = 0;
			for (let j = 0; j < b.length || carry; j++) {
				const old = c[i + j];
				const cin = carry;
				const prod = j < b.length ? a[i] * b[j] : 0;
				cur = old + cin + prod;
				c[i + j] = cur % BASE;
				carry = Math.floor(cur / BASE);
				const inB = j < b.length;
				yield {
					state: frame({ [i]: 'visited' }, inB ? { [j]: 'visited' } : {}, { [i + j]: 'active' }, i, j),
					line: L.mulCell,
					msg: inB ? 'mul.cell' : 'mul.carryonly',
					vars: { i, j, cur, carry },
					args: { i, j, k: i + j, old, cin, ai: a[i], bj: inB ? b[j] : 0, prod, cur, v: c[i + j], carry },
				};
			}
		}
		const trimmed = [...c];
		while (trimmed.length && trimmed[trimmed.length - 1] === 0) trimmed.pop();
		const done = Object.fromEntries(trimmed.map((_, k) => [k, 'done' as Mark]));
		yield { state: frame({}, {}, done, undefined, undefined, trimmed), line: L.mulTrim, msg: c.length - trimmed.length ? 'mul.trim' : 'mul.notrim', args: { k: c.length - trimmed.length } };
		yield { state: frame({}, {}, done, undefined, undefined, trimmed), msg: 'done', args: { out: print(trimmed), limbs: trimmed.map(pad).reverse().join(' ') } };
		return;
	}

	// '/': a := a / m, m = b (a small int)
	const m = Number(input.b);
	const q = [...a];
	let rem = 0;
	let cur = 0;
	const frame = (mq: Marks = {}, i?: number, vals: number[] = q): ApFrame => ({
		rows: [row(t.quot, vals, mq, i !== undefined ? { pointers: [{ at: i, label: 'i' }] } : {})],
		stats: [
			{ label: t.m, value: m },
			{ label: t.cur, value: cur },
			{ label: t.rem, value: rem },
		],
	});
	for (let i = q.length - 1; i >= 0; i--) {
		const rin = rem;
		const ai = q[i];
		cur = ai + rin * BASE;
		q[i] = Math.floor(cur / m);
		rem = cur % m;
		const mq: Marks = {};
		for (let k = q.length - 1; k > i; k--) mq[k] = 'done';
		mq[i] = 'active';
		yield { state: frame(mq, i), line: L.divCell, msg: 'div.cell', vars: { i, cur, rem }, args: { i, ai, rin, cur, m, v: q[i], rem } };
	}
	const trimmed = [...q];
	while (trimmed.length && trimmed[trimmed.length - 1] === 0) trimmed.pop();
	const done = Object.fromEntries(trimmed.map((_, k) => [k, 'done' as Mark]));
	yield { state: frame(done, undefined, trimmed), line: L.divTrim, msg: q.length - trimmed.length ? 'div.trim' : 'div.notrim', args: { k: q.length - trimmed.length } };
	yield { state: frame(done, undefined, trimmed), line: L.divRet, msg: 'div.done', args: { out: print(trimmed), limbs: trimmed.map(pad).reverse().join(' '), rem, m, a: input.a } };
}

/** The exact result of an input (BigInt), for tests: [value, remainder]. */
export function expected({ a, b, op }: BigInput): [bigint, bigint] {
	const x = big(a);
	const y = big(b);
	if (op === '+') return [x + y, 0n];
	if (op === '-') return [x - y, 0n];
	if (op === '*') return [x * y, 0n];
	return [x / y, x % y];
}

export const messages: Messages = {
	en: {
		'add.init': 'a = {a} has {na} limbs, b = {b} has {nb}; base 100, limb 0 is the lowest. Add limb by limb from the left (the low end).',
		'add.nocarry': 'i = {i}: s = carry + a[i] + b[i] = {cin} + {ai} + {bi} = {s} < 100: c[{i}] = {v}, carry 0.',
		'add.carry': 'i = {i}: s = carry + a[i] + b[i] = {cin} + {ai} + {bi} = {s} ≥ 100: c[{i}] = {s} − 100 = {v}, carry 1.',
		'sub.swap': '{a} < {b}: the signed operator computes −(b − a), so sub_abs gets the larger magnitude first.',
		'sub.noborrow': 'i = {i}: s = a[i] − borrow − b[i] = {ai} − {bin} − {bi} = {s} ≥ 0: c[{i}] = {v}, borrow 0.',
		'sub.borrow': 'i = {i}: s = a[i] − borrow − b[i] = {ai} − {bin} − {bi} = {s} < 0: c[{i}] = {s} + 100 = {v}, borrow 1.',
		'sub.trim': 'trim(c) drops {k} zero limb(s) at the top, so the result has no leading zero limb.',
		'sub.notrim': 'trim(c): the top limb is not 0, nothing to drop.',
		'mul.zero': 'One factor is 0 (the empty vector): the product is 0.',
		'mul.init': 'c gets {na} + {nb} = {n} limbs of 0: a product of numbers with {na} and {nb} limbs has at most {n} limbs.',
		'mul.cell': 'i = {i}, j = {j}: cur = c[{k}] + carry + a[i]·b[j] = {old} + {cin} + {ai}·{bj} = {cur}; c[{k}] = {v}, carry = {carry}.',
		'mul.carryonly': 'j is past the end of b: cur = c[{k}] + carry = {old} + {cin} = {cur}; c[{k}] = {v}, carry = {carry}.',
		'mul.trim': 'trim(c) drops {k} zero limb(s) at the top.',
		'mul.notrim': 'trim(c): the top limb is not 0, all limbs are used.',
		'div.cell': 'i = {i} (from the top): cur = a[i] + rem·100 = {ai} + {rin}·100 = {cur}; a[{i}] = {cur} / {m} = {v}, rem = {rem}.',
		'div.trim': 'trim(a) drops {k} zero limb(s) at the top of the quotient.',
		'div.notrim': 'trim(a): the top limb of the quotient is not 0.',
		'div.done': '{a} = {m} · {out} + {rem}. Printed: the top limb as is, every other limb with 2 digits ({limbs}).',
		done: 'Result {out}. Printed: the top limb as is, every other limb padded to 2 digits ({limbs}).',
		'done.neg': 'Result −{out}: the sign comes from the swap. Printed: the top limb as is, every other limb padded to 2 digits ({limbs}).',
	},
	vi: {
		'add.init': 'a = {a} có {na} limb, b = {b} có {nb}; cơ số 100, limb 0 là limb thấp nhất. Cộng từng limb từ trái sang (từ đầu thấp).',
		'add.nocarry': 'i = {i}: s = carry + a[i] + b[i] = {cin} + {ai} + {bi} = {s} < 100: c[{i}] = {v}, nhớ 0.',
		'add.carry': 'i = {i}: s = carry + a[i] + b[i] = {cin} + {ai} + {bi} = {s} ≥ 100: c[{i}] = {s} − 100 = {v}, nhớ 1.',
		'sub.swap': '{a} < {b}: toán tử có dấu tính −(b − a), nên sub_abs nhận trị tuyệt đối lớn hơn trước.',
		'sub.noborrow': 'i = {i}: s = a[i] − borrow − b[i] = {ai} − {bin} − {bi} = {s} ≥ 0: c[{i}] = {v}, mượn 0.',
		'sub.borrow': 'i = {i}: s = a[i] − borrow − b[i] = {ai} − {bin} − {bi} = {s} < 0: c[{i}] = {s} + 100 = {v}, mượn 1.',
		'sub.trim': 'trim(c) bỏ {k} limb 0 ở đầu cao, nên kết quả không có limb 0 thừa ở đầu.',
		'sub.notrim': 'trim(c): limb cao nhất khác 0, không có gì để bỏ.',
		'mul.zero': 'Một thừa số bằng 0 (vector rỗng): tích bằng 0.',
		'mul.init': 'c có {na} + {nb} = {n} limb bằng 0: tích của số {na} limb và số {nb} limb có tối đa {n} limb.',
		'mul.cell': 'i = {i}, j = {j}: cur = c[{k}] + carry + a[i]·b[j] = {old} + {cin} + {ai}·{bj} = {cur}; c[{k}] = {v}, carry = {carry}.',
		'mul.carryonly': 'j đã qua hết b: cur = c[{k}] + carry = {old} + {cin} = {cur}; c[{k}] = {v}, carry = {carry}.',
		'mul.trim': 'trim(c) bỏ {k} limb 0 ở đầu cao.',
		'mul.notrim': 'trim(c): limb cao nhất khác 0, mọi limb đều được dùng.',
		'div.cell': 'i = {i} (từ đầu cao): cur = a[i] + rem·100 = {ai} + {rin}·100 = {cur}; a[{i}] = {cur} / {m} = {v}, rem = {rem}.',
		'div.trim': 'trim(a) bỏ {k} limb 0 ở đầu cao của thương.',
		'div.notrim': 'trim(a): limb cao nhất của thương khác 0.',
		'div.done': '{a} = {m} · {out} + {rem}. In ra: limb cao nhất giữ nguyên, mọi limb khác đủ 2 chữ số ({limbs}).',
		done: 'Kết quả {out}. In ra: limb cao nhất giữ nguyên, mọi limb khác được thêm số 0 cho đủ 2 chữ số ({limbs}).',
		'done.neg': 'Kết quả −{out}: dấu đến từ bước đổi chỗ. In ra: limb cao nhất giữ nguyên, mọi limb khác được thêm số 0 cho đủ 2 chữ số ({limbs}).',
	},
};

const errors: Messages = {
	en: {
		digits: 'a and b must be whole numbers with 1 to 10 digits (no sign).',
		op: 'The operation must be one of + - * /.',
		divisor: 'For /, b must be a whole number from 1 to 9999.',
	},
	vi: {
		digits: 'a và b phải là số nguyên có 1 đến 10 chữ số (không dấu).',
		op: 'Phép toán phải là một trong + - * /.',
		divisor: 'Với /, b phải là số nguyên từ 1 đến 9999.',
	},
};

const randDigits = (rnd: () => number, n: number) => {
	let s = String(randInt(rnd, 1, 9));
	for (let k = 1; k < n; k++) s += String(rnd() < 0.3 ? 9 : randInt(rnd, 0, 9));
	return s;
};

export const bigDemo: EngineDemo<BigInput, ApFrame> = {
	id: 'big-integer',
	code: CODE,
	messages,
	errors,
	fields: [
		{ key: 'a', label: { en: 'a', vi: 'a' }, hint: { en: 'up to 10 digits', vi: 'tối đa 10 chữ số' } },
		{ key: 'op', label: { en: 'Operation', vi: 'Phép toán' }, hint: { en: '+ - * /', vi: '+ - * /' }, size: 'narrow' },
		{ key: 'b', label: { en: 'b', vi: 'b' }, hint: { en: 'up to 10 digits; 1–9999 for /', vi: 'tối đa 10 chữ số; 1–9999 với /' } },
	],
	example: EXAMPLE,
	random: (rnd) => {
		const op = (['+', '-', '*', '/'] as Op[])[randInt(rnd, 0, 3)];
		const a = randDigits(rnd, randInt(rnd, 3, 8));
		const b = op === '/' ? String(randInt(rnd, 2, 99)) : randDigits(rnd, randInt(rnd, 2, op === '*' ? 6 : 8));
		return { a, b, op };
	},
	format: ({ a, b, op }) => ({ a, b, op }),
	parse: (raw) => {
		const a = (raw.a ?? '').trim();
		const b = (raw.b ?? '').trim();
		const op = (raw.op ?? '').trim();
		if (!['+', '-', '*', '/'].includes(op)) return { ok: false, error: 'op' };
		if (!/^\d{1,10}$/.test(a) || !/^\d{1,10}$/.test(b)) return { ok: false, error: 'digits' };
		if (op === '/' && (Number(b) < 1 || Number(b) > 9999)) return { ok: false, error: 'divisor' };
		return { ok: true, value: { a: strip(a), b: strip(b), op: op as Op } };
	},
	run: (input, lang) => bigSteps(input, lang),
};

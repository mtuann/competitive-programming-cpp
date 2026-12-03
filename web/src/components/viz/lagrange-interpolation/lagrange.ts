/**
 * Lagrange interpolation at consecutive points 0..d (templates/math/lagrange-interpolation.cpp,
 * lagrange_consecutive). The visualizer runs the template's lines with exact integers instead of
 * residues modulo 1e9+7: every term y[i] * pre[i] * suf[i+1] / (i! (d-i)!) is an integer
 * (= y[i] * C(x, i) * C(x - i - 1, d - i)), so the numbers stay readable.
 */
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import template from '../../../../../templates/math/lagrange-interpolation.cpp?raw';
import { extractBlock, lineFinder, parseIntList, randInt, type EngineDemo } from '../kit/stepper/demo';
import { apErrors } from '../engines/array-pointers/labels';
import type { ApFrame, ApRow } from '../engines/array-pointers/types';

export const CODE = extractBlock(template, 'long long lagrange_consecutive');
const line = lineFinder(CODE);
export const L = {
	d: line('int d = (int)y.size() - 1;'),
	stored: line('if (x <= d) return y[x];'),
	pre: line('pre[i + 1] = pre[i] * (x - i)'),
	suf: line('suf[i] = suf[i + 1] * (x - i)'),
	ifact: line('ifact[d] = power(fact, MOD - 2);'),
	term: line('long long term = y[i] % MOD * pre[i]'),
	sign: line('if ((d - i) % 2 == 1)'),
	add: line('res = (res + term) % MOD;'),
	ret: line('return res;'),
};

export interface LagrangeInput {
	y: number[];
	x: number;
}

/** Worked example of the page: f(i) = 0^2 + 1^2 + ... + i^2 at i = 0..3, evaluated at x = 6. */
export const EXAMPLE: LagrangeInput = { y: [0, 1, 5, 14], x: 6 };

const fact = (n: number) => {
	let f = 1;
	for (let i = 2; i <= n; i++) f *= i;
	return f;
};

/** Exact evaluation by the O(d) formula; returns the tables too (for figures and tests). */
export function evaluate({ y, x }: LagrangeInput) {
	const d = y.length - 1;
	const pre = [1];
	for (let i = 0; i <= d; i++) pre.push(pre[i] * (x - i));
	const suf = new Array<number>(d + 2).fill(1);
	for (let i = d; i >= 0; i--) suf[i] = suf[i + 1] * (x - i);
	const den = y.map((_, i) => fact(i) * fact(d - i));
	const terms = y.map((v, i) => {
		const t = (v * pre[i] * suf[i + 1]) / den[i];
		return ((d - i) % 2 === 1 ? -t : t) + 0;
	});
	const value = x >= 0 && x <= d ? y[x] : terms.reduce((s, t) => s + t, 0);
	return { d, pre, suf, den, terms, value };
}

/** Brute force: the general O(d^2) Lagrange formula with exact fractions (num / den per term). */
export function brute({ y, x }: LagrangeInput): number {
	const d = y.length - 1;
	let s = 0;
	for (let i = 0; i <= d; i++) {
		let num = 1;
		let den = 1;
		for (let j = 0; j <= d; j++)
			if (j !== i) {
				num *= x - j;
				den *= i - j;
			}
		s += (y[i] * num) / den;
	}
	return Math.round(s);
}

const text = {
	en: {
		y: 'y[i] = f(i)',
		fac: 'x − i',
		pre: 'pre[i] = (x−0)…(x−(i−1))',
		suf: 'suf[i] = (x−i)…(x−d)',
		den: 'i! · (d−i)!',
		term: 'term i (with sign)',
		active: 'being computed',
		used: 'read by this step',
		done: 'finished',
		skip: 'factor skipped by term i',
		res: 'res',
	},
	vi: {
		y: 'y[i] = f(i)',
		fac: 'x − i',
		pre: 'pre[i] = (x−0)…(x−(i−1))',
		suf: 'suf[i] = (x−i)…(x−d)',
		den: 'i! · (d−i)!',
		term: 'số hạng i (có dấu)',
		active: 'đang tính',
		used: 'được đọc ở bước này',
		done: 'đã xong',
		skip: 'thừa số bị bỏ qua ở số hạng i',
		res: 'res',
	},
} satisfies Record<Lang, Record<string, string>>;

type Marks = Record<number, Mark | undefined>;

export function* lagrangeSteps(input: LagrangeInput, lang: Lang): Generator<Step<ApFrame>> {
	const { y, x } = input;
	const t = text[lang];
	const ev = evaluate(input);
	const { d } = ev;
	const pre: (number | string)[] = [];
	const suf: (number | string)[] = [];
	const den: (number | string)[] = [];
	const terms: (number | string)[] = [];
	let res = 0;

	const frame = (m: { y?: Marks; fac?: Marks; pre?: Marks; suf?: Marks; den?: Marks; term?: Marks } = {}, legend: Mark[] = []): ApFrame => {
		const rows: ApRow[] = [
			{ title: t.y, values: [...y], marks: m.y ?? {} },
			{ title: t.fac, values: y.map((_, i) => x - i), marks: m.fac ?? {} },
		];
		if (pre.length) rows.push({ title: t.pre, values: [...pre], marks: m.pre ?? {} });
		if (suf.length) rows.push({ title: t.suf, values: [...suf], marks: m.suf ?? {} });
		if (den.length) rows.push({ title: t.den, values: [...den], marks: m.den ?? {} });
		if (terms.length) rows.push({ title: t.term, values: [...terms], marks: m.term ?? {} });
		const names: Record<string, string> = { active: t.active, visited: t.used, done: t.done, bad: t.skip };
		return {
			rows,
			stats: [
				{ label: 'd', value: d },
				{ label: 'x', value: x },
				{ label: t.res, value: res },
			],
			legend: legend.map((mark) => ({ mark, label: names[mark] })),
		};
	};

	yield { state: frame(), line: L.d, msg: 'init', vars: { d, x }, args: { d, x, n: d + 1 } };
	if (x >= 0 && x <= d) {
		res = y[x];
		yield { state: frame({ y: { [x]: 'done' } }, ['done']), line: L.stored, msg: 'stored', vars: { x, 'y[x]': y[x] }, args: { x, d, v: y[x] } };
		return;
	}
	yield { state: frame(), line: L.stored, msg: 'interp', vars: { x, d }, args: { x, d } };

	// prefix products, filled left to right; suffix row shown with placeholders until computed
	pre.push(1);
	for (let i = 0; i <= d; i++) {
		pre.push(ev.pre[i + 1]);
		const marks: Marks = {};
		for (let j = 0; j < i + 1; j++) marks[j] = 'done';
		marks[i] = 'visited';
		marks[i + 1] = 'active';
		yield {
			state: frame({ pre: marks, fac: { [i]: 'visited' } }, ['active', 'visited']),
			line: L.pre,
			msg: 'pre',
			vars: { i, [`pre[${i + 1}]`]: ev.pre[i + 1] },
			args: { i, i1: i + 1, a: ev.pre[i], b: x - i, v: ev.pre[i + 1] },
		};
	}
	for (let i = 0; i <= d + 1; i++) suf.push(i === d + 1 ? 1 : '·');
	for (let i = d; i >= 0; i--) {
		suf[i] = ev.suf[i];
		const marks: Marks = {};
		for (let j = i + 2; j <= d + 1; j++) marks[j] = 'done';
		marks[i + 1] = 'visited';
		marks[i] = 'active';
		yield {
			state: frame({ suf: marks, fac: { [i]: 'visited' } }, ['active', 'visited']),
			line: L.suf,
			msg: 'suf',
			vars: { i, [`suf[${i}]`]: ev.suf[i] },
			args: { i, i1: i + 1, a: ev.suf[i + 1], b: x - i, v: ev.suf[i] },
		};
	}
	for (let i = 0; i <= d; i++) den.push(ev.den[i]);
	yield {
		state: frame({ den: Object.fromEntries(den.map((_, i) => [i, 'active' as Mark])) }, ['active']),
		line: L.ifact,
		msg: 'den',
		vars: { [`${d}!`]: fact(d) },
		args: { d, list: den.join(', ') },
	};
	for (let i = 0; i <= d; i++) {
		const tv = ev.terms[i];
		res += tv;
		terms.push(tv);
		const skip: Marks = { [i]: 'bad' };
		const termMarks: Marks = {};
		for (let j = 0; j < i; j++) termMarks[j] = 'done';
		termMarks[i] = 'active';
		const di = d - i;
		yield {
			state: frame({ y: { [i]: 'visited' }, fac: skip, pre: { [i]: 'visited' }, suf: { [i + 1]: 'visited' }, den: { [i]: 'visited' }, term: termMarks }, ['active', 'visited', 'bad']),
			line: di % 2 === 1 ? L.sign : L.term,
			msg: di % 2 === 1 ? 'term.neg' : 'term.pos',
			vars: { i, term: tv, res },
			args: { i, i1: i + 1, di, yi: y[i], p: ev.pre[i], s: ev.suf[i + 1], q: ev.den[i], v: Math.abs(tv), t: tv, res },
		};
	}
	yield {
		state: frame({ term: Object.fromEntries(terms.map((_, i) => [i, 'done' as Mark])) }, ['done']),
		line: L.ret,
		msg: 'done',
		vars: { res },
		args: { x, res, list: terms.join(' + ').replace(/\+ -/g, '− ') },
	};
}

export const messages: Messages = {
	en: {
		init: 'We know f at the d + 1 = {n} points 0..{d} and want f({x}). Degree at most d = {d}.',
		stored: 'x = {x} is one of the points 0..{d}: the answer is the stored value y[{x}] = {v}. No interpolation is needed.',
		interp: 'x = {x} > d = {d}, so x is not a stored point: build the products and sum the d + 1 terms.',
		pre: 'pre[{i1}] = pre[{i}] · (x − {i}) = {a} · {b} = {v}: the product of the first {i1} factors.',
		suf: 'suf[{i}] = suf[{i1}] · (x − {i}) = {a} · {b} = {v}: the product of the factors from {i} to d.',
		den: 'The denominator of term i is i!·(d−i)!: {list}. The template stores 1/i! modulo p (one inverse of d!, then 1/(i−1)! = i · 1/i!).',
		'term.pos': 'Term {i}: y[{i}] · pre[{i}] · suf[{i1}] / ({i}!·{di}!) = {yi} · {p} · {s} / {q} = {v}. d − i = {di} is even: sign +. res = {res}.',
		'term.neg': 'Term {i}: y[{i}] · pre[{i}] · suf[{i1}] / ({i}!·{di}!) = {yi} · {p} · {s} / {q} = {v}. d − i = {di} is odd: sign −. res = {res}.',
		done: 'f({x}) = {list} = {res}.',
	},
	vi: {
		init: 'Ta biết f tại d + 1 = {n} điểm 0..{d} và cần f({x}). Bậc tối đa là d = {d}.',
		stored: 'x = {x} là một trong các điểm 0..{d}: đáp án là giá trị đã lưu y[{x}] = {v}. Không cần nội suy.',
		interp: 'x = {x} > d = {d}, nên x không phải điểm đã lưu: dựng các tích rồi cộng d + 1 số hạng.',
		pre: 'pre[{i1}] = pre[{i}] · (x − {i}) = {a} · {b} = {v}: tích của {i1} thừa số đầu.',
		suf: 'suf[{i}] = suf[{i1}] · (x − {i}) = {a} · {b} = {v}: tích các thừa số từ {i} đến d.',
		den: 'Mẫu số của số hạng i là i!·(d−i)!: {list}. Template lưu 1/i! theo modulo p (một lần nghịch đảo d!, rồi 1/(i−1)! = i · 1/i!).',
		'term.pos': 'Số hạng {i}: y[{i}] · pre[{i}] · suf[{i1}] / ({i}!·{di}!) = {yi} · {p} · {s} / {q} = {v}. d − i = {di} chẵn: dấu +. res = {res}.',
		'term.neg': 'Số hạng {i}: y[{i}] · pre[{i}] · suf[{i1}] / ({i}!·{di}!) = {yi} · {p} · {s} / {q} = {v}. d − i = {di} lẻ: dấu −. res = {res}.',
		done: 'f({x}) = {list} = {res}.',
	},
};

const errors: Messages = {
	en: { ...apErrors.en, x: 'x must be a whole number from 0 to 30.' },
	vi: { ...apErrors.vi, x: 'x phải là số nguyên từ 0 đến 30.' },
};

export const lagrangeDemo: EngineDemo<LagrangeInput, ApFrame> = {
	id: 'lagrange',
	code: CODE,
	messages,
	errors,
	fields: [
		{ key: 'y', label: { en: 'Values y[0..d]', vi: 'Giá trị y[0..d]' }, hint: { en: '1–7 integers in -99..99', vi: '1–7 số nguyên trong -99..99' } },
		{ key: 'x', label: { en: 'x', vi: 'x' }, size: 'narrow' },
	],
	example: EXAMPLE,
	random: (rnd) => {
		const d = randInt(rnd, 2, 3);
		const c = Array.from({ length: d + 1 }, () => randInt(rnd, -2, 2));
		const y = Array.from({ length: d + 1 }, (_, i) => c.reduce((s, ck, k) => s + ck * i ** k, 0));
		return { y, x: randInt(rnd, d + 1, 9) };
	},
	format: ({ y, x }) => ({ y: y.join(' '), x: String(x) }),
	parse: (raw) => {
		const y = parseIntList(raw.y ?? '', { min: -99, max: 99, maxCount: 7 });
		if (!y.ok) return y;
		const xs = (raw.x ?? '').trim();
		const x = Number(xs);
		if (!xs || !Number.isInteger(x) || x < 0 || x > 30) return { ok: false, error: 'x' };
		return { ok: true, value: { y: y.value, x } };
	},
	run: (input, lang) => lagrangeSteps(input, lang),
};

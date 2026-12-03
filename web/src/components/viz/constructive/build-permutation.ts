/**
 * Build the Permutation (solutions/advanced/constructive/buildthepermutation.cpp) on the array-pointers
 * engine: the -1 test, the monotone tail, the alternating core value by value (each local maximum or
 * minimum appears when its right neighbour is placed), then the checker's count.
 */
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import solution from '../../../../../solutions/advanced/constructive/buildthepermutation.cpp?raw';
import { extractBlock, lineOf, randInt, type EngineDemo } from '../kit/stepper/demo';
import { apErrors } from '../engines/array-pointers/labels';
import type { ApFrame, ApRow } from '../engines/array-pointers/types';

const mainBody = extractBlock(solution, 'while (t--) {');
export const CODE = [extractBlock(solution, 'static vector<int> build_high_core('), extractBlock(solution, 'static vector<int> build_low_core('), mainBody].join('\n\n');

const highStart = lineOf(CODE, 'build_high_core(int left');
const lowStart = lineOf(CODE, 'build_low_core(int left');
export const L = {
	check: lineOf(CODE, 'if (a + b > n - 2'),
	minus: lineOf(CODE, 'cout << -1'),
	tailFront: lineOf(CODE, 'ans.push_back(x);'),
	tailBack: lineOf(CODE, 'ans.push_back(x);', lineOf(CODE, 'build_low_core(1, m)')),
	highFirst: lineOf(CODE, 'core.push_back(left);', highStart),
	highUp: lineOf(CODE, 'core.push_back(x + 1);', highStart),
	highDown: lineOf(CODE, 'core.push_back(x);', highStart),
	lowUp: lineOf(CODE, 'core.push_back(x + 1);', lowStart),
	lowDown: lineOf(CODE, 'core.push_back(x);', lowStart),
	print: lineOf(CODE, 'cout << ans[i];'),
};

export interface PermInput {
	n: number;
	a: number;
	b: number;
}

export const EXAMPLE: PermInput = { n: 7, a: 2, b: 1 };

export const feasible = ({ n, a, b }: PermInput) => a + b <= n - 2 && Math.abs(a - b) <= 1;

/** The permutation the solution prints (null for -1). */
export function build({ n, a, b }: PermInput): number[] | null {
	if (!feasible({ n, a, b })) return null;
	const m = a + b + 2;
	const ans: number[] = [];
	if (a >= b) {
		const left = n - m + 1;
		for (let x = 1; x < left; x++) ans.push(x);
		ans.push(left);
		for (let x = left + 1; x <= n; x += 2) {
			if (x + 1 <= n) ans.push(x + 1);
			ans.push(x);
		}
	} else {
		for (let x = 1; x <= m; x += 2) {
			if (x + 1 <= m) ans.push(x + 1);
			ans.push(x);
		}
		for (let x = m + 1; x <= n; x++) ans.push(x);
	}
	return ans;
}

/** Positions (0-based) of local maxima and minima: interior positions only. */
export function extrema(p: (number | null)[]) {
	const peaks: number[] = [];
	const valleys: number[] = [];
	for (let i = 1; i + 1 < p.length; i++) {
		const [x, y, z] = [p[i - 1], p[i], p[i + 1]];
		if (x === null || y === null || z === null) continue;
		if (x < y && y > z) peaks.push(i);
		if (x > y && y < z) valleys.push(i);
	}
	return { peaks, valleys };
}

/** Does any permutation of 1..n have exactly a maxima and b minima? (all n! orders; n <= 8) */
export function bruteExists({ n, a, b }: PermInput): boolean {
	const p = Array.from({ length: n }, (_, i) => i + 1);
	const next = () => {
		let i = n - 2;
		while (i >= 0 && p[i] >= p[i + 1]) i--;
		if (i < 0) return false;
		let j = n - 1;
		while (p[j] <= p[i]) j--;
		[p[i], p[j]] = [p[j], p[i]];
		p.splice(i + 1, n - i - 1, ...p.slice(i + 1).reverse());
		return true;
	};
	do {
		const e = extrema(p);
		if (e.peaks.length === a && e.valleys.length === b) return true;
	} while (next());
	return false;
}

const text = {
	en: { p: 'p (positions 1..n)', core: 'core', tail: 'tail', placed: 'just placed', peak: 'local maximum', valley: 'local minimum', safe: 'tail (monotone)' },
	vi: { p: 'p (vị trí 1..n)', core: 'lõi', tail: 'đuôi', placed: 'vừa đặt', peak: 'cực đại địa phương', valley: 'cực tiểu địa phương', safe: 'đuôi (đơn điệu)' },
} satisfies Record<Lang, Record<string, string>>;

export function legend(lang: Lang) {
	const t = text[lang];
	return [
		{ mark: 'active' as Mark, label: t.placed },
		{ mark: 'done' as Mark, label: t.peak },
		{ mark: 'candidate' as Mark, label: t.valley },
		{ mark: 'visited' as Mark, label: t.safe },
	];
}

/** One frame: the permutation so far (positions filled left to right or tail last), brackets, extrema. */
export function permFrame(values: (number | null)[], lang: Lang, opts: { core?: [number, number]; tail?: [number, number]; placed?: number[]; title?: string } = {}): ApFrame {
	const t = text[lang];
	const { peaks, valleys } = extrema(values);
	const marks: Record<number, Mark | undefined> = {};
	if (opts.tail) for (let i = opts.tail[0]; i <= opts.tail[1]; i++) if (values[i] !== null) marks[i] = 'visited';
	for (const i of peaks) marks[i] = 'done';
	for (const i of valleys) marks[i] = 'candidate';
	for (const i of opts.placed ?? []) marks[i] = 'active';
	const brackets: ApRow['brackets'] = [];
	if (opts.tail && opts.tail[0] <= opts.tail[1]) brackets.push({ from: opts.tail[0], to: opts.tail[1], label: t.tail, mark: 'visited' });
	if (opts.core) brackets.push({ from: opts.core[0], to: opts.core[1], label: t.core });
	return {
		rows: [{ title: opts.title ?? t.p, values: values.map((v) => (v === null ? '·' : v)), marks, brackets, indexBase: 1 }],
		stats: [
			{ label: lang === 'en' ? 'maxima' : 'cực đại', value: peaks.length, mark: 'done' },
			{ label: lang === 'en' ? 'minima' : 'cực tiểu', value: valleys.length, mark: 'candidate' },
		],
		legend: legend(lang),
	};
}

export function* buildSteps(input: PermInput, lang: Lang): Generator<Step<ApFrame>> {
	const { n, a, b } = input;
	const vals: (number | null)[] = Array(n).fill(null);
	const okSum = a + b <= n - 2;
	const okDiff = Math.abs(a - b) <= 1;
	yield {
		state: permFrame(vals, lang),
		line: L.check,
		msg: okSum && okDiff ? 'feasible' : okSum ? 'badDiff' : 'badSum',
		vars: { n, a, b },
		args: { n, a, b, sum: a + b, room: n - 2 },
	};
	if (!(okSum && okDiff)) {
		yield { state: permFrame(vals, lang), line: L.minus, msg: 'minus', vars: { n, a, b } };
		return;
	}
	const m = a + b + 2;
	const final = build(input)!;
	const high = a >= b;
	const coreFrom = high ? n - m : 0;
	const coreTo = coreFrom + m - 1;
	const tail: [number, number] = high ? [0, n - m - 1] : [m, n - 1];
	const opts = { core: [coreFrom, coreTo] as [number, number], tail };
	const fillTail = function* (): Generator<Step<ApFrame>> {
		if (tail[0] > tail[1]) return;
		const placed: number[] = [];
		for (let i = tail[0]; i <= tail[1]; i++) {
			vals[i] = final[i];
			placed.push(i);
		}
		yield {
			state: permFrame(vals, lang, { ...opts, placed }),
			line: high ? L.tailFront : L.tailBack,
			msg: high ? 'tailFront' : 'tailBack',
			vars: { m, left: high ? n - m + 1 : 1 },
			args: { from: final[tail[0]], to: final[tail[1]], len: tail[1] - tail[0] + 1, side: high ? 'left' : 'right', m },
		};
	};
	if (high) yield* fillTail();
	// the core, value by value
	for (let k = 0; k < m; k++) {
		const pos = coreFrom + k;
		vals[pos] = final[pos];
		const before = extrema(vals);
		let line: number;
		// build_high_core pushes left, then x + 1 (value - left even) and x (value - left odd)
		if (high) line = k === 0 ? L.highFirst : (final[pos] - final[coreFrom]) % 2 === 0 ? L.highUp : L.highDown;
		else line = final[pos] % 2 === 0 ? L.lowUp : L.lowDown;
		const created = pos - 1 >= 0 && (before.peaks.includes(pos - 1) ? 'peak' : before.valleys.includes(pos - 1) ? 'valley' : '');
		yield {
			state: permFrame(vals, lang, { ...opts, placed: [pos] }),
			line,
			msg: k === 0 ? (high ? 'coreStartHigh' : 'coreStartLow') : created === 'peak' ? 'makesPeak' : created === 'valley' ? 'makesValley' : 'coreEnd',
			vars: { pos: pos + 1, value: final[pos] },
			args: { pos: pos + 1, value: final[pos], prev: pos, prevValue: final[pos - 1] ?? 0, low: final[coreFrom], m },
		};
	}
	if (!high) yield* fillTail();
	const e = extrema(vals);
	yield {
		state: permFrame(vals, lang, opts),
		line: L.print,
		msg: 'verify',
		vars: { maxima: e.peaks.length, minima: e.valleys.length },
		args: { a: e.peaks.length, b: e.valleys.length, n },
	};
}

export const messages: Messages = {
	en: {
		feasible: 'n = {n}, a = {a}, b = {b}. a + b = {sum} ≤ n - 2 = {room} interior positions, and |a - b| ≤ 1 (maxima and minima alternate). A permutation exists.',
		badSum: 'a + b = {sum}, but only n - 2 = {room} positions have two neighbours. No permutation can have that many extrema.',
		badDiff: '|a - b| = |{a} - {b}| > 1. Between two local maxima there is always a local minimum (and the other way round), so the counts differ by at most 1.',
		minus: 'Print -1: one of the two proved conditions fails.',
		tailFront: 'a ≥ b: the core uses the largest m = {m} values. The {len} smaller values {from}..{to} go first, increasing: a rising prefix has no extremum, and its last value is smaller than the core.',
		tailBack: 'Core done. The {len} larger values {from}..{to} go after it, increasing: they keep rising, so no new extremum appears.',
		coreStartHigh: 'The core starts with its smallest value {value} at position {pos}: it continues the rising prefix.',
		coreStartLow: 'b > a: the core uses the smallest m = {m} values, written 2, 1, 4, 3, ...; position {pos} gets {value}.',
		makesPeak: 'Position {pos} gets {value} < {prevValue}: position {prev} is now a local maximum.',
		makesValley: 'Position {pos} gets {value} > {prevValue}: position {prev} is now a local minimum.',
		coreEnd: 'Position {pos} gets {value}.',
		verify: 'Checker: local maxima = {a}, local minima = {b}, every value 1..{n} exactly once. Exactly what was asked.',
	},
	vi: {
		feasible: 'n = {n}, a = {a}, b = {b}. a + b = {sum} ≤ n - 2 = {room} vị trí bên trong, và |a - b| ≤ 1 (cực đại và cực tiểu xen kẽ). Có hoán vị thỏa mãn.',
		badSum: 'a + b = {sum}, nhưng chỉ có n - 2 = {room} vị trí có hai hàng xóm. Không hoán vị nào có nhiều cực trị như vậy.',
		badDiff: '|a - b| = |{a} - {b}| > 1. Giữa hai cực đại địa phương luôn có một cực tiểu địa phương (và ngược lại), nên hai số đếm chênh nhau tối đa 1.',
		minus: 'In -1: một trong hai điều kiện đã chứng minh không thỏa.',
		tailFront: 'a ≥ b: lõi dùng m = {m} giá trị lớn nhất. {len} giá trị nhỏ hơn {from}..{to} đặt trước, tăng dần: một đoạn đầu tăng không có cực trị, và giá trị cuối của nó nhỏ hơn cả lõi.',
		tailBack: 'Xong lõi. {len} giá trị lớn hơn {from}..{to} đặt sau, tăng dần: dãy tiếp tục đi lên, nên không có cực trị mới.',
		coreStartHigh: 'Lõi bắt đầu bằng giá trị nhỏ nhất của nó, {value}, ở vị trí {pos}: nó nối tiếp đoạn đầu đang tăng.',
		coreStartLow: 'b > a: lõi dùng m = {m} giá trị nhỏ nhất, viết 2, 1, 4, 3, ...; vị trí {pos} nhận {value}.',
		makesPeak: 'Vị trí {pos} nhận {value} < {prevValue}: vị trí {prev} giờ là một cực đại địa phương.',
		makesValley: 'Vị trí {pos} nhận {value} > {prevValue}: vị trí {prev} giờ là một cực tiểu địa phương.',
		coreEnd: 'Vị trí {pos} nhận {value}.',
		verify: 'Trình kiểm tra: số cực đại địa phương = {a}, số cực tiểu địa phương = {b}, mỗi giá trị 1..{n} xuất hiện đúng một lần. Đúng như đề yêu cầu.',
	},
};

export const permErrors: Messages = {
	en: { ...apErrors.en, n: 'n must be a whole number from 2 to 16.', ab: 'a and b must be whole numbers from 0 to n.' },
	vi: { ...apErrors.vi, n: 'n phải là số nguyên từ 2 đến 16.', ab: 'a và b phải là số nguyên từ 0 đến n.' },
};

const int = (s: string | undefined) => {
	const t = (s ?? '').trim();
	const v = Number(t);
	return t !== '' && Number.isInteger(v) ? v : null;
};

export const buildDemo: EngineDemo<PermInput, ApFrame> = {
	id: 'build-perm',
	code: CODE,
	messages,
	errors: permErrors,
	fields: [
		{ key: 'n', label: { en: 'n', vi: 'n' }, size: 'narrow' },
		{ key: 'a', label: { en: 'maxima a', vi: 'cực đại a' }, size: 'narrow' },
		{ key: 'b', label: { en: 'minima b', vi: 'cực tiểu b' }, size: 'narrow' },
	],
	example: EXAMPLE,
	random: (rnd) => {
		const n = randInt(rnd, 5, 12);
		const s = randInt(rnd, 0, n - 2);
		const a = Math.floor(s / 2) + (s % 2 ? randInt(rnd, 0, 1) : 0);
		return { n, a, b: s - a };
	},
	format: ({ n, a, b }) => ({ n: String(n), a: String(a), b: String(b) }),
	parse: (raw) => {
		const n = int(raw.n);
		if (n === null || n < 2 || n > 16) return { ok: false, error: 'n' };
		const a = int(raw.a);
		const b = int(raw.b);
		if (a === null || b === null || a < 0 || b < 0 || a > n || b > n) return { ok: false, error: 'ab' };
		return { ok: true, value: { n, a, b } };
	},
	run: (input, lang) => buildSteps(input, lang),
};

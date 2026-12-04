/**
 * Figures and printed numbers of the Big Integers page (EN and VI import the same functions).
 * Step indices are searched in the demo's run, never typed by hand; big-integer.test.ts asserts every number.
 */
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';
import { collect } from '../kit/types';
import type { ApFrame } from '../engines/array-pointers/types';
import { DIV_EXAMPLE, EXAMPLE, bigDemo, bigSteps, print, printUnpadded, toLimbs, type BigInput } from './big-integer';

export { bigDemo };

export const ADD: BigInput = { ...EXAMPLE, op: '+' };
export const SUB: BigInput = { ...EXAMPLE, op: '-' };
export const MUL: BigInput = EXAMPLE;
export const DIV: BigInput = DIV_EXAMPLE;

const stepsOf = (input: BigInput) => collect(bigSteps(input, 'en'));
const lastOf = (input: BigInput, pred: (msg: string) => boolean) => {
	const s = stepsOf(input);
	return s.map((x, i) => (pred(x.msg) ? i : -1)).filter((i) => i >= 0).at(-1)!;
};

/** Step indices of the worked-example figures. */
export function workedSteps() {
	const mul = stepsOf(MUL);
	// last step of row i = 0 (the carry-only step that ends the row)
	const row0 = mul.map((x, i) => (x.vars?.i === 0 ? i : -1)).filter((i) => i >= 0).at(-1)!;
	return {
		add: lastOf(ADD, (m) => m.startsWith('add.') && m !== 'add.init'),
		sub: lastOf(SUB, (m) => m === 'sub.trim' || m === 'sub.notrim'),
		mulRow0: row0,
		mul: lastOf(MUL, (m) => m === 'mul.trim' || m === 'mul.notrim'),
		div: lastOf(DIV, (m) => m === 'div.trim' || m === 'div.notrim'),
		mulSteps: mul.length,
	};
}

/** Overview: one 20-digit number cut into base-10^9 limbs, least significant limb first. */
export const OVERVIEW_NUMBER = '12345678901234567890';
export function overview(lang: Lang): ApFrame {
	const limbs = toLimbs(OVERVIEW_NUMBER, 9);
	const chunks = [...limbs].reverse().map((v, k) => (k === 0 ? String(v) : String(v).padStart(9, '0')));
	const t =
		lang === 'en'
			? { str: 'the decimal string, cut every 9 digits from the right', mag: 'mag: limb 0 first (base 10^9)', l0: 'limb 0 (× 10^0)', l1: 'limb 1 (× 10^9)', l2: 'limb 2 (× 10^18), the top limb' }
			: { str: 'xâu thập phân, cắt mỗi 9 chữ số từ phải sang', mag: 'mag: limb 0 trước (cơ số 10^9)', l0: 'limb 0 (× 10^0)', l1: 'limb 1 (× 10^9)', l2: 'limb 2 (× 10^18), limb cao nhất' };
	const markOf: Mark[] = ['active', 'visited', 'candidate'];
	return {
		rows: [
			{ title: t.str, values: chunks, marks: { 0: markOf[2], 1: markOf[1], 2: markOf[0] }, indexBase: null },
			{ title: t.mag, values: limbs, marks: { 0: markOf[0], 1: markOf[1], 2: markOf[2] }, subs: ['10^0', '10^9', '10^18'] },
		],
		legend: [
			{ mark: 'active', label: t.l0 },
			{ mark: 'visited', label: t.l1 },
			{ mark: 'candidate', label: t.l2 },
		],
	};
}

/** Counterexample: the difference of the worked example printed with and without zero padding. */
export function counter(lang: Lang): ApFrame {
	const diff = toLimbs(String(BigInt(SUB.a) - BigInt(SUB.b)));
	const good = [...diff].reverse().map((v, k) => (k === 0 ? String(v) : String(v).padStart(2, '0')));
	const bad = [...diff].reverse().map(String);
	const wrongAt = bad.findIndex((s, k) => s !== good[k]);
	const t =
		lang === 'en'
			? { good: `padded: ${good.join('')}`, bad: `"%d" for every limb: ${bad.join('')}`, ok: 'limb printed with 2 digits', wrong: 'leading zero lost' }
			: { good: `có thêm số 0: ${good.join('')}`, bad: `"%d" cho mọi limb: ${bad.join('')}`, ok: 'limb in đủ 2 chữ số', wrong: 'mất số 0 ở đầu' };
	return {
		rows: [
			{ title: t.good, values: good, marks: { [wrongAt]: 'done' }, indexBase: null },
			{ title: t.bad, values: bad, marks: { [wrongAt]: 'bad' }, indexBase: null },
		],
		legend: [
			{ mark: 'done', label: t.ok },
			{ mark: 'bad', label: t.wrong },
		],
	};
}

/** Numbers printed on the page. */
export function pageNumbers() {
	const a = BigInt(EXAMPLE.a);
	const b = BigInt(EXAMPLE.b);
	const diffLimbs = toLimbs(String(a - b));
	return {
		aLimbs: toLimbs(EXAMPLE.a),
		bLimbs: toLimbs(EXAMPLE.b),
		sum: String(a + b),
		sumLimbs: toLimbs(String(a + b)),
		diff: String(a - b),
		diffLimbs,
		diffUnpadded: printUnpadded(diffLimbs),
		prod: String(a * b),
		prodLimbs: toLimbs(String(a * b)),
		quot: String(a / 7n),
		rem: Number(a % 7n),
		quotLimbs: toLimbs(String(a / 7n)),
		overviewLimbs: toLimbs(OVERVIEW_NUMBER, 9),
		printed: print(diffLimbs),
	};
}

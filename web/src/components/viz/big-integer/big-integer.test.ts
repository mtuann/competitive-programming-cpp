import { describe, expect, it } from 'vitest';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import { collect } from '../kit/types';
import { BASE, CODE, DIV_EXAMPLE, EXAMPLE, L, bigDemo, bigSteps, expected, print, printUnpadded, toLimbs, type BigInput, type Op } from './big-integer';
import { ADD, DIV, MUL, SUB, counter, overview, pageNumbers, workedSteps } from './figures';

const rng = (seed: number) => () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31), seed);

/** The value left in the last frame's result row (least significant limb first). */
function resultOf(input: BigInput): { value: bigint; rem: number | undefined } {
	const steps = collect(bigSteps(input, 'en'));
	const last = steps.at(-1)!.state;
	const row = last.rows[last.rows.length - 1];
	const limbs = row.values.map(Number);
	const value = BigInt(print(limbs));
	const neg = steps.some((s) => s.msg === 'sub.swap');
	const rem = last.stats?.find((s) => s.label === 'rem')?.value;
	return { value: neg ? -value : value, rem: rem === undefined ? undefined : Number(rem) };
}

describe('big-integer model', () => {
	it('code lines come from the real template', () => {
		for (const [k, v] of Object.entries(L)) expect(v, k).toBeGreaterThan(0);
		expect(CODE).toContain('Limbs add_abs(');
		expect(CODE).toContain('long long divmod_small(');
		expect(CODE).not.toContain('Limbs mul_small(');
		expect(L.addRet).toBeGreaterThan(L.addPush);
		expect(L.subTrim).toBeGreaterThan(L.subLimb);
		expect(L.mulTrim).toBeGreaterThan(L.mulCell);
		expect(L.divTrim).toBeGreaterThan(L.divCell);
	});

	it('demo contract', () => {
		checkDemoContract(expect, bigDemo, { minSteps: 6, maxSteps: 80 });
		checkErrors(expect, bigDemo, [
			{ a: '12a', b: '3', op: '+' },
			{ a: '12345678901', b: '3', op: '+' },
			{ a: '12', b: '3', op: '%' },
			{ a: '12', b: '0', op: '/' },
			{ a: '12', b: '10000', op: '/' },
			{ a: '-12', b: '3', op: '-' },
		]);
		// the largest allowed product stays within the engine's limits (<= 16 cells, <= 80 steps)
		const worst = collect(bigSteps({ a: '9999999999', b: '9999999999', op: '*' }, 'en'));
		expect(worst.length).toBeLessThanOrEqual(80);
		expect(Math.max(...worst.flatMap((s) => s.state.rows.map((r) => r.values.length)))).toBeLessThanOrEqual(16);
	});

	it('every operation matches BigInt arithmetic', () => {
		const r = rng(5);
		const ops: Op[] = ['+', '-', '*', '/'];
		const digits = (n: number) => {
			let s = String(1 + (r() % 9));
			for (let k = 1; k < n; k++) s += r() % 3 === 0 ? '9' : r() % 4 === 0 ? '0' : String(r() % 10);
			return s;
		};
		for (let it = 0; it < 4000; it++) {
			const op = ops[it % 4];
			const a = r() % 9 === 0 ? '0' : digits(1 + (r() % 10));
			const b = op === '/' ? String(1 + (r() % 9999)) : r() % 9 === 0 ? '0' : r() % 7 === 0 ? a : digits(1 + (r() % 10));
			const input = { a, b, op };
			const [v, rem] = expected(input);
			const got = resultOf(input);
			expect(got.value, JSON.stringify(input)).toBe(v);
			if (op === '/') expect(BigInt(got.rem!)).toBe(rem);
			// every limb shown is a valid base-100 digit
			for (const s of collect(bigSteps(input, 'en')))
				for (const row of s.state.rows) for (const x of row.values) expect(Number(x) >= 0 && Number(x) < BASE).toBe(true);
		}
	});

	it('limbs and printing', () => {
		expect(toLimbs('9876543')).toEqual([43, 65, 87, 9]);
		expect(toLimbs('0')).toEqual([]);
		expect(toLimbs('100')).toEqual([0, 1]);
		expect(print([65, 8, 53, 9])).toBe('9530865');
		expect(printUnpadded([65, 8, 53, 9])).toBe('953865');
		expect(print([])).toBe('0');
		expect(toLimbs('12345678901234567890', 9)).toEqual([234567890, 345678901, 12]);
	});

	it('numbers printed on the page', () => {
		const n = pageNumbers();
		expect(n.aLimbs).toEqual([43, 65, 87, 9]);
		expect(n.bLimbs).toEqual([78, 56, 34]);
		expect(n.sum).toBe('10222221');
		expect(n.sumLimbs).toEqual([21, 22, 22, 10]);
		expect(n.diff).toBe('9530865');
		expect(n.diffLimbs).toEqual([65, 8, 53, 9]);
		expect(n.diffUnpadded).toBe('953865');
		expect(n.prod).toBe('3414103631154');
		expect(n.prodLimbs).toEqual([54, 11, 63, 3, 41, 41, 3]);
		expect(n.quot).toBe('1410934');
		expect(n.rem).toBe(5);
		expect(n.quotLimbs).toEqual([34, 9, 41, 1]);
		expect(n.overviewLimbs).toEqual([234567890, 345678901, 12]);
		// carries of the addition: 43+78, 65+56+1, 87+34+1 carry, 9+0+1 does not
		const add = collect(bigSteps(ADD, 'en')).filter((s) => s.msg.startsWith('add.') && s.msg !== 'add.init');
		expect(add.map((s) => s.args!.s)).toEqual([121, 122, 122, 10]);
		expect(add.map((s) => s.vars!.carry)).toEqual([1, 1, 1, 0]);
		// borrows of the subtraction: 43-78 borrows, 65-1-56 = 8, 87-34 = 53, 9
		const sub = collect(bigSteps(SUB, 'en')).filter((s) => s.msg === 'sub.borrow' || s.msg === 'sub.noborrow');
		expect(sub.map((s) => s.args!.s)).toEqual([-35, 8, 53, 9]);
		// short division from the top: 9, 2*100+87 = 287, 0*100+65, 2*100+43
		const div = collect(bigSteps(DIV, 'en')).filter((s) => s.msg === 'div.cell');
		expect(div.map((s) => s.args!.cur)).toEqual([9, 287, 65, 243]);
		expect(div.map((s) => s.args!.v)).toEqual([1, 41, 9, 34]);
		expect(div.map((s) => s.args!.rem)).toEqual([2, 0, 2, 5]);
		// multiplication: the largest cur of the example, and the bound (BASE - 1)^2 + 2 (BASE - 1) = BASE^2 - 1
		const mul = collect(bigSteps(MUL, 'en')).filter((s) => s.msg === 'mul.cell' || s.msg === 'mul.carryonly');
		expect(mul.length).toBe(12 + 4);
		expect(Math.max(...mul.map((s) => Number(s.args!.cur)))).toBeLessThanOrEqual(BASE * BASE - 1);
		const worst = collect(bigSteps({ a: '9999', b: '9999', op: '*' }, 'en')).filter((s) => s.msg === 'mul.cell');
		expect(Math.max(...worst.map((s) => Number(s.args!.cur)))).toBeLessThanOrEqual(BASE * BASE - 1);
		expect(Math.max(...worst.map((s) => Number(s.args!.cur)))).toBeGreaterThan((BASE - 1) * (BASE - 1));
		// row 0 of the example: products 43*78, 43*56, 43*34
		const row0 = mul.filter((s) => s.args!.i === 0);
		expect(row0.map((s) => s.args!.cur)).toEqual([3354, 2441, 1486, 14]);
		expect(row0.map((s) => s.args!.v)).toEqual([54, 41, 86, 14]);
		// 10^9 limbs: the largest cur in mul_abs and the overflow counts quoted on the page
		const B9 = 10n ** 9n;
		expect((B9 - 1n) * (B9 - 1n) + 2n * (B9 - 1n)).toBe(B9 * B9 - 1n);
		expect(B9 * B9 - 1n < 2n ** 63n - 1n).toBe(true);
		expect((2n ** 63n - 1n) / ((B9 - 1n) * (B9 - 1n))).toBe(9n);
		expect((2n ** 64n - 1n) / ((B9 - 1n) * (B9 - 1n))).toBe(18n);
		expect((2n ** 63n - 1n) / ((10n ** 4n - 1n) ** 2n)).toBe(92252169880n);
		expect(2n * B9 - 1n < 2n ** 31n - 1n).toBe(true);
		expect(2n ** 31n * B9 < 2n ** 63n).toBe(true);
	});

	it('figures', () => {
		const w = workedSteps();
		const add = collect(bigSteps(ADD, 'en'));
		expect(add[w.add].msg).toBe('add.nocarry');
		expect(add[w.add].state.rows[2].values).toEqual([21, 22, 22, 10]);
		const sub = collect(bigSteps(SUB, 'en'));
		expect(sub[w.sub].state.rows[2].values).toEqual([65, 8, 53, 9]);
		const mul = collect(bigSteps(MUL, 'en'));
		expect(mul[w.mulRow0].state.rows[2].values).toEqual([54, 41, 86, 14, 0, 0, 0]);
		expect(mul[w.mul].state.rows[2].values).toEqual([54, 11, 63, 3, 41, 41, 3]);
		expect(w.mulSteps).toBe(19);
		const div = collect(bigSteps(DIV, 'en'));
		expect(div[w.div].state.rows[0].values).toEqual([34, 9, 41, 1]);
		for (const lang of ['en', 'vi'] as const) {
			expect(overview(lang).rows[1].values).toEqual([234567890, 345678901, 12]);
			expect(overview(lang).rows[0].values).toEqual(['12', '345678901', '234567890']);
			expect(counter(lang).rows[0].values).toEqual(['9', '53', '08', '65']);
			expect(counter(lang).rows[1].values).toEqual(['9', '53', '8', '65']);
		}
		expect(EXAMPLE.op).toBe('*');
		expect(DIV_EXAMPLE.b).toBe('7');
	});
});

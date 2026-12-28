/**
 * Karatsuba model for the recursion-tree engine and the page's numbers.
 * The generator mirrors kara_rec of templates/math/karatsuba.cpp call by call, with the cutoff taken as 1
 * (recurse down to one-limb products) so the three sub-products are visible on a 4-digit example.
 * Arrays are coefficient vectors, least significant first (a[i] = coefficient of 10^i), as in the template.
 */
import template from '../../../../../templates/math/karatsuba.cpp?raw';
import type { Lang, Messages, Step } from '../kit/types';
import type { Mark } from '../kit/marks';
import { extractBlock, lineFinder } from '../kit/stepper/code';
import { CallTree, type RecursionTreeState } from '../engines/recursion-tree/recursion-tree';

export const CODE = extractBlock(template, 'void kara_rec(');
export const EXAMPLE = { a: '1234', b: '5678' };

/** "1234" -> [4, 3, 2, 1] (least significant first). */
export function digitsLE(s: string): number[] {
	return [...s].reverse().map((c) => Number(c));
}

/** Value of a coefficient vector at x = 10 (the integer it stands for before any carry). */
export function valueAt10(c: number[]): number {
	let v = 0;
	for (let i = c.length - 1; i >= 0; i--) v = v * 10 + c[i];
	return v;
}

export function schoolbook(a: number[], b: number[]): number[] {
	if (!a.length || !b.length) return [];
	const c = new Array(a.length + b.length - 1).fill(0);
	for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) c[i + j] += a[i] * b[j];
	return c;
}

/** Template's padding: n = base * 2^k with base = ceil(len / 2^k) <= cutoff. */
export function padding(len: number, cutoff: number): { k: number; base: number; n: number } {
	let k = 0;
	while (Math.ceil(len / 2 ** k) > cutoff) k++;
	const base = Math.ceil(len / 2 ** k);
	return { k, base, n: base * 2 ** k };
}

/** kara_rec on arrays of equal length n = base * 2^k; returns the 2n result cells; counts calls and leaf products. */
export function karaRec(a: number[], b: number[], cutoff: number, stats = { calls: 0, leafMul: 0, depth: 0 }, d = 0): number[] {
	const n = a.length;
	stats.calls++;
	stats.depth = Math.max(stats.depth, d);
	const res = new Array(2 * n).fill(0);
	if (n <= cutoff) {
		for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) res[i + j] += a[i] * b[j];
		stats.leafMul += n * n;
		return res;
	}
	const h = n / 2;
	const z0 = karaRec(a.slice(0, h), b.slice(0, h), cutoff, stats, d + 1);
	const z2 = karaRec(a.slice(h), b.slice(h), cutoff, stats, d + 1);
	const as = a.slice(0, h).map((x, i) => x + a[i + h]);
	const bs = b.slice(0, h).map((x, i) => x + b[i + h]);
	const mid = karaRec(as, bs, cutoff, stats, d + 1);
	for (let i = 0; i < n; i++) {
		res[i] = z0[i];
		res[n + i] = z2[i];
	}
	for (let i = 0; i < n; i++) mid[i] -= z0[i] + z2[i];
	for (let i = 0; i < n; i++) res[h + i] += mid[i];
	return res;
}

/** The template's karatsuba(a, b): pad, recurse, trim. */
export function karatsuba(a: number[], b: number[], cutoff = 32) {
	const stats = { calls: 0, leafMul: 0, depth: 0 };
	if (!a.length || !b.length) return { c: [] as number[], stats, n: 0 };
	const need = a.length + b.length - 1;
	const { n } = padding(Math.max(a.length, b.length), cutoff);
	const pa = [...a, ...new Array(n - a.length).fill(0)];
	const pb = [...b, ...new Array(n - b.length).fill(0)];
	const c = karaRec(pa, pb, cutoff, stats).slice(0, need);
	return { c, stats, n };
}

/** Carry pass in base 10: coefficients -> decimal string. */
export function carry10(c: number[]): string {
	const d = [...c];
	let carry = 0;
	for (let i = 0; i < d.length; i++) {
		d[i] += carry;
		carry = Math.floor(d[i] / 10);
		d[i] %= 10;
	}
	while (carry > 0) {
		d.push(carry % 10);
		carry = Math.floor(carry / 10);
	}
	while (d.length > 1 && d[d.length - 1] === 0) d.pop();
	return d.reverse().join('');
}

/** Recurrence counts for n = 2^k down to one limb: calls 1 + 3 + ... + 3^k, leaf products 3^k vs n^2. */
export function counts(k: number) {
	let calls = 0;
	for (let i = 0; i <= k; i++) calls += 3 ** i;
	return { n: 2 ** k, calls, leaves: 3 ** k, schoolbook: 4 ** k };
}

/** Largest intermediate of the template for len limbs below B: N * 2^k * (B - 1)^2 (as BigInt). */
export function overflowBound(len: number, B: number, cutoff = 32): bigint {
	const { k, n } = padding(len, cutoff);
	return BigInt(n) * 2n ** BigInt(k) * BigInt(B - 1) ** 2n;
}

/** Bytes of kara_rec's arrays for padded length N: a, b copies (2N) + res (2N) + buf (4N), 8 bytes each. */
export const coreBytes = (N: number) => 8 * N * 8;

/** Wrong combination with different split points for a and b (the counterexample). */
export function mixedSplit(A: number, B: number, ha: number, hb: number) {
	const pa = 10 ** ha, pb = 10 ** hb;
	const a0 = A % pa, a1 = Math.floor(A / pa), b0 = B % pb, b1 = Math.floor(B / pb);
	const z0 = a0 * b0, z2 = a1 * b1, mid = (a0 + a1) * (b0 + b1), z1 = mid - z0 - z2;
	const wrong = z0 + z1 * pa + z2 * pa * pb;
	return { a0, a1, b0, b1, z0, z2, mid, z1, wrong, right: A * B, cross0: a0 * b1, cross1: a1 * b0 };
}

/* ------------------------------------------------------------------ visualizer */

export const messages: Messages = {
	en: {
		'k.split': 'kara_rec(n = {n}) for {A} · {B}: split each number into a low half and a high half of {h} limbs: {A} = {a1}·10^{h} + {a0}, {B} = {b1}·10^{h} + {b0}. First call: z0 = {a0} · {b0}.',
		'k.leaf': 'n = 1 reaches the cutoff: one multiplication, {A} · {B} = {v}. The call returns.',
		'k.z2': 'z0 = {z0} is in res[0..{n}). Next call: z2 = {a1} · {b1} (the high halves) into res[{n}..{n2}).',
		'k.sums': 'z0 = {z0}, z2 = {z2}. Add the halves without carrying: as = a0 + a1 = {as}, bs = b0 + b1 = {bs}. Their product is the third and last recursive call.',
		'k.sumsBig': 'z0 = {z0}, z2 = {z2}. Add the halves without carrying: as = {as}, bs = {bs}. A coefficient may exceed 9 here ({big}); no carry is done inside the recursion.',
		'k.z1': 'mid = {as} · {bs} = {mid}. Subtract the two outer products: z1 = mid − z0 − z2 = {mid} − {z0} − {z2} = {z1} = {cross}, the two cross products together.',
		'k.combine': 'res = z0 + z1·10^{h} + z2·10^{n}: coefficients {coef} (value {v}). Three products of half size instead of four.',
		'k.carry': 'The root returned the coefficients {coef}, some above 9. kara_rec never carries; one carry pass in the caller gives {prod} = {A} · {B}. Calls: {calls}, one-limb products: {leaves} (schoolbook: {school}).',
	},
	vi: {
		'k.split': 'kara_rec(n = {n}) cho {A} · {B}: tách mỗi số thành nửa thấp và nửa cao, mỗi nửa {h} chữ số (limb): {A} = {a1}·10^{h} + {a0}, {B} = {b1}·10^{h} + {b0}. Lời gọi đầu tiên: z0 = {a0} · {b0}.',
		'k.leaf': 'n = 1 chạm ngưỡng: một phép nhân, {A} · {B} = {v}. Lời gọi trả về.',
		'k.z2': 'z0 = {z0} đã nằm trong res[0..{n}). Lời gọi tiếp theo: z2 = {a1} · {b1} (hai nửa cao) vào res[{n}..{n2}).',
		'k.sums': 'z0 = {z0}, z2 = {z2}. Cộng hai nửa mà không nhớ: as = a0 + a1 = {as}, bs = b0 + b1 = {bs}. Tích của chúng là lời gọi đệ quy thứ ba, cũng là lời gọi cuối.',
		'k.sumsBig': 'z0 = {z0}, z2 = {z2}. Cộng hai nửa mà không nhớ: as = {as}, bs = {bs}. Ở đây một hệ số có thể lớn hơn 9 ({big}); trong đệ quy không có bước nhớ.',
		'k.z1': 'mid = {as} · {bs} = {mid}. Trừ đi hai tích ngoài: z1 = mid − z0 − z2 = {mid} − {z0} − {z2} = {z1} = {cross}, hai tích chéo gộp lại.',
		'k.combine': 'res = z0 + z1·10^{h} + z2·10^{n}: các hệ số {coef} (giá trị {v}). Ba tích nửa kích thước thay vì bốn.',
		'k.carry': 'Gốc trả về các hệ số {coef}, có hệ số lớn hơn 9. kara_rec không bao giờ nhớ; một lượt nhớ ở nơi gọi cho {prod} = {A} · {B}. Số lời gọi: {calls}, số phép nhân một chữ số: {leaves} (nhân thông thường: {school}).',
	},
};

export const legend: Record<Lang, { mark: Mark; label: string }[]> = {
	en: [
		{ mark: 'active', label: 'running call' },
		{ mark: 'visited', label: 'waiting on the call stack' },
		{ mark: 'done', label: 'returned (its product)' },
	],
	vi: [
		{ mark: 'active', label: 'lời gọi đang chạy' },
		{ mark: 'visited', label: 'đang chờ trên ngăn xếp lời gọi' },
		{ mark: 'done', label: 'đã trả về (tích của nó)' },
	],
};

/** A call's numbers: the value at x = 10 ("34" for [4, 3]) and the coefficient list as the code stores it. */
export const showVal = (c: number[]) => String(valueAt10(c));
export const showCoef = (c: number[]) => `[${c.join(', ')}]`;

const ROLE: Record<string, string> = { root: '', z0: 'z0', z2: 'z2', mid: 'm' };

/** Validates the visualizer input: two non-negative integers of 1-4 digits. */
export function parseInput(raw: string): { a: string; b: string } | null {
	const m = raw.trim().match(/^(\d{1,4})\s*[ x×*·,]\s*(\d{1,4})$/);
	if (!m) return null;
	return { a: m[1], b: m[2] };
}

export function* karaSteps(A: string, B: string, code = CODE): Generator<Step<RecursionTreeState>> {
	const line = lineFinder(code);
	const L = {
		leaf: line('res[i + j] += a[i] * b[j]'),
		z0: line('kara_rec(a, b, h, res, next)'),
		z2: line('kara_rec(a + h, b + h'),
		sums: line('as[i] = a[i] + a[i + h]'),
		z1: line('mid[i] -= res[i] + res[n + i]'),
		combine: line('res[h + i] += mid[i]'),
	};
	const a0 = digitsLE(A), b0 = digitsLE(B);
	const { n } = padding(Math.max(a0.length, b0.length), 1);
	const pa = [...a0, ...new Array(n - a0.length).fill(0)];
	const pb = [...b0, ...new Array(n - b0.length).fill(0)];
	const t = new CallTree();
	let calls = 0, leaves = 0;

	function* rec(a: number[], b: number[], role: string, depth: number): Generator<Step<RecursionTreeState>, number[]> {
		const len = a.length;
		const av = showVal(a), bv = showVal(b);
		calls++;
		const label = `${av}·${bv}`;
		t.enter(label, { frame: `${ROLE[role] ? ROLE[role] + ': ' : ''}kara_rec(${showCoef(a)}, ${showCoef(b)}, n = ${len})`, badge: ROLE[role] || undefined });
		const base = { n: len, a: showCoef(a), b: showCoef(b) };
		const tag = { role, depth };
		if (len <= 1) {
			const v = a[0] * b[0];
			leaves++;
			t.ret(v);
			yield { state: t.snapshot(), line: L.leaf, msg: 'k.leaf', vars: base, args: { A: av, B: bv, v, ...tag } };
			return [v, 0];
		}
		const h = len / 2;
		const lo = (x: number[]) => x.slice(0, h), hi = (x: number[]) => x.slice(h);
		yield {
			state: t.snapshot(), line: L.z0, msg: 'k.split', vars: { ...base, h },
			args: { A: av, B: bv, a0: showVal(lo(a)), a1: showVal(hi(a)), b0: showVal(lo(b)), b1: showVal(hi(b)), ...tag },
		};
		const z0 = yield* rec(lo(a), lo(b), 'z0', depth + 1);
		yield {
			state: t.snapshot(), line: L.z2, msg: 'k.z2', vars: { ...base, h },
			args: { z0: valueAt10(z0), a1: showVal(hi(a)), b1: showVal(hi(b)), n: len, n2: 2 * len, ...tag },
		};
		const z2 = yield* rec(hi(a), hi(b), 'z2', depth + 1);
		const as = lo(a).map((x, i) => x + a[i + h]);
		const bs = lo(b).map((x, i) => x + b[i + h]);
		const big = [...as, ...bs].filter((x) => x > 9);
		yield {
			state: t.snapshot(), line: L.sums, msg: big.length ? 'k.sumsBig' : 'k.sums', vars: { ...base, h, as: showCoef(as), bs: showCoef(bs) },
			args: { z0: valueAt10(z0), z2: valueAt10(z2), as: showVal(as), bs: showVal(bs), big: big.join(', '), ...tag },
		};
		const mid = yield* rec(as, bs, 'mid', depth + 1);
		const z1 = mid.map((x, i) => x - z0[i] - z2[i]);
		const ah = hi(a), bl = lo(b), al = lo(a), bh = hi(b);
		const cross = `${showVal(al)}·${showVal(bh)} + ${showVal(ah)}·${showVal(bl)}`;
		yield {
			state: t.snapshot(), line: L.z1, msg: 'k.z1', vars: { ...base, h, z1: showCoef(z1.slice(0, len - 1)) },
			args: { as: showVal(as), bs: showVal(bs), mid: valueAt10(mid), z0: valueAt10(z0), z2: valueAt10(z2), z1: valueAt10(z1), cross, ...tag },
		};
		const res = new Array(2 * len).fill(0);
		for (let i = 0; i < len; i++) {
			res[i] = z0[i];
			res[len + i] = z2[i];
		}
		for (let i = 0; i < len; i++) res[h + i] += z1[i];
		const v = valueAt10(res);
		t.ret(v);
		yield {
			state: t.snapshot(), line: L.combine, msg: 'k.combine', vars: { ...base, h },
			args: { coef: showCoef(res.slice(0, 2 * len - 1)), v, n: len, h, ...tag },
		};
		return res;
	}

	const res = yield* rec(pa, pb, 'root', 0);
	const coef = res.slice(0, a0.length + b0.length - 1);
	yield {
		state: t.snapshot(), line: L.combine, msg: 'k.carry', vars: { n },
		args: { coef: showCoef(coef), prod: carry10(coef), A, B, calls, leaves, school: a0.length * b0.length, role: 'end', depth: 0 },
	};
}

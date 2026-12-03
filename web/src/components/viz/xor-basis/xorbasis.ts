/**
 * XOR basis: the model behind every figure, number and the visualizer of the page.
 * The generator mirrors XorBasis::insert and XorBasis::max_xor of templates/math/xor-basis.cpp line by line
 * (bits engine): every input is inserted (scan bits from the top; empty pivot -> store, else x ^= basis[bit];
 * x = 0 -> dependent), then max_xor walks the pivots from the top and takes a vector only if ans grows.
 * Convention (as the template): bit 0 is the least significant, basis[b] is the stored vector whose highest
 * set bit is b (0 = none).
 */
import template from '../../../../../templates/math/xor-basis.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { dedent, extractBlock, lineFinder } from '../kit/stepper/code';
import { toBinary, type BitRow, type BitsState } from '../engines/bits/bits';

/** Worked example of the page (and the template's demo): 8, 2, 14, 12 in 4 bits. */
export const EXAMPLE = [8, 2, 14, 12];
/** SPOJ XMAX sample: 3 numbers 1, 2, 4 -> 7. */
export const SAMPLE = [1, 2, 4];
/** Visualizer limits: at most MAX_COUNT numbers, each in 0..MAX_VALUE (8 bits). */
export const MAX_COUNT = 6;
export const MAX_VALUE = 255;

export const CODE = `${dedent(extractBlock(template, 'bool insert(ull x)'))}\n\n${dedent(extractBlock(template, 'ull max_xor() const'))}`;
export const LINES = (() => {
	const line = lineFinder(CODE);
	return {
		read: line('bool insert(ull x)'),
		store: line('basis[bit] = x;'),
		xor: line('x ^= basis[bit];'),
		dep: line('return false;'),
		maxStart: line('ull ans = 0;'),
		pick: line('if ((ans ^ basis[bit]) > ans)'),
		ret: line('return ans;'),
	};
})();

/* ------------------------------------------------------------------ plain model (reference for tests) */

export const bitLength = (x: number) => (x === 0 ? 0 : Math.floor(Math.log2(x)) + 1);

/** basis[b] after inserting `values` with `width` bits (the template's insert). */
export function buildBasis(values: number[], width: number): { basis: number[]; independent: boolean[] } {
	const basis = new Array<number>(width).fill(0);
	const independent: boolean[] = [];
	for (let x of values) {
		let fresh = false;
		for (let b = width - 1; b >= 0; b--) {
			if (((x >> b) & 1) === 0) continue;
			if (basis[b] === 0) {
				basis[b] = x;
				fresh = true;
				break;
			}
			x ^= basis[b];
		}
		independent.push(fresh);
	}
	return { basis, independent };
}

/** The template's max_xor. */
export function greedyMax(basis: number[]): number {
	let ans = 0;
	for (let b = basis.length - 1; b >= 0; b--) if ((ans ^ basis[b]) > ans) ans ^= basis[b];
	return ans;
}

/** The wrong max: XOR of every basis vector. */
export const takeAll = (basis: number[]) => basis.reduce((a, v) => a ^ v, 0);

/** Every subset XOR (sorted, distinct), by enumeration of the 2^n subsets. */
export function span(values: number[]): number[] {
	let s = new Set([0]);
	for (const x of values) s = new Set([...s, ...[...s].map((v) => v ^ x)]);
	return [...s].sort((a, b) => a - b);
}

/** Number of subsets of `values` (as positions) whose XOR is x. */
export function waysTo(values: number[], x: number): number {
	let c = 0;
	for (let m = 0; m < 1 << values.length; m++) {
		let v = 0;
		for (let i = 0; i < values.length; i++) if ((m >> i) & 1) v ^= values[i];
		if (v === x) c++;
	}
	return c;
}

/** Reduced basis (each pivot bit set in exactly one vector), by increasing pivot. */
export function reduced(basis: number[]): number[] {
	const b = [...basis];
	for (let i = 0; i < b.length; i++) {
		if (!b[i]) continue;
		for (let j = i + 1; j < b.length; j++) if ((b[j] >> i) & 1) b[j] ^= b[i];
	}
	return b.filter((v) => v);
}

/** k-th smallest of the span (0-based) from the reduced basis. */
export function kth(basis: number[], k: number): number {
	const r = reduced(basis);
	let ans = 0;
	r.forEach((v, i) => {
		if ((k >> i) & 1) ans ^= v;
	});
	return ans;
}

/* ------------------------------------------------------------------ visualizer steps */

export const messages: Messages = {
	en: {
		start: 'Empty basis: every basis[b] is 0. Insert the {n} numbers one by one.',
		read: 'insert({x}): x = {bin}. Scan its bits from the top down; only set bits matter.',
		store: 'Bit {bit} of x is set and basis[{bit}] is empty: store x = {x} there. Independent: the rank grows to {rank}.',
		xor: 'Bit {bit} of x is set and basis[{bit}] = {v} already exists: x ^= {v} gives {nx}. Bit {bit} is now 0, so only lower pivots can be used next.',
		dep: 'x is 0: {x0} = {combo} is already a XOR of earlier inputs. Dependent: the basis does not change, rank stays {rank}.',
		zero: 'x = 0 has no set bit: it is the XOR of the empty subset. Dependent, nothing to store.',
		maxStart: 'max_xor: ans = 0, walk the pivots from the top.',
		take: 'ans ^ basis[{bit}] = {cand} > {ans}: take it. Bit {bit} of ans turns on, and lower pivots can never turn it off.',
		skip: 'ans ^ basis[{bit}] = {cand} < {ans}: bit {bit} of ans is already 1 and would turn off. Skip.',
		ret: 'Answer {ans} = {bin}. Rank {rank}: the span has 2^{rank} = {size} values; {n} numbers give 2^{n} subsets, so every value is the XOR of 2^{free} = {per} subsets.',
	},
	vi: {
		start: 'Cơ sở rỗng: mọi basis[b] đều bằng 0. Chèn lần lượt {n} số.',
		read: 'insert({x}): x = {bin}. Duyệt các bit từ cao xuống thấp; chỉ bit bật mới cần xét.',
		store: 'Bit {bit} của x bật và basis[{bit}] còn trống: lưu x = {x} vào đó. Độc lập: hạng tăng lên {rank}.',
		xor: 'Bit {bit} của x bật và đã có basis[{bit}] = {v}: x ^= {v} được {nx}. Bit {bit} giờ là 0, nên từ đây chỉ dùng các chốt thấp hơn.',
		dep: 'x bằng 0: {x0} = {combo} đã là XOR của các số trước đó. Phụ thuộc: cơ sở không đổi, hạng vẫn là {rank}.',
		zero: 'x = 0 không có bit bật nào: nó là XOR của tập rỗng. Phụ thuộc, không lưu gì.',
		maxStart: 'max_xor: ans = 0, duyệt các chốt từ cao xuống.',
		take: 'ans ^ basis[{bit}] = {cand} > {ans}: lấy. Bit {bit} của ans bật, và các chốt thấp hơn không bao giờ tắt được nó.',
		skip: 'ans ^ basis[{bit}] = {cand} < {ans}: bit {bit} của ans đã là 1 và sẽ bị tắt. Bỏ qua.',
		ret: 'Đáp án {ans} = {bin}. Hạng {rank}: không gian sinh có 2^{rank} = {size} giá trị; {n} số cho 2^{n} tập con, nên mỗi giá trị là XOR của 2^{free} = {per} tập con.',
	},
};

/** Bit width drawn for a list of values (at least 4). */
export const widthFor = (values: number[]) => Math.max(4, ...values.map(bitLength));

/** All inserts, then max_xor, step by step. */
export function* xorBasisSteps(values: number[], code = CODE): Generator<Step<BitsState>> {
	const L = lineFinder(code);
	const width = widthFor(values);
	const basis = new Array<number>(width).fill(0);
	const used: number[][] = []; // which inputs each basis vector is the XOR of (for the "combo" text)
	const status: ('new' | 'dep' | undefined)[] = values.map(() => undefined);
	let rank = 0;
	const basisRows = (marks: Record<number, Mark> = {}): BitRow[] => {
		const rows: BitRow[] = [];
		for (let b = width - 1; b >= 0; b--) {
			rows.push({
				label: `basis[${b}]`,
				value: basis[b],
				note: basis[b] ? basis[b] : '—',
				muted: basis[b] === 0 && !marks[b],
				mark: marks[b],
				bitMarks: basis[b] ? { [b]: 'active' } : undefined,
			});
		}
		return rows;
	};
	const strip = (cur = -1) => ({
		title: 'a',
		values: [...values],
		marks: Object.fromEntries(values.map((_, i) => [i, i === cur ? 'active' : status[i] === 'new' ? 'done' : status[i] === 'dep' ? 'muted' : undefined])) as Record<
			number,
			Mark | undefined
		>,
	});
	const st = (rows: BitRow[], cur: number, bit?: number): BitsState => ({
		width,
		weights: false,
		rows,
		colMarks: bit === undefined ? undefined : { [bit]: 'range' },
		strip: strip(cur),
	});

	yield { state: st(basisRows(), -1), line: L('bool insert(ull x)'), msg: 'start', vars: { rank }, args: { n: values.length } };
	for (let i = 0; i < values.length; i++) {
		const x0 = values[i];
		let x = x0;
		let from = [i];
		let stored = false;
		yield {
			state: st([...basisRows(), { label: 'x', value: x, mark: 'active' }], i),
			line: L('bool insert(ull x)'),
			msg: 'read',
			vars: { x, rank },
			args: { bin: toBinary(x, width) },
		};
		if (x === 0) {
			status[i] = 'dep';
			yield { state: st([...basisRows(), { label: 'x', value: 0, mark: 'muted' }], i), line: L('return false;'), msg: 'zero', vars: { x, rank } };
			continue;
		}
		for (let b = width - 1; b >= 0; b--) {
			if (((x >> b) & 1) === 0) continue;
			if (basis[b] === 0) {
				basis[b] = x;
				used[b] = from;
				rank++;
				status[i] = 'new';
				yield {
					state: st(basisRows({ [b]: 'candidate' }), i, b),
					line: L('basis[bit] = x;'),
					msg: 'store',
					vars: { x, bit: b, rank },
				};
				stored = true;
				break;
			}
			const nx = x ^ basis[b];
			yield {
				state: st(
					[
						...basisRows({ [b]: 'active' }),
						{ label: 'x', value: x },
						{ label: `basis[${b}]`, value: basis[b] },
						{ label: 'x ^ basis', value: nx, result: true, note: nx },
					],
					i,
					b,
				),
				line: L('x ^= basis[bit];'),
				msg: 'xor',
				vars: { x: nx, bit: b, rank },
				args: { v: basis[b], nx },
			};
			// symmetric difference of the input sets
			const set = new Set(from);
			for (const j of used[b]) set.has(j) ? set.delete(j) : set.add(j);
			from = [...set];
			x = nx;
		}
		if (stored) continue;
		status[i] = 'dep';
		const combo = from
			.filter((j) => j !== i)
			.sort((a, b) => a - b)
			.map((j) => values[j])
			.join(' ^ ');
		yield {
			state: st([...basisRows(), { label: 'x', value: 0, mark: 'muted', note: 0 }], i),
			line: L('return false;'),
			msg: 'dep',
			vars: { x: 0, rank },
			args: { x0, combo: combo || '0' },
		};
	}

	let ans = 0;
	const maxRows = (extra: BitRow[] = [], marks: Record<number, Mark> = {}) => [...basisRows(marks), { label: 'ans', value: ans, mark: 'active' as Mark }, ...extra];
	yield { state: st(maxRows(), -1), line: L('ull ans = 0;'), msg: 'maxStart', vars: { ans } };
	for (let b = width - 1; b >= 0; b--) {
		if (!basis[b]) continue;
		const cand = ans ^ basis[b];
		const take = cand > ans;
		yield {
			state: st(maxRows([{ label: `ans ^ basis[${b}]`, value: cand, result: true, mark: take ? 'done' : 'bad', setMark: take ? 'done' : 'bad' }], { [b]: 'active' }), -1, b),
			line: L('if ((ans ^ basis[bit]) > ans)'),
			msg: take ? 'take' : 'skip',
			vars: { ans: take ? cand : ans, bit: b },
			args: { cand, ans },
		};
		if (take) ans = cand;
	}
	const n = values.length;
	yield {
		state: st([...basisRows(), { label: 'ans', value: ans, result: true, mark: 'done' }], -1),
		line: L('return ans;'),
		msg: 'ret',
		vars: { ans, rank },
		args: { bin: toBinary(ans, width), size: 2 ** rank, n, free: n - rank, per: 2 ** (n - rank) },
	};
}

/** Visualizer input: 1..MAX_COUNT integers in 0..MAX_VALUE. */
export function parseValues(s: string): number[] | null {
	const v = s.trim().split(/[\s,]+/).filter(Boolean).map(Number);
	if (v.length < 1 || v.length > MAX_COUNT) return null;
	if (!v.every((x) => Number.isInteger(x) && x >= 0 && x <= MAX_VALUE)) return null;
	return v;
}

export function legend(lang: Lang): { mark: Mark; label: string }[] {
	return lang === 'en'
		? [
				{ mark: 'visited', label: 'set bit (1)' },
				{ mark: 'active', label: 'pivot bit / vector in use' },
				{ mark: 'candidate', label: 'just stored' },
				{ mark: 'range', label: 'bit being scanned' },
				{ mark: 'done', label: 'taken into ans / independent input' },
				{ mark: 'bad', label: 'would make ans smaller' },
				{ mark: 'muted', label: 'empty pivot / dependent input' },
			]
		: [
				{ mark: 'visited', label: 'bit bật (1)' },
				{ mark: 'active', label: 'bit chốt / vector đang dùng' },
				{ mark: 'candidate', label: 'vừa lưu' },
				{ mark: 'range', label: 'bit đang duyệt' },
				{ mark: 'done', label: 'lấy vào ans / số độc lập' },
				{ mark: 'bad', label: 'làm ans nhỏ đi' },
				{ mark: 'muted', label: 'chốt trống / số phụ thuộc' },
			];
}

/* ------------------------------------------------------------------ prefix basis (variant) */

/**
 * The prefix basis of templates/math/xor-basis-prefix.cpp after a[1..r]: vec[b] with its position tag pos[b].
 * keepNewest = false is the bug of keeping the older vector (a plain insert that also records positions).
 */
export function prefixBasis(values: number[], width: number, keepNewest = true): { vec: number[]; pos: number[] } {
	const vec = new Array<number>(width).fill(0);
	const pos = new Array<number>(width).fill(0);
	values.forEach((x0, i) => {
		let x = x0;
		let at = i + 1;
		for (let b = width - 1; b >= 0 && x; b--) {
			if (((x >> b) & 1) === 0) continue;
			if (vec[b] === 0) {
				vec[b] = x;
				pos[b] = at;
				return;
			}
			if (keepNewest && pos[b] < at) {
				[vec[b], x] = [x, vec[b]];
				[pos[b], at] = [at, pos[b]];
			}
			x ^= vec[b];
		}
	});
	return { vec, pos };
}

/** max_xor(l, r) of the prefix basis of a[1..r] (only vectors with pos >= l). */
export function prefixMax(values: number[], width: number, l: number, r: number, keepNewest = true): number {
	const { vec, pos } = prefixBasis(values.slice(0, r), width, keepNewest);
	let ans = 0;
	for (let b = width - 1; b >= 0; b--) if (pos[b] >= l && (ans ^ vec[b]) > ans) ans ^= vec[b];
	return ans;
}

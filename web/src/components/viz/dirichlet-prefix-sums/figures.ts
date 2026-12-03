/**
 * Static figures and computed numbers of the Dirichlet Prefix Sums page (EN and VI share them).
 * Every number the page prints is computed here and asserted in dirichlet.test.ts.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang } from '../kit/types';
import type { DpTableState } from '../engines/dp-table/dp-table';
import { EXAMPLE_N, GCD_A, GCD_B, blocks, floors, gcdConvolution, quotientValues, sigmaSteps } from './dirichlet';

const N = EXAMPLE_N;

/** Overview: floor(20 / d) for d = 1..20, colored block by block, with the weight d · floor(20 / d). */
export function overview(lang: Lang): DpTableState {
	const f = floors(N);
	const bs = blocks(N);
	const marks: Record<string, Mark> = {};
	bs.forEach((b, i) => {
		for (let d = b.l; d <= b.r; d++) marks[`0,${d - 1}`] = i % 2 === 0 ? 'visited' : 'candidate';
	});
	return {
		cells: [f, f.map((q, i) => q * (i + 1))],
		rowHeaders: ['⌊n/d⌋', 'd·⌊n/d⌋'],
		colHeaders: f.map((_, i) => String(i + 1)),
		corner: 'd',
		marks,
		title:
			lang === 'en'
				? `n = ${N}: the quotient ⌊n/d⌋ takes only ${quotientValues(N).length} different values, in ${bs.length} blocks of consecutive d`
				: `n = ${N}: thương ⌊n/d⌋ chỉ nhận ${quotientValues(N).length} giá trị khác nhau, nằm trong ${bs.length} khối d liên tiếp`,
	};
}

export const exampleSteps = () => collect(sigmaSteps(N));

/** Indices of the worked-example step figures. */
export function stepIndex() {
	const s = exampleSteps();
	const addAt = s.map((x, i) => (x.msg === 'add' ? i : -1)).filter((i) => i >= 0);
	const blockAt = s.map((x, i) => (x.msg === 'block' ? i : -1)).filter((i) => i >= 0);
	return {
		first: addAt[0],
		second: addAt[1],
		wide: blockAt[6],
		wideAdd: addAt[6],
		last: s.length - 1,
		total: s.length,
	};
}

/** The buggy loop that takes r = floor(n / q) + 1: blocks overlap, d runs past n and the total is wrong. */
export function wrongBlocks(n: number) {
	const out: { l: number; r: number; q: number; add: number }[] = [];
	let total = 0;
	for (let l = 1; l <= n; ) {
		const q = Math.floor(n / l);
		const r = Math.floor(n / q) + 1;
		const add = q * (((l + r) * (r - l + 1)) / 2);
		total += add;
		out.push({ l, r, q, add });
		l = r + 1;
	}
	return { rows: out, total };
}

/** Counterexample: the wrong block end on n = 20 (gives 401 instead of 339). */
export function counterexample(lang: Lang): DpTableState {
	const w = wrongBlocks(N);
	const right = blocks(N);
	const cells = w.rows.map((b) => [b.l, b.r, b.q, b.add, Math.floor(N / b.r)]);
	const marks: Record<string, Mark> = {};
	w.rows.forEach((b, i) => {
		if (Math.floor(N / b.r) !== b.q) marks[`${i},1`] = 'bad';
		if (b.r > N) marks[`${i},4`] = 'bad';
	});
	return {
		cells,
		rowHeaders: w.rows.map((_, i) => `#${i + 1}`),
		colHeaders: ['l', 'r (wrong)', 'q', 'q·Σd', '⌊n/r⌋'],
		corner: `n = ${N}`,
		marks,
		title:
			lang === 'en'
				? `r = ⌊n/q⌋ + 1 on n = ${N}: the last d of each block no longer has the quotient q, and the total is ${w.total} instead of ${right[right.length - 1].total}`
				: `r = ⌊n/q⌋ + 1 với n = ${N}: giá trị d cuối của mỗi khối không còn thương q, và tổng thành ${w.total} thay vì ${right[right.length - 1].total}`,
	};
}

/** GCD convolution of the Library Checker sample, step by step (zeta, product, Mobius). */
export function gcdTable(lang: Lang): DpTableState {
	const { A, B, C, c } = gcdConvolution(GCD_A, GCD_B);
	const marks: Record<string, Mark> = {};
	for (let i = 0; i < GCD_A.length; i++) {
		marks[`2,${i}`] = 'visited';
		marks[`3,${i}`] = 'visited';
		marks[`4,${i}`] = 'active';
		marks[`5,${i}`] = 'done';
	}
	return {
		cells: [GCD_A, GCD_B, A, B, C, c],
		rowHeaders: ['a', 'b', 'A = ζa', 'B = ζb', 'C = A·B', 'c = μC'],
		colHeaders: GCD_A.map((_, i) => String(i + 1)),
		corner: 'k',
		marks,
		title:
			lang === 'en'
				? 'GCD convolution of a = 1..6 and b = 6..1: sum over the multiples, multiply pointwise, invert'
				: 'Tích chập gcd của a = 1..6 và b = 6..1: cộng theo bội, nhân từng vị trí, rồi nghịch đảo',
	};
}

/** Numbers of the page. */
export function numbers() {
	const bs = blocks(N);
	return {
		blocks: bs,
		blockCount: bs.length,
		answer: bs[bs.length - 1].total,
		quotients: quotientValues(N),
		wrong: wrongBlocks(N),
		gcd: gcdConvolution(GCD_A, GCD_B),
		steps: exampleSteps().length,
	};
}

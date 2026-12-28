/**
 * Static figures and numbers of the sqrt decomposition page (EN and VI), computed from sqrt-decomposition.ts
 * so every number printed on the page comes from code (asserted in figures.test.ts).
 */
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';
import { collect } from '../kit/types';
import type { ApFrame } from '../engines/array-pointers/types';
import { EXAMPLE_A, EXAMPLE_OPS, SqrtModel, bruteRun, frameOf, sqrtRun, type Op } from './sqrt-decomposition';

const T = {
	en: { brute: 'plain array (brute force)', wrong: 'differs from the plain array', blocks: 'Blocks of B = 3 over n = 10 cells' },
	vi: { brute: 'mảng thông thường (vét cạn)', wrong: 'khác với mảng thông thường', blocks: 'Các khối B = 3 trên n = 10 ô' },
} satisfies Record<Lang, Record<string, string>>;

/** Step indices of the example run used as static figures, and the answers of its two sum operations. */
export function workedSteps() {
	const steps = collect(sqrtRun({ a: EXAMPLE_A, B: 0, ops: EXAMPLE_OPS }, 'en'));
	const opStarts = steps.map((s, i) => (s.msg.startsWith('op') ? i : -1)).filter((i) => i >= 0);
	const after = (k: number, msg: string) => steps.findIndex((s, i) => i > opStarts[k] && s.msg === msg);
	const brute = bruteRun(EXAMPLE_A, EXAMPLE_OPS);
	const m = new SqrtModel(EXAMPLE_A);
	const answers = EXAMPLE_OPS.map((o) => m.apply(o)).filter((v) => v !== undefined);
	return {
		steps: steps.length,
		opStarts,
		/** op 1 (sum 1 7): the whole-block step. */
		sum1Whole: after(0, 'wholeSum'),
		sum1Result: after(0, 'result'),
		/** op 2 (add 1 7 2): the whole-block step (b1 gets the tag +2). */
		addWhole: after(1, 'wholeAdd'),
		/** op 3 (set 4 9 1): push of b1, then the whole-block step on b2. */
		setPush: after(2, 'push'),
		setWhole: after(2, 'wholeSet'),
		/** op 4 (add 1 9 3): b2 now has a set tag and an add tag. */
		add2Whole: after(3, 'wholeAdd'),
		/** op 5 (sum 0 7): b2 is read through its tags, then the result. */
		sum2SetPart: after(4, 'partSum.set'),
		sum2Result: after(4, 'result'),
		answers,
		bruteSums: brute.sums,
		finalValues: m.values(),
		bruteValues: brute.values,
		model: m,
	};
}

/** The block layout of the example before any operation (B = floor(sqrt(10)) = 3, last block ragged). */
export function layout() {
	const m = new SqrtModel(EXAMPLE_A);
	return { B: m.B, nb: m.nb, sums: [...m.sum], blocks: Array.from({ length: m.nb }, (_, b) => [m.lo(b), m.hi(b)]) };
}

/** The cost of one operation as a function of B at n = 2e5: the balance table of the page. */
export function balance(n = 200000, Bs = [50, 200, 316, 447, 1000, 5000]) {
	const rows = Bs.map((B) => {
		const nb = Math.ceil(n / B);
		return { B, blocks: nb, query: 2 * B + nb, update: 4 * B + nb };
	});
	// c * B + n / B is smallest at B = sqrt(n / c) (AM-GM), where it equals 2 * sqrt(c * n)
	const best = (c: number) => {
		const B = Math.round(Math.sqrt(n / c));
		return { B, cost: c * B + Math.ceil(n / B), bound: Math.ceil(2 * Math.sqrt(c * n)) };
	};
	const bq = best(2);
	const bu = best(4);
	const r1 = (x: number) => Math.round(x * 10) / 10;
	const ratios = rows.map((r) => [r.B, r1(r.query / bq.cost), r1(r.update / bu.cost)]);
	return { n, rows, bestQuery: bq, bestUpdate: bu, sqrtN: Math.floor(Math.sqrt(n)), ratios };
}

/** How Far It Scales: CSES 1735 at n = q = 2e5. */
export function scaling() {
	const n = 200000;
	const q = 200000;
	const B = Math.floor(Math.sqrt(n));
	const nb = Math.ceil(n / B);
	const query = 2 * B + nb;
	const update = 4 * B + nb;
	const cellBytes = 8 * n;
	const blockBytes = (3 * 8 + 1) * nb;
	return {
		B,
		nb,
		query,
		update,
		total: q * update,
		brute: n * q,
		cellBytes,
		blockBytes,
		bytes: cellBytes + blockBytes,
		withInput: 2 * cellBytes + blockBytes,
		maxSum: n * (1e6 + q * 1e6),
		// lazy segment tree: about 4 nodes per level, ceil(log2 n) = 18 levels
		segVisits: q * 4 * Math.ceil(Math.log2(n)),
		// rebuild every K operations (CSES 1648 with prefix sums): q * (n / K + K), minimized at K = sqrt(n)
		rebuildK: B,
		rebuildCost: q * (Math.ceil(n / B) + B),
		// heavy / light by degree: m edges, threshold sqrt(m)
		m: 200000,
		heavyThreshold: Math.floor(Math.sqrt(200000)),
		heavyMax: Math.floor((2 * 200000) / Math.floor(Math.sqrt(200000))),
	};
}

/** Counterexample: a whole-block set that forgets to clear the add tag. */
export const BUG_OPS: Op[] = [
	{ type: 'add', l: 0, r: 9, x: 2 },
	{ type: 'set', l: 0, r: 9, x: 1 },
	{ type: 'sum', l: 4, r: 4, x: 0 },
	{ type: 'sum', l: 0, r: 9, x: 0 },
];

export function counterexample(lang: Lang) {
	const m = new SqrtModel(EXAMPLE_A, 0, 'keepAdd');
	const got = BUG_OPS.map((o) => m.apply(o)).filter((v) => v !== undefined) as number[];
	const brute = bruteRun(EXAMPLE_A, BUG_OPS);
	const values = m.values();
	const wrong = values.map((v, i) => (v !== brute.values[i] ? i : -1)).filter((i) => i >= 0);
	const base = frameOf(m, lang, {});
	const marks: Record<number, Mark | undefined> = {};
	for (const i of wrong) marks[i] = 'bad';
	const frame: ApFrame = {
		...base,
		rows: [base.rows[0], { ...base.rows[1], marks }, { title: T[lang].brute, values: brute.values }],
		legend: [{ mark: 'bad', label: T[lang].wrong }, ...(base.legend ?? [])],
		stats: [],
	};
	return { frame, got, want: brute.sums, wrong, values };
}

/** Common mistake: a range inside one block run through both partial loops (counted twice). */
export function doubleCount() {
	const m = new SqrtModel(EXAMPLE_A);
	const l = 4;
	const r = 5;
	const right = m.apply({ type: 'sum', l, r, x: 0 })!;
	// buggy: part(bl, l, hi(bl)) and part(br, lo(br), r) with bl == br (inclusive parts)
	const b = m.block(l);
	const wrong = m.partSum(b, l, m.hi(b)) + m.partSum(b, m.lo(b), r);
	return { l, r, right, wrong };
}

/** Guided exercise answers. */
export function exercise() {
	const m1 = new SqrtModel(EXAMPLE_A);
	const one = m1.apply({ type: 'sum', l: 2, r: 9, x: 0 })!;
	const m2 = new SqrtModel(EXAMPLE_A, 1);
	const B1 = collect(sqrtRun({ a: EXAMPLE_A, B: 1, ops: [{ type: 'sum', l: 0, r: 9, x: 0 }] }, 'en')).at(-2)!;
	const Bn = collect(sqrtRun({ a: EXAMPLE_A, B: 10, ops: [{ type: 'sum', l: 0, r: 9, x: 0 }] }, 'en')).at(-2)!;
	const B3 = collect(sqrtRun({ a: EXAMPLE_A, B: 3, ops: [{ type: 'sum', l: 0, r: 9, x: 0 }] }, 'en')).at(-2)!;
	const m3 = new SqrtModel(EXAMPLE_A);
	m3.apply({ type: 'set', l: 0, r: 9, x: 4 });
	m3.apply({ type: 'add', l: 0, r: 9, x: 1 });
	const tags = [0, 1, 2, 3].map((b) => ({ isSet: m3.isSet[b], setv: m3.setv[b], add: m3.add[b], sum: m3.sum[b] }));
	return {
		one,
		nbB1: m2.nb,
		readB1: B1.args!.touched as number,
		blocksB1: B1.args!.nw as number,
		readBn: Bn.args!.touched as number,
		blocksBn: Bn.args!.nw as number,
		readB3: B3.args!.touched as number,
		blocksB3: B3.args!.nw as number,
		tags,
		cell5: m3.value(5),
	};
}

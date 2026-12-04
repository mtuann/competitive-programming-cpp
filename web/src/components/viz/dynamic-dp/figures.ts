/**
 * Static figures and printed numbers of the Dynamic DP page (EN and VI import the same functions).
 * The step figures are steps of ddpSteps (ddp.ts) on EXAMPLE, drawn with DdpFrame; the counterexample
 * (the chain 3–6 multiplied bottom-up) is a Matrix figure built here. ddp.test.ts asserts every number
 * the page prints.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang } from '../kit/types';
import { bruteAnswer, DdpModel, ddpSteps, EXAMPLE, fmt, mul, type M2 } from './ddp';

/** Indices (into the steps of EXAMPLE) of the figures of the worked example. */
export function stepIndex() {
	const S = collect(ddpSteps(EXAMPLE, 'en'));
	const at = (msg: string, v?: number, from = 0) => S.findIndex((s, i) => i >= from && s.msg === msg && (v === undefined || s.vars?.v === v || s.vars?.h === v));
	const set1 = at('set', 5);
	const set2 = at('set', 6);
	return {
		total: S.length,
		hld: at('hld'),
		dp2: at('dp.h', 2),
		dp3: at('dp.hlight', 3),
		build: at('build'),
		set1,
		chain5: at('chain', 5, set1),
		patch2: at('patch', 2, set1),
		root1: at('chain', 1, set1),
		answer1: at('answer', undefined, set1),
		chain3: at('chain', 3, set2),
		answer2: at('answer', undefined, set2),
	};
}

/** Every number of the worked example printed on the page. */
export function exampleNumbers() {
	const m = new DdpModel(EXAMPLE.parent, EXAMPLE.w);
	const M = (v: number) => m.leaf(v);
	const after1 = EXAMPLE.w.slice();
	after1[5] = 1;
	const after2 = after1.slice();
	after2[6] = 1;
	return {
		heavy: [m.heavy[1], m.heavy[2], m.heavy[3]],
		chains: [m.chainOf(1), m.chainOf(3), m.chainOf(5)],
		pos: m.pos.slice(1),
		g: [1, 2, 3, 4, 5, 6].map((v) => [m.g0[v], m.g1[v]]),
		f: [1, 2, 3, 4, 5, 6].map((v) => [m.f0[v], m.f1[v]]),
		M1: M(1),
		M2: M(2),
		M4: M(4),
		root: m.chain(1),
		answer: m.answer(),
		answers: [bruteAnswer(EXAMPLE.parent, after1), bruteAnswer(EXAMPLE.parent, after2)],
	};
}

/** Counterexample: the chain 3–6 of the example multiplied top-down (right) and bottom-up (wrong). */
export function orderNumbers() {
	const m = new DdpModel(EXAMPLE.parent, EXAMPLE.w);
	const right = mul(m.leaf(3), m.leaf(6));
	const wrong = mul(m.leaf(6), m.leaf(3));
	const read = (p: M2): [number, number] => [Math.max(p[0][0], p[0][1]), Math.max(p[1][0], p[1][1])];
	// the whole answer when every chain product is taken in reverse order
	const rev = (h: number): [number, number] => {
		const vs = m.chainOf(h).reverse();
		const leaf = (v: number): M2 => {
			let g0 = 0;
			let g1 = m.w[v];
			for (let c = 1; c <= m.n; c++)
				if (m.parent[c] === v && m.heavy[v] !== c) {
					const [a, b] = rev(c);
					g0 += Math.max(a, b);
					g1 += a;
				}
			return [
				[g0, g0],
				[g1, Number.NEGATIVE_INFINITY],
			];
		};
		return read(vs.map(leaf).reduce((a, b) => mul(a, b)));
	};
	const rootWrong = read([4, 2, 1].map((v) => m.leaf(v)).reduce((a, b) => mul(a, b)));
	return { rootWrong, M3: m.leaf(3), M6: m.leaf(6), right, wrong, fRight: read(right), fWrong: read(wrong), answerRight: m.answer(), answerWrong: Math.max(...rev(1)) };
}

const CX = {
	en: {
		right: 'M_3 · M_6 (top first, right)',
		wrong: 'M_6 · M_3 (bottom first, wrong)',
		caption:
			'The chain 3–6 of the worked example. Top-first gives f(3) = (7, 5): without 3 the best is {6} = 7, with 3 it is 5. Bottom-first gives (5, 7), which claims a set of weight 7 that uses vertex 3 — impossible. Vertex 1 reads f0(3), so the answer becomes 18 instead of 20.',
		read: 'f(3) read from the product',
		bad: 'wrong value passed to vertex 1',
	},
	vi: {
		right: 'M_3 · M_6 (đỉnh trên trước, đúng)',
		wrong: 'M_6 · M_3 (đỉnh dưới trước, sai)',
		caption:
			'Chuỗi 3–6 của ví dụ minh họa. Nhân từ trên xuống cho f(3) = (7, 5): không chọn 3 thì tốt nhất là {6} = 7, chọn 3 thì được 5. Nhân từ dưới lên cho (5, 7), tức là khẳng định có một tập trọng số 7 chứa đỉnh 3 — điều không thể. Đỉnh 1 đọc f0(3), nên đáp án thành 18 thay vì 20.',
		read: 'f(3) đọc từ tích',
		bad: 'giá trị sai truyền lên đỉnh 1',
	},
} satisfies Record<Lang, Record<string, string>>;

export function counterexample(lang: Lang) {
	const t = CX[lang];
	const o = orderNumbers();
	const rows = (p: M2, f: [number, number]) => [
		[fmt(p[0][0]), fmt(p[0][1]), String(f[0])],
		[fmt(p[1][0]), fmt(p[1][1]), String(f[1])],
	];
	const marksR: Record<string, Mark> = { '0,2': 'done', '1,2': 'done' };
	const marksW: Record<string, Mark> = { '0,2': 'bad', '1,2': 'bad' };
	return {
		right: { rows: rows(o.right, o.fRight), title: t.right, marks: marksR },
		wrong: { rows: rows(o.wrong, o.fWrong), title: t.wrong, marks: marksW },
		colHeaders: ['·0', '·1', 'f'],
		rowHeaders: ['f0', 'f1'],
		caption: t.caption,
		legend: [
			{ mark: 'done' as Mark, label: t.read },
			{ mark: 'bad' as Mark, label: t.bad },
		],
	};
}

/**
 * Figures and printed numbers of the Online Algorithms page (EN and VI import the same functions).
 * The paging step figures are steps of pagingSteps (paging.ts, the rules of templates/advanced/paging.cpp);
 * the ski-rental overview and the weighted counterexample are built here. figures.test.ts asserts every number.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang } from '../kit/types';
import type { DpTableState } from '../engines/dp-table/dp-table';
import { EXAMPLE, messages, pagingSteps, simulate, type Policy } from './paging';

export { messages as pagingMessages, EXAMPLE };

/* ------------------------------------------------------------------ ski rental (overview) */

export const SKI_B = 5;
export const SKI_D = 8;

/** Threshold rule "rent on days 1..B-1, buy on day B" for a season of d days. */
export const skiOnline = (B: number, d: number) => (d < B ? d : 2 * B - 1);
export const skiOpt = (B: number, d: number) => Math.min(d, B);
const fmt = (x: number) => (Number.isInteger(x) ? String(x) : x.toFixed(2).replace(/0$/, ''));

const T = {
	en: {
		rows: ['rent', 'buy', 'OPT', 'ALG', 'ratio'],
		corner: 'd',
		opt: 'offline optimum: the cheaper of the two, chosen knowing d',
		alg: 'the threshold rule: buys on day 5',
		bad: 'the worst ratio, 9/5',
		caption:
			'Rows: always rent (d), buy on day 1 (5), OPT = the cheaper of the two, ALG = the threshold rule, and ALG / OPT. Ski rental with rent 1 per day and buy price B = 5. The offline optimum knows the season length d and pays min(d, 5). The online threshold rule rents for 4 days and buys on day 5 if that day comes: it pays d while d < 5 and 4 + 5 = 9 afterwards, so its ratio is 1 up to d = 4 and 9/5 = 1.8 from d = 5 on.',
		cxCaption:
			'Codeforces 802A3, sample 4 (k = 2, prices: book 1 costs 1, book 2 costs 10, book 3 costs 1). On day 3 Belady evicts book 2 because book 1 returns sooner, and pays 10 again on day 7: 22 in total. Evicting the cheap book 1 and buying it back for 1 costs 13.',
		cxBelady: 'Belady: evict the furthest (book 2)',
		cxOpt: 'optimum: evict the cheap book 1',
		cxRows: ['request', 'Belady pays', 'optimum pays'],
	},
	vi: {
		rows: ['thuê', 'mua', 'OPT', 'ALG', 'tỉ số'],
		corner: 'd',
		opt: 'tối ưu offline: phương án rẻ hơn trong hai, chọn khi đã biết d',
		alg: 'quy tắc ngưỡng: mua vào ngày 5',
		bad: 'tỉ số tệ nhất, 9/5',
		caption:
			'Các hàng: luôn thuê (d), mua ngay ngày 1 (5), OPT = phương án rẻ hơn trong hai, ALG = quy tắc ngưỡng, và ALG / OPT. Thuê ván trượt với giá thuê 1 mỗi ngày và giá mua B = 5. Tối ưu offline biết trước số ngày d và trả min(d, 5). Quy tắc ngưỡng online thuê 4 ngày và mua vào ngày 5 nếu ngày đó tới: nó trả d khi d < 5 và 4 + 5 = 9 sau đó, nên tỉ số là 1 tới d = 4 và 9/5 = 1.8 từ d = 5 trở đi.',
		cxCaption:
			'Codeforces 802A3, test mẫu 4 (k = 2, giá: sách 1 giá 1, sách 2 giá 10, sách 3 giá 1). Ngày 3 Belady loại sách 2 vì sách 1 quay lại sớm hơn, rồi lại trả 10 vào ngày 7: tổng 22. Loại sách rẻ 1 rồi mua lại với giá 1 chỉ tốn 13.',
		cxBelady: 'Belady: loại sách xa nhất (sách 2)',
		cxOpt: 'tối ưu: loại sách rẻ 1',
		cxRows: ['yêu cầu', 'Belady trả', 'tối ưu trả'],
	},
} satisfies Record<Lang, Record<string, string | string[]>>;

export function skiOverview(lang: Lang) {
	const t = T[lang];
	const ds = Array.from({ length: SKI_D }, (_, i) => i + 1);
	const cells = [
		ds.map((d) => d),
		ds.map(() => SKI_B),
		ds.map((d) => skiOpt(SKI_B, d)),
		ds.map((d) => skiOnline(SKI_B, d)),
		ds.map((d) => fmt(skiOnline(SKI_B, d) / skiOpt(SKI_B, d))),
	];
	const marks: Record<string, Mark> = {};
	ds.forEach((d, c) => {
		marks[`2,${c}`] = 'done';
		if (d >= SKI_B) marks[`4,${c}`] = 'bad';
	});
	marks[`3,${SKI_B - 1}`] = 'active';
	const state: DpTableState = { cells, rowHeaders: t.rows, colHeaders: ds, corner: t.corner };
	return {
		state: { ...state, marks },
		legend: [
			{ mark: 'done' as Mark, label: t.opt },
			{ mark: 'active' as Mark, label: t.alg },
			{ mark: 'bad' as Mark, label: t.bad },
		],
		caption: t.caption,
	};
}

/* ------------------------------------------------------------------ paging worked example */

/** Legend of every paging table (the player and the step figures). */
export const pagingLegend = (lang: Lang) =>
	lang === 'en'
		? [
				{ mark: 'bad' as Mark, label: 'request is a fault' },
				{ mark: 'done' as Mark, label: 'hit' },
				{ mark: 'active' as Mark, label: 'slot of the loaded page' },
				{ mark: 'muted' as Mark, label: 'evicted page' },
			]
		: [
				{ mark: 'bad' as Mark, label: 'yêu cầu gây lỗi trang' },
				{ mark: 'done' as Mark, label: 'trúng' },
				{ mark: 'active' as Mark, label: 'ô của trang vừa nạp' },
				{ mark: 'muted' as Mark, label: 'trang bị loại' },
			];

export const exampleSteps = (policy: Policy, lang: Lang) => collect(pagingSteps(EXAMPLE.req, EXAMPLE.k, policy, lang));

/** Step indices of the worked example (step i + 1 shows the cache after request t = i + 1). */
export function workedSteps() {
	const s = exampleSteps('belady', 'en');
	const firstEvict = s.findIndex((x) => x.msg === 'evictBelady');
	const evicts = s.map((x, i) => (x.msg === 'evictBelady' ? i : -1)).filter((i) => i >= 0);
	return { firstEvict, secondEvict: evicts[1], last: s.length - 1, total: s.length };
}

export function workedNumbers() {
	const f = (p: Policy, k = EXAMPLE.k) => simulate(EXAMPLE.req, k, p).faults;
	return {
		belady: f('belady'),
		lru: f('lru'),
		fifo: f('fifo'),
		belady4: f('belady', 4),
		lru4: f('lru', 4),
		fifo4: f('fifo', 4),
		evicted: simulate(EXAMPLE.req, EXAMPLE.k, 'belady').rows.map((r) => r.evicted),
	};
}

/* ------------------------------------------------------------------ weighted counterexample (802A3 sample 4) */

export const CX = { req: [1, 2, 3, 1, 1, 1, 2], k: 2, price: { 1: 1, 2: 10, 3: 1 } as Record<number, number> };

/** Exact weighted optimum by a DP over cache contents (pages are small ids). */
export function weightedOpt(req: number[], k: number, price: Record<number, number>): number {
	const pages = [...new Set(req)];
	const idx = new Map(pages.map((p, i) => [p, i]));
	let dp = new Map<number, number>([[0, 0]]);
	for (const p of req) {
		const b = 1 << idx.get(p)!;
		const nd = new Map<number, number>();
		for (const [s, c] of dp) {
			const cost = c + (s & b ? 0 : price[p]);
			const full = s | b;
			for (let t = full; ; t = (t - 1) & full) {
				let pc = 0;
				for (let x = t; x; x &= x - 1) pc++;
				if (t & b && pc <= k && (nd.get(t) ?? Infinity) > cost) nd.set(t, cost);
				if (t === 0) break;
			}
		}
		dp = nd;
	}
	return Math.min(...dp.values());
}

/** What Belady pays per day, and what the optimum (evict book 1 on day 3) pays per day. */
export function counterexample(lang: Lang) {
	const t = T[lang];
	const { rows } = simulate(CX.req, CX.k, 'belady');
	const bel = rows.map((r) => (r.hit ? 0 : CX.price[r.page]));
	// the optimal schedule: same as Belady except that book 1 is evicted on day 3 and bought back on day 4
	const opt = [1, 10, 1, 1, 0, 0, 0];
	const sum = (v: number[]) => v.reduce((a, b) => a + b, 0);
	const marks: Record<string, Mark> = {};
	bel.forEach((x, c) => x === 10 && c > 1 && (marks[`1,${c}`] = 'bad'));
	marks['2,3'] = 'done'; // the cheap re-buy of book 1 on day 4
	const state: DpTableState = {
		cells: [
			[...CX.req, 'Σ'],
			[...bel, sum(bel)],
			[...opt, sum(opt)],
		],
		rowHeaders: t.cxRows,
		colHeaders: [...CX.req.map((_, i) => `t=${i + 1}`), ''],
		marks,
	};
	return {
		state,
		legend: [
			{ mark: 'bad' as Mark, label: t.cxBelady },
			{ mark: 'done' as Mark, label: t.cxOpt },
		],
		caption: t.cxCaption,
		belady: sum(bel),
		optSchedule: sum(opt),
		opt: weightedOpt(CX.req, CX.k, CX.price),
	};
}

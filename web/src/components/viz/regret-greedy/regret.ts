/**
 * Model of the "greedy with regret" section of Heaps And Ordered Sets: `min_nonadjacent` of
 * templates/data-structures/regret-nonadjacent.cpp on the array-pointers engine. The original items stay in one row
 * (chosen ones green); the second row shows every live node of the linked list at the middle of the span of items it
 * stands for, with a bracket over that span; the heap is a chip panel. Also the plain numbers of the section.
 */
import template from '../../../../../templates/data-structures/regret-nonadjacent.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineTable, parseIntList, randInt, type EngineDemo } from '../kit/stepper/demo';
import { apErrors } from '../engines/array-pointers/labels';
import type { ApFrame } from '../engines/array-pointers/types';

export const CODE = extractBlock(template, 'vector<long long> min_nonadjacent');
export const L = lineTable(CODE, {
	init: 'val[i] = a[i - 1], pq.push',
	skip: 'while (dead[pq.top().second]',
	take: 'total += v;',
	regret: 'val[x] = (val[l] == INF',
	ret: 'return best;',
});

const INF = Number.POSITIVE_INFINITY;

export interface RegretEvent {
	k: number;
	/** node taken, its value, its span [lo, hi] in item positions (0-based) */
	x: number;
	v: number;
	lo: number;
	hi: number;
	total: number;
	/** stale heap entries skipped before the pop */
	skipped: number;
	/** value of the merged node (INF at an end) and its new span */
	nv: number;
	nlo: number;
	nhi: number;
	chosen: boolean[];
	/** live nodes after the merge: node -> [value, lo, hi] */
	live: [number, number, number, number][];
	heap: [number, number][];
}

/** The template line by line (min-heap of (value, node), lazy deletion, sentinels 0 and m + 1). */
export function regretRun(a: number[]): { best: number[]; events: RegretEvent[]; initialHeap: [number, number][] } {
	const m = a.length;
	const val = Array<number>(m + 2).fill(INF);
	const Lk = Array.from({ length: m + 2 }, (_, i) => i - 1);
	const Rk = Array.from({ length: m + 2 }, (_, i) => i + 1);
	const dead = Array<boolean>(m + 2).fill(false);
	const lo = Array.from({ length: m + 2 }, (_, i) => i - 1);
	const hi = Array.from({ length: m + 2 }, (_, i) => i - 1);
	let pq: [number, number][] = [];
	const cmp = (p: [number, number], q: [number, number]) => p[0] - q[0] || p[1] - q[1];
	for (let i = 1; i <= m; i++) (val[i] = a[i - 1]), pq.push([val[i], i]);
	const chosen = a.map(() => false);
	const initialHeap = [...pq].sort(cmp);
	const events: RegretEvent[] = [];
	const best: number[] = [];
	let total = 0;
	for (let k = 1; k <= Math.floor((m + 1) / 2); k++) {
		pq.sort(cmp);
		let skipped = 0;
		while (dead[pq[0][1]] || pq[0][0] !== val[pq[0][1]]) pq.shift(), skipped++;
		const [v, x] = pq.shift()!;
		total += v;
		best.push(total);
		const tlo = lo[x], thi = hi[x];
		for (let p = tlo; p <= thi; p++) chosen[p] = !chosen[p];
		const l = Lk[x], r = Rk[x];
		val[x] = val[l] === INF || val[r] === INF ? INF : val[l] + val[r] - v;
		if (l >= 1) (dead[l] = true), (Lk[x] = Lk[l]), (Rk[Lk[x]] = x), (lo[x] = lo[l]);
		if (r <= m) (dead[r] = true), (Rk[x] = Rk[r]), (Lk[Rk[x]] = x), (hi[x] = hi[r]);
		if (val[x] !== INF) pq.push([val[x], x]);
		const live: [number, number, number, number][] = [];
		for (let i = 1; i <= m; i++) if (!dead[i]) live.push([i, val[i], lo[i], hi[i]]);
		const heap = pq.filter(([w, i]) => !dead[i] && w === val[i]).sort(cmp);
		events.push({ k, x, v, lo: tlo, hi: thi, total, skipped, nv: val[x], nlo: lo[x], nhi: hi[x], chosen: [...chosen], live, heap });
		pq = [...pq];
	}
	return { best, events, initialHeap };
}

/** O(m^2) DP for the minimum sum of exactly k non-adjacent items (the tests' brute force). */
export function bruteNonadjacent(a: number[]): number[] {
	const m = a.length;
	const K = Math.floor((m + 1) / 2);
	const dp = Array.from({ length: m + 1 }, () => Array<number>(K + 1).fill(INF));
	dp[0][0] = 0;
	for (let i = 1; i <= m; i++)
		for (let k = 0; k <= K; k++) {
			dp[i][k] = dp[i - 1][k];
			if (k) {
				const prev = i >= 2 ? dp[i - 2][k - 1] : k === 1 ? 0 : INF;
				dp[i][k] = Math.min(dp[i][k], prev + a[i - 1]);
			}
		}
	return Array.from({ length: K }, (_, k) => dp[m][k + 1]);
}

const show = (v: number) => (v === INF ? '∞' : v);

const text = {
	en: { items: 'items (gaps), green = chosen', list: 'linked list: one node per bracket', heap: 'min-heap (value #node)', k: 'k', total: 'total', taken: 'node taken now', merged: 'merged into the regret node', chosen: 'chosen item', node: 'live node' },
	vi: { items: 'phần tử (khoảng cách), xanh lá = được chọn', list: 'danh sách liên kết: mỗi ngoặc một nút', heap: 'min-heap (giá trị #nút)', k: 'k', total: 'tổng', taken: 'nút vừa lấy', merged: 'gộp thành nút hối tiếc', chosen: 'phần tử được chọn', node: 'nút còn sống' },
} satisfies Record<Lang, Record<string, string>>;

export function* regretSteps(a: number[], lang: Lang): Generator<Step<ApFrame>> {
	const t = text[lang];
	const run = regretRun(a);
	const m = a.length;
	const listRow = (live: [number, number, number, number][], marks: Record<number, Mark | undefined>, takenSpan?: [number, number]) => {
		const values: (string | number)[] = a.map(() => '');
		const brackets = live
			.filter(([, , lo, hi]) => hi > lo)
			.map(([, v, lo, hi]) => ({ from: lo, to: hi, label: String(show(v)), mark: 'range' as Mark }));
		for (const [, v, lo, hi] of live) values[(lo + hi) >> 1] = show(v);
		if (takenSpan) brackets.push({ from: takenSpan[0], to: takenSpan[1], label: '', mark: 'active' });
		return { title: t.list, values, marks, brackets };
	};
	const itemsRow = (chosen: boolean[], extra: Record<number, Mark | undefined> = {}) => ({
		title: t.items,
		values: [...a],
		marks: { ...Object.fromEntries(chosen.map((c, i) => [i, c ? ('done' as Mark) : undefined])), ...extra },
	});
	const chips = (heap: [number, number][]) => heap.map(([v, i]) => ({ text: String(v), sub: `#${i}`, mark: 'candidate' as Mark }));
	const legend = [
		{ mark: 'active' as Mark, label: t.taken },
		{ mark: 'range' as Mark, label: t.merged },
		{ mark: 'done' as Mark, label: t.chosen },
		{ mark: 'candidate' as Mark, label: t.node },
	];
	const initLive: [number, number, number, number][] = a.map((v, i) => [i + 1, v, i, i]);
	yield {
		state: { rows: [itemsRow(a.map(() => false)), listRow(initLive, {})], panels: [{ title: t.heap, items: chips(run.initialHeap), empty: '∅' }], stats: [{ label: t.k, value: 0 }, { label: t.total, value: 0 }], legend },
		line: L.init,
		msg: 'init',
		vars: { m, K: Math.floor((m + 1) / 2) },
		args: { m, K: Math.floor((m + 1) / 2) },
	};
	let prevLive = initLive;
	let prevChosen = a.map(() => false);
	for (const e of run.events) {
		const c = (e.lo + e.hi) >> 1;
		yield {
			state: {
				rows: [itemsRow(e.chosen), listRow(prevLive, { [c]: 'active' }, e.hi > e.lo ? [e.lo, e.hi] : undefined)],
				panels: [{ title: t.heap, items: chips([...e.heap.filter(([, i]) => i !== e.x)]), empty: '∅' }],
				stats: [{ label: t.k, value: e.k }, { label: t.total, value: e.total, mark: 'done' }],
				legend,
			},
			line: L.take,
			msg: e.hi > e.lo ? 'takeRegret' : 'take',
			vars: { k: e.k, v: e.v, x: e.x, total: e.total },
			args: { k: e.k, v: e.v, total: e.total, skip: e.skipped ? (lang === 'en' ? ` (${e.skipped} stale heap entr${e.skipped > 1 ? 'ies' : 'y'} skipped first)` : ` (bỏ qua ${e.skipped} mục cũ trong heap trước)`) : '' },
		};
		const nc = (e.nlo + e.nhi) >> 1;
		const marks: Record<number, Mark | undefined> = { [nc]: e.nv === INF ? 'muted' : 'range' };
		yield {
			state: {
				rows: [itemsRow(e.chosen), listRow(e.live, marks)],
				panels: [{ title: t.heap, items: chips(e.heap), empty: '∅' }],
				stats: [{ label: t.k, value: e.k }, { label: t.total, value: e.total, mark: 'done' }],
				legend,
			},
			line: L.regret,
			msg: e.nv === INF ? 'mergeEnd' : 'merge',
			vars: { k: e.k, 'val[x]': show(e.nv) },
			args: { nv: show(e.nv), lo: e.nlo, hi: e.nhi },
		};
		prevLive = e.live;
		prevChosen = e.chosen;
	}
	void prevChosen;
	yield {
		state: { rows: [itemsRow(prevChosen), listRow(prevLive, {})], stats: [{ label: t.k, value: run.best.length }, { label: t.total, value: run.best[run.best.length - 1] ?? 0, mark: 'done' }], legend: legend.slice(2, 3) },
		line: L.ret,
		msg: 'done',
		vars: { best: run.best.join(' ') },
		args: { best: run.best.join(' ') },
	};
}

export const messages: Messages = {
	en: {
		init: '{m} items, each its own node; all are in the min-heap. We can take up to {K} non-adjacent items.',
		take: 'k = {k}: pop the smallest node, value {v}{skip}. Take it: total = {total}.',
		takeRegret: 'k = {k}: pop the smallest node, value {v}: a REGRET node{skip}. Taking it gives back the items it took and takes their neighbours instead: total = {total}.',
		merge: 'Replace the taken node and its two neighbours by one node of value left + right − taken = {nv} (items {lo}..{hi}); push it.',
		mergeEnd: 'The taken node touched an end of the line: the merged node (items {lo}..{hi}) gets ∞ and can never be taken back.',
		done: 'Done: the best totals for k = 1, 2, … are {best}. The green items are an optimal choice for the last k.',
	},
	vi: {
		init: '{m} phần tử, mỗi phần tử là một nút; tất cả nằm trong min-heap. Có thể chọn tối đa {K} phần tử không kề nhau.',
		take: 'k = {k}: lấy nút nhỏ nhất, giá trị {v}{skip}. Chọn nó: tổng = {total}.',
		takeRegret: 'k = {k}: lấy nút nhỏ nhất, giá trị {v}: một nút HỐI TIẾC{skip}. Chọn nó nghĩa là trả lại các phần tử nó đã chọn và lấy các hàng xóm thay thế: tổng = {total}.',
		merge: 'Thay nút vừa lấy và hai hàng xóm bằng một nút có giá trị trái + phải − nút lấy = {nv} (phần tử {lo}..{hi}); đẩy vào heap.',
		mergeEnd: 'Nút vừa lấy chạm một đầu của dãy: nút gộp (phần tử {lo}..{hi}) có giá trị ∞ và không bao giờ được lấy lại.',
		done: 'Xong: tổng tốt nhất với k = 1, 2, … là {best}. Các phần tử xanh lá là một lựa chọn tối ưu cho k cuối cùng.',
	},
};

/** The worked example: the gaps of the CSES 3402 sample (sorted 1 2 3 3 4 7 7 9). */
export const SAMPLE_X = [3, 1, 2, 7, 9, 3, 4, 7];
export const gapsOf = (x: number[]) => {
	const s = [...x].sort((p, q) => p - q);
	return s.slice(1).map((v, i) => v - s[i]);
};
export const EXAMPLE = gapsOf(SAMPLE_X);

export const regretDemo: EngineDemo<number[], ApFrame> = {
	id: 'regret',
	code: CODE,
	messages,
	errors: apErrors,
	fields: [{ key: 'a', label: { en: 'Items a (e.g. gaps)', vi: 'Phần tử a (ví dụ các khoảng cách)' }, hint: { en: '1–11 integers in 0..9', vi: '1–11 số nguyên trong 0..9' } }],
	example: EXAMPLE,
	random: (rnd) => Array.from({ length: randInt(rnd, 5, 9) }, () => randInt(rnd, 0, 9)),
	format: (a) => ({ a: a.join(' ') }),
	parse: (raw) => parseIntList(raw.a ?? '', { min: 0, max: 9, maxCount: 11 }),
	run: (a, lang) => regretSteps(a, lang),
};

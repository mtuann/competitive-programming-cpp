/**
 * Static figures and printed numbers of the Parallel Algorithms page (EN and VI import the same functions).
 * Step figures are steps of blellochSteps / jumpSteps (scan.ts), which run the templates' own lines;
 * parallel-algorithms.test.ts asserts every number the page prints.
 */
import { collect, type Lang } from '../kit/types';
import type { Mark } from '../kit/marks';
import type { DpTableState } from '../engines/dp-table/dp-table';
import { SCAN_EXAMPLE, JUMP_ORDER, blellochSteps, jumpSteps, listFromOrder } from './scan';

const T = {
	en: {
		ovCaption:
			'The whole Blelloch scan of 3 1 7 0 4 1 6 3, one row per parallel round: three up-sweep rounds build block totals (25 at the root), the root is reset to 0, and three down-sweep rounds push prefixes back down. 7 rounds (the span) and 14 additions (the work); a left-to-right loop needs 7 additions, but each waits for the previous one.',
		ovUp: 'written by an up-sweep round',
		ovDown: 'written by a down-sweep round',
		ovOut: 'the exclusive scan',
		pp291: 'Codeforces 291D with n = 6 and k = 3: cell "a →c" holds a_v and the cell c that processor v reads in the next step (0-based here; the judge numbers cells from 1). After ceil(log2 5) = 3 steps every a_v = n − 1 − v.',
	},
	vi: {
		ovCaption:
			'Toàn bộ phép quét Blelloch trên 3 1 7 0 4 1 6 3, mỗi hàng là một vòng song song: ba vòng quét lên dựng tổng từng khối (gốc giữ 25), gốc được đặt lại thành 0, rồi ba vòng quét xuống đẩy tiền tố trở xuống. 7 vòng (độ sâu) và 14 phép cộng (công); vòng lặp từ trái sang phải chỉ cần 7 phép cộng nhưng phép sau phải chờ phép trước.',
		ovUp: 'ô được ghi trong một vòng quét lên',
		ovDown: 'ô được ghi trong một vòng quét xuống',
		ovOut: 'tổng tiền tố loại trừ',
		pp291: 'Codeforces 291D với n = 6 và k = 3: ô "a →c" chứa a_v và ô c mà bộ xử lý v đọc ở bước sau (ở đây đánh số từ 0; đề đánh số ô từ 1). Sau ceil(log2 5) = 3 bước mọi a_v = n − 1 − v.',
	},
} satisfies Record<Lang, Record<string, string>>;

export const scanSteps = (lang: Lang = 'en', a: number[] = SCAN_EXAMPLE) => collect(blellochSteps(a, lang));

/** Indices of the worked-example step figures. */
export function scanIndex(S = scanSteps()) {
	const ups = S.map((s, i) => (s.msg === 'up' ? i : -1)).filter((i) => i >= 0);
	const downs = S.map((s, i) => (s.msg === 'down' ? i : -1)).filter((i) => i >= 0);
	return {
		firstUp: ups[0],
		lastUp: ups[ups.length - 1],
		reset: S.findIndex((s) => s.msg === 'reset'),
		firstDown: downs[0],
		lastDown: downs[downs.length - 1],
		done: S.length - 1,
		total: S.length,
	};
}

/** Overview: every row of the finished run, colored by phase. */
export function overview(lang: Lang) {
	const t = T[lang];
	const S = scanSteps(lang);
	const last = S[S.length - 1].state;
	const m = last.cells[0].length;
	const L = Math.log2(m);
	const marks: Record<string, Mark> = {};
	// rows 1..L: up-sweep (the written cell of each block); row L+1: reset; rows L+2..2L+1: down-sweep
	for (let r = 1; r <= L; r++) {
		const s = 2 ** (r - 1);
		for (let i = 0; i < m; i += 2 * s) marks[`${r},${i + 2 * s - 1}`] = 'visited';
	}
	marks[`${L + 1},${m - 1}`] = 'visited';
	for (let r = L + 2; r <= 2 * L + 1; r++) {
		const s = m >> (r - L - 1);
		for (let i = 0; i < m; i += 2 * s) {
			marks[`${r},${i + s - 1}`] = 'candidate';
			marks[`${r},${i + 2 * s - 1}`] = 'candidate';
		}
	}
	for (let i = 0; i < m; i++) marks[`${2 * L + 1},${i}`] = 'done';
	const state: DpTableState = { ...last, marks, arrows: [] };
	return {
		state,
		legend: [
			{ mark: 'visited' as Mark, label: t.ovUp },
			{ mark: 'candidate' as Mark, label: t.ovDown },
			{ mark: 'done' as Mark, label: t.ovOut },
		],
		caption: t.ovCaption,
	};
}

/** Pointer jumping on the page's list 5 -> 2 -> 7 -> 0 -> 3 -> 6 -> 1 -> 4. */
export const jumpFigureSteps = (lang: Lang = 'en') => collect(jumpSteps(listFromOrder(JUMP_ORDER), lang));

/** Codeforces 291D, n = 6, k = 3: the same program on the path 0 -> 1 -> ... -> 5. */
export function cf291(lang: Lang) {
	const n = 6;
	const path = Array.from({ length: n }, (_, v) => Math.min(v + 1, n - 1));
	const S = collect(jumpSteps(path, lang));
	const W = lang === 'vi' ? { start: 'ban đầu', step: 'bước', corner: 'bước \\ v' } : { start: 'start', step: 'step', corner: 'step \\ v' };
	const last = S[S.length - 1].state;
	return { state: { ...last, rowHeaders: last.rowHeaders?.map((_, k) => (k === 0 ? W.start : `${W.step} ${k}`)), corner: W.corner }, caption: T[lang].pp291 };
}

/** Legends of the scan and pointer-jumping figures (the engine's default texts speak about DP). */
const LEG = {
	en: { active: 'written in this round', visited: 'read in this round', muted: 'padding (the identity 0)', done: 'final value', jdone: 'already points at the tail', jactive: 'pointer moved this round' },
	vi: { active: 'được ghi trong vòng này', visited: 'được đọc trong vòng này', muted: 'phần bù (phần tử trung hòa 0)', done: 'giá trị cuối cùng', jdone: 'đã trỏ vào đuôi', jactive: 'con trỏ vừa nhảy trong vòng này' },
} satisfies Record<Lang, Record<string, string>>;

export function scanLegend(lang: Lang, withDone = false, withPad = false) {
	const t = LEG[lang];
	return [
		{ mark: 'active' as Mark, label: t.active },
		{ mark: 'visited' as Mark, label: t.visited },
		...(withPad ? [{ mark: 'muted' as Mark, label: t.muted }] : []),
		...(withDone ? [{ mark: 'done' as Mark, label: t.done }] : []),
	];
}
export function jumpLegend(lang: Lang) {
	const t = LEG[lang];
	return [
		{ mark: 'active' as Mark, label: t.jactive },
		{ mark: 'done' as Mark, label: t.jdone },
	];
}

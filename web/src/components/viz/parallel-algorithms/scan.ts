/**
 * Models and visualizer steps of the Parallel Algorithms page (dp-table engine).
 * - blellochSteps runs blelloch_exclusive_scan of templates/advanced/blelloch-exclusive-scan.cpp ROUND BY ROUND:
 *   one step = one synchronous PRAM round, so the number of steps after the first is the span. Row r of the
 *   table is the array t[] after round r; arrows go from the cells a round reads to the cells it writes.
 * - jumpSteps runs pointer_jumping of templates/advanced/pointer-jumping-list-ranking.cpp round by round
 *   (also the program of Codeforces 291D on the path 0 -> 1 -> ... -> n-1).
 * Pure TypeScript; parallel-algorithms.test.ts checks both against sequential brute forces.
 */
import type { Lang, Messages, Step } from '../kit/types';
import type { Mark } from '../kit/marks';
import template from '../../../../../templates/advanced/blelloch-exclusive-scan.cpp?raw';
import jumpTemplate from '../../../../../templates/advanced/pointer-jumping-list-ranking.cpp?raw';
import { extractBlock, lineFinder } from '../kit/stepper/code';
import type { DpArrow, DpTableState } from '../engines/dp-table/dp-table';

export const SCAN_CODE = extractBlock(template, 'vector<T> blelloch_exclusive_scan(');
export const JUMP_CODE = extractBlock(jumpTemplate, 'pair<vector<long long>, vector<int>> pointer_jumping(');

/** The worked example of the page (also the template's demo). */
export const SCAN_EXAMPLE = [3, 1, 7, 0, 4, 1, 6, 3];

export const pow2ceil = (n: number) => {
	let m = 1;
	while (m < n) m <<= 1;
	return m;
};
export const log2 = (m: number) => Math.round(Math.log2(m));

/* ------------------------------------------------------------------ plain models (with costs) */

export interface Cost {
	work: number;
	span: number;
}

/** blelloch_exclusive_scan with addition; returns the scan, the cost and t[] after every round. */
export function blelloch(a: number[]): { out: number[]; cost: Cost; rounds: number[][] } {
	const n = a.length;
	if (n === 0) return { out: [], cost: { work: 0, span: 0 }, rounds: [] };
	const m = pow2ceil(n);
	const t = Array.from({ length: m }, (_, i) => (i < n ? a[i] : 0));
	const rounds = [t.slice()];
	let work = 0;
	let span = 0;
	for (let s = 1; s < m; s <<= 1, span++) {
		for (let i = 0; i < m; i += 2 * s, work++) t[i + 2 * s - 1] = t[i + s - 1] + t[i + 2 * s - 1];
		rounds.push(t.slice());
	}
	t[m - 1] = 0;
	span++;
	rounds.push(t.slice());
	for (let s = m >> 1; s > 0; s >>= 1, span++) {
		for (let i = 0; i < m; i += 2 * s, work++) {
			const l = i + s - 1;
			const r = i + 2 * s - 1;
			const left = t[l];
			t[l] = t[r];
			t[r] = t[r] + left;
		}
		rounds.push(t.slice());
	}
	return { out: t.slice(0, n), cost: { work, span }, rounds };
}

export function exclusiveBrute(a: number[]): number[] {
	const out: number[] = [];
	let acc = 0;
	for (const x of a) out.push(acc), (acc += x);
	return out;
}

/** hillis_steele_inclusive_scan with addition. */
export function hillisSteele(a: number[]): { out: number[]; cost: Cost } {
	let cur = a.slice();
	let work = 0;
	let span = 0;
	for (let d = 1; d < a.length; d <<= 1, span++) {
		const nxt = cur.map((x, i) => (i >= d ? (work++, cur[i - d] + x) : x));
		cur = nxt;
	}
	return { out: cur, cost: { work, span } };
}

/** pointer_jumping: dist to the root and the root, with the pointers and distances after every round. */
export function pointerJumping(nxt: number[], w: number[]) {
	const n = nxt.length;
	let p = nxt.slice();
	let d = p.map((q, v) => (q === v ? 0 : w[v]));
	const rounds = [{ p: p.slice(), d: d.slice() }];
	let work = 0;
	let span = 0;
	for (let reach = 1; reach < n - 1; reach <<= 1, span++) {
		const d2 = d.map((x, v) => (work++, x + d[p[v]]));
		const p2 = p.map((q) => p[q]);
		p = p2;
		d = d2;
		rounds.push({ p: p.slice(), d: d.slice() });
	}
	return { dist: d, root: p, cost: { work, span }, rounds };
}

export function walkBrute(nxt: number[], w: number[]) {
	return nxt.map((_, v) => {
		let u = v;
		let s = 0;
		while (nxt[u] !== u) (s += w[u]), (u = nxt[u]);
		return { dist: s, root: u };
	});
}

/* ------------------------------------------------------------------ visualizer: Blelloch scan */

export const messages: Messages = {
	en: {
		init: 'a = {a}: n = {n} values, padded with {pad} zero(s) to m = {m} = 2^{L}. One processor per pair of cells; each step below is ONE parallel round.',
		up: 'Up-sweep round {round} (s = {s}): {ops} processor(s) at once, each t[i+2s−1] = t[i+s−1] + t[i+2s−1]: {list}. Every block of {block} cells now stores its total at its last cell.',
		reset: 'Root reset: t[{last}] = {total} is the total of everything; replace it by 0, the (empty) prefix before the whole array.',
		down: 'Down-sweep round {round} (s = {s}): {ops} processor(s) at once. Each left half gets the block\'s prefix, each right half gets prefix + the left half\'s sum: {list}.',
		done: 'Done: t[0..{n1}] = {out} is the exclusive scan. Work {work} additions (2(m − 1)), span {span} rounds (2·log2 m + 1); a sequential loop needs {seq} additions in {seq} dependent steps.',
	},
	vi: {
		init: 'a = {a}: n = {n} giá trị, bù thêm {pad} số 0 cho đủ m = {m} = 2^{L}. Mỗi cặp ô có một bộ xử lý; mỗi bước dưới đây là MỘT vòng song song.',
		up: 'Vòng quét lên {round} (s = {s}): {ops} bộ xử lý chạy cùng lúc, mỗi bộ tính t[i+2s−1] = t[i+s−1] + t[i+2s−1]: {list}. Giờ mỗi khối {block} ô lưu tổng của nó ở ô cuối khối.',
		reset: 'Đặt lại gốc: t[{last}] = {total} là tổng của tất cả; thay nó bằng 0, tức tiền tố (rỗng) đứng trước cả mảng.',
		down: 'Vòng quét xuống {round} (s = {s}): {ops} bộ xử lý chạy cùng lúc. Nửa trái của mỗi khối nhận tiền tố của khối, nửa phải nhận tiền tố + tổng nửa trái: {list}.',
		done: 'Xong: t[0..{n1}] = {out} là tổng tiền tố loại trừ. Công {work} phép cộng (2(m − 1)), độ sâu {span} vòng (2·log2 m + 1); vòng lặp tuần tự cần {seq} phép cộng trong {seq} bước phụ thuộc nhau.',
	},
};

/** Row and corner labels of the tables (the rest of the text is in the message tables). */
export const HEAD = {
	en: { a: 'a', up: 'up', down: 'down', root: 'root ← 0', round: 'round', corner: 'round \\ i', cornerV: 'round \\ v' },
	vi: { a: 'a', up: 'lên', down: 'xuống', root: 'gốc ← 0', round: 'vòng', corner: 'vòng \\ i', cornerV: 'vòng \\ v' },
} satisfies Record<Lang, Record<string, string>>;

export function* blellochSteps(a: number[], lang: Lang = 'en', code = SCAN_CODE): Generator<Step<DpTableState>> {
	const H = HEAD[lang];
	const line = lineFinder(code);
	const Ln = {
		pad: line('vector<T> t(m, id);'),
		up: line('t[i + 2 * s - 1] = op(t[i + s - 1], t[i + 2 * s - 1]);'),
		reset: line('t[m - 1] = id;'),
		down: line('t[r] = op(t[r], left_sum);'),
		done: line('return t;'),
	};
	const n = a.length;
	const m = pow2ceil(n);
	const L = log2(m);
	const t = Array.from({ length: m }, (_, i) => (i < n ? a[i] : 0));
	const rows: number[][] = [t.slice()];
	const headers = [H.a];
	const colHeaders = Array.from({ length: m }, (_, i) => i);
	const padMuted = (r: number, marks: Record<string, Mark>) => {
		for (let i = n; i < m; i++) if (!marks[`${r},${i}`]) marks[`${r},${i}`] = 'muted';
	};
	const state = (marks: Record<string, Mark>, arrows: DpArrow[]): DpTableState => {
		for (let r = 0; r < rows.length; r++) padMuted(r, marks);
		return { cells: rows.map((row) => row.slice()), rowHeaders: headers.slice(), colHeaders, corner: H.corner, marks, arrows };
	};
	let work = 0;
	let span = 0;
	yield { state: state({}, []), line: Ln.pad, msg: 'init', vars: { m, work, span }, args: { a: a.join(' '), n, pad: m - n, L } };

	let round = 0;
	for (let s = 1; s < m; s <<= 1) {
		const prev = rows.length - 1;
		const marks: Record<string, Mark> = {};
		const arrows: DpArrow[] = [];
		const list: string[] = [];
		for (let i = 0; i < m; i += 2 * s) {
			const l = i + s - 1;
			const r = i + 2 * s - 1;
			list.push(`t[${r}] = ${t[l]} + ${t[r]} = ${t[l] + t[r]}`);
			t[r] = t[l] + t[r];
			work++;
			marks[`${prev},${l}`] = 'visited';
			marks[`${prev},${r}`] = 'visited';
			marks[`${prev + 1},${r}`] = 'active';
			arrows.push({ from: [prev, l], to: [prev + 1, r], mark: 'visited' }, { from: [prev, r], to: [prev + 1, r], mark: 'visited' });
		}
		span++;
		round++;
		rows.push(t.slice());
		headers.push(`${H.up} s=${s}`);
		yield { state: state(marks, arrows), line: Ln.up, msg: 'up', vars: { s, work, span }, args: { round, ops: m / (2 * s), list: list.join(', '), block: 2 * s } };
	}

	const total = t[m - 1];
	t[m - 1] = 0;
	span++;
	rows.push(t.slice());
	headers.push(H.root);
	yield {
		state: state({ [`${rows.length - 2},${m - 1}`]: 'visited', [`${rows.length - 1},${m - 1}`]: 'active' }, []),
		line: Ln.reset,
		msg: 'reset',
		vars: { work, span },
		args: { last: m - 1, total },
	};

	round = 0;
	for (let s = m >> 1; s > 0; s >>= 1) {
		const prev = rows.length - 1;
		const marks: Record<string, Mark> = {};
		const arrows: DpArrow[] = [];
		const list: string[] = [];
		for (let i = 0; i < m; i += 2 * s) {
			const l = i + s - 1;
			const r = i + 2 * s - 1;
			const left = t[l];
			list.push(`t[${l}] = ${t[r]}, t[${r}] = ${t[r]} + ${left} = ${t[r] + left}`);
			t[l] = t[r];
			t[r] = t[r] + left;
			work++;
			marks[`${prev},${l}`] = 'visited';
			marks[`${prev},${r}`] = 'visited';
			marks[`${prev + 1},${l}`] = 'active';
			marks[`${prev + 1},${r}`] = 'active';
			arrows.push(
				{ from: [prev, r], to: [prev + 1, l], mark: 'visited' },
				{ from: [prev, r], to: [prev + 1, r], mark: 'visited' },
				{ from: [prev, l], to: [prev + 1, r], mark: 'visited' },
			);
		}
		span++;
		round++;
		rows.push(t.slice());
		headers.push(`${H.down} s=${s}`);
		yield { state: state(marks, arrows), line: Ln.down, msg: 'down', vars: { s, work, span }, args: { round, ops: m / (2 * s), list: list.join('; ') } };
	}

	const last = rows.length - 1;
	const marks: Record<string, Mark> = {};
	for (let i = 0; i < n; i++) marks[`${last},${i}`] = 'done';
	yield {
		state: state(marks, []),
		line: Ln.done,
		msg: 'done',
		vars: { work, span },
		args: { n1: n - 1, out: t.slice(0, n).join(' '), seq: Math.max(n - 1, 0) },
	};
	void L;
}

/* ------------------------------------------------------------------ figures: pointer jumping */

export const jumpMessages: Messages = {
	en: {
		init: 'Round 0: each node knows only its successor; d = 1 (0 at the tail {tail}). Cell "d →p": distance d to the node p it points at.',
		round: 'Round {round}: every node at once sets d = d + d[p] and p = p[p] (old values). Each pointer now reaches {reach} steps ahead or the tail.',
		done: 'After {span} rounds = ceil(log2({n1})) every pointer is the tail and d is the rank. Work {work} = {n} · {span}: more than the {n1} steps of one walk along the list.',
	},
	vi: {
		init: 'Vòng 0: mỗi nút chỉ biết nút kế tiếp; d = 1 (bằng 0 ở đuôi {tail}). Ô "d →p": khoảng cách d tới nút p mà nó đang trỏ.',
		round: 'Vòng {round}: mọi nút cùng lúc gán d = d + d[p] và p = p[p] (dùng giá trị cũ). Giờ mỗi con trỏ với tới {reach} bước phía trước hoặc tới đuôi.',
		done: 'Sau {span} vòng = ceil(log2({n1})) mọi con trỏ đều chỉ vào đuôi và d chính là thứ hạng. Công {work} = {n} · {span}: nhiều hơn {n1} bước của một lần đi dọc danh sách.',
	},
};

/** The list of the page: 5 -> 2 -> 7 -> 0 -> 3 -> 6 -> 1 -> 4, tail 4 (8 nodes in scrambled memory order). */
export const JUMP_ORDER = [5, 2, 7, 0, 3, 6, 1, 4];
export function listFromOrder(order: number[]): number[] {
	const nxt = Array(order.length).fill(0);
	order.forEach((v, i) => (nxt[v] = i + 1 < order.length ? order[i + 1] : v));
	return nxt;
}

export function* jumpSteps(nxt: number[], lang: Lang = 'en', code = JUMP_CODE): Generator<Step<DpTableState>> {
	const H = HEAD[lang];
	const line = lineFinder(code);
	const n = nxt.length;
	const res = pointerJumping(nxt, Array(n).fill(1));
	const tail = nxt.findIndex((q, v) => q === v);
	const rowHeaders: string[] = [];
	const cells: string[][] = [];
	const colHeaders = nxt.map((_, v) => `${v}`);
	const add = (k: number) => {
		cells.push(res.rounds[k].d.map((d, v) => `${d} →${res.rounds[k].p[v]}`));
		rowHeaders.push(`${H.round} ${k}`);
	};
	add(0);
	const snap = (marks: Record<string, Mark>, arrows: DpArrow[]): DpTableState => ({
		cells: cells.map((r) => r.slice()),
		rowHeaders: rowHeaders.slice(),
		colHeaders,
		corner: H.cornerV,
		marks,
		arrows,
	});
	yield { state: snap({ [`0,${tail}`]: 'done' }, []), line: line('for (int v = 0; v < n; ++v) d[v] ='), msg: 'init', args: { tail } };
	for (let k = 1; k < res.rounds.length; k++) {
		add(k);
		const marks: Record<string, Mark> = {};
		for (let v = 0; v < n; v++) marks[`${k},${v}`] = res.rounds[k].p[v] === tail ? 'done' : 'active';
		yield { state: snap(marks, []), line: line('d2[v] = d[v] + d[p[v]];'), msg: 'round', vars: { round: k }, args: { round: k, reach: 2 ** k } };
	}
	const last = res.rounds.length - 1;
	const marks: Record<string, Mark> = {};
	for (let v = 0; v < n; v++) marks[`${last},${v}`] = 'done';
	yield {
		state: snap(marks, []),
		line: line('return {d, p};'),
		msg: 'done',
		args: { span: res.cost.span, n1: n - 1, work: res.cost.work, n },
	};
}

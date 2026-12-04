/**
 * Static figures of the Simulation And Complete Search page (EN and VI), computed from model.ts and barn.ts.
 * Matrix props for the tables, step indices of the visualizer for the worked example (picked by message, so the
 * page never types an index). simulation-complete-search.test.ts checks every number the page prints.
 */
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';
import { stepsOf } from '../kit/stepper/demo';
import { barnDemo } from './barn';
import {
	BARN_SAMPLE,
	BILLBOARD_SAMPLE,
	MILK_SAMPLE,
	PHOTO_SAMPLE,
	SWAP_SAMPLE,
	barnBest,
	barnMostCowsDoor,
	barnTotal,
	inside,
	mixMilk,
	photoCandidates,
	swapPeriod,
	swapStates,
} from './model';

type Marks = Record<string, Mark | undefined>;

const T = {
	en: {
		ovTitle: 'Circular Barn sample: one row per candidate door',
		ovCaption: (best: number, door: number) =>
			`Cell (door s, room j) = d × r[j], where d = (j − s + n) % n is how many doors the cows of room j pass. Each row is one simulation, n additions; the table is the whole complete search, n × n = 25 additions. The smallest row total, ${best}, is the answer (door of room ${door}).`,
		door: (s: number) => `door ${s}`,
		room: (j: number) => `room ${j}`,
		total: 'total',
		best: 'the answer',
		zero: 'the open room (d = 0)',
		heurTitle: 'Most cows first vs every door',
		heurCaption: (h: number, ht: number, b: number, bt: number) =>
			`"Open the room with the most cows" picks room ${h} and costs ${ht}. Complete search finds room ${b}, cost ${bt}: the heuristic skipped the best candidate.`,
		heur: 'heuristic choice',
		milkTitle: 'Mixing Milk sample: the state after each pour',
		milkCaption: (tail: number, cycle: number, last: string) =>
			`State = the three amounts. The state after pour ${tail} comes back after pour ${tail + cycle}: from there on the pours repeat with period ${cycle}. After pour 100 the buckets hold ${last}.`,
		start: 'start',
		pour: (i: number, a: number, b: number) => `${i}: ${a}→${b}`,
		bucket: (k: number) => `bucket ${k}`,
		into: 'poured into',
		from: 'poured from',
		again: 'state seen before',
		swapTitle: 'Swapity Swap sample: the line after each round',
		swapCaption: (p: number, k: number, ans: string) =>
			`Round = reverse positions 2..5, then 3..7. After ${p} rounds the line is back to 1 2 ... 7, so K rounds give the same line as K mod ${p}. K = ${k}: ${ans}.`,
		round: (k: number) => `round ${k}`,
		pos: (i: number) => `pos ${i}`,
		back: 'back to the start',
		answer: 'the answer for K = 2',
		photoTitle: 'Photoshoot sample: try every first value',
		photoCaption: (good: number) =>
			`b = 4 6 7 6 forces a[i] = b[i−1] − a[i−1], so the first value decides everything. First values are tried 1, 2, 3, ...; ${good} is the first that gives a permutation, hence the lexicographically smallest answer.`,
		first: (f: number) => `a[0] = ${f}`,
		repeat: 'repeated value',
		out: 'outside 1..n',
		ok: 'a permutation',
		bbTitle: 'Blocked Billboard sample, unit cells [x, x + 1) × [y, y + 1)',
		bbCaption: (v1: number, v2: number) =>
			`A rectangle with corners (x1, y1), (x2, y2) covers the cells x1 ≤ x < x2, y1 ≤ y < y2. Visible: ${v1} cells of billboard 1 and ${v2} of billboard 2, ${v1 + v2} in all. Cells under the truck are crossed out.`,
		visible: 'billboard, visible',
		hidden: 'billboard, under the truck',
		truck: 'truck only',
	},
	vi: {
		ovTitle: 'Ví dụ Circular Barn: mỗi hàng là một cửa ứng viên',
		ovCaption: (best: number, door: number) =>
			`Ô (cửa s, phòng j) = d × r[j], với d = (j − s + n) % n là số cửa mà bò của phòng j đi qua. Mỗi hàng là một lần mô phỏng, n phép cộng; cả bảng là toàn bộ phép duyệt, n × n = 25 phép cộng. Tổng hàng nhỏ nhất, ${best}, là đáp án (cửa của phòng ${door}).`,
		door: (s: number) => `cửa ${s}`,
		room: (j: number) => `phòng ${j}`,
		total: 'tổng',
		best: 'đáp án',
		zero: 'phòng mở cửa (d = 0)',
		heurTitle: 'Nhiều bò nhất trước so với thử mọi cửa',
		heurCaption: (h: number, ht: number, b: number, bt: number) =>
			`"Mở phòng có nhiều bò nhất" chọn phòng ${h} và tốn ${ht}. Duyệt toàn bộ tìm ra phòng ${b}, tốn ${bt}: cách đoán đã bỏ qua ứng viên tốt nhất.`,
		heur: 'lựa chọn theo cách đoán',
		milkTitle: 'Ví dụ Mixing Milk: trạng thái sau mỗi lần rót',
		milkCaption: (tail: number, cycle: number, last: string) =>
			`Trạng thái = ba lượng sữa. Trạng thái sau lần rót ${tail} xuất hiện lại sau lần rót ${tail + cycle}: từ đó các lần rót lặp lại với chu kỳ ${cycle}. Sau lần rót thứ 100, các xô chứa ${last}.`,
		start: 'ban đầu',
		pour: (i: number, a: number, b: number) => `${i}: ${a}→${b}`,
		bucket: (k: number) => `xô ${k}`,
		into: 'được rót vào',
		from: 'rót ra',
		again: 'trạng thái đã gặp',
		swapTitle: 'Ví dụ Swapity Swap: hàng bò sau mỗi lượt',
		swapCaption: (p: number, k: number, ans: string) =>
			`Một lượt = đảo vị trí 2..5, rồi 3..7. Sau ${p} lượt hàng trở về 1 2 ... 7, nên K lượt cho cùng kết quả với K mod ${p} lượt. K = ${k}: ${ans}.`,
		round: (k: number) => `lượt ${k}`,
		pos: (i: number) => `vt ${i}`,
		back: 'trở về ban đầu',
		answer: 'đáp án với K = 2',
		photoTitle: 'Ví dụ Photoshoot: thử mọi giá trị đầu',
		photoCaption: (good: number) =>
			`b = 4 6 7 6 buộc a[i] = b[i−1] − a[i−1], nên giá trị đầu quyết định tất cả. Thử giá trị đầu theo thứ tự 1, 2, 3, ...; ${good} là giá trị đầu tiên cho một hoán vị, nên đó là đáp án nhỏ nhất theo thứ tự từ điển.`,
		first: (f: number) => `a[0] = ${f}`,
		repeat: 'giá trị lặp lại',
		out: 'nằm ngoài 1..n',
		ok: 'một hoán vị',
		bbTitle: 'Ví dụ Blocked Billboard, ô đơn vị [x, x + 1) × [y, y + 1)',
		bbCaption: (v1: number, v2: number) =>
			`Hình chữ nhật có góc (x1, y1), (x2, y2) phủ các ô x1 ≤ x < x2, y1 ≤ y < y2. Nhìn thấy: ${v1} ô của biển 1 và ${v2} ô của biển 2, tổng ${v1 + v2}. Các ô bị xe tải che được gạch chéo.`,
		visible: 'biển quảng cáo, nhìn thấy',
		hidden: 'biển quảng cáo, bị xe che',
		truck: 'chỉ có xe tải',
	},
} as const;

/** Overview: the complete search of the sample as a table, doors x rooms. */
export function overview(lang: Lang) {
	const t = T[lang];
	const r = BARN_SAMPLE;
	const n = r.length;
	const { best, door } = barnBest(r);
	const marks: Marks = {};
	const rows = r.map((_, s) => {
		const row: (number | string)[] = r.map((rj, j) => ((j - s + n) % n) * rj);
		row.push(barnTotal(r, s));
		marks[`${s},${s}`] = 'muted';
		return row;
	});
	marks[`${door},${n}`] = 'done';
	return {
		rows,
		rowHeaders: r.map((_, s) => t.door(s)),
		colHeaders: [...r.map((_, j) => t.room(j)), t.total],
		marks,
		rowMarks: { [door]: 'visited' as Mark },
		separatorBefore: n,
		cellWidth: 44,
		title: t.ovTitle,
		caption: t.ovCaption(best, door),
		legend: [
			{ mark: 'muted' as Mark, label: t.zero },
			{ mark: 'done' as Mark, label: t.best },
		],
	};
}

/** Worked example: indices of visualizer steps on the sample, picked by message. */
export function stepIndex() {
	const steps = stepsOf(barnDemo, BARN_SAMPLE, 'en');
	const idx = (msg: string, nth = 0) => {
		let seen = 0;
		for (let k = 0; k < steps.length; k++) if (steps[k].msg === msg && seen++ === nth) return k;
		throw new Error(`no step ${msg} #${nth}`);
	};
	return {
		total: steps.length,
		midDoor0: idx('add', 2), // door 0, rooms 0..2 added
		door0: idx('first', 0),
		door1: idx('better', 0),
		wrap1: idx('wrap', 0), // door 1 reaches room 0 through the wrap-around
		door3: idx('worse', 1),
		done: idx('done', 0),
	};
}

/** Counterexample: the "most cows" door against the best door. */
export function heuristicFigure(lang: Lang) {
	const t = T[lang];
	const r = BARN_SAMPLE;
	const n = r.length;
	const h = barnMostCowsDoor(r);
	const { best, door } = barnBest(r);
	const row = (s: number) => [...r.map((rj, j) => ((j - s + n) % n) * rj), barnTotal(r, s)];
	return {
		rows: [row(h), row(door)],
		rowHeaders: [t.door(h), t.door(door)],
		colHeaders: [...r.map((_, j) => t.room(j)), t.total],
		marks: { [`0,${n}`]: 'bad', [`1,${n}`]: 'done' } as Marks,
		separatorBefore: n,
		cellWidth: 44,
		title: t.heurTitle,
		caption: t.heurCaption(h, barnTotal(r, h), door, best),
		legend: [
			{ mark: 'bad' as Mark, label: t.heur },
			{ mark: 'done' as Mark, label: t.best },
		],
	};
}

/** Variant: Mixing Milk, the state after pours 0..7 and after pour 100; the first repeated state marked. */
export function milkFigure(lang: Lang) {
	const t = T[lang];
	const { cap, milk } = MILK_SAMPLE;
	const states = mixMilk(cap, milk, 100);
	const shown = [0, 1, 2, 3, 4, 5, 6, 7];
	// first repeat: smallest j with states[j] equal to an earlier states[i]
	let tail = -1;
	let cycle = -1;
	const key = (s: number[]) => s.join(',');
	const firstSeen = new Map<string, number>();
	for (let j = 0; j < states.length && tail < 0; j++) {
		const k = key(states[j]);
		if (firstSeen.has(k)) {
			tail = firstSeen.get(k)!;
			cycle = j - tail;
		} else firstSeen.set(k, j);
	}
	const marks: Marks = {};
	const rowMarks: Record<number, Mark | undefined> = { [tail]: 'range', [tail + cycle]: 'range' };
	shown.forEach((i, row) => {
		if (i === 0) return;
		const a = (i - 1) % 3;
		marks[`${row},${a}`] = 'candidate';
		marks[`${row},${(a + 1) % 3}`] = 'active';
	});
	const lastRow = shown.length;
	const last = states[100];
	return {
		rows: [...shown.map((i) => states[i]), last],
		rowHeaders: [...shown.map((i) => (i === 0 ? t.start : t.pour(i, ((i - 1) % 3) + 1, ((i - 1 + 1) % 3) + 1))), t.pour(100, 1, 2)],
		colHeaders: [1, 2, 3].map(t.bucket),
		marks: { ...marks, [`${lastRow},0`]: 'candidate', [`${lastRow},1`]: 'active' },
		rowMarks,
		cellWidth: 64,
		title: t.milkTitle,
		caption: t.milkCaption(tail, cycle, last.join(' ')),
		legend: [
			{ mark: 'candidate' as Mark, label: t.from },
			{ mark: 'active' as Mark, label: t.into },
			{ mark: 'range' as Mark, label: t.again },
		],
		tail,
		cycle,
		last,
	};
}

/** Variant: Swapity Swap sample, the line after rounds 0..p. */
export function swapFigure(lang: Lang) {
	const t = T[lang];
	const { n, k, a, b } = SWAP_SAMPLE;
	const p = swapPeriod(n, a, b);
	const states = swapStates(n, a, b, p);
	const rowMarks: Record<number, Mark | undefined> = { 0: 'range', [p]: 'range', [k % p]: 'done' };
	return {
		rows: states,
		rowHeaders: states.map((_, r) => t.round(r)),
		colHeaders: Array.from({ length: n }, (_, i) => t.pos(i + 1)),
		rowMarks,
		cellWidth: 40,
		title: t.swapTitle,
		caption: t.swapCaption(p, k, states[k % p].join(' ')),
		legend: [
			{ mark: 'range' as Mark, label: t.back },
			{ mark: 'done' as Mark, label: t.answer },
		],
		period: p,
	};
}

/** Variant: Photoshoot sample, every first value until the first permutation. */
export function photoFigure(lang: Lang) {
	const t = T[lang];
	const { n, b } = PHOTO_SAMPLE;
	const all = photoCandidates(n, b);
	const goodIdx = all.findIndex((c) => c.failAt < 0);
	const shown = all.slice(0, goodIdx + 1);
	const marks: Marks = {};
	const rows = shown.map((c, r) =>
		c.a.map((v, i) => {
			if (c.failAt >= 0 && i > c.failAt) return '';
			if (i === c.failAt) marks[`${r},${i}`] = 'bad';
			return v;
		}),
	);
	return {
		rows,
		rowHeaders: shown.map((c) => t.first(c.first)),
		colHeaders: Array.from({ length: n }, (_, i) => `a[${i}]`),
		marks,
		rowMarks: { [goodIdx]: 'done' as Mark },
		cellWidth: 44,
		title: t.photoTitle,
		caption: t.photoCaption(shown[goodIdx].first),
		legend: [
			{ mark: 'bad' as Mark, label: shown.some((c) => c.reason === 'range') ? `${t.repeat} / ${t.out}` : t.repeat },
			{ mark: 'done' as Mark, label: t.ok },
		],
		candidates: shown,
	};
}

/** Rectangles: the Blocked Billboard sample as unit cells (y grows upward, so the top row is the largest y). */
export function billboardFigure(lang: Lang) {
	const t = T[lang];
	const { b1, b2, truck } = BILLBOARD_SAMPLE;
	const x1 = Math.min(b1.x1, b2.x1, truck.x1);
	const x2 = Math.max(b1.x2, b2.x2, truck.x2);
	const y1 = Math.min(b1.y1, b2.y1, truck.y1);
	const y2 = Math.max(b1.y2, b2.y2, truck.y2);
	const marks: Marks = {};
	const ys = Array.from({ length: y2 - y1 }, (_, k) => y2 - 1 - k);
	const xs = Array.from({ length: x2 - x1 }, (_, k) => x1 + k);
	let v1 = 0;
	let v2 = 0;
	const rows = ys.map((y, r) =>
		xs.map((x, c) => {
			const which = inside(b1, x, y) ? 1 : inside(b2, x, y) ? 2 : 0;
			const under = inside(truck, x, y);
			if (which && !under) {
				marks[`${r},${c}`] = 'done';
				if (which === 1) v1++;
				else v2++;
				return String(which);
			}
			if (which && under) {
				marks[`${r},${c}`] = 'bad';
				return '×';
			}
			if (under) {
				marks[`${r},${c}`] = 'muted';
				return '';
			}
			return '';
		}),
	);
	return {
		rows,
		rowHeaders: ys.map((y) => `y=${y}`),
		colHeaders: xs.map((x) => `x=${x}`),
		marks,
		cellWidth: 30,
		cellHeight: 28,
		title: t.bbTitle,
		caption: t.bbCaption(v1, v2),
		legend: [
			{ mark: 'done' as Mark, label: t.visible },
			{ mark: 'bad' as Mark, label: t.hidden },
			{ mark: 'muted' as Mark, label: t.truck },
		],
		visible: [v1, v2] as [number, number],
	};
}

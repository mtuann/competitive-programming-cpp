/**
 * Rest Stops (USACO 2018 February Silver) for the array-pointers engine, plus the exact models the Greedy
 * Foundations page prints: the greedy (rest only at a stop tastier than every later stop, as long as
 * possible), two tempting wrong rules, and an exhaustive search over every subset of stops (resting at
 * each chosen stop until Farmer John catches up), which is the kit's brute force in TypeScript.
 * The code panel is cut from the repository solution, so the highlighted lines are the solution's own.
 */
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import solution from '../../../../../solutions/greedy/greedy-foundations/reststops.cpp?raw';
import { extractBlock, lineFinder, parseIntList, randInt, type EngineDemo } from '../kit/stepper/demo';
import { apErrors } from '../engines/array-pointers/labels';
import type { ApFrame } from '../engines/array-pointers/types';

export const REST_CODE = extractBlock(solution, 'vector<bool> best(n, false);', 'cout << total', true);

export interface Trail {
	L: number;
	rF: number;
	rB: number;
	/** Stop positions, strictly increasing, 0 < x < L. */
	x: number[];
	/** Tastiness per second at each stop. */
	c: number[];
}

/** The worked example of the page (answer 70) and the USACO sample (answer 15). */
export const EXAMPLE: Trail = { L: 12, rF: 3, rB: 1, x: [2, 3, 5, 6, 8, 10], c: [3, 5, 2, 4, 1, 2] };
export const SAMPLE: Trail = { L: 10, rF: 4, rB: 3, x: [7, 8], c: [2, 1] };
/** Edge case 3 of the kit: resting at the first stop wastes time the tastier second stop needs. */
export const FORWARD_TRAP: Trail = { L: 10, rF: 2, rB: 1, x: [3, 7], c: [1, 2] };

/** Total tastiness when Bessie rests at the chosen stops (in order), each time until Farmer John catches up. */
export function valueOf(t: Trail, chosen: boolean[]): { total: number; rest: number[] } {
	const d = t.rF - t.rB;
	let last = 0;
	let total = 0;
	const rest = t.x.map(() => 0);
	t.x.forEach((x, i) => {
		if (!chosen[i]) return;
		rest[i] = (x - last) * d;
		total += rest[i] * t.c[i];
		last = x;
	});
	return { total, rest };
}

/** The greedy: stops strictly tastier than every later stop. */
export function greedyStops(t: Trail): boolean[] {
	const best = t.c.map(() => false);
	let ahead = 0;
	for (let i = t.c.length - 1; i >= 0; i--) {
		if (t.c[i] > ahead) best[i] = true;
		ahead = Math.max(ahead, t.c[i]);
	}
	return best;
}

export type RestRule = 'greedy' | 'tastiest' | 'every';

/** greedy: the solution; tastiest: only the stop(s) with the overall largest c; every: rest at every stop. */
export function ruleStops(t: Trail, rule: RestRule): boolean[] {
	if (rule === 'greedy') return greedyStops(t);
	if (rule === 'every') return t.c.map(() => true);
	const m = Math.max(...t.c);
	return t.c.map((v) => v === m);
}

/** Exhaustive search over every subset of stops (2^n; small n only). */
export function brute(t: Trail): number {
	const n = t.x.length;
	let best = 0;
	for (let mask = 0; mask < 1 << n; mask++) {
		const chosen = t.x.map((_, i) => ((mask >> i) & 1) === 1);
		best = Math.max(best, valueOf(t, chosen).total);
	}
	return best;
}

/**
 * Exhaustive search over integer rest times (memoized over stop and total rest so far): a second referee
 * that does not assume "rest until caught up". Small L * (rF - rB) only.
 */
export function bruteTimes(t: Trail): number {
	const d = t.rF - t.rB;
	const memo = new Map<string, number>();
	const go = (i: number, R: number): number => {
		if (i === t.x.length) return 0;
		const key = `${i},${R}`;
		const hit = memo.get(key);
		if (hit !== undefined) return hit;
		let best = 0;
		for (let s = 0; R + s <= t.x[i] * d; s++) best = Math.max(best, s * t.c[i] + go(i + 1, R + s));
		memo.set(key, best);
		return best;
	};
	return go(0, 0);
}

// ---- the visualizer -------------------------------------------------------------------------------

const text = {
	en: { c: 'tastiness c (position x below)', ahead: 'best tastiness after the stop', rest: 'rest at the stop (seconds)', cur: 'current stop i', keep: 'beats every later stop: rest here', skip: 'a later stop is at least as tasty', gained: 'rest taken', aheadStat: 'ahead', last: 'last', total: 'total' },
	vi: { c: 'độ ngon c (vị trí x ở dưới)', ahead: 'độ ngon lớn nhất sau trạm', rest: 'thời gian nghỉ (giây)', cur: 'trạm đang xét i', keep: 'ngon hơn mọi trạm sau: nghỉ ở đây', skip: 'có trạm sau ngon bằng hoặc hơn', gained: 'đã nghỉ', aheadStat: 'ahead', last: 'last', total: 'total' },
} satisfies Record<Lang, Record<string, string>>;

export const restMessages: Messages = {
	en: {
		start: 'Each meter, Bessie gains rF − rB = {d} seconds on Farmer John. Scan the stops from the last one back, remembering the best tastiness seen so far (ahead).',
		keep: 'Stop at x = {x}: c = {c} > ahead = {a}. No later stop is as tasty, so seconds that reach this stop are best spent here: use it.',
		skip: 'Stop at x = {x}: c = {c} ≤ ahead = {a}. A later stop is at least as tasty, and the time saved here is still there later: skip it.',
		rest: 'Walk to x = {x} and rest until Farmer John catches up: ({x} − {last}) · {d} = {s} seconds, {s} · {c} = {g} tastiness. Total {total}.',
		done: 'Done: {total}. Bessie rested only at the stops marked green, each time as long as possible.',
	},
	vi: {
		start: 'Mỗi mét, Bessie dẫn trước Farmer John rF − rB = {d} giây. Duyệt các trạm từ trạm cuối về đầu, nhớ độ ngon lớn nhất đã gặp (ahead).',
		keep: 'Trạm ở x = {x}: c = {c} > ahead = {a}. Không trạm sau nào ngon bằng, nên các giây còn giữ được đến trạm này nên tiêu ở đây: dùng trạm này.',
		skip: 'Trạm ở x = {x}: c = {c} ≤ ahead = {a}. Có trạm sau ngon bằng hoặc hơn, và thời gian không tiêu ở đây vẫn còn đến trạm đó: bỏ qua.',
		rest: 'Đi đến x = {x} và nghỉ đến khi Farmer John đuổi kịp: ({x} − {last}) · {d} = {s} giây, {s} · {c} = {g} điểm ngon. Tổng {total}.',
		done: 'Xong: {total}. Bessie chỉ nghỉ ở các trạm tô xanh, mỗi lần lâu nhất có thể.',
	},
};

export function* restSteps(t: Trail, lang: Lang, code = REST_CODE): Generator<Step<ApFrame>> {
	const tx = text[lang];
	const line = lineFinder(code);
	const L = {
		start: line('vector<bool> best(n, false);'),
		keep: line('if (c[i] > ahead) best[i] = true;'),
		skip: line('ahead = max(ahead, c[i]);'),
		rest: line('total += rest * c[i];'),
		done: line('cout << total'),
	};
	const n = t.x.length;
	const d = t.rF - t.rB;
	const aheadRow: (string | number)[] = t.x.map(() => '·');
	const restRow: (string | number)[] = t.x.map(() => '·');
	const marks: Record<number, Mark | undefined> = {};
	const frame = (i: number | null, ahead: number, last: number, total: number): ApFrame => ({
		rows: [
			{
				title: tx.c,
				values: [...t.c],
				subs: t.x.map((x) => `x=${x}`),
				marks: { ...marks, ...(i !== null ? { [i]: 'active' as Mark } : {}) },
				indexBase: null,
				pointers: i !== null ? [{ at: i, label: 'i', mark: 'active' as Mark }] : [],
			},
			{ title: tx.ahead, values: [...aheadRow], indexBase: null },
			{ title: tx.rest, values: [...restRow], indexBase: null, marks: Object.fromEntries(Object.entries(marks).filter(([, m]) => m === 'done')) },
		],
		stats: [
			{ label: tx.aheadStat, value: ahead },
			{ label: tx.last, value: last },
			{ label: tx.total, value: total },
		],
		legend: [
			{ mark: 'active', label: tx.cur },
			{ mark: 'done', label: tx.keep },
			{ mark: 'muted', label: tx.skip },
		],
	});
	yield { state: frame(null, 0, 0, 0), line: L.start, msg: 'start', vars: { d } };
	let ahead = 0;
	const best = t.x.map(() => false);
	for (let i = n - 1; i >= 0; i--) {
		aheadRow[i] = ahead;
		const keep = t.c[i] > ahead;
		best[i] = keep;
		marks[i] = keep ? 'done' : 'muted';
		yield { state: frame(i, ahead, 0, 0), line: keep ? L.keep : L.skip, msg: keep ? 'keep' : 'skip', vars: { i, ahead }, args: { x: t.x[i], c: t.c[i], a: ahead } };
		ahead = Math.max(ahead, t.c[i]);
	}
	let last = 0;
	let total = 0;
	for (let i = 0; i < n; i++) {
		if (!best[i]) continue;
		const s = (t.x[i] - last) * d;
		const g = s * t.c[i];
		total += g;
		restRow[i] = s;
		yield { state: frame(i, ahead, t.x[i], total), line: L.rest, msg: 'rest', vars: { i, last, total }, args: { x: t.x[i], d, s, c: t.c[i], g } };
		last = t.x[i];
	}
	yield { state: frame(null, ahead, last, total), line: L.done, msg: 'done', vars: { total } };
}

const errors: Messages = {
	en: { ...apErrors.en, rates: 'Enter L rF rB with rF > rB ≥ 1 and 2 ≤ L ≤ 40.', order: 'Positions must increase strictly and lie strictly between 0 and L.', mismatch: 'Give one tastiness per position.' },
	vi: { ...apErrors.vi, rates: 'Nhập L rF rB với rF > rB ≥ 1 và 2 ≤ L ≤ 40.', order: 'Các vị trí phải tăng ngặt và nằm hẳn giữa 0 và L.', mismatch: 'Mỗi vị trí cần đúng một độ ngon.' },
};

export const restDemo: EngineDemo<Trail, ApFrame> = {
	id: 'rest-stops',
	code: REST_CODE,
	messages: restMessages,
	errors,
	fields: [
		{ key: 'p', label: { en: 'L rF rB', vi: 'L rF rB' }, hint: { en: 'three integers', vi: 'ba số nguyên' }, size: 'narrow' },
		{ key: 'x', label: { en: 'Positions x', vi: 'Vị trí x' }, hint: { en: '1–10 increasing integers', vi: '1–10 số nguyên tăng dần' } },
		{ key: 'c', label: { en: 'Tastiness c', vi: 'Độ ngon c' }, hint: { en: 'integers in 1..99', vi: 'số nguyên trong 1..99' } },
	],
	example: EXAMPLE,
	random: (rnd) => {
		const L = randInt(rnd, 8, 16);
		const n = randInt(rnd, 4, Math.min(8, L - 1));
		const pool = Array.from({ length: L - 1 }, (_, k) => k + 1);
		for (let k = pool.length - 1; k > 0; k--) {
			const j = randInt(rnd, 0, k);
			[pool[k], pool[j]] = [pool[j], pool[k]];
		}
		const x = pool.slice(0, n).sort((a, b) => a - b);
		const rB = randInt(rnd, 1, 2);
		return { L, rF: rB + randInt(rnd, 1, 2), rB, x, c: x.map(() => randInt(rnd, 1, 6)) };
	},
	format: (t) => ({ p: `${t.L} ${t.rF} ${t.rB}`, x: t.x.join(' '), c: t.c.join(' ') }),
	parse: (raw) => {
		const p = parseIntList(raw.p ?? '', { min: 1, max: 40, minCount: 3, maxCount: 3 });
		if (!p.ok) return { ok: false, error: 'rates' };
		const [L, rF, rB] = p.value;
		if (rF <= rB || L < 2) return { ok: false, error: 'rates' };
		const x = parseIntList(raw.x ?? '', { min: 1, max: 39, minCount: 1, maxCount: 10 });
		if (!x.ok) return x;
		const c = parseIntList(raw.c ?? '', { min: 1, max: 99, minCount: 1, maxCount: 10 });
		if (!c.ok) return c;
		if (x.value.length !== c.value.length) return { ok: false, error: 'mismatch' };
		if (x.value.some((v, k) => v >= L || (k > 0 && v <= x.value[k - 1]))) return { ok: false, error: 'order' };
		return { ok: true, value: { L, rF, rB, x: x.value, c: c.value } };
	},
	run: (t, lang) => restSteps(t, lang),
};

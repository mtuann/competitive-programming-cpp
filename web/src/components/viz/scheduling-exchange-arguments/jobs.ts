/**
 * Jobs for the Scheduling And Exchange Arguments page: input handling ("p d, p d, ..."), the schedules the
 * template computes (edf_order + max_lateness, moore_hodgson in templates/greedy/scheduling.cpp) and
 * exhaustive references for the tests.
 */
import { parseNumbers, randInt, type ParseResult } from '../kit/stepper/demo';
import type { Messages } from '../kit/types';

/** [p, d]: processing time and deadline. */
export type Job = [number, number];
export const MAX_JOBS = 8;
export const MAX_P = 9;
export const MAX_T = 30;

export const jobName = (i: number) => String.fromCharCode(65 + i);
export const formatJobs = (v: Job[]) => v.map(([p, d]) => `${p} ${d}`).join(', ');

export function parseJobs(raw: string): ParseResult<Job[]> {
	const nums = parseNumbers(raw);
	if (nums === null || nums.some((v) => !Number.isInteger(v))) return { ok: false, error: 'integer' };
	if (nums.length === 0) return { ok: false, error: 'empty' };
	if (nums.length % 2) return { ok: false, error: 'odd' };
	if (nums.length / 2 > MAX_JOBS) return { ok: false, error: 'count' };
	const out: Job[] = [];
	for (let i = 0; i < nums.length; i += 2) {
		const [p, d] = [nums[i], nums[i + 1]];
		if (p < 1 || p > MAX_P || d < 1 || d > MAX_T) return { ok: false, error: 'range' };
		out.push([p, d]);
	}
	if (out.reduce((s, [p]) => s + p, 0) > MAX_T) return { ok: false, error: 'total' };
	return { ok: true, value: out };
}

export function randomJobs(rnd: () => number): Job[] {
	const n = randInt(rnd, 4, 6);
	const ps = Array.from({ length: n }, () => randInt(rnd, 1, 5));
	const total = ps.reduce((s, p) => s + p, 0);
	return ps.map((p) => [p, randInt(rnd, p, Math.min(MAX_T, total))] as Job);
}

export const jobErrors: Messages = {
	en: {
		integer: 'Use whole numbers only, as pairs "p d" separated by commas.',
		empty: 'Enter at least one job.',
		odd: 'Enter an even count of numbers: each job is a pair "p d".',
		count: `Enter between 1 and ${MAX_JOBS} jobs.`,
		range: `Each time p must be 1 to ${MAX_P} and each deadline d 1 to ${MAX_T}.`,
		total: `The times must add up to at most ${MAX_T} so the schedule fits on the axis.`,
	},
	vi: {
		integer: 'Bạn chỉ nhập số nguyên, theo từng cặp "p d" cách nhau bởi dấu phẩy.',
		empty: 'Bạn cần nhập ít nhất một công việc.',
		odd: 'Số lượng số phải chẵn: mỗi công việc là một cặp "p d".',
		count: `Bạn cần nhập từ 1 đến ${MAX_JOBS} công việc.`,
		range: `Mỗi thời gian p từ 1 đến ${MAX_P} và mỗi hạn chót d từ 1 đến ${MAX_T}.`,
		total: `Tổng các thời gian tối đa ${MAX_T} để lịch vừa trục thời gian.`,
	},
};

/** edf_order: indices by deadline, ties by index (stable_sort). */
export const edfOrder = (v: Job[]) => v.map((_, i) => i).sort((x, y) => v[x][1] - v[y][1] || x - y);

/** Back-to-back schedule of an order: start, finish and lateness (finish - deadline) of each job. */
export function schedule(v: Job[], order: number[]) {
	let t = 0;
	const rows = order.map((i) => {
		const start = t;
		t += v[i][0];
		return { i, start, finish: t, late: t - v[i][1] };
	});
	return { rows, maxLate: rows.length ? Math.max(...rows.map((r) => r.late)) : -Infinity, total: t };
}

function* permutations(n: number): Generator<number[]> {
	const p = Array.from({ length: n }, (_, i) => i);
	const rec = function* (k: number): Generator<number[]> {
		if (k === n) yield [...p];
		for (let i = k; i < n; i++) {
			[p[k], p[i]] = [p[i], p[k]];
			yield* rec(k + 1);
			[p[k], p[i]] = [p[i], p[k]];
		}
	};
	yield* rec(0);
}

/** Smallest max lateness over all n! orders (n <= 7). */
export function bruteMaxLate(v: Job[]): number {
	let best = Infinity;
	for (const p of permutations(v.length)) best = Math.min(best, schedule(v, p).maxLate);
	return best;
}

/** Largest number of jobs that can all be on time, over all subsets (n <= 10). */
export function bruteOnTime(v: Job[]): number {
	let best = 0;
	for (let m = 0; m < 1 << v.length; m++) {
		const s = v.filter((_, i) => m & (1 << i));
		if (schedule(s, edfOrder(s)).maxLate <= 0 || !s.length) best = Math.max(best, s.length);
	}
	return best;
}

/** moore_hodgson: EDF scan; when the kept set is late, drop its longest job (largest p, then largest index). */
export function mooreRun(v: Job[]) {
	const kept: number[] = [];
	const events: { i: number; t: number; dropped: number | null; tAfter: number }[] = [];
	let t = 0;
	for (const i of edfOrder(v)) {
		kept.push(i);
		t += v[i][0];
		let dropped: number | null = null;
		const before = t;
		if (t > v[i][1]) {
			// priority_queue<pair<p, index>>: the top is the largest p, ties by the largest index
			dropped = kept.reduce((b, j) => (v[j][0] > v[b][0] || (v[j][0] === v[b][0] && j > b) ? j : b), kept[0]);
			kept.splice(kept.indexOf(dropped), 1);
			t -= v[dropped][0];
		}
		events.push({ i, t: before, dropped, tAfter: t });
	}
	return { kept: edfOrder(v).filter((i) => kept.includes(i)), events };
}

/** Naive rule that Moore-Hodgson beats: EDF, skip a job if adding it would make it late. */
export function skipIfLate(v: Job[]): number {
	let t = 0;
	let c = 0;
	for (const i of edfOrder(v))
		if (t + v[i][0] <= v[i][1]) {
			t += v[i][0];
			c++;
		}
	return c;
}

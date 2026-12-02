import type { Messages, Step } from '../kit/types';

/** Default input: the worked example of the page (and the sample of the template). */
export const EXAMPLE_VALUES = [4, 1, 2, 1, 1, 3, 1];
export const EXAMPLE_LIMIT = 5;
/** Second input used by the guided exercise (typed in by the reader). */
export const EXERCISE_VALUES = [2, 1, 3, 2, 1, 1, 4, 2];
export const EXERCISE_LIMIT = 6;

export type Phase = 'init' | 'add' | 'shrink' | 'best' | 'done';

export interface TwoPointersState {
	a: number[];
	limit: number;
	/** Window is a[l..r] (inclusive); r = -1 before the loop starts. */
	l: number;
	r: number;
	sum: number;
	best: number;
	/** Inclusive range of the best window found so far. */
	bestRange: [number, number] | null;
	phase: Phase;
	/** Index that was just removed from the left, or -1. */
	removed: number;
	/** True when this step improved `best`. */
	improved: boolean;
}

/** 1-based line of the first line in `code` containing `needle` (0 when absent). */
export function lineOf(code: string, needle: string): number {
	return code.split('\n').findIndex((l) => l.includes(needle)) + 1;
}

/**
 * Cuts the loop out of the template's main(): from `int best = 0;` to the `cout << best` line,
 * dedented, so the code panel only shows the algorithm, not the hard-coded sample input.
 */
export function extractLoop(template: string): string {
	const lines = template.split('\n');
	const start = lines.findIndex((l) => l.includes('int best = 0'));
	const end = lines.findIndex((l) => l.includes('cout << best'));
	if (start < 0 || end < start) return template;
	const body = lines.slice(start, end + 1);
	const indent = Math.min(...body.filter((l) => l.trim()).map((l) => l.length - l.trimStart().length));
	return body.map((l) => l.slice(indent)).join('\n');
}

/** O(n^2) reference: longest subarray with sum <= limit (values nonnegative). */
export function bruteLongest(a: number[], limit: number): number {
	let best = 0;
	for (let i = 0; i < a.length; i++) {
		let s = 0;
		for (let j = i; j < a.length; j++) {
			s += a[j];
			if (s <= limit) best = Math.max(best, j - i + 1);
		}
	}
	return best;
}

export function* slidingWindow(a: number[], limit: number, code: string): Generator<Step<TwoPointersState>> {
	const n = a.length;
	const lines = {
		init: lineOf(code, 'int best = 0'),
		add: lineOf(code, 'current_sum += a[r]'),
		shrink: lineOf(code, 'current_sum -= a[l]'),
		best: lineOf(code, 'best = max('),
		out: lineOf(code, 'cout << best'),
	};
	let l = 0;
	let sum = 0;
	let best = 0;
	let bestRange: [number, number] | null = null;
	const snap = (r: number, phase: Phase, extra: Partial<TwoPointersState> = {}): TwoPointersState => ({
		a: [...a],
		limit,
		l,
		r,
		sum,
		best,
		bestRange: bestRange ? [...bestRange] : null,
		phase,
		removed: -1,
		improved: false,
		...extra,
	});

	yield { state: snap(-1, 'init'), line: lines.init, msg: 'init', vars: { l, best, current_sum: sum, limit } };

	for (let r = 0; r < n; r++) {
		sum += a[r];
		yield {
			state: snap(r, 'add'),
			line: lines.add,
			msg: sum > limit ? 'add.over' : 'add.ok',
			vars: { l, r, current_sum: sum, limit, best },
			args: { value: a[r] },
		};
		while (sum > limit) {
			const removed = l;
			sum -= a[l];
			l += 1;
			yield {
				state: snap(r, 'shrink', { removed }),
				line: lines.shrink,
				msg: sum > limit ? 'shrink.more' : 'shrink.ok',
				vars: { l, r, current_sum: sum, limit, best },
				args: { removed, value: a[removed] },
			};
		}
		const len = r - l + 1;
		const improved = len > best;
		if (improved) {
			best = len;
			bestRange = [l, r];
		}
		yield {
			state: snap(r, 'best', { improved }),
			line: lines.best,
			msg: len === 0 ? 'best.empty' : improved ? 'best.new' : 'best.keep',
			vars: { l, r, current_sum: sum, 'r - l + 1': len, best },
			args: { len },
		};
	}

	yield {
		state: snap(n - 1, 'done'),
		line: lines.out,
		msg: best > 0 ? 'done' : 'done.none',
		vars: { best },
		args: { from: bestRange?.[0] ?? 0, to: bestRange?.[1] ?? 0, n },
	};
}

export const messages: Messages = {
	en: {
		init: 'Longest subarray with sum ≤ {limit}. The window a[l..r] starts empty: l = 0, current_sum = 0, best = 0.',
		'add.ok': 'Extend right: r = {r}, add a[{r}] = {value}. current_sum = {current_sum} ≤ {limit}, the window is still valid.',
		'add.over': 'Extend right: r = {r}, add a[{r}] = {value}. current_sum = {current_sum} > {limit}: too heavy, shrink from the left.',
		'shrink.more': 'Drop a[{removed}] = {value}, l = {l}. current_sum = {current_sum} is still > {limit}: keep shrinking.',
		'shrink.ok': 'Drop a[{removed}] = {value}, l = {l}. current_sum = {current_sum} ≤ {limit}: valid again. a[{removed}] never comes back.',
		'best.new': 'Window [{l}, {r}] is valid with length {len}: a new record, best = {best}.',
		'best.keep': 'Window [{l}, {r}] is valid with length {len}, not longer than best = {best}.',
		'best.empty': 'a[{r}] alone is already > limit, so the window is empty here. best stays {best}.',
		done: 'r reached the end. Answer: best = {best}, e.g. window [{from}, {to}]. l and r each moved at most {n} times: O(n).',
		'done.none': 'r reached the end. Every single element exceeds the limit, so best = 0.',
	},
	vi: {
		init: 'Tìm đoạn con dài nhất có tổng ≤ {limit}. Cửa sổ a[l..r] ban đầu rỗng: l = 0, current_sum = 0, best = 0.',
		'add.ok': 'Mở rộng sang phải: r = {r}, cộng a[{r}] = {value}. current_sum = {current_sum} ≤ {limit}, cửa sổ vẫn hợp lệ.',
		'add.over': 'Mở rộng sang phải: r = {r}, cộng a[{r}] = {value}. current_sum = {current_sum} > {limit}: quá lớn, phải thu hẹp từ bên trái.',
		'shrink.more': 'Bỏ a[{removed}] = {value}, l = {l}. current_sum = {current_sum} vẫn > {limit}: tiếp tục thu hẹp.',
		'shrink.ok': 'Bỏ a[{removed}] = {value}, l = {l}. current_sum = {current_sum} ≤ {limit}: hợp lệ trở lại. a[{removed}] không bao giờ được xét lại.',
		'best.new': 'Cửa sổ [{l}, {r}] hợp lệ, dài {len}: kỷ lục mới, best = {best}.',
		'best.keep': 'Cửa sổ [{l}, {r}] hợp lệ, dài {len}, không dài hơn best = {best}.',
		'best.empty': 'Riêng a[{r}] đã > giới hạn, nên cửa sổ rỗng tại đây. best giữ nguyên {best}.',
		done: 'r đã đi hết mảng. Đáp án: best = {best}, ví dụ cửa sổ [{from}, {to}]. l và r mỗi con trỏ đi tối đa {n} bước: O(n).',
		'done.none': 'r đã đi hết mảng. Mọi phần tử đều vượt giới hạn, nên best = 0.',
	},
};

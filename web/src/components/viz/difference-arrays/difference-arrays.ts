import { format, type Lang, type Messages, type Step } from '../kit/types';

/**
 * Default input: the worked example on the topic page (n = 6 zeros, three updates).
 * Index convention (as in the template): a[1..n], updates 1-based inclusive, diff[1..n + 1] with diff[n + 1] the spare cell.
 * The JS arrays of the state are POSITIONS: position p holds a[p + 1] / diff[p + 1] (diff[0] is unused and not drawn),
 * so every strip is drawn with indexBase 1.
 */
export const EXAMPLE_N = 6;
export const EXAMPLE_UPDATES = '2 4 2; 1 3 1; 4 6 4';
export const MAX_N = 12;
export const MAX_UPDATES = 6;
export const MAX_ABS = 99;

/** One range update: add x to a[l..r] (1-based, inclusive; l = r + 1 is an empty range). */
export interface Update {
	l: number;
	r: number;
	x: number;
}

export interface DiffInput {
	n: number;
	/** Start array a[1..n] (position p holds a[p + 1]); all zeros when the user left it empty. */
	start: number[];
	/** True when the start array is not all zeros (the visualizer then runs the array constructor). */
	fromArray: boolean;
	updates: Update[];
}

export type Phase = 'init' | 'start' | 'mark-l' | 'mark-r' | 'build-init' | 'build' | 'check';

export interface DiffState {
	phase: Phase;
	n: number;
	/** diff[1..n + 1] by position (position p = diff[p + 1]); position n is the spare cell diff[n + 1]. */
	diff: number[];
	/** The current array by brute force: every update so far applied cell by cell. */
	cur: number[];
	updates: Update[];
	/** Index of the update being applied (-1 outside the update phase). */
	k: number;
	/** Position of the diff cell written in this step (-1 for none). */
	touched: number;
	/** Rebuild: position i being processed (-1 before the loop) and the values written so far. */
	i: number;
	built: (number | null)[];
	running: number;
}

/** 1-based line of the first line in `code` containing `needle` (0 when absent). */
export function lineOf(code: string, needle: string): number {
	return code.split('\n').findIndex((l) => l.includes(needle)) + 1;
}

/** Cuts `struct DifferenceArray { ... };` out of the template so the code panel shows only the struct. */
export function extractStruct(template: string): string {
	const lines = template.split('\n');
	const start = lines.findIndex((l) => l.startsWith('struct DifferenceArray'));
	if (start < 0) return template;
	const end = lines.findIndex((l, k) => k > start && l.startsWith('};'));
	return lines.slice(start, end < 0 ? undefined : end + 1).join('\n');
}

/** O(n·q) reference: apply every update cell by cell (returns positions: a[1..n]). */
export function bruteForce(start: number[], updates: Update[]): number[] {
	const a = [...start];
	for (const { l, r, x } of updates) for (let i = l; i <= r; i++) a[i - 1] += x;
	return a;
}

/** diff[i] - (cur[i] - cur[i-1]) would be 0 everywhere if invariant (I) holds; returns the cells where it fails. */
export function brokenCells(diff: number[], cur: number[]): number[] {
	const out: number[] = [];
	for (let i = 0; i < cur.length; i++) if (diff[i] !== cur[i] - (i > 0 ? cur[i - 1] : 0)) out.push(i);
	return out;
}

export type InputError =
	| { code: 'n' }
	| { code: 'start'; count: number }
	| { code: 'value' }
	| { code: 'syntax'; k: number }
	| { code: 'range'; k: number }
	| { code: 'x'; k: number }
	| { code: 'count' };

export type ParseResult = { ok: true; input: DiffInput } | { ok: false; error: InputError };

const numbers = (text: string) =>
	text
		.split(/[\s,]+/)
		.filter(Boolean)
		.map(Number);

/** Validates the three text fields. Never throws; errors carry a code so the page can show them in its language. */
export function parseInput(nText: string, startText: string, updatesText: string): ParseResult {
	const n = Number(nText.trim());
	if (!Number.isInteger(n) || n < 1 || n > MAX_N) return { ok: false, error: { code: 'n' } };

	let start = Array<number>(n).fill(0);
	const startNums = numbers(startText);
	if (startNums.length > 0) {
		if (startNums.length !== n) return { ok: false, error: { code: 'start', count: startNums.length } };
		if (startNums.some((v) => !Number.isInteger(v) || Math.abs(v) > MAX_ABS)) return { ok: false, error: { code: 'value' } };
		start = startNums;
	}

	const parts = updatesText
		.split(/[;\n]+/)
		.map((p) => p.trim())
		.filter(Boolean);
	if (parts.length > MAX_UPDATES) return { ok: false, error: { code: 'count' } };
	const updates: Update[] = [];
	for (let k = 0; k < parts.length; k++) {
		const nums = numbers(parts[k]);
		if (nums.length !== 3 || nums.some((v) => !Number.isInteger(v))) return { ok: false, error: { code: 'syntax', k: k + 1 } };
		const [l, r, x] = nums;
		if (l < 1 || r > n || l > r + 1) return { ok: false, error: { code: 'range', k: k + 1 } };
		if (Math.abs(x) > MAX_ABS) return { ok: false, error: { code: 'x', k: k + 1 } };
		updates.push({ l, r, x });
	}
	return { ok: true, input: { n, start, fromArray: start.some((v) => v !== 0), updates } };
}

export const inputErrors: Messages = {
	en: {
		n: `n must be a whole number from 1 to ${MAX_N}.`,
		start: `The start array has {count} numbers but n = {n}. Leave it empty for all zeros, or give exactly n numbers.`,
		value: `Start values must be whole numbers between -${MAX_ABS} and ${MAX_ABS}.`,
		syntax: 'Update {k}: write three whole numbers "l r x", and separate updates with ";".',
		range: 'Update {k}: need 1 ≤ l, r ≤ n = {n}, and l ≤ r + 1 (1-based, inclusive).',
		x: `Update {k}: x must be between -${MAX_ABS} and ${MAX_ABS}.`,
		count: `At most ${MAX_UPDATES} updates, so the picture stays readable.`,
	},
	vi: {
		n: `n phải là số nguyên từ 1 đến ${MAX_N}.`,
		start: 'Mảng ban đầu có {count} số nhưng n = {n}. Để trống nếu toàn số 0, hoặc nhập đúng n số.',
		value: `Giá trị ban đầu phải là số nguyên trong khoảng -${MAX_ABS}..${MAX_ABS}.`,
		syntax: 'Cập nhật thứ {k}: cần ba số nguyên "l r x", các cập nhật cách nhau bởi dấu ";".',
		range: 'Cập nhật thứ {k}: cần 1 ≤ l, r ≤ n = {n} và l ≤ r + 1 (đánh số từ 1, lấy cả hai đầu).',
		x: `Cập nhật thứ {k}: x phải nằm trong khoảng -${MAX_ABS}..${MAX_ABS}.`,
		count: `Tối đa ${MAX_UPDATES} cập nhật để hình vẽ còn dễ đọc.`,
	},
};

export function errorText(lang: Lang, error: InputError, n: number): string {
	return format(inputErrors[lang][error.code], { ...error, n } as Record<string, string | number>);
}

export const formatUpdates = (updates: Update[]) => updates.map((u) => `${u.l} ${u.r} ${u.x}`).join('; ');

export function* differenceArray(input: DiffInput, code: string): Generator<Step<DiffState>> {
	const { n, start, fromArray, updates } = input;
	const lines = {
		ctorZero: lineOf(code, 'explicit DifferenceArray(int n)'),
		ctorFromArray: lineOf(code, 'explicit DifferenceArray(const vector'),
		ctorArray: lineOf(code, 'diff[i] = a[i] - (i > 1'),
		markL: lineOf(code, 'diff[l] += x'),
		markR: lineOf(code, 'diff[r + 1] -= x'),
		running: lineOf(code, 'long long running = 0'),
		add: lineOf(code, 'running += diff[i]'),
		ret: lineOf(code, 'return a;'),
	};
	const diff = Array<number>(n + 1).fill(0);
	const cur = [...start];
	const built: (number | null)[] = Array(n).fill(null);
	let running = 0;
	const snap = (phase: Phase, extra: Partial<DiffState> = {}): DiffState => ({
		phase,
		n,
		diff: [...diff],
		cur: [...cur],
		updates: updates.map((u) => ({ ...u })),
		k: -1,
		touched: -1,
		i: -1,
		built: [...built],
		running,
		...extra,
	});

	// 1. Construction.
	if (!fromArray) {
		yield { state: snap('init'), line: lines.ctorZero, msg: 'init.zero', vars: { n, 'diff.size()': n + 2 }, args: { size: n + 1 } };
	} else {
		yield { state: snap('init'), line: lines.ctorFromArray, msg: 'init.array', vars: { n, 'diff.size()': n + 2 }, args: { size: n + 1 } };
		for (let p = 0; p < n; p++) {
			const prev = p > 0 ? start[p - 1] : 0;
			diff[p] = start[p] - prev;
			yield {
				state: snap('start', { touched: p }),
				line: lines.ctorArray,
				msg: p === 0 ? 'start.first' : 'start.cell',
				vars: { i: p + 1, 'a[i]': start[p], 'diff[i]': diff[p] },
				args: { prev, p, ai: start[p], di: diff[p] },
			};
		}
	}

	// 2. Range updates: two cell writes each.
	for (let k = 0; k < updates.length; k++) {
		const { l, r, x } = updates[k];
		const pl = l - 1; // position of diff[l]
		const pr1 = r; // position of diff[r + 1]
		for (let i = l; i <= r; i++) cur[i - 1] += x;
		diff[pl] += x;
		yield {
			state: snap('mark-l', { k, touched: pl }),
			line: lines.markL,
			msg: l > r ? 'mark-l.empty' : r < n ? 'mark-l' : 'mark-l.last',
			vars: { l, r, x, 'diff[l]': diff[pl] },
			args: { k: k + 1, r1: r + 1, dl: diff[pl] },
		};
		diff[pr1] -= x;
		yield {
			state: snap('mark-r', { k, touched: pr1 }),
			line: lines.markR,
			msg: l > r ? 'mark-r.empty' : r === n ? 'mark-r.spare' : 'mark-r',
			vars: { l, r, x, 'diff[r + 1]': diff[pr1] },
			args: { r1: r + 1, len: r - l + 1, dr: diff[pr1] },
		};
	}

	// 3. Rebuild with one prefix pass.
	yield { state: snap('build-init'), line: lines.running, msg: 'build.init', vars: { running } };
	for (let i = 0; i < n; i++) {
		const before = running;
		running += diff[i];
		built[i] = running;
		yield {
			state: snap('build', { i }),
			line: lines.add,
			msg: 'build.step',
			vars: { i: i + 1, 'diff[i]': diff[i], running, 'a[i]': running },
			args: { before, d: diff[i] < 0 ? `- ${-diff[i]}` : `+ ${diff[i]}`, ai: running },
		};
	}

	// 4. Compare with the brute force.
	const brute = bruteForce(start, updates);
	const same = brute.every((v, i) => v === built[i]);
	yield {
		state: snap('check', { i: n }),
		line: lines.ret,
		msg: same ? 'check.ok' : 'check.bad',
		vars: { n, q: updates.length },
		args: { cells: updates.reduce((s, u) => s + (u.r - u.l + 1), 0), marks: 2 * updates.length },
	};
}

export const messages: Messages = {
	en: {
		'init.zero': 'Start from n = {n} zeros. diff[1..n + 1] has {size} cells (diff[0] is unused); the last one, diff[{size}], is the spare cell.',
		'init.array': 'Start from a non-zero array. diff[1..n + 1] gets {size} cells and is filled with the differences of a.',
		'start.first': 'diff[1] = a[1] - 0 = {di} (treat a[0] as 0).',
		'start.cell': 'diff[{i}] = a[{i}] - a[{p}] = {ai} - {prev} = {di}.',
		'mark-l': 'Update {k}: add {x} to a[{l}..{r}]. The effect starts at l: diff[{l}] += {x}, now {dl}. For a moment diff[{r1}] ≠ cur[{r1}] − cur[{r}] (red): the stop mark is still missing.',
		'mark-l.last': 'Update {k}: add {x} to a[{l}..{r}]. The effect starts at l: diff[{l}] += {x}, now {dl}. The range runs to the end, so no real cell needs a stop mark.',
		'mark-l.empty': 'Update {k}: l = {l} = r + 1, an empty range. For a moment diff[{l}] += {x}, now {dl}…',
		'mark-r': 'The effect stops right after r: diff[{r1}] -= {x}, now {dr}. Two cells of diff changed, however long the range is (here {len}); diff again matches cur everywhere.',
		'mark-r.spare': 'The range ends at the last index, so the stop mark goes to the spare cell: diff[{r1}] -= {x}, now {dr}. The rebuild never reads it.',
		'mark-r.empty': '…and diff[{r1}] -= {x} cancels it in the same cell: an empty range changes nothing.',
		'build.init': 'All updates are marked. Rebuild with one prefix pass: running = 0.',
		'build.step': 'i = {i}: running = {before} {d} = {running}, so a[{i}] = {ai}. It needs only a[{i}−1] and diff[{i}].',
		'check.ok': 'Done. The brute force (adding x to every cell of every range) gives the same array: {cells} cell writes there, {marks} marks + {n} additions here. Small inputs hide the gain: with n = q = 2·10⁵ it is up to 4·10¹⁰ writes against 6·10⁵.',
		'check.bad': 'The rebuilt array differs from the brute force in the red cells.',
	},
	vi: {
		'init.zero': 'Bắt đầu từ n = {n} số 0. diff[1..n + 1] có {size} ô (diff[0] không dùng); ô cuối diff[{size}] là ô dự phòng.',
		'init.array': 'Bắt đầu từ một mảng khác 0. diff[1..n + 1] có {size} ô và được điền bằng hiệu của a.',
		'start.first': 'diff[1] = a[1] - 0 = {di} (coi a[0] = 0).',
		'start.cell': 'diff[{i}] = a[{i}] - a[{p}] = {ai} - {prev} = {di}.',
		'mark-l': 'Cập nhật {k}: cộng {x} vào a[{l}..{r}]. Hiệu ứng bắt đầu tại l: diff[{l}] += {x}, thành {dl}. Tạm thời diff[{r1}] ≠ cur[{r1}] − cur[{r}] (màu đỏ): còn thiếu dấu kết thúc.',
		'mark-l.last': 'Cập nhật {k}: cộng {x} vào a[{l}..{r}]. Hiệu ứng bắt đầu tại l: diff[{l}] += {x}, thành {dl}. Đoạn chạy tới cuối mảng, nên không ô thật nào cần dấu kết thúc.',
		'mark-l.empty': 'Cập nhật {k}: l = {l} = r + 1, đoạn rỗng. Trong chốc lát diff[{l}] += {x}, thành {dl}…',
		'mark-r': 'Hiệu ứng dừng ngay sau r: diff[{r1}] -= {x}, thành {dr}. Chỉ hai ô của diff thay đổi, dù đoạn dài bao nhiêu (ở đây là {len}); diff lại khớp với cur ở mọi vị trí.',
		'mark-r.spare': 'Đoạn kết thúc ở chỉ số cuối, nên dấu kết thúc rơi vào ô dự phòng: diff[{r1}] -= {x}, thành {dr}. Lượt dựng lại không bao giờ đọc ô này.',
		'mark-r.empty': '…và diff[{r1}] -= {x} triệt tiêu ngay trong cùng ô: đoạn rỗng không thay đổi gì.',
		'build.init': 'Đã đánh dấu xong mọi cập nhật. Dựng lại bằng một lượt tiền tố: running = 0.',
		'build.step': 'i = {i}: running = {before} {d} = {running}, nên a[{i}] = {ai}. Chỉ cần a[{i}−1] và diff[{i}].',
		'check.ok': 'Xong. Vét cạn (cộng x vào từng ô của từng đoạn) cho cùng mảng: bên đó ghi {cells} ô, bên này {marks} dấu + {n} phép cộng. Dữ liệu nhỏ che mất lợi ích: với n = q = 2·10⁵, đó là tới 4·10¹⁰ lần ghi so với 6·10⁵.',
		'check.bad': 'Mảng dựng lại khác kết quả vét cạn ở các ô màu đỏ.',
	},
};

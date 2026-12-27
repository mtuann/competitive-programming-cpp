import type { Messages, Step } from '../kit/types';
import { plural } from '../kit/types';

export const EXAMPLE_VALUES = [2, 1, 3, 4, 5, 7, 6, 8];

export interface FenwickState {
	/** Underlying array, 1-based: a[0] is unused. */
	a: number[];
	/** Fenwick array, 1-based: bit[0] is unused. */
	bit: number[];
	/** Index currently being touched (0 = none). */
	idx: number;
	/** Fenwick indices already touched by this operation, in order. */
	path: number[];
	/** Array positions covered by the answer so far (queries) or changed (updates). */
	covered: [number, number] | null;
	/** Array position that was just changed by an update. */
	changed: number;
	/** Running answer for prefix queries. */
	result: number | null;
}

export const lowbit = (x: number) => x & -x;

/** Builds the Fenwick array the same way repeated add() calls would. */
export function buildBit(values: number[]): number[] {
	const n = values.length;
	const bit = Array<number>(n + 1).fill(0);
	for (let i = 1; i <= n; i += 1) {
		bit[i] += values[i - 1];
		const j = i + lowbit(i);
		if (j <= n) bit[j] += bit[i];
	}
	return bit;
}

/** 1-based line of the first line in `code` containing `needle` (0 when absent). */
export function lineOf(code: string, needle: string): number {
	const lines = code.split('\n');
	const i = lines.findIndex((l) => l.includes(needle));
	return i + 1;
}

/** Extracts the `struct Fenwick { ... };` block from the template so the code panel stays in sync with the repo. */
export function extractStruct(template: string): string {
	const start = template.indexOf('struct Fenwick');
	const end = template.indexOf('\n};', start);
	if (start < 0 || end < 0) return template;
	return template.slice(start, end + 3);
}

function snapshot(
	a: number[],
	bit: number[],
	extra: Partial<FenwickState> = {},
): FenwickState {
	return {
		a: [...a],
		bit: [...bit],
		idx: 0,
		path: [],
		covered: null,
		changed: 0,
		result: null,
		...extra,
	};
}

export function* prefixQuery(values: number[], r: number, code: string): Generator<Step<FenwickState>> {
	const a = [0, ...values];
	const bit = buildBit(values);
	const lines = {
		start: lineOf(code, 'long long result = 0'),
		loop: lineOf(code, 'idx -= idx & -idx'),
		add: lineOf(code, 'result += bit[idx]'),
		ret: lineOf(code, 'return result'),
	};
	let result = 0;
	const path: number[] = [];
	yield { state: snapshot(a, bit, { result }), line: lines.start, msg: 'q.start', vars: { r, result } };

	let idx = r;
	while (idx > 0) {
		const lb = lowbit(idx);
		const left = idx - lb + 1;
		path.push(idx);
		yield {
			state: snapshot(a, bit, { idx, path: [...path], covered: [idx + 1, r], result }),
			line: lines.loop,
			msg: 'q.visit',
			vars: { idx, lowbit: lb, left, right: idx, result },
		};
		result += bit[idx];
		yield {
			state: snapshot(a, bit, { idx, path: [...path], covered: [left, r], result }),
			line: lines.add,
			msg: 'q.add',
			vars: { idx, [`bit[${idx}]`]: bit[idx], left, right: idx, result },
		};
		const next = idx - lb;
		yield {
			state: snapshot(a, bit, { idx, path: [...path], covered: [left, r], result }),
			line: lines.loop,
			msg: next > 0 ? 'q.jump' : 'q.jumpEnd',
			vars: { idx, lowbit: lb, next, result },
		};
		idx = next;
	}
	yield {
		state: snapshot(a, bit, { path: [...path], covered: r > 0 ? [1, r] : null, result }),
		line: lines.ret,
		msg: 'q.done',
		vars: { r, result, touched: path.length },
		args: { blocks: plural(path.length, 'block'), cells: plural(r, 'array cell') },
	};
}

export function* pointAdd(values: number[], i: number, delta: number, code: string): Generator<Step<FenwickState>> {
	const n = values.length;
	const a = [0, ...values];
	const bit = buildBit(values);
	const lines = {
		header: lineOf(code, 'void add('),
		loop: lineOf(code, 'idx += idx & -idx'),
		add: lineOf(code, 'bit[idx] += delta'),
	};
	const path: number[] = [];
	a[i] += delta;
	yield { state: snapshot(a, bit, { changed: i }), line: lines.header, msg: 'u.start', vars: { i, delta, [`a[${i}]`]: a[i] } };

	let idx = i;
	while (idx <= n) {
		const lb = lowbit(idx);
		const left = idx - lb + 1;
		path.push(idx);
		yield {
			state: snapshot(a, bit, { idx, path: [...path], changed: i }),
			line: lines.loop,
			msg: 'u.visit',
			vars: { idx, lowbit: lb, left, right: idx, i },
		};
		bit[idx] += delta;
		yield {
			state: snapshot(a, bit, { idx, path: [...path], changed: i }),
			line: lines.add,
			msg: 'u.add',
			vars: { idx, delta, [`bit[${idx}]`]: bit[idx], left, right: idx },
			args: { value: bit[idx] },
		};
		const next = idx + lb;
		yield {
			state: snapshot(a, bit, { idx, path: [...path], changed: i }),
			line: lines.loop,
			msg: next <= n ? 'u.jump' : 'u.jumpEnd',
			vars: { idx, lowbit: lb, next, n },
		};
		idx = next;
	}
	yield {
		state: snapshot(a, bit, { path: [...path], changed: i }),
		msg: 'u.done',
		vars: { i, delta, touched: path.length },
		args: { blocks: plural(path.length, 'block') },
	};
}

export const messages: Messages = {
	en: {
		'q.start': 'Prefix query sum(1..{r}): start with result = 0 and idx = {r}.',
		'q.visit': 'bit[{idx}] stores the block [{left}, {right}] (length lowbit({idx}) = {lowbit}).',
		'q.add': 'Add bit[{idx}]: result = {result}. Positions [{left}, …] of the prefix are now accounted for.',
		'q.jump': 'Strip that block: idx = {idx} − {lowbit} = {next}. The next block ends right before it.',
		'q.jumpEnd': 'idx = {idx} − {lowbit} = 0, so the whole prefix is covered.',
		'q.done': 'sum(1..{r}) = {result}, using only {blocks} instead of {cells}.',
		'u.start': 'Point update: a[{i}] += {delta}. Every block that contains position {i} must change too.',
		'u.visit': 'bit[{idx}] covers [{left}, {right}], which contains position {i}.',
		'u.add': 'bit[{idx}] += {delta} → {value}.',
		'u.jump': 'Climb to the next block that also contains it: idx = {idx} + {lowbit} = {next}.',
		'u.jumpEnd': 'idx = {idx} + {lowbit} = {next} > n = {n}: no larger block exists. Done.',
		'u.done': 'Updated {blocks}. Every later prefix query sees the change.',
	},
	vi: {
		'q.start': 'Truy vấn tổng tiền tố sum(1..{r}): bắt đầu với result = 0 và idx = {r}.',
		'q.visit': 'bit[{idx}] lưu tổng của khối [{left}, {right}] (độ dài lowbit({idx}) = {lowbit}).',
		'q.add': 'Cộng bit[{idx}]: result = {result}. Các vị trí [{left}, …] của tiền tố đã được tính.',
		'q.jump': 'Bỏ khối vừa dùng: idx = {idx} − {lowbit} = {next}. Khối tiếp theo kết thúc ngay trước nó.',
		'q.jumpEnd': 'idx = {idx} − {lowbit} = 0, toàn bộ tiền tố đã được phủ.',
		'q.done': 'sum(1..{r}) = {result}, chỉ dùng {touched} khối thay vì {r} ô của mảng.',
		'u.start': 'Cập nhật điểm: a[{i}] += {delta}. Mọi khối chứa vị trí {i} cũng phải thay đổi.',
		'u.visit': 'bit[{idx}] phủ đoạn [{left}, {right}], đoạn này chứa vị trí {i}.',
		'u.add': 'bit[{idx}] += {delta} → {value}.',
		'u.jump': 'Leo lên khối lớn hơn tiếp theo cũng chứa vị trí đó: idx = {idx} + {lowbit} = {next}.',
		'u.jumpEnd': 'idx = {idx} + {lowbit} = {next} > n = {n}: không còn khối nào lớn hơn. Xong.',
		'u.done': 'Đã cập nhật {touched} khối. Mọi truy vấn tiền tố sau đó đều thấy thay đổi.',
	},
};

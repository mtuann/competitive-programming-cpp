import type { Messages, Step } from '../kit/types';
import { plural } from '../kit/types';

/** Which template is being traced: first index where good(i) holds, or last index where it fails. */
export type Variant = 'first' | 'last';

/** Default input: a sorted array with a run of equal values, so "first position ≥ x" is not trivial. */
export const EXAMPLE_VALUES = [1, 3, 3, 5, 7, 7, 7, 9, 12, 15];
export const EXAMPLE_TARGET = 7;

export interface BinarySearchState {
	a: number[];
	x: number;
	variant: Variant;
	/** Bad endpoint (index), starts at the virtual index -1. */
	l: number;
	/** Good endpoint (index), starts at the virtual index n. */
	r: number;
	/** Index probed in this iteration, or null. */
	mid: number | null;
	/** Predicate results observed so far: index -> good(index). */
	checked: Record<number, boolean>;
	/** Index returned by the template once the loop ends. */
	answer: number | null;
}

/** 1-based line of the first line in `code` containing `needle` (0 when absent). */
export function lineOf(code: string, needle: string): number {
	return code.split('\n').findIndex((l) => l.includes(needle)) + 1;
}

/** Extracts one top-level function (from its signature to the closing brace at column 0). */
export function extractFunction(template: string, signature: string): string {
	const start = template.indexOf(signature);
	const end = template.indexOf('\n}', start);
	if (start < 0 || end < 0) return template;
	return template.slice(start, end + 2);
}

export const isGood = (a: number[], x: number, i: number) => a[i] >= x;

export function* search(a: number[], x: number, variant: Variant, code: string): Generator<Step<BinarySearchState>> {
	const n = a.length;
	const lines = {
		header: lineOf(code, variant === 'first' ? 'first_true(' : 'last_false('),
		loop: lineOf(code, 'while (r - l > 1)'),
		check: lineOf(code, 'if (is_good(mid))'),
		goRight: lineOf(code, 'r = mid;'),
		goLeft: lineOf(code, 'l = mid;'),
		ret: lineOf(code, variant === 'first' ? 'return r;' : 'return l;'),
	};
	let l = -1;
	let r = n;
	const checked: Record<number, boolean> = {};
	const snap = (mid: number | null, answer: number | null = null): BinarySearchState => ({
		a: [...a],
		x,
		variant,
		l,
		r,
		mid,
		checked: { ...checked },
		answer,
	});

	yield {
		state: snap(null),
		line: lines.header,
		msg: variant === 'first' ? 'start.first' : 'start.last',
		vars: { l, r, x },
		args: { n },
	};

	while (r - l > 1) {
		const mid = l + Math.floor((r - l) / 2);
		const good = isGood(a, x, mid);
		checked[mid] = good;
		yield {
			state: snap(mid),
			line: lines.check,
			msg: good ? 'mid.good' : 'mid.bad',
			vars: { l, r, mid, [`a[${mid}]`]: a[mid] },
			args: { x, value: a[mid] },
		};
		if (good) r = mid;
		else l = mid;
		yield {
			state: snap(mid),
			line: good ? lines.goRight : lines.goLeft,
			msg: good ? 'move.r' : 'move.l',
			vars: { l, r, mid, 'r - l': r - l },
		};
	}

	const answer = variant === 'first' ? r : l;
	const found = variant === 'first' ? r < n : l >= 0;
	yield {
		state: snap(null),
		line: lines.loop,
		msg: 'stop',
		vars: { l, r, 'r - l': r - l },
	};
	yield {
		state: snap(null, answer),
		line: lines.ret,
		msg: `${variant}.${found ? 'found' : 'none'}`,
		vars: { [variant === 'first' ? 'return r' : 'return l']: answer },
		args: { x, answer, n, probes: Object.keys(checked).length, probesText: plural(Object.keys(checked).length, 'probe'), sizeText: plural(n, 'element'), value: found ? a[answer] : '' },
	};
}

export const messages: Messages = {
	en: {
		'start.first':
			'Find the first index i with a[i] ≥ {x}. Start with l = −1 (virtual bad, "−∞") and r = {n} (virtual good, "+∞"): the answer is always inside (l, r].',
		'start.last':
			'Find the last index i with a[i] < {x}. Start with l = −1 (virtual bad, "−∞") and r = {n} (virtual good, "+∞"): the last bad index is always in [l, r).',
		'mid.good': 'mid = l + (r − l) / 2 = {mid}. a[{mid}] = {value} ≥ {x}, so good({mid}) is true.',
		'mid.bad': 'mid = l + (r − l) / 2 = {mid}. a[{mid}] = {value} < {x}, so good({mid}) is false.',
		'move.r': 'mid is good, so every index after it is good too: move r = {mid}. The right half is discarded.',
		'move.l': 'mid is bad, so every index before it is bad too: move l = {mid}. The left half is discarded.',
		stop: 'r − l = 1: l and r are neighbors, so the boundary between bad and good is exactly between them.',
		'first.found': 'Return r = {answer}: a[{answer}] = {value} is the first value ≥ {x}. Only {probesText} for {sizeText}.',
		'first.none': 'Return r = {n} = n: no element is ≥ {x}, so the answer is "past the end" (like lower_bound returning end()).',
		'last.found': 'Return l = {answer}: a[{answer}] = {value} is the last value < {x}. Only {probesText} for {sizeText}.',
		'last.none': 'Return l = −1: no element is < {x}, so there is no bad index inside the array.',
	},
	vi: {
		'start.first':
			'Tìm chỉ số i đầu tiên có a[i] ≥ {x}. Bắt đầu với l = −1 (vị trí ảo luôn sai, "−∞") và r = {n} (vị trí ảo luôn đúng, "+∞"): đáp án luôn nằm trong (l, r].',
		'start.last':
			'Tìm chỉ số i cuối cùng có a[i] < {x}. Bắt đầu với l = −1 (vị trí ảo luôn sai, "−∞") và r = {n} (vị trí ảo luôn đúng, "+∞"): chỉ số sai cuối cùng luôn nằm trong [l, r).',
		'mid.good': 'mid = l + (r − l) / 2 = {mid}. a[{mid}] = {value} ≥ {x}, nên good({mid}) đúng.',
		'mid.bad': 'mid = l + (r − l) / 2 = {mid}. a[{mid}] = {value} < {x}, nên good({mid}) sai.',
		'move.r': 'mid đúng nên mọi chỉ số sau nó cũng đúng: gán r = {mid}. Bỏ nửa bên phải.',
		'move.l': 'mid sai nên mọi chỉ số trước nó cũng sai: gán l = {mid}. Bỏ nửa bên trái.',
		stop: 'r − l = 1: l và r đứng cạnh nhau, ranh giới giữa sai và đúng nằm đúng giữa hai vị trí này.',
		'first.found': 'Trả về r = {answer}: a[{answer}] = {value} là giá trị đầu tiên ≥ {x}. Chỉ cần {probes} lần thử cho {n} phần tử.',
		'first.none': 'Trả về r = {n} = n: không có phần tử nào ≥ {x}, nên đáp án là "sau cuối mảng" (giống lower_bound trả về end()).',
		'last.found': 'Trả về l = {answer}: a[{answer}] = {value} là giá trị cuối cùng < {x}. Chỉ cần {probes} lần thử cho {n} phần tử.',
		'last.none': 'Trả về l = −1: không có phần tử nào < {x}, nên trong mảng không có chỉ số sai nào.',
	},
};

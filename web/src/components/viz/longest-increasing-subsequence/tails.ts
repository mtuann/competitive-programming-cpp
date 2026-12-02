/**
 * Demo for the Longest Increasing Subsequence page: the tails array with lower_bound, running the
 * template's own function lis_length (templates/dp/lis.cpp) on the array-pointers engine. The page's
 * static step figures pick steps of this same generator (figures.ts).
 */
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import template from '../../../../../templates/dp/lis.cpp?raw';
import { extractBlock, lineFinder, parseIntList, randInt, type EngineDemo } from '../kit/stepper/demo';
import { apErrors, apLabels } from '../engines/array-pointers/labels';
import type { ApFrame } from '../engines/array-pointers/types';

export const TAILS_CODE = extractBlock(template, 'int lis_length');
/** CSES 1145 sample: the worked example of the page. */
export const LIS_EXAMPLE = [7, 3, 5, 3, 6, 2, 9, 8];

/** First index with t[k] >= x (std::lower_bound on a sorted array). */
export const lowerBound = (t: number[], x: number) => {
	let lo = 0;
	let hi = t.length;
	while (lo < hi) {
		const mid = (lo + hi) >> 1;
		if (t[mid] < x) lo = mid + 1;
		else hi = mid;
	}
	return lo;
};

/** One record per element: where it landed, what it replaced, and tails afterwards. */
export interface TailsEvent {
	i: number;
	x: number;
	k: number;
	old: number | null;
	tails: number[];
}

/** The whole run of lis_length (strict): events, final tails and the answer. */
export function tailsRun(a: number[]) {
	const tails: number[] = [];
	const events: TailsEvent[] = [];
	a.forEach((x, i) => {
		const k = lowerBound(tails, x);
		const old = k < tails.length ? tails[k] : null;
		if (k === tails.length) tails.push(x);
		else tails[k] = x;
		events.push({ i, x, k, old, tails: [...tails] });
	});
	return { events, tails: [...tails], length: tails.length, endLen: events.map((e) => e.k + 1) };
}

/** O(n^2) reference: dp[i] = LIS ending at a[i]. */
export function lisEndingAt(a: number[]): number[] {
	const dp = a.map(() => 1);
	for (let i = 0; i < a.length; i++) for (let j = 0; j < i; j++) if (a[j] < a[i]) dp[i] = Math.max(dp[i], dp[j] + 1);
	return dp;
}

const text = {
	en: { a: 'array a', tails: 'tails (smallest end per length)', len: 'k + 1 = LIS ending at a[i]', cur: 'x = a[i] being placed', less: 'tails < x: x can follow them', landed: 'slot k = lower_bound', newcell: 'appended: a longer subsequence', seen: 'already read' },
	vi: { a: 'mảng a', tails: 'tails (phần tử cuối nhỏ nhất theo độ dài)', len: 'k + 1 = LIS kết thúc tại a[i]', cur: 'x = a[i] đang được đặt', less: 'các tail < x: x nối được sau chúng', landed: 'ô k = lower_bound', newcell: 'thêm vào cuối: dãy dài hơn', seen: 'đã đọc' },
} satisfies Record<Lang, Record<string, string>>;

export function* tailsSteps(a: number[], lang: Lang, code = TAILS_CODE): Generator<Step<ApFrame>> {
	const t = text[lang];
	const line = lineFinder(code);
	const L = { init: line('vector<long long> tails;'), search: line('lower_bound(tails.begin(), tails.end(), x)'), push: line('tails.push_back(x)'), replace: line('else *it = x;'), ret: line('return tails.size()') };
	const tails: number[] = [];
	const endLen: (number | string)[] = a.map(() => '·');

	const frame = (i: number, k: number, phase: 'search' | 'write' | 'idle', pushed = false): ApFrame => {
		const aMarks: Record<number, Mark | undefined> = {};
		for (let j = 0; j < i; j++) aMarks[j] = 'visited';
		if (i >= 0 && i < a.length) aMarks[i] = 'active';
		const tMarks: Record<number, Mark | undefined> = {};
		if (phase === 'search') for (let j = 0; j < k; j++) tMarks[j] = 'range';
		if (phase === 'write') tMarks[k] = pushed ? 'done' : 'active';
		const lenMarks: Record<number, Mark | undefined> = {};
		if (phase === 'write') lenMarks[i] = 'done';
		return {
			rows: [
				{ title: t.a, values: [...a], marks: aMarks, pointers: i >= 0 && i < a.length ? [{ at: i, label: 'i', mark: 'active' }] : [] },
				{
					title: t.tails,
					values: [...tails],
					marks: tMarks,
					pointers: phase === 'idle' || k >= tails.length ? [] : [{ at: k, label: 'k', mark: phase === 'write' && pushed ? 'done' : 'active' }],
					brackets: phase === 'search' && k > 0 ? [{ from: 0, to: k - 1, label: `< ${a[i]}`, mark: 'range' }] : [],
					empty: apLabels[lang].empty,
				},
				{ title: t.len, values: [...endLen], marks: lenMarks },
			],
			stats: [
				{ label: 'i', value: i >= 0 && i < a.length ? i : '—' },
				{ label: 'x', value: i >= 0 && i < a.length ? a[i] : '—' },
				{ label: 'tails.size()', value: tails.length, mark: 'done' },
			],
			legend: [
				{ mark: 'active', label: t.cur },
				{ mark: 'range', label: t.less },
				{ mark: 'done', label: t.newcell },
				{ mark: 'visited', label: t.seen },
			],
		};
	};

	yield { state: frame(-1, 0, 'idle'), line: L.init, msg: 'init', vars: { n: a.length } };
	for (let i = 0; i < a.length; i++) {
		const x = a[i];
		const k = lowerBound(tails, x);
		yield {
			state: frame(i, k, 'search'),
			line: L.search,
			msg: k === 0 ? 'search.zero' : k === tails.length ? 'search.all' : 'search',
			vars: { i, x, k },
			args: { prev: k > 0 ? tails[k - 1] : 0, len: k },
		};
		if (k === tails.length) {
			tails.push(x);
			endLen[i] = k + 1;
			yield { state: frame(i, k, 'write', true), line: L.push, msg: 'push', vars: { i, x, k, 'tails.size()': tails.length }, args: { len: tails.length } };
		} else {
			const old = tails[k];
			tails[k] = x;
			endLen[i] = k + 1;
			yield {
				state: frame(i, k, 'write'),
				line: L.replace,
				msg: old === x ? 'replace.same' : 'replace',
				vars: { i, x, k, 'tails.size()': tails.length },
				args: { old, k1: k + 1, len: tails.length },
			};
		}
	}
	yield { state: frame(a.length, 0, 'idle'), line: L.ret, msg: 'done', vars: { 'tails.size()': tails.length }, args: { len: tails.length, list: tails.join(', ') } };
}

export const tailsMessages: Messages = {
	en: {
		init: 'tails starts empty. tails[k] will always hold the smallest value that can end an increasing subsequence of length k + 1 among the elements read so far.',
		'search.zero': 'x = a[{i}] = {x}. lower_bound finds the first tail ≥ {x}: k = 0. No tail is smaller than {x}, so {x} can only start a subsequence of length 1.',
		search: 'x = a[{i}] = {x}. lower_bound finds the first tail ≥ {x}: k = {k}. The tails left of it are < {x}, so {x} can follow a subsequence of length {len} that ends with {prev}.',
		'search.all': 'x = a[{i}] = {x}. Every tail is < {x}, so lower_bound returns the end: k = {k} = tails.size(). {x} can follow the longest subsequence (length {len}, ending with {prev}).',
		push: 'Append {x}: there is now an increasing subsequence of length {len}. The LIS ending at a[{i}] has length k + 1 = {len}.',
		replace: 'tails[{k}] = {old} ≥ {x}: a subsequence of length {k1} can now end with the smaller value {x}, which leaves more room for later values. Replace {old} by {x}; tails.size() stays {len}.',
		'replace.same': 'tails[{k}] is already {x}: writing {x} again changes nothing. An equal value cannot follow {x} in a strictly increasing subsequence, which is why lower_bound (≥) and not upper_bound (>) is used.',
		done: 'Done: the LIS has length {len} = tails.size(). The final tails [{list}] is not necessarily a subsequence of a: only its size is the answer.',
	},
	vi: {
		init: 'tails bắt đầu rỗng. tails[k] luôn giữ giá trị nhỏ nhất có thể làm phần tử cuối của một dãy con tăng độ dài k + 1 trong các phần tử đã đọc.',
		'search.zero': 'x = a[{i}] = {x}. lower_bound tìm tail đầu tiên ≥ {x}: k = 0. Không có tail nào nhỏ hơn {x}, nên {x} chỉ mở đầu được một dãy con độ dài 1.',
		search: 'x = a[{i}] = {x}. lower_bound tìm tail đầu tiên ≥ {x}: k = {k}. Các tail bên trái nó đều < {x}, nên {x} nối được sau một dãy con độ dài {len} kết thúc bằng {prev}.',
		'search.all': 'x = a[{i}] = {x}. Mọi tail đều < {x}, nên lower_bound trả về vị trí cuối: k = {k} = tails.size(). {x} nối được sau dãy con dài nhất (độ dài {len}, kết thúc bằng {prev}).',
		push: 'Thêm {x} vào cuối: giờ đã có một dãy con tăng độ dài {len}. LIS kết thúc tại a[{i}] có độ dài k + 1 = {len}.',
		replace: 'tails[{k}] = {old} ≥ {x}: một dãy con độ dài {k1} giờ có thể kết thúc bằng giá trị nhỏ hơn là {x}, chừa nhiều chỗ hơn cho các giá trị sau. Thay {old} bằng {x}; tails.size() vẫn là {len}.',
		'replace.same': 'tails[{k}] đã bằng {x}: ghi {x} lần nữa không đổi gì. Một giá trị bằng nhau không thể đứng sau {x} trong dãy con tăng ngặt, vì vậy ta dùng lower_bound (≥) chứ không dùng upper_bound (>).',
		done: 'Xong: LIS có độ dài {len} = tails.size(). Mảng tails cuối cùng [{list}] không nhất thiết là một dãy con của a: chỉ kích thước của nó là đáp án.',
	},
};

export const tailsDemo: EngineDemo<number[], ApFrame> = {
	id: 'lis-tails',
	code: TAILS_CODE,
	messages: tailsMessages,
	errors: apErrors,
	fields: [{ key: 'a', label: { en: 'Array a', vi: 'Mảng a' }, hint: { en: '1–16 integers in -99..99', vi: '1–16 số nguyên trong -99..99' } }],
	example: LIS_EXAMPLE,
	random: (rnd) => Array.from({ length: randInt(rnd, 6, 10) }, () => randInt(rnd, 1, 9)),
	format: (a) => ({ a: a.join(' ') }),
	parse: (raw) => parseIntList(raw.a ?? '', { min: -99, max: 99, maxCount: 16 }),
	run: (a, lang) => tailsSteps(a, lang),
};

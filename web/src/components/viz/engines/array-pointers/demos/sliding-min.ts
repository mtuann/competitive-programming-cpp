/** Demo: sliding-window minimum with a monotonic deque (templates/data-structures/monotonic-deque-min.cpp). */
import type { Mark } from '../../../kit/marks';
import type { Lang, Messages, Step } from '../../../kit/types';
import template from '../../../../../../../templates/data-structures/monotonic-deque-min.cpp?raw';
import { extractBlock, lineOf, parseIntList, randInt, type EngineDemo } from '../../../kit/stepper/demo';
import { apErrors, apLabels } from '../labels';
import type { ApFrame } from '../types';

export function slidingMinCode(src: string): string {
	return `${extractBlock(src, 'struct MonotonicMinDeque')}\n\n${extractBlock(src, 'vector<T> sliding_window_min')}`;
}
export const SLIDING_CODE = slidingMinCode(template);

export function bruteSlidingMin(a: number[], k: number): number[] {
	const out: number[] = [];
	for (let i = 0; i + k <= a.length; i++) out.push(Math.min(...a.slice(i, i + k)));
	return out;
}

const text = {
	en: { a: 'array a, window of size k', dq: 'deque dq (values increasing)', out: 'mins (under each window end)', inDq: 'in the deque', current: 'a[i] being pushed', popped: 'popped (dominated)', min: 'window minimum', gone: 'left the window' },
	vi: { a: 'mảng a, cửa sổ độ dài k', dq: 'deque dq (giá trị tăng dần)', out: 'mins (dưới đầu phải cửa sổ)', inDq: 'nằm trong deque', current: 'a[i] đang được đẩy vào', popped: 'bị loại (bị lấn át)', min: 'giá trị nhỏ nhất của cửa sổ', gone: 'đã rời cửa sổ' },
} satisfies Record<Lang, Record<string, string>>;

export interface SlidingInput {
	a: number[];
	k: number;
}

export function* slidingMin({ a, k }: SlidingInput, lang: Lang, code = SLIDING_CODE): Generator<Step<ApFrame>> {
	const n = a.length;
	const t = text[lang];
	const L = { push: lineOf(code, 'dq.emplace_back'), popBack: lineOf(code, 'dq.pop_back()'), expire: lineOf(code, 'dq.pop_front()'), emit: lineOf(code, 'mins.push_back'), init: lineOf(code, 'MonotonicMinDeque<T> dq;'), ret: lineOf(code, 'return mins;') };
	const dq: number[] = [];
	const mins: number[] = [];

	const frame = (i: number, extra: { popped?: number[]; expired?: number[]; emit?: boolean; final?: boolean } = {}): ApFrame => {
		const lo = Math.max(0, i - k + 1);
		const marks: Record<number, Mark | undefined> = {};
		for (let x = 0; x < lo && x <= i; x++) marks[x] = 'muted';
		for (const x of dq) marks[x] = 'candidate';
		for (const x of extra.popped ?? []) marks[x] = 'bad';
		for (const x of extra.expired ?? []) marks[x] = 'bad';
		if (i >= 0 && i < n) marks[i] = 'active';
		if (extra.emit && dq.length) marks[dq[0]] = 'done';
		const outMarks: Record<number, Mark | undefined> = {};
		if (extra.emit) outMarks[mins.length - 1] = 'done';
		if (extra.final) for (let x = 0; x < mins.length; x++) outMarks[x] = 'done';
		const dqMarks: Record<number, Mark | undefined> = Object.fromEntries(dq.map((_, p) => [p, 'candidate' as Mark]));
		if (extra.emit && dq.length) dqMarks[0] = 'done';
		return {
			rows: [
				{
					title: t.a,
					values: [...a],
					marks,
					pointers: i >= 0 && i < n ? [{ at: i, label: 'i', mark: 'active' }] : [],
					brackets: i >= 0 && i < n ? [{ from: lo, to: i, label: i + 1 >= k ? `[${lo}, ${i}]` : `${i + 1}/${k}`, mark: i + 1 >= k ? undefined : 'muted' }] : [],
				},
				{
					title: t.dq,
					values: dq.map((x) => a[x]),
					subs: dq.map((x) => `#${x}`),
					marks: dqMarks,
					indexBase: null,
					pointers: dq.length ? (dq.length === 1 ? [{ at: 0, label: `${apLabels[lang].front}/${apLabels[lang].back}` }] : [{ at: 0, label: apLabels[lang].front }, { at: dq.length - 1, label: apLabels[lang].back }]) : [],
				},
				{ title: t.out, values: [...mins], offset: k - 1, indexBase: null, marks: outMarks, empty: '—' },
			],
			stats: [
				{ label: 'k', value: k },
				{ label: 'i', value: i >= 0 && i < n ? i : '—' },
				{ label: 'dq.size()', value: dq.length },
			],
			legend: [
				{ mark: 'active', label: t.current },
				{ mark: 'candidate', label: t.inDq },
				{ mark: 'bad', label: t.popped },
				{ mark: 'done', label: t.min },
				{ mark: 'muted', label: t.gone },
			],
		};
	};

	yield { state: frame(-1), line: L.init, msg: 'init', vars: { n, k } };
	for (let i = 0; i < n; i++) {
		const popped: number[] = [];
		while (dq.length && a[dq[dq.length - 1]] >= a[i]) popped.push(dq.pop()!);
		dq.push(i);
		yield {
			state: frame(i, { popped }),
			line: popped.length ? L.popBack : L.push,
			msg: popped.length ? 'push.pop' : 'push',
			vars: { i, 'a[i]': a[i], 'dq.size()': dq.length },
			args: { ai: a[i], popped: popped.map((x) => `a[${x}] = ${a[x]}`).join(', ') },
		};
		const expired: number[] = [];
		while (dq.length && dq[0] < i - k + 1) expired.push(dq.shift()!);
		if (expired.length)
			yield {
				state: frame(i, { expired }),
				line: L.expire,
				msg: 'expire',
				vars: { i, 'i - k + 1': i - k + 1 },
				args: { gone: expired.map((x) => `#${x}`).join(', '), lo: i - k + 1 },
			};
		if (i + 1 >= k) {
			mins.push(a[dq[0]]);
			yield {
				state: frame(i, { emit: true }),
				line: L.emit,
				msg: 'emit',
				vars: { i, 'dq.front()': `#${dq[0]}`, min: a[dq[0]] },
				args: { lo: i - k + 1, min: a[dq[0]], front: dq[0] },
			};
		}
	}
	yield { state: frame(n, { final: true }), line: L.ret, msg: 'done', vars: { windows: mins.length }, args: { windows: mins.length, n } };
}

export const slidingMessages: Messages = {
	en: {
		init: 'Minimum of every window of k = {k} consecutive values. The deque keeps only indices that can still be a future minimum.',
		push: 'Push i = {i} (a[i] = {ai}) at the back. Nothing at the back is ≥ {ai}, so nothing is removed.',
		'push.pop': 'Before pushing a[{i}] = {ai}, pop from the back every value ≥ {ai}: {popped}. They are older and not smaller, so they can never be a minimum again.',
		expire: 'Window now starts at {lo}. Pop {gone} from the front: it left the window.',
		emit: 'Window [{lo}, {i}] is full. Its minimum is at the front: a[{front}] = {min}.',
		done: 'Done: {windows} windows. Each of the {n} indices entered and left the deque at most once, so the whole scan is O(n).',
	},
	vi: {
		init: 'Tìm giá trị nhỏ nhất của mọi cửa sổ gồm k = {k} phần tử liên tiếp. Deque chỉ giữ những chỉ số còn có thể là giá trị nhỏ nhất về sau.',
		push: 'Đẩy i = {i} (a[i] = {ai}) vào cuối. Không có giá trị nào ở cuối ≥ {ai}, nên không bỏ gì.',
		'push.pop': 'Trước khi đẩy a[{i}] = {ai}, bỏ khỏi cuối mọi giá trị ≥ {ai}: {popped}. Chúng cũ hơn và không nhỏ hơn, nên không bao giờ là giá trị nhỏ nhất nữa.',
		expire: 'Cửa sổ giờ bắt đầu từ {lo}. Bỏ {gone} khỏi đầu deque: nó đã rời cửa sổ.',
		emit: 'Cửa sổ [{lo}, {i}] đã đủ k phần tử. Giá trị nhỏ nhất nằm ở đầu deque: a[{front}] = {min}.',
		done: 'Xong: {windows} cửa sổ. Mỗi chỉ số trong {n} chỉ số vào và ra khỏi deque tối đa một lần, nên cả lượt duyệt là O(n).',
	},
};

export const slidingMinDemo: EngineDemo<SlidingInput, ApFrame> = {
	id: 'slide-min',
	code: SLIDING_CODE,
	messages: slidingMessages,
	errors: apErrors,
	fields: [
		{ key: 'a', label: { en: 'Array a', vi: 'Mảng a' }, hint: { en: '1–16 integers in -99..99', vi: '1–16 số nguyên trong -99..99' } },
		{ key: 'k', label: { en: 'Window k', vi: 'Cửa sổ k' }, size: 'narrow' },
	],
	example: { a: [1, 3, -1, -3, 5, 3, 6, 7], k: 3 },
	random: (rnd) => {
		const a = Array.from({ length: randInt(rnd, 7, 11) }, () => randInt(rnd, 1, 9));
		return { a, k: randInt(rnd, 2, 4) };
	},
	format: ({ a, k }) => ({ a: a.join(' '), k: String(k) }),
	parse: (raw) => {
		const a = parseIntList(raw.a ?? '', { min: -99, max: 99, maxCount: 16 });
		if (!a.ok) return a;
		const k = Number((raw.k ?? '').trim());
		if (!Number.isInteger(k) || k < 1 || k > a.value.length) return { ok: false, error: 'k' };
		return { ok: true, value: { a: a.value, k } };
	},
	run: (input, lang) => slidingMin(input, lang),
};

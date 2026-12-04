/**
 * Sum of Three Values (CSES 1641) for the array-pointers engine: fix the smallest of the three values
 * (index i in sorted order), then run Sum of Two Values with two pointers on a[i+1..n-1]. The code panel
 * is cut from the repository solution, so the highlighted lines are the solution's own lines.
 */
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import solution from '../../../../../solutions/foundations/fix-one-variable/sumofthreevalues.cpp?raw';
import { extractBlock, lineFinder, parseIntList, randInt, type EngineDemo } from '../kit/stepper/demo';
import { apErrors } from '../engines/array-pointers/labels';
import type { ApFrame } from '../engines/array-pointers/types';

export const THREE_SUM_CODE = extractBlock(solution, 'sort(a.begin(), a.end());', 'cout << "IMPOSSIBLE', true);

export interface ThreeSumInput {
	a: number[];
	x: number;
}

/** Worked example of the page: positions 1..6, sorted values 1 2 4 7 9 13. */
export const EXAMPLE: ThreeSumInput = { a: [9, 4, 13, 2, 7, 1], x: 20 };
export const SAMPLE: ThreeSumInput = { a: [2, 7, 5, 1], x: 8 };

export interface Sorted {
	v: number;
	pos: number;
}

/** Stable sort by value, ties by original position (std::sort on (value, position) pairs). */
export const sortedOf = (a: number[]): Sorted[] =>
	a.map((v, k) => ({ v, pos: k + 1 })).sort((p, q) => p.v - q.v || p.pos - q.pos);

export interface Trace {
	/** Original positions of the answer, or null for IMPOSSIBLE. */
	answer: [number, number, number] | null;
	/** Two-pointer comparisons (pair sums looked at). */
	comparisons: number;
	/** How many values were fixed. */
	fixed: number;
}

/** The solution's loop, counted. */
export function solve({ a, x }: ThreeSumInput): Trace {
	const s = sortedOf(a);
	const n = s.length;
	let comparisons = 0;
	for (let i = 0; i < n; i++) {
		const need = x - s[i].v;
		let l = i + 1;
		let r = n - 1;
		while (l < r) {
			comparisons++;
			const sum = s[l].v + s[r].v;
			if (sum === need) return { answer: [s[i].pos, s[l].pos, s[r].pos], comparisons, fixed: i + 1 };
			if (sum < need) l++;
			else r--;
		}
	}
	return { answer: null, comparisons, fixed: n };
}

/** Every triple of positions i < j < k, the plain triple loop. */
export function bruteExists({ a, x }: ThreeSumInput): boolean {
	for (let i = 0; i < a.length; i++)
		for (let j = i + 1; j < a.length; j++) for (let k = j + 1; k < a.length; k++) if (a[i] + a[j] + a[k] === x) return true;
	return false;
}

/** Wrong Reasoning 1: the inner scan starts at l = i, so position i can be used twice. */
export function solveReuse({ a, x }: ThreeSumInput): [number, number, number] | null {
	const s = sortedOf(a);
	for (let i = 0; i < s.length; i++) {
		let l = i;
		let r = s.length - 1;
		while (l < r) {
			const sum = s[l].v + s[r].v;
			if (sum === x - s[i].v) return [s[i].pos, s[l].pos, s[r].pos];
			if (sum < x - s[i].v) l++;
			else r--;
		}
	}
	return null;
}

/** Wrong Reasoning 2: the same loop on the unsorted array. */
export function solveUnsorted({ a, x }: ThreeSumInput): [number, number, number] | null {
	for (let i = 0; i < a.length; i++) {
		let l = i + 1;
		let r = a.length - 1;
		while (l < r) {
			const sum = a[l] + a[r];
			if (sum === x - a[i]) return [i + 1, l + 1, r + 1];
			if (sum < x - a[i]) l++;
			else r--;
		}
	}
	return null;
}

const text = {
	en: { orig: 'input a (positions 1..n)', sorted: 'sorted values (original position below)', suffix: 'two pointers on a[i+1..n-1]', fixed: 'fixed value a[i]', ptr: 'pointer l or r', out: 'ruled out', done: 'the three values', earlier: 'already tried as the smallest', need: 'need', cmp: 'pair sums' },
	vi: { orig: 'input a (vị trí 1..n)', sorted: 'giá trị đã sắp (vị trí gốc ở dưới)', suffix: 'hai con trỏ trên a[i+1..n-1]', fixed: 'giá trị cố định a[i]', ptr: 'con trỏ l hoặc r', out: 'đã bị loại', done: 'ba giá trị', earlier: 'đã thử làm số nhỏ nhất', need: 'cần', cmp: 'số tổng cặp' },
} satisfies Record<Lang, Record<string, string>>;

export const threeSumMessages: Messages = {
	en: {
		sorted: 'Sort the values and keep each original position. Now any three values can be written with indices i < l < r in sorted order.',
		fix: 'Fix i = {i}: a[i] = {ai} is the smallest of the three. The other two must come from a[{from}..{to}] and add up to need = {x} − {ai} = {need}.',
		less: 'a[{l}] + a[{r}] = {s} < {need}: even the largest partner a[{r}] is too small for a[{l}], so a[{l}] is ruled out. ++l.',
		more: 'a[{l}] + a[{r}] = {s} > {need}: even the smallest partner a[{l}] is too large for a[{r}], so a[{r}] is ruled out. --r.',
		found: 'a[{l}] + a[{r}] = {s} = {need}. The answer is {ai} + {al} + {ar} = {x}, at original positions {pi} {pl} {pr}.',
		exhausted: 'l and r met: no pair in a[{from}..{to}] adds up to {need}. a[{i}] = {ai} is not part of any answer as the smallest value; fix the next one.',
		impossible: 'Every value was fixed and no pair completed it: IMPOSSIBLE. Pair sums looked at: {cmp}.',
	},
	vi: {
		sorted: 'Sắp xếp các giá trị và giữ vị trí gốc của mỗi giá trị. Giờ mọi bộ ba giá trị đều viết được với chỉ số i < l < r theo thứ tự đã sắp.',
		fix: 'Cố định i = {i}: a[i] = {ai} là số nhỏ nhất trong ba số. Hai số còn lại phải lấy từ a[{from}..{to}] và có tổng need = {x} − {ai} = {need}.',
		less: 'a[{l}] + a[{r}] = {s} < {need}: ngay cả bạn ghép lớn nhất a[{r}] cũng quá nhỏ với a[{l}], nên a[{l}] bị loại. ++l.',
		more: 'a[{l}] + a[{r}] = {s} > {need}: ngay cả bạn ghép nhỏ nhất a[{l}] cũng quá lớn với a[{r}], nên a[{r}] bị loại. --r.',
		found: 'a[{l}] + a[{r}] = {s} = {need}. Đáp án là {ai} + {al} + {ar} = {x}, ở các vị trí gốc {pi} {pl} {pr}.',
		exhausted: 'l và r gặp nhau: không cặp nào trong a[{from}..{to}] có tổng {need}. a[{i}] = {ai} không thuộc đáp án nào với vai trò số nhỏ nhất; cố định số tiếp theo.',
		impossible: 'Đã cố định mọi giá trị và không cặp nào bù đủ: IMPOSSIBLE. Số tổng cặp đã xét: {cmp}.',
	},
};

export function* threeSumSteps({ a, x }: ThreeSumInput, lang: Lang, code = THREE_SUM_CODE): Generator<Step<ApFrame>> {
	const t = text[lang];
	const line = lineFinder(code);
	const L = {
		sort: line('sort(a.begin(), a.end());'),
		fix: line('long long need = x - a[i].first;'),
		loop: line('while (l < r)'),
		found: line('if (s == need)'),
		less: line('if (s < need) ++l;'),
		more: line('else --r;'),
		none: line('IMPOSSIBLE'),
	};
	const s = sortedOf(a);
	const n = s.length;
	const values = s.map((p) => p.v);
	const subs = s.map((p) => `#${p.pos}`);
	let cmp = 0;
	const frame = (i: number, l: number, r: number, opts: { out?: Set<number>; found?: boolean } = {}): ApFrame => {
		const marks: Record<number, Mark | undefined> = {};
		for (let k = 0; k < Math.min(i, n); k++) marks[k] = 'muted';
		for (const k of opts.out ?? []) marks[k] = 'bad';
		if (i < n) marks[i] = opts.found ? 'done' : 'active';
		if (l >= 0 && l < n) marks[l] = opts.found ? 'done' : 'candidate';
		if (r >= 0 && r < n) marks[r] = opts.found ? 'done' : 'candidate';
		const pointers = [];
		if (i < n) pointers.push({ at: i, label: 'i', mark: 'active' as Mark });
		if (l > i && l < n) pointers.push({ at: l, label: 'l', mark: 'candidate' as Mark });
		if (r > i && r < n && r !== l) pointers.push({ at: r, label: 'r', mark: 'candidate' as Mark });
		return {
			rows: [
				{ title: t.orig, values: [...a], indexBase: 1 },
				{
					title: t.sorted,
					values,
					subs,
					marks,
					pointers,
					brackets: i < n - 1 ? [{ from: i + 1, to: n - 1, label: t.suffix, mark: 'range' as Mark }] : [],
				},
			],
			stats: [
				{ label: 'i', value: i < n ? i : '—' },
				{ label: t.need, value: i < n ? x - s[i].v : '—' },
				{ label: t.cmp, value: cmp },
			],
			legend: [
				{ mark: 'active', label: t.fixed },
				{ mark: 'candidate', label: t.ptr },
				{ mark: 'bad', label: t.out },
				{ mark: 'muted', label: t.earlier },
			],
		};
	};
	yield { state: frame(n, -1, -1), line: L.sort, msg: 'sorted', vars: { n, x } };
	for (let i = 0; i < n; i++) {
		const need = x - s[i].v;
		let l = i + 1;
		let r = n - 1;
		const out = new Set<number>();
		yield {
			state: frame(i, l, r, { out }),
			line: L.fix,
			msg: 'fix',
			vars: { i, need },
			args: { ai: s[i].v, x, from: i + 1, to: n - 1 },
		};
		while (l < r) {
			cmp++;
			const sum = s[l].v + s[r].v;
			if (sum === need) {
				yield {
					state: frame(i, l, r, { out, found: true }),
					line: L.found,
					msg: 'found',
					vars: { i, l, r, s: sum },
					args: { need, ai: s[i].v, al: s[l].v, ar: s[r].v, x, pi: s[i].pos, pl: s[l].pos, pr: s[r].pos },
				};
				return;
			}
			if (sum < need) {
				out.add(l);
				const before = l;
				l++;
				yield { state: frame(i, l, r, { out }), line: L.less, msg: 'less', vars: { i, l, r, s: sum }, args: { need, l: before } };
			} else {
				out.add(r);
				const before = r;
				r--;
				yield { state: frame(i, l, r, { out }), line: L.more, msg: 'more', vars: { i, l, r, s: sum }, args: { need, r: before } };
			}
		}
		yield { state: frame(i, -1, -1, { out }), line: L.loop, msg: 'exhausted', vars: { i }, args: { need, ai: s[i].v, from: i + 1, to: n - 1 } };
	}
	yield { state: frame(n, -1, -1), line: L.none, msg: 'impossible', vars: { cmp } };
}

const errors: Messages = {
	en: { ...apErrors.en, target: 'The target x must be a whole number from 1 to 300.' },
	vi: { ...apErrors.vi, target: 'Tổng x phải là số nguyên từ 1 đến 300.' },
};

export const threeSumDemo: EngineDemo<ThreeSumInput, ApFrame> = {
	id: 'three-sum',
	code: THREE_SUM_CODE,
	messages: threeSumMessages,
	errors,
	fields: [
		{ key: 'a', label: { en: 'Array a', vi: 'Mảng a' }, hint: { en: '1–8 integers in 1..99', vi: '1–8 số nguyên trong 1..99' } },
		{ key: 'x', label: { en: 'Target x', vi: 'Tổng x' }, size: 'narrow' },
	],
	example: EXAMPLE,
	random: (rnd) => {
		const n = randInt(rnd, 4, 7);
		const a = Array.from({ length: n }, () => randInt(rnd, 1, 20));
		return { a, x: randInt(rnd, 10, 45) };
	},
	format: (v) => ({ a: v.a.join(' '), x: String(v.x) }),
	parse: (raw) => {
		const a = parseIntList(raw.a ?? '', { min: 1, max: 99, minCount: 1, maxCount: 8 });
		if (!a.ok) return a;
		const x = Number((raw.x ?? '').trim());
		if (!Number.isInteger(x) || x < 1 || x > 300) return { ok: false, error: 'target' };
		return { ok: true, value: { a: a.value, x } };
	},
	run: (v, lang) => threeSumSteps(v, lang),
};

/** Pair sums looked at for each fixed i, until the answer is found (the cost the overview shows). */
export function comparisonsPerFixed({ a, x }: ThreeSumInput): number[] {
	const s = sortedOf(a);
	const out: number[] = [];
	for (let i = 0; i < s.length; i++) {
		let c = 0;
		let l = i + 1;
		let r = s.length - 1;
		let found = false;
		while (l < r) {
			c++;
			const sum = s[l].v + s[r].v;
			if (sum === x - s[i].v) {
				found = true;
				break;
			}
			if (sum < x - s[i].v) l++;
			else r--;
		}
		out.push(c);
		if (found) break;
	}
	return out;
}

/**
 * Destroying Array (solutions/foundations/complement-and-reverse/destroyingarray.cpp) on the
 * array-pointers engine: the destructions are read first, then undone in reverse order; each restored
 * element is united with its restored neighbors, the root keeps the segment sum, and `best` is a
 * running maximum recorded as ans[i] before destruction i is undone.
 */
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import solution from '../../../../../solutions/foundations/complement-and-reverse/destroyingarray.cpp?raw';
import { extractBlock, lineFinder, parseIntList, randInt, type EngineDemo } from '../kit/stepper/demo';
import { apErrors } from '../engines/array-pointers/labels';
import type { ApBracket, ApFrame } from '../engines/array-pointers/types';

export const CODE = extractBlock(solution, 'int main() {');
const line = lineFinder(CODE);
export const L = {
	best0: line('long long best = 0;'),
	record: line('ans[i] = best;'),
	restore: line('alive[x] = true;'),
	left: line('if (alive[x - 1])'),
	right: line('if (alive[x + 1])'),
	best: line('best = max(best'),
	print: line('cout << ans[i]'),
};

export interface DaInput {
	a: number[];
	/** Destruction order, a permutation of 1..n. */
	p: number[];
}

/** Codeforces 722C, second sample: answers 6 5 5 1 0. */
export const EXAMPLE: DaInput = { a: [1, 2, 3, 4, 5], p: [4, 2, 3, 5, 1] };
export const SAMPLE1: DaInput = { a: [1, 3, 2, 5], p: [3, 4, 1, 2] };
export const SAMPLE3: DaInput = { a: [5, 5, 4, 4, 6, 6, 5, 5], p: [5, 2, 8, 7, 1, 3, 4, 6] };

/** Maximal runs of alive positions (1-based, inclusive) with their sums. */
export function runs(a: number[], alive: boolean[]): { from: number; to: number; sum: number }[] {
	const out: { from: number; to: number; sum: number }[] = [];
	for (let i = 1; i <= a.length; i++) {
		if (!alive[i]) continue;
		if (out.length && out[out.length - 1].to === i - 1) {
			out[out.length - 1].to = i;
			out[out.length - 1].sum += a[i - 1];
		} else out.push({ from: i, to: i, sum: a[i - 1] });
	}
	return out;
}

/** Forward brute force: after each destruction, the largest run sum (0 when nothing is alive). */
export function brute({ a, p }: DaInput): number[] {
	const n = a.length;
	const alive = Array(n + 2).fill(true);
	alive[0] = alive[n + 1] = false;
	return p.map((x) => {
		alive[x] = false;
		return Math.max(0, ...runs(a, alive).map((r) => r.sum));
	});
}

/** The reverse-time solution with a running maximum (mirrors the C++ loop). */
export function solve({ a, p }: DaInput): number[] {
	const n = a.length;
	const alive = Array(n + 2).fill(false);
	const ans = Array(n + 1).fill(0);
	let best = 0;
	for (let i = n; i >= 1; i--) {
		ans[i] = best;
		alive[p[i - 1]] = true;
		best = Math.max(best, ...runs(a, alive).map((r) => r.sum));
	}
	return ans.slice(1);
}

/** The same loop where `best` is only the sum of the newest segment (no running maximum): wrong. */
export function solveNoRunningMax({ a, p }: DaInput): number[] {
	const n = a.length;
	const alive = Array(n + 2).fill(false);
	const ans = Array(n + 1).fill(0);
	let best = 0;
	for (let i = n; i >= 1; i--) {
		ans[i] = best;
		const x = p[i - 1];
		alive[x] = true;
		best = runs(a, alive).find((r) => r.from <= x && x <= r.to)!.sum;
	}
	return ans.slice(1);
}

const text = {
	en: { a: 'a (positions 1..n)', ans: 'ans[i] (after i destructions)', alive: 'restored', just: 'just restored / recorded', gone: 'still destroyed', best: 'segment with sum = best', i: 'i', x: 'x', bestStat: 'best' },
	vi: { a: 'a (vị trí 1..n)', ans: 'ans[i] (sau i lần phá)', alive: 'đã khôi phục', just: 'vừa khôi phục / vừa ghi', gone: 'vẫn đang bị phá', best: 'đoạn có tổng = best', i: 'i', x: 'x', bestStat: 'best' },
} satisfies Record<Lang, Record<string, string>>;

export function legend(lang: Lang) {
	const t = text[lang];
	return [
		{ mark: 'active' as Mark, label: t.just },
		{ mark: 'visited' as Mark, label: t.alive },
		{ mark: 'muted' as Mark, label: t.gone },
		{ mark: 'done' as Mark, label: t.best },
	];
}

interface State {
	a: number[];
	alive: boolean[];
	ans: (number | null)[];
	best: number;
	i?: number;
	x?: number;
	justAns?: number;
}

export function frame(s: State, lang: Lang): ApFrame {
	const t = text[lang];
	const n = s.a.length;
	const marks: Record<number, Mark | undefined> = {};
	for (let k = 1; k <= n; k++) marks[k - 1] = s.alive[k] ? 'visited' : 'muted';
	if (s.x !== undefined) marks[s.x - 1] = 'active';
	const rs = runs(s.a, s.alive);
	const bestRun = rs.find((r) => r.sum === s.best && s.best > 0);
	const brackets: ApBracket[] = rs.map((r) => ({ from: r.from - 1, to: r.to - 1, label: `Σ ${r.sum}`, mark: r === bestRun ? 'done' : undefined }));
	const ansMarks: Record<number, Mark | undefined> = {};
	s.ans.forEach((v, k) => (ansMarks[k] = v === null ? undefined : k + 1 === s.justAns ? 'active' : 'done'));
	return {
		rows: [
			{ title: t.a, values: s.a, marks, brackets, indexBase: 1 },
			{ title: t.ans, values: s.ans.map((v) => (v === null ? '·' : v)), marks: ansMarks, indexBase: 1 },
		],
		stats: [
			{ label: t.i, value: s.i ?? '–' },
			{ label: t.x, value: s.x ?? '–' },
			{ label: t.bestStat, value: s.best, mark: 'done' },
		],
		legend: legend(lang),
	};
}

export function* daSteps({ a, p }: DaInput, lang: Lang): Generator<Step<ApFrame>> {
	const n = a.length;
	const alive: boolean[] = Array(n + 2).fill(false);
	const ans: (number | null)[] = Array(n).fill(null);
	let best = 0;
	const st = (extra: Partial<State> = {}): ApFrame => frame({ a, alive, ans, best, ...extra }, lang);
	yield { state: st(), line: L.best0, msg: 'start', vars: { n, best }, args: { n } };
	for (let i = n; i >= 1; i--) {
		ans[i - 1] = best;
		yield { state: st({ i, justAns: i }), line: L.record, msg: 'record', vars: { i, best }, args: { i, best } };
		const x = p[i - 1];
		alive[x] = true;
		yield { state: st({ i, x }), line: L.restore, msg: 'restore', vars: { i, x, best }, args: { i, x, ax: a[x - 1] } };
		const sumOf = () => runs(a, alive).find((r) => r.from <= x && x <= r.to)!.sum;
		if (alive[x - 1]) yield { state: st({ i, x }), line: L.left, msg: 'uniteLeft', vars: { i, x, best }, args: { x, y: x - 1, sum: sumOf() } };
		if (alive[x + 1]) yield { state: st({ i, x }), line: L.right, msg: 'uniteRight', vars: { i, x, best }, args: { x, y: x + 1, sum: sumOf() } };
		const sum = sumOf();
		const old = best;
		best = Math.max(best, sum);
		yield { state: st({ i, x }), line: L.best, msg: sum > old ? 'bestUp' : 'bestSame', vars: { i, x, best }, args: { sum, best, old } };
	}
	yield { state: st(), line: L.print, msg: 'print', vars: { best }, args: { answers: ans.join(' ') } };
}

export const messages: Messages = {
	en: {
		start: 'All n = {n} destructions are read first. Start from the end: everything is destroyed, best = 0.',
		record: 'The state now is "after destructions 1..{i}", so ans[{i}] = best = {best}. Next, undo destruction {i}.',
		restore: 'Restore position {x} (value {ax}). It starts as a segment of its own.',
		uniteLeft: 'Position {y} is already restored: unite. The segment through {x} now has sum {sum}.',
		uniteRight: 'Position {y} is already restored: unite. The segment through {x} now has sum {sum}.',
		bestUp: 'The segment through position {x} has sum {sum} > {old}: best = {best}.',
		bestSame: 'The segment through position {x} has sum {sum}, not more than {old}: best stays {best}.',
		print: 'Print ans[1..n] in the original order: {answers}.',
	},
	vi: {
		start: 'Đọc trước cả n = {n} lần phá. Bắt đầu từ cuối: mọi phần tử đều đã bị phá, best = 0.',
		record: 'Trạng thái lúc này là "sau các lần phá 1..{i}", nên ans[{i}] = best = {best}. Tiếp theo, hoàn tác lần phá {i}.',
		restore: 'Khôi phục vị trí {x} (giá trị {ax}). Lúc đầu nó là một đoạn riêng.',
		uniteLeft: 'Vị trí {y} đã được khôi phục: hợp nhất. Đoạn chứa {x} giờ có tổng {sum}.',
		uniteRight: 'Vị trí {y} đã được khôi phục: hợp nhất. Đoạn chứa {x} giờ có tổng {sum}.',
		bestUp: 'Đoạn chứa vị trí {x} có tổng {sum} > {old}: best = {best}.',
		bestSame: 'Đoạn chứa vị trí {x} có tổng {sum}, không lớn hơn {old}: best giữ nguyên {best}.',
		print: 'In ans[1..n] theo thứ tự ban đầu: {answers}.',
	},
};

export const daErrors: Messages = {
	en: { ...apErrors.en, perm: 'The order must be a permutation of 1..n (n = the number of values, at most 10).' },
	vi: { ...apErrors.vi, perm: 'Thứ tự phá phải là một hoán vị của 1..n (n = số giá trị, tối đa 10).' },
};

export const daDemo: EngineDemo<DaInput, ApFrame> = {
	id: 'destroying-array',
	code: CODE,
	messages,
	errors: daErrors,
	fields: [
		{ key: 'a', label: { en: 'values a', vi: 'giá trị a' }, hint: { en: '0..99, at most 10', vi: '0..99, tối đa 10' } },
		{ key: 'p', label: { en: 'destruction order', vi: 'thứ tự phá' }, hint: { en: 'a permutation of 1..n', vi: 'hoán vị của 1..n' } },
	],
	example: EXAMPLE,
	random: (rnd) => {
		const n = randInt(rnd, 4, 8);
		const a = Array.from({ length: n }, () => randInt(rnd, 0, 9));
		const p = Array.from({ length: n }, (_, i) => i + 1);
		for (let i = n - 1; i > 0; i--) {
			const j = randInt(rnd, 0, i);
			[p[i], p[j]] = [p[j], p[i]];
		}
		return { a, p };
	},
	format: ({ a, p }) => ({ a: a.join(' '), p: p.join(' ') }),
	parse: (raw) => {
		const a = parseIntList(raw.a ?? '', { min: 0, max: 99, maxCount: 10 });
		if (!a.ok) return a;
		const p = parseIntList(raw.p ?? '', { min: 1, max: 10, maxCount: 10 });
		if (!p.ok) return p;
		const n = a.value.length;
		const sorted = [...p.value].sort((x, y) => x - y);
		if (p.value.length !== n || sorted.some((v, k) => v !== k + 1)) return { ok: false, error: 'perm' };
		return { ok: true, value: { a: a.value, p: p.value } };
	},
	run: (input, lang) => daSteps(input, lang),
};

/**
 * The O(n^2) LIS recurrence on the dp-table engine, running the template's own function lis_quadratic
 * (templates/dp/lis.cpp). Row 0 shows a, row 1 shows dp; one step per i reads every earlier j, then a
 * short walk-back marks one longest subsequence (the walk-back is explained in the page, not in the code).
 */
import type { Lang, Messages, Step } from '../kit/types';
import template from '../../../../../templates/dp/lis.cpp?raw';
import { extractBlock, lineFinder } from '../kit/stepper/code';
import type { Cell, DpRead, DpTableState } from '../engines/dp-table/dp-table';

export const QUAD_CODE = extractBlock(template, 'vector<int> lis_quadratic');

/** dp[i] and one longest subsequence found by walking back (latest valid predecessor). */
export function quadraticRun(a: number[]) {
	const n = a.length;
	const dp = a.map(() => 1);
	const from: number[] = a.map(() => -1);
	for (let i = 0; i < n; i++)
		for (let j = 0; j < i; j++)
			if (a[j] < a[i] && dp[j] + 1 > dp[i]) {
				dp[i] = dp[j] + 1;
				from[i] = j;
			}
	let end = 0;
	for (let i = 0; i < n; i++) if (dp[i] > dp[end]) end = i;
	const path: number[] = [];
	if (n) {
		// walk back: from the end, the latest j < i with a[j] < a[i] and dp[j] = dp[i] - 1
		let i = end;
		path.push(i);
		while (dp[i] > 1) {
			let j = i - 1;
			while (!(a[j] < a[i] && dp[j] === dp[i] - 1)) j--;
			path.push(j);
			i = j;
		}
		path.reverse();
	}
	return { dp, from, end, best: n ? dp[end] : 0, path };
}

export function* quadraticSteps(a: number[], lang: Lang = 'en', code = QUAD_CODE): Generator<Step<DpTableState>> {
	void lang;
	const line = lineFinder(code);
	const L = { init: line('vector<int> dp(n, 1)'), inner: line('if (a[j] < a[i])'), ret: line('return dp;') };
	const n = a.length;
	const dp: (number | null)[] = a.map(() => null);
	const base = (): DpTableState => ({
		cells: [[...a], [...dp]],
		rowHeaders: ['a', 'dp'],
		colHeaders: a.map((_, i) => i),
		corner: 'i',
	});
	yield { state: base(), line: L.init, msg: 'init', vars: { n } };
	for (let i = 0; i < n; i++) {
		let best = 1;
		let arg = -1;
		const reads: DpRead[] = [];
		const muted: Cell[] = [];
		for (let j = 0; j < i; j++) {
			if (a[j] < a[i]) {
				if ((dp[j] as number) + 1 > best) {
					best = (dp[j] as number) + 1;
					arg = j;
				}
			} else muted.push([1, j], [0, j]);
		}
		for (let j = 0; j < i; j++) if (a[j] < a[i]) reads.push({ at: [1, j], label: '+1', chosen: j === arg });
		dp[i] = best;
		yield {
			state: { ...base(), active: [1, i], reads, muted, marks: { [`0,${i}`]: 'active' } },
			line: arg < 0 ? L.init : L.inner,
			msg: arg < 0 ? 'cell.alone' : 'cell',
			vars: { i, 'a[i]': a[i], 'dp[i]': best },
			args: { ai: a[i], cnt: reads.length, j: arg, aj: arg >= 0 ? a[arg] : 0, dj: arg >= 0 ? (dp[arg] as number) : 0, v: best },
		};
	}
	const run = quadraticRun(a);
	if (!n) return;
	yield {
		state: { ...base(), path: [[1, run.end]] },
		line: L.ret,
		msg: 'max',
		vars: { best: run.best },
		args: { end: run.end, v: run.best },
	};
	const cells: Cell[] = [];
	for (let k = run.path.length - 1; k >= 0; k--) {
		const i = run.path[k];
		cells.push([1, i], [0, i]);
		if (k === 0) break;
		const j = run.path[k - 1];
		yield {
			state: { ...base(), path: [...cells, [1, j], [0, j]], arrows: [{ from: [1, i], to: [1, j], mark: 'done' }] },
			line: L.ret,
			msg: 'back',
			vars: { best: run.best },
			args: { i, ai: a[i], di: run.dp[i], j, aj: a[j], dj: run.dp[j] },
		};
	}
	yield {
		state: { ...base(), path: run.path.flatMap((i) => [[1, i] as Cell, [0, i] as Cell]) },
		line: L.ret,
		msg: 'done',
		vars: { best: run.best },
		args: { list: run.path.map((i) => a[i]).join(' < '), v: run.best },
	};
}

export const quadMessages: Messages = {
	en: {
		init: 'dp[i] = length of the longest increasing subsequence that ENDS at a[i]. Every element alone has length 1.',
		'cell.alone': 'i = {i}: no earlier value is smaller than {ai}, so a[{i}] can only start a subsequence: dp[{i}] = 1.',
		cell: 'i = {i}: {cnt} earlier value(s) are smaller than {ai} (blue). The best is a[{j}] = {aj} with dp = {dj}: dp[{i}] = {dj} + 1 = {v}. Grey cells are ≥ {ai} and cannot come before it.',
		max: 'The answer is the largest dp value: dp[{end}] = {v}. A longest subsequence ends at index {end}.',
		back: 'Walk back: before a[{i}] = {ai} (dp {di}) comes an earlier a[{j}] = {aj} < {ai} with dp[{j}] = {dj} = {di} − 1.',
		done: 'One longest increasing subsequence: {list} (length {v}). Total work: one pair (j, i) per j < i, O(n²).',
	},
	vi: {
		init: 'dp[i] = độ dài dãy con tăng dài nhất KẾT THÚC tại a[i]. Mỗi phần tử đứng một mình có độ dài 1.',
		'cell.alone': 'i = {i}: không có giá trị nào phía trước nhỏ hơn {ai}, nên a[{i}] chỉ mở đầu được một dãy con: dp[{i}] = 1.',
		cell: 'i = {i}: có {cnt} giá trị phía trước nhỏ hơn {ai} (màu xanh). Tốt nhất là a[{j}] = {aj} với dp = {dj}: dp[{i}] = {dj} + 1 = {v}. Các ô xám ≥ {ai}, không thể đứng trước nó.',
		max: 'Đáp án là giá trị dp lớn nhất: dp[{end}] = {v}. Một dãy con dài nhất kết thúc tại chỉ số {end}.',
		back: 'Lần ngược: trước a[{i}] = {ai} (dp {di}) là một a[{j}] = {aj} < {ai} ở phía trước với dp[{j}] = {dj} = {di} − 1.',
		done: 'Một dãy con tăng dài nhất: {list} (độ dài {v}). Tổng công việc: mỗi cặp (j, i) với j < i một lần, O(n²).',
	},
};

export const quadLegend = {
	en: [
		{ mark: 'active' as const, label: 'dp[i] being computed' },
		{ mark: 'visited' as const, label: 'earlier a[j] < a[i]: can come before' },
		{ mark: 'muted' as const, label: 'a[j] ≥ a[i]: cannot' },
		{ mark: 'done' as const, label: 'best choice / the subsequence' },
	],
	vi: [
		{ mark: 'active' as const, label: 'dp[i] đang tính' },
		{ mark: 'visited' as const, label: 'a[j] < a[i] phía trước: đứng trước được' },
		{ mark: 'muted' as const, label: 'a[j] ≥ a[i]: không được' },
		{ mark: 'done' as const, label: 'lựa chọn tốt nhất / dãy con' },
	],
};

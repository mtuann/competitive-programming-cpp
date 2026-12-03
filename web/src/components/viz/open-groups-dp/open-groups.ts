/**
 * Model of the Open-Groups DP page: `count_by_cost` of templates/dp/open-groups-dp.cpp on the dp-table engine.
 * Rows j = number of open groups, columns c = cost paid so far; one step pays the gap (every row j moves right
 * by gap * j), the next places the value (alone, open, join, close). Also the plain numbers of the page: brute
 * force over all divisions, the "unsorted" counterexample and the cost decomposition of one division.
 */
import template from '../../../../../templates/dp/open-groups-dp.cpp?raw';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineFinder } from '../kit/stepper/code';
import { copyTable, type Cell, type DpTableState } from '../engines/dp-table/dp-table';

export const CODE = extractBlock(template, 'vector<long long> count_by_cost');
/** The CSES 1665 sample: skills 2 5 3, penalty at most 2, answer 3. It is also the worked example. */
export const SAMPLE = { t: [2, 5, 3], X: 2, answer: 3 };
export const EXAMPLE = SAMPLE;

/* ------------------------------------------------------------------ plain model */

/** Every division of the items 0..n-1 into groups (restricted growth strings). */
export function* divisions(n: number): Generator<number[][]> {
	const team: number[] = [];
	function* go(i: number, used: number): Generator<number[][]> {
		if (i === n) {
			const g: number[][] = Array.from({ length: used }, () => []);
			team.forEach((k, p) => g[k].push(p));
			yield g;
			return;
		}
		for (let k = 0; k <= used; k++) {
			team[i] = k;
			yield* go(i + 1, Math.max(used, k + 1));
		}
	}
	yield* go(0, 0);
}

export const penalty = (t: number[], groups: number[][]) =>
	groups.reduce((s, g) => s + Math.max(...g.map((p) => t[p])) - Math.min(...g.map((p) => t[p])), 0);

/** ways[c] = number of divisions with total penalty exactly c, c = 0..X (brute force). */
export function bruteByCost(t: number[], X: number): number[] {
	const w = Array<number>(X + 1).fill(0);
	for (const g of divisions(t.length)) {
		const p = penalty(t, g);
		if (p <= X) w[p]++;
	}
	return w;
}

/** The layers of the DP: after[i] = f after value i, shifted[i] = f after paying the gap before value i. */
export function layers(t0: number[], X: number) {
	const t = [...t0].sort((a, b) => a - b);
	const n = t.length;
	const zero = () => Array.from({ length: n + 2 }, () => Array<number>(X + 1).fill(0));
	let f = zero();
	f[0][0] = 1;
	const shifted: number[][][] = [];
	const after: number[][][] = [];
	const dropped: number[] = [];
	for (let i = 0; i < n; i++) {
		const gap = i ? t[i] - t[i - 1] : 0;
		const s = zero();
		let drop = 0;
		for (let j = 0; j <= n; j++)
			for (let c = 0; c <= X; c++) {
				if (!f[j][c]) continue;
				const nc = c + gap * j;
				if (nc > X) drop += f[j][c];
				else s[j][nc] += f[j][c];
			}
		const g = zero();
		for (let j = 0; j <= n; j++)
			for (let c = 0; c <= X; c++) {
				const v = s[j][c];
				if (!v) continue;
				g[j][c] += v * (j + 1);
				g[j + 1][c] += v;
				if (j) g[j - 1][c] += v * j;
			}
		shifted.push(s);
		after.push(g);
		dropped.push(drop);
		f = g;
	}
	return { t, shifted, after, dropped, ways: f[0] };
}

export const countByCost = (t: number[], X: number) => layers(t, X).ways;

/* ------------------------------------------------------------------ dp-table steps */

export const messages: Messages = {
	en: {
		init: 'Sorted skills: {sorted}. Before any coder, the only state is "0 teams open, cost 0": f[0][0] = 1.',
		first: 'Coder {i} (skill {v}) is first: there is no gap to pay. It is alone (stays in row 0) or opens a team (row 1).',
		gap: 'Gap {gap} (skill {prev} → {v}): every open team pays it, so row j moves right by {gap}·j.{drop}',
		gapZero: 'Gap 0 (skill {prev} → {v}): open teams pay nothing; the table does not move.',
		drop: ' {d} way(s) pass the limit X = {X} and are dropped: the cost never goes down again.',
		place: 'Coder {i} (skill {v}): from each cell (j, c): alone or join-and-stay ×(j + 1) to row j, open +1 to row j + 1, close ×j to row j − 1.',
		answer: 'All coders placed. Row 0 (every team closed) holds the answer: {terms} = {ans} divisions with penalty ≤ {X}.',
	},
	vi: {
		init: 'Kỹ năng đã sắp xếp: {sorted}. Trước lập trình viên đầu tiên, trạng thái duy nhất là "0 đội đang mở, chi phí 0": f[0][0] = 1.',
		first: 'Lập trình viên {i} (kỹ năng {v}) đứng đầu: chưa có khoảng cách nào phải trả. Người này ở một mình (vẫn hàng 0) hoặc mở một đội (hàng 1).',
		gap: 'Khoảng cách {gap} (kỹ năng {prev} → {v}): mỗi đội đang mở trả nó, nên hàng j dịch phải {gap}·j ô.{drop}',
		gapZero: 'Khoảng cách 0 (kỹ năng {prev} → {v}): các đội đang mở không trả gì; bảng giữ nguyên.',
		drop: ' {d} cách vượt giới hạn X = {X} và bị bỏ: chi phí không bao giờ giảm lại.',
		place: 'Lập trình viên {i} (kỹ năng {v}): từ mỗi ô (j, c): ở một mình hoặc vào đội mà đội vẫn mở ×(j + 1) sang hàng j, mở đội +1 sang hàng j + 1, vào đội và đóng nó ×j sang hàng j − 1.',
		answer: 'Đã xếp mọi người. Hàng 0 (mọi đội đã đóng) chứa đáp án: {terms} = {ans} cách chia có tổng điểm phạt ≤ {X}.',
	},
};

const show = (v: number) => (v ? v : '·');
const fill = (m: string, v: Record<string, string | number>) => m.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? `{${k}}`));

export function* openGroupSteps(t0: number[], X: number, lang: Lang = 'en', code = CODE): Generator<Step<DpTableState>> {
	const line = lineFinder(code);
	const L = layers(t0, X);
	const { t } = L;
	const n = t.length;
	const rows = n + 1;
	const base = {
		rowHeaders: Array.from({ length: rows }, (_, j) => `j=${j}`),
		colHeaders: Array.from({ length: X + 1 }, (_, c) => c),
		corner: 'j \\ c',
	};
	const table = (f: number[][]) => copyTable(f.slice(0, rows).map((r) => r.map(show)));
	const nonzero = (f: number[][]): Cell[] => {
		const out: Cell[] = [];
		for (let j = 0; j < rows; j++) for (let c = 0; c <= X; c++) if (f[j][c]) out.push([j, c]);
		return out;
	};
	const init = Array.from({ length: n + 2 }, () => Array<number>(X + 1).fill(0));
	init[0][0] = 1;
	yield {
		state: { ...base, cells: table(init), active: [0, 0] },
		line: line('f[0][0] = 1;'),
		msg: 'init',
		vars: { n, X },
		args: { sorted: t.join(' ') },
	};
	for (let i = 0; i < n; i++) {
		const gap = i ? t[i] - t[i - 1] : 0;
		if (i) {
			const moved = nonzero(L.shifted[i]).filter(([j]) => j > 0 && gap > 0);
			const d = L.dropped[i];
			yield {
				state: { ...base, cells: table(L.shifted[i]), marks: Object.fromEntries(moved.map(([j, c]) => [`${j},${c}`, 'visited' as const])) },
				line: line('long long nc = c + 1LL * gap * j;'),
				msg: gap ? 'gap' : 'gapZero',
				vars: { i, 't[i]': t[i], gap },
				args: { gap, prev: t[i - 1], v: t[i], drop: d ? fill(messages[lang].drop, { d, X }) : '' },
			};
		}
		yield {
			state: { ...base, cells: table(L.after[i]), marks: Object.fromEntries(nonzero(L.after[i]).map(([j, c]) => [`${j},${c}`, 'candidate' as const])) },
			line: line('g[j + 1][nc] = (g[j + 1][nc] + v) % MOD;'),
			msg: i ? 'place' : 'first',
			vars: { i, 't[i]': t[i], gap },
			args: { i, v: t[i] },
		};
	}
	const ways = L.ways;
	const ans = ways.reduce((a, b) => a + b, 0);
	const last = L.after[n - 1];
	yield {
		state: { ...base, cells: table(last), path: Array.from({ length: X + 1 }, (_, c) => [0, c] as Cell).filter(([, c]) => ways[c] > 0) },
		line: line('return f[0];'),
		msg: 'answer',
		vars: { answer: ans },
		args: { terms: ways.join(' + '), ans, X },
	};
}

export const stepsFor = (t: number[], X: number, lang: Lang) => [...openGroupSteps(t, X, lang)];

/** Input check of the visualizer: 1–6 skills in 0..9, X in 0..7. */
export function parseInput(rawT: string, rawX: string): { t: number[]; X: number } | null {
	const t = rawT.trim().split(/[\s,]+/).filter(Boolean).map(Number);
	const X = Number(rawX.trim());
	if (!t.length || t.length > 6 || t.some((v) => !Number.isInteger(v) || v < 0 || v > 9)) return null;
	if (!Number.isInteger(X) || X < 0 || X > 7 || rawX.trim() === '') return null;
	return { t, X };
}

/** What the gap payments add up to for one team when the values are NOT sorted: last minus first in input order. */
export const paidInInputOrder = (t: number[], g: number[]) => t[g[g.length - 1]] - t[g[0]];

/** Legend of the table (the engine's default texts say "reads" / "waiting", which mean something else here). */
export const tableLegend = (lang: Lang) =>
	({
		en: [
			{ mark: 'active' as const, label: 'start: f[0][0] = 1' },
			{ mark: 'visited' as const, label: 'just paid the gap' },
			{ mark: 'candidate' as const, label: 'layer after placing the coder' },
			{ mark: 'done' as const, label: 'answer row (every team closed)' },
		],
		vi: [
			{ mark: 'active' as const, label: 'khởi đầu: f[0][0] = 1' },
			{ mark: 'visited' as const, label: 'vừa trả khoảng cách' },
			{ mark: 'candidate' as const, label: 'tầng sau khi xếp người' },
			{ mark: 'done' as const, label: 'hàng đáp án (mọi đội đã đóng)' },
		],
	})[lang];

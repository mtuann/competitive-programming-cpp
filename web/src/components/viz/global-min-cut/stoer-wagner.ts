/**
 * Stoer-Wagner on the graph-algo engine (templates/graphs/stoer-wagner-global-mincut.cpp, vertices 1..n).
 * The drawing keeps the original graph: a vertex merged into a super-vertex is faded and shows `∈r` (r = the
 * super-vertex it now belongs to), edges inside a super-vertex are faded. Each step adds one super-vertex to the
 * phase set A (the most tightly connected one); the last one of a phase gives the cut of the phase.
 *
 * `swIndexDef` runs the same loop but adds super-vertices in index order: the counterexample of the page.
 */
import template from '../../../../../templates/graphs/stoer-wagner-global-mincut.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import { Canvas, type GAStep, type GraphAlgoDef, type GraphInput, type LegendItem, type Mark, type Panel } from '../engines/graph-algo/types';

export const swCode = extractBlock(template, 'pair<long long, vector<int>> min_cut() const {');
export const swLines = lineTable(swCode, {
	pick: 'if (!merged[v] && !in_a[v] && (sel == 0',
	add: 'in_a[sel] = 1;',
	key: 'key[v] += g[sel][v];',
	cut: 'if (key[t] < best)',
	merge: 'g[s][v] += g[t][v]',
	ret: 'return {best, side};',
});
const L = swLines;

export const swMessages = {
	en: {
		first: 'Phase {phase}: A is empty, every key is 0, so A starts with super-vertex {v}. Every other key becomes its weight to {v}.',
		add: 'Phase {phase}: {v} has the largest key, {key}, so it joins A. The keys of the vertices outside A grow by their weights to {v}.',
		addIdx: 'Phase {phase} (index order): {v} joins A although its key is {key}; the largest key outside A was {top}.',
		cut: 'Last vertex t = {t} (s = {s}). Cut of the phase = key(t) = {cut}: {group} against the rest. Best so far: {best}. Contract t into s.',
		cutBest: 'Last vertex t = {t} (s = {s}). Cut of the phase = key(t) = {cut}: {group} against the rest. New best. Contract t into s.',
		done: 'One super-vertex is left. The global minimum cut is the smallest cut of a phase: {best}, side {side}.',
		doneIdx: 'Index order answers {best}, side {side}; the true minimum cut is smaller: contracting s and t was not safe.',
	},
	vi: {
		first: 'Pha {phase}: A rỗng, mọi khóa bằng 0, nên A bắt đầu bằng siêu đỉnh {v}. Khóa của mỗi đỉnh khác thành trọng số nối nó với {v}.',
		add: 'Pha {phase}: {v} có khóa lớn nhất, {key}, nên được thêm vào A. Khóa của các đỉnh ngoài A tăng thêm trọng số nối chúng với {v}.',
		addIdx: 'Pha {phase} (theo thứ tự chỉ số): {v} vào A dù khóa chỉ là {key}; khóa lớn nhất ngoài A là {top}.',
		cut: 'Đỉnh cuối t = {t} (s = {s}). Lát cắt của pha = key(t) = {cut}: {group} với phần còn lại. Tốt nhất đến giờ: {best}. Gộp t vào s.',
		cutBest: 'Đỉnh cuối t = {t} (s = {s}). Lát cắt của pha = key(t) = {cut}: {group} với phần còn lại. Tốt nhất mới. Gộp t vào s.',
		done: 'Chỉ còn một siêu đỉnh. Lát cắt nhỏ nhất toàn cục là lát cắt nhỏ nhất trong các pha: {best}, một phía là {side}.',
		doneIdx: 'Thứ tự chỉ số cho {best}, một phía là {side}; lát cắt nhỏ nhất thật sự nhỏ hơn: gộp s và t là không an toàn.',
	},
};

export const swLegend: LegendItem[] = [
	{ mark: 'active', label: { en: 'joins A now', vi: 'vừa vào A' } },
	{ mark: 'visited', label: { en: 'in A (this phase)', vi: 'trong A (pha này)' } },
	{ mark: 'candidate', label: { en: 'cut of the phase', vi: 'lát cắt của pha' } },
	{ mark: 'done', label: { en: 'minimum cut', vi: 'lát cắt nhỏ nhất' } },
	{ mark: 'muted', label: { en: 'merged (∈ its super-vertex)', vi: 'đã gộp (∈ siêu đỉnh của nó)' } },
];

const setText = (xs: number[]) => `{ ${xs.join(', ')} }`;

export interface SwResult {
	best: number;
	side: number[];
	/** Cut of every phase, in order. */
	phases: number[];
	/** Order in which super-vertices (named by their representative, 1-based) joined A in each phase. */
	orders: number[][];
}

function* swRun(g: GraphInput, byIndex: boolean): Generator<GAStep> {
	const n = g.n;
	const w = Array.from({ length: n }, () => Array(n).fill(0) as number[]);
	for (const e of g.edges) if (e.u !== e.v) (w[e.u][e.v] += e.w), (w[e.v][e.u] += e.w);
	const group: number[][] = Array.from({ length: n }, (_, v) => [v]);
	const rep = Array.from({ length: n }, (_, v) => v); // super-vertex of each original vertex
	const merged = Array(n).fill(false);
	const c = new Canvas(g);
	let best = Infinity;
	let side: number[] = [];
	const phases: number[] = [];
	const orders: number[][] = [];
	const name = (v: number) => v + 1;
	const alive = () => [...Array(n).keys()].filter((v) => !merged[v]);
	const panels = (key: number[], inA: boolean[], order: number[]): Panel[] => {
		const cols = alive();
		return [
			{
				kind: 'table',
				title: { en: 'key = weight to A', vi: 'key = trọng số nối với A' },
				rowHeaders: ['key'],
				colHeaders: cols.map(name),
				rows: [cols.map((v) => (inA[v] ? '·' : key[v]))],
				colMarks: Object.fromEntries(cols.map((v, i) => [i, inA[v] ? 'visited' : undefined])),
			},
			{ kind: 'array', title: { en: 'order of this phase', vi: 'thứ tự của pha này' }, values: order.map(name), indexBase: null },
			{ kind: 'text', title: { en: 'best cut so far', vi: 'lát cắt tốt nhất đến giờ' }, text: Number.isFinite(best) ? `${best}  ${setText(side.map(name))}` : '∞' },
		];
	};
	const baseMarks = () => {
		for (let v = 0; v < n; v += 1) {
			c.mark[v] = merged[v] ? 'muted' : undefined;
			c.sub[v] = rep[v] !== v ? `∈${name(rep[v])}` : undefined;
		}
		g.edges.forEach((e, i) => (c.edgeMark[i] = rep[e.u] === rep[e.v] ? 'muted' : undefined));
	};
	for (let phase = 1, cnt = n; cnt > 1; phase += 1, cnt -= 1) {
		const key = Array(n).fill(0) as number[];
		const inA = Array(n).fill(false) as boolean[];
		const order: number[] = [];
		let s = -1;
		let t = -1;
		baseMarks();
		for (let k = 0; k < cnt; k += 1) {
			let sel = -1;
			let top = -1;
			for (const v of alive()) if (!inA[v]) {
				if (top < 0 || key[v] > key[top]) top = v;
				if (byIndex ? sel < 0 : sel < 0 || key[v] > key[sel]) sel = v;
			}
			const topKey = key[top];
			inA[sel] = true;
			order.push(sel);
			[s, t] = [t, sel];
			const keyAtAdd = key[sel];
			for (const v of alive()) if (!inA[v]) key[v] += w[sel][v];
			const nodeMarks: Record<number, Mark | undefined> = {};
			for (const v of alive()) for (const x of group[v]) if (inA[v]) nodeMarks[x] = v === sel ? 'active' : 'visited';
			for (const v of alive()) if (!inA[v]) c.sub[v] = `k=${key[v]}`;
			const edgeMarks: Record<number, Mark> = {};
			g.edges.forEach((e, i) => {
				const a = rep[e.u];
				const b = rep[e.v];
				if (a !== b && ((a === sel && !inA[b]) || (b === sel && !inA[a]))) edgeMarks[i] = 'active';
			});
			if (k === cnt - 1) break;
			const msg = byIndex && topKey > keyAtAdd ? 'addIdx' : k === 0 ? 'first' : 'add';
			yield c.step(msg, {
				line: k === 0 ? L.add : L.key,
				vars: { phase, v: name(sel), 'key[v]': keyAtAdd },
				args: { phase, v: name(sel), key: keyAtAdd, top: topKey },
				nodeMarks,
				edgeMarks,
				panels: panels(key, inA, order),
			});
			for (const v of alive()) if (!inA[v]) c.sub[v] = `k=${key[v]}`;
		}
		const cut = key[t];
		phases.push(cut);
		orders.push(order.map(name));
		const isBest = cut < best;
		if (isBest) (best = cut), (side = [...group[t]].sort((a, b) => a - b));
		const nodeMarks: Record<number, Mark | undefined> = {};
		for (const x of group[t]) nodeMarks[x] = 'candidate';
		const edgeMarks: Record<number, Mark> = {};
		const inT = new Set(group[t]);
		g.edges.forEach((e, i) => {
			if (inT.has(e.u) !== inT.has(e.v)) edgeMarks[i] = 'candidate';
		});
		for (const v of alive()) if (v !== t) c.sub[v] = rep[v] !== v ? `∈${name(rep[v])}` : undefined;
		c.sub[t] = `k=${cut}`;
		yield c.step(isBest ? 'cutBest' : 'cut', {
			line: L.cut,
			vars: { s: name(s), t: name(t), 'key[t]': cut, best },
			args: { t: name(t), s: name(s), cut, best, group: setText(group[t].map(name).sort((a, b) => a - b)) },
			nodeMarks,
			edgeMarks,
			panels: panels(key, inA, order),
		});
		// contract t into s
		group[s].push(...group[t]);
		for (const x of group[t]) rep[x] = s;
		for (let v = 0; v < n; v += 1) (w[s][v] += w[t][v]), (w[v][s] = w[s][v]);
		w[s][s] = 0;
		merged[t] = true;
	}
	baseMarks();
	const sideSet = new Set(side);
	for (let v = 0; v < n; v += 1) c.mark[v] = sideSet.has(v) ? 'done' : undefined;
	g.edges.forEach((e, i) => (c.edgeMark[i] = sideSet.has(e.u) !== sideSet.has(e.v) ? 'done' : undefined));
	for (let v = 0; v < n; v += 1) c.sub[v] = undefined;
	const value = Number.isFinite(best) ? best : 0;
	const result: SwResult = { best: value, side: side.map(name), phases, orders };
	yield c.step(byIndex ? 'doneIdx' : 'done', {
		line: L.ret,
		vars: { best: value },
		args: { best: value, side: setText(side.map(name)) },
		panels: [{ kind: 'text', title: { en: 'answer', vi: 'kết quả' }, text: `${value}  ${setText(side.map(name))}` }],
		result: { ...result },
	});
}

/** The worked example: Stoer and Wagner's own 8-vertex example (minimum cut 4, { 3, 4, 7, 8 }). Vertices 0-based here. */
export const swExample: GraphInput = {
	n: 8,
	directed: false,
	weighted: true,
	edges: [
		[1, 2, 2], [1, 5, 3], [2, 3, 3], [2, 5, 2], [2, 6, 2], [3, 4, 4],
		[3, 7, 2], [4, 7, 2], [4, 8, 2], [5, 6, 3], [6, 7, 1], [7, 8, 3],
	].map(([u, v, w]) => ({ u: u - 1, v: v - 1, w })),
};
const swPositions = [0.1, 0.36, 0.64, 0.9].flatMap((x) => [{ x, y: 0.22 }]).concat([0.1, 0.36, 0.64, 0.9].map((x) => ({ x, y: 0.78 })));

/** The counterexample: 1-3 (10), 2-4 (10), 3-4 (1). Minimum cut 1; index order answers 10. */
export const swCounter: GraphInput = {
	n: 4,
	directed: false,
	weighted: true,
	edges: [
		{ u: 0, v: 2, w: 10 },
		{ u: 1, v: 3, w: 10 },
		{ u: 2, v: 3, w: 1 },
	],
};

export const swDef: GraphAlgoDef = {
	key: 'sw',
	title: { en: 'Stoer–Wagner', vi: 'Stoer–Wagner' },
	code: swCode,
	messages: swMessages,
	directed: false,
	weighted: true,
	weightRange: [0, 20],
	base: 1,
	example: swExample,
	positions: swPositions,
	layout: 'circle',
	legend: swLegend,
	run: (g) => swRun(g, false),
};

export const swIndexDef: GraphAlgoDef = {
	...swDef,
	key: 'swidx',
	title: { en: 'Index order (wrong)', vi: 'Thứ tự chỉ số (sai)' },
	example: swCounter,
	positions: [
		{ x: 0.15, y: 0.25 },
		{ x: 0.85, y: 0.25 },
		{ x: 0.15, y: 0.75 },
		{ x: 0.85, y: 0.75 },
	],
	run: (g) => swRun(g, true),
};

/** Steps of a run (for tests and figures). */
export function swSteps(g: GraphInput = swExample, byIndex = false): GAStep[] {
	return [...swRun(g, byIndex)];
}

/** The machine-readable answer of a run. */
export function swAnswer(g: GraphInput, byIndex = false): SwResult {
	const steps = swSteps(g, byIndex);
	return steps[steps.length - 1].state.result as unknown as SwResult;
}

/** Indices of the steps the page shows as figures: the first phase's adds, its cut, and the phase that finds 4. */
export function swFrames() {
	const steps = swSteps();
	const cuts = steps.map((s, i) => (s.msg === 'cut' || s.msg === 'cutBest' ? i : -1)).filter((i) => i >= 0);
	const best = steps.findIndex((s) => s.msg === 'cutBest' && (s.args as Record<string, number>).cut === 4);
	return { first: 0, second: 1, cut1: cuts[0], cut2: cuts[1], best, last: steps.length - 1, cuts };
}

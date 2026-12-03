/**
 * Static figures and numbers of the Regular Expressions / Finite Automata page (EN and VI import the
 * same functions). Every figure is a state of the visualizer's model (regex.ts, which runs the lines of
 * templates/strings/regex-thompson-nfa.cpp): the overview is the finished Thompson NFA of (a|b)*abb,
 * the step figures are picked out of the run on the text "aabb" by message key, and the tables are the
 * simulation trace, the trace without the epsilon closure (counterexample) and the subset construction.
 * figures.test.ts asserts every number the page prints.
 * Convention: 0-based std::string, full-string membership, states numbered in creation order.
 */
import template from '../../../../../templates/strings/regex-thompson-nfa.cpp?raw';
import { collect, type Lang, type Step } from '../kit/types';
import type { Mark } from '../kit/marks';
import { buildNfa, closure, extractCode, layoutNfa, run, toDfa, trace, type Nfa, type NState, type RxState } from './regex';

export const CODE = extractCode(template);
export const WORKED_REGEX = '(a|b)*abb';
export const WORKED_TEXT = 'aabb';

const T = {
	en: {
		overview: 'Thompson NFA of (a|b)*abb: 8 states for a regex of 9 characters',
		alt: 'After a|b: split state 2 chooses a (state 0) or b (state 1)',
		star: 'After the star: split state 3 enters a|b or leaves; the exits of 0 and 1 loop back to 3',
		accept: 'After abb and the final patch: one fragment, start 3, accepting state 7',
		closure0: 'Start set = closure of state 3 = {0, 1, 4}',
		closure2: 'After "aa": still {0, 1, 4, 5}; the set never grows beyond the NFA',
		match: 'After "aabb": {0, 1, 4, 7} contains the accepting state 7: match',
		lStart: 'start state',
		lAccept: 'accepting state',
		lNew: 'created in this step',
		lActive: 'in the current state set',
		lDone: 'accepting state reached',
		lEps: 'epsilon move (dashed)',
		prefix: 'prefix read',
		set: 'state set (after closure)',
		accepts: 'contains 7?',
		yes: 'yes',
		no: 'no',
		traceTitle: 'Simulation of (a|b)*abb on "aabb"',
		ceTitle: 'Without the closure after each character',
		right: 'correct set',
		wrong: 'no closure after a character',
		dfaTitle: 'Subset construction for (a|b)*abb: 4 DFA states',
		dfaState: 'DFA state',
		nfaSet: 'NFA states',
		onA: 'on a',
		onB: 'on b',
		acc: 'accepting',
	},
	vi: {
		overview: 'NFA Thompson của (a|b)*abb: 8 trạng thái cho biểu thức 9 ký tự',
		alt: 'Sau a|b: trạng thái rẽ nhánh 2 chọn a (trạng thái 0) hoặc b (trạng thái 1)',
		star: 'Sau dấu sao: trạng thái rẽ nhánh 3 vào a|b hoặc đi ra; lối ra của 0 và 1 quay về 3',
		accept: 'Sau abb và lần nối cuối: một mảnh, bắt đầu ở 3, trạng thái chấp nhận 7',
		closure0: 'Tập ban đầu = bao đóng của trạng thái 3 = {0, 1, 4}',
		closure2: 'Sau "aa": vẫn là {0, 1, 4, 5}; tập không bao giờ lớn hơn NFA',
		match: 'Sau "aabb": {0, 1, 4, 7} chứa trạng thái chấp nhận 7: khớp',
		lStart: 'trạng thái đầu',
		lAccept: 'trạng thái chấp nhận',
		lNew: 'tạo ra ở bước này',
		lActive: 'thuộc tập trạng thái hiện tại',
		lDone: 'đã tới trạng thái chấp nhận',
		lEps: 'bước epsilon (nét đứt)',
		prefix: 'tiền tố đã đọc',
		set: 'tập trạng thái (sau bao đóng)',
		accepts: 'chứa 7?',
		yes: 'có',
		no: 'không',
		traceTitle: 'Mô phỏng (a|b)*abb trên "aabb"',
		ceTitle: 'Khi bỏ bao đóng sau mỗi ký tự',
		right: 'tập đúng',
		wrong: 'không lấy bao đóng sau ký tự',
		dfaTitle: 'Dựng tập con cho (a|b)*abb: 4 trạng thái DFA',
		dfaState: 'trạng thái DFA',
		nfaSet: 'các trạng thái NFA',
		onA: 'đọc a',
		onB: 'đọc b',
		acc: 'chấp nhận',
	},
} as const;

export interface GNode {
	id: number;
	label: string;
	sub?: string;
	x: number;
	y: number;
	mark?: Mark;
}
export interface GEdge {
	from: number;
	to: number;
	label?: string;
	mark?: Mark;
	dashed?: boolean;
}
export interface GraphFigure {
	graph: {
		nodes: GNode[];
		edges: GEdge[];
		title: string;
		width: number;
		height: number;
		directed: true;
		autoBend: true;
		radius: number;
	};
	title: string;
	legend: { mark: Mark; label: string }[];
}

export const worked = (): Nfa => buildNfa(WORKED_REGEX, CODE);
const POS = () => layoutNfa(worked());

export function exampleSteps(): Step<RxState>[] {
	return collect(run(WORKED_REGEX, WORKED_TEXT, CODE));
}

function draw(nodes: NState[], title: string, marks: Record<number, Mark>, hot: number[] = []): GraphFigure['graph'] {
	const pos = POS();
	const gnodes: GNode[] = nodes.map((v) => ({
		id: v.id,
		label: String(v.id),
		sub: v.type === 'SPLIT' ? 'ε' : v.type === 'MATCH' ? '✓' : v.ch,
		x: pos.get(v.id)!.x,
		y: pos.get(v.id)!.y,
		mark: marks[v.id],
	}));
	const edges: GEdge[] = [];
	for (const v of nodes) {
		if (v.type === 'SPLIT') {
			for (const u of [v.out1, v.out2]) if (u >= 0) edges.push({ from: v.id, to: u, dashed: true });
		} else if (v.out1 >= 0) edges.push({ from: v.id, to: v.out1, label: v.ch, mark: hot.includes(v.id) ? 'active' : undefined });
	}
	const cols = new Set([...pos.values()].map((p) => p.x)).size;
	return { nodes: gnodes, edges, title, width: Math.max(320, cols * 80), height: 200, directed: true, autoBend: true, radius: 16 };
}

/** F1: the finished NFA, start and accepting states marked. */
export function overview(lang: Lang): GraphFigure {
	const t = T[lang];
	const nfa = worked();
	const graph = draw(nfa.states, t.overview, { [nfa.start]: 'candidate', [nfa.accept]: 'done' });
	return {
		graph,
		title: t.overview,
		legend: [
			{ mark: 'candidate', label: t.lStart },
			{ mark: 'done', label: t.lAccept },
		],
	};
}

export type StepKey = 'alt' | 'star' | 'accept' | 'closure0' | 'closure2' | 'match';

/** Step figures: the visualizer's state after the step with this message key. */
export function stepFigure(key: StepKey, lang: Lang): GraphFigure {
	const t = T[lang];
	const steps = exampleSteps();
	let step: Step<RxState>;
	if (key === 'closure2') step = steps.filter((s) => s.msg === 'closure')[1];
	else step = steps.find((s) => s.msg === key)!;
	const s = step.state;
	const marks: Record<number, Mark> = {};
	let legend: { mark: Mark; label: string }[];
	if (s.phase === 'build') {
		for (const v of s.created) marks[v] = 'active';
		if (key === 'accept') marks[s.start] = 'candidate';
		legend = [{ mark: 'active', label: t.lNew }];
		if (key === 'accept') legend.push({ mark: 'candidate', label: t.lStart });
	} else {
		for (const v of s.active) marks[v] = 'candidate';
		legend = [{ mark: 'candidate', label: t.lActive }];
		if (s.verdict === 'match') {
			marks[s.accept] = 'done';
			legend.push({ mark: 'done', label: t.lDone });
		}
	}
	return { graph: draw(s.nodes, t[key], marks), title: t[key], legend };
}

export interface TableFigure {
	rows: (string | number)[][];
	colHeaders: string[];
	marks: Record<string, Mark>;
	title: string;
}

const fmt = (set: number[]) => (set.length ? `{${[...set].sort((a, b) => a - b).join(', ')}}` : '∅');

/** The simulation trace: one row per prefix. */
export function traceTable(lang: Lang): TableFigure {
	const t = T[lang];
	const nfa = worked();
	const tr = trace(nfa, WORKED_TEXT);
	const rows = tr.map((set, i) => [i === 0 ? 'ε' : WORKED_TEXT.slice(0, i), fmt(set), set.includes(nfa.accept) ? t.yes : t.no]);
	const marks: Record<string, Mark> = { [`${rows.length - 1},2`]: 'done' };
	return { rows, colHeaders: [t.prefix, t.set, t.accepts], marks, title: t.traceTitle };
}

/** The bug: after a character, take the out1 targets as they are (splits are never expanded). */
export function traceWithoutClosure(nfa: Nfa, text: string): number[][] {
	let cur = closure(nfa.states, [nfa.start]); // the start closure is kept: only the per-character one is missing
	const out = [cur];
	for (const c of text) {
		cur = cur.filter((x) => nfa.states[x].type === 'ANY' || (nfa.states[x].type === 'CHAR' && nfa.states[x].ch === c)).map((x) => nfa.states[x].out1);
		cur = [...new Set(cur)];
		out.push(cur);
	}
	return out;
}

export function counterexample(lang: Lang): TableFigure {
	const t = T[lang];
	const nfa = worked();
	const good = trace(nfa, WORKED_TEXT);
	const bad = traceWithoutClosure(nfa, WORKED_TEXT);
	const rows = good.map((set, i) => [i === 0 ? 'ε' : WORKED_TEXT.slice(0, i), fmt(set), fmt(bad[i])]);
	const marks: Record<string, Mark> = {};
	rows.forEach((r, i) => {
		if (r[1] !== r[2]) marks[`${i},2`] = 'bad';
	});
	return { rows, colHeaders: [t.prefix, t.right, t.wrong], marks, title: t.ceTitle };
}

/** Subset construction table (Going Deeper). */
export function dfaTable(lang: Lang): TableFigure {
	const t = T[lang];
	const d = toDfa(worked(), 'ab');
	const names = d.sets.map((_, i) => String.fromCharCode(65 + i));
	const rows = d.sets.map((set, i) => [names[i], fmt(set), names[d.next[i][0]], names[d.next[i][1]], d.accepting[i] ? t.yes : t.no]);
	const marks: Record<string, Mark> = {};
	d.accepting.forEach((a, i) => {
		if (a) marks[`${i},4`] = 'done';
	});
	return { rows, colHeaders: [t.dfaState, t.nfaSet, t.onA, t.onB, t.acc], marks, title: t.dfaTitle };
}

/** Number of ways to cut a^n into pieces a and aa: the Fibonacci number F(n + 1). */
export function cuts(n: number): number {
	let a = 1, b = 1; // ways(0), ways(1)
	for (let i = 2; i <= n; i++) [a, b] = [b, a + b];
	return n === 0 ? 1 : b;
}

/** Numbers of "How Far It Scales" (the motivating problem's limits). */
export function scale() {
	const m = 1000;
	const n = 10000;
	const q = 10;
	const bytesPerState = 16; // type (4) + ch (1, padded to 4) + out1 (4) + out2 (4)
	return {
		m,
		n,
		q,
		states: m + 1,
		perQuery: m * n,
		total: q * m * n,
		bytesPerState,
		nfaKB: Math.round(((m + 1) * bytesPerState) / 102.4) / 10,
		cuts40: cuts(40),
	};
}

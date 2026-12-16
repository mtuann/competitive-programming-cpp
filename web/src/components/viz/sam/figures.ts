/**
 * Static figures and numbers of the Suffix Automaton page (EN and VI import the same functions).
 * Every figure is a state of the visualizer's model (sam.ts, which runs the lines of
 * templates/strings/suffix-automaton.cpp): the overview is the finished automaton of "abaa" (the
 * sample of the motivating problem), the step figures are picked out of the build of "abaabb" by
 * message key, and the counterexample shows the occurrence counts when a clone starts with occ = 1.
 * figures.test.ts asserts every number the page prints.
 * Convention: 0-based std::string over 'a'-'z'; state 0 is the root (len 0, link -1).
 */
import template from '../../../../../templates/strings/suffix-automaton.cpp?raw';
import { collect, type Lang, type Step } from '../kit/types';
import type { Mark } from '../kit/marks';
import { extractCode, run, type SamNode, type SamState } from './sam';

export const CODE = extractCode(template);

export const OVERVIEW_STRING = 'abaa';
export const WORKED_STRING = 'abaabb';

const T = {
	en: {
		overview: 'Suffix automaton of "abaa": 5 states, 8 distinct substrings',
		create: 'Append the last b: state 6 for the prefix "abaabb"',
		walk: 'States 5 and 2 had no b edge: the suffix-link walk sends both to the new state 6',
		conflict: 'The walk reaches the root p = 0, which already has b to q = 2, but len[p] + 1 = 1 is below len[q] = 2',
		clone: 'Clone 7 takes the short class "b"; q = 2 keeps "ab"',
		done: 'Finished automaton of "abaabb": 8 states, 16 distinct substrings',
		counterexample: 'Occurrence counts when the clone starts with occ = 1',
		lRoot: 'root (empty string)',
		lCur: 'new state of this append',
		lWalk: 'states visited by the suffix-link walk',
		lQ: 'q: holds strings that are too long, must be split',
		lClone: 'the clone (and the states linked to it)',
		lTerminal: 'terminal: accepts a suffix of the whole string',
		lTrans: 'transition (solid, labeled by its character)',
		lLink: 'suffix link (dashed)',
		lWrong: 'wrong count',
		state: 'state',
		longest: 'longest',
		len: 'len',
		linkLen: 'len[link]',
		interval: 'lengths',
		count: 'new substrings',
		total: 'total',
		substring: 'substring',
		right: 'correct',
		got: 'with occ[clone] = 1',
	},
	vi: {
		overview: 'Automaton hậu tố của "abaa": 5 trạng thái, 8 xâu con phân biệt',
		create: 'Thêm chữ b cuối: trạng thái 6 cho tiền tố "abaabb"',
		walk: 'Trạng thái 5 và 2 chưa có cạnh b: đường đi theo liên kết hậu tố cho cả hai trỏ tới trạng thái mới 6',
		conflict: 'Đường đi tới gốc p = 0, gốc đã có cạnh b tới q = 2, nhưng len[p] + 1 = 1 nhỏ hơn len[q] = 2',
		clone: 'Bản sao 7 nhận lớp ngắn "b"; q = 2 giữ "ab"',
		done: 'Automaton hoàn chỉnh của "abaabb": 8 trạng thái, 16 xâu con phân biệt',
		counterexample: 'Số lần xuất hiện khi bản sao khởi tạo occ = 1',
		lRoot: 'gốc (xâu rỗng)',
		lCur: 'trạng thái mới của lần thêm này',
		lWalk: 'các trạng thái đã ghé khi đi theo liên kết hậu tố',
		lQ: 'q: chứa các xâu quá dài, phải tách',
		lClone: 'bản sao (và các trạng thái trỏ tới nó)',
		lTerminal: 'trạng thái kết thúc: nhận một hậu tố của cả xâu',
		lTrans: 'cạnh chuyển (nét liền, ghi ký tự)',
		lLink: 'liên kết hậu tố (nét đứt)',
		lWrong: 'đếm sai',
		state: 'trạng thái',
		longest: 'xâu dài nhất',
		len: 'len',
		linkLen: 'len[link]',
		interval: 'độ dài',
		count: 'xâu con mới',
		total: 'tổng',
		substring: 'xâu con',
		right: 'đúng',
		got: 'khi occ[clone] = 1',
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
export interface GraphProps {
	nodes: GNode[];
	edges: GEdge[];
	title: string;
	width: number;
	height: number;
	directed: true;
	autoBend: true;
	radius: number;
}
export interface GraphFigure {
	graph: GraphProps;
	title: string;
	legend: { mark: Mark; label: string }[];
}

const show = (s: string) => (s === '' ? 'ε' : s);

/** Final state of a build, straight from the visualizer's model. */
export function finalState(s: string): SamState {
	return collect(run(s, CODE)).at(-1)!.state;
}

/** Rows: non-clone states on the top line (by len), clones on a second line. */
function place(nodes: SamNode[], maxLen: number): Map<number, { x: number; y: number }> {
	const rows = new Map<number, number>();
	const used = new Map<number, number>();
	for (const v of nodes) {
		if (!v.isClone) rows.set(v.id, 0);
		else {
			const r = (used.get(v.len) ?? 0) + 1;
			used.set(v.len, r);
			rows.set(v.id, r);
		}
	}
	const maxRow = Math.max(0, ...rows.values());
	const pos = new Map<number, { x: number; y: number }>();
	for (const v of nodes)
		pos.set(v.id, {
			x: maxLen === 0 ? 0.5 : v.len / maxLen,
			y: maxRow === 0 ? 0.5 : (rows.get(v.id) ?? 0) / maxRow,
		});
	return pos;
}

function draw(state: SamState, title: string, lang: Lang, marks: Record<number, Mark> = {}, hot: [number, string][] = []): GraphFigure {
	const t = T[lang];
	const nodes = state.nodes;
	const maxLen = Math.max(0, ...nodes.map((n) => n.len));
	const pos = place(nodes, maxLen);
	const hotSet = new Set(hot.map(([v, c]) => `${v}|${c}`));
	const gnodes: GNode[] = nodes.map((v) => ({
		id: v.id,
		label: String(v.id),
		sub: v.id === 0 ? t.lRoot : `${show(v.longest)} · ${v.len}`,
		x: pos.get(v.id)!.x,
		y: pos.get(v.id)!.y,
		mark: marks[v.id],
	}));
	const edges: GEdge[] = [];
	for (const v of nodes)
		for (const [c, to] of Object.entries(v.next))
			edges.push({ from: v.id, to, label: c, mark: hotSet.has(`${v.id}|${c}`) ? 'active' : undefined });
	for (const v of nodes) if (v.link >= 0) edges.push({ from: v.id, to: v.link, dashed: true, mark: 'candidate' });
	const legend: { mark: Mark; label: string }[] = [];
	const seen = new Set<Mark>();
	for (const v of gnodes)
		if (v.mark && !seen.has(v.mark)) {
			seen.add(v.mark);
			legend.push({
				mark: v.mark,
				label: v.mark === 'active' ? t.lCur : v.mark === 'visited' ? t.lWalk : v.mark === 'bad' ? t.lQ : v.mark === 'done' ? t.lClone : t.lTerminal,
			});
		}
	legend.push({ mark: 'candidate', label: t.lLink });
	const hasClone = nodes.some((n) => n.isClone);
	return {
		graph: {
			nodes: gnodes,
			edges,
			title,
			width: Math.max(360, (maxLen + 1) * 92),
			height: hasClone ? 230 : 150,
			directed: true,
			autoBend: true,
			radius: 17,
		},
		title,
		legend,
	};
}

/** F1: the finished automaton of the sample string "abaa" (no clone: the clean picture). */
export function overview(lang: Lang): GraphFigure {
	const state = finalState(OVERVIEW_STRING);
	const marks: Record<number, Mark> = {};
	for (const v of state.terminal) marks[v] = 'done';
	const fig = draw(state, T[lang].overview, lang, marks);
	fig.legend = [
		{ mark: 'done', label: T[lang].lTerminal },
		{ mark: 'candidate', label: T[lang].lLink },
	];
	return fig;
}

/** The steps of the worked example, picked by message key (the last one of each kind). */
export function exampleSteps(): Record<string, Step<SamState>> {
	const steps = collect(run(WORKED_STRING, CODE));
	const by: Record<string, Step<SamState>> = {};
	for (const s of steps) by[s.msg] = s;
	return by;
}

export function stepFigure(key: 'create' | 'walk' | 'conflict' | 'clone' | 'done', lang: Lang): GraphFigure {
	const steps = exampleSteps();
	const t = T[lang];
	if (key === 'create') {
		const st = steps.create.state;
		return draw(st, t.create, lang, { [st.cur!]: 'active' });
	}
	if (key === 'walk') {
		const st = (steps.walk ?? steps.walk1).state;
		const marks: Record<number, Mark> = { [st.cur!]: 'active' };
		for (const v of st.walked) marks[v] = 'visited';
		return draw(st, t.walk, lang, marks, st.hotEdges);
	}
	if (key === 'conflict') {
		const st = steps.qConflict.state;
		const marks: Record<number, Mark> = { [st.cur!]: 'active', [st.q!]: 'bad' };
		for (const v of st.walked) if (!(v in marks)) marks[v] = 'visited';
		return draw(st, t.conflict, lang, marks, st.hotEdges);
	}
	if (key === 'clone') {
		const st = steps.relink.state;
		const marks: Record<number, Mark> = { [st.cur!]: 'active', [st.clone!]: 'done', [st.q!]: 'bad' };
		return draw(st, t.clone, lang, marks);
	}
	const st = steps.done.state;
	const marks: Record<number, Mark> = {};
	for (const v of st.terminal) marks[v] = 'done';
	const fig = draw(st, t.done, lang, marks);
	fig.legend = [
		{ mark: 'done', label: T[lang].lTerminal },
		{ mark: 'candidate', label: T[lang].lLink },
	];
	return fig;
}

export interface TableFigure {
	rows: (string | number)[][];
	colHeaders: string[];
	marks: Record<string, Mark>;
	title: string;
}

/** The length-interval table of "abaa": one row per non-root state, summing to 8. */
export function intervalTable(lang: Lang): TableFigure {
	const t = T[lang];
	const st = finalState(OVERVIEW_STRING);
	const rows: (string | number)[][] = [];
	let total = 0;
	for (const v of st.nodes) {
		if (v.id === 0) continue;
		const lo = st.nodes[v.link].len;
		total += v.len - lo;
		rows.push([v.id, show(v.longest), lo, v.len, `(${lo}, ${v.len}]`, v.len - lo]);
	}
	rows.sort((a, b) => Number(a[0]) - Number(b[0]));
	rows.push(['', t.total, '', '', '', total]);
	const marks: Record<string, Mark> = {};
	for (let c = 0; c < 6; c++) marks[`${rows.length - 1},${c}`] = 'done';
	return {
		rows,
		colHeaders: [t.state, t.longest, t.linkLen, t.len, t.interval, t.count],
		marks,
		title: `${T[lang].overview}`,
	};
}

/** The occurrence counts of "abaabb": correct, and what a clone with occ = 1 would print. */
export function counterexample(lang: Lang): TableFigure {
	const t = T[lang];
	const st = finalState(WORKED_STRING);
	const nodes = st.nodes;
	const order = nodes.map((n) => n.id).sort((a, b) => nodes[a].len - nodes[b].len);
	const propagate = (init: (v: SamNode) => number) => {
		const occ = nodes.map(init);
		for (let i = order.length - 1; i >= 1; i--) occ[nodes[order[i]].link] += occ[order[i]];
		return occ;
	};
	const right = propagate((v) => (v.id === 0 ? 0 : v.isClone ? 0 : 1));
	const wrong = propagate((v) => (v.id === 0 ? 0 : 1));
	const walk = (p: string) => {
		let v = 0;
		for (const c of p) v = nodes[v].next[c]!;
		return v;
	};
	const probes = ['a', 'b', 'ab', 'ba', 'abb'];
	const rows: (string | number)[][] = probes.map((p) => {
		const v = walk(p);
		return [p, v, right[v], wrong[v]];
	});
	const marks: Record<string, Mark> = {};
	rows.forEach((r, i) => {
		if (r[2] !== r[3]) marks[`${i},3`] = 'bad';
	});
	return { rows, colHeaders: [t.substring, t.state, t.right, t.got], marks, title: t.counterexample };
}

/** Numbers of "How Far It Scales" for n = 10^5 (the limit of the motivating problem). */
export function scale() {
	const n = 100000;
	const states = 2 * n - 1;
	const bytesPerState = 4 * 26 + 4 + 4 + 8; // next[26] + len + link + occ
	return {
		n,
		substrings: (n * (n + 1)) / 2,
		states,
		transitions: 3 * n - 4,
		bytesPerState,
		megabytes: Math.round((states * bytesPerState) / 1e5) / 10, // decimal MB (10^6 bytes), as on the suffix-tree page
	};
}

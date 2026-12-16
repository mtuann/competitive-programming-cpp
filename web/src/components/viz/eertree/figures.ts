/**
 * Static figures and numbers of the Eertree page (EN and VI import the same functions).
 * Every figure is a state of the visualizer's model (eertree.ts, which runs the lines of
 * templates/strings/eertree.cpp): the overview is the finished tree of "aba" (the sample of the
 * motivating problem), the step figures come from the last append of "abaabab", and the
 * counterexample shows the occurrence counts when nothing is pushed down the suffix links.
 * figures.test.ts asserts every number the page prints.
 */
import template from '../../../../../templates/strings/eertree.cpp?raw';
import { collect, type Lang, type Step } from '../kit/types';
import type { Mark } from '../kit/marks';
import { extractCode, run, type EerNode, type EerState } from './eertree';

export const CODE = extractCode(template);

export const OVERVIEW_STRING = 'aba';
export const WORKED_STRING = 'abaabab';
export const REUSE_STRING = 'aababbaa';

const T = {
	en: {
		overview: 'Eertree of "aba": 2 roots and 3 palindromes',
		append: 'Append the last b of "abaabab": last = 7 ("abaaba")',
		walk: 'Nodes 7 and 4 cannot be wrapped by b; node 2 ("a") can, because s[4] = b',
		create: 'Node 8 for "bab", len = len[2] + 2 = 3: the one new palindrome of this append',
		link: 'A second walk 1 → 0 finds the longest proper palindromic suffix: link[8] = 3 ("b")',
		done: 'Finished eertree of "abaabab": 7 palindromes in 9 nodes',
		reuse: 'Last append of "aababbaa": "aa" already exists, so no node is created',
		counterexample: 'Occurrence counts without the push down the suffix links',
		depthTitle: 'Palindromes ending at each position of "abaabab"',
		lOdd: 'odd root (len −1)',
		lEven: 'even root (len 0)',
		lLast: 'last: longest palindromic suffix',
		lWalk: 'visited by the suffix-link walk',
		lCur: 'the palindrome the new character wraps',
		lNew: 'the new node',
		lLink: 'suffix link (dashed)',
		lEdge: 'transition: wrap with this character',
		lWrong: 'wrong count',
		pos: 'position',
		ch: 'character',
		node: 'node',
		depth: 'count',
		which: 'the palindromes',
		pal: 'palindrome',
		right: 'correct',
		got: 'raw occ',
		len: 'len',
	},
	vi: {
		overview: 'Eertree của "aba": 2 gốc và 3 xâu đối xứng',
		append: 'Thêm chữ b cuối của "abaabab": last = 7 ("abaaba")',
		walk: 'Nút 7 và 4 không bọc được bằng b; nút 2 ("a") thì được, vì s[4] = b',
		create: 'Nút 8 cho "bab", len = len[2] + 2 = 3: xâu đối xứng mới duy nhất của lần thêm này',
		link: 'Lượt đi thứ hai 1 → 0 tìm hậu tố đối xứng thực sự dài nhất: link[8] = 3 ("b")',
		done: 'Eertree hoàn chỉnh của "abaabab": 7 xâu đối xứng trong 9 nút',
		reuse: 'Lần thêm cuối của "aababbaa": "aa" đã có sẵn, nên không nút nào được tạo',
		counterexample: 'Số lần xuất hiện khi không đẩy xuống theo liên kết hậu tố',
		depthTitle: 'Số xâu đối xứng kết thúc tại mỗi vị trí của "abaabab"',
		lOdd: 'gốc lẻ (len −1)',
		lEven: 'gốc chẵn (len 0)',
		lLast: 'last: hậu tố đối xứng dài nhất',
		lWalk: 'đã ghé khi đi theo liên kết hậu tố',
		lCur: 'xâu đối xứng được ký tự mới bọc lại',
		lNew: 'nút mới',
		lLink: 'liên kết hậu tố (nét đứt)',
		lEdge: 'cạnh chuyển: bọc thêm ký tự này',
		lWrong: 'đếm sai',
		pos: 'vị trí',
		ch: 'ký tự',
		node: 'nút',
		depth: 'số lượng',
		which: 'các xâu đối xứng',
		pal: 'xâu đối xứng',
		right: 'đúng',
		got: 'occ thô',
		len: 'len',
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

/** Every step of a run, so a figure can pick one by message key and prefix length. */
export function steps(s: string): Step<EerState>[] {
	return collect(run(s, CODE));
}

export function finalState(s: string): EerState {
	return steps(s).at(-1)!.state;
}

/** Column = len (the odd root first), row = index inside the column. */
function place(nodes: EerNode[]): { pos: Map<number, { x: number; y: number }>; cols: number; rows: number } {
	const maxLen = Math.max(0, ...nodes.map((n) => n.len));
	const used = new Map<number, number>();
	const row = new Map<number, number>();
	for (const n of nodes) {
		const r = used.get(n.len) ?? 0;
		used.set(n.len, r + 1);
		row.set(n.id, r);
	}
	const rows = Math.max(1, ...used.values());
	const pos = new Map<number, { x: number; y: number }>();
	for (const n of nodes)
		pos.set(n.id, {
			x: (n.len + 1) / (maxLen + 1),
			y: rows === 1 ? 0.5 : (row.get(n.id) ?? 0) / (rows - 1),
		});
	return { pos, cols: maxLen + 2, rows };
}

function draw(state: EerState, title: string, lang: Lang, marks: Record<number, Mark> = {}, hot: [number, string][] = []): GraphFigure {
	const t = T[lang];
	const nodes = state.nodes;
	const { pos, cols, rows } = place(nodes);
	const hotSet = new Set(hot.map(([v, c]) => `${v}|${c}`));
	const gnodes: GNode[] = nodes.map((n) => ({
		id: n.id,
		label: String(n.id),
		sub: n.id < 2 ? (n.id === 0 ? t.lOdd : t.lEven) : `${n.pal} · ${n.len}`,
		x: pos.get(n.id)!.x,
		y: pos.get(n.id)!.y,
		mark: marks[n.id],
	}));
	const edges: GEdge[] = [];
	for (const n of nodes)
		for (const [c, to] of Object.entries(n.next))
			edges.push({ from: n.id, to, label: c, mark: hotSet.has(`${n.id}|${c}`) ? 'active' : undefined });
	for (const n of nodes) if (n.id >= 2) edges.push({ from: n.id, to: n.link, dashed: true, mark: 'candidate' });
	const legend: { mark: Mark; label: string }[] = [];
	const seen = new Set<Mark>();
	for (const n of gnodes)
		if (n.mark && !seen.has(n.mark)) {
			seen.add(n.mark);
			legend.push({
				mark: n.mark,
				label: n.mark === 'active' ? t.lNew : n.mark === 'visited' ? t.lWalk : n.mark === 'bad' ? t.lCur : t.lLast,
			});
		}
	legend.push({ mark: 'candidate', label: t.lLink });
	return {
		graph: {
			nodes: gnodes,
			edges,
			title,
			width: Math.max(360, cols * 96),
			height: 90 + rows * 86,
			directed: true,
			autoBend: true,
			radius: 17,
		},
		title,
		legend,
	};
}

/** F1: the finished eertree of the motivating sample "aba". */
export function overview(lang: Lang): GraphFigure {
	const st = finalState(OVERVIEW_STRING);
	const fig = draw(st, T[lang].overview, lang, { [st.last]: 'done' });
	fig.legend = [
		{ mark: 'done', label: T[lang].lLast },
		{ mark: 'candidate', label: T[lang].lLink },
	];
	return fig;
}

/** The steps of the last append of the worked example, by message key. */
export function stepFigure(key: 'append' | 'walk' | 'create' | 'link' | 'done', lang: Lang): GraphFigure {
	const all = steps(WORKED_STRING);
	const t = T[lang];
	if (key === 'done') {
		const st = all.at(-1)!.state;
		const fig = draw(st, t.done, lang, { [st.last]: 'done' });
		fig.legend = [
			{ mark: 'done', label: t.lLast },
			{ mark: 'candidate', label: t.lLink },
		];
		return fig;
	}
	const tail = all.filter((s) => s.state.done === WORKED_STRING.length - 1);
	if (key === 'append') {
		const st = tail.find((s) => s.msg === 'append')!.state;
		return draw(st, t.append, lang, { [st.last]: 'done' });
	}
	if (key === 'walk') {
		const st = tail.find((s) => s.msg === 'walk' || s.msg === 'walk1')!.state;
		const marks: Record<number, Mark> = {};
		for (const v of st.walk) marks[v] = 'visited';
		marks[st.cur!] = 'bad';
		return draw(st, t.walk, lang, marks);
	}
	if (key === 'create') {
		const st = tail.find((s) => s.msg === 'create')!.state;
		return draw(st, t.create, lang, { [st.created!]: 'active', [st.cur!]: 'bad' }, st.hotEdges);
	}
	const st = tail.find((s) => s.msg === 'linkWalk')!.state;
	const marks: Record<number, Mark> = { [st.created!]: 'active' };
	for (const v of st.walk2) if (!(v in marks)) marks[v] = 'visited';
	return draw(st, t.link, lang, marks, st.hotEdges);
}

/** The append of "aababbaa" that creates no node at all. */
export function reuseFigure(lang: Lang): GraphFigure {
	const st = steps(REUSE_STRING).find((s) => s.msg === 'reuse')!.state;
	const fig = draw(st, T[lang].reuse, lang, { [st.reused!]: 'done', [st.cur!]: 'bad' }, st.hotEdges);
	fig.legend = [
		{ mark: 'bad', label: T[lang].lCur },
		{ mark: 'done', label: T[lang].lLast },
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

const isPal = (x: string) => x === [...x].reverse().join('');

/** One row per position of "abaabab": how many palindromes end there, and which. */
export function depthTable(lang: Lang): TableFigure {
	const t = T[lang];
	const s = WORKED_STRING;
	const all = steps(s);
	const rows: (string | number)[][] = [];
	for (let pos = 0; pos < s.length; pos++) {
		const last = all.filter((x) => x.state.done === pos).at(-1)!.state;
		const node = last.created ?? last.reused ?? last.last;
		const which: string[] = [];
		for (let j = 0; j <= pos; j++) {
			const sub = s.slice(j, pos + 1);
			if (isPal(sub)) which.push(sub);
		}
		rows.push([pos + 1, s[pos], node, which.length, which.join(', ')]);
	}
	return {
		rows,
		colHeaders: [t.pos, t.ch, t.node, t.depth, t.which],
		marks: {},
		title: t.depthTitle,
	};
}

/** Occurrence counts of "abaabab": correct, and what a run without the push would print. */
export function counterexample(lang: Lang): TableFigure {
	const t = T[lang];
	const s = WORKED_STRING;
	const st = finalState(s);
	const direct = new Map<string, number>();
	// `occ` before the push: how often a node is the longest palindromic suffix.
	for (let pos = 0; pos < s.length; pos++) {
		for (let j = 0; j <= pos; j++) {
			const sub = s.slice(j, pos + 1);
			if (isPal(sub)) {
				direct.set(sub, (direct.get(sub) ?? 0) + 1);
				break; // only the longest one
			}
		}
	}
	const total = new Map<string, number>();
	for (let i = 0; i < s.length; i++)
		for (let j = i; j < s.length; j++) {
			const sub = s.slice(i, j + 1);
			if (isPal(sub)) total.set(sub, (total.get(sub) ?? 0) + 1);
		}
	const probes = ['a', 'b', 'aa', 'aba', 'bab'];
	const rows: (string | number)[][] = probes.map((p) => {
		const node = st.nodes.find((n) => n.pal === p && n.id >= 2)!;
		return [p, node.id, total.get(p) ?? 0, direct.get(p) ?? 0];
	});
	const marks: Record<string, Mark> = {};
	rows.forEach((r, i) => {
		if (r[2] !== r[3]) marks[`${i},3`] = 'bad';
	});
	return { rows, colHeaders: [t.pal, t.node, t.right, t.got], marks, title: t.counterexample };
}

/** Numbers of "How Far It Scales" for n = 10^5 (the limit of the motivating problem). */
export function scale() {
	const n = 100000;
	const nodes = n + 2;
	// next[26] + len + link + depth (116), 4 bytes of padding so occ is 8-aligned, occ, first_pos, 4 bytes of tail padding:
	// sizeof(Eertree::Node) == 136 with g++ and clang on 64-bit targets.
	const bytesPerNode = 4 * 26 + 4 + 4 + 4 + 4 + 8 + 4 + 4;
	return {
		n,
		substrings: (n * (n + 1)) / 2,
		nodes,
		bytesPerNode,
		megabytes: Math.round(((nodes * bytesPerNode) / (1024 * 1024)) * 10) / 10,
	};
}

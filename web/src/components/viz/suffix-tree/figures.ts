/**
 * Static figures and numbers of the Suffix Tree page (EN and VI import the same functions). Every tree
 * figure is a state of the visualizer's model (ukkonen.ts, which runs the lines of
 * templates/strings/suffix-tree.cpp): the overview is the finished tree of the motivating sample
 * "aybabtu" with the query "bab", the step figures are picked out of the run on "abab" by message key,
 * and the tables are the phase trace, the tree without the terminator (counterexample) and the leaf
 * order = suffix array. figures.test.ts asserts every number the page prints.
 * Convention: 0-based std::string, terminator '{' sorted before 'a', nodes numbered in creation order.
 */
import template from '../../../../../templates/strings/suffix-tree.cpp?raw';
import { collect, type Lang, type Step } from '../kit/types';
import type { Mark } from '../kit/marks';
import { aggregates, buildTree, children, depths, edgeText, extractCode, isLeaf, locate, run, TERM, type SNode, type StState } from './ukkonen';

export const CODE = extractCode(template);
export const WORKED_TEXT = 'abab';
export const WORKED_PATTERN = 'ba';
export const SAMPLE_TEXT = 'aybabtu';
export const SAMPLE_PATTERN = 'bab';

const T = {
	en: {
		overview: 'Suffix tree of aybabtu{: the pattern bab ends inside the edge into node 3 (leaf [2]), so its answer is the smallest start below that point, 2',
		short: { overview: 'Suffix tree of aybabtu{', p1: 'After phase 1', stop3: 'After phase 3', split: 'Phase 4: split', linkSplit: 'Phase 4: link', final: 'Finished tree of abab{', query: 'Query "ba"' },
		overviewCap: 'Edge labels are pieces of the text. [k] = the leaf of the suffix that starts at k. Blue: the walk of "bab"; green: the node just below its end.',
		p1: 'Phase 1 done: two leaves, "ab" and "b"; both edges end at the open end',
		stop3: 'Phase 3: "ab" and "b" are already in the tree (inside edges); nothing is created, only the leaves grew',
		split: 'Phase 4 (the terminator): the active point "ab" ends inside an edge: split it (node 3) and hang node 4, the leaf [2]',
		linkSplit: 'The suffix link of 3 must spell "b": walking down from the root ends inside the edge "bab{", which is split (node 5)',
		final: 'The finished tree of abab{: 8 nodes, 5 leaves, suffix links dashed',
		query: 'Query "ba": the walk ends inside the edge into node 2; below it is only the leaf [1]',
		lWalk: 'edges walked by the query',
		lAnswer: 'node just below the end of the pattern',
		lNew: 'created in this step',
		lAp: 'active point (end of the longest implicit suffix)',
		lLink: 'suffix link',
		phase: 'phase',
		ch: 'character',
		yes: 'yes',
		no: 'no',
		ap: 'active point after',
		newLeaves: 'new leaves',
		splits: 'splits',
		stopped: 'stopped early',
		traceTitle: 'Ukkonen on abab{: one row per phase',
		pattern: 'pattern',
		trueCount: 'occurrences',
		noTermCount: 'count without {',
		firstT: 'first (with {)',
		firstN: 'first (without {)',
		ceTitle: 'Without the terminator, "ab" and "b" end inside edges and have no leaf',
		rank: 'rank',
		start: 'start',
		suffix: 'suffix',
		lcp: 'LCP with the previous',
		saTitle: 'Leaves of abab{ in preorder = the suffix array; LCP = string depth of the lowest common ancestor',
	},
	vi: {
		overview: 'Cây hậu tố của aybabtu{: mẫu bab kết thúc giữa cạnh vào nút 3 (lá [2]), nên đáp án là vị trí bắt đầu nhỏ nhất bên dưới điểm đó, 2',
		short: { overview: 'Cây hậu tố của aybabtu{', p1: 'Sau pha 1', stop3: 'Sau pha 3', split: 'Pha 4: tách cạnh', linkSplit: 'Pha 4: liên kết', final: 'Cây hoàn chỉnh của abab{', query: 'Truy vấn "ba"' },
		overviewCap: 'Nhãn cạnh là các đoạn của văn bản. [k] = lá của hậu tố bắt đầu tại k. Xanh dương: đường đi của "bab"; xanh lá: nút ngay dưới điểm kết thúc.',
		p1: 'Xong pha 1: hai lá, "ab" và "b"; cả hai cạnh đều kết thúc ở đầu mở',
		stop3: 'Pha 3: "ab" và "b" đã có trong cây (nằm giữa cạnh); không tạo gì, chỉ các lá dài thêm',
		split: 'Pha 4 (ký tự kết thúc): điểm hoạt động "ab" nằm giữa một cạnh: tách cạnh đó (nút 3) và treo nút 4, lá [2]',
		linkSplit: 'Liên kết hậu tố của 3 phải ghi "b": đi xuống từ gốc dừng giữa cạnh "bab{", cạnh này bị tách (nút 5)',
		final: 'Cây hoàn chỉnh của abab{: 8 nút, 5 lá, liên kết hậu tố là nét đứt',
		query: 'Truy vấn "ba": đường đi kết thúc giữa cạnh vào nút 2; bên dưới chỉ có lá [1]',
		lWalk: 'các cạnh truy vấn đi qua',
		lAnswer: 'nút ngay dưới điểm kết thúc của mẫu',
		lNew: 'tạo ra ở bước này',
		lAp: 'điểm hoạt động (cuối hậu tố ẩn dài nhất)',
		lLink: 'liên kết hậu tố',
		phase: 'pha',
		ch: 'ký tự',
		yes: 'có',
		no: 'không',
		ap: 'điểm hoạt động sau đó',
		newLeaves: 'lá mới',
		splits: 'số lần tách',
		stopped: 'dừng sớm',
		traceTitle: 'Ukkonen trên abab{: mỗi pha một dòng',
		pattern: 'mẫu',
		trueCount: 'số lần xuất hiện',
		noTermCount: 'đếm khi không có {',
		firstT: 'đầu tiên (có {)',
		firstN: 'đầu tiên (không có {)',
		ceTitle: 'Không có ký tự kết thúc, "ab" và "b" kết thúc giữa cạnh và không có lá',
		rank: 'hạng',
		start: 'bắt đầu',
		suffix: 'hậu tố',
		lcp: 'LCP với dòng trước',
		saTitle: 'Các lá của abab{ theo thứ tự tiền thứ tự = mảng hậu tố; LCP = độ sâu xâu của tổ tiên chung thấp nhất',
	},
} as const;

export interface TNode {
	id: number;
	parent: number | null;
	label: string;
	sub?: string;
	edgeLabel?: string;
	mark?: Mark;
	edgeMark?: Mark;
}
export interface TreeFigure {
	tree: { nodes: TNode[]; extraEdges: { from: number; to: number; mark?: Mark }[]; title: string; caption?: string; nodeWidth: number; slotGap: number; levelHeight: number; minScale: number; directed: true };
	legend: { mark: Mark; label: string }[];
}

/** Preorder of the current tree (children in the template's order), so TreeView lays it out alphabetically. */
function preorder(nodes: SNode[]): number[] {
	const out: number[] = [];
	const stack = [0];
	while (stack.length) {
		const v = stack.pop()!;
		out.push(v);
		const ch = children(nodes, v);
		for (let k = ch.length - 1; k >= 0; k--) stack.push(ch[k]);
	}
	return out;
}

export interface DrawOptions {
	marks?: Record<number, Mark>;
	edgeMarks?: Record<number, Mark>;
	links?: boolean;
	/** Suffix link to highlight: [from, to]. */
	hotLink?: [number, number] | null;
}

/** TreeView props of a state of the construction (shared by the figures and the visualizer). */
export function drawTree(st: Pick<StState, 'nodes' | 's' | 'end'>, o: DrawOptions = {}) {
	const { nodes, s, end } = st;
	const n = s.length;
	const d = depths(nodes);
	const tn: TNode[] = preorder(nodes).map((v) => {
		const leaf = isLeaf(nodes, v, n);
		return {
			id: v,
			parent: v === 0 ? null : nodes[v].par,
			label: String(v),
			sub: leaf ? `[${n - d[v]}]` : undefined,
			edgeLabel: v === 0 ? undefined : edgeText(s, nodes[v], end, n),
			mark: o.marks?.[v],
			edgeMark: o.edgeMarks?.[v],
		};
	});
	const extraEdges: { from: number; to: number; mark?: Mark }[] = [];
	if (o.links)
		for (const x of nodes)
			if (x.id !== 0 && !isLeaf(nodes, x.id, n) && x.link >= 0) {
				const hot = o.hotLink && o.hotLink[0] === x.id;
				extraEdges.push({ from: x.id, to: x.link, mark: hot ? 'active' : 'visited' });
			}
	if (o.hotLink && !extraEdges.some((e) => e.from === o.hotLink![0])) extraEdges.push({ from: o.hotLink[0], to: o.hotLink[1], mark: 'active' });
	return { nodes: tn, extraEdges };
}

/** Marks for the active point: the node itself, or the edge into it when the point is inside the edge. */
export function pointMarks(st: StState): { marks: Record<number, Mark>; edgeMarks: Record<number, Mark> } {
	const marks: Record<number, Mark> = {};
	const edgeMarks: Record<number, Mark> = {};
	const { v, pos } = st.ptr;
	const len = v === 0 ? 0 : Math.min(st.nodes[v].r, st.end) - st.nodes[v].l;
	if (v !== 0 && pos < len) edgeMarks[v] = 'candidate';
	else marks[v] = 'candidate';
	return { marks, edgeMarks };
}

const SIZE = { nodeWidth: 34, slotGap: 44, levelHeight: 70, minScale: 0.75, directed: true as const };

export function exampleSteps(text = WORKED_TEXT, pattern = WORKED_PATTERN): Step<StState>[] {
	return collect(run(text, pattern, CODE));
}

/** F1: the finished tree of the motivating sample with the query "bab". */
export function overview(lang: Lang): TreeFigure {
	const t = T[lang];
	const steps = exampleSteps(SAMPLE_TEXT, SAMPLE_PATTERN);
	const last = steps.at(-1)!.state;
	const marks: Record<number, Mark> = { [last.found]: 'done' };
	const edgeMarks: Record<number, Mark> = {};
	for (const v of last.path) edgeMarks[v] = 'visited';
	for (const v of last.path.slice(0, -1)) marks[v] = 'visited';
	const { nodes, extraEdges } = drawTree({ ...last, end: last.s.length }, { marks, edgeMarks });
	return {
		tree: { nodes, extraEdges, title: t.short.overview, caption: `${t.overview}. ${t.overviewCap}`, ...SIZE },
		legend: [
			{ mark: 'visited', label: t.lWalk },
			{ mark: 'done', label: t.lAnswer },
		],
	};
}

export type StepKey = 'p1' | 'stop3' | 'split' | 'linkSplit' | 'final' | 'query';

export function pickStep(key: StepKey, steps = exampleSteps()): Step<StState> {
	if (key === 'p1') return steps.filter((x) => x.msg === 'root')[1];
	if (key === 'stop3') return steps.filter((x) => x.msg === 'stop')[1];
	if (key === 'final') return steps.find((x) => x.msg === 'built')!;
	if (key === 'query') return steps.at(-1)!;
	return steps.find((x) => x.msg === key)!;
}

export function stepFigure(key: StepKey, lang: Lang): TreeFigure {
	const t = T[lang];
	const st = pickStep(key).state;
	const legend: { mark: Mark; label: string }[] = [];
	let o: DrawOptions;
	if (key === 'query') {
		const edgeMarks: Record<number, Mark> = {};
		for (const v of st.path) edgeMarks[v] = 'visited';
		o = { marks: { [st.found]: 'done' }, edgeMarks };
		legend.push({ mark: 'visited', label: t.lWalk }, { mark: 'done', label: t.lAnswer });
	} else if (key === 'final') {
		o = { links: true };
		legend.push({ mark: 'visited', label: t.lLink });
	} else {
		const pm = pointMarks(st);
		const marks: Record<number, Mark> = { ...pm.marks };
		for (const v of st.created) marks[v] = 'active';
		o = { marks, edgeMarks: pm.edgeMarks, links: true, hotLink: st.linkStep };
		if (st.created.length) legend.push({ mark: 'active', label: t.lNew });
		legend.push({ mark: 'candidate', label: t.lAp });
		if (st.linkStep) legend.push({ mark: 'active', label: t.lLink });
	}
	const { nodes, extraEdges } = drawTree(st, o);
	return { tree: { nodes, extraEdges, title: t.short[key], caption: t[key], ...SIZE }, legend };
}

export interface TableFigure {
	rows: (string | number)[][];
	colHeaders: string[];
	marks: Record<string, Mark>;
	title: string;
}

/** One row per phase of the worked example: what happened and where the active point is after it. */
export function phaseTable(lang: Lang): TableFigure {
	const t = T[lang];
	const steps = exampleSteps();
	const rows: (string | number)[][] = [];
	const marks: Record<string, Mark> = {};
	for (let k = 0; k < steps.length; k++) {
		const msg = steps[k].msg;
		if (msg !== 'phase' && msg !== 'phaseTerm') continue;
		const i = steps[k].vars!.i as number;
		let j = k + 1;
		const inPhase: Step<StState>[] = [];
		while (j < steps.length && !['phase', 'phaseTerm', 'built'].includes(steps[j].msg)) inPhase.push(steps[j++]);
		const last = inPhase.at(-1)!;
		const leaves = inPhase.filter((x) => x.msg === 'split' || x.msg === 'leaf').length;
		const splits = inPhase.filter((x) => x.msg === 'split' || x.msg === 'linkSplit').length;
		const stopped = inPhase.some((x) => x.msg === 'stop');
		const ap = `"${apString(last.state)}"`;
		rows.push([i, steps[k].vars!.c as string, leaves, splits, stopped ? t.yes : t.no, ap]);
		if (stopped) marks[`${rows.length - 1},4`] = 'candidate';
	}
	return { rows, colHeaders: [t.phase, t.ch, t.newLeaves, t.splits, t.stopped, t.ap], marks, title: t.traceTitle };
}

function apString(st: StState): string {
	const parts: string[] = [];
	let v = st.ptr.v;
	if (v !== 0) parts.push(st.s.slice(st.nodes[v].l, st.nodes[v].l + st.ptr.pos));
	v = st.nodes[v].par;
	while (v > 0) {
		parts.push(st.s.slice(st.nodes[v].l, st.nodes[v].r));
		v = st.nodes[v].par;
	}
	return parts.reverse().join('');
}

/** Count and first start of a pattern read from the tree of the text WITHOUT the terminator. */
export function countWithoutTerminator(text: string, p: string) {
	const n = text.length;
	const t = buildTree(text, false);
	const d = depths(t);
	const v = locate(t, text, p);
	if (v === -1) return { count: 0, first: -1 };
	let count = 0;
	let first = Infinity;
	const stack = [v];
	while (stack.length) {
		const u = stack.pop()!;
		const ch = children(t, u);
		if (ch.length === 0) {
			count++;
			first = Math.min(first, n - d[u]);
		}
		stack.push(...ch);
	}
	return { count, first };
}

export const CE_PATTERNS = ['a', 'b', 'ab', 'ba', 'bab'];

/** Counterexample: the tree of abab without '{'. Counts break, first positions survive. */
export function counterexample(lang: Lang): TableFigure {
	const t = T[lang];
	const s = WORKED_TEXT + TERM;
	const good = buildTree(WORKED_TEXT);
	const agg = aggregates(good, s.length);
	const rows = CE_PATTERNS.map((p) => {
		const v = locate(good, s, p);
		const bad = countWithoutTerminator(WORKED_TEXT, p);
		return [p, agg.leaves[v], bad.count, agg.first[v], bad.first];
	});
	const marks: Record<string, Mark> = {};
	rows.forEach((r, i) => {
		if (r[1] !== r[2]) marks[`${i},2`] = 'bad';
	});
	return { rows, colHeaders: [t.pattern, t.trueCount, t.noTermCount, t.firstT, t.firstN], marks, title: t.ceTitle };
}

/** Going Deeper: the leaves in preorder are the suffix array; LCP = depth of the LCA of neighbors. */
export function suffixArrayTable(lang: Lang): TableFigure {
	const t = T[lang];
	const s = WORKED_TEXT + TERM;
	const n = s.length;
	const nodes = buildTree(WORKED_TEXT);
	const agg = aggregates(nodes, n);
	const leaves = agg.order.filter((v) => isLeaf(nodes, v, n) && n - agg.depth[v] < n - 1);
	const ancestors = (v: number) => {
		const out: number[] = [];
		for (let u = v; u !== -1; u = nodes[u].par) out.push(u);
		return out;
	};
	const rows = leaves.map((v, k) => {
		const start = n - agg.depth[v];
		let lcp: string | number = '-';
		if (k > 0) {
			const a = new Set(ancestors(leaves[k - 1]));
			const lca = ancestors(v).find((u) => a.has(u))!;
			lcp = agg.depth[lca];
		}
		return [k, start, WORKED_TEXT.slice(start), lcp];
	});
	return { rows, colHeaders: [t.rank, t.start, t.suffix, t.lcp], marks: {}, title: t.saTitle };
}

/** Numbers of "How Far It Scales" (CSES 2104 limits) and of the two other kits. */
export function scale() {
	const n = 100000;
	const chars = n + 1; // with the terminator
	const bytesPerNode = 4 * 4 + 28 * 4; // l, r, par, link + 28 child slots
	const maxNodes = 2 * chars; // root + n leaves + at most n - 1 branching nodes
	const a = BigInt(n);
	return {
		n,
		maxNodes,
		bytesPerNode,
		mb: Math.round((maxNodes * bytesPerNode) / 1e5) / 10,
		totalPattern: 500000,
		naive: n * 500000,
		cf123max: ((a * (a + 1n) * (a + 2n)) / 6n).toString(),
	};
}

/** Distinct substrings of the worked example (the template's demo prints 7). */
export function distinctOf(text: string): number {
	const s = text + TERM;
	const nodes = buildTree(text);
	let total = 0;
	for (let v = 1; v < nodes.length; v++) total += Math.max(0, Math.min(nodes[v].r, s.length - 1) - nodes[v].l);
	return total;
}

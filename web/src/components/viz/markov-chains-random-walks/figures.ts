/**
 * Static figures and printed numbers of the Markov Chains And Random Walks page (EN and VI import the same
 * functions with a `lang` argument). figures.test.ts asserts every number the page prints.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang, type Step } from '../kit/types';
import type { DpTableState } from '../engines/dp-table/dp-table';
import {
	EXAMPLE,
	F,
	Frac,
	gaussSnapshots,
	hittingSystem,
	hittingTimes,
	SPLIT,
	survival,
	transition,
	walkDist,
	WALK_T,
	type Graph,
	type GaussSnapshot,
} from './markov';

interface GNode {
	id: number;
	label: string;
	x: number;
	y: number;
	sub?: string;
	mark?: Mark;
}
interface GEdge {
	from: number;
	to: number;
	label?: string;
	mark?: Mark;
	dashed?: boolean;
}

const POS_EXAMPLE: Record<number, [number, number]> = { 2: [0, 0.6], 0: [0.36, 0.6], 1: [0.68, 0], 3: [1, 0.6] };
const POS_SPLIT: Record<number, [number, number]> = { 0: [0, 0], 1: [0.4, 0], 5: [0.8, 0], 2: [0, 1], 3: [0.4, 1], 4: [0.8, 1] };

const T = {
	en: {
		start: 'start',
		exit: 'exit',
		stuck: 'h = ∞',
		system: 'Step 1: the system (I − Q) h = 1. Row v reads h(v) − Σ P(v, w) h(w) = 1; h(3) = 0 is already dropped.',
		column: (c: number, swapped: boolean) =>
			`Step ${c + 2}: column ${c} eliminated${swapped ? ' after a row swap' : ''}: the pivot is the largest |entry| of the column (row ${c} keeps it), the rows below get 0 there.`,
		back: (x: string) => `Step 4: back substitution, last row first: ${x}.`,
		pRow: (v: number) => `from ${v}`,
	},
	vi: {
		start: 'xuất phát',
		exit: 'lối ra',
		stuck: 'h = ∞',
		system: 'Bước 1: hệ (I − Q) h = 1. Hàng v đọc là h(v) − Σ P(v, w) h(w) = 1; h(3) = 0 đã được bỏ đi.',
		column: (c: number, swapped: boolean) =>
			`Bước ${c + 2}: đã khử cột ${c}${swapped ? ' sau một lần đổi hàng' : ''}: phần tử trụ là |phần tử| lớn nhất của cột (hàng ${c} giữ nó), các hàng dưới thành 0 ở cột đó.`,
		back: (x: string) => `Bước 4: thế ngược, từ hàng cuối lên: ${x}.`,
		pRow: (v: number) => `từ ${v}`,
	},
} as const;

function nodes(g: Graph, pos: Record<number, [number, number]>, sub: (v: number) => string | undefined, mark: (v: number) => Mark | undefined): GNode[] {
	return Array.from({ length: g.n }, (_, v) => ({ id: v, label: String(v), x: pos[v][0], y: pos[v][1], sub: sub(v), mark: mark(v) }));
}

/** F1: the graph of the worked example with every hitting time, and its transition matrix (exit absorbing). */
export function overview(lang: Lang) {
	const g = EXAMPLE;
	const h = hittingTimes(g);
	const t = T[lang];
	const graphFig = {
		nodes: nodes(
			g,
			POS_EXAMPLE,
			(v) => `h = ${h[v]!.toString()}${v === 0 ? ` (${t.start})` : v === 3 ? ` (${t.exit})` : ''}`,
			(v) => (v === 0 ? 'active' : v === 3 ? 'done' : undefined),
		),
		edges: g.edges.map(([a, b]) => ({ from: a, to: b })) as GEdge[],
	};
	const P = transition(g);
	const matrix = {
		rows: P.map((r) => r.map((x) => x.toString())),
		rowHeaders: P.map((_, v) => t.pRow(v)),
		colHeaders: P.map((_, v) => `→ ${v}`),
		marks: { '3,3': 'done' as Mark },
	};
	return { graph: graphFig, matrix, h: h.map((x) => x!.toString()) };
}

export interface MatrixFigure {
	rows: string[][];
	rowHeaders: string[];
	colHeaders: string[];
	separatorBefore: number;
	marks: Record<string, Mark | undefined>;
	caption: string;
}

/** The four step figures of solve_linear on the worked example. */
export function gaussFigures(lang: Lang): MatrixFigure[] {
	const { vars, a, b } = hittingSystem(EXAMPLE);
	const snaps = gaussSnapshots(a, b);
	const t = T[lang];
	return snaps.map((s: GaussSnapshot) => {
		const n = s.a.length;
		const marks: Record<string, Mark | undefined> = {};
		let caption: string = t.system;
		if (s.kind === 'column') {
			const c = s.col!;
			marks[`${c},${c}`] = 'active';
			for (let r = c + 1; r < n; r++) marks[`${r},${c}`] = 'muted';
			caption = t.column(c, !!s.swapped);
		} else if (s.kind === 'back') {
			for (let r = 0; r < n; r++) marks[`${r},${n}`] = 'done';
			caption = t.back(vars.map((v, i) => `h(${v}) = ${s.x![i].toString()}`).join(', '));
		}
		const rows = s.a.map((r, i) => [...r.map((x) => x.toString()), (s.kind === 'back' ? s.x![i] : s.b[i]).toString()]);
		return {
			rows,
			rowHeaders: s.a.map((_, i) => `R${i}`),
			colHeaders: [...vars.map((v) => `h(${v})`), s.kind === 'back' ? 'h' : '1'],
			separatorBefore: n,
			marks,
			caption,
		};
	});
}

/** The distribution steps of the worked example (walk_steps with T = 6). */
export function walkSteps(lang: Lang): Step<DpTableState>[] {
	return collect(walkDist(EXAMPLE, WALK_T, lang));
}

/** The counterexample: the second component {2, 3} and the isolated vertex 4 have no finite hitting time. */
export function splitFigure(lang: Lang) {
	const g = SPLIT;
	const h = hittingTimes(g);
	const t = T[lang];
	return {
		nodes: nodes(
			g,
			POS_SPLIT,
			(v) => (h[v] === null ? t.stuck : `h = ${h[v]!.toString()}${v === 5 ? ` (${t.exit})` : ''}`),
			(v) => (h[v] === null ? (g.adj[v].length ? 'bad' : 'muted') : v === 5 ? 'done' : v === 0 ? 'active' : undefined),
		),
		edges: g.edges.map(([a, b]) => ({ from: a, to: b, mark: h[a] === null ? ('bad' as Mark) : undefined, dashed: h[a] === null })) as GEdge[],
		h: h.map((x) => (x === null ? null : x.toString())),
	};
}

/** Numbers printed in the text of the page. */
export function pageNumbers() {
	const s = survival(EXAMPLE, 6).map((x: Frac) => x.toString());
	let partial = F(0);
	for (const x of survival(EXAMPLE, 6)) partial = partial.add(x);
	return { survival: s, partial6: partial.toString(), partial6dec: partial.toNumber().toFixed(4) };
}

/**
 * Static figures of the Matrix-Tree Theorem And LGV Lemma page (EN and VI import the same functions).
 * Step figures are states of kirchhoff() on the worked example; figures.test.ts asserts the numbers the page prints.
 */
import { collect, format, type Lang, type Step } from '../kit/types';
import type { Mark } from '../kit/marks';
import { EXAMPLE_EDGES, EXAMPLE_MOD, EXAMPLE_N, cellMarks, edgeCellMarks, kirchhoff, messages, rowMarks, spanningTrees, type KState } from './kirchhoff';

export const steps = (mod = EXAMPLE_MOD): Step<KState>[] => collect(kirchhoff(EXAMPLE_N, EXAMPLE_EDGES, mod, ''));

/** Hand-placed square 1-2 / 4-3 with the chord 1-3. */
const POS: Record<number, { x: number; y: number }> = { 1: { x: 0.1, y: 0.1 }, 2: { x: 0.9, y: 0.1 }, 3: { x: 0.9, y: 0.9 }, 4: { x: 0.1, y: 0.9 } };

export interface MatrixFigure {
	rows: (string | number)[][];
	rowHeaders: string[];
	colHeaders: string[];
	marks: Record<string, Mark | undefined>;
	rowMarks: Record<number, Mark | undefined>;
	caption: string;
}

function figureOf(s: Step<KState>, lang: Lang, caption?: string): MatrixFigure {
	const st = s.state;
	return {
		rows: st.a,
		rowHeaders: st.reduced ? st.a.map((_, i) => `R${i + 1}`) : st.labels.map(String),
		colHeaders: st.labels.map(String),
		marks: { ...cellMarks(st), ...edgeCellMarks(st, EXAMPLE_EDGES) },
		rowMarks: rowMarks(st),
		caption: caption ?? format(messages[lang][s.msg], { ...(s.vars ?? {}), ...(s.args ?? {}) }),
	};
}

/** The graph of the worked example, optionally with some edges marked. */
export function exampleGraph(lang: Lang, edgeMarks: Record<number, Mark> = {}, title?: string, small = false) {
	return {
		nodes: [1, 2, 3, 4].map((v) => ({ id: v, label: v, ...POS[v] })),
		edges: EXAMPLE_EDGES.map(([u, v], i) => ({ from: u, to: v, mark: edgeMarks[i], dashed: small && !edgeMarks[i] })),
		title: title ?? (lang === 'en' ? 'G: the 4-cycle 1–2–3–4 with the chord 1–3' : 'G: chu trình 1–2–3–4 cùng dây cung 1–3'),
		width: small ? 130 : 260,
		height: small ? 110 : 200,
		radius: small ? 11 : 18,
	};
}

/** Overview: the Laplacian over the integers, row and column of vertex 1 to be deleted. */
export function overviewLaplacian(lang: Lang): MatrixFigure {
	const L = [
		[3, -1, -1, -1],
		[-1, 2, -1, 0],
		[-1, -1, 3, -1],
		[-1, 0, -1, 2],
	];
	const marks: Record<string, Mark | undefined> = {};
	for (let i = 0; i < 4; i++) {
		marks[`0,${i}`] = 'muted';
		marks[`${i},0`] = 'muted';
		marks[`${i},${i}`] = i === 0 ? 'muted' : 'candidate';
	}
	return {
		rows: L,
		rowHeaders: ['1', '2', '3', '4'],
		colHeaders: ['1', '2', '3', '4'],
		marks,
		rowMarks: {},
		caption:
			lang === 'en'
				? 'L = D − A: degrees on the diagonal (3, 2, 3, 2), −1 for each edge. Delete row and column 1 (faded): det [[2, −1, 0], [−1, 3, −1], [0, −1, 2]] = 2·5 − 1·2 = 8.'
				: 'L = D − A: bậc trên đường chéo (3, 2, 3, 2), −1 cho mỗi cạnh. Xóa hàng và cột 1 (mờ): det [[2, −1, 0], [−1, 3, −1], [0, −1, 2]] = 2·5 − 1·2 = 8.',
	};
}

/** Overview: the 8 spanning trees, as small graphs. */
export function overviewTrees(lang: Lang) {
	return spanningTrees(EXAMPLE_N, EXAMPLE_EDGES).map((pick, k) =>
		exampleGraph(lang, Object.fromEntries(pick.map((i) => [i, 'done' as Mark])), lang === 'en' ? `tree ${k + 1}` : `cây ${k + 1}`, true),
	);
}

export function overviewLegend(lang: Lang): { mark: Mark; label: string }[] {
	return lang === 'en'
		? [
				{ mark: 'candidate', label: 'degree of the vertex' },
				{ mark: 'muted', label: 'row and column of the root, deleted' },
				{ mark: 'done', label: 'edges of one spanning tree' },
			]
		: [
				{ mark: 'candidate', label: 'bậc của đỉnh' },
				{ mark: 'muted', label: 'hàng và cột của gốc, bị xóa' },
				{ mark: 'done', label: 'các cạnh của một cây khung' },
			];
}

export function stepLegend(lang: Lang): { mark: Mark; label: string }[] {
	return lang === 'en'
		? [
				{ mark: 'active', label: 'cells or rows changing now' },
				{ mark: 'visited', label: 'pivot row used to eliminate' },
				{ mark: 'done', label: 'pivot already multiplied into det' },
			]
		: [
				{ mark: 'active', label: 'ô hoặc hàng đang thay đổi' },
				{ mark: 'visited', label: 'hàng trụ dùng để khử' },
				{ mark: 'done', label: 'phần tử trụ đã nhân vào det' },
			];
}

/** Step figures of the worked example (mod 13), in page order, plus two Euclid figures (mod 10). */
export function stepFigures(lang: Lang) {
	const S = steps();
	const at = (msg: string, k = 0) => S.filter((s) => s.msg === msg)[k];
	const lastEdge = S.filter((s) => s.msg === 'edge').at(-1)!;
	const E = steps(10);
	const eu = E.filter((s) => s.msg === 'euclid');
	return {
		built: figureOf(lastEdge, lang),
		deleted: figureOf(at('delete'), lang),
		pivot1: figureOf(at('pivot', 0), lang),
		elim1: figureOf(at('eliminate', 0), lang),
		elim2: figureOf(at('eliminate', 1), lang),
		result: figureOf(at('result'), lang),
		euclid1: figureOf(eu[1], lang),
		euclidEnd: figureOf(E.at(-1)!, lang),
	};
}

// ---------------------------------------------------------------- LGV figures (grid, steps right and down)

type Cell = [number, number];
const ROWS = 4;
const COLS = 5;
const id = ([r, c]: Cell) => `${r},${c}`;

export const LGV = {
	A1: [1, 2] as Cell,
	A2: [2, 1] as Cell,
	B1: [3, 5] as Cell,
	B2: [4, 4] as Cell,
	/** A disjoint pair (Codeforces 348D: both turtles from (1, 1) to (4, 5)). */
	disjointP: [[1, 2], [1, 3], [1, 4], [1, 5], [2, 5], [3, 5]] as Cell[],
	disjointQ: [[2, 1], [3, 1], [4, 1], [4, 2], [4, 3], [4, 4]] as Cell[],
	/** Two paths A1 -> B1 and A2 -> B2 that meet at (2, 3). */
	meetP: [[1, 2], [1, 3], [2, 3], [2, 4], [3, 4], [3, 5]] as Cell[],
	meetQ: [[2, 1], [2, 2], [2, 3], [3, 3], [4, 3], [4, 4]] as Cell[],
};

/** Index in p of the first vertex that q also uses (-1 if disjoint). */
export function firstMeet(p: Cell[], q: Cell[]): number {
	const inQ = new Set(q.map(id));
	return p.findIndex((c) => inQ.has(id(c)));
}

/** Swap the tails of p and q after their first common vertex (the sign-reversing involution of the proof). */
export function swapTails(p: Cell[], q: Cell[]): [Cell[], Cell[]] {
	const i = firstMeet(p, q);
	if (i < 0) return [p, q];
	const j = q.findIndex((c) => id(c) === id(p[i]));
	return [[...p.slice(0, i), ...q.slice(j)], [...q.slice(0, j), ...p.slice(i)]];
}

function gridFigure(title: string, paths: { cells: Cell[]; mark: Mark }[], withCorners: boolean, meet?: Cell) {
	const named: Record<string, string> = { [id(LGV.A1)]: 'A1', [id(LGV.A2)]: 'A2', [id(LGV.B1)]: 'B1', [id(LGV.B2)]: 'B2' };
	if (withCorners) {
		named['1,1'] = 'S';
		named[`${ROWS},${COLS}`] = 'T';
	}
	const onPath = new Map<string, Mark>();
	const edgeMark = new Map<string, Mark>();
	for (const { cells, mark } of paths) {
		cells.forEach((c, k) => {
			onPath.set(id(c), mark);
			if (k > 0) edgeMark.set(`${id(cells[k - 1])}>${id(c)}`, mark);
		});
	}
	if (withCorners) {
		const [p, q] = paths;
		for (const { cells, mark } of [p, q]) {
			edgeMark.set(`1,1>${id(cells[0])}`, mark);
			edgeMark.set(`${id(cells.at(-1)!)}>${ROWS},${COLS}`, mark);
		}
	}
	const nodes = [];
	const edges = [];
	for (let r = 1; r <= ROWS; r++)
		for (let c = 1; c <= COLS; c++) {
			const key = `${r},${c}`;
			const corner = (r === 1 && c === 1) || (r === ROWS && c === COLS);
			const mark: Mark | undefined = meet && key === id(meet) ? 'bad' : onPath.get(key) ?? (corner && !withCorners ? 'muted' : undefined);
			nodes.push({ id: key, label: named[key] ?? '', x: (c - 1) / (COLS - 1), y: (r - 1) / (ROWS - 1), mark });
			if (c < COLS) edges.push({ from: key, to: `${r},${c + 1}`, mark: edgeMark.get(`${key}>${r},${c + 1}`) ?? ('muted' as Mark) });
			if (r < ROWS) edges.push({ from: key, to: `${r + 1},${c}`, mark: edgeMark.get(`${key}>${r + 1},${c}`) ?? ('muted' as Mark) });
		}
	return { nodes, edges, directed: true, title, width: 300, height: 230, radius: 13 };
}

export function lgvFigures(lang: Lang) {
	const en = lang === 'en';
	const [p2, q2] = swapTails(LGV.meetP, LGV.meetQ);
	return {
		turtles: gridFigure(
			en ? 'Two turtles S → T sharing only S and T = disjoint paths A1 → B1, A2 → B2' : 'Hai con rùa S → T chỉ chung S và T = hai đường rời nhau A1 → B1, A2 → B2',
			[
				{ cells: LGV.disjointP, mark: 'active' },
				{ cells: LGV.disjointQ, mark: 'visited' },
			],
			true,
		),
		meet: gridFigure(
			en ? 'Identity pairing, but the paths meet at x' : 'Ghép đồng nhất, nhưng hai đường gặp nhau tại x',
			[
				{ cells: LGV.meetP, mark: 'active' },
				{ cells: LGV.meetQ, mark: 'visited' },
			],
			false,
			LGV.meetP[firstMeet(LGV.meetP, LGV.meetQ)],
		),
		swapped: gridFigure(
			en ? 'Tails swapped at x: A1 → B2 and A2 → B1, opposite sign' : 'Đổi đuôi tại x: A1 → B2 và A2 → B1, dấu ngược lại',
			[
				{ cells: p2, mark: 'active' },
				{ cells: q2, mark: 'visited' },
			],
			false,
			LGV.meetP[firstMeet(LGV.meetP, LGV.meetQ)],
		),
	};
}

export function lgvLegend(lang: Lang): { mark: Mark; label: string }[] {
	return lang === 'en'
		? [
				{ mark: 'active', label: 'path leaving A1' },
				{ mark: 'visited', label: 'path leaving A2' },
				{ mark: 'bad', label: 'x: first common vertex' },
			]
		: [
				{ mark: 'active', label: 'đường xuất phát từ A1' },
				{ mark: 'visited', label: 'đường xuất phát từ A2' },
				{ mark: 'bad', label: 'x: đỉnh chung đầu tiên' },
			];
}

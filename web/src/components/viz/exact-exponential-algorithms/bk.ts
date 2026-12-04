/**
 * Bron-Kerbosch with pivoting (templates/advanced/bron-kerbosch.cpp) on the graph-algo engine. Each call shows R
 * (the clique so far), P (vertices that can extend R) and X (vertices that could extend R but whose cliques were
 * listed already) as text under the vertices, so no color carries meaning alone. The recursion tree is a forest
 * panel. Vertices are 0-based, as in the template.
 */
import template from '../../../../../templates/advanced/bron-kerbosch.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import type { Mark } from '../kit/marks';
import { Canvas, type GAStep, type GraphAlgoDef, type GraphInput, type LegendItem } from '../engines/graph-algo/types';

export const BK_CODE = extractBlock(template, 'bool bk_rec(');
export const bkLines = lineTable(BK_CODE, {
	report: 'if (!P.any() && !X.any()) return report(R);',
	pivot: 'if (c > best) best = c, pivot = u;',
	cand: 'VSet cand = P.minus(adj[pivot]);',
	recurse: 'if (!bk_rec(adj, R, P & adj[v], X & adj[v], report)) return false;',
	move: 'P.reset(v), X.set(v);',
});

const und = (n: number, e: [number, number][]): GraphInput => ({ n, directed: false, weighted: false, edges: e.map(([u, v]) => ({ u, v, w: 1 })) });

/** Two triangles 0-1-2 and 0-3-4 sharing vertex 0, and vertex 5 joined to 1 and 3: maximal cliques {0,1,2}, {0,3,4}, {1,5}, {3,5}. */
export const BK_EXAMPLE = und(6, [
	[0, 1],
	[0, 2],
	[0, 3],
	[0, 4],
	[1, 2],
	[1, 5],
	[3, 4],
	[3, 5],
]);
const positions = [
	{ x: 0.5, y: 0.45 },
	{ x: 0.15, y: 0.75 },
	{ x: 0.1, y: 0.15 },
	{ x: 0.85, y: 0.75 },
	{ x: 0.9, y: 0.15 },
	{ x: 0.5, y: 1.0 },
];

const legend: LegendItem[] = [
	{ mark: 'visited', label: { en: 'R: the clique being built (text R)', vi: 'R: clique đang xây (chữ R)' } },
	{ mark: 'candidate', label: { en: 'P: can still extend R (text P)', vi: 'P: còn mở rộng được R (chữ P)' } },
	{ mark: 'muted', label: { en: 'X: extends R, but its cliques are already listed (text X)', vi: 'X: mở rộng được R, nhưng các clique của nó đã được liệt kê (chữ X)' } },
	{ mark: 'active', label: { en: 'the pivot u (text piv)', vi: 'đỉnh chốt u (chữ piv)' } },
	{ mark: 'done', label: { en: 'a maximal clique, reported', vi: 'một clique cực đại, đã báo' } },
	{ mark: 'bad', label: { en: 'dead end: P empty, X not empty', vi: 'ngõ cụt: P rỗng, X khác rỗng' } },
];

export const bkMessages = {
	en: {
		call: 'R = {R}, P = {P}, X = {X}. Pivot {u} has {c} neighbors in P, so only P minus N({u}) = {cand} is branched on.',
		report: 'P and X are both empty: R = {R} is a maximal clique (number {i}).',
		dead: 'P is empty but X = {X} is not: R = {R} can still grow by a vertex of X, so it is not maximal. Return.',
		move: 'Back at R = {R}: every maximal clique with R and {v} is listed, so {v} moves from P to X.',
	},
	vi: {
		call: 'R = {R}, P = {P}, X = {X}. Chốt {u} có {c} láng giềng trong P, nên chỉ rẽ nhánh trên P trừ N({u}) = {cand}.',
		report: 'P và X đều rỗng: R = {R} là một clique cực đại (thứ {i}).',
		dead: 'P rỗng nhưng X = {X} thì không: R = {R} còn thêm được một đỉnh của X, nên không cực đại. Quay lui.',
		move: 'Quay về R = {R}: mọi clique cực đại chứa R và {v} đã được liệt kê, nên {v} chuyển từ P sang X.',
	},
};

export type BkResult = { cliques: string[]; calls: number; dead: number };

const setText = (s: number, n: number) => {
	const xs = [...Array(n).keys()].filter((v) => (s >> v) & 1);
	return xs.length ? `{${xs.join(',')}}` : '∅';
};
const pop = (x: number) => {
	let c = 0;
	for (; x; x &= x - 1) c++;
	return c;
};

interface TreeNode {
	id: number;
	parent: number | null;
	label: string;
	sub?: string;
	mark?: Mark;
}

export function* bkRun(g: GraphInput): Generator<GAStep> {
	const n = g.n;
	const adj = Array(n).fill(0);
	for (const e of g.edges) (adj[e.u] |= 1 << e.v), (adj[e.v] |= 1 << e.u);
	const c = new Canvas(g);
	const tree: TreeNode[] = [];
	const cliques: string[] = [];
	let calls = 0;
	let dead = 0;
	const panel = () => [{ kind: 'forest' as const, title: { en: 'recursion tree', vi: 'cây đệ quy' }, nodes: tree.map((t) => ({ ...t })) }];
	const paint = (R: number, P: number, X: number, pivot = -1) => {
		for (let v = 0; v < n; v++) {
			const inR = (R >> v) & 1, inP = (P >> v) & 1, inX = (X >> v) & 1;
			c.mark[v] = inR ? 'visited' : inP ? 'candidate' : inX ? 'muted' : undefined;
			c.sub[v] = inR ? 'R' : inP ? 'P' : inX ? 'X' : undefined;
			if (v === pivot) (c.mark[v] = 'active'), (c.sub[v] = `${c.sub[v]} piv`);
		}
	};
	function* rec(R: number, P: number, X: number, parent: number | null, label: string): Generator<GAStep> {
		calls++;
		const me = tree.length;
		tree.push({ id: me, parent, label, mark: 'active' });
		if (!P && !X) {
			cliques.push(setText(R, n));
			tree[me].mark = 'done';
			tree[me].sub = setText(R, n);
			paint(R, P, X);
			for (let v = 0; v < n; v++) if ((R >> v) & 1) c.mark[v] = 'done';
			yield c.step('report', { line: bkLines.report, args: { R: setText(R, n), i: cliques.length }, panels: panel(), result: { cliques: [...cliques], calls, dead } });
			return;
		}
		let pivot = -1;
		let best = -1;
		for (let u = 0; u < n; u++)
			if (((P | X) >> u) & 1) {
				const cnt = pop(P & adj[u]);
				if (cnt > best) (best = cnt), (pivot = u);
			}
		let cand = P & ~adj[pivot];
		if (!P) {
			dead++;
			tree[me].mark = 'bad';
			paint(R, P, X);
			yield c.step('dead', { line: bkLines.report, args: { R: setText(R, n), X: setText(X, n) }, panels: panel(), result: { cliques: [...cliques], calls, dead } });
			return;
		}
		paint(R, P, X, pivot);
		yield c.step('call', { line: bkLines.cand, args: { R: setText(R, n), P: setText(P, n), X: setText(X, n), u: pivot, c: best, cand: setText(cand, n) }, panels: panel() });
		tree[me].mark = 'visited';
		for (let v = 0; v < n; v++) {
			if (!((cand >> v) & 1)) continue;
			yield* rec(R | (1 << v), P & adj[v], X & adj[v], me, `+${v}`);
			P &= ~(1 << v);
			X |= 1 << v;
			cand &= ~(1 << v);
			paint(R, P, X);
			yield c.step('move', { line: bkLines.move, args: { R: setText(R, n), v }, panels: panel(), result: { cliques: [...cliques], calls, dead } });
		}
		if (tree[me].mark === 'visited') tree[me].mark = undefined;
	}
	yield* rec(0, (1 << n) - 1, 0, null, 'R=∅');
}

/** The final result of the template's algorithm on g (for tests and the page). */
export function bkResult(g: GraphInput): BkResult {
	let last: GAStep | undefined;
	for (const s of bkRun(g)) last = s;
	return last!.state.result as unknown as BkResult;
}

export const bkDef: GraphAlgoDef = {
	key: 'bk',
	code: BK_CODE,
	directed: false,
	weighted: false,
	example: BK_EXAMPLE,
	positions,
	legend,
	messages: bkMessages,
	run: (g) => bkRun(g),
};

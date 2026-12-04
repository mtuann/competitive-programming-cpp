/**
 * Chu-Liu / Edmonds on the graph-algo engine, the way templates/graphs/directed-mst-chu-liu.cpp runs it: vertices 1..n
 * (`base: 1`), every round takes the cheapest entering edge of each vertex but the root (first such edge in input order
 * on ties), scans v = 1..n for cycles of the chosen edges (cycles numbered in that order), adds every chosen weight to
 * the total, and contracts: each edge u -> v loses in[v]. The drawing keeps the ORIGINAL graph: a contracted vertex is
 * shown by the letter in the subscript of its members (A, B, ... in creation order), and an edge's label is its current
 * reduced weight. After the last round the cycles are expanded, last first (the edge set; the O(V E) template itself
 * returns only the weight, directed-mst-tarjan.cpp recovers the edges the same way).
 */
import template from '../../../../../templates/graphs/directed-mst-chu-liu.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import { Canvas, type GAStep, type GraphAlgoDef, type GraphInput, type Mark, type Panel } from '../engines/graph-algo/types';

export const chuliuCode = extractBlock(template, 'optional<long long> directed_mst(int n');
export const chuliuLines = lineTable(chuliuCode, {
	cheapest: 'if (e.u != e.v && e.w < in[e.v])',
	unreachable: 'return nullopt;',
	total: 'total += in[v];',
	cycle: 'for (int y = pre[x]; y != x; y = pre[y]) id[y] = cnt;',
	done: 'if (cnt == 0) return total;',
	reduce: 'if (a != b) next.push_back',
});
const L = chuliuLines;

export const chuliuMessages = {
	en: {
		round: 'Round {k}: {n} vertices ({names}), root {root}. Every vertex except the root takes its cheapest entering edge.',
		pick: 'Cheapest edge into {v}: {a} → {b}, weight {w}{orig}.',
		unreachable: 'No edge enters {v}: it cannot be reached from the root {root}. The answer is −1 (nullopt).',
		cycle: 'The chosen edges close the cycle {cyc}. It becomes one vertex {name}.',
		contract: 'Round {k} adds all {cnt} chosen weights: total = {total}. Every other edge u → v now costs w − in[v] (the price of swapping it for v’s chosen edge); edges inside a contracted vertex disappear.',
		nocycle: 'No cycle among the chosen edges: they form an arborescence of the contracted graph. Round {k} adds {added}: total = {total}, the answer.',
		expand: 'Expand {name}: the tree enters it through {eu} → {ev}, that is into {into}. Keep the cycle’s edges except the one into {into}: drop {du} → {dv}.',
		done: 'The {cnt} edges {edges} form a minimum arborescence rooted at {root}, weight {total}.',
	},
	vi: {
		round: 'Vòng {k}: {n} đỉnh ({names}), gốc {root}. Mọi đỉnh trừ gốc lấy cạnh đi vào rẻ nhất của nó.',
		pick: 'Cạnh rẻ nhất đi vào {v}: {a} → {b}, trọng số {w}{orig}.',
		unreachable: 'Không có cạnh nào đi vào {v}: từ gốc {root} không tới được nó. Đáp án là −1 (nullopt).',
		cycle: 'Các cạnh đã chọn khép thành chu trình {cyc}. Nó trở thành một đỉnh {name}.',
		contract: 'Vòng {k} cộng cả {cnt} trọng số đã chọn: total = {total}. Mọi cạnh khác u → v giờ có giá w − in[v] (giá của việc đổi nó lấy cạnh đã chọn của v); các cạnh nằm trong một đỉnh co biến mất.',
		nocycle: 'Các cạnh đã chọn không tạo chu trình: chúng là một cây có hướng của đồ thị đã co. Vòng {k} cộng {added}: total = {total}, chính là đáp án.',
		expand: 'Mở {name}: cây đi vào nó qua {eu} → {ev}, tức là vào {into}. Giữ các cạnh của chu trình trừ cạnh đi vào {into}: bỏ {du} → {dv}.',
		done: '{cnt} cạnh {edges} tạo thành một cây có hướng nhỏ nhất gốc {root}, trọng số {total}.',
	},
};

interface Cur {
	u: number;
	v: number;
	w: number;
	id: number;
}

/** One contraction round, kept for the expansion: the chosen edge of every current vertex and the cycles. */
interface Round {
	/** comp[x] = current vertex of original vertex x (1-based) at the start of the round. */
	comp: number[];
	chosen: number[];
	cycles: number[][];
	names: string[];
}

export interface ChuLiuResult {
	total: number | null;
	edges: number[];
	rounds: number;
}

export function* chuliuSteps(g: GraphInput, sel: Record<string, number>): Generator<GAStep> {
	const c = new Canvas(g);
	const n0 = g.n;
	const root0 = (sel.root ?? 0) + 1;
	let edges: Cur[] = g.edges.map((e, i) => ({ u: e.u + 1, v: e.v + 1, w: e.w, id: i }));
	let n = n0;
	let r = root0;
	let comp = Array.from({ length: n0 + 1 }, (_, x) => x);  // original -> current
	let names = Array.from({ length: n0 + 1 }, (_, x) => String(x));  // current -> label
	const letter = (k: number) => String.fromCharCode(65 + k);
	let letters = 0;
	const letterStack: string[][] = Array.from({ length: n0 + 1 }, () => []);  // original vertex -> its letters, innermost first
	let total = 0;
	const rounds: Round[] = [];
	const origEdge = (id: number) => `${g.edges[id].u + 1} → ${g.edges[id].v + 1}`;
	const table = (k: number, inW: number[], pre: number[], upto: number, mark?: number): Panel[] => [
		{
			kind: 'table',
			title: { en: `Round ${k}: cheapest entering edge`, vi: `Vòng ${k}: cạnh vào rẻ nhất` },
			rowHeaders: ['in', 'from'],
			colHeaders: names.slice(1, n + 1),
			rows: [
				names.slice(1, n + 1).map((_, i) => (i + 1 === r ? 0 : i + 1 <= upto && Number.isFinite(inW[i + 1]) ? inW[i + 1] : '·')),
				names.slice(1, n + 1).map((_, i) => (i + 1 === r ? '—' : i + 1 <= upto && pre[i + 1] ? names[pre[i + 1]] : '·')),
			],
			colMarks: mark ? { [mark - 1]: 'active' } : undefined,
		},
	];
	for (let k = 1; ; k += 1) {
		const inW = Array(n + 1).fill(Infinity);
		const pre = Array(n + 1).fill(0);
		const pe = Array(n + 1).fill(-1);
		for (const e of edges)
			if (e.u !== e.v && e.w < inW[e.v]) (inW[e.v] = e.w), (pre[e.v] = e.u), (pe[e.v] = e.id);
		const shownNames = names.slice(1, n + 1).join(', ');
		yield c.step('round', { line: L.cheapest, args: { k, n, names: shownNames, root: names[r] }, panels: table(k, inW, pre, 0) });
		const picked: Record<number, Mark> = {};
		for (let v = 1; v <= n; v += 1) {
			if (v === r) continue;
			if (!Number.isFinite(inW[v])) {
				yield c.step('unreachable', { line: L.unreachable, args: { v: names[v], root: names[r] }, panels: table(k, inW, pre, v, v), result: { total: null, edges: [], rounds: k } });
				return;
			}
			picked[pe[v]] = 'visited';
			const e = edges.find((x) => x.id === pe[v])!;
			const o = g.edges[pe[v]];
			const reduced = k > 1 ? ` (${o.u + 1} → ${o.v + 1}, w = ${o.w})` : '';
			yield c.step('pick', {
				line: L.cheapest,
				vars: { v: names[v], 'in[v]': inW[v] },
				args: { v: names[v], a: names[e.u], b: names[e.v], w: inW[v], orig: reduced },
				edgeMarks: { ...picked, [pe[v]]: 'active' },
				panels: table(k, inW, pre, v, v),
			});
		}
		inW[r] = 0;
		pe[r] = -1;  // an edge into the root is never chosen
		// cycle scan, exactly as the template
		let cnt = 0;
		const id = Array(n + 1).fill(0);
		const seen = Array(n + 1).fill(0);
		const cycles: number[][] = [];
		let added = 0;
		for (let v = 1; v <= n; v += 1) {
			added += inW[v];
			let x = v;
			while (x !== r && !id[x] && !seen[x]) (seen[x] = v), (x = pre[x]);
			if (x !== r && !id[x] && seen[x] === v) {
				cnt += 1;
				const cyc = [x];
				for (let y = pre[x]; y !== x; y = pre[y]) (id[y] = cnt), cyc.push(y);
				id[x] = cnt;
				cycles.push(cyc.reverse());  // in edge direction: ... -> pre[x] -> x
			}
		}
		total += added;
		rounds.push({ comp: [...comp], chosen: [...pe], cycles, names: [...names] });
		if (cnt === 0) {
			yield c.step('nocycle', { line: L.done, vars: { total }, args: { k, added, total }, edgeMarks: picked, panels: table(k, inW, pre, n) });
			break;
		}
		// show every cycle, then contract
		const newNames: string[] = [''];
		for (const cyc of cycles) {
			const name = letter(letters++);
			newNames.push(name);
			const marks: Record<number, Mark> = { ...picked };
			for (const v of cyc) marks[pe[v]] = 'active';
			const nodeMarks: Record<number, Mark> = {};
			for (let x = 1; x <= n0; x += 1) if (cyc.includes(comp[x])) nodeMarks[x - 1] = 'active';
			const at = cyc.indexOf(Math.min(...cyc));  // print from the smallest current id
			const order = [...cyc.slice(at), ...cyc.slice(0, at)];
			const shown = [...order, order[0]].map((v) => names[v]).join(' → ');
			yield c.step('cycle', { line: L.cycle, args: { cyc: shown, name }, edgeMarks: marks, nodeMarks, panels: table(k, inW, pre, n) });
		}
		// relabel as the template: cycle vertices 1..cycles, the others after
		for (let v = 1; v <= n; v += 1) if (!id[v]) (id[v] = ++cnt), newNames.push(names[v]);
		const next: Cur[] = [];
		for (const e of edges) {
			const a = id[e.u];
			const b = id[e.v];
			if (a !== b) next.push({ u: a, v: b, w: e.w - inW[e.v], id: e.id });
			else c.edgeMark[e.id] = 'muted';
		}
		for (let x = 1; x <= n0; x += 1) {
			comp[x] = id[comp[x]];
			const nm = newNames[comp[x]];
			if (/^[A-Z]$/.test(nm) && letterStack[x][letterStack[x].length - 1] !== nm) letterStack[x].push(nm), (c.sub[x - 1] = `∈${nm}`);
		}
		edges = next;
		for (const e of edges) c.edgeLabel[e.id] = String(e.w);
		n = cnt;
		r = id[r];
		names = newNames;
		const groups: Panel = {
			kind: 'chips',
			title: { en: `After round ${k}: vertices and their members`, vi: `Sau vòng ${k}: các đỉnh và thành viên` },
			items: names.slice(1, n + 1).map((nm, i) => ({
				text: nm,
				sub: [...Array(n0).keys()].filter((x) => comp[x + 1] === i + 1).map((x) => x + 1).join(' '),
				mark: /^[A-Z]$/.test(nm) ? 'candidate' : undefined,
			})),
		};
		yield c.step('contract', { line: L.reduce, vars: { total }, args: { k, cnt: rounds[k - 1].chosen.filter((x) => x >= 0).length, total }, panels: [groups] });
	}
	// expansion, last round first
	const last = rounds[rounds.length - 1];
	const set = new Set<number>(last.chosen.filter((x) => x >= 0));
	for (let k = rounds.length - 2; k >= 0; k -= 1) {
		const R = rounds[k];
		for (const [j, cyc] of R.cycles.entries()) {
			// name of this cycle: the j-th letter created in round k
			const name = rounds[k + 1].names[j + 1];
			const enter = [...set].find((id) => cyc.includes(R.comp[g.edges[id].v + 1]))!;
			const into = R.comp[g.edges[enter].v + 1];
			let dropped = -1;
			for (const v of cyc) {
				if (v === into) dropped = R.chosen[v];
				else set.add(R.chosen[v]);
			}
			c.edgeLabel.fill(undefined);
			const marks: Record<number, Mark> = {};
			for (let i = 0; i < g.edges.length; i += 1) c.edgeMark[i] = set.has(i) ? 'done' : 'muted';
			marks[enter] = 'active';
			marks[dropped] = 'bad';
			for (let x = 1; x <= n0; x += 1)
				if (letterStack[x][letterStack[x].length - 1] === name) {
					letterStack[x].pop();
					const inner = letterStack[x][letterStack[x].length - 1];
					c.sub[x - 1] = inner ? `∈${inner}` : undefined;
				}
			yield c.step('expand', {
				args: {
					name,
					eu: g.edges[enter].u + 1,
					ev: g.edges[enter].v + 1,
					into: R.names[into],
					du: g.edges[dropped].u + 1,
					dv: g.edges[dropped].v + 1,
				},
				edgeMarks: marks,
				panels: [],
			});
		}
	}
	c.edgeLabel.fill(undefined);
	for (let x = 0; x < n0; x += 1) (c.sub[x] = undefined), (c.mark[x] = 'done');
	for (let i = 0; i < g.edges.length; i += 1) c.edgeMark[i] = set.has(i) ? 'done' : 'muted';
	const ids = [...set].sort((a, b) => g.edges[a].v - g.edges[b].v);
	const result: ChuLiuResult = { total, edges: ids, rounds: rounds.length };
	yield c.step('done', { line: L.done, vars: { total }, args: { cnt: ids.length, edges: ids.map(origEdge).join(', '), root: root0, total }, panels: [], result: result as unknown as Record<string, unknown> });
}

/** The page's worked example (engine ids 0-based): answer 17, two cycles in round 1, one in round 2. */
export const dmstExample: GraphInput = {
	n: 6,
	directed: true,
	weighted: true,
	edges: [
		{ u: 0, v: 1, w: 8 },
		{ u: 0, v: 2, w: 9 },
		{ u: 1, v: 2, w: 2 },
		{ u: 2, v: 3, w: 1 },
		{ u: 3, v: 1, w: 3 },
		{ u: 3, v: 4, w: 4 },
		{ u: 4, v: 5, w: 2 },
		{ u: 5, v: 4, w: 1 },
		{ u: 1, v: 5, w: 7 },
		{ u: 5, v: 2, w: 3 },
	],
};
export const dmstPositions = [
	{ x: 0.02, y: 0.5 },
	{ x: 0.32, y: 0.1 },
	{ x: 0.32, y: 0.9 },
	{ x: 0.58, y: 0.5 },
	{ x: 0.98, y: 0.1 },
	{ x: 0.98, y: 0.9 },
];

/** Random input: a path from the root (so most vertices are reachable) plus edges in both directions. */
function randomDmst(rand: () => number): GraphInput {
	const n = 4 + Math.floor(rand() * 4);
	const seen = new Set<string>();
	const edges: { u: number; v: number; w: number }[] = [];
	const add = (u: number, v: number) => {
		if (u === v || seen.has(`${u}>${v}`) || edges.length >= 14) return;
		seen.add(`${u}>${v}`);
		edges.push({ u, v, w: 1 + Math.floor(rand() * 9) });
	};
	for (let v = 1; v < n; v += 1) add(Math.floor(rand() * v), v);
	for (let i = 0; i < n + 3; i += 1) add(1 + Math.floor(rand() * (n - 1)), Math.floor(rand() * n));
	return { n, directed: true, weighted: true, edges };
}

export const chuliuDef: GraphAlgoDef = {
	key: 'chuliu',
	code: chuliuCode,
	messages: chuliuMessages,
	directed: true,
	weighted: true,
	base: 1,
	weightRange: [-20, 50],
	example: dmstExample,
	positions: dmstPositions,
	layout: 'circle',
	selectors: [{ id: 'root', label: { en: 'Root', vi: 'Gốc' }, default: 0 }],
	random: randomDmst,
	legend: [
		{ mark: 'active', label: { en: 'edge being picked / a cycle', vi: 'cạnh đang chọn / một chu trình' } },
		{ mark: 'visited', label: { en: 'cheapest entering edge (this round)', vi: 'cạnh vào rẻ nhất (vòng này)' } },
		{ mark: 'muted', label: { en: 'inside a contracted vertex / not used', vi: 'nằm trong một đỉnh co / không dùng' } },
		{ mark: 'done', label: { en: 'edge of the arborescence', vi: 'cạnh của cây có hướng' } },
		{ mark: 'bad', label: { en: 'cycle edge dropped at expansion', vi: 'cạnh chu trình bị bỏ khi mở' } },
	],
	run: chuliuSteps,
};

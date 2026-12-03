/**
 * Dilworth's theorem on the graph-algo engine (static frames): templates/graphs/dilworth.cpp in four phases on a
 * small DAG whose input already lists every comparable pair (the transitive closure); edges implied by a longer
 * path are drawn dashed. Phases: closure, matching (chains), Koenig's alternating search (Z), the antichain.
 * Vertices are printed 1..n (`base: 1`).
 */
import template from '../../../../../templates/graphs/dilworth.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import type { Mark } from '../kit/marks';
import { Canvas, type GAStep, type GraphAlgoDef, type GraphInput, type Panel } from '../engines/graph-algo/types';

export const dilworthCode = extractBlock(template, 'DilworthResult dilworth(');
export const dilworthLines = lineTable(dilworthCode, {
	cadj: 'if (less[u][v]) cadj[u].push_back(v);',
	match: 'matched += augment_chain(',
	chains: 'r.chains.push_back(chain);',
	konig: 'inR[v] = 1;',
	anti: 'if (inL[v] && !inR[v]) r.antichain.push_back(v);',
});
const L = dilworthLines;

export const dilworthMessages = {
	en: {
		closure: 'The order is reachability, so the matching uses every comparable pair u < v: {c} pairs, not only the {m} edges. Dashed: two implied pairs (drawn because a chain will use them).',
		chains: 'Kuhn on the comparable pairs matches {k} of them: {n} − {k} = {w} chains, {list}. A chain may jump over a vertex that another chain uses.',
		konig: 'Alternating search from the unmatched left copies {free}: Z holds the left copies {zl} and the right copies {zr} (L = left copy in Z, R = right copy in Z).',
		anti: 'Vertices with the left copy in Z and the right copy outside: {list}. No two are comparable, and there are {w} of them, as many as the chains.',
	},
	vi: {
		closure: 'Quan hệ thứ tự là quan hệ đi tới được, nên phép ghép dùng mọi cặp so sánh được u < v: {c} cặp, không chỉ {m} cạnh. Nét đứt: hai cặp suy ra (vẽ ra vì một xích sẽ dùng chúng).',
		chains: 'Kuhn trên các cặp so sánh được ghép {k} cặp: {n} − {k} = {w} xích, {list}. Một xích có thể nhảy qua một đỉnh mà xích khác dùng.',
		konig: 'Tìm kiếm luân phiên từ các bản sao trái chưa ghép {free}: Z gồm các bản sao trái {zl} và các bản sao phải {zr} (L = bản sao trái thuộc Z, R = bản sao phải thuộc Z).',
		anti: 'Các đỉnh có bản sao trái trong Z và bản sao phải ngoài Z: {list}. Không hai đỉnh nào so sánh được, và có đúng {w} đỉnh, bằng số xích.',
	},
};

export interface DilworthStepsResult {
	width: number;
	/** chains, 1-based labels */
	chains: number[][];
	/** antichain, 1-based labels */
	antichain: number[];
	pairs: number;
	matched: number;
}

/** reach[u][v]: a path u -> v of length >= 1. */
export function closureOf(g: GraphInput): boolean[][] {
	const r = Array.from({ length: g.n }, () => Array(g.n).fill(false));
	for (const e of g.edges) r[e.u][e.v] = true;
	for (let k = 0; k < g.n; k += 1) for (let i = 0; i < g.n; i += 1) if (r[i][k]) for (let j = 0; j < g.n; j += 1) if (r[k][j]) r[i][j] = true;
	return r;
}

/** The template's dilworth() on the closure of g (vertex ids 0..n-1; cadj[u] lists v ascending, as the template). */
export function dilworthOf(g: GraphInput) {
	const n = g.n;
	const less = closureOf(g);
	const cadj = Array.from({ length: n }, (_, u) => Array.from({ length: n }, (_, v) => v).filter((v) => less[u][v]));
	const nxt = Array(n).fill(-1);
	const prv = Array(n).fill(-1);
	const seen = Array(n).fill(-1);
	const augment = (u: number, stamp: number): boolean => {
		for (const v of cadj[u]) {
			if (seen[v] === stamp) continue;
			seen[v] = stamp;
			if (prv[v] < 0 || augment(prv[v], stamp)) {
				nxt[u] = v;
				prv[v] = u;
				return true;
			}
		}
		return false;
	};
	let matched = 0;
	for (let u = 0; u < n; u += 1) if (augment(u, u)) matched += 1;
	const chains: number[][] = [];
	for (let s = 0; s < n; s += 1) {
		if (prv[s] >= 0) continue;
		const ch: number[] = [];
		for (let v = s; v >= 0; v = nxt[v]) ch.push(v);
		chains.push(ch);
	}
	const inL = Array(n).fill(false);
	const inR = Array(n).fill(false);
	const q: number[] = [];
	for (let u = 0; u < n; u += 1) if (nxt[u] < 0) (inL[u] = true), q.push(u);
	while (q.length) {
		const u = q.shift()!;
		for (const v of cadj[u]) {
			if (inR[v]) continue;
			inR[v] = true;
			const w = prv[v];
			if (w >= 0 && !inL[w]) (inL[w] = true), q.push(w);
		}
	}
	const antichain = Array.from({ length: n }, (_, v) => v).filter((v) => inL[v] && !inR[v]);
	const pairs = less.flat().filter(Boolean).length;
	return { less, nxt, prv, matched, chains, inL, inR, antichain, pairs, width: n - matched };
}

/** True when the edge u -> v is implied by a longer path u -> w -> ... -> v. */
function implied(g: GraphInput, less: boolean[][], u: number, v: number): boolean {
	for (let w = 0; w < g.n; w += 1) if (w !== u && w !== v && less[u][w] && less[w][v]) return true;
	return false;
}

const lab = (v: number) => v + 1;
const list = (vs: number[]) => (vs.length ? vs.map(lab).join(', ') : '–');

export function* dilworthSteps(g: GraphInput): Generator<GAStep> {
	const d = dilworthOf(g);
	const c = new Canvas(g);
	const dashed = g.edges.map((e) => implied(g, d.less, e.u, e.v));
	const withDashes = (st: GAStep): GAStep => {
		st.state.edges = st.state.edges.map((e, i) => ({ ...e, dashed: dashed[i] }));
		return st;
	};
	const chainList = d.chains.map((ch) => ch.map(lab).join(' < ')).join('; ');
	const chainPanel = (): Panel => ({ kind: 'chips', title: { en: 'chains', vi: 'các xích' }, items: d.chains.map((ch) => ({ text: ch.map(lab).join(' < '), mark: 'visited' as Mark })) });
	const zPanel = (): Panel => ({
		kind: 'table',
		title: { en: 'König: copies in Z', vi: 'König: các bản sao thuộc Z' },
		rows: [d.inL.map((x) => (x ? '✓' : '')), d.inR.map((x) => (x ? '✓' : ''))],
		rowHeaders: ['L', 'R'],
		colHeaders: Array.from({ length: g.n }, (_, v) => v + 1),
	});

	yield withDashes(c.step('closure', { line: L.cadj, args: { c: d.pairs, m: dashed.filter((x) => !x).length } }));

	g.edges.forEach((e, i) => {
		if (d.nxt[e.u] === e.v) c.edgeMark[i] = 'visited';
	});
	yield withDashes(
		c.step('chains', { line: L.chains, args: { k: d.matched, n: g.n, w: d.width, list: chainList }, panels: [chainPanel()] }),
	);

	for (let v = 0; v < g.n; v += 1) {
		c.sub[v] = (d.inL[v] ? 'L' : '') + (d.inR[v] ? 'R' : '') || '–';
	}
	const free = Array.from({ length: g.n }, (_, v) => v).filter((v) => d.nxt[v] < 0);
	yield withDashes(
		c.step('konig', {
			line: L.konig,
			args: { free: list(free), zl: list(d.inL.flatMap((x, v) => (x ? [v] : []))), zr: list(d.inR.flatMap((x, v) => (x ? [v] : []))) },
			panels: [chainPanel(), zPanel()],
		}),
	);

	for (const v of d.antichain) c.mark[v] = 'done';
	const result: DilworthStepsResult = { width: d.width, chains: d.chains.map((ch) => ch.map(lab)), antichain: d.antichain.map(lab), pairs: d.pairs, matched: d.matched };
	yield withDashes(
		c.step('anti', { line: L.anti, args: { list: list(d.antichain), w: d.width }, panels: [chainPanel(), zPanel()], result: result as unknown as Record<string, unknown> }),
	);
}

/** The X shape 1 → 3, 2 → 3, 3 → 4, 3 → 5 (ids 0..4 here): 3 vertex-disjoint paths, but width 2. */
export const X_SHAPE: GraphInput = {
	n: 5,
	directed: true,
	weighted: false,
	edges: [
		[1, 3],
		[2, 3],
		[3, 4],
		[3, 5],
	].map(([u, v]) => ({ u: u - 1, v: v - 1, w: 1 })),
};

/** The Dilworth worked example as a judge gives it: 1 → 2, 2 → 5, 3 → 5, 4 → 5, 5 → 6, 5 → 7. */
export const DW_DAG: GraphInput = {
	n: 7,
	directed: true,
	weighted: false,
	edges: [
		[1, 2],
		[2, 5],
		[3, 5],
		[4, 5],
		[5, 6],
		[5, 7],
	].map(([u, v]) => ({ u: u - 1, v: v - 1, w: 1 })),
};

/** DW_DAG plus the implied pairs that the chains use (drawn dashed); the other implied pairs are not drawn. */
export function withChainPairs(g: GraphInput): GraphInput {
	const d = dilworthOf(g);
	const has = new Set(g.edges.map((e) => `${e.u}-${e.v}`));
	const extra = d.nxt.flatMap((v, u) => (v >= 0 && !has.has(`${u}-${v}`) ? [{ u, v, w: 1 }] : []));
	return { ...g, edges: [...g.edges, ...extra] };
}
export const DW_DRAWN: GraphInput = withChainPairs(DW_DAG);

export const DW_POSITIONS = [
	{ x: 0.06, y: 0.15 },
	{ x: 0.36, y: 0.15 },
	{ x: 0.36, y: 0.5 },
	{ x: 0.36, y: 0.85 },
	{ x: 0.64, y: 0.5 },
	{ x: 0.94, y: 0.85 },
	{ x: 0.94, y: 0.15 },
];

const legend: { mark: Mark; label: { en: string; vi: string } }[] = [
	{ mark: 'visited', label: { en: 'matched pair: consecutive on a chain', vi: 'cặp được ghép: liền nhau trên một xích' } },
	{ mark: 'done', label: { en: 'maximum antichain', vi: 'đối xích lớn nhất' } },
];

export const dilworthDef: GraphAlgoDef = {
	key: 'dilworth',
	code: dilworthCode,
	messages: dilworthMessages,
	directed: true,
	weighted: false,
	example: DW_DRAWN,
	positions: DW_POSITIONS,
	layout: 'auto',
	base: 1,
	legend,
	run: dilworthSteps,
};

/**
 * Chromatic number by inclusion-exclusion (templates/advanced/chromatic-number.cpp) on the graph-algo engine.
 * For k = 1, 2, ... the table adds, size class by size class, the signed sums (-1)^(n-|S|) * sum of i(S)^k over the
 * sets S with |S| = s; the last column is c_k. The first k with c_k > 0 is the chromatic number. Exact BigInt
 * arithmetic (the template works modulo a prime; the numbers here are small enough to show exactly).
 * Vertices are 0-based, as in the template and in Library Checker.
 */
import template from '../../../../../templates/advanced/chromatic-number.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import type { Mark } from '../kit/marks';
import { Canvas, type GAStep, type GraphAlgoDef, type GraphInput, type LegendItem } from '../engines/graph-algo/types';

export const CN_CODE = extractBlock(template, 'vector<u64> independent_subset_counts(', 'int main()');
export const cnLines = lineTable(CN_CODE, {
	count: 'cnt[S] = cnt[S & (S - 1)] + cnt[S & ~adj[v] & ~(1ULL << v)];',
	power: 'pw[S] = mul_mod(pw[S], cnt[S], p);',
	sign: 'ck += term;',
	found: 'if (ck != 0) return k;',
});

const und = (n: number, e: [number, number][]): GraphInput => ({ n, directed: false, weighted: false, edges: e.map(([u, v]) => ({ u, v, w: 1 })) });

/** Library Checker "Chromatic Number", example_00: 5 vertices, 7 edges, answer 3. */
export const CN_EXAMPLE = und(5, [
	[0, 1],
	[0, 2],
	[0, 4],
	[1, 3],
	[2, 3],
	[2, 4],
	[3, 4],
]);
const positions = [
	{ x: 0.1, y: 0.15 },
	{ x: 0.1, y: 0.85 },
	{ x: 0.5, y: 0.5 },
	{ x: 0.9, y: 0.85 },
	{ x: 0.9, y: 0.15 },
];

/** The triangle 0-1-2 plus the isolated vertex 3: c_3 = 3! * 7 = 42, a multiple of 2, 3 and 7. */
export const TRI_ISO = und(4, [
	[0, 1],
	[1, 2],
	[0, 2],
]);

export const masks = (g: GraphInput): number[] => {
	const adj = Array(g.n).fill(0);
	for (const e of g.edges) (adj[e.u] |= 1 << e.v), (adj[e.v] |= 1 << e.u);
	return adj;
};
const pop = (x: number) => {
	let c = 0;
	for (; x; x &= x - 1) c++;
	return c;
};
const low = (x: number) => 31 - Math.clz32(x & -x);

/** i[S] = number of independent subsets of S (the empty set included), by the template's recurrence. */
export function independentCounts(g: GraphInput): number[] {
	const adj = masks(g);
	const cnt = Array(1 << g.n).fill(0);
	cnt[0] = 1;
	for (let S = 1; S < 1 << g.n; S++) {
		const v = low(S);
		cnt[S] = cnt[S & (S - 1)] + cnt[S & ~adj[v] & ~(1 << v)];
	}
	return cnt;
}

/** Signed sum of i(S)^k over the sets of size s, and c_k = their total (exact). */
export function ckRow(g: GraphInput, k: number, cnt = independentCounts(g)): { terms: bigint[]; ck: bigint } {
	const terms = Array.from({ length: g.n + 1 }, () => 0n);
	for (let S = 0; S < 1 << g.n; S++) terms[pop(S)] += BigInt(cnt[S]) ** BigInt(k);
	for (let s = 0; s <= g.n; s++) if ((g.n - s) % 2 === 1) terms[s] = -terms[s];
	return { terms, ck: terms.reduce((a, b) => a + b, 0n) };
}

/** A proper coloring with the fewest colors (backtracking, smallest colors first); color[v] in 0..chi-1. */
export function bruteColoring(g: GraphInput): number[] {
	const adj = masks(g);
	for (let k = 1; k <= Math.max(1, g.n); k++) {
		const col = Array(g.n).fill(-1);
		const go = (v: number, used: number): boolean => {
			if (v === g.n) return true;
			for (let c = 0; c < k && c <= used; c++) {
				let ok = true;
				for (let u = 0; u < v; u++) if ((adj[v] >> u) & 1 && col[u] === c) ok = false;
				if (!ok) continue;
				col[v] = c;
				if (go(v + 1, Math.max(used, c + 1))) return true;
				col[v] = -1;
			}
			return false;
		};
		if (go(0, 0)) return col;
	}
	return [];
}

const signed = (x: bigint) => (x > 0n ? `+${x}` : x < 0n ? `−${-x}` : '0');
const setText = (S: number, n: number) => {
	const xs = [...Array(n).keys()].filter((v) => (S >> v) & 1);
	return xs.length ? `{${xs.join(',')}}` : '∅';
};

const legend: LegendItem[] = [
	{ mark: 'active', label: { en: 'the size class |S| = s being added to the row of k', vi: 'lớp kích thước |S| = s đang được cộng vào hàng k' } },
	{ mark: 'bad', label: { en: 'c_k = 0: no k independent sets cover V, k colors are not enough', vi: 'c_k = 0: không có k tập độc lập phủ V, k màu là chưa đủ' } },
	{ mark: 'done', label: { en: 'c_k > 0: k colors suffice; the text c1, c2, … under a vertex is its color in one coloring', vi: 'c_k > 0: k màu là đủ; chữ c1, c2, … dưới đỉnh là màu của nó trong một cách tô' } },
];

export const cnMessages = {
	en: {
		start: 'n = {n}. i(S) counts the independent subsets of S, the empty set included; i(V) = {iv}: {sets}.',
		term: 'k = {k}, |S| = {s}: the {cnt} sets of size {s} give Σ i(S)^{k} = {sum}; the sign (−1)^(n−|S|) is {sgn}.',
		zero: 'c_{k} = 0: no {k}-tuple of independent sets covers all {n} vertices, so {k} colors are not enough.',
		found: 'c_{k} = {ck} > 0: some {k} independent sets cover V, so χ = {k}. One coloring is shown under the vertices.',
		big: 'This visualizer shows exact numbers for at most 8 vertices.',
	},
	vi: {
		start: 'n = {n}. i(S) đếm số tập con độc lập của S, kể cả tập rỗng; i(V) = {iv}: {sets}.',
		term: 'k = {k}, |S| = {s}: {cnt} tập cỡ {s} cho Σ i(S)^{k} = {sum}; dấu (−1)^(n−|S|) là {sgn}.',
		zero: 'c_{k} = 0: không có bộ {k} tập độc lập nào phủ cả {n} đỉnh, nên {k} màu là chưa đủ.',
		found: 'c_{k} = {ck} > 0: có {k} tập độc lập phủ V, nên χ = {k}. Một cách tô màu được ghi dưới các đỉnh.',
		big: 'Trình minh họa này chỉ hiện số chính xác cho tối đa 8 đỉnh.',
	},
};

export type CnResult = { chi: number; ck: string[]; iv: number };

export function* cnRun(g: GraphInput): Generator<GAStep> {
	const c = new Canvas(g);
	const n = g.n;
	const cnt = independentCounts(g);
	const full = (1 << n) - 1;
	const indep: string[] = [];
	for (let S = 0; S <= full; S++) if (isIndependent(g, S)) indep.push(setText(S, n));
	const shown = indep.length > 12 ? [...indep.slice(0, 12), '…'] : indep;
	const rows: string[][] = [];
	const rowHeaders: string[] = [];
	const colHeaders = [...Array.from({ length: n + 1 }, (_, s) => `|S|=${s}`), 'c_k'];
	const marks: Record<string, Mark | undefined> = {};
	const panel = () => [{ kind: 'table' as const, title: { en: 'signed sums of i(S)^k', vi: 'tổng có dấu của i(S)^k' }, rows: rows.map((r) => [...r]), rowHeaders: [...rowHeaders], colHeaders, marks: { ...marks } }];
	yield c.step('start', { line: cnLines.count, args: { n, iv: cnt[full], sets: shown.join(' ') }, panels: [] }); // no table yet: an empty table panel has no width
	const cks: string[] = [];
	for (let k = 1; k <= n; k++) {
		const { terms, ck } = ckRow(g, k, cnt);
		rowHeaders.push(`k=${k}`);
		rows.push(Array(n + 2).fill(''));
		const r = rows.length - 1;
		for (let s = 0; s <= n; s++) {
			rows[r][s] = signed(terms[s]);
			const abs = terms[s] < 0n ? -terms[s] : terms[s];
			const count = binom(n, s);
			yield c.step('term', {
				line: cnLines.power,
				args: { k, s, cnt: count, sum: String(abs), sgn: (n - s) % 2 ? '−1' : '+1' },
				panels: [{ ...panel()[0], marks: { ...marks, [`${r},${s}`]: 'active' } }],
			});
		}
		rows[r][n + 1] = String(ck);
		cks.push(String(ck));
		if (ck === 0n) {
			marks[`${r},${n + 1}`] = 'bad';
			yield c.step('zero', { line: cnLines.found, args: { k, n }, panels: panel() });
		} else {
			marks[`${r},${n + 1}`] = 'done';
			const col = bruteColoring(g);
			for (let v = 0; v < n; v++) (c.mark[v] = 'done'), (c.sub[v] = `c${col[v] + 1}`);
			yield c.step('found', { line: cnLines.found, args: { k, ck: String(ck) }, panels: panel(), result: { chi: k, ck: cks, iv: cnt[full] } satisfies CnResult });
			return;
		}
	}
}

function isIndependent(g: GraphInput, S: number): boolean {
	return g.edges.every((e) => !((S >> e.u) & 1 && (S >> e.v) & 1));
}
function binom(n: number, k: number): number {
	let r = 1;
	for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
	return Math.round(r);
}

export const cnDef: GraphAlgoDef = {
	key: 'chi',
	code: CN_CODE,
	directed: false,
	weighted: false,
	example: CN_EXAMPLE,
	positions,
	check: (g) => (g.n > 8 ? { en: cnMessages.en.big, vi: cnMessages.vi.big } : null),
	legend,
	messages: cnMessages,
	run: (g) => cnRun(g),
};

/** The counterexample of the modulus: c_k exactly and modulo 3 for the triangle plus an isolated vertex. */
export const modDef: GraphAlgoDef = {
	key: 'chi-mod',
	code: '',
	directed: false,
	weighted: false,
	example: TRI_ISO,
	positions: [
		{ x: 0.15, y: 0.85 },
		{ x: 0.5, y: 0.15 },
		{ x: 0.85, y: 0.85 },
		{ x: 0.95, y: 0.2 },
	],
	legend: [
		{ mark: 'bad', label: { en: 'c_3 = 42 > 0, but 42 mod 3 = 0: a false "3 colors are not enough"', vi: 'c_3 = 42 > 0, nhưng 42 mod 3 = 0: kết luận sai "3 màu là chưa đủ"' } },
		{ mark: 'done', label: { en: 'the true answer χ = 3 (the text under a vertex is its color)', vi: 'đáp án đúng χ = 3 (chữ dưới đỉnh là màu của nó)' } },
	],
	messages: {
		en: { mod: 'Triangle plus an isolated vertex: c_3 = 3! · 7 = 42. Modulo 3 (or 2, or 7) it is 0, so a solver working modulo 3 skips k = 3 and answers 4. The error is one-sided: a nonzero residue is always right.' },
		vi: { mod: 'Tam giác cộng một đỉnh cô lập: c_3 = 3! · 7 = 42. Theo modulo 3 (hoặc 2, hoặc 7) nó bằng 0, nên một lời giải tính modulo 3 bỏ qua k = 3 và trả lời 4. Sai số chỉ một phía: số dư khác 0 thì luôn đúng.' },
	},
	*run(g) {
		const c = new Canvas(g);
		const cnt = independentCounts(g);
		const rows: string[][] = [];
		const marks: Record<string, Mark | undefined> = {};
		for (let k = 1; k <= g.n; k++) {
			const { ck } = ckRow(g, k, cnt);
			rows.push([String(ck), String(ck % 3n)]);
			if (k === 3) marks[`${k - 1},1`] = 'bad';
		}
		const col = bruteColoring(g);
		for (let v = 0; v < g.n; v++) (c.mark[v] = 'done'), (c.sub[v] = `c${col[v] + 1}`);
		yield c.step('mod', {
			panels: [{ kind: 'table', title: { en: 'c_k exactly and modulo 3', vi: 'c_k chính xác và theo modulo 3' }, rows, rowHeaders: rows.map((_, i) => `k=${i + 1}`), colHeaders: ['c_k', 'c_k mod 3'], marks }],
			result: { ck: rows.map((r) => r[0]), mod3: rows.map((r) => r[1]) },
		});
	},
};

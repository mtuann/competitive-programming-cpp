/**
 * Figures of the DSU page (EN and VI import the same functions). Step figures are steps of the visualizer's
 * generator on the worked example, found by what they show (never by hard-coded indices); the counterexample
 * forests are computed by running the correct and the buggy unite. figures.test.ts asserts every number the page prints.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang } from '../kit/types';
import { dsuSteps, EXAMPLE, type DsuInput } from './dsu';

export const exampleSteps = () => collect(dsuSteps(EXAMPLE));

/** Index of the first step with message `msg` whose `op` argument is `op` (e.g. 'unite(4, 8)'). */
function find(msg: string, op?: string, nth = 0): number {
	const steps = exampleSteps();
	const hits = steps.map((s, i) => ({ s, i })).filter(({ s }) => s.msg === msg && (op === undefined || s.args?.op === op));
	if (hits.length <= nth) throw new Error(`no step ${msg} ${op ?? ''} #${nth}`);
	return hits[nth].i;
}

/** Step indices used by the worked example and the overview figure. */
export function workedSteps() {
	return {
		/** after unite(1, 3): the first tree of depth 2 (the overview uses the state after unite(5, 7)) */
		tie: find('linkTie', 'unite(1, 3)'),
		twoTrees: find('linkTie', 'unite(5, 7)'),
		walk4: find('walk', 'unite(4, 8)', 0),
		compress4: find('compress', 'unite(4, 8)', 0),
		join: find('linkTie', 'unite(4, 8)'),
		reject: find('reject', 'unite(6, 2)'),
		swap: find('link', 'unite(9, 6)'),
	};
}

/** The worked example as Road Construction input (the same ids 1..n: cities are read directly) and its expected output. */
export function asRoadConstruction(input: DsuInput = EXAMPLE) {
	const lines = [`${input.n} ${input.ops.length}`, ...input.ops.map((o) => `${o.a} ${o.b}`)];
	const out: string[] = [];
	for (const s of exampleSteps()) if (['link', 'linkTie', 'reject'].includes(s.msg)) out.push(`${s.state.components} ${s.state.largest}`);
	return { input: lines, output: out };
}

type ForestNode = { id: number; parent: number | null; label: number; mark?: Mark; edgeMark?: Mark; sub?: string };

/** TreeView nodes of a 1-based parent array (index 0 unused, not drawn). */
const forest = (parent: number[], marks: Record<number, Mark> = {}, edge: Record<number, Mark> = {}): ForestNode[] =>
	parent.slice(1).map((p, i) => ({ id: i + 1, parent: p === i + 1 ? null : p, label: i + 1, mark: marks[i + 1], edgeMark: edge[i + 1] }));

/**
 * Counterexample: `parent[a] = b` on the elements instead of their roots. Runs unite(1, 2), unite(1, 3) on n = 3
 * (elements 1..3, index 0 unused) both ways and returns the two forests (TreeView props) with parent[1..3].
 */
export function linkElementsCounterexample(lang: Lang) {
	const ok = [0, 1, 2, 3];
	const findOk = (x: number): number => (ok[x] === x ? x : (ok[x] = findOk(ok[x])));
	const size = [0, 1, 1, 1];
	for (const [a0, b0] of [
		[1, 2],
		[1, 3],
	]) {
		let a = findOk(a0);
		let b = findOk(b0);
		if (a === b) continue;
		if (size[a] < size[b]) [a, b] = [b, a];
		ok[b] = a;
		size[a] += size[b];
	}
	const bad = [0, 1, 2, 3];
	for (const [a, b] of [
		[1, 2],
		[1, 3],
	])
		bad[a] = b; // WRONG: links the element a, not its root
	const findBad = (x: number): number => (bad[x] === x ? x : findBad(bad[x]));
	const T = {
		en: { ok: 'correct: link the roots', bad: 'wrong: parent[a] = b on the elements' },
		vi: { ok: 'đúng: nối hai gốc', bad: 'sai: parent[a] = b trên chính phần tử' },
	}[lang];
	return {
		ok: { nodes: forest(ok, { 1: 'done' }), directed: 'up' as const, title: `${T.ok}: parent[1..3] = [${ok.slice(1).join(', ')}]` },
		bad: { nodes: forest(bad, { 2: 'bad', 3: 'done' }, { 1: 'bad' }), directed: 'up' as const, title: `${T.bad}: parent[1..3] = [${bad.slice(1).join(', ')}]` },
		okParent: ok.slice(1),
		badParent: bad.slice(1),
		findBad: [1, 2, 3].map(findBad),
	};
}

/** Depth of every node in a parent array (no compression), for the depth-bound check in the test. */
export function depths(parent: number[]) {
	return parent.map((_, x) => {
		let d = 0;
		while (parent[x] !== x) (x = parent[x]), (d += 1);
		return d;
	});
}

/**
 * Worst case without either heuristic: unite(i, i + 1) for i = 1..n-1 with `parent[find(a)] = find(b)` builds a
 * path of n nodes; find(1) then walks n - 1 edges. Returns the total number of parent hops of the n - 1 unions
 * plus one find of every element (no path compression), the quadratic sum the page prints.
 */
export function naiveChainCost(n: number) {
	const parent = Array.from({ length: n + 1 }, (_, i) => i); // elements 1..n
	let hops = 0;
	const find = (x: number) => {
		while (parent[x] !== x) (x = parent[x]), (hops += 1);
		return x;
	};
	for (let i = 1; i < n; i += 1) parent[find(i)] = find(i + 1);
	const linkHops = hops;
	for (let x = 1; x <= n; x += 1) find(x);
	return { linkHops, findHops: hops - linkHops, depth1: depths(parent)[1] };
}

/**
 * Memory and recursion numbers of How Far It Scales: `parent` and `size` are two 4-byte ints per element
 * (`n + 1` cells: elements 1..n, index 0 unused), against the usual 256 MB limit; the recursion of `find` is at most
 * floor(log2 n) + 1 nested calls with union by size.
 */
export function scaleNumbers(n: number) {
	const bytes = 2 * 4 * (n + 1);
	const limit = 256 * 1024 * 1024;
	return { bytes, percentOfLimit: (100 * bytes) / limit, depth: Math.floor(Math.log2(n)), calls: Math.floor(Math.log2(n)) + 1 };
}

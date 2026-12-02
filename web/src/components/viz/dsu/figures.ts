/**
 * Figures of the DSU page (EN and VI import the same functions). Step figures are steps of the visualizer's
 * generator on the worked example, found by what they show (never by hard-coded indices); the counterexample
 * forests are computed by running the correct and the buggy unite. figures.test.ts asserts every number the page prints.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang } from '../kit/types';
import { dsuSteps, EXAMPLE, type DsuInput } from './dsu';

export const exampleSteps = () => collect(dsuSteps(EXAMPLE));

/** Index of the first step with message `msg` whose `op` argument is `op` (e.g. 'unite(3, 7)'). */
function find(msg: string, op?: string, nth = 0): number {
	const steps = exampleSteps();
	const hits = steps.map((s, i) => ({ s, i })).filter(({ s }) => s.msg === msg && (op === undefined || s.args?.op === op));
	if (hits.length <= nth) throw new Error(`no step ${msg} ${op ?? ''} #${nth}`);
	return hits[nth].i;
}

/** Step indices used by the worked example and the overview figure. */
export function workedSteps() {
	return {
		/** after unite(0, 2): the first tree of depth 2 (the overview uses the state after unite(4, 6)) */
		tie: find('linkTie', 'unite(0, 2)'),
		twoTrees: find('linkTie', 'unite(4, 6)'),
		walk3: find('walk', 'unite(3, 7)', 0),
		compress3: find('compress', 'unite(3, 7)', 0),
		join: find('linkTie', 'unite(3, 7)'),
		reject: find('reject', 'unite(5, 1)'),
		swap: find('link', 'unite(8, 5)'),
	};
}

/** The worked example as Road Construction input (1-based cities) and its expected output, for the text and the test. */
export function asRoadConstruction(input: DsuInput = EXAMPLE) {
	const lines = [`${input.n} ${input.ops.length}`, ...input.ops.map((o) => `${o.a + 1} ${o.b + 1}`)];
	const out: string[] = [];
	for (const s of exampleSteps()) if (['link', 'linkTie', 'reject'].includes(s.msg)) out.push(`${s.state.components} ${s.state.largest}`);
	return { input: lines, output: out };
}

type ForestNode = { id: number; parent: number | null; label: number; mark?: Mark; edgeMark?: Mark; sub?: string };

const forest = (parent: number[], marks: Record<number, Mark> = {}, edge: Record<number, Mark> = {}): ForestNode[] =>
	parent.map((p, x) => ({ id: x, parent: p === x ? null : p, label: x, mark: marks[x], edgeMark: edge[x] }));

/**
 * Counterexample: `parent[a] = b` on the elements instead of their roots. Runs unite(0, 1), unite(0, 2) on n = 3
 * both ways and returns the two forests (TreeView props) with their parent arrays.
 */
export function linkElementsCounterexample(lang: Lang) {
	const ok = [0, 1, 2];
	const findOk = (x: number): number => (ok[x] === x ? x : (ok[x] = findOk(ok[x])));
	const size = [1, 1, 1];
	for (const [a0, b0] of [
		[0, 1],
		[0, 2],
	]) {
		let a = findOk(a0);
		let b = findOk(b0);
		if (a === b) continue;
		if (size[a] < size[b]) [a, b] = [b, a];
		ok[b] = a;
		size[a] += size[b];
	}
	const bad = [0, 1, 2];
	for (const [a, b] of [
		[0, 1],
		[0, 2],
	])
		bad[a] = b; // WRONG: links the element a, not its root
	const findBad = (x: number): number => (bad[x] === x ? x : findBad(bad[x]));
	const T = {
		en: { ok: 'correct: link the roots', bad: 'wrong: parent[a] = b on the elements' },
		vi: { ok: 'đúng: nối hai gốc', bad: 'sai: parent[a] = b trên chính phần tử' },
	}[lang];
	return {
		ok: { nodes: forest(ok, { 0: 'done' }), directed: 'up' as const, title: `${T.ok}: parent = [${ok.join(', ')}]` },
		bad: { nodes: forest(bad, { 1: 'bad', 2: 'done' }, { 0: 'bad' }), directed: 'up' as const, title: `${T.bad}: parent = [${bad.join(', ')}]` },
		okParent: ok,
		badParent: bad,
		findBad: [0, 1, 2].map(findBad),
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
 * Worst case without either heuristic: unite(i, i + 1) for i = 0..n-2 with `parent[find(a)] = find(b)` builds a
 * path of n nodes; find(0) then walks n - 1 edges. Returns the total number of parent hops of the n - 1 unions
 * plus one find of every element (no path compression), the quadratic sum the page prints.
 */
export function naiveChainCost(n: number) {
	const parent = Array.from({ length: n }, (_, i) => i);
	let hops = 0;
	const find = (x: number) => {
		while (parent[x] !== x) (x = parent[x]), (hops += 1);
		return x;
	};
	for (let i = 0; i + 1 < n; i += 1) parent[find(i)] = find(i + 1);
	const linkHops = hops;
	for (let x = 0; x < n; x += 1) find(x);
	return { linkHops, findHops: hops - linkHops, depth0: depths(parent)[0] };
}

/**
 * Memory and recursion numbers of How Far It Scales: `parent` and `size` are two 4-byte ints per element
 * (`n` elements: the cities are converted to 0-based), against the usual 256 MB limit; the recursion of `find` is at most
 * floor(log2 n) + 1 nested calls with union by size.
 */
export function scaleNumbers(n: number) {
	const bytes = 2 * 4 * n;
	const limit = 256 * 1024 * 1024;
	return { bytes, percentOfLimit: (100 * bytes) / limit, depth: Math.floor(Math.log2(n)), calls: Math.floor(Math.log2(n)) + 1 };
}

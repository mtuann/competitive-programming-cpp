/**
 * Figures of the Minimum Mean Cycle page (EN and VI import the same functions). Every frame is a step of the Karp
 * run on the worked example, picked by what happens in it (never by a hard-coded index); figures.test.ts asserts
 * every number the page prints. Vertex numbers in step arguments are the printed 1..n.
 */
import { collect } from '../kit/types';
import type { GAStep, GraphInput } from '../engines/graph-algo/types';
import { karp, karpDef, karpExample } from './karp';

export { karpDef, karpExample, karp };

export const karpRun = (g: GraphInput = karpExample): GAStep[] => collect(karpDef.run(g, {}), 2000);

const find = (steps: GAStep[], msg: string, args: Record<string, number> = {}) =>
	steps.findIndex((s) => s.msg === msg && Object.entries(args).every(([k, v]) => s.args?.[k] === v));

/** Step indices of the worked example, in page order. */
export function karpFrames() {
	const s = karpRun();
	return {
		/** row 0: all zeros */
		start: find(s, 'start'),
		/** row 2 filled */
		row2: find(s, 'row', { k: 2 }),
		/** the whole table (row n = 4) */
		table: find(s, 'row', { k: 4 }),
		/** vertex 1: fractions 6/4, 5/3, 1/2, 0, max 5/3 */
		vertex1: find(s, 'vertex', { v: 1 }),
		/** vertex 2: max 3/2 */
		vertex2: find(s, 'vertex', { v: 2 }),
		/** min of the maxima: 3/2 at v* = 2 */
		best: find(s, 'best'),
		/** the walk back, last edge (3 → 4) */
		backLast: find(s, 'back', { k: 1 }),
		last: s.length - 1,
		count: s.length,
	};
}

/** How Far It Scales: bytes of the template's table, (n + 1) rows of (n + 1) long long, plus a 24-byte vector header per row. */
export const tableBytes = (n: number) => 8 * (n + 1) * (n + 1) + 24 * (n + 2);
/** Number of simple directed cycles of the complete digraph on n vertices (no self-loops): sum over k >= 2 of C(n, k) (k - 1)!. */
export function cyclesOfComplete(n: number): number {
	let total = 0;
	for (let k = 2; k <= n; k += 1) {
		let c = 1; // C(n, k) * (k - 1)! = n! / ((n - k)! k)
		for (let i = 0; i < k; i += 1) c *= n - i;
		total += c / k;
	}
	return total;
}

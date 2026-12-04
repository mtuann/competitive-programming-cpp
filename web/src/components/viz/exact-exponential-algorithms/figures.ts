/**
 * Figures of the Exact Exponential Algorithms page (EN and VI import the same functions). Frames are picked by
 * what happens in them, never by a hard-coded index; exact-exponential.test.ts asserts every number the page prints.
 *  - cnDef (chromatic.ts): inclusion-exclusion for the chromatic number on Library Checker example_00; also the
 *    first visualizer.
 *  - modDef (chromatic.ts): the counterexample of a small modulus (triangle plus an isolated vertex).
 *  - bkDef (bk.ts): Bron-Kerbosch with pivoting on a 6-vertex graph; also the second visualizer.
 *  - branchTree(lang): the search tree of "skip v / take v" with the measure n at every node (branching vector (1, 4)).
 */
import { collect, type Lang } from '../kit/types';
import type { Mark } from '../kit/marks';
import type { GAStep } from '../engines/graph-algo/types';
import { CN_EXAMPLE, cnDef, cnRun, modDef } from './chromatic';
import { BK_EXAMPLE, bkDef, bkRun } from './bk';

export { cnDef, modDef, bkDef };

export const cnSteps = (): GAStep[] => collect(cnRun(CN_EXAMPLE), 500);
export const bkSteps = (): GAStep[] => collect(bkRun(BK_EXAMPLE), 500);

const find = (steps: GAStep[], msg: string, args: Record<string, number | string> = {}) =>
	steps.findIndex((s) => s.msg === msg && Object.entries(args).every(([k, v]) => s.args?.[k] === v));

/** Step indices of the worked examples, in page order. */
export function workedFrames() {
	const s = cnSteps();
	const b = bkSteps();
	return {
		cnStart: find(s, 'start'),
		cnZero1: find(s, 'zero', { k: 1 }),
		cnTerm3: find(s, 'term', { k: 3, s: 3 }),
		cnZero2: find(s, 'zero', { k: 2 }),
		cnFound: find(s, 'found'),
		cnCount: s.length,
		bkRoot: find(b, 'call', { R: '∅' }),
		bkFirst: find(b, 'report', { i: 1 }),
		bkDead: find(b, 'dead'),
		bkLast: b.length - 1,
		bkCount: b.length,
	};
}

/** Recursion tree of T(n) <= T(n-1) + T(n-4): "skip v" lowers the measure by 1, "take v" by at least 4. */
export function branchTree(lang: Lang) {
	type N = { id: number; parent: number | null; label: string; edgeLabel?: string; edgeMark?: Mark; mark?: Mark };
	const nodes: N[] = [];
	const name = (d: number) => (d === 0 ? 'n' : `n−${d}`);
	const grow = (d: number, parent: number | null, depth: number, edge?: 'skip' | 'take') => {
		const id = nodes.length;
		nodes.push({ id, parent, label: name(d), edgeLabel: edge === 'skip' ? '−1' : edge === 'take' ? '−4' : undefined, edgeMark: edge === 'skip' ? 'visited' : edge === 'take' ? 'candidate' : undefined, mark: depth === 3 ? 'muted' : undefined });
		if (depth < 3) {
			grow(d + 1, id, depth + 1, 'skip');
			grow(d + 4, id, depth + 1, 'take');
		}
	};
	grow(0, null, 0);
	return {
		tree: {
			nodes,
			title: lang === 'vi' ? 'Cây nhánh của MIS: số đỉnh còn lại ở mỗi nút' : 'The MIS search tree: vertices left at each node',
			nodeWidth: 46,
			levelHeight: 64,
		},
		legend: [
			{ mark: 'visited' as Mark, label: lang === 'vi' ? 'cạnh −1: bỏ v (xóa 1 đỉnh)' : 'edge −1: skip v (delete 1 vertex)' },
			{ mark: 'candidate' as Mark, label: lang === 'vi' ? 'cạnh −4: lấy v (xóa v và ≥ 3 láng giềng)' : 'edge −4: take v (delete v and ≥ 3 neighbors)' },
			{ mark: 'muted' as Mark, label: lang === 'vi' ? 'các nút ở độ sâu 3; cây tiếp tục bên dưới' : 'nodes at depth 3; the tree continues below' },
		],
	};
}

/** Root of x^d = sum over the branching vector t of x^(d - t_i), i.e. sum x^(-t_i) = 1 (bisection). */
export function branchingNumber(vec: number[]): number {
	let lo = 1;
	let hi = 4;
	for (let it = 0; it < 200; it++) {
		const x = (lo + hi) / 2;
		const s = vec.reduce((a, t) => a + x ** -t, 0);
		if (s > 1) lo = x;
		else hi = x;
	}
	return lo;
}

/** Leaves of the recursion T(n) = T(n-1) + T(n-4), T(n) = 1 for n <= 0 (counts the leaves of branchTree's recursion). */
export function leaves(n: number): number {
	const t: number[] = [];
	for (let i = 0; i <= n; i++) t.push(i < 4 ? i + 1 : t[i - 1] + t[i - 4]);
	return t[n];
}

/** Numbers printed in How Far It Scales and in the proofs. */
export function numbers() {
	const moonMoser = (n: number) => (n % 3 === 0 ? 3 ** (n / 3) : n % 3 === 1 ? 4 * 3 ** ((n - 4) / 3) : 2 * 3 ** ((n - 2) / 3));
	return {
		tau14: branchingNumber([1, 4]),
		tau13: branchingNumber([1, 3]),
		tau12: branchingNumber([1, 2]),
		tau11: branchingNumber([1, 1]),
		tau15: branchingNumber([1, 5]),
		pow3n20: 3 ** 20,
		cn20: 2 ** 20 * 20,
		mem20: 2 * 8 * 2 ** 20,
		mis40: 1.3803 ** 40,
		mitm40: 2 ** 20 * 20,
		mm30: moonMoser(30),
		mm15: moonMoser(15),
		mm128: moonMoser(128),
		bound40: 3 ** (40 / 3),
	};
}

/** Largest n with base^n <= 1e8 (the "largest n" table). */
export const largestN = (base: number) => Math.floor(Math.log(1e8) / Math.log(base));

/** Hamiltonian paths (ordered vertex sequences) by inclusion-exclusion over vertex sets (Karp 1982). */
export function hamPathsPIE(n: number, edges: [number, number][]): number {
	const adj: number[][] = Array.from({ length: n }, () => []);
	for (const [u, v] of edges) adj[u].push(v), adj[v].push(u);
	let total = 0;
	for (let S = 0; S < 1 << n; S++) {
		let vec: number[] = Array.from({ length: n }, (_, v) => ((S >> v) & 1 ? 1 : 0));
		for (let step = 1; step < n; step++) {
			const nxt = Array(n).fill(0);
			for (let v = 0; v < n; v++) if ((S >> v) & 1) for (const u of adj[v]) if ((S >> u) & 1) nxt[v] += vec[u];
			vec = nxt;
		}
		const walks = vec.reduce((a, b) => a + b, 0);
		let size = 0;
		for (let x = S; x; x &= x - 1) size++;
		total += (n - size) % 2 ? -walks : walks;
	}
	return total;
}

/** Perfect matchings by inclusion-exclusion: sum over S of (-1)^(n-|S|) C(e(S), n/2). */
export function perfectMatchingsPIE(n: number, edges: [number, number][]): number {
	if (n % 2) return 0;
	const binom = (a: number, b: number) => {
		if (b < 0 || b > a) return 0;
		let r = 1;
		for (let i = 1; i <= b; i++) r = (r * (a - b + i)) / i;
		return Math.round(r);
	};
	let total = 0;
	for (let S = 0; S < 1 << n; S++) {
		const e = edges.filter(([u, v]) => (S >> u) & 1 && (S >> v) & 1).length;
		let size = 0;
		for (let x = S; x; x &= x - 1) size++;
		total += ((n - size) % 2 ? -1 : 1) * binom(e, n / 2);
	}
	return total;
}

/**
 * Havel-Hakimi with a priority queue, running the lines of havel_hakimi() in templates/graphs/havel-hakimi.cpp.
 * Vertices are 1..n as in the template; arrays here are 0-based (index v - 1). The priority queue holds pairs
 * (remaining degree, vertex) and pops the largest pair, so ties go to the larger vertex number, exactly as
 * std::priority_queue<pair<int, int>> does.
 */
import template from '../../../../../templates/graphs/havel-hakimi.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import type { Mark } from '../kit/marks';
import type { Messages, Step } from '../kit/types';

export const CODE = extractBlock(template, 'bool havel_hakimi(const');
export const hhLines = lineTable(CODE, {
	parity: 'if (sum % 2 != 0) return false;',
	init: 'if (d[v] > 0) pq.push({d[v], v});',
	pick: 'auto [k, v] = pq.top();',
	stuck: 'if (pq.empty()) return false;',
	join: 'edges.push_back({v, u});',
	back: 'if (ku > 1) pq.push({ku - 1, u});',
	done: 'return true;',
});
const L = hhLines;

export const messages: Messages = {
	en: {
		odd: 'The degrees add up to {sum}, an odd number. Every edge adds 2 to the sum, so no graph exists.',
		init: 'The degrees add up to {sum} (even): the graph would have {m} edges. Every vertex with a positive degree goes into the priority queue.',
		pick: 'Pop the largest remaining degree: vertex {v} still needs {k} edges. It will be joined to the {k} largest remaining degrees.',
		join: 'Edge {v}-{u}. Vertex {u} still needs {left} more (it needed {ku}).',
		stuck: 'Vertex {v} needs {k} more partners but only {have} vertices still need an edge: no graph has these degrees.',
		done: 'The queue is empty: every vertex has exactly its degree. {m} edges, no loop and no pair twice.',
	},
	vi: {
		odd: 'Tổng các bậc là {sum}, một số lẻ. Mỗi cạnh cộng 2 vào tổng, nên không có đồ thị nào.',
		init: 'Tổng các bậc là {sum} (chẵn): đồ thị sẽ có {m} cạnh. Mọi đỉnh có bậc dương được đưa vào hàng đợi ưu tiên.',
		pick: 'Lấy ra bậc còn lại lớn nhất: đỉnh {v} còn cần {k} cạnh. Nó sẽ được nối với {k} đỉnh có bậc còn lại lớn nhất.',
		join: 'Cạnh {v}-{u}. Đỉnh {u} còn cần {left} cạnh (trước đó cần {ku}).',
		stuck: 'Đỉnh {v} còn cần {k} đỉnh nữa nhưng chỉ còn {have} đỉnh cần cạnh: không đồ thị nào có dãy bậc này.',
		done: 'Hàng đợi rỗng: mọi đỉnh có đúng số bậc yêu cầu. {m} cạnh, không khuyên và không cặp nào lặp lại.',
	},
};

export interface PqItem {
	deg: number;
	/** 0-based vertex */
	v: number;
	mark?: Mark;
}
export interface HHState {
	n: number;
	/** the requested degrees d[1..n], 0-based array */
	d: number[];
	/** remaining degree of every vertex */
	rem: number[];
	/** edges so far, 0-based endpoints */
	edges: [number, number][];
	edgeMarks: (Mark | undefined)[];
	nodeMarks: (Mark | undefined)[];
	/** the priority queue, largest first */
	pq: PqItem[];
	/** true / false when the run is over */
	ok?: boolean;
}

/** `largest` is the template; `smallest` joins v to the smallest remaining degrees (the counterexample). */
export type PartnerRule = 'largest' | 'smallest';

const byPq = (a: PqItem, b: PqItem) => b.deg - a.deg || b.v - a.v;

export function* hhSteps(d: number[], rule: PartnerRule = 'largest'): Generator<Step<HHState>> {
	const n = d.length;
	const rem = [...d];
	const edges: [number, number][] = [];
	const edgeMarks: (Mark | undefined)[] = [];
	let pq: PqItem[] = [];
	const sum = d.reduce((a, b) => a + b, 0);
	const snap = (nodeMarks: (Mark | undefined)[], pqMarks: Record<number, Mark> = {}, ok?: boolean): HHState => ({
		n,
		d: [...d],
		rem: [...rem],
		edges: edges.map((e) => [e[0], e[1]] as [number, number]),
		edgeMarks: [...edgeMarks],
		nodeMarks: [...nodeMarks],
		pq: [...pq].sort(byPq).map((p) => ({ deg: p.deg, v: p.v, mark: pqMarks[p.v] })),
		ok,
	});
	const marks = (): (Mark | undefined)[] => rem.map((r) => (r === 0 ? 'done' : undefined));
	if (sum % 2 !== 0) {
		yield { state: snap(marks(), {}, false), line: L.parity, msg: 'odd', args: { sum } };
		return;
	}
	pq = d.map((deg, v) => ({ deg, v })).filter((p) => p.deg > 0);
	pq.sort(byPq);
	yield { state: snap(marks()), line: L.init, msg: 'init', args: { sum, m: sum / 2 } };
	while (pq.length) {
		const { deg: k, v } = pq.shift()!;
		// the k partners: the k largest (template) or the k smallest (counterexample) remaining degrees
		const pool = rule === 'largest' ? pq : [...pq].reverse();
		const taken = pool.slice(0, k);
		const nm = marks();
		nm[v] = 'active';
		for (const p of taken) nm[p.v] = 'candidate';
		const pm: Record<number, Mark> = {};
		for (const p of taken) pm[p.v] = 'candidate';
		yield { state: snap(nm, pm), line: L.pick, msg: 'pick', vars: { v: v + 1, k }, args: { v: v + 1, k } };
		if (taken.length < k) {
			const bad = marks();
			bad[v] = 'bad';
			yield { state: snap(bad, {}, false), line: L.stuck, msg: 'stuck', vars: { v: v + 1, k }, args: { v: v + 1, k, have: pq.length } };
			return;
		}
		const takenSet = new Set(taken.map((p) => p.v));
		pq = pq.filter((p) => !takenSet.has(p.v));
		rem[v] = 0;
		for (const p of taken) {
			edges.push([v, p.v]);
			for (let i = 0; i < edgeMarks.length; i += 1) if (edgeMarks[i] === 'active') edgeMarks[i] = 'visited';
			edgeMarks.push('active');
			rem[p.v] -= 1;
			if (rem[p.v] > 0) pq.push({ deg: rem[p.v], v: p.v });
			const jm = marks();
			jm[v] = 'active';
			jm[p.v] = 'candidate';
			yield { state: snap(jm), line: L.join, msg: 'join', vars: { v: v + 1, u: p.v + 1 }, args: { v: v + 1, u: p.v + 1, ku: p.deg, left: rem[p.v] } };
		}
		pq.sort(byPq);
		for (let i = 0; i < edgeMarks.length; i += 1) edgeMarks[i] = 'visited';
	}
	for (let i = 0; i < edgeMarks.length; i += 1) edgeMarks[i] = 'done';
	yield { state: snap(marks(), {}, true), line: L.done, msg: 'done', args: { m: edges.length } };
}

/* ------------------------------------------------------------------ input */

export const MAX_N = 10;
export const EXAMPLE = [4, 3, 3, 3, 2, 2, 1];
export const EXAMPLE_TEXT = EXAMPLE.join(' ');

/** "4 3 3 1" -> [4, 3, 3, 1]; 1..10 values, each 0..9; null when invalid. */
export function parseDegrees(text: string): number[] | null {
	const t = text.split(/[\s,;]+/).filter(Boolean);
	if (t.length < 1 || t.length > MAX_N) return null;
	const d = t.map(Number);
	if (d.some((x) => !Number.isInteger(x) || x < 0 || x > 9)) return null;
	return d;
}

/** Random input: the degrees of a random graph on 5..8 vertices (graphic), or with probability 1/3 random values. */
export function randomDegrees(rand: () => number): number[] {
	const n = 5 + Math.floor(rand() * 4);
	const d = Array(n).fill(0);
	if (rand() < 1 / 3) {
		for (let v = 0; v < n; v += 1) d[v] = Math.floor(rand() * Math.min(n, 5));
		return d;
	}
	for (let u = 0; u < n; u += 1) for (let v = u + 1; v < n; v += 1) if (rand() < 0.4) (d[u]++, d[v]++);
	return d;
}

/** Erdos-Gallai rows for a sequence: for k = 1..n, left = d_1 + ... + d_k (sorted, largest first), right = k(k-1) + sum min(d_i, k). */
export function erdosGallaiRows(d: number[]) {
	const a = [...d].sort((x, y) => y - x);
	const rows: { k: number; left: number; right: number; ok: boolean }[] = [];
	let left = 0;
	for (let k = 1; k <= a.length; k += 1) {
		left += a[k - 1];
		let right = k * (k - 1);
		for (let i = k; i < a.length; i += 1) right += Math.min(a[i], k);
		rows.push({ k, left, right, ok: left <= right });
	}
	return { sorted: a, rows, even: a.reduce((s, x) => s + x, 0) % 2 === 0 };
}

/** Brute force: does some simple graph on n <= 7 vertices have degrees d? */
export function isGraphicBrute(d: number[]): boolean {
	const n = d.length;
	const pairs: [number, number][] = [];
	for (let u = 0; u < n; u += 1) for (let v = u + 1; v < n; v += 1) pairs.push([u, v]);
	for (let mask = 0; mask < 1 << pairs.length; mask += 1) {
		const deg = Array(n).fill(0);
		pairs.forEach(([u, v], i) => {
			if ((mask >> i) & 1) (deg[u]++, deg[v]++);
		});
		if (deg.every((x, i) => x === d[i])) return true;
	}
	return false;
}

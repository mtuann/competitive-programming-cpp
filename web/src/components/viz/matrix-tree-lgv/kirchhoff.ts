/**
 * Model of the matrix-tree visualizer (templates/math/matrix-tree.cpp): build the Laplacian of a small undirected
 * multigraph edge by edge, delete the row and column of vertex 1, then take the determinant with det_mod_prime
 * (prime modulus) or det_mod_any (any modulus, Euclid-style). Every entry is a residue in [0, mod), as in the C++.
 */
import type { Messages, Step } from '../kit/types';
import type { Mark } from '../kit/marks';

export type Edge = [number, number];

/** Worked example of the page: a 4-cycle 1-2-3-4 with the chord 1-3 (8 spanning trees). */
export const EXAMPLE_N = 4;
export const EXAMPLE_EDGES: Edge[] = [
	[1, 2],
	[2, 3],
	[3, 4],
	[4, 1],
	[1, 3],
];
export const EXAMPLE_MOD = 13;
export const PRIMES = [7, 13, 101, 1009];
export const COMPOSITES = [10, 12, 100, 1000];
export const isPrime = (m: number) => PRIMES.includes(m);
export const MAX_N = 6;
export const MAX_EDGES = 12;

export type Kind = 'start' | 'edge' | 'delete' | 'swap' | 'pivot' | 'eliminate' | 'euclid' | 'zero' | 'result';

export interface KState {
	kind: Kind;
	/** Full Laplacian (n x n, 0-based) while building; afterwards the reduced matrix (vertices 2..n). */
	a: number[][];
	/** Vertex label of each row / column of `a`. */
	labels: number[];
	/** Current column (elimination) or -1. */
	col: number;
	/** Rows involved: [r] or [c, r]. */
	rows: number[];
	/** Edge just added (index into edges) or -1. */
	edge: number;
	/** Running determinant (elimination phase). */
	det: number;
	/** Number of columns already finished. */
	done: number;
	reduced: boolean;
}

export const norm = (x: number, mod: number) => ((x % mod) + mod) % mod;

export function powMod(a: number, e: number, mod: number): number {
	let r = 1 % mod;
	a = norm(a, mod);
	while (e > 0) {
		if (e & 1) r = (r * a) % mod;
		a = (a * a) % mod;
		e >>= 1;
	}
	return r;
}

/** 1-based line of the first line in `code` containing `needle` (0 when absent). */
export function lineOf(code: string, needle: string): number {
	return code.split('\n').findIndex((l) => l.includes(needle)) + 1;
}

/** The function shown in the code panel: det_mod_prime or det_mod_any from the template. */
export function extractCode(template: string, prime: boolean): string {
	const start = template.indexOf(prime ? 'long long det_mod_prime(Mat a, long long' : 'long long det_mod_any(Mat a, long long');
	const end = template.indexOf('\n}\n', start);
	if (start < 0 || end < 0) return template;
	return template.slice(start, end + 2);
}

/** "1-2 2-3 3-1" -> edges; null when malformed or out of range. */
export function parseEdges(text: string, n: number): Edge[] | null {
	const parts = text.split(/[\s,;]+/).filter(Boolean);
	if (parts.length > MAX_EDGES) return null;
	const out: Edge[] = [];
	for (const p of parts) {
		const m = /^(\d+)-(\d+)$/.exec(p);
		if (!m) return null;
		const u = Number(m[1]);
		const v = Number(m[2]);
		if (u < 1 || v < 1 || u > n || v > n) return null;
		out.push([u, v]);
	}
	return out;
}

export const formatEdges = (edges: Edge[]) => edges.map(([u, v]) => `${u}-${v}`).join(' ');

export function randomGraph(rand: () => number = Math.random): { n: number; edges: Edge[] } {
	const n = 3 + Math.floor(rand() * 3);
	const edges: Edge[] = [];
	const m = n - 1 + Math.floor(rand() * 4);
	for (let i = 0; i < m; i++) {
		const u = 1 + Math.floor(rand() * n);
		let v = 1 + Math.floor(rand() * (n - 1));
		if (v >= u) v++;
		edges.push([u, v]);
	}
	return { n, edges };
}

const fmtRow = (r: number[]) => `[${r.join(', ')}]`;

export function* kirchhoff(n: number, edges: Edge[], mod: number, code: string): Generator<Step<KState>> {
	const prime = isPrime(mod);
	const L = Array.from({ length: n }, () => Array<number>(n).fill(0));
	const all = Array.from({ length: n }, (_, i) => i + 1);
	const lines = {
		start: lineOf(code, prime ? 'long long det_mod_prime' : 'long long det_mod_any'),
		swap: prime ? lineOf(code, 'if (piv != c) swap') : lineOf(code, 'swap(a[c], a[r])'),
		zero: lineOf(code, 'if (piv == k) return 0'),
		pivot: lineOf(code, 'det = det * a[c][c]'),
		eliminate: lineOf(code, 'a[r][j] = ((a[r][j] - f * a[c][j])'),
		euclid: lineOf(code, 'long long q = a[c][c] / a[r][c]'),
		result: lineOf(code, 'return det;'),
	};
	const snapFull = (kind: Kind, edge: number): KState => ({ kind, a: L.map((r) => [...r]), labels: all, col: -1, rows: [], edge, det: 1 % mod, done: 0, reduced: false });

	yield { state: snapFull('start', -1), line: 0, msg: 'start', vars: { n, m: edges.length, mod }, args: { mod } };
	for (let i = 0; i < edges.length; i++) {
		const [u, v] = edges[i];
		if (u !== v) {
			L[u - 1][u - 1] = norm(L[u - 1][u - 1] + 1, mod);
			L[v - 1][v - 1] = norm(L[v - 1][v - 1] + 1, mod);
			L[u - 1][v - 1] = norm(L[u - 1][v - 1] - 1, mod);
			L[v - 1][u - 1] = norm(L[v - 1][u - 1] - 1, mod);
		}
		yield { state: snapFull('edge', i), line: 0, msg: u === v ? 'loop' : 'edge', vars: { u, v }, args: { u, v, minus: mod - 1 } };
	}

	const a = L.slice(1).map((r) => r.slice(1));
	const labels = all.slice(1);
	const k = n - 1;
	let det = 1 % mod;
	let done = 0;
	const snap = (kind: Kind, col: number, rows: number[]): KState => ({ kind, a: a.map((r) => [...r]), labels, col, rows, edge: -1, det, done, reduced: true });
	yield { state: snap('delete', -1, []), line: lines.start, msg: 'delete', vars: { k, det }, args: { k } };

	const V = (i: number) => labels[i];
	const R = (i: number) => `R${i + 1}`;
	if (prime) {
		for (let c = 0; c < k; c++) {
			let piv = c;
			while (piv < k && a[piv][c] === 0) piv++;
			if (piv === k) {
				det = 0;
				yield { state: snap('zero', c, []), line: lines.zero, msg: 'zero', vars: { c: V(c), det: 0 }, args: { v: V(c) } };
				return;
			}
			if (piv !== c) {
				[a[piv], a[c]] = [a[c], a[piv]];
				det = (mod - det) % mod;
				yield { state: snap('swap', c, [c, piv]), line: lines.swap, msg: 'swap', vars: { c: V(c), det }, args: { v: V(c), r1: R(c), r2: R(piv) } };
			}
			const before = det;
			det = (det * a[c][c]) % mod;
			yield { state: snap('pivot', c, [c]), line: lines.pivot, msg: 'pivot', vars: { c: V(c), det }, args: { pivot: a[c][c], before, det, mod } };
			const inv = powMod(a[c][c], mod - 2, mod);
			for (let r = c + 1; r < k; r++) {
				if (a[r][c] === 0) continue;
				const f = (a[r][c] * inv) % mod;
				const was = fmtRow(a[r]);
				for (let j = c; j < k; j++) a[r][j] = norm(a[r][j] - f * a[c][j], mod);
				yield { state: snap('eliminate', c, [c, r]), line: lines.eliminate, msg: 'eliminate', vars: { c: V(c), f, det }, args: { r: R(r), cr: R(c), f, was, now: fmtRow(a[r]), mod } };
			}
			done = c + 1;
		}
	} else {
		for (let c = 0; c < k; c++) {
			for (let r = c + 1; r < k; r++) {
				while (a[r][c] !== 0) {
					const q = Math.floor(a[c][c] / a[r][c]);
					const top = a[c][c];
					const bot = a[r][c];
					for (let j = c; j < k; j++) a[c][j] = norm(a[c][j] - q * a[r][j], mod);
					[a[c], a[r]] = [a[r], a[c]];
					det = (mod - det) % mod;
					yield { state: snap('euclid', c, [c, r]), line: lines.euclid, msg: 'euclid', vars: { c: V(c), q, det }, args: { top, bot, q, rest: a[r][c], r: R(r), cr: R(c), newTop: a[c][c], v: V(c) } };
				}
			}
			const before = det;
			det = (det * a[c][c]) % mod;
			yield { state: snap('pivot', c, [c]), line: lines.pivot, msg: 'pivot', vars: { c: V(c), det }, args: { pivot: a[c][c], before, det, mod } };
			done = c + 1;
		}
	}
	done = k;
	yield { state: snap('result', -1, []), line: lines.result, msg: k === 0 ? 'resultEmpty' : 'result', vars: { det }, args: { det, mod } };
}

/** Brute force for the tests: number of spanning trees (every subset of n - 1 edges). */
export function bruteTrees(n: number, edges: Edge[]): number {
	const m = edges.length;
	let count = 0;
	for (let mask = 0; mask < 1 << m; mask++) {
		let bits = 0;
		for (let i = 0; i < m; i++) if ((mask >> i) & 1) bits++;
		if (bits !== n - 1) continue;
		const dsu = Array.from({ length: n + 1 }, (_, i) => i);
		const find = (x: number): number => (dsu[x] === x ? x : (dsu[x] = find(dsu[x])));
		let ok = true;
		for (let i = 0; i < m && ok; i++) {
			if (!((mask >> i) & 1)) continue;
			const [u, v] = edges[i];
			const a = find(u);
			const b = find(v);
			if (a === b) ok = false;
			else dsu[a] = b;
		}
		if (ok) count++;
	}
	return count;
}

/** All spanning trees as lists of edge indices (for the overview figure). */
export function spanningTrees(n: number, edges: Edge[]): number[][] {
	const out: number[][] = [];
	const m = edges.length;
	for (let mask = 0; mask < 1 << m; mask++) {
		const pick = edges.map((_, i) => i).filter((i) => (mask >> i) & 1);
		if (pick.length !== n - 1) continue;
		if (bruteTrees(n, pick.map((i) => edges[i])) === 1) out.push(pick);
	}
	return out;
}

export const messages: Messages = {
	en: {
		start: 'Start with the n × n zero matrix, entries mod {mod}. Each edge u–v will add 1 to the degrees of u and v and −1 at (u, v) and (v, u).',
		edge: 'Edge {u}–{v}: L[{u}][{u}] and L[{v}][{v}] grow by 1; L[{u}][{v}] and L[{v}][{u}] drop by 1 (−1 is written {minus}). Every row of L sums to 0.',
		loop: 'Edge {u}–{v} is a self-loop: it is never in a spanning tree, and add_edge skips it.',
		delete: 'Delete the row and the column of vertex 1. By Kirchhoff the determinant of the remaining {k} × {k} matrix is the number of spanning trees.',
		swap: 'Column of vertex {v}: the diagonal entry is 0, so swap rows {r1} and {r2}. A swap flips the sign: det becomes −det.',
		pivot: 'Pivot {pivot} on the diagonal: det ← {before} · {pivot} = {det} (mod {mod}).',
		eliminate: '{r} ← {r} − {f} · {cr} (mod {mod}): {was} becomes {now}, a 0 under the pivot. The determinant does not change.',
		euclid: 'Column of vertex {v}, Euclid step on {cr} and {r}: {top} = {q} · {bot} + {rest}. {cr} ← {cr} − {q} · {r}, then swap {cr} and {r} (the sign flips). No inverse needed: now the pivot is {newTop} and the entry below it {rest}.',
		zero: 'No nonzero entry left in the column of vertex {v}: the matrix is singular, det = 0. The graph has no spanning tree (or the count is a multiple of the modulus).',
		result: 'Upper-triangular: det = {det} (mod {mod}) spanning trees.',
		resultEmpty: 'One vertex: the 0 × 0 matrix has determinant 1, the empty tree.',
	},
	vi: {
		start: 'Bắt đầu từ ma trận 0 cỡ n × n, mọi phần tử lấy mod {mod}. Mỗi cạnh u–v cộng 1 vào bậc của u và v, và cộng −1 vào ô (u, v) và (v, u).',
		edge: 'Cạnh {u}–{v}: L[{u}][{u}] và L[{v}][{v}] tăng 1; L[{u}][{v}] và L[{v}][{u}] giảm 1 (−1 được viết là {minus}). Mọi hàng của L có tổng bằng 0.',
		loop: 'Cạnh {u}–{v} là khuyên: nó không bao giờ nằm trong cây khung, và add_edge bỏ qua nó.',
		delete: 'Xóa hàng và cột của đỉnh 1. Theo Kirchhoff, định thức của ma trận {k} × {k} còn lại là số cây khung.',
		swap: 'Cột của đỉnh {v}: phần tử trên đường chéo bằng 0, nên đổi hàng {r1} với hàng {r2}. Một lần đổi hàng đổi dấu: det thành −det.',
		pivot: 'Phần tử trụ {pivot} trên đường chéo: det ← {before} · {pivot} = {det} (mod {mod}).',
		eliminate: '{r} ← {r} − {f} · {cr} (mod {mod}): {was} thành {now}, có số 0 dưới phần tử trụ. Định thức không đổi.',
		euclid: 'Cột của đỉnh {v}, một bước Euclid trên {cr} và {r}: {top} = {q} · {bot} + {rest}. {cr} ← {cr} − {q} · {r}, rồi đổi chỗ {cr} và {r} (đổi dấu). Không cần nghịch đảo: giờ phần tử trụ là {newTop} và phần tử bên dưới là {rest}.',
		zero: 'Cột của đỉnh {v} không còn phần tử khác 0: ma trận suy biến, det = 0. Đồ thị không có cây khung (hoặc số cây khung chia hết cho modulo).',
		result: 'Đã thành tam giác trên: det = {det} (mod {mod}) cây khung.',
		resultEmpty: 'Một đỉnh: ma trận 0 × 0 có định thức 1, chính là cây rỗng.',
	},
};

/** Cell marks of one state. */
export function cellMarks(s: KState): Record<string, Mark | undefined> {
	const out: Record<string, Mark | undefined> = {};
	const k = s.a.length;
	if (!s.reduced) return out;
	for (let c = 0; c < s.done; c++) out[`${c},${c}`] = 'done';
	if (s.kind === 'pivot') out[`${s.col},${s.col}`] = 'done';
	if (s.kind === 'zero') for (let r = s.col; r < k; r++) out[`${r},${s.col}`] = 'bad';
	if (s.kind === 'result') for (let c = 0; c < k; c++) out[`${c},${c}`] = 'done';
	return out;
}

/** Marks of the full Laplacian while it is being built: the four cells an edge touches. */
export function edgeCellMarks(s: KState, edges: Edge[]): Record<string, Mark | undefined> {
	if (s.reduced || s.kind !== 'edge' || s.edge < 0) return {};
	const [u, v] = edges[s.edge];
	if (u === v) return { [`${u - 1},${u - 1}`]: 'muted' };
	return { [`${u - 1},${u - 1}`]: 'active', [`${v - 1},${v - 1}`]: 'active', [`${u - 1},${v - 1}`]: 'active', [`${v - 1},${u - 1}`]: 'active' };
}

export function rowMarks(s: KState): Record<number, Mark | undefined> {
	if (s.kind === 'swap' || s.kind === 'euclid') return { [s.rows[0]]: 'active', [s.rows[1]]: 'active' };
	if (s.kind === 'eliminate') return { [s.rows[0]]: 'visited', [s.rows[1]]: 'active' };
	return {};
}

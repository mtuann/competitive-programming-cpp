/**
 * Figures and numbers of the PBDS / Order Statistics Tree page (EN and VI import the same functions).
 * Step figures are steps of osDemo picked by their message; figures.test.ts asserts every number the page prints.
 * Convention: ranks are 0-based (order_of_key(x) = keys < x, find_by_order(k) = key of rank k).
 */
import { collect } from '../kit/types';
import { osDemo, OS_EXAMPLE, type OsInput } from './os-tree';

const stepsOf = (input: OsInput) => collect(osDemo.run(input, 'en'));

function nth(input: OsInput, msg: string, k = 0): number {
	const s = stepsOf(input);
	let seen = 0;
	for (let i = 0; i < s.length; i += 1) if (s[i].msg === msg && seen++ === k) return i;
	throw new Error(`no step ${msg} #${k}`);
}

/** The worked example's figures (indices into the steps of OS_EXAMPLE). */
export function workedSteps() {
	return {
		overview: 0, // the tree with its sizes, nothing visited yet
		fboRight: nth(OS_EXAMPLE, 'fbo.right', 0), // at 41: L = 4 < k = 5, skip 5 keys, k = 0
		fboLeft: nth(OS_EXAMPLE, 'fbo.left', 0), // at 72: L = 2 > k = 0, go left
		fboHit: nth(OS_EXAMPLE, 'fbo.hit', 0), // at 50: L = 0 = k, answer 50
		ookRight: nth(OS_EXAMPLE, 'ook.right', 0), // at 41: 41 < 70, ord = 5
		ookLeft: nth(OS_EXAMPLE, 'ook.left', 0), // at 72: 70 < 72, go left
		ookDone: nth(OS_EXAMPLE, 'ook.done', 0), // ord = 7
		count: stepsOf(OS_EXAMPLE).length,
	};
}

/* ------------------------------------------------------------------ How Far It Scales */

/**
 * Bytes of one PBDS red-black node on 64-bit libstdc++: three pointers (left, right, parent), the key, the
 * colour bool, the order-statistics metadata (size_t), padded to 8. GCC 16 adds a size_t m_subtree_size.
 * keyBytes / keyAlign: 4/4 for int, 8/4 for pair<int, int>, 8/8 for long long.
 */
export function pbdsNodeBytes(keyBytes: number, keyAlign: number, gcc16 = false): number {
	const align = (x: number, a: number) => Math.ceil(x / a) * a;
	let off = 24 + (gcc16 ? 8 : 0);
	off = align(off, keyAlign) + keyBytes;
	off += 1; // m_red
	off = align(off, 8) + 8; // m_metadata (size_t)
	return align(off, 8);
}
/** std::set node in libstdc++: colour (int, padded) + 3 pointers = 32 bytes header, then the key, padded to 8. */
export const setNodeBytes = (keyBytes: number) => 32 + Math.ceil(keyBytes / 8) * 8;
/** glibc malloc chunk for a request: request + 8 rounded up to 16, at least 32. */
export const glibcChunk = (req: number) => Math.max(32, Math.ceil((req + 8) / 16) * 16);

/** ORDERSET at the limit: Q = 2e5 operations, so at most 2e5 keys alive. */
export function ordersetMemory() {
	const keys = 200000;
	const node = pbdsNodeBytes(4, 4);
	const chunk = glibcChunk(node);
	return { keys, node, node16: pbdsNodeBytes(4, 4, true), chunk, mb: (keys * chunk) / 1e6, setNode: setNodeBytes(4) };
}

/** Pair keys (value, id) for a multiset, at 2e5 and 1e6 keys. */
export function pairMemory() {
	const node = pbdsNodeBytes(8, 4);
	const chunk = glibcChunk(node);
	return { node, node16: pbdsNodeBytes(8, 4, true), chunk, mb2e5: (200000 * chunk) / 1e6, mb1e6: (1000000 * chunk) / 1e6 };
}

/**
 * Model counts at q operations: a sorted vector shifts about q^2/4 elements over q inserts (memmove, fast per
 * element); std::set + distance walks about size/2 nodes per rank query; the tree visits about log2(q) nodes per
 * operation (a red-black tree has height at most 2 log2(n + 1), the descents stop at that depth).
 */
export function scaleRows() {
	return [10000, 100000, 200000, 1000000].map((q) => ({ q, vectorMoves: (q * q) / 4, treeVisits: q * Math.ceil(Math.log2(q)) }));
}

/** Measured on the test machine (Apple M-series, g++-16 -O2), typed into the page: seconds. */
export const MEASURED = { orderset2e5: { vector: 0.74, setDistance: 36.1, pbds: 0.05 }, inserts1e6: { vector: 16.4, pbds: 0.45 } };

/** Josephus Problem II by ranks: the removal order and the 0-based ranks used (pos = (pos + k) % size). */
export function josephus(n: number, k: number) {
	const alive = Array.from({ length: n }, (_, i) => i + 1);
	const order: number[] = [];
	const ranks: number[] = [];
	let pos = 0;
	while (alive.length) {
		pos = (pos + k) % alive.length;
		ranks.push(pos);
		order.push(alive.splice(pos, 1)[0]);
	}
	return { order, ranks };
}

/** Salary Queries with (salary, employee) keys: count salaries in [a, b] = count_leq(b) - count_less(a). */
export function salaryExample() {
	const pay = [3, 7, 2, 2, 5]; // employees 1..5
	const count = (a: number, b: number) => pay.filter((p) => a <= p && p <= b).length;
	const before = count(2, 3);
	pay[2] = 6; // employee 3: erase (2, 3), insert (6, 3)
	const after = count(2, 5);
	return { before, after };
}

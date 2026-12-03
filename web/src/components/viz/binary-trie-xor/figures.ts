/**
 * Figures and numbers of the Binary Trie / XOR Queries page (EN and VI import the same functions).
 * Step figures are steps of btxDemo (it runs the template's lines) picked by their message; the overview is
 * the answer step of one query on the same set. figures.test.ts asserts every number the page prints.
 * Convention: bit 0 least significant, width B, node 0 = root, cnt = multiset count.
 */
import { collect } from '../kit/types';
import { btxDemo, EXAMPLE, type BtxInput } from './demo';

/** Overview: the set {5, 2, 6} in 3 bits and one query max_xor_value(3) = 6 (partner 5). */
export const OVERVIEW: BtxInput = { bits: 3, ops: EXAMPLE.ops.slice(0, 4) };

const stepsOf = (input: BtxInput) => collect(btxDemo.run(input, 'en'));

/** Index of the k-th (0-based) step with message `msg`. */
function nth(input: BtxInput, msg: string, k = 0): number {
	const s = stepsOf(input);
	let seen = 0;
	for (let i = 0; i < s.length; i += 1) if (s[i].msg === msg && seen++ === k) return i;
	throw new Error(`no step ${msg} #${k}`);
}

export const overviewStep = () => nth(OVERVIEW, 'answer');

/** The worked example's step figures (indices into the steps of EXAMPLE). */
export function workedSteps() {
	return {
		built: nth(EXAMPLE, 'inserted', 2), // after insert 5, 2, 6
		take2: nth(EXAMPLE, 'take', 0), // query 3, bit 2
		take1: nth(EXAMPLE, 'take', 1), // query 3, bit 1
		answer1: nth(EXAMPLE, 'answer', 0), // 6 = 3 ^ 5
		erased: nth(EXAMPLE, 'erased', 0), // erase 5: dead branch
		dead: nth(EXAMPLE, 'dead', 0), // query 3 again, bit 1: child 0 has cnt 0
		answer2: nth(EXAMPLE, 'answer', 1), // 5 = 3 ^ 6
		count: stepsOf(EXAMPLE).length,
	};
}

/* ------------------------------------------------------------------ How Far It Scales */

export const NODE_BYTES = 12; // array<int, 2> child + int cnt

/** Upper bound on nodes: the root plus at most `levels` new nodes per insert. */
export const nodeBound = (levels: number, inserts: number) => 1 + levels * inserts;

/**
 * Nodes when `count` distinct values are spread over the whole range below 2^valueBits, stored with `levels`
 * levels (levels ≥ valueBits; the extra top levels hold one node each): level d has at most min(2^(d - extra), count) nodes.
 */
export function nodesDistinct(levels: number, valueBits: number, count: number): number {
	const extra = levels - valueBits;
	let total = 1;
	for (let d = 1; d <= levels; d += 1) total += d <= extra ? 1 : Math.min(2 ** (d - extra), count);
	return total;
}

/** Vasiliy's Multiset: q = 2e5 operations plus the initial 0, MAX_BIT = 30 (31 levels), x < 2^30. */
export function vasiliyMemory() {
	const q = 200000;
	const inserts = q + 1;
	const bound = nodeBound(31, inserts);
	const distinct = nodesDistinct(31, 30, inserts);
	return { q, inserts, bound, boundBytes: bound * NODE_BYTES, distinct, distinctBytes: distinct * NODE_BYTES };
}

/** Maximum Xor Subarray: n = 2e5 prefixes plus pref[0], MAX_BIT = 29 (30 levels). */
export function subarrayMemory() {
	const n = 200000;
	const bound = nodeBound(30, n + 1);
	return { n, bound, boundBytes: bound * NODE_BYTES };
}

/** Operations: brute force (half inserts, then half queries scanning q/2 values) vs the trie (31 steps each). */
export const scaleRows = () =>
	[1000, 10000, 100000, 200000].map((q) => ({ q, brute: (q * q) / 4, trie: 31 * q, bruteOk: (q * q) / 4 <= 1e9, trieOk: 31 * q <= 1e9 }));

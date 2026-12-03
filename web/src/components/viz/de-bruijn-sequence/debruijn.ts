/**
 * De Bruijn sequence as in templates/graphs/de-bruijn-sequence-binary.cpp: Hierholzer's stack on the graph of
 * (n-1)-bit states, one step per iteration of the template's while loop (push along an unused edge, or pop and
 * record the bit of the edge that reached the popped entry), then the reverse and the n - 1 zeros in front.
 * Pure TypeScript; drawn by DBView.svelte; numbers asserted in figures.test.ts.
 */
import template from '../../../../../templates/graphs/de-bruijn-sequence-binary.cpp?raw';
import type { Mark } from '../kit/marks';
import { extractBlock, lineTable } from '../kit/stepper/code';
import type { Step } from '../kit/types';

export const CODE = extractBlock(template, 'string build_binary_de_bruijn(int n) {');
export const dbLines = lineTable(CODE, {
	init: 'vector<int> node_stack = {0};',
	push: 'node_stack.push_back(v);',
	pop: 'node_stack.pop_back();',
	record: 'if (bit != -1) cycle_bits.push_back(bit);',
	prefix: "string seq(n - 1, '0');",
});
const L = dbLines;

export const messages = {
	en: {
		start: 'n = {n}: {S} states of {k} bits and {E} edges, one per {n}-bit word. The stack holds the start state {s}, reached by no edge.',
		push: 'Top {u} still has an unused edge: append bit {b}, i.e. the word {w}. Use it and push {v}.',
		popEarly: 'Top {u} has no unused edge, but {left} edges are still unused: the walk closed a loop early. Pop {u} and record bit {b} of the edge {w} that reached it. The entries below will grow a detour.',
		pop: 'Top {u} has no unused edge: pop it and record bit {b} of the edge {w} that reached it. The bits come out in reverse order of the cycle.',
		popRoot: 'Only the start entry is left. It was reached by no edge (bit −1), so nothing is recorded; the stack is empty.',
		done: 'Reverse cycle_bits and put the {k} zeros of the start state in front: {seq}, length 2^n + n − 1 = {len}. Each of the {E} windows of length {n} appears exactly once.',
	},
	vi: {
		start: 'n = {n}: {S} trạng thái {k} bit và {E} cạnh, mỗi cạnh là một từ {n} bit. Ngăn xếp chứa trạng thái xuất phát {s}, không đến bằng cạnh nào.',
		push: 'Đỉnh trên cùng {u} còn cạnh chưa dùng: thêm bit {b}, tức là từ {w}. Dùng cạnh đó và đẩy {v}.',
		popEarly: 'Đỉnh trên cùng {u} hết cạnh chưa dùng, nhưng vẫn còn {left} cạnh chưa dùng: đường đi đã khép một vòng quá sớm. Lấy {u} ra và ghi bit {b} của cạnh {w} đã dẫn đến nó. Các phần tử bên dưới sẽ mọc thêm một nhánh vòng.',
		pop: 'Đỉnh trên cùng {u} hết cạnh chưa dùng: lấy ra và ghi bit {b} của cạnh {w} đã dẫn đến nó. Các bit ra theo thứ tự ngược của chu trình.',
		popRoot: 'Chỉ còn phần tử xuất phát. Nó không đến bằng cạnh nào (bit −1), nên không ghi gì; ngăn xếp rỗng.',
		done: 'Đảo ngược cycle_bits và đặt {k} số 0 của trạng thái xuất phát lên trước: {seq}, độ dài 2^n + n − 1 = {len}. Mỗi cửa sổ trong {E} cửa sổ độ dài {n} xuất hiện đúng một lần.',
	},
};

export interface DBEdge {
	u: number;
	v: number;
	bit: number;
	/** the n-bit word of this edge */
	word: string;
	mark?: Mark;
}

export interface DBState {
	n: number;
	/** number of states 2^(n-1) */
	S: number;
	edges: DBEdge[];
	nodeMarks: (Mark | undefined)[];
	/** unused out-edges per state */
	left: number[];
	stack: { u: number; bit: number }[];
	cycleBits: number[];
	/** the final string, only in the last step */
	seq?: string;
}

export const bits = (x: number, k: number) => (k === 0 ? 'ε' : x.toString(2).padStart(k, '0'));

/** Edge id of "append bit b to state u" = 2u + b. */
export function* dbSteps(n: number): Generator<Step<DBState>> {
	const k = n - 1;
	const S = 1 << k;
	const mask = S - 1;
	const edges: DBEdge[] = [];
	for (let u = 0; u < S; u += 1)
		for (let b = 0; b < 2; b += 1) edges.push({ u, v: ((u << 1) & mask) | b, bit: b, word: bits(u, k) + b });
	const status: ('free' | 'used' | 'cycle')[] = edges.map(() => 'free');
	const nextBit = Array(S).fill(0);
	const stack: { u: number; bit: number; edge: number }[] = [{ u: 0, bit: -1, edge: -1 }];
	const cycleBits: number[] = [];
	let used = 0;
	const snap = (activeEdge = -1, extra: Record<number, Mark> = {}, seq?: string): DBState => {
		const nodeMarks: (Mark | undefined)[] = Array(S).fill(undefined);
		for (let u = 0; u < S; u += 1) if (nextBit[u] === 2) nodeMarks[u] = 'done';
		for (const e of stack) nodeMarks[e.u] = 'candidate';
		if (stack.length) nodeMarks[stack[stack.length - 1].u] = 'active';
		for (const [u, m] of Object.entries(extra)) nodeMarks[Number(u)] = m;
		return {
			n,
			S,
			edges: edges.map((e, i) => ({
				...e,
				mark: i === activeEdge ? 'active' : status[i] === 'cycle' ? 'done' : status[i] === 'used' ? 'visited' : undefined,
			})),
			nodeMarks,
			left: nextBit.map((x) => 2 - x),
			stack: stack.map((e) => ({ u: e.u, bit: e.bit })),
			cycleBits: [...cycleBits],
			seq,
		};
	};
	yield { state: snap(), line: L.init, msg: 'start', args: { n, S, k, E: 2 * S, s: bits(0, k) } };
	while (stack.length) {
		const top = stack[stack.length - 1];
		const u = top.u;
		if (nextBit[u] < 2) {
			const b = nextBit[u]++;
			const v = ((u << 1) & mask) | b;
			const id = 2 * u + b;
			status[id] = 'used';
			used += 1;
			stack.push({ u: v, bit: b, edge: id });
			yield { state: snap(id), line: L.push, msg: 'push', vars: { u: bits(u, k), bit: b, v: bits(v, k) }, args: { u: bits(u, k), b, w: edges[id].word, v: bits(v, k) } };
		} else {
			stack.pop();
			if (top.bit === -1) {
				yield { state: snap(-1, { [u]: 'done' }), line: L.pop, msg: 'popRoot', vars: { u: bits(u, k) }, args: {} };
				continue;
			}
			cycleBits.push(top.bit);
			status[top.edge] = 'cycle';
			const left = 2 * S - used;
			yield {
				state: snap(top.edge, { [u]: 'done' }),
				line: L.record,
				msg: left > 0 ? 'popEarly' : 'pop',
				vars: { u: bits(u, k), bit: top.bit },
				args: { u: bits(u, k), b: top.bit, w: edges[top.edge].word, left },
			};
		}
	}
	const seq = '0'.repeat(k) + [...cycleBits].reverse().join('');
	yield { state: snap(-1, {}, seq), line: L.prefix, msg: 'done', args: { k, seq, len: seq.length, n, E: 2 * S } };
}

export const N_CHOICES = [2, 3, 4] as const;
export const EXAMPLE_N = 3;

/** Every window of length n of s, in order. */
export function windows(s: string, n: number): string[] {
	const out: string[] = [];
	for (let i = 0; i + n <= s.length; i += 1) out.push(s.slice(i, i + n));
	return out;
}

/** "Append 0 if the new window is new, else 1" from n zeros (prefer zero, no backtracking): the naive greedy. */
export function preferGreedy(n: number, first: 0 | 1): { s: string; stuck: boolean } {
	let s = '0'.repeat(n);
	const seen = new Set([s]);
	for (;;) {
		let moved = false;
		for (const b of first === 0 ? [0, 1] : [1, 0]) {
			const w = s.slice(s.length - n + 1) + b;
			if (n === 1 ? !seen.has(String(b)) : !seen.has(w)) {
				const ww = n === 1 ? String(b) : w;
				seen.add(ww);
				s += b;
				moved = true;
				break;
			}
		}
		if (!moved) return { s, stuck: seen.size < 1 << n };
	}
}

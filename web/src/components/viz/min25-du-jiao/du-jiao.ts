/**
 * Model and visualizer steps of Du's sieve (dp-table engine): DuSieve::get exactly as in
 * templates/math/du-jiao-prefix-phi-mu.cpp, on f = phi (phi * 1 = id) or f = mu (mu * 1 = e).
 * The table has one column per x in Q_n = { floor(n / i) } (ascending) and one row S(x).
 * Values up to the sieve limit K come from the sieve; every x > K is computed by the recursion
 *   S(x) = H(x) - sum over blocks [l, r] of (r - l + 1) * S(floor(x / l)),
 * memoized, in the order the recursion calls them. Exact integers (no modulus) for small n.
 */
import type { Messages, Step } from '../kit/types';
import type { Mark } from '../kit/marks';
import template from '../../../../../templates/math/du-jiao-prefix-phi-mu.cpp?raw';
import { extractBlock, lineFinder } from '../kit/stepper/code';
import type { DpTableState, DpRead } from '../engines/dp-table/dp-table';

export const DU_CODE = extractBlock(template, 'u64 get(long long x)');
export type Fn = 'phi' | 'mu';
/** Worked example: n = 30, K = sieve_limit(30) = 9, f = phi. */
export const EXAMPLE = { n: 30, K: 9, fn: 'phi' as Fn };
export const N_MAX = 64;

/** sieve_limit of the template: c = floor(cbrt(n)), K = clamp(c * c, 1, n). */
export function sieveLimit(n: number): number {
	let c = Math.floor(Math.cbrt(n));
	while ((c + 1) ** 3 <= n) c++;
	while (c > 0 && c ** 3 > n) c--;
	return Math.max(1, Math.min(n, c * c));
}
/** Q_n in ascending order. */
export function quotients(n: number): number[] {
	const out: number[] = [];
	for (let l = 1; l <= n; l = Math.floor(n / Math.floor(n / l)) + 1) out.push(Math.floor(n / l));
	return out.reverse();
}
/** Blocks [l, r] of d in [2, x] with equal q = floor(x / d). */
export function blocks(x: number): { l: number; r: number; q: number }[] {
	const out: { l: number; r: number; q: number }[] = [];
	for (let l = 2; l <= x; ) {
		const q = Math.floor(x / l);
		const r = Math.floor(x / q);
		out.push({ l, r, q });
		l = r + 1;
	}
	return out;
}
/** phi and mu by brute force (trial division): the sieve part and the tests. */
export function phi(x: number): number {
	let r = x;
	let m = x;
	for (let p = 2; p * p <= m; p++)
		if (m % p === 0) {
			while (m % p === 0) m /= p;
			r -= r / p;
		}
	if (m > 1) r -= r / m;
	return r;
}
export function mu(x: number): number {
	let m = x;
	let s = 1;
	for (let p = 2; p * p <= m; p++)
		if (m % p === 0) {
			m /= p;
			if (m % p === 0) return 0;
			s = -s;
		}
	if (m > 1) s = -s;
	return s;
}
export function prefix(fn: Fn, x: number): number {
	let s = 0;
	for (let i = 1; i <= x; i++) s += fn === 'phi' ? phi(i) : mu(i);
	return s;
}
/** H(x): prefix of h = id (phi) or of h = e (mu). */
export const H = (fn: Fn, x: number) => (fn === 'phi' ? (x * (x + 1)) / 2 : 1);

export interface Call {
	x: number;
	H: number;
	value: number;
	terms: { l: number; r: number; q: number; s: number; coef: number }[];
}
/** The recursion of DuSieve::get(n): calls in the order they finish. */
export function duCalls(n: number, K: number, fn: Fn): { value: number; calls: Call[] } {
	const memo = new Map<number, number>();
	const calls: Call[] = [];
	const get = (x: number): number => {
		if (x <= K) return prefix(fn, x);
		const m = memo.get(x);
		if (m !== undefined) return m;
		let res = H(fn, x);
		const terms: Call['terms'] = [];
		for (const b of blocks(x)) {
			const s = get(b.q);
			terms.push({ ...b, s, coef: b.r - b.l + 1 });
			res -= (b.r - b.l + 1) * s;
		}
		memo.set(x, res);
		calls.push({ x, H: H(fn, x), value: res, terms });
		return res;
	};
	return { value: get(n), calls };
}

export const messages: Messages = {
	en: {
		start: 'n = {n}, K = {K}: Q_n has {size} values. The sieve already gives {S}(x) for every x ≤ {K} (plain cells); the {big} values above K need the recursion.',
		enter: 'get({x}): {x} > K and not in the memo. Start from H({x}) = {H}, then subtract one term per block of d in [2, {x}].',
		block: 'Block d ∈ [{l}, {r}]: ⌊{x}/d⌋ = {q} for all {coef} of them. {S}({q}) = {s} from the sieve, so subtract {coef} · {s}: running value {res}.',
		blockMemo: 'Block d ∈ [{l}, {r}]: ⌊{x}/d⌋ = {q} for all {coef} of them. {S}({q}) = {s} from the memo, so subtract {coef} · {s}: running value {res}.',
		blockRec: 'Back from the call: {S}({q}) = {s}. Block d ∈ [{l}, {r}] has {coef} values with ⌊{x}/d⌋ = {q}: subtract {coef} · {s}, running value {res}.',
		done: 'All blocks of {x} done: {S}({x}) = {v}. It goes into the memo at index n / x = {id}.',
		answer: 'Answer: {S}({n}) = {v}. {calls} values were computed by the recursion, the rest came from the sieve.',
	},
	vi: {
		start: 'n = {n}, K = {K}: Q_n có {size} giá trị. Sàng đã cho sẵn {S}(x) với mọi x ≤ {K} (ô không tô màu); {big} giá trị lớn hơn K cần đệ quy.',
		enter: 'get({x}): {x} > K và chưa có trong bảng nhớ. Bắt đầu từ H({x}) = {H}, rồi trừ một số hạng cho mỗi khối d trong [2, {x}].',
		block: 'Khối d ∈ [{l}, {r}]: ⌊{x}/d⌋ = {q} với cả {coef} giá trị d. {S}({q}) = {s} lấy từ sàng, nên trừ {coef} · {s}: giá trị tạm {res}.',
		blockMemo: 'Khối d ∈ [{l}, {r}]: ⌊{x}/d⌋ = {q} với cả {coef} giá trị d. {S}({q}) = {s} lấy từ bảng nhớ, nên trừ {coef} · {s}: giá trị tạm {res}.',
		blockRec: 'Lời gọi con trả về {S}({q}) = {s}. Khối d ∈ [{l}, {r}] có {coef} giá trị với ⌊{x}/d⌋ = {q}: trừ {coef} · {s}, giá trị tạm {res}.',
		done: 'Xong mọi khối của {x}: {S}({x}) = {v}. Giá trị được ghi vào bảng nhớ ở chỉ số n / x = {id}.',
		answer: 'Đáp án: {S}({n}) = {v}. Có {calls} giá trị được tính bằng đệ quy, phần còn lại lấy từ sàng.',
	},
};

export function* duSteps(n: number, K: number, fn: Fn, code = DU_CODE): Generator<Step<DpTableState>> {
	const line = lineFinder(code);
	const L = {
		start: line('if (x <= K) return small[x];'),
		enter: line('u64 res = H(x);'),
		block: line('res = (res + mod -'),
		memo: line('if (known[id]) return big[id];'),
		done: line('return big[id] = res;'),
	};
	const S = fn === 'phi' ? 'Φ' : 'M';
	const qs = quotients(n);
	const col = new Map(qs.map((x, i) => [x, i]));
	const cells: (number | null)[] = qs.map((x) => (x <= K ? prefix(fn, x) : null));
	const finished = new Set<number>();
	const stack: number[] = [];
	const snap = (active: number | null, reads: DpRead[] = [], extra: Record<string, Mark> = {}): DpTableState => {
		const marks: Record<string, Mark> = {};
		for (const x of finished) marks[`0,${col.get(x)}`] = 'done';
		for (const x of stack) if (x !== active) marks[`0,${col.get(x)}`] = 'candidate';
		Object.assign(marks, extra);
		return {
			cells: [[...cells]],
			rowHeaders: [`${S}(x)`],
			colHeaders: qs.map(String),
			corner: 'x',
			active: active === null ? null : [0, col.get(active)!],
			reads,
			marks,
		};
	};
	const big = qs.filter((x) => x > K).length;
	yield { state: snap(null), line: L.start, msg: 'start', vars: { n, K }, args: { size: qs.length, big, S } };

	const memo = new Map<number, number>();
	function* get(x: number): Generator<Step<DpTableState>, number> {
		if (x <= K) return prefix(fn, x);
		const m = memo.get(x);
		if (m !== undefined) return m;
		stack.push(x);
		const c = col.get(x)!;
		let res = H(fn, x);
		cells[c] = res;
		yield { state: snap(x), line: L.enter, msg: 'enter', vars: { x, res }, args: { H: res } };
		for (const b of blocks(x)) {
			const fresh = b.q > K && !memo.has(b.q);
			const s: number = yield* get(b.q);
			const coef = b.r - b.l + 1;
			res -= coef * s;
			cells[c] = res;
			const msg = b.q <= K ? 'block' : fresh ? 'blockRec' : 'blockMemo';
			yield {
				state: snap(x, [{ at: [0, col.get(b.q)!], label: `×${coef}` }]),
				line: L.block,
				msg,
				vars: { x, l: b.l, r: b.r, q: b.q, res },
				args: { coef, s, S },
			};
		}
		memo.set(x, res);
		stack.pop();
		finished.add(x);
		yield { state: snap(null, [], { [`0,${c}`]: 'done' }), line: L.done, msg: 'done', vars: { x }, args: { v: res, id: Math.floor(n / x), S } };
		return res;
	}
	const v: number = yield* get(n);
	yield {
		state: { ...snap(null), path: [[0, col.get(n)!]] },
		line: L.done,
		msg: 'answer',
		vars: { n },
		args: { v, calls: finished.size, S },
	};
}

/** Visualizer input "n [K] [phi|mu]": 1 <= n <= N_MAX, 1 <= K <= n (default sieve_limit(n)). */
export function parseInput(s: string): { n: number; K: number; fn: Fn } | null {
	const t = s.trim().split(/[\s,]+/).filter((w) => w.length > 0);
	if (t.length < 1 || t.length > 3) return null;
	let fn: Fn = 'phi';
	const nums: number[] = [];
	for (const w of t) {
		if (w === 'phi' || w === 'mu') fn = w;
		else if (/^\d+$/.test(w)) nums.push(Number(w));
		else return null;
	}
	if (nums.length < 1 || nums.length > 2) return null;
	const n = nums[0];
	if (n < 1 || n > N_MAX) return null;
	const K = nums.length === 2 ? nums[1] : sieveLimit(n);
	if (K < 1 || K > n) return null;
	return { n, K, fn };
}

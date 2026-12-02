/**
 * Demo generators for the recursion-tree engine: Fibonacci with and without memo, subset sum with pruning,
 * merge sort split/merge. Each is a recursive generator that mirrors the C++ shown in the code panel.
 */
import type { Messages, Step } from '../../kit/types';
import { lineFinder } from '../../kit/stepper/code';
import { CallTree, type RecursionTreeState } from './recursion-tree';

type Gen<R> = Generator<Step<RecursionTreeState>, R>;

/* ------------------------------------------------------------------ Fibonacci */

export const FIB_CODE = `long long fib(int n) {
    if (n <= 1) return n;                  // base case
    return fib(n - 1) + fib(n - 2);
}`;

export const FIB_MEMO_CODE = `long long fib(int n) {                     // memo[] starts as -1
    if (n <= 1) return n;                  // base case
    if (memo[n] != -1) return memo[n];     // seen before: reuse it
    return memo[n] = fib(n - 1) + fib(n - 2);
}`;

export const fibMessages: Messages = {
	en: {
		'fib.enter': 'Call fib({n}): not a base case, so it first calls fib({a}).',
		'fib.base': 'fib({n}) is a base case: it returns {v} at once.',
		'fib.memo': 'fib({n}) was computed before: memo[{n}] = {v} is reused, no new calls.',
		'fib.ret': 'Both calls are back: fib({n}) = {a} + {b} = {v}. Its frame leaves the stack.',
		'fib.retMemo': 'Both calls are back: fib({n}) = {a} + {b} = {v}, stored in memo[{n}].',
		'fib.done': 'Done: fib({n}) = {v} after {calls} calls.',
	},
	vi: {
		'fib.enter': 'Gọi fib({n}): chưa phải trường hợp cơ sở nên trước hết nó gọi fib({a}).',
		'fib.base': 'fib({n}) là trường hợp cơ sở: trả về {v} ngay.',
		'fib.memo': 'fib({n}) đã được tính rồi: dùng lại memo[{n}] = {v}, không gọi thêm.',
		'fib.ret': 'Hai lời gọi con đã xong: fib({n}) = {a} + {b} = {v}. Khung của nó rời ngăn xếp.',
		'fib.retMemo': 'Hai lời gọi con đã xong: fib({n}) = {a} + {b} = {v}, lưu vào memo[{n}].',
		'fib.done': 'Xong: fib({n}) = {v} sau {calls} lời gọi.',
	},
};

export function* fib(n: number, useMemo: boolean, code = useMemo ? FIB_MEMO_CODE : FIB_CODE): Generator<Step<RecursionTreeState>> {
	const line = lineFinder(code);
	const t = new CallTree();
	const memo: (number | null)[] = Array(n + 1).fill(null);
	if (useMemo) t.memo = { keys: memo.map((_, k) => k), values: memo };
	let calls = 0;
	const vars = (k: number) => ({ n: k, depth: t.stack.length, calls });
	const touch = (write: number | null, hit: number | null) => {
		if (t.memo) t.memo = { ...t.memo, values: [...memo], write, hit };
	};

	function* go(k: number): Gen<number> {
		calls++;
		t.enter(`fib(${k})`);
		touch(null, null);
		if (k <= 1) {
			t.ret(k);
			yield { state: t.snapshot(), line: line('if (n <= 1)'), msg: 'fib.base', vars: vars(k), args: { v: k } };
			return k;
		}
		if (useMemo && memo[k] !== null) {
			const v = memo[k]!;
			t.memoHit(v);
			touch(null, k);
			yield { state: t.snapshot(), line: line('if (memo[n] != -1)'), msg: 'fib.memo', vars: vars(k), args: { v } };
			return v;
		}
		yield { state: t.snapshot(), line: line('long long fib(int n)'), msg: 'fib.enter', vars: vars(k), args: { a: k - 1 } };
		const a = yield* go(k - 1);
		const b = yield* go(k - 2);
		const v = a + b;
		memo[k] = v;
		t.ret(v);
		touch(useMemo ? k : null, null);
		yield {
			state: t.snapshot(),
			line: line('fib(n - 1) + fib(n - 2)'),
			msg: useMemo ? 'fib.retMemo' : 'fib.ret',
			vars: vars(k),
			args: { a, b, v },
		};
		return v;
	}
	const v = yield* go(n);
	touch(null, null);
	yield { state: t.snapshot(), line: line('long long fib(int n)'), msg: 'fib.done', vars: { calls }, args: { n, v, calls } };
}

/* ------------------------------------------------------------------ subset sum with pruning */

export const SUBSET_CODE = `void go(int i, int sum) {          // decide items i..n-1
    if (sum > K) return;              // prune: already too heavy
    if (i == n) {                     // every item decided
        if (sum == K) print(chosen);
        return;
    }
    chosen.push_back(w[i]);
    go(i + 1, sum + w[i]);            // take w[i]
    chosen.pop_back();                // undo before the other branch
    go(i + 1, sum);                   // skip w[i]
}`;

export const SUBSET_EXAMPLE = { w: [3, 1, 4, 2], K: 5 };

export const subsetMessages: Messages = {
	en: {
		'sub.enter': 'go({i}, {sum}): chosen so far {picks}. Next decide item {i} (w = {wi}): take it first.',
		'sub.prune': 'go({i}, {sum}): the sum {sum} > K = {K} already; no completion can fix that, so this branch is cut.',
		'sub.found': 'All items decided and the sum is exactly {K}: print {picks}.',
		'sub.leaf': 'All items decided, but the sum is {sum} ≠ {K}: nothing to print, go back.',
		'sub.back': 'Both branches of go({i}, {sum}) are explored; return to the caller.',
		'sub.done': 'Search finished: {found} subset(s) with sum {K}, {calls} calls, {pruned} pruned.',
	},
	vi: {
		'sub.enter': 'go({i}, {sum}): đã chọn {picks}. Tiếp theo quyết định món {i} (w = {wi}): thử lấy trước.',
		'sub.prune': 'go({i}, {sum}): tổng {sum} > K = {K} rồi; chọn thêm cũng không sửa được, nên cắt nhánh này.',
		'sub.found': 'Đã quyết định hết các món và tổng đúng bằng {K}: in ra {picks}.',
		'sub.leaf': 'Đã quyết định hết các món nhưng tổng là {sum} ≠ {K}: không in gì, quay lui.',
		'sub.back': 'Đã duyệt cả hai nhánh của go({i}, {sum}); trả về nơi gọi.',
		'sub.done': 'Tìm xong: {found} tập con có tổng {K}, {calls} lời gọi, {pruned} nhánh bị cắt.',
	},
};

export function* subsetSum(w: number[], K: number, code = SUBSET_CODE): Generator<Step<RecursionTreeState>> {
	const line = lineFinder(code);
	const t = new CallTree();
	const n = w.length;
	const chosen: number[] = [];
	const found: string[] = [];
	let calls = 0;
	let pruned = 0;
	const picks = () => (chosen.length ? `{${chosen.join(', ')}}` : '∅');
	const sub = () => (chosen.length ? chosen.join('+') : '∅');
	const note = () => {
		t.note = found.length ? `✓ ${found.join('  ')}` : undefined;
	};

	function* go(i: number, sum: number): Gen<void> {
		calls++;
		t.enter(String(sum), { sub: sub(), frame: `go(${i}, ${sum})` });
		const vars = { i, sum, chosen: picks(), depth: t.stack.length };
		if (sum > K) {
			pruned++;
			t.prune(`${sub()} ✗`);
			yield { state: t.snapshot(), line: line('if (sum > K) return;'), msg: 'sub.prune', vars, args: { K } };
			return;
		}
		if (i === n) {
			const ok = sum === K;
			if (ok) found.push(picks());
			note();
			t.ret(undefined, { mark: ok ? 'done' : null, sub: ok ? `${sub()} ✓` : sub() });
			yield { state: t.snapshot(), line: line(ok ? 'print(chosen)' : 'if (i == n)'), msg: ok ? 'sub.found' : 'sub.leaf', vars, args: { K, picks: picks() } };
			return;
		}
		yield { state: t.snapshot(), line: line('go(i + 1, sum + w[i]);'), msg: 'sub.enter', vars, args: { picks: picks(), wi: w[i] } };
		chosen.push(w[i]);
		yield* go(i + 1, sum + w[i]);
		chosen.pop();
		yield* go(i + 1, sum);
		t.ret(undefined, { mark: null });
		yield { state: t.snapshot(), line: line('go(i + 1, sum);'), msg: 'sub.back', vars, args: {} };
	}
	yield* go(0, 0);
	yield {
		state: t.snapshot(),
		line: line('void go('),
		msg: 'sub.done',
		vars: { found: found.length, calls, pruned },
		args: { found: found.length, K, calls, pruned },
	};
}

/** Brute force for tests: subsets (as sorted index lists) of w with sum K. */
export function subsetsWithSum(w: number[], K: number): number {
	let c = 0;
	for (let mask = 0; mask < 1 << w.length; mask++) {
		let s = 0;
		for (let i = 0; i < w.length; i++) if ((mask >> i) & 1) s += w[i];
		if (s === K) c++;
	}
	return c;
}

/* ------------------------------------------------------------------ merge sort */

export const MERGE_CODE = `void sort(int l, int r) {          // sorts a[l..r)
    if (r - l <= 1) return;           // one element: already sorted
    int m = (l + r) / 2;
    sort(l, m);                       // left half
    sort(m, r);                       // right half
    merge(l, m, r);                   // two sorted halves -> one
}`;

export const MERGE_EXAMPLE = [5, 2, 4, 1, 6, 3];

export const mergeMessages: Messages = {
	en: {
		'ms.split': 'sort({l}, {r}) on [{seg}]: split at m = {m} and sort the left half first.',
		'ms.leaf': 'sort({l}, {r}) holds one element ({seg}): already sorted, return.',
		'ms.merge': 'Both halves of [{l}, {r}) are sorted; merge them into [{seg}].',
		'ms.done': 'The whole array is sorted: [{seg}].',
	},
	vi: {
		'ms.split': 'sort({l}, {r}) trên [{seg}]: chia tại m = {m} và sắp nửa trái trước.',
		'ms.leaf': 'sort({l}, {r}) chỉ có một phần tử ({seg}): đã sắp xếp, trả về.',
		'ms.merge': 'Hai nửa của [{l}, {r}) đã được sắp; trộn chúng thành [{seg}].',
		'ms.done': 'Cả mảng đã được sắp xếp: [{seg}].',
	},
};

export function* mergeSort(input: number[], code = MERGE_CODE): Generator<Step<RecursionTreeState>> {
	const line = lineFinder(code);
	const a = [...input];
	const t = new CallTree();
	const compact = input.every((v) => v >= 0 && v <= 9);
	const show = (l: number, r: number) => a.slice(l, r).join(compact ? '' : ' ');
	const seg = (l: number, r: number) => a.slice(l, r).join(', ');
	const note = () => {
		t.note = `a = ${a.join(' ')}`;
	};
	note();

	function* go(l: number, r: number): Gen<void> {
		t.enter(show(l, r), { sub: `[${l},${r})`, frame: `sort(${l}, ${r})` });
		const vars = { l, r, depth: t.stack.length };
		if (r - l <= 1) {
			t.ret(undefined, { sub: `[${l},${r})` });
			yield { state: t.snapshot(), line: line('if (r - l <= 1)'), msg: 'ms.leaf', vars, args: { seg: seg(l, r) } };
			return;
		}
		const m = (l + r) >> 1;
		yield { state: t.snapshot(), line: line('int m = (l + r) / 2;'), msg: 'ms.split', vars: { ...vars, m }, args: { seg: seg(l, r) } };
		yield* go(l, m);
		yield* go(m, r);
		const merged = a.slice(l, r).sort((x, y) => x - y);
		for (let k = l; k < r; k++) a[k] = merged[k - l];
		note();
		t.ret(undefined, { label: show(l, r), sub: `[${l},${r})` });
		yield { state: t.snapshot(), line: line('merge(l, m, r);'), msg: 'ms.merge', vars: { ...vars, m }, args: { seg: seg(l, r) } };
	}
	yield* go(0, a.length);
	yield { state: t.snapshot(), line: line('void sort('), msg: 'ms.done', vars: { n: a.length }, args: { seg: seg(0, a.length) } };
}

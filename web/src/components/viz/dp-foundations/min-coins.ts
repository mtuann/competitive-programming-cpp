/**
 * DP Foundations: the model behind every figure and visualizer of the page. Two generators mirror
 * templates/dp/min-coins.cpp line by line:
 *   - coinTable: the bottom-up `min_coins_table` on the dp-table engine (one step per total x);
 *   - coinTree: the top-down `best(x)` on the recursion-tree engine, with or without the memo line
 *     (without it, it is the naive recursion: the brute force of the page).
 * Plus the plain numbers the text prints (call counts, greedy, the "each coin once" counterexample).
 */
import template from '../../../../../templates/dp/min-coins.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineFinder } from '../kit/stepper/code';
import { copyTable, type Cell, type DpRead, type DpTableState } from '../engines/dp-table/dp-table';
import { CallTree, type RecursionTreeState } from '../engines/recursion-tree/recursion-tree';

export const INF = Number.POSITIVE_INFINITY;
export const EXAMPLE = { coins: [1, 3, 4], X: 6 };
/** CSES 1634 sample. */
export const SAMPLE = { coins: [1, 5, 7], X: 11, answer: 3 };

/* ------------------------------------------------------------------ plain model */

/** dp[x] = fewest coins with total exactly x (INF if impossible), coins unlimited. */
export function minCoinsTable(coins: number[], X: number): number[] {
	const dp = Array<number>(X + 1).fill(INF);
	dp[0] = 0;
	for (let x = 1; x <= X; x++) for (const c of coins) if (c <= x && dp[x - c] !== INF) dp[x] = Math.min(dp[x], dp[x - c] + 1);
	return dp;
}

/** Fewest coins by trying every count of every coin value (the kit's brute force). */
export function minCoinsBrute(coins: number[], x: number, k = 0): number {
	if (x === 0) return 0;
	if (k === coins.length) return INF;
	let best = INF;
	for (let cnt = 0; cnt * coins[k] <= x; cnt++) best = Math.min(best, cnt + minCoinsBrute(coins, x - cnt * coins[k], k + 1));
	return best;
}

/** Greedy: always take the largest coin that still fits. Returns the coins taken, or null if it gets stuck. */
export function greedyCoins(coins: number[], X: number): number[] | null {
	const cs = [...coins].sort((a, b) => b - a);
	const out: number[] = [];
	let x = X;
	while (x > 0) {
		const c = cs.find((v) => v <= x);
		if (c === undefined) return null;
		out.push(c);
		x -= c;
	}
	return out;
}

/** Number of calls of the naive recursion best(x) (no memo): 1 + sum of calls(x - c) over c <= x. */
export function naiveCalls(coins: number[], X: number): bigint {
	const calls: bigint[] = [];
	for (let x = 0; x <= X; x++) {
		let s = 1n;
		if (x > 0) for (const c of coins) if (c <= x) s += calls[x - c];
		calls.push(s);
	}
	return calls[X];
}

/** Number of calls of the memoized best(X): the first call of every x > 0 loops over its coins. */
export function memoCalls(coins: number[], X: number): number {
	// Every reachable x > 0 is entered once with a full loop; each loop iteration is one more call.
	const seen = new Set<number>();
	let calls = 0;
	const go = (x: number) => {
		calls++;
		if (x === 0 || seen.has(x)) return;
		seen.add(x);
		for (const c of coins) if (c <= x) go(x - c);
	};
	go(X);
	return calls;
}

/** Fewest coins when every coin may be used at most once (subsets): the true answer of the counterexample. */
export function minCoinsOnce(coins: number[], X: number): number[] {
	const best = Array<number>(X + 1).fill(INF);
	for (let mask = 0; mask < 1 << coins.length; mask++) {
		let s = 0;
		let k = 0;
		for (let i = 0; i < coins.length; i++) if ((mask >> i) & 1) (s += coins[i]), k++;
		if (s <= X) best[s] = Math.min(best[s], k);
	}
	return best;
}

export const show = (v: number) => (v === INF ? '∞' : v);

/* ------------------------------------------------------------------ code panels */

export const TABLE_CODE = extractBlock(template, 'vector<int> min_coins_table');
export const MEMO_CODE = extractBlock(template, 'int best(int x)');
/** The same function without the memo: the naive recursion (the two memo lines are removed). */
export const NAIVE_CODE = MEMO_CODE.split('\n')
	.filter((l) => !l.includes('memo[x] != -1'))
	.map((l) => (l.includes('return memo[x] = res;') ? l.replace('return memo[x] = res;', 'return res;                // naive: no memo') : l))
	.join('\n');

/* ------------------------------------------------------------------ bottom-up table (dp-table engine) */

export const tableMessages: Messages = {
	en: {
		'tb.init': 'dp[0] = 0: zero coins pay the total 0. Every other cell starts at INF (∞) and is still waiting (gray).',
		'tb.cell': 'dp[{x}] = min({terms}) = {val}: the best last coin is {best}.{skipped}',
		'tb.none': 'dp[{x}]: {why} dp[{x}] stays ∞.{skipped}',
		'tb.answer': 'All totals up to {X} are final. The answer is dp[{X}] = {val}.{greedy}',
		'tb.impossible': 'All totals up to {X} are final. dp[{X}] = ∞: the total {X} cannot be paid, so the program prints -1.',
		skipped: ' (Coin {list} > {x} is skipped.)',
		skippedMany: ' (Coins {list} > {x} are skipped.)',
		noneFit: 'every coin is larger than {x}, so',
		noneReach: 'every dp[x − c] it can read is ∞, so',
		greedy: ' Greedy (largest coin first) pays {g}: {gc} coins.',
		greedyStuck: ' Greedy (largest coin first) gets stuck.',
	},
	vi: {
		'tb.init': 'dp[0] = 0: không cần đồng nào để trả tổng 0. Mọi ô khác bắt đầu bằng INF (∞) và đang chờ (màu xám).',
		'tb.cell': 'dp[{x}] = min({terms}) = {val}: đồng cuối tốt nhất là {best}.{skipped}',
		'tb.none': 'dp[{x}]: {why} dp[{x}] vẫn là ∞.{skipped}',
		'tb.answer': 'Mọi tổng tới {X} đã chốt. Đáp án là dp[{X}] = {val}.{greedy}',
		'tb.impossible': 'Mọi tổng tới {X} đã chốt. dp[{X}] = ∞: không trả được tổng {X}, nên chương trình in -1.',
		skipped: ' (Đồng {list} > {x} bị bỏ qua.)',
		skippedMany: ' (Các đồng {list} > {x} bị bỏ qua.)',
		noneFit: 'mọi đồng xu đều lớn hơn {x}, nên',
		noneReach: 'mọi ô dp[x − c] đọc được đều là ∞, nên',
		greedy: ' Tham lam (lấy đồng lớn nhất trước) trả {g}: {gc} đồng.',
		greedyStuck: ' Tham lam (lấy đồng lớn nhất trước) bị kẹt.',
	},
};

const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? `{${k}}`));

/** One step per total x (plus init and answer): ~X + 2 steps. The final state marks the answer cell. */
export function* coinTable(coins: number[], X: number, lang: Lang = 'en', code = TABLE_CODE): Generator<Step<DpTableState>> {
	const line = lineFinder(code);
	const m = tableMessages[lang];
	const dp = Array<number>(X + 1).fill(INF);
	const cells: (string | number | null)[][] = [dp.map(show)];
	const base = { colHeaders: Array.from({ length: X + 1 }, (_, x) => x), rowHeaders: ['dp'], corner: 'x' };
	const waiting = (from: number): Cell[] => Array.from({ length: Math.max(0, X + 1 - from) }, (_, k) => [0, from + k] as Cell);
	const snap = (extra: Partial<DpTableState> = {}): DpTableState => ({ ...base, cells: copyTable(cells), ...extra });
	dp[0] = 0;
	cells[0][0] = 0;
	yield { state: snap({ active: [0, 0], muted: waiting(1) }), line: line('dp[0] = 0;'), msg: 'tb.init', vars: { x: 0, 'dp[0]': 0 } };

	for (let x = 1; x <= X; x++) {
		const fit = coins.filter((c) => c <= x);
		const big = coins.filter((c) => c > x);
		let best = 0;
		for (const c of fit) {
			if (dp[x - c] === INF) continue;
			if (dp[x - c] + 1 < dp[x]) {
				dp[x] = dp[x - c] + 1;
				best = c;
			}
		}
		cells[0][x] = show(dp[x]);
		const seen = new Set<number>();
		const reads: DpRead[] = [];
		for (const c of fit) {
			if (seen.has(c)) continue; // repeated coin values read the same cell
			seen.add(c);
			reads.push({ at: [0, x - c], label: `c=${c}`, chosen: c === best, mark: dp[x - c] === INF ? 'bad' : undefined });
		}
		const terms = [...seen].map((c) => (dp[x - c] === INF ? `∞` : `${dp[x - c]}+1`)).join(', ');
		const bigU = [...new Set(big)];
		const skipped = bigU.length ? fill(bigU.length === 1 ? m.skipped : m.skippedMany, { list: bigU.join(', '), x }) : '';
		const ok = dp[x] !== INF;
		yield {
			state: snap({ active: [0, x], reads, muted: waiting(x + 1) }),
			line: line('if (c <= x && dp[x - c] != INF)'),
			msg: ok ? 'tb.cell' : 'tb.none',
			vars: { x, 'dp[x]': show(dp[x]) },
			args: { terms, val: show(dp[x]), best, skipped, why: fill(fit.length ? m.noneReach : m.noneFit, { x }) },
		};
	}
	if (dp[X] === INF) {
		yield { state: snap({ bad: [[0, X]] }), line: line('return dp;'), msg: 'tb.impossible', vars: { 'dp[X]': '∞' }, args: { X } };
		return;
	}
	const g = greedyCoins(coins, X);
	const greedy = g ? fill(m.greedy, { g: g.join(' + '), gc: g.length }) : m.greedyStuck;
	yield { state: snap({ path: [[0, X]] }), line: line('return dp;'), msg: 'tb.answer', vars: { 'dp[X]': dp[X] }, args: { X, val: dp[X], greedy } };
}

/* ------------------------------------------------------------------ top-down recursion (recursion-tree engine) */

export const treeMessages: Messages = {
	en: {
		'rt.enter': 'Call best({x}): not a base case and not in the memo yet, so it tries every coin. First the coin {c}: call best({next}).',
		'rt.enterNaive': 'Call best({x}): not a base case, so it tries every coin. First the coin {c}: call best({next}).',
		'rt.base': 'best(0) is the base case: zero coins, it returns 0 at once.',
		'rt.memo': 'best({x}) was computed before: memo[{x}] = {v} is reused, no new calls.',
		'rt.ret': 'best({x}) has tried every coin: min({terms}) = {v}. It returns {v}.',
		'rt.retMemo': 'best({x}) has tried every coin: min({terms}) = {v}, stored in memo[{x}] and returned.',
		'rt.done': 'Done: best({X}) = {v} after {calls} calls.',
		'rt.doneNaive': 'Done: best({X}) = {v} after {calls} calls. The {rep} purple calls repeat a subproblem s ≥ 1 that was already solved: with the memo they would return at once.',
	},
	vi: {
		'rt.enter': 'Gọi best({x}): không phải trường hợp cơ sở và chưa có trong memo, nên nó thử mọi đồng xu. Trước hết đồng {c}: gọi best({next}).',
		'rt.enterNaive': 'Gọi best({x}): không phải trường hợp cơ sở, nên nó thử mọi đồng xu. Trước hết đồng {c}: gọi best({next}).',
		'rt.base': 'best(0) là trường hợp cơ sở: không cần đồng nào, trả về 0 ngay.',
		'rt.memo': 'best({x}) đã được tính rồi: dùng lại memo[{x}] = {v}, không gọi thêm.',
		'rt.ret': 'best({x}) đã thử mọi đồng xu: min({terms}) = {v}. Nó trả về {v}.',
		'rt.retMemo': 'best({x}) đã thử mọi đồng xu: min({terms}) = {v}, lưu vào memo[{x}] rồi trả về.',
		'rt.done': 'Xong: best({X}) = {v} sau {calls} lời gọi.',
		'rt.doneNaive': 'Xong: best({X}) = {v} sau {calls} lời gọi. {rep} lời gọi màu tím lặp lại một bài toán con s ≥ 1 đã giải: có memo thì chúng trả về ngay.',
	},
};

/** Legend of the tree; `still` = a finished static figure (only "returned" and purple are drawn). */
export const treeLegend = (lang: Lang, memo: boolean, still = false): { mark: Mark; label: string }[] => {
	const t = {
		en: { active: 'running call', visited: 'waiting on the call stack', done: 'returned (value below)', candidate: memo ? 'answered from the memo' : 'repeats a solved subproblem' },
		vi: { active: 'lời gọi đang chạy', visited: 'đang chờ trên ngăn xếp lời gọi', done: 'đã trả về (giá trị bên dưới)', candidate: memo ? 'lấy từ bảng nhớ (memo)' : 'lặp lại bài toán con đã giải' },
	}[lang];
	return ((still ? ['done', 'candidate'] : ['active', 'visited', 'done', 'candidate']) as Mark[]).map((mark) => ({ mark, label: t[mark as keyof typeof t] }));
};

/** best(X) call by call; with memo = false the last step marks every repeated call purple. */
export function* coinTree(coins: number[], X: number, memo: boolean, code = memo ? MEMO_CODE : NAIVE_CODE): Generator<Step<RecursionTreeState>> {
	const line = lineFinder(code);
	const t = new CallTree();
	// memo[0] is never written (the base case returns first), so the strip shows memo[1..X].
	const table: (number | null)[] = Array(X + 1).fill(null);
	const strip = () => table.slice(1).map((v) => (v === null ? null : show(v)));
	if (memo) t.memo = { keys: table.slice(1).map((_, k) => k + 1), values: strip() };
	let calls = 0;
	const touch = (write: number | null, hit: number | null) => {
		if (t.memo) t.memo = { ...t.memo, values: strip(), write: write === null ? null : write - 1, hit: hit === null ? null : hit - 1 };
	};
	const vars = (x: number) => ({ x, depth: t.stack.length, calls });

	function* go(x: number): Generator<Step<RecursionTreeState>, number> {
		calls++;
		t.enter(String(x), { frame: `best(${x})` });
		touch(null, null);
		if (x === 0) {
			t.ret(0);
			yield { state: t.snapshot(), line: line('if (x == 0) return 0;'), msg: 'rt.base', vars: vars(x) };
			return 0;
		}
		if (memo && table[x] !== null) {
			const v = table[x]!;
			t.memoHit(show(v));
			touch(null, x);
			yield { state: t.snapshot(), line: line('if (memo[x] != -1)'), msg: 'rt.memo', vars: vars(x), args: { v: show(v) } };
			return v;
		}
		const fit = coins.filter((c) => c <= x);
		yield {
			state: t.snapshot(),
			line: line('int best(int x)'),
			msg: memo ? 'rt.enter' : 'rt.enterNaive',
			vars: vars(x),
			args: { c: fit[0], next: x - fit[0] },
		};
		let res = INF;
		const terms: string[] = [];
		for (const c of fit) {
			const sub = yield* go(x - c);
			terms.push(sub === INF ? '∞' : `${sub}+1`);
			res = Math.min(res, sub + 1);
		}
		table[x] = res;
		t.ret(show(res));
		touch(memo ? x : null, null);
		yield {
			state: t.snapshot(),
			line: line(memo ? 'return memo[x] = res;' : 'return res;'),
			msg: memo ? 'rt.retMemo' : 'rt.ret',
			vars: vars(x),
			args: { terms: terms.join(', '), v: show(res) },
		};
		return res;
	}
	const v = yield* go(X);
	touch(null, null);
	if (memo) {
		yield { state: t.snapshot(), line: line('int best(int x)'), msg: 'rt.done', vars: { calls }, args: { X, v: show(v), calls } };
		return;
	}
	// Mark every call whose subproblem x > 0 already returned earlier in the call order (DFS order = id order).
	const s = t.snapshot();
	const solved = new Set<string>();
	let rep = 0;
	for (const n of s.nodes) {
		if (n.label !== '0' && solved.has(n.label)) {
			n.mark = 'candidate';
			rep++;
		}
		solved.add(n.label);
	}
	yield { state: s, line: line('int best(int x)'), msg: 'rt.doneNaive', vars: { calls }, args: { X, v: show(v), calls, rep } };
}

/** Number of nodes the naive tree would draw: used by the visualizer to refuse unreadable inputs. */
export const naiveTreeSize = (coins: number[], X: number) => Number(naiveCalls(coins, X));

/* ------------------------------------------------------------------ input parsing for the visualizers */

export interface CoinInput {
	coins: number[];
	X: number;
}

/** "1 3 4" and "6" -> input, or null. Coins 1..9 (at most 4 distinct values), X in 0..maxX. */
export function parseCoins(rawCoins: string, rawX: string, maxX: number): CoinInput | null {
	const parts = rawCoins.trim().split(/[\s,]+/).filter(Boolean);
	if (parts.length < 1 || parts.length > 4) return null;
	const coins = parts.map(Number);
	if (!coins.every((c) => Number.isInteger(c) && c >= 1 && c <= 9)) return null;
	const X = Number(rawX.trim());
	if (!Number.isInteger(X) || X < 0 || X > maxX) return null;
	return { coins, X };
}

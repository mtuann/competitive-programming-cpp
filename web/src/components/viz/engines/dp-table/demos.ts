/**
 * Demo generators for the dp-table engine: 0/1 knapsack (2D), LCS with path reconstruction, coin change (1D).
 * They double as worked examples of how a page writes its own generator.
 */
import type { Messages, Step } from '../../kit/types';
import { lineFinder } from '../../kit/stepper/code';
import { copyTable, emptyTable, type Cell, type DpArrow, type DpTableState } from './dp-table';

/* ------------------------------------------------------------------ 0/1 knapsack */

export const KNAPSACK_CODE = `// 2D form of templates/dp/knapsack-01.cpp (that file keeps only one row)
// dp[i][j] = best value using items 1..i with capacity j
for (int i = 1; i <= n; ++i)
    for (int j = 0; j <= W; ++j) {
        dp[i][j] = dp[i - 1][j];                // skip item i
        if (j >= w[i])                          // or take it
            dp[i][j] = max(dp[i][j], dp[i - 1][j - w[i]] + v[i]);
    }
// walk back from dp[n][W] to list the items taken
for (int i = n, j = W; i >= 1; --i)
    if (dp[i][j] != dp[i - 1][j]) { take(i); j -= w[i]; }`;

export const KNAPSACK_EXAMPLE = { w: [2, 3, 4], v: [3, 4, 5], W: 5 };

export const knapsackMessages: Messages = {
	en: {
		'ks.init': 'Row 0 means "no items yet": every capacity is worth 0.',
		'ks.skipOnly': 'dp[{i}][{j}]: item {i} weighs {wi} > {j}, so it cannot be taken; copy the cell above: {val}.',
		'ks.take': 'dp[{i}][{j}] = max(skip {skip}, take {prev} + {vi} = {take}) = {val}. Taking item {i} wins.',
		'ks.skip': 'dp[{i}][{j}] = max(skip {skip}, take {prev} + {vi} = {take}) = {val}. Skipping item {i} is at least as good.',
		'ks.answer': 'The table is full. The answer is dp[{n}][{W}] = {val}; now walk back to find which items were used.',
		'ks.back.take': 'dp[{i}][{j}] ≠ dp[{pi}][{j}], so item {i} was taken: go to capacity {j} − {wi} = {nj}.',
		'ks.back.skip': 'dp[{i}][{j}] = dp[{pi}][{j}], so item {i} was not needed: go straight up.',
		'ks.done': 'Taken items: {items} (total weight {tw}, value {val}).',
	},
	vi: {
		'ks.init': 'Hàng 0 nghĩa là "chưa có món nào": với mọi sức chứa, giá trị bằng 0.',
		'ks.skipOnly': 'dp[{i}][{j}]: món {i} nặng {wi} > {j} nên không lấy được; chép ô ngay trên: {val}.',
		'ks.take': 'dp[{i}][{j}] = max(bỏ {skip}, lấy {prev} + {vi} = {take}) = {val}. Lấy món {i} có lợi hơn.',
		'ks.skip': 'dp[{i}][{j}] = max(bỏ {skip}, lấy {prev} + {vi} = {take}) = {val}. Bỏ món {i} không tệ hơn.',
		'ks.answer': 'Bảng đã đầy. Đáp án là dp[{n}][{W}] = {val}; giờ bạn đi ngược lại để biết đã lấy những món nào.',
		'ks.back.take': 'dp[{i}][{j}] ≠ dp[{pi}][{j}] nên món {i} đã được lấy: chuyển sang sức chứa {j} − {wi} = {nj}.',
		'ks.back.skip': 'dp[{i}][{j}] = dp[{pi}][{j}] nên không cần món {i}: đi thẳng lên.',
		'ks.done': 'Các món được lấy: {items} (tổng khối lượng {tw}, giá trị {val}).',
	},
};

export function* knapsack(w: number[], v: number[], W: number, code = KNAPSACK_CODE): Generator<Step<DpTableState>> {
	const line = lineFinder(code);
	const n = w.length;
	const dp: number[][] = Array.from({ length: n + 1 }, () => Array<number>(W + 1).fill(0));
	const cells = emptyTable(n + 1, W + 1);
	const base = {
		rowHeaders: ['0', ...w.map((wi, k) => `${k + 1}: ${wi}/${v[k]}`)],
		colHeaders: Array.from({ length: W + 1 }, (_, j) => j),
		corner: 'i: w/v \\ j',
	};
	const snap = (extra: Partial<DpTableState> = {}): DpTableState => ({ ...base, cells: copyTable(cells), ...extra });

	for (let j = 0; j <= W; j++) cells[0][j] = 0;
	yield { state: snap({ focusRow: 0 }), line: line('dp[i][j] = best value'), msg: 'ks.init', vars: { n, W } };

	for (let i = 1; i <= n; i++) {
		const wi = w[i - 1];
		const vi = v[i - 1];
		for (let j = 0; j <= W; j++) {
			const skip = dp[i - 1][j];
			if (j < wi) {
				dp[i][j] = skip;
				cells[i][j] = skip;
				yield {
					state: snap({ active: [i, j], reads: [{ at: [i - 1, j], label: 'skip' }], focusRow: i }),
					line: line('dp[i][j] = dp[i - 1][j];'),
					msg: 'ks.skipOnly',
					vars: { i, j, 'w[i]': wi, 'v[i]': vi, 'dp[i][j]': skip },
					args: { wi, val: skip },
				};
				continue;
			}
			const prev = dp[i - 1][j - wi];
			const take = prev + vi;
			dp[i][j] = Math.max(skip, take);
			cells[i][j] = dp[i][j];
			const takeWins = take > skip;
			yield {
				state: snap({
					active: [i, j],
					reads: [
						{ at: [i - 1, j], label: 'skip', chosen: !takeWins },
						{ at: [i - 1, j - wi], label: `+${vi}`, chosen: takeWins },
					],
					focusRow: i,
				}),
				line: line('dp[i][j] = max('),
				msg: takeWins ? 'ks.take' : 'ks.skip',
				vars: { i, j, 'w[i]': wi, 'v[i]': vi, 'dp[i][j]': dp[i][j] },
				args: { skip, prev, vi, take, val: dp[i][j] },
			};
		}
	}

	yield {
		state: snap({ path: [[n, W]] }),
		line: line('for (int i = n, j = W'),
		msg: 'ks.answer',
		vars: { 'dp[n][W]': dp[n][W] },
		args: { n, W, val: dp[n][W] },
	};

	const path: Cell[] = [[n, W]];
	const arrows: DpArrow[] = [];
	const taken: number[] = [];
	let j = W;
	for (let i = n; i >= 1; i--) {
		const tookIt = dp[i][j] !== dp[i - 1][j];
		const nj = tookIt ? j - w[i - 1] : j;
		path.push([i - 1, nj]);
		arrows.push({ from: [i, j], to: [i - 1, nj], mark: 'done', label: tookIt ? `take ${i}` : undefined });
		if (tookIt) taken.push(i);
		yield {
			state: snap({ path: [...path], arrows: [...arrows], focusRow: i }),
			line: line(tookIt ? 'take(i)' : 'if (dp[i][j] != dp[i - 1][j])'),
			msg: tookIt ? 'ks.back.take' : 'ks.back.skip',
			vars: { i, j: nj, taken: taken.join(', ') || '—' },
			args: { i, j, pi: i - 1, wi: w[i - 1], nj },
		};
		j = nj;
	}
	const tw = taken.reduce((s, i) => s + w[i - 1], 0);
	yield {
		state: snap({ path, arrows }),
		line: line('if (dp[i][j] != dp[i - 1][j])'),
		msg: 'ks.done',
		vars: { taken: taken.join(', ') || '—', 'dp[n][W]': dp[n][W] },
		args: { items: taken.reverse().join(', ') || '—', tw, val: dp[n][W] },
	};
}

/* ------------------------------------------------------------------ LCS */

export const LCS_CODE = `// dp[i][j] = LCS length of a[0..i) and b[0..j)
for (int i = 1; i <= n; ++i)
    for (int j = 1; j <= m; ++j)
        if (a[i - 1] == b[j - 1]) dp[i][j] = dp[i - 1][j - 1] + 1;
        else dp[i][j] = max(dp[i - 1][j], dp[i][j - 1]);
// reconstruct from the bottom-right corner
for (int i = n, j = m; i > 0 && j > 0;)
    if (a[i - 1] == b[j - 1]) { lcs += a[i - 1]; --i; --j; }
    else if (dp[i - 1][j] >= dp[i][j - 1]) --i;
    else --j;
reverse(lcs.begin(), lcs.end());`;

export const LCS_EXAMPLE = { a: 'ABCBDA', b: 'BDCAB' };

export const lcsMessages: Messages = {
	en: {
		'lcs.init': 'Row 0 and column 0 compare with an empty string: the LCS length is 0.',
		'lcs.match': "a[{i}] = b[{j}] = '{c}': extend the diagonal, dp[{i}][{j}] = {d} + 1 = {val}.",
		'lcs.nomatch': "'{ca}' ≠ '{cb}': drop one character, dp[{i}][{j}] = max(up {up}, left {left}) = {val}.",
		'lcs.answer': 'The table is full: the LCS has length dp[{n}][{m}] = {val}. Walk back from the corner.',
		'lcs.back.match': "Characters match ('{c}'): it belongs to the LCS; move diagonally.",
		'lcs.back.up': "'{ca}' ≠ '{cb}' and up ({up}) ≥ left ({left}): move up.",
		'lcs.back.left': "'{ca}' ≠ '{cb}' and left ({left}) > up ({up}): move left.",
		'lcs.done': 'Read the matched characters in reverse: LCS = "{lcs}".',
	},
	vi: {
		'lcs.init': 'Hàng 0 và cột 0 so với xâu rỗng: độ dài LCS bằng 0.',
		'lcs.match': "a[{i}] = b[{j}] = '{c}': nối dài đường chéo, dp[{i}][{j}] = {d} + 1 = {val}.",
		'lcs.nomatch': "'{ca}' ≠ '{cb}': bỏ một ký tự, dp[{i}][{j}] = max(trên {up}, trái {left}) = {val}.",
		'lcs.answer': 'Bảng đã đầy: LCS dài dp[{n}][{m}] = {val}. Bạn đi ngược lại từ góc dưới phải.',
		'lcs.back.match': "Hai ký tự bằng nhau ('{c}'): nó thuộc LCS; đi chéo lên.",
		'lcs.back.up': "'{ca}' ≠ '{cb}' và ô trên ({up}) ≥ ô trái ({left}): đi lên.",
		'lcs.back.left': "'{ca}' ≠ '{cb}' và ô trái ({left}) > ô trên ({up}): đi sang trái.",
		'lcs.done': 'Đọc ngược các ký tự khớp: LCS = "{lcs}".',
	},
};

export function* lcs(a: string, b: string, code = LCS_CODE): Generator<Step<DpTableState>> {
	const line = lineFinder(code);
	const n = a.length;
	const m = b.length;
	const dp: number[][] = Array.from({ length: n + 1 }, () => Array<number>(m + 1).fill(0));
	const cells = emptyTable(n + 1, m + 1);
	const base = { rowHeaders: ['∅', ...a], colHeaders: ['∅', ...b], corner: 'a \\ b' };
	const snap = (extra: Partial<DpTableState> = {}): DpTableState => ({ ...base, cells: copyTable(cells), ...extra });
	for (let i = 0; i <= n; i++) cells[i][0] = 0;
	for (let j = 0; j <= m; j++) cells[0][j] = 0;
	yield { state: snap(), line: line('dp[i][j] = LCS length'), msg: 'lcs.init', vars: { n, m } };

	for (let i = 1; i <= n; i++)
		for (let j = 1; j <= m; j++) {
			if (a[i - 1] === b[j - 1]) {
				dp[i][j] = dp[i - 1][j - 1] + 1;
				cells[i][j] = dp[i][j];
				yield {
					state: snap({ active: [i, j], reads: [{ at: [i - 1, j - 1], label: '+1', chosen: true }] }),
					line: line('if (a[i - 1] == b[j - 1]) dp'),
					msg: 'lcs.match',
					vars: { i, j, 'dp[i][j]': dp[i][j] },
					args: { c: a[i - 1], d: dp[i - 1][j - 1], val: dp[i][j] },
				};
			} else {
				dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
				cells[i][j] = dp[i][j];
				yield {
					state: snap({ active: [i, j], reads: [{ at: [i - 1, j], chosen: dp[i - 1][j] >= dp[i][j - 1] }, { at: [i, j - 1], chosen: dp[i - 1][j] < dp[i][j - 1] }] }),
					line: line('else dp[i][j] = max('),
					msg: 'lcs.nomatch',
					vars: { i, j, 'dp[i][j]': dp[i][j] },
					args: { ca: a[i - 1], cb: b[j - 1], up: dp[i - 1][j], left: dp[i][j - 1], val: dp[i][j] },
				};
			}
		}

	yield { state: snap({ path: [[n, m]] }), line: line('for (int i = n, j = m'), msg: 'lcs.answer', vars: { 'dp[n][m]': dp[n][m] }, args: { n, m, val: dp[n][m] } };

	const path: Cell[] = [[n, m]];
	const arrows: DpArrow[] = [];
	let out = '';
	let i = n;
	let j = m;
	while (i > 0 && j > 0) {
		let msg: string;
		const from: Cell = [i, j];
		const args = { ca: a[i - 1], cb: b[j - 1], c: a[i - 1], up: dp[i - 1][j], left: dp[i][j - 1] };
		let ln: number;
		if (a[i - 1] === b[j - 1]) {
			out += a[i - 1];
			i--;
			j--;
			msg = 'lcs.back.match';
			ln = line('lcs += a[i - 1]');
		} else if (dp[i - 1][j] >= dp[i][j - 1]) {
			i--;
			msg = 'lcs.back.up';
			ln = line('else if (dp[i - 1][j] >= dp[i][j - 1]) --i;');
		} else {
			j--;
			msg = 'lcs.back.left';
			ln = line('else --j;');
		}
		path.push([i, j]);
		arrows.push({ from, to: [i, j], mark: 'done', label: msg === 'lcs.back.match' ? args.c : undefined });
		yield {
			state: snap({ path: [...path], arrows: [...arrows] }),
			line: ln,
			msg,
			vars: { i, j, lcs: [...out].reverse().join('') || '—' },
			args,
		};
	}
	const result = [...out].reverse().join('');
	yield {
		state: snap({ path, arrows }),
		line: line('reverse(lcs.begin()'),
		msg: 'lcs.done',
		vars: { lcs: result || '—' },
		args: { lcs: result },
	};
}

/** Brute-force LCS length (for tests): longest common subsequence by recursion with memo. */
export function lcsLength(a: string, b: string): number {
	const memo = new Map<string, number>();
	const go = (i: number, j: number): number => {
		if (i === a.length || j === b.length) return 0;
		const k = `${i},${j}`;
		if (!memo.has(k)) memo.set(k, a[i] === b[j] ? 1 + go(i + 1, j + 1) : Math.max(go(i + 1, j), go(i, j + 1)));
		return memo.get(k)!;
	};
	return go(0, 0);
}

/* ------------------------------------------------------------------ coin change (1D) */

export const COIN_CODE = `// dp[x] = fewest coins with total x (INF if impossible)
dp[0] = 0;
for (int x = 1; x <= X; ++x) {
    dp[x] = INF;
    for (int c : coins)
        if (c <= x) dp[x] = min(dp[x], dp[x - c] + 1);
}
// rebuild: repeatedly take a coin c with dp[x - c] + 1 == dp[x]`;

export const COIN_EXAMPLE = { coins: [1, 3, 4], X: 6 };

export const coinMessages: Messages = {
	en: {
		'coin.init': 'dp[0] = 0: zero coins make the total 0. Greedy would pay 6 as 4 + 1 + 1; watch the table.',
		'coin.cell': 'dp[{x}] = min over coins of dp[x − c] + 1 = {val} (best coin {best}).',
		'coin.none': 'No coin fits into {x} through a reachable total: dp[{x}] = ∞.',
		'coin.answer': 'dp[{X}] = {val}. Now rebuild the coins from the end.',
		'coin.impossible': 'dp[{X}] = ∞: the total {X} cannot be paid with these coins.',
		'coin.back': 'dp[{x}] = dp[{nx}] + 1, so a coin {c} was used: go to {nx}.',
		'coin.done': 'Coins used: {coins} ({val} coins).',
	},
	vi: {
		'coin.init': 'dp[0] = 0: không cần đồng nào để có tổng 0. Tham lam sẽ trả 6 = 4 + 1 + 1; bạn hãy xem bảng.',
		'coin.cell': 'dp[{x}] = min theo các đồng xu của dp[x − c] + 1 = {val} (đồng tốt nhất {best}).',
		'coin.none': 'Không có đồng nào đưa {x} về một tổng làm được: dp[{x}] = ∞.',
		'coin.answer': 'dp[{X}] = {val}. Giờ bạn dựng lại các đồng xu từ cuối.',
		'coin.impossible': 'dp[{X}] = ∞: không thể trả tổng {X} bằng các đồng xu này.',
		'coin.back': 'dp[{x}] = dp[{nx}] + 1 nên đã dùng một đồng {c}: chuyển tới {nx}.',
		'coin.done': 'Các đồng đã dùng: {coins} ({val} đồng).',
	},
};

export function* coinChange(coins: number[], X: number, code = COIN_CODE): Generator<Step<DpTableState>> {
	const line = lineFinder(code);
	const INF = Number.POSITIVE_INFINITY;
	const dp = Array<number>(X + 1).fill(INF);
	const cells = emptyTable(1, X + 1);
	const show = (v: number) => (v === INF ? '∞' : v);
	const base = { colHeaders: Array.from({ length: X + 1 }, (_, x) => x), rowHeaders: ['dp'], corner: 'x' };
	const snap = (extra: Partial<DpTableState> = {}): DpTableState => ({ ...base, cells: copyTable(cells), ...extra });
	const best: number[] = Array<number>(X + 1).fill(0);
	dp[0] = 0;
	cells[0][0] = 0;
	yield { state: snap({ active: [0, 0] }), line: line('dp[0] = 0;'), msg: 'coin.init', vars: { x: 0, 'dp[0]': 0 } };
	for (let x = 1; x <= X; x++) {
		const reads = [];
		for (const c of coins) {
			if (c > x || dp[x - c] === INF) continue;
			if (dp[x - c] + 1 < dp[x]) {
				dp[x] = dp[x - c] + 1;
				best[x] = c;
			}
		}
		for (const c of coins)
			if (c <= x) reads.push({ at: [0, x - c] as Cell, label: `c=${c}`, chosen: c === best[x], mark: dp[x - c] === INF ? ('bad' as const) : undefined });
		cells[0][x] = show(dp[x]);
		yield {
			state: snap({ active: [0, x], reads }),
			line: line('if (c <= x) dp[x] = min('),
			msg: dp[x] === INF ? 'coin.none' : 'coin.cell',
			vars: { x, 'dp[x]': show(dp[x]) },
			args: { val: show(dp[x]), best: best[x] },
		};
	}
	if (dp[X] === INF) {
		yield { state: snap({ bad: [[0, X]] }), line: line('// rebuild'), msg: 'coin.impossible', args: { X } };
		return;
	}
	yield { state: snap({ path: [[0, X]] }), line: line('// rebuild'), msg: 'coin.answer', vars: { 'dp[X]': dp[X] }, args: { X, val: dp[X] } };
	const path: Cell[] = [[0, X]];
	const arrows: DpArrow[] = [];
	const used: number[] = [];
	for (let x = X; x > 0; x -= best[x]) {
		const nx = x - best[x];
		used.push(best[x]);
		path.push([0, nx]);
		arrows.push({ from: [0, x], to: [0, nx], mark: 'done', label: `c=${best[x]}` });
		yield { state: snap({ path: [...path], arrows: [...arrows] }), line: line('// rebuild'), msg: 'coin.back', vars: { x: nx, used: used.join(' + ') }, args: { x, nx, c: best[x] } };
	}
	yield { state: snap({ path, arrows }), line: line('// rebuild'), msg: 'coin.done', vars: { used: used.join(' + ') }, args: { coins: used.join(' + '), val: dp[X] } };
}

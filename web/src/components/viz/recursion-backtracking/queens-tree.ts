/**
 * Interactive recursion tree of the n-queens search on an empty n × n board, for the recursion-tree engine.
 * The code panel is place(r) of the motivating problem's solution; the generator mirrors it call by call.
 */
import solution from '../../../../../solutions/foundations/recursion-backtracking/chessboardandqueens.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineFinder } from '../kit/stepper/code';
import { CallTree, type RecursionTreeState } from '../engines/recursion-tree/recursion-tree';
import { attacked } from './recursion-backtracking';

export const QUEENS_CODE = extractBlock(solution, 'long long place(int r)');

export const queensMessages: Messages = {
	en: {
		'q.enter': 'place({r}) with queens {state}: row {r} is next. Its first free column is {c}, so the search puts a queen there and calls place({r1}).',
		'q.dead': 'place({r}) with queens {state}: every square of row {r} is attacked. Dead end: it returns 0 and the caller undoes its last queen.',
		'q.solution': 'All {n} rows hold a queen: {state} is a solution, so place({n}) returns 1.',
		'q.ret': 'place({r}) has tried every column of row {r} and returns {ways}. Its frame leaves the stack; the caller undoes its queen and tries its next column.',
		'q.done': 'Search finished: {ways} solution(s) after visiting {nodes} states.',
	},
	vi: {
		'q.enter': 'place({r}) với các quân hậu {state}: tới hàng {r}. Cột trống đầu tiên là {c}, nên phép tìm kiếm đặt quân hậu ở đó và gọi place({r1}).',
		'q.dead': 'place({r}) với các quân hậu {state}: mọi ô của hàng {r} đều bị ăn. Ngõ cụt: hàm trả về 0 và nơi gọi gỡ quân hậu vừa đặt.',
		'q.solution': 'Cả {n} hàng đều có quân hậu: {state} là một lời giải, nên place({n}) trả về 1.',
		'q.ret': 'place({r}) đã thử hết các cột của hàng {r} và trả về {ways}. Khung của nó rời ngăn xếp; nơi gọi gỡ quân hậu của mình và thử cột tiếp theo.',
		'q.done': 'Tìm xong: {ways} lời giải sau khi đi qua {nodes} trạng thái.',
	},
};

export const queensLegend: Record<Lang, { mark: Mark; label: string }[]> = {
	en: [
		{ mark: 'active', label: 'running call' },
		{ mark: 'visited', label: 'waiting on the call stack' },
		{ mark: 'done', label: 'full solution (returns 1)' },
		{ mark: 'bad', label: 'dead end (returns 0)' },
	],
	vi: [
		{ mark: 'active', label: 'lời gọi đang chạy' },
		{ mark: 'visited', label: 'đang chờ trên ngăn xếp lời gọi' },
		{ mark: 'done', label: 'lời giải đầy đủ (trả về 1)' },
		{ mark: 'bad', label: 'ngõ cụt (trả về 0)' },
	],
};

const START: Record<Lang, string> = { en: 'start', vi: 'bắt đầu' };

/** One step per call entered, per dead end / solution, and per return; ~30 steps for n = 4. */
export function* queensTree(n: number, lang: Lang = 'en', code = QUEENS_CODE): Generator<Step<RecursionTreeState>> {
	const line = lineFinder(code);
	const t = new CallTree();
	const cols: number[] = [];
	let nodes = 0;
	const state = () => `(${cols.join(', ')})`;
	const vars = (r: number, ways: number) => ({ r, ways, depth: t.stack.length });

	function* place(r: number): Generator<Step<RecursionTreeState>, number> {
		nodes++;
		t.enter(cols.length ? cols.join(' ') : START[lang], { frame: `place(${r})  ${state()}` });
		if (r === n) {
			t.ret(1, { mark: 'done' });
			yield { state: t.snapshot(), line: line('if (r == N) return 1;'), msg: 'q.solution', vars: vars(r, 1), args: { n, state: state() } };
			return 1;
		}
		const free = Array.from({ length: n }, (_, c) => c).filter((c) => !attacked(cols, r, c));
		if (free.length === 0) {
			t.prune('✗');
			yield { state: t.snapshot(), line: line('return ways;'), msg: 'q.dead', vars: vars(r, 0), args: { state: state() } };
			return 0;
		}
		yield { state: t.snapshot(), line: line('ways += place(r + 1);'), msg: 'q.enter', vars: vars(r, 0), args: { state: state(), c: free[0], r1: r + 1 } };
		let ways = 0;
		for (const c of free) {
			cols.push(c);
			ways += yield* place(r + 1);
			cols.pop();
		}
		t.ret(ways, { mark: null });
		yield { state: t.snapshot(), line: line('return ways;'), msg: 'q.ret', vars: vars(r, ways), args: { state: state(), ways } };
		return ways;
	}
	const ways = yield* place(0);
	yield { state: t.snapshot(), line: line('long long place(int r)'), msg: 'q.done', vars: { ways, nodes }, args: { ways, nodes } };
}

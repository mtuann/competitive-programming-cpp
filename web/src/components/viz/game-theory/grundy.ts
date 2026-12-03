/**
 * Game Theory: the model behind the figures and the visualizer of the Game Theory / Sprague-Grundy page.
 * The generator `grundyTable` mirrors templates/math/sprague-grundy-subtract-set.cpp line by line
 * (compute_grundy_subtract_set, then first_player_wins_sum) on the dp-table engine: one row, column x = heap
 * size (the table is indexed by the value itself), then the xor of the heaps of one position and a winning move.
 */
import template from '../../../../../templates/math/sprague-grundy-subtract-set.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineFinder } from '../kit/stepper/code';
import { type Cell, type DpRead, type DpTableState } from '../engines/dp-table/dp-table';

/** The worked example: S-Nim sample 1, S = {2, 5}, the position 2 4 7. */
export const EXAMPLE = { moves: [2, 5], heaps: [2, 4, 7] };
export const LIMITS = { movesMax: 4, moveMax: 9, heapsMax: 4, heapMax: 12 };

export const CODE = [extractBlock(template, 'vector<int> compute_grundy_subtract_set'), extractBlock(template, 'bool first_player_wins_sum')].join('\n\n');

/* ------------------------------------------------------------------ plain model */

export const mex = (vals: Iterable<number>) => {
	const s = new Set(vals);
	let g = 0;
	while (s.has(g)) g++;
	return g;
};

/** sg[x] for x = 0..M with the subtraction set `moves`. */
export function grundyValues(moves: number[], M: number): number[] {
	const sg: number[] = [];
	for (let x = 0; x <= M; x++) sg.push(mex(moves.filter((s) => s <= x).map((s) => sg[x - s])));
	return sg;
}

/** Brute force: does the player to move win the whole position (minimax over every move, memo on sorted heaps)? */
export function bruteWins(moves: number[], heaps: number[], memo = new Map<string, boolean>()): boolean {
	const h = [...heaps].sort((a, b) => a - b);
	const key = h.join(',');
	const got = memo.get(key);
	if (got !== undefined) return got;
	let w = false;
	for (let i = 0; i < h.length && !w; i++)
		for (const s of moves)
			if (s <= h[i]) {
				const g = [...h];
				g[i] -= s;
				if (!bruteWins(moves, g, memo)) {
					w = true;
					break;
				}
			}
	memo.set(key, w);
	return w;
}

/** A winning move of the position (heap index, amount taken), or null when the xor is 0. */
export function winningMove(moves: number[], heaps: number[], sg: number[]) {
	const X = heaps.reduce((acc, h) => acc ^ sg[h], 0);
	if (X === 0) return null;
	for (let i = 0; i < heaps.length; i++) {
		const want = sg[heaps[i]] ^ X;
		if (want >= sg[heaps[i]]) continue;
		for (const s of moves) if (s <= heaps[i] && sg[heaps[i] - s] === want) return { i, heap: heaps[i], s, to: heaps[i] - s, want };
	}
	return null;
}

/* ------------------------------------------------------------------ legend */

export const legend = {
	en: [
		{ mark: 'active' as Mark, label: 'heap size being computed' },
		{ mark: 'visited' as Mark, label: 'values the moves reach' },
		{ mark: 'done' as Mark, label: 'value 0 reached / heaps of the position' },
	],
	vi: [
		{ mark: 'active' as Mark, label: 'kích thước đống đang tính' },
		{ mark: 'visited' as Mark, label: 'giá trị mà nước đi chạm tới' },
		{ mark: 'done' as Mark, label: 'tới giá trị 0 / các đống của thế cờ' },
	],
};

/* ------------------------------------------------------------------ messages */

export const messages: Messages = {
	en: {
		'gt.zero': 'x = 0: no move fits, so grundy[0] = mex{} = 0. A heap of 0 is lost for the player to move (P-position).',
		'gt.none': 'x = {x}: every move in S is larger than {x}, so there is no option: grundy[{x}] = mex{} = 0 (P-position).',
		'gt.cell': 'x = {x}: the moves reach {reach}, with values {{vals}}. The smallest missing value is {g}, so grundy[{x}] = {g}{kind}.',
		'gt.kindP': ' (P-position: every move goes to a nonzero value)',
		'gt.kindN': ' (N-position: a move to value 0 exists)',
		'gt.xor': 'Position {heaps}: xorsum = {terms} = {X}. {verdict}',
		'gt.win': 'It is nonzero, so the first player wins (W).',
		'gt.lose': 'It is 0, so the player to move loses (L).',
		'gt.move': 'Winning move: take {s} from the heap {heap} (value {from}, and {from} ^ {X} = {want} < {from}). The heap becomes {to} with grundy[{to}] = {want}; the new xorsum is 0.',
	},
	vi: {
		'gt.zero': 'x = 0: không nước đi nào hợp lệ nên grundy[0] = mex{} = 0. Đống 0 viên là thua cho người sắp đi (vị trí P).',
		'gt.none': 'x = {x}: mọi nước trong S đều lớn hơn {x} nên không có lựa chọn: grundy[{x}] = mex{} = 0 (vị trí P).',
		'gt.cell': 'x = {x}: các nước đi tới {reach}, có giá trị {{vals}}. Giá trị nhỏ nhất bị thiếu là {g}, nên grundy[{x}] = {g}{kind}.',
		'gt.kindP': ' (vị trí P: mọi nước đều tới giá trị khác 0)',
		'gt.kindN': ' (vị trí N: có nước tới giá trị 0)',
		'gt.xor': 'Thế cờ {heaps}: xorsum = {terms} = {X}. {verdict}',
		'gt.win': 'Khác 0, nên người đi trước thắng (W).',
		'gt.lose': 'Bằng 0, nên người sắp đi thua (L).',
		'gt.move': 'Nước thắng: lấy {s} từ đống {heap} (giá trị {from}, và {from} ^ {X} = {want} < {from}). Đống còn {to} với grundy[{to}] = {want}; xorsum mới bằng 0.',
	},
};

/* ------------------------------------------------------------------ generator */

/** Steps: x = 0, one step per x = 1..M (M = largest heap), the xor of the position, and a winning move if W. */
export function* grundyTable(moves: number[], heaps: number[], lang: Lang = 'en', code = CODE): Generator<Step<DpTableState>> {
	const line = lineFinder(code);
	const m = messages[lang];
	const S = [...new Set(moves)].sort((a, b) => a - b);
	const M = Math.max(1, ...heaps);
	const sg = grundyValues(S, M);
	const cells: (number | null)[] = Array<number | null>(M + 1).fill(null);
	const base = { colHeaders: Array.from({ length: M + 1 }, (_, x) => x), rowHeaders: ['grundy'], corner: 'x' };
	const snap = (extra: Partial<DpTableState> = {}): DpTableState => ({ ...base, cells: [[...cells]], ...extra });

	cells[0] = 0;
	yield { state: snap({ active: [0, 0] }), line: line('vector<int> grundy(max_state + 1, 0);'), msg: 'gt.zero', vars: { x: 0, 'grundy[x]': 0 } };
	for (let x = 1; x <= M; x++) {
		cells[x] = sg[x];
		const fit = S.filter((s) => s <= x);
		if (!fit.length) {
			yield { state: snap({ active: [0, x] }), line: line('grundy[x] = mex;'), msg: 'gt.none', vars: { x, mex: 0 }, args: { x } };
			continue;
		}
		const reads: DpRead[] = fit.map((s) => ({ at: [0, x - s] as Cell, label: `−${s}`, chosen: sg[x - s] === 0 }));
		const vals = [...new Set(fit.map((s) => sg[x - s]))].sort((a, b) => a - b);
		yield {
			state: snap({ active: [0, x], reads }),
			line: line('grundy[x] = mex;'),
			msg: 'gt.cell',
			vars: { x, mex: sg[x] },
			args: { x, reach: fit.map((s) => x - s).join(', '), vals: vals.join(', '), g: sg[x], kind: sg[x] === 0 ? m['gt.kindP'] : m['gt.kindN'] },
		};
	}
	const X = heaps.reduce((acc, h) => acc ^ sg[h], 0);
	const heapCells: Cell[] = [...new Set(heaps)].map((h) => [0, h]);
	yield {
		state: snap({ path: heapCells }),
		line: line('for (int h : heaps) xorsum ^= grundy[h];'),
		msg: 'gt.xor',
		vars: { xorsum: X },
		args: { heaps: heaps.join(' '), terms: heaps.map((h) => sg[h]).join(' ^ '), X, verdict: X ? m['gt.win'] : m['gt.lose'] },
	};
	const mv = winningMove(S, heaps, sg);
	if (mv) {
		const marks: Record<string, Mark | undefined> = { [`0,${mv.heap}`]: 'active', [`0,${mv.to}`]: 'done' };
		yield {
			state: snap({ marks, arrows: [{ from: [0, mv.heap], to: [0, mv.to], label: `−${mv.s}`, mark: 'done' }] }),
			line: line('return xorsum != 0;'),
			msg: 'gt.move',
			vars: { xorsum: X },
			args: { s: mv.s, heap: mv.heap, from: sg[mv.heap], X, want: mv.want, to: mv.to },
		};
	}
}

/** Parse "moves ; heaps" for the visualizer; null when invalid. */
export function parseGame(rawMoves: string, rawHeaps: string): { moves: number[]; heaps: number[] } | null {
	const ints = (s: string) => s.trim().split(/[\s,]+/).filter(Boolean).map(Number);
	const moves = ints(rawMoves);
	const heaps = ints(rawHeaps);
	if (moves.length < 1 || moves.length > LIMITS.movesMax || new Set(moves).size !== moves.length) return null;
	if (moves.some((s) => !Number.isInteger(s) || s < 1 || s > LIMITS.moveMax)) return null;
	if (heaps.length < 1 || heaps.length > LIMITS.heapsMax || heaps.some((h) => !Number.isInteger(h) || h < 0 || h > LIMITS.heapMax)) return null;
	return { moves, heaps };
}

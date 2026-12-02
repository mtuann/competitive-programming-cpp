/**
 * graph-algo definition: flood fill of CSES Counting Rooms (solutions/graphs/graph-modeling/countingrooms.cpp)
 * on the grid model. Vertices are floor cells in row-major order; the stack and the "mark on push" (the
 * solution overwrites the cell with '#') follow the solution's own lines.
 */
import source from '../../../../../solutions/graphs/graph-modeling/countingrooms.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import { Canvas, adjacency, type GAStep, type GraphAlgoDef, type GraphInput, type Panel } from '../engines/graph-algo/types';
import { cellsOf, gridModel, randomMap } from './grid-model';

export const EXAMPLE_MAP = ['..#..', '.##.#', '#..#.'];
export const example = gridModel(EXAMPLE_MAP);

export const floodCode = extractBlock(source, 'int rooms = 0;', 'cout << rooms');
export const floodLines = lineTable(floodCode, {
	room: '++rooms;',
	pop: 'stack.pop_back();',
	push: ['grid[nr][nc] = \'#\';', 'stack.push_back({nr, nc});'],
	scan: "if (grid[row][col] != '.')",
	end: 'for (int row = 0; row < n; ++row)',
});
const L = floodLines;

export const floodMessages = {
	en: {
		room: 'The scan meets floor cell {v}, still unmarked: a new room, rooms = {rooms}. Mark it and push it.',
		pop: 'Pop {u} (room {rooms}). Its unmarked floor neighbours {list} are marked and pushed.',
		leaf: 'Pop {u} (room {rooms}). No unmarked floor neighbour: nothing to push.',
		skip: 'The scan meets {v}: already marked by room {k}, skip it.',
		done: 'The scan is over: {rooms} rooms. Each one is one connected component of the cell graph.',
	},
	vi: {
		room: 'Vòng quét gặp ô sàn {v} chưa đánh dấu: một phòng mới, rooms = {rooms}. Đánh dấu và đẩy nó vào.',
		pop: 'Lấy {u} ra (phòng {rooms}). Các ô sàn kề chưa đánh dấu {list} được đánh dấu và đẩy vào.',
		leaf: 'Lấy {u} ra (phòng {rooms}). Không còn ô sàn kề nào chưa đánh dấu: không đẩy gì.',
		skip: 'Vòng quét gặp {v}: đã được phòng {k} đánh dấu, bỏ qua.',
		done: 'Quét xong: {rooms} phòng. Mỗi phòng là một thành phần liên thông của đồ thị các ô.',
	},
};

/** Neighbours of v in the solution's direction order (up, down, left, right) when the cells are known. */
function neighbours(g: GraphInput): number[][] {
	const adj = adjacency(g).map((list) => list.map((a) => a.to));
	const cells = cellsOf(g);
	if (!cells) return adj;
	const dir = (u: number, v: number) => {
		const [r, c] = cells[u];
		const [a, b] = cells[v];
		return a < r ? 0 : a > r ? 1 : b < c ? 2 : 3;
	};
	return adj.map((list, u) => [...list].sort((x, y) => dir(u, x) - dir(u, y)));
}

export function* floodSteps(g: GraphInput): Generator<GAStep> {
	const nb = neighbours(g);
	const room = Array(g.n).fill(0);
	const stack: number[] = [];
	let rooms = 0;
	const c = new Canvas(g);
	const panels = (): Panel[] => [
		{ kind: 'stack', title: { en: 'Stack (top right)', vi: 'Ngăn xếp (đỉnh bên phải)' }, items: [...stack], marks: stack.map(() => 'candidate') },
		{ kind: 'text', title: 'rooms', text: { en: String(rooms), vi: String(rooms) } },
	];
	for (let v = 0; v < g.n; v += 1) {
		if (room[v]) {
			yield c.step('skip', { line: L.scan, vars: { v }, args: { v, k: room[v] }, nodeMarks: { [v]: 'muted' }, panels: panels() });
			continue;
		}
		rooms += 1;
		room[v] = rooms;
		stack.push(v);
		c.mark[v] = 'candidate';
		c.sub[v] = `R${rooms}`;
		yield c.step('room', { line: L.room, vars: { rooms }, args: { v, rooms }, nodeMarks: { [v]: 'active' }, panels: panels() });
		while (stack.length) {
			const u = stack.pop()!;
			const fresh = nb[u].filter((w) => !room[w]);
			const em: Record<number, 'active'> = {};
			for (const w of fresh) {
				room[w] = rooms;
				stack.push(w);
				c.mark[w] = 'candidate';
				c.sub[w] = `R${rooms}`;
				const id = g.edges.findIndex((e) => (e.u === u && e.v === w) || (e.u === w && e.v === u));
				c.edgeMark[id] = 'visited';
				em[id] = 'active';
			}
			c.mark[u] = 'active';
			yield c.step(fresh.length ? 'pop' : 'leaf', { line: fresh.length ? L.push : L.pop, vars: { rooms }, args: { u, rooms, list: fresh.join(', ') }, edgeMarks: em, panels: panels() });
			c.mark[u] = 'visited';
		}
		for (let w = 0; w < g.n; w += 1) if (room[w] === rooms) c.mark[w] = 'done';
	}
	yield c.step('done', { line: L.end, vars: { rooms }, args: { rooms }, panels: panels(), result: { rooms, room: [...room] } });
}

export const floodDef: GraphAlgoDef = {
	key: 'flood',
	code: floodCode,
	messages: floodMessages,
	directed: false,
	weighted: false,
	example: example.input,
	positions: example.positions,
	random: (rand) => gridModel(randomMap(rand)).input,
	legend: [
		{ mark: 'active', label: { en: 'cell being processed', vi: 'ô đang xử lý' } },
		{ mark: 'candidate', label: { en: 'marked, waiting in the stack', vi: 'đã đánh dấu, chờ trong ngăn xếp' } },
		{ mark: 'visited', label: { en: 'popped (current room)', vi: 'đã lấy ra (phòng hiện tại)' } },
		{ mark: 'done', label: { en: 'room finished (label R1, R2, …)', vi: 'phòng đã xong (nhãn R1, R2, …)' } },
	],
	run: (g) => floodSteps(g),
};

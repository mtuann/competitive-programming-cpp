/**
 * Figures of the Graph Modeling page (EN and VI import the same functions): the map as a matrix with vertex
 * ids, the rooms found by the flood fill, and engine frames picked by what happens in them.
 * figures.test.ts asserts every number the page prints.
 */
import { collect, type Lang } from '../kit/types';
import type { Mark } from '../kit/marks';
import type { GAStep } from '../engines/graph-algo/types';
import { EXAMPLE_MAP, example, floodDef } from './flood';
import { compDef } from './components';
import { gridModel } from './grid-model';

export { floodDef, compDef, example, EXAMPLE_MAP };

const T = {
	en: { map: 'The map: each floor cell gets a vertex number (row-major)', rooms: 'After the flood fill: the room of each floor cell' },
	vi: { map: 'Bản đồ: mỗi ô sàn nhận một số hiệu đỉnh (theo hàng)', rooms: 'Sau khi loang: phòng của mỗi ô sàn' },
};

const idx = (k: number) => Array.from({ length: k }, (_, i) => i);

/** The map with vertex ids in the floor cells and '#' in the (muted) walls. */
export function mapMatrix(lang: Lang) {
	const marks: Record<string, Mark> = {};
	const rows = EXAMPLE_MAP.map((row, r) =>
		[...row].map((ch, c) => {
			if (ch === '#') {
				marks[`${r},${c}`] = 'muted';
				return '#';
			}
			return example.id[r][c];
		}),
	);
	return { rows, rowHeaders: idx(EXAMPLE_MAP.length), colHeaders: idx(EXAMPLE_MAP[0].length), marks, caption: T[lang].map };
}

export function floodRun(): GAStep[] {
	return collect(floodDef.run(example.input, {}), 2000);
}

/** Room number of every vertex, and the number of rooms, from the flood-fill definition. */
export function floodResult() {
	const st = floodRun();
	return st[st.length - 1].state.result as { rooms: number; room: number[] };
}

/** The map with the room number of each floor cell (all 'done'). */
export function roomMatrix(lang: Lang) {
	const { room } = floodResult();
	const marks: Record<string, Mark> = {};
	const rows = EXAMPLE_MAP.map((row, r) =>
		[...row].map((ch, c) => {
			marks[`${r},${c}`] = ch === '#' ? 'muted' : 'done';
			return ch === '#' ? '#' : `R${room[example.id[r][c]]}`;
		}),
	);
	return { rows, rowHeaders: idx(EXAMPLE_MAP.length), colHeaders: idx(EXAMPLE_MAP[0].length), marks, caption: T[lang].rooms };
}

const find = (steps: GAStep[], msg: string, args: Record<string, number>) =>
	steps.findIndex((s) => s.msg === msg && Object.entries(args).every(([k, v]) => s.args?.[k] === v));

/** Step indices of the worked example. */
export function floodFrames() {
	const st = floodRun();
	const room2 = find(st, 'room', { rooms: 2 });
	return {
		/** vertex 0 popped: its neighbours 4 (down) and 1 (right) pushed */
		popZero: find(st, 'pop', { u: 0 }),
		/** last step of room 1 (just before the scan finds room 2) */
		roomOneDone: room2 - 1,
		/** the scan meets vertex 4, already in room 1 */
		skipFour: find(st, 'skip', { v: 4 }),
		/** the isolated cell 8 opens room 4 */
		lastRoom: find(st, 'room', { rooms: 4 }),
		last: st.length - 1,
		count: st.length,
	};
}

export function compResult() {
	const st = collect(compDef.run(compDef.example, {}), 2000);
	return { ...(st[st.length - 1].state.result as { reps: number[]; k: number }), count: st.length };
}

/** Counterexample: the map "#." / ".#" in the correct model (2 rooms) and with diagonal moves (1 room). */
export function diagonalModel(lang: Lang) {
	const T2 = {
		en: { map: 'Correct model (side moves): 2 rooms', wrong: 'With diagonal moves: 1 room (the two red cells touch only at a corner)', ok: 'a room of the correct model', bad: 'merged by the illegal diagonal edge' },
		vi: { map: 'Mô hình đúng (đi theo cạnh): 2 phòng', wrong: 'Thêm bước chéo: 1 phòng (hai ô đỏ chỉ chạm nhau ở góc)', ok: 'một phòng của mô hình đúng', bad: 'bị gộp bởi cạnh chéo không hợp lệ' },
	}[lang];
	const map = ['#.', '.#'];
	const four = gridModel(map);
	const rows = (lab: (v: number) => string) => map.map((row, r) => [...row].map((ch, c) => (ch === '#' ? '#' : lab(four.id[r][c]))));
	const walls: Record<string, Mark> = { '0,0': 'muted', '1,1': 'muted' };
	return {
		rooms4: four.input.edges.length === 0 ? four.input.n : -1,
		map: { rows: rows((v) => `R${v + 1}`), marks: { ...walls, '0,1': 'done', '1,0': 'done' } as Record<string, Mark>, caption: T2.map },
		wrong: { rows: rows(() => 'R1'), marks: { ...walls, '0,1': 'bad', '1,0': 'bad' } as Record<string, Mark>, caption: T2.wrong },
		legend: [
			{ mark: 'done' as Mark, label: T2.ok },
			{ mark: 'bad' as Mark, label: T2.bad },
			{ mark: 'muted' as Mark, label: lang === 'en' ? 'wall' : 'tường' },
		],
	};
}

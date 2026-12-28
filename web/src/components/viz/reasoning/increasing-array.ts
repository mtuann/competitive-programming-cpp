/**
 * The scan of Increasing Array (CSES 1094) for the array-pointers engine: the input, the repaired array growing under
 * it, `need` and `moves`. The code panel is cut from the repository solution, so the highlighted lines are its own.
 * Data model (scan), words and legend are those of the page's static figures (reasoning.ts, figures.ts).
 */
import solution from '../../../../../solutions/foundations/reasoning/increasingarray.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineFinder, parseIntList, randInt, type EngineDemo } from '../kit/stepper/demo';
import { apErrors } from '../engines/array-pointers/labels';
import type { ApFrame } from '../engines/array-pointers/types';
import { scanLegend, scanWords } from './figures';
import { EXERCISE_X, scan } from './reasoning';

export const SCAN_CODE = extractBlock(solution, 'long long need = 0;', 'cout << moves', true);

const MAX_N = 12;
const MAX_X = 999;

/** Every caption says what `need` or `moves` means at that moment: the invariant (I) of the page. */
export const scanMessages: Messages = {
	en: {
		start: 'Nothing is read yet: need = 0, moves = 0. need will be the largest value read so far, moves the total cost so far. (Position 1 is i = 0 in the code.)',
		readFirst: 'Read x = {x} at position 1. No value stands before it, so nothing forces it up.',
		read: 'Read x = {x} at position {i}. need = {need} is the largest value before it, so this position cannot end below {need}.',
		first: 'need = x = {x}: the largest value read so far is the first value itself. It never needs a move.',
		hold: 'max({old}, {x}) = {need}: need stays, it is still the largest value read so far. Position {i} must be raised to it.',
		equal: 'max({old}, {x}) = {need}: x is exactly need. need is still the largest value read so far, and position {i} keeps its value.',
		up: 'max({old}, {x}) = {need}: x is larger, so need goes up and is again the largest value read so far. Position {i} keeps its value.',
		pay: 'need − x = {need} − {x} = {cost}, added to moves. moves = {moves} is the smallest number of moves that repairs {part}.',
		free: 'need − x = 0, so nothing is added. moves = {moves} is the smallest number of moves that repairs {part}.',
		done: 'The whole array is read: the program prints moves = {moves}. The repaired array is the running maximum of the input, and no repair costs less.',
	},
	vi: {
		start: 'Chưa đọc số nào: need = 0, moves = 0. need sẽ là giá trị lớn nhất đã đọc, moves là tổng chi phí đến lúc đó. (Vị trí 1 ứng với i = 0 trong code.)',
		readFirst: 'Đọc x = {x} ở vị trí 1. Trước nó không có số nào, nên không có gì buộc nó phải tăng.',
		read: 'Đọc x = {x} ở vị trí {i}. need = {need} là giá trị lớn nhất đứng trước nó, nên sau khi sửa, vị trí này không thể nhỏ hơn {need}.',
		first: 'need = x = {x}: giá trị lớn nhất đã đọc chính là số đầu tiên. Số này không bao giờ cần tăng.',
		hold: 'max({old}, {x}) = {need}: need giữ nguyên, vẫn là giá trị lớn nhất đã đọc. Vị trí {i} phải tăng lên bằng need.',
		equal: 'max({old}, {x}) = {need}: x vừa bằng need. need vẫn là giá trị lớn nhất đã đọc, và vị trí {i} giữ nguyên giá trị.',
		up: 'max({old}, {x}) = {need}: x lớn hơn nên need tăng theo, và lại là giá trị lớn nhất đã đọc. Vị trí {i} giữ nguyên giá trị.',
		pay: 'need − x = {need} − {x} = {cost}, cộng vào moves. moves = {moves} là số bước ít nhất để sửa {part}.',
		free: 'need − x = 0 nên không cộng thêm gì. moves = {moves} là số bước ít nhất để sửa {part}.',
		done: 'Đã đọc hết mảng: chương trình in moves = {moves}. Mảng sau khi sửa chính là maximum chạy của dữ liệu vào, và không cách sửa nào tốn ít bước hơn.',
	},
};

const part = (i: number, lang: Lang) =>
	lang === 'en' ? (i === 1 ? 'position 1' : `positions 1 to ${i}`) : i === 1 ? 'vị trí 1' : `các vị trí từ 1 đến ${i}`;

export function* scanSteps(x: number[], lang: Lang): Generator<Step<ApFrame>> {
	const t = scanWords[lang];
	const line = lineFinder(SCAN_CODE);
	const L = {
		start: line('long long moves = 0;'),
		read: line('cin >> x;'),
		first: line('if (i == 0) need = x;'),
		max: line('need = max(need, x);'),
		pay: line('moves += need - x;'),
		done: line('cout << moves'),
	};
	const rows = scan(x);

	/** `cur`: 0-based current cell (null before and after the loop); `set` / `paid`: repaired values / costs shown. */
	const frame = (cur: number | null, set: number, paid: number, need: number, moves: number, changed?: 'need' | 'moves'): ApFrame => {
		const mark = (j: number, shown: number): Mark => (j === cur ? 'active' : j < shown ? 'done' : 'muted');
		return {
			rows: [
				{
					title: t.input,
					values: [...x],
					indexBase: 1,
					marks: Object.fromEntries(x.map((_, j) => [j, mark(j, paid)])),
					pointers: cur === null ? [] : [{ at: cur, label: 'i', mark: 'active' }],
				},
				{
					title: t.repairedTitle,
					values: x.map((_, j) => (j < set ? rows[j].need : '·')),
					subs: x.map((_, j) => (j < paid ? `+${rows[j].cost}` : undefined)),
					indexBase: 1,
					marks: Object.fromEntries(x.map((_, j) => [j, j < set ? mark(j, set) : 'muted'])),
				},
			],
			stats: [
				{ label: 'need', value: need, mark: changed === 'need' ? 'active' : undefined },
				{ label: 'moves', value: moves, mark: changed === 'moves' ? 'active' : undefined },
			],
			legend: scanLegend(lang),
		};
	};

	yield { state: frame(null, 0, 0, 0, 0), line: L.start, msg: 'start', vars: { need: 0, moves: 0 } };
	let need = 0;
	let moves = 0;
	for (const r of rows) {
		const k = r.i - 1;
		const old = need;
		yield { state: frame(k, k, k, need, moves), line: L.read, msg: k === 0 ? 'readFirst' : 'read', vars: { x: r.x, need, moves }, args: { i: r.i } };
		need = r.need;
		const msg = k === 0 ? 'first' : r.x < old ? 'hold' : r.x === old ? 'equal' : 'up';
		yield { state: frame(k, k + 1, k, need, moves, 'need'), line: k === 0 ? L.first : L.max, msg, vars: { x: r.x, need, moves }, args: { i: r.i, old } };
		moves = r.moves;
		yield {
			state: frame(k, k + 1, k + 1, need, moves, 'moves'),
			line: L.pay,
			msg: r.cost > 0 ? 'pay' : 'free',
			vars: { x: r.x, need, moves },
			args: { cost: r.cost, part: part(r.i, lang) },
		};
	}
	yield { state: frame(null, x.length, x.length, need, moves), line: L.done, msg: 'done', vars: { need, moves } };
}

export const scanDemo: EngineDemo<number[], ApFrame> = {
	id: 'increasing-array',
	code: SCAN_CODE,
	messages: scanMessages,
	errors: {
		en: { ...apErrors.en, count: `Enter at most ${MAX_N} values.`, range: `Every value must be from 1 to ${MAX_X}.` },
		vi: { ...apErrors.vi, count: `Bạn chỉ nhập tối đa ${MAX_N} giá trị.`, range: `Mỗi giá trị phải nằm trong khoảng từ 1 đến ${MAX_X}.` },
	},
	fields: [
		{
			key: 'x',
			label: { en: 'Array x', vi: 'Mảng x' },
			hint: { en: `1–${MAX_N} integers, each 1–${MAX_X}`, vi: `1–${MAX_N} số nguyên, mỗi số từ 1 đến ${MAX_X}` },
		},
	],
	example: EXERCISE_X,
	random: (rnd) => Array.from({ length: randInt(rnd, 5, 8) }, () => randInt(rnd, 1, 9)),
	format: (x) => ({ x: x.join(' ') }),
	parse: (raw) => parseIntList(raw.x ?? '', { min: 1, max: MAX_X, maxCount: MAX_N }),
	run: scanSteps,
};

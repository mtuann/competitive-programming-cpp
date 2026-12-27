/**
 * Model and visualizer steps of the GCD / LCM page (dp-table engine): extended Euclid exactly as
 * ext_gcd in templates/math/extended-gcd-diophantine.cpp. One table row per recursive call
 * (a, b, a / b going down; x, y filled on the way back up).
 */
import type { Messages, Step } from '../kit/types';
import template from '../../../../../templates/math/extended-gcd-diophantine.cpp?raw';
import { extractBlock, lineFinder } from '../kit/stepper/code';
import { copyTable, emptyTable, type DpTableState } from '../engines/dp-table/dp-table';

export const EXT_CODE = extractBlock(template, 'long long ext_gcd(long long a, long long b');
export const EXAMPLE = { a: 99, b: 78 };

/** C++ integer division and remainder (truncation toward zero). */
const cdiv = (a: number, b: number) => Math.trunc(a / b);

export interface Row {
	a: number;
	b: number;
	q: number | null;
	x: number;
	y: number;
}

/** The recursion as a table: rows[k] = the k-th call, with its returned x, y. Same as ext_gcd. */
export function extRows(a: number, b: number): { rows: Row[]; g: number } {
	const calls: { a: number; b: number }[] = [];
	let A = a;
	let B = b;
	for (;;) {
		calls.push({ a: A, b: B });
		if (B === 0) break;
		[A, B] = [B, A % B];
	}
	const rows: Row[] = calls.map((c) => ({ ...c, q: c.b === 0 ? null : cdiv(c.a, c.b), x: 0, y: 0 }));
	const last = rows[rows.length - 1];
	last.x = last.a >= 0 ? 1 : -1;
	last.y = 0;
	for (let k = rows.length - 2; k >= 0; k--) {
		rows[k].x = rows[k + 1].y;
		rows[k].y = rows[k + 1].x - rows[k].q! * rows[k + 1].y;
	}
	return { rows, g: Math.abs(last.a) };
}

export const gcdBrute = (a: number, b: number) => {
	a = Math.abs(a);
	b = Math.abs(b);
	if (!a || !b) return a + b;
	for (let d = Math.min(a, b); d >= 1; d--) if (a % d === 0 && b % d === 0) return d;
	return 1;
};

/** Number of mod steps of Euclid on (a, b): rows of the table minus the base row. */
export const euclidSteps = (a: bigint, b: bigint) => {
	let s = 0;
	while (b !== 0n) {
		[a, b] = [b, a % b];
		s++;
	}
	return s;
};

/** Lamé: the most Euclid steps for 0 < b < a <= N happen on the largest consecutive Fibonacci pair <= N. */
export function worstPair(N: bigint) {
	let f0 = 1n;
	let f1 = 2n;
	while (f0 + f1 <= N) [f0, f1] = [f1, f0 + f1];
	return { a: f1, b: f0, steps: euclidSteps(f1, f0) };
}

export const messages: Messages = {
	en: {
		call: 'Call ext_gcd({a}, {b}). b ≠ 0, so recurse on (b, a % b) = ({b}, {r}); here a / b = {q}.',
		base: 'b = 0: the gcd is |a| = {g}. Base case: {a}·{xp} + 0·0 = {g}, so x = {x}, y = 0.',
		back: 'Back in ext_gcd({a}, {b}) with x1 = {x1}, y1 = {y1}: x = y1 = {x}, y = x1 − (a / b)·y1 = {x1} − {q}·{y1} = {y}.',
		done: 'Done: gcd({a}, {b}) = {g} and {a}·({x}) + {b}·({y}) = {g}.',
	},
	vi: {
		call: 'Gọi ext_gcd({a}, {b}). b ≠ 0, nên đệ quy với (b, a % b) = ({b}, {r}); ở đây a / b = {q}.',
		base: 'b = 0: ƯCLN là |a| = {g}. Trường hợp cơ sở: {a}·{xp} + 0·0 = {g}, nên x = {x}, y = 0.',
		back: 'Quay về ext_gcd({a}, {b}) với x1 = {x1}, y1 = {y1}: x = y1 = {x}, y = x1 − (a / b)·y1 = {x1} − {q}·{y1} = {y}.',
		done: 'Xong: gcd({a}, {b}) = {g} và {a}·({x}) + {b}·({y}) = {g}.',
	},
};

export const COLS = ['a', 'b', 'a / b', 'x', 'y'];

export function* extGcd(a: number, b: number, code = EXT_CODE): Generator<Step<DpTableState>> {
	const line = lineFinder(code);
	const L = { base: line('if (b == 0)'), baseX: line('x = (a >= 0 ? 1 : -1);'), rec: line('ext_gcd(b, a % b, x1, y1)'), y: line('y = x1 - (a / b) * y1;'), ret: line('return g;') };
	const { rows, g } = extRows(a, b);
	const n = rows.length;
	const cells = emptyTable(n, 5);
	const rowHeaders = rows.map((_, k) => `#${k}`);
	const st = (extra: Partial<DpTableState>): DpTableState => ({ cells: copyTable(cells), rowHeaders, colHeaders: COLS, corner: 'call', ...extra });

	for (let k = 0; k < n; k++) {
		const r = rows[k];
		cells[k][0] = r.a;
		cells[k][1] = r.b;
		if (r.b !== 0) {
			cells[k][2] = r.q!;
			yield {
				state: st({ active: [k, 2], reads: k ? [{ at: [k - 1, 1], label: 'b' }, { at: [k - 1, 0] }] : [], focusRow: k }),
				line: L.rec,
				msg: 'call',
				vars: { a: r.a, b: r.b, 'a / b': r.q!, 'a % b': r.a % r.b },
				args: { r: r.a % r.b, q: r.q! },
			};
		} else {
			cells[k][2] = '—';
			cells[k][3] = r.x;
			cells[k][4] = r.y;
			yield {
				state: st({ active: [k, 3], reads: [{ at: [k, 1], label: 'b = 0' }], marks: { [`${k},4`]: 'active' } }),
				line: L.baseX,
				msg: 'base',
				vars: { a: r.a, b: 0, x: r.x, y: 0 },
				// the product that is really used: x = 1, or -1 when a is negative
				args: { g, xp: r.x < 0 ? `(${r.x})` : r.x },
			};
		}
	}
	for (let k = n - 2; k >= 0; k--) {
		const r = rows[k];
		cells[k][3] = r.x;
		cells[k][4] = r.y;
		yield {
			state: st({
				active: [k, 4],
				marks: { [`${k},3`]: 'active' },
				reads: [
					{ at: [k + 1, 3], label: 'x1' },
					{ at: [k + 1, 4], label: 'y1' },
					{ at: [k, 2], label: 'a/b' },
				],
			}),
			line: L.y,
			msg: 'back',
			vars: { a: r.a, b: r.b, x1: rows[k + 1].x, y1: rows[k + 1].y, x: r.x, y: r.y },
			args: { q: r.q! },
		};
	}
	const r0 = rows[0];
	yield {
		state: st({ path: [[0, 3], [0, 4], [n - 1, 0]] }),
		line: L.ret,
		msg: 'done',
		vars: { g, x: r0.x, y: r0.y },
		args: { a: r0.a, b: r0.b },
	};
}

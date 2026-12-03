/**
 * Static figures of the Bitmask DP page (EN and VI), all built from bitmask.ts: the overview (final
 * table, two routes merging into the answer cell), the step figures of the worked example and the
 * bit picture of `mask | 1 << u`. Every number the prose prints is asserted by bitmask.test.ts.
 */
import { collect, type Lang } from '../kit/types';
import type { DpTableState } from '../engines/dp-table/dp-table';
import type { BitsState } from '../engines/bits/bits';
import { EXAMPLE, bin, hamiltonSteps, legend, rowMasks } from './bitmask';

export const exampleSteps = () => collect(hamiltonSteps(EXAMPLE));

/** Indices of the steps shown in the worked example (language independent). */
export function figureSteps() {
	const s = exampleSteps();
	const find = (msg: string, f: (v: Record<string, string | number>) => boolean) => s.findIndex((st) => st.msg === msg && f({ ...st.vars, ...st.args }));
	const pushes = s.map((st, i) => (st.msg === 'push' && st.args?.nm === '1111' && st.args?.u === 3 ? i : -1)).filter((i) => i >= 0);
	return {
		start: 0,
		first: find('push', (a) => a.m === '0001' && a.u === 1),
		skip: find('skip', (a) => a.m === '0111'),
		merge: pushes[pushes.length - 1],
		end: s.length - 1,
		total: s.length,
		pushes: s.filter((st) => st.msg === 'push').length,
		skips: s.filter((st) => st.msg === 'skip').length,
	};
}

/** Overview: the final table, the two states that flow into the answer cell dp[1111][3]. */
export function overview(lang: Lang): { state: DpTableState; legend: ReturnType<typeof legend> } {
	const last = exampleSteps().at(-1)!.state;
	const rows = rowMasks(EXAMPLE.n);
	const r = rows.indexOf(0b0111);
	const ans: [number, number] = [rows.length - 1, 3];
	const state: DpTableState = {
		...last,
		path: [ans],
		marks: { [`${r},1`]: 'visited', [`${r},2`]: 'visited' },
		arrows: [
			{ from: [r, 1], to: ans, label: '×1', mark: 'done' },
			{ from: [r, 2], to: ans, label: '×1', mark: 'done' },
		],
	};
	const l = legend(lang);
	return { state, legend: [l[1], l[3], l[4]] };
}

/** `nmask = mask | 1 << u` for mask = 0011 (cities 1, 2) and u = 2 (city 3). */
export function orFigure(): BitsState {
	return {
		width: 4,
		rows: [
			{ label: 'mask', value: 0b0011 },
			{ label: '1 << u', value: 0b0100, setMark: 'active' },
			{ label: 'nmask', value: 0b0111, result: true, bitMarks: { 2: 'active' } },
		],
	};
}

export const binExample = (m: number) => bin(m, EXAMPLE.n);

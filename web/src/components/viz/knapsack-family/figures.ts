/**
 * Static figures of the Knapsack Family page (EN and VI), all picked from the generators in knapsack.ts:
 * the 2D 0/1 table of the worked example, the 1D downward and upward passes, and the counterexample
 * (0/1 code with an upward loop). Every number the prose prints is asserted by knapsack.test.ts.
 */
import { collect, type Lang, type Step } from '../kit/types';
import type { Mark } from '../kit/marks';
import { cellMarks, type DpTableState } from '../engines/dp-table/dp-table';
import { EXAMPLE, ONE, row1dSteps, rowLegend, table2d, type Items, type Mode } from './knapsack';

export const tableSteps = (lang: Lang) => collect(table2d(EXAMPLE, lang));
export const rowSteps = (lang: Lang, mode: Mode, items: Items = EXAMPLE) => collect(row1dSteps(items, mode, lang));

const find = (s: Step<DpTableState>[], msg: string[], i: number, j: number) =>
	s.findIndex((st) => msg.includes(st.msg) && st.vars?.i === i && st.vars?.j === j);

/** Indices of the steps shown in the worked example and the counterexample (language independent). */
export function figureSteps() {
	const t = tableSteps('en');
	const down = rowSteps('en', 'down');
	const up = rowSteps('en', 'up');
	const wrong = rowSteps('en', 'wrong', ONE);
	return {
		t26: find(t, ['t.cell', 't.skip'], 2, 6),
		t36: find(t, ['t.cell', 't.skip'], 3, 6),
		tEnd: t.length - 1,
		tTotal: t.length,
		down36: find(down, ['r.cell'], 3, 6),
		down34: find(down, ['r.cell'], 3, 4),
		up34: find(up, ['r.cell'], 3, 4),
		upEnd: up.length - 1,
		upTotal: up.length,
		downTotal: down.length,
		wrong6: find(wrong, ['r.cell'], 1, 6),
	};
}

/** Legend of a static 1D figure: only the marks the frame draws (plus green when an arrow is the chosen option). */
export function rowFigureLegend(step: Step<DpTableState>, lang: Lang, mode: Mode) {
	const used = new Set<Mark>(Object.values(cellMarks(step.state)));
	if (step.state.reads?.some((r) => r.chosen)) used.add('done');
	return rowLegend(lang, mode).filter((x) => used.has(x.mark));
}

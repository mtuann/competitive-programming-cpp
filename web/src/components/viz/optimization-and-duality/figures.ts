/**
 * Static figures and printed numbers of the Optimization And Duality page (EN and VI import the same functions).
 * Flow figures are steps of flowDualSteps (flow-dual.ts) on NET; the game figure is the last steps of gameSteps
 * (game.ts) on EXAMPLE; the counterexample table is the fractional matching / cover of a triangle.
 * figures.test.ts asserts every number the page prints.
 */
import { collect, type Lang } from '../kit/types';
import type { DpTableState } from '../engines/dp-table/dp-table';
import { cellMarks } from '../engines/dp-table/dp-table';
import { flowDualFrames } from './flow-dual';
import { EXAMPLE, gameSteps } from './game';
import { gameLegend } from './legend';

export const flowFrames = () => flowDualFrames();

export const gameExampleSteps = () => collect(gameSteps(EXAMPLE));
export function gameFrames(S = gameExampleSteps()) {
	const at = (msg: string) => S.findIndex((s) => s.msg === msg);
	return { matrix: at('matrix'), lp: at('lp'), dual: at('dual'), rowcheck: at('rowcheck'), colcheck: at('colcheck'), slack: S.length - 1, total: S.length };
}
export function gameStepLegend(at: number, lang: Lang, S = gameExampleSteps()) {
	const used = new Set(Object.values(cellMarks(S[at].state)));
	return gameLegend[lang].filter((it) => used.has(it.mark));
}

/** Triangle a, b, c: the matching LP and the vertex-cover LP both have optimum 3/2, the integer optima 1 and 2. */
export function triangleState(lang: Lang): DpTableState {
	const t = lang === 'en' ? { lp: 'LP optimum', int: 'integer optimum' } : { lp: 'tối ưu LP', int: 'tối ưu nguyên' };
	return {
		cells: [
			['1/2', '1/2', '1/2', '3/2', '1'],
			['1/2', '1/2', '1/2', '3/2', '2'],
		],
		rowHeaders: [lang === 'en' ? 'matching x_e' : 'cặp ghép x_e', lang === 'en' ? 'cover y_v' : 'phủ đỉnh y_v'],
		colHeaders: ['ab / a', 'bc / b', 'ca / c', t.lp, t.int],
		corner: lang === 'en' ? 'triangle' : 'tam giác',
		marks: { '0,3': 'done', '1,3': 'done', '0,4': 'bad', '1,4': 'bad' },
	};
}
export function triangleLegend(lang: Lang) {
	return lang === 'en'
		? [
				{ mark: 'done' as const, label: 'LP optima are equal (strong duality)' },
				{ mark: 'bad' as const, label: 'integer optima differ (not bipartite)' },
			]
		: [
				{ mark: 'done' as const, label: 'hai tối ưu LP bằng nhau (đối ngẫu mạnh)' },
				{ mark: 'bad' as const, label: 'hai tối ưu nguyên khác nhau (không hai phía)' },
			];
}

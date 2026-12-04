/**
 * Figures and printed numbers of the Floor Sum page (EN and VI import the same functions).
 * Step indices are searched in the demo's run, never typed by hand; floor-sum.test.ts asserts every number.
 */
import { collect } from '../kit/types';
import { COUNTER, EXAMPLE, brute, counterDemo, counterRows, floorSumDemo, heights, overviewDemo, trace } from './floor-sum';

export { floorSumDemo, overviewDemo, counterDemo };

/** Step indices of the worked example f(6, 5, 4, 3). */
export function workedSteps() {
	const s = collect(floorSumDemo.run(EXAMPLE, 'en'));
	const nth = (msg: string, k: number) => s.map((x, i) => (x.msg === msg ? i : -1)).filter((i) => i >= 0)[k];
	return { start: 0, swap1: nth('swap', 0), reduceA: nth('reduceA', 0), swap2: nth('swap', 1), reduceB: nth('reduceB', 0), done: s.length - 1, total: s.length };
}

/** Numbers printed on the page. */
export function workedNumbers() {
	const t = trace(EXAMPLE);
	return {
		heights: heights(EXAMPLE),
		answer: t.answer,
		brute: brute(EXAMPLE),
		instances: [EXAMPLE, ...t.events.filter((e) => e.kind === 'swap').map((e) => (e.kind === 'swap' ? e.next : EXAMPLE))],
		adds: t.events.filter((e) => e.kind === 'reduceA' || e.kind === 'reduceB').map((e) => (e.kind === 'reduceA' || e.kind === 'reduceB' ? e.add : 0)),
		ymax: t.events.filter((e) => e.kind === 'swap' || e.kind === 'stop').map((e) => (e.kind === 'swap' || e.kind === 'stop' ? e.ymax : 0)),
		counterRows: counterRows(COUNTER),
		counterTrue: brute(COUNTER),
	};
}

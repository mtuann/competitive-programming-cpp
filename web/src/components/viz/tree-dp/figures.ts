/**
 * Figures of the Tree DP page (EN and VI import the same functions). Every frame is one step of a tree-ops run
 * on the worked example, picked by what happens in it; figures.test.ts asserts every number the page prints.
 */
import { collect } from '../kit/types';
import type { TOStep } from '../engines/tree-ops/types';
import { EXAMPLE, matchingDef, matchingRun, oneStateDef } from './matching';

export { EXAMPLE, matchingDef, matchingRun, oneStateDef };

export function matchingSteps(): TOStep[] {
	return collect(matchingDef.run(EXAMPLE, {}), 2000);
}

/** Step indices of the worked example, in page order (args are page labels 1..n). */
export function matchingFrames() {
	const st = matchingSteps();
	const at = (u: number) => st.findIndex((s) => (s.msg === 'node' || s.msg === 'leaf') && s.args?.u === u);
	return { order: 0, leaf8: at(8), four: at(4), five: at(5), three: at(3), root: at(1), done: st.length - 1, count: st.length };
}

/**
 * How Far It Scales (CSES limits n = 2 * 10^5). Stack: 80 bytes per pending dfs(u, parent) call, measured
 * with clang -O2 and -O0 on macOS (the 8 MB default stack crashed at this depth); the arrays of the
 * iterative version are counted at 4 bytes per int and 24 bytes per empty std::vector header.
 */
export function scaleNumbers(n = 200000) {
	const frame = 80;
	const stack = n * frame; // a path: n pending calls
	const adjBytes = (n + 1) * 24 + 2 * (n - 1) * 4; // headers + every edge stored twice
	const intArrays = 3 * (n + 1) * 4 + n * 4; // parent, skip, take of size n + 1, order of size n
	return { n, frame, stack, adjBytes, intArrays, total: adjBytes + intArrays };
}

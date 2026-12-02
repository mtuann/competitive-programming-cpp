/**
 * Numbers of the interactive problems page (EN and VI), computed from interactive-problems.ts so every number
 * printed on the page comes from code (asserted in figures.test.ts).
 */
import { collect } from '../kit/types';
import { BUDGET, EXAMPLE_BITS, EXAMPLE_K, ceilLog2, kthRun, play } from './interactive-problems';

/** The worked example: hidden array, k, the rounds, the step indices used as static figures. */
export function worked() {
	const p = play(EXAMPLE_BITS, EXAMPLE_K);
	const steps = collect(kthRun({ bits: EXAMPLE_BITS, k: EXAMPLE_K }, 'en'));
	const zeros = EXAMPLE_BITS.map((b, i) => (b === 0 ? i + 1 : 0)).filter(Boolean);
	return {
		n: EXAMPLE_BITS.length,
		zeros,
		rounds: p.rounds,
		answer: p.answer,
		want: p.want,
		steps: steps.length,
		firstAsk: steps.findIndex((s) => s.msg === 'ask'),
		firstNarrow: steps.findIndex((s) => s.msg === 'yes' || s.msg === 'no'),
		firstYes: steps.findIndex((s) => s.msg === 'yes'),
		last: steps.length - 1,
		// mistake: '> k' instead of '>= k' finds the first m with k + 1 zeros
		offByOne: play(EXAMPLE_BITS, EXAMPLE_K + 1).answer,
	};
}

/** How Far It Scales: CF 1520F1 (n <= 2e5, 20 queries) and F2 (t <= 1e4 searches, 6e4 queries in total). */
export function scaling() {
	const n = 200000;
	return {
		n,
		budget: BUDGET,
		queries: ceilLog2(n),
		linear: n,
		f2Searches: 10000,
		f2Naive: 10000 * ceilLog2(n),
		f2Budget: 60000,
		interactorBytes: 4 * (n + 1),
		lowerBound: ceilLog2(n),
	};
}

/** Guided exercise answers. */
export function exercise() {
	const allOnesButLast = play([1, 1, 1, 1, 1, 1, 1, 0], 1);
	const firstZero = play([0, 1, 1, 1, 1, 1, 1, 1], 1);
	const k1 = play(EXAMPLE_BITS, 1);
	const k7 = play(EXAMPLE_BITS, 7);
	return {
		lastQueries: allOnesButLast.rounds.map((r) => r.m),
		lastAnswer: allOnesButLast.answer,
		firstQueries: firstZero.rounds.map((r) => r.m),
		k1: k1.answer,
		k1Queries: k1.rounds.length,
		k7: k7.answer,
		k7Queries: k7.rounds.length,
		n17Left: play([0, ...Array(16).fill(1)], 1).rounds.length,
		n17Right: play([...Array(16).fill(1), 0], 1).rounds.length,
		n16: ceilLog2(16),
		n17: ceilLog2(17),
	};
}

/**
 * Figures and printed numbers of the Multiplicative Weights page (EN and VI import the same functions).
 * The step figures are steps of hedgeSteps (hedge.ts, the rules of struct Hedge in templates/advanced/hedge.cpp);
 * figures.test.ts asserts every number the page prints.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang } from '../kit/types';
import { EXAMPLE, hedgeSteps, messages, regretBound, runHedge } from './hedge';

export { EXAMPLE, messages as hedgeMessages };

export const hedgeLegend = (lang: Lang) =>
	lang === 'en'
		? [
				{ mark: 'done' as Mark, label: 'largest probability, no loss this round' },
				{ mark: 'bad' as Mark, label: 'largest probability, but it lost' },
				{ mark: 'muted' as Mark, label: 'expert that lost this round' },
				{ mark: 'active' as Mark, label: 'expected loss of the round' },
			]
		: [
				{ mark: 'done' as Mark, label: 'xác suất lớn nhất, vòng này không mất' },
				{ mark: 'bad' as Mark, label: 'xác suất lớn nhất nhưng bị mất' },
				{ mark: 'muted' as Mark, label: 'chuyên gia bị mất ở vòng này' },
				{ mark: 'active' as Mark, label: 'mất mát kỳ vọng của vòng' },
			];

export const exampleSteps = (lang: Lang) => collect(hedgeSteps(EXAMPLE.rounds, EXAMPLE.eta, lang));

/** Numbers of the worked example. */
export function workedNumbers() {
	const rows = runHedge(EXAMPLE.rounds, EXAMPLE.eta);
	const last = rows[rows.length - 1];
	const best = Math.min(...last.L);
	const n = EXAMPLE.rounds[0].length;
	const T = EXAMPLE.rounds.length;
	return {
		p: rows.map((r) => r.p),
		expected: rows.map((r) => r.expected),
		alg: last.alg,
		L: last.L,
		best,
		regret: last.alg - best,
		bound: regretBound(n, T, EXAMPLE.eta),
		steps: rows.length + 2,
	};
}

/* ------------------------------------------------------------------ the adversary against every deterministic rule */

const CX = {
	en: {
		rows: ['expert 1 says', 'expert 2 says', 'outcome', 'majority guesses', 'Hedge P(wrong)'],
		bad: 'the deterministic majority is wrong',
		caption:
			'Expert 1 always says 0, expert 2 always says 1, and the outcomes alternate 1, 0, 1, 0, … Each expert is wrong 3 times in 6 rounds. The weighted majority (ties go to 0) is wrong every time: on a tie it says 0 and the outcome is 1; after that expert 2 leads and the outcome is 0. Hedge with eta = ln 2 errs with probability 1/2 on ties and 2/3 when one expert leads: 3.5 expected mistakes.',
	},
	vi: {
		rows: ['chuyên gia 1 nói', 'chuyên gia 2 nói', 'kết quả', 'đa số đoán', 'Hedge P(sai)'],
		bad: 'đa số tất định đoán sai',
		caption:
			'Chuyên gia 1 luôn nói 0, chuyên gia 2 luôn nói 1, còn kết quả lần lượt là 1, 0, 1, 0, … Mỗi chuyên gia sai 3 lần trong 6 vòng. Đa số có trọng số (hòa thì chọn 0) sai mọi vòng: khi hòa nó nói 0 và kết quả là 1; sau đó chuyên gia 2 dẫn trước và kết quả là 0. Hedge với eta = ln 2 sai với xác suất 1/2 khi hòa và 2/3 khi có một chuyên gia dẫn trước: kỳ vọng 3.5 lần sai.',
	},
} satisfies Record<Lang, Record<string, string | string[]>>;

/** Two experts "always 0" / "always 1", outcomes 1, 0, 1, 0, ... (the adversary of the deterministic lower bound). */
export function adversaryTable(lang: Lang, T = 6) {
	const t = CX[lang];
	const outcome = Array.from({ length: T }, (_, i) => (i % 2 === 0 ? 1 : 0));
	const wrong = [0, 0];
	const guess: number[] = [];
	const pWrong: number[] = [];
	for (let r = 0; r < T; r++) {
		const w = wrong.map((x) => Math.pow(0.5, x)); // weights 2^-mistakes (eta = ln 2)
		guess.push(w[1] > w[0] ? 1 : 0);
		const p = [w[0] / (w[0] + w[1]), w[1] / (w[0] + w[1])];
		pWrong.push(outcome[r] === 1 ? p[0] : p[1]);
		wrong[0] += outcome[r] !== 0 ? 1 : 0;
		wrong[1] += outcome[r] !== 1 ? 1 : 0;
	}
	const majority = guess.filter((g, r) => g !== outcome[r]).length;
	const hedge = pWrong.reduce((a, b) => a + b, 0);
	const marks: Record<string, Mark> = {};
	guess.forEach((g, r) => g !== outcome[r] && (marks[`3,${r}`] = 'bad'));
	return {
		state: {
			cells: [
				[...Array(T).fill(0), wrong[0]],
				[...Array(T).fill(1), wrong[1]],
				[...outcome, ''],
				[...guess, majority],
				[...pWrong.map((x) => x.toFixed(2)), hedge.toFixed(2)],
			],
			rowHeaders: t.rows,
			colHeaders: [...outcome.map((_, i) => `t=${i + 1}`), 'Σ'],
			marks,
		},
		legend: [{ mark: 'bad' as Mark, label: t.bad }],
		caption: t.caption,
		majority,
		hedge,
		best: Math.min(...wrong),
	};
}

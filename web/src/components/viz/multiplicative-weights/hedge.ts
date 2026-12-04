/**
 * Model and visualizer steps of the Multiplicative Weights page (dp-table engine): struct Hedge of
 * templates/advanced/hedge.cpp run round by round. Row t of the table is round t: the distribution p_t that Hedge
 * plays BEFORE it sees the losses, the loss vector of the round, the expected loss <p_t, l_t>, and the running totals
 * of the algorithm and of the best expert. With eta = ln 2 every weight is a power of 1/2, so the page can check the
 * numbers by hand.
 */
import type { Lang, Messages, Step } from '../kit/types';
import type { Mark } from '../kit/marks';
import template from '../../../../../templates/advanced/hedge.cpp?raw';
import { extractBlock, lineFinder } from '../kit/stepper/code';
import type { DpTableState } from '../engines/dp-table/dp-table';

export const CODE = extractBlock(template, 'struct Hedge');

/** The page's example: 4 experts, 6 rounds, eta = ln 2; rounds[t][i] = loss of expert i in round t. */
export const EXAMPLE = {
	eta: Math.LN2,
	rounds: [
		[1, 0, 0, 1],
		[0, 1, 0, 1],
		[0, 1, 1, 0],
		[0, 0, 1, 1],
		[0, 1, 1, 0],
		[0, 0, 1, 1],
	],
};

export interface HedgeRow {
	/** Distribution played in this round (before the losses). */
	p: number[];
	loss: number[];
	/** <p, loss>. */
	expected: number;
	/** Running total of the expected losses after this round. */
	alg: number;
	/** Cumulative losses after this round. */
	L: number[];
}

export function hedgeProbs(L: number[], eta: number): number[] {
	const best = Math.min(...L);
	const w = L.map((x) => Math.exp(-eta * (x - best)));
	const s = w.reduce((a, b) => a + b, 0);
	return w.map((x) => x / s);
}

export function runHedge(rounds: number[][], eta: number): HedgeRow[] {
	const n = rounds[0].length;
	const L = Array(n).fill(0);
	let alg = 0;
	return rounds.map((loss) => {
		const p = hedgeProbs(L, eta);
		const expected = p.reduce((a, x, i) => a + x * loss[i], 0);
		alg += expected;
		loss.forEach((x, i) => (L[i] += x));
		return { p, loss, expected, alg, L: [...L] };
	});
}

/** The regret bound of the page: ln n / eta + eta T / 2 (losses in [0, 1], eta fixed in advance). */
export const regretBound = (n: number, T: number, eta: number) => Math.log(n) / eta + (eta * T) / 2;

export const f2 = (x: number) => x.toFixed(2);
const f3 = (x: number) => x.toFixed(3);

export const messages: Messages = {
	en: {
		init: 'Hedge with n = {n} experts, T = {T} rounds, eta = {eta}. Every cumulative loss L_i starts at 0, so the first distribution is uniform.',
		round:
			't = {t}: Hedge plays p = ({p}) BEFORE it sees the losses. The losses are ({l}), so its expected loss is <p, l> = {e}. New cumulative losses L = ({L}); the experts that lost get a smaller weight e^(-eta L_i) next round.',
		done: 'After T = {T} rounds: Hedge lost {alg} in expectation, the best expert {best}. Regret {reg} <= ln n / eta + eta T / 2 = {bound}.',
	},
	vi: {
		init: 'Hedge với n = {n} chuyên gia, T = {T} vòng, eta = {eta}. Mọi tổng mất mát L_i bắt đầu bằng 0 nên phân phối đầu tiên là đều.',
		round:
			't = {t}: Hedge chơi p = ({p}) TRƯỚC khi thấy mất mát. Mất mát là ({l}), nên mất mát kỳ vọng là <p, l> = {e}. Tổng mất mát mới L = ({L}); chuyên gia nào vừa mất sẽ có trọng số e^(-eta L_i) nhỏ hơn ở vòng sau.',
		done: 'Sau T = {T} vòng: Hedge mất {alg} theo kỳ vọng, chuyên gia tốt nhất mất {best}. Độ hối tiếc {reg} <= ln n / eta + eta T / 2 = {bound}.',
	},
};

export function header(n: number, lang: Lang): string[] {
	const e = lang === 'en' ? 'p' : 'p';
	return [
		lang === 'en' ? 'losses' : 'mất mát',
		...Array.from({ length: n }, (_, i) => `${e}${i + 1}`),
		'<p,l>',
		'ALG',
		lang === 'en' ? 'best L' : 'L nhỏ nhất',
	];
}

export function* hedgeSteps(rounds: number[][], eta: number, lang: Lang): Generator<Step<DpTableState>> {
	const line = lineFinder(CODE);
	const n = rounds[0].length;
	const T = rounds.length;
	const rows = runHedge(rounds, eta);
	const cells: (string | number | null)[][] = Array.from({ length: T }, () => Array<string | number | null>(n + 4).fill(null));
	const rowHeaders = rounds.map((_, i) => `t=${i + 1}`);
	const colHeaders = header(n, lang);
	const base = (): DpTableState => ({ cells: cells.map((r) => [...r]), rowHeaders, colHeaders, corner: '' });
	yield { state: base(), line: line('Hedge(int n_'), msg: 'init', vars: { t: 0, ALG: '0' }, args: { n, T, eta: f3(eta) } };
	for (let t = 0; t < T; t++) {
		const r = rows[t];
		const best = Math.min(...r.L);
		cells[t][0] = r.loss.join(' ');
		r.p.forEach((x, i) => (cells[t][i + 1] = f2(x)));
		cells[t][n + 1] = f2(r.expected);
		cells[t][n + 2] = f2(r.alg);
		cells[t][n + 3] = best;
		const marks: Record<string, Mark> = {};
		const pmax = Math.max(...r.p);
		r.p.forEach((x, i) => {
			if (x === pmax) marks[`${t},${i + 1}`] = 'done';
			if (r.loss[i] > 0) marks[`${t},${i + 1}`] = x === pmax ? 'bad' : 'muted';
		});
		yield {
			state: { ...base(), active: [t, n + 1], marks },
			line: line('expected += p[i] * loss[i];'),
			msg: 'round',
			vars: { t: t + 1, ALG: f2(r.alg) },
			args: { t: t + 1, p: r.p.map(f2).join(', '), l: r.loss.join(', '), e: f2(r.expected), L: r.L.join(', ') },
		};
	}
	const last = rows[T - 1];
	const best = Math.min(...last.L);
	yield {
		state: base(),
		line: line('return expected;'),
		msg: 'done',
		vars: { t: T, ALG: f2(last.alg) },
		args: { T, alg: f2(last.alg), best, reg: f2(last.alg - best), bound: f2(regretBound(n, T, eta)) },
	};
}

/** Parse "eta; r1 r2 ..." where eta is a number in (0, 5] or "ln2", and each round is a string of 1..6 digits 0/1
 *  (one per expert, all of the same length), 1..10 rounds. */
export function parseHedge(s: string): { eta: number; rounds: number[][] } | null {
	const parts = s.split(';');
	if (parts.length !== 2) return null;
	const e = parts[0].trim().toLowerCase();
	const eta = e === 'ln2' || e === 'ln 2' ? Math.LN2 : e === '' ? NaN : Number(e);
	if (!Number.isFinite(eta) || eta <= 0 || eta > 5) return null;
	const toks = parts[1].trim().split(/[\s,]+/).filter(Boolean);
	if (toks.length < 1 || toks.length > 10) return null;
	const n = toks[0].length;
	if (n < 1 || n > 6 || !toks.every((x) => x.length === n && /^[01]+$/.test(x))) return null;
	return { eta, rounds: toks.map((x) => [...x].map(Number)) };
}

export const EXAMPLE_TEXT = `ln2; ${EXAMPLE.rounds.map((r) => r.join('')).join(' ')}`;

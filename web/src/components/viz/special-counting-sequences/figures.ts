/**
 * Static figures and computed numbers of the Special Counting Sequences page (EN and VI share them).
 * Every number the page prints is computed here and asserted in seq.test.ts.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang } from '../kit/types';
import type { ApFrame, ApRow } from '../engines/array-pointers/types';
import { cellMarks, type DpTableState } from '../engines/dp-table/dp-table';
import {
	EXAMPLE,
	ballotSteps,
	balances,
	bellBig,
	binomBig,
	catalanBig,
	derangementsBig,
	eulerianBig,
	factorialBig,
	firstTouch,
	isValid,
	lastFitting,
	partitionsBig,
	reflect,
	stirling1Big,
	stirling2Big,
	wordsWith,
} from './seq';

const T = {
	en: {
		valid: 'valid',
		bad: 'bad: dips to −1',
		image: 'after flipping the rest',
		bal: 'balance',
		legValid: 'balance ≥ 0',
		legTouch: 'first time at −1',
		legFlip: 'flipped bracket',
		legBelow: 'below zero',
	},
	vi: {
		valid: 'đúng',
		bad: 'sai: chạm −1',
		image: 'sau khi lật phần còn lại',
		bal: 'độ cân bằng',
		legValid: 'độ cân bằng ≥ 0',
		legTouch: 'lần đầu chạm −1',
		legFlip: 'dấu ngoặc bị lật',
		legBelow: 'dưới 0',
	},
};

/** A word as one row (brackets) plus its balance row underneath. */
function wordRows(word: string, title: string, lang: Lang, flipFrom = -1): ApRow[] {
	const t = firstTouch(word);
	const b = balances(word);
	const marks: Record<number, Mark | undefined> = {};
	const bmarks: Record<number, Mark | undefined> = {};
	[...word].forEach((_, i) => {
		if (flipFrom >= 0 && i >= flipFrom) marks[i] = 'active';
		bmarks[i] = b[i] < 0 ? 'bad' : 'visited';
	});
	if (t >= 0 && flipFrom < 0) bmarks[t] = 'bad';
	if (t >= 0 && flipFrom < 0) marks[t] = 'bad';
	return [
		{ title, values: [...word], marks, indexBase: 1 },
		{ title: T[lang].bal, values: b.map((x) => (x < 0 ? `−${-x}` : String(x))), marks: bmarks, indexBase: null },
	];
}

/** Overview: a valid word, a bad word and its reflection (n = 6). */
export const OVERVIEW_WORDS = { valid: '(())()', bad: '())(()' };
export function overview(lang: Lang): ApFrame {
	const { valid, bad } = OVERVIEW_WORDS;
	const t = firstTouch(bad);
	return {
		rows: [
			...wordRows(valid, `${T[lang].valid}: ${valid}`, lang),
			...wordRows(bad, `${T[lang].bad}: ${bad}`, lang),
			...wordRows(reflect(bad), `${T[lang].image}: ${reflect(bad)}`, lang, t + 1),
		],
		legend: [
			{ mark: 'visited', label: T[lang].legValid },
			{ mark: 'bad', label: `${T[lang].legTouch} / ${T[lang].legBelow}` },
			{ mark: 'active', label: T[lang].legFlip },
		],
	};
}

/** Step figure: three more bad words of length 6 and their images. */
export const REFLECT_WORDS = [')()()(', '()))((', '(()))('];
export function reflectionFrame(lang: Lang): ApFrame {
	const rows: ApRow[] = [];
	for (const w of REFLECT_WORDS) {
		const r = reflect(w);
		rows.push({ title: `${w} → ${r}`, values: [...r], marks: Object.fromEntries([...r].map((_, i) => [i, i > firstTouch(w) ? 'active' : 'bad'])) as Record<number, Mark>, indexBase: null });
	}
	return {
		rows,
		legend: [
			{ mark: 'bad', label: lang === 'en' ? 'kept: up to the first −1' : 'giữ nguyên: đến lần đầu chạm −1' },
			{ mark: 'active', label: T[lang].legFlip },
		],
	};
}

/* ---------- the ballot table (dp-table engine) ---------- */

export const exampleSteps = () => collect(ballotSteps(EXAMPLE));

/** Indices of the worked-example figures: after column 2, after column 4, the final answer. */
export function stepIndex() {
	const steps = exampleSteps();
	const lastOfCol = (i: number) => steps.map((s) => s.vars?.i).lastIndexOf(i);
	const cell = (i: number, h: number) => steps.findIndex((s) => s.vars?.i === i && s.vars?.h === h);
	return { col2: lastOfCol(2), col4: lastOfCol(4), c20: cell(2, 0), c31: cell(3, 1), c51: cell(5, 1), final: steps.length - 1, total: steps.length };
}

export const ballotLegend = {
	en: [
		{ mark: 'active', label: 'cell being computed' },
		{ mark: 'visited', label: 'cells it reads' },
		{ mark: 'done', label: 'the answer dp[n][0]' },
	],
	vi: [
		{ mark: 'active', label: 'ô đang tính' },
		{ mark: 'visited', label: 'các ô được đọc' },
		{ mark: 'done', label: 'đáp án dp[n][0]' },
	],
} as const;

export function legendOf(stepsIn: { state: DpTableState }[], lang: Lang) {
	const used = new Set<string>();
	for (const s of stepsIn) for (const m of Object.values(cellMarks(s.state))) used.add(m);
	return ballotLegend[lang].filter((it) => used.has(it.mark)).map((it) => ({ ...it }));
}
export const legendAt = (stepsIn: { state: DpTableState }[], at: number, lang: Lang) => legendOf([stepsIn.at(at)!], lang);

/* ---------- numbers ---------- */

/** The worked example: n = 6, m = 3. */
export function exampleNumbers() {
	const all = wordsWith(6, 3);
	const bad = all.filter((w) => !isValid(w));
	const images = new Set(bad.map(reflect));
	const twoOpen = wordsWith(6, 2);
	return {
		all: all.length,
		bad: bad.length,
		good: all.length - bad.length,
		imagesDistinct: images.size,
		imagesAreTwoOpen: twoOpen.every((w) => images.has(w)) && images.size === twoOpen.length,
		c63: Number(binomBig(6, 3)),
		c64: Number(binomBig(6, 4)),
		validWords: all.filter(isValid),
		overviewImage: reflect(OVERVIEW_WORDS.bad),
		reflectImages: REFLECT_WORDS.map(reflect),
		depth2: 4,
	};
}

/** Every limit the page derives (How Far It Scales). */
export function scaleNumbers() {
	const N = 60;
	const cat = Array.from({ length: N }, (_, m) => catalanBig(m));
	const S2 = stirling2Big(N);
	const S1 = stirling1Big(30);
	const E = eulerianBig(30);
	const bell = bellBig(N);
	const D = derangementsBig(40);
	const P = partitionsBig(420);
	const F = factorialBig(30);
	const lastCat = lastFitting(cat);
	const lastBell = lastFitting(bell);
	const lastP = lastFitting(P);
	const tri = (n: number) => ((n + 1) * (n + 2)) / 2;
	return {
		lastCat,
		catValue: cat[lastCat].toString(),
		lastBell,
		bellValue: bell[lastBell].toString(),
		lastS2Row: lastFitting(S2.slice(0, 40)),
		lastS1Row: lastFitting(S1),
		lastEulerRow: lastFitting(E),
		lastD: lastFitting(D),
		dValue: D[lastFitting(D)].toString(),
		lastP,
		pValue: P[lastP].toString(),
		lastFact: lastFitting(F),
		// memory at the real limits
		factBytes1e6: 2 * 8 * (1_000_000 + 1),
		dpFullBytes1e6: 8 * (1_000_000 + 1) * (500_000 + 2),
		dpRollingBytes1e6: 2 * 8 * (500_000 + 2), // two rows of n/2 + 2 cells
		bruteOps1e6: (1_000_000 / 2) * 1_000_000,
		s2SquareInt: 5001 * 5001 * 4,
		s2SquareLL: 5001 * 5001 * 8,
		s2JaggedInt: tri(5000) * 4,
		s2JaggedLL: tri(5000) * 8,
		s2Row: 5001 * 8,
		pentagonalTerms5e5: pentagonalCount(500_000),
	};
}

/** Number of generalized pentagonal numbers <= n (the terms of one step of the pentagonal recurrence). */
export function pentagonalCount(n: number): number {
	let c = 0;
	for (let k = 1; ; k++) {
		const g1 = (k * (3 * k - 1)) / 2;
		const g2 = (k * (3 * k + 1)) / 2;
		if (g1 > n) break;
		c++;
		if (g2 <= n) c++;
	}
	return c;
}

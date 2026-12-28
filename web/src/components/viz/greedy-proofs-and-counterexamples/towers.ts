/**
 * Towers (CSES 1073) for the array-pointers engine, plus the exact models the Greedy Proofs And
 * Counterexamples page prints: the candidate greedy rules, an exhaustive brute force, the longest
 * non-decreasing subsequence, and the chain the greedy builds (its own lower-bound certificate).
 * The code panel is cut from the repository solution, so the highlighted lines are the solution's own.
 */
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import solution from '../../../../../solutions/foundations/greedy-proofs-and-counterexamples/towers.cpp?raw';
import { extractBlock, lineFinder, parseIntList, randInt, type EngineDemo } from '../kit/stepper/demo';
import { apErrors } from '../engines/array-pointers/labels';
import type { ApFrame } from '../engines/array-pointers/types';

export const TOWERS_CODE = extractBlock(solution, 'multiset<int> tops;', 'cout << tops.size()', true);

/** The CSES sample (answer 2); the smallest inputs that break the "largest top" and "tallest tower" rules. */
export const SAMPLE = [3, 8, 2, 1, 5];
export const BREAKER = [2, 3, 1, 2];
export const TALL_BREAKER = [2, 4, 3, 1, 2];

/**
 * Candidate rules for "which tower does the cube go on?" (a new tower when the rule finds none):
 * - smallest: the smallest top strictly larger than the cube (the correct greedy; the solution's upper_bound);
 * - largest:  the largest top, if it is larger than the cube;
 * - tallest:  the tower with the most cubes among those whose top is larger (ties: the oldest);
 * - first:    the oldest tower whose top is larger (the same choice as `smallest`, see `topsStaySorted`);
 * - ge:       the smallest top >= the cube (lower_bound: an illegal move, equal cubes stacked).
 */
export type Rule = 'smallest' | 'largest' | 'tallest' | 'first' | 'ge';
export const RULES: Rule[] = ['smallest', 'largest', 'tallest', 'first', 'ge'];

export interface Run {
	/** Towers in creation order, each listed bottom to top. */
	towers: number[][];
	/** 0-based tower of each cube. */
	tower: number[];
	count: number;
}

export function simulate(a: number[], rule: Rule): Run {
	const towers: number[][] = [];
	const tower: number[] = [];
	for (const k of a) {
		const fits = towers.map((t, j) => ({ j, top: t[t.length - 1] })).filter(({ top }) => (rule === 'ge' ? top >= k : top > k));
		let pick = -1;
		if (fits.length) {
			if (rule === 'smallest' || rule === 'ge') pick = fits.reduce((p, q) => (q.top < p.top ? q : p)).j;
			else if (rule === 'largest') pick = fits.reduce((p, q) => (q.top > p.top ? q : p)).j;
			else if (rule === 'tallest') pick = fits.reduce((p, q) => (towers[q.j].length > towers[p.j].length ? q : p)).j;
			else pick = fits[0].j;
		}
		if (pick < 0) {
			towers.push([k]);
			pick = towers.length - 1;
		} else towers[pick].push(k);
		tower.push(pick);
	}
	return { towers, tower, count: towers.length };
}

/** Exhaustive search over every legal placement (the kit's towers.brute.cpp in TypeScript). */
export function brute(a: number[]): number {
	let best = a.length + 1;
	const tops: number[] = [];
	const go = (i: number) => {
		if (tops.length >= best) return;
		if (i === a.length) {
			best = tops.length;
			return;
		}
		for (let t = 0; t < tops.length; t++)
			if (tops[t] > a[i]) {
				const old = tops[t];
				tops[t] = a[i];
				go(i + 1);
				tops[t] = old;
			}
		tops.push(a[i]);
		go(i + 1);
		tops.pop();
	};
	go(0);
	return a.length ? best : 0;
}

/** Longest non-decreasing subsequence, O(n^2), with one witness (0-based indices). */
export function lnds(a: number[]): { length: number; witness: number[] } {
	const len = a.map(() => 1);
	const prev = a.map(() => -1);
	for (let i = 0; i < a.length; i++)
		for (let j = 0; j < i; j++)
			if (a[j] <= a[i] && len[j] + 1 > len[i]) {
				len[i] = len[j] + 1;
				prev[i] = j;
			}
	let end = 0;
	for (let i = 1; i < a.length; i++) if (len[i] > len[end]) end = i;
	const witness: number[] = [];
	for (let i = a.length ? end : -1; i >= 0; i = prev[i]) witness.unshift(i);
	return { length: witness.length, witness };
}

/**
 * The bound certificate the greedy builds: when a cube lands on tower j (creation order), remember the
 * cube on top of tower j - 1 at that moment (it is earlier and not larger). Following these links from the
 * cube that opened the last tower gives a non-decreasing subsequence with one cube per tower.
 */
export function greedyChain(a: number[]): number[] {
	const topIdx: number[] = [];
	const link: number[] = [];
	const { tower } = simulate(a, 'smallest');
	let opener = -1;
	for (let i = 0; i < a.length; i++) {
		const j = tower[i];
		link.push(j > 0 ? topIdx[j - 1] : -1);
		if (j === topIdx.length) opener = i;
		topIdx[j] = i;
	}
	const chain: number[] = [];
	for (let i = opener; i >= 0; i = link[i]) chain.unshift(i);
	return chain;
}

/** With the correct rule, the tops read in tower (creation) order are always sorted. */
export function topsStaySorted(a: number[]): boolean {
	const towers: number[][] = [];
	for (const k of a) {
		const j = towers.findIndex((t) => t[t.length - 1] > k);
		if (j < 0) towers.push([k]);
		else towers[j].push(k);
		const tops = towers.map((t) => t[t.length - 1]);
		for (let q = 1; q < tops.length; q++) if (tops[q - 1] > tops[q]) return false;
	}
	return true;
}

/**
 * "Greedy stays ahead", checked exhaustively: for every strategy S (every legal sequence of moves) and
 * after every prefix, for every threshold v the greedy has at most as many tops <= v as S.
 */
export function staysAhead(a: number[]): boolean {
	const greedyTops: number[][] = [];
	{
		const tops: number[] = [];
		for (const k of a) {
			let best = -1;
			for (let t = 0; t < tops.length; t++) if (tops[t] > k && (best < 0 || tops[t] < tops[best])) best = t;
			if (best < 0) tops.push(k);
			else tops[best] = k;
			greedyTops.push([...tops]);
		}
	}
	const atMost = (tops: number[], v: number) => tops.filter((t) => t <= v).length;
	const values = [...new Set(a)];
	let ok = true;
	const go = (i: number, tops: number[]) => {
		if (!ok || i === a.length) return;
		const k = a[i];
		const nexts: number[][] = [];
		for (let t = 0; t < tops.length; t++) if (tops[t] > k) nexts.push(tops.map((x, q) => (q === t ? k : x)));
		nexts.push([...tops, k]);
		for (const s of nexts) {
			for (const v of values) if (atMost(greedyTops[i], v) > atMost(s, v)) ok = false;
			go(i + 1, s);
		}
	};
	go(0, []);
	return ok;
}

/** Inputs of length n with values 1..m on which `rule` differs from the brute force; the first in lexicographic order. */
export function breakCount(rule: Rule, n: number, m: number): { bad: number; total: number; first: number[] | null } {
	let bad = 0;
	let total = 0;
	let first: number[] | null = null;
	const a = new Array<number>(n).fill(1);
	for (;;) {
		total++;
		if (simulate(a, rule).count !== brute(a)) {
			bad++;
			if (!first) first = [...a];
		}
		let p = n - 1;
		while (p >= 0 && a[p] === m) a[p--] = 1;
		if (p < 0) break;
		a[p]++;
	}
	return { bad, total, first };
}

// ---- the visualizer -------------------------------------------------------------------------------

const text = {
	en: { cubes: 'cubes, in the given order', tops: 'tops (tower order = smallest first)', noTops: 'no towers yet', tower: 'tower', bottom: 'bottom', top: 'top', k: 'cube k', towers: 'towers', cur: 'current cube', chosen: 'smallest top > k', low: 'top ≤ k: cannot take k', placed: 'already placed', chain: 'chain: one cube per tower', newTop: 'new top' },
	vi: { cubes: 'các khối, theo thứ tự cho trước', tops: 'các đỉnh (theo thứ tự tháp = tăng dần)', noTops: 'chưa có tháp', tower: 'tháp', bottom: 'đáy', top: 'đỉnh', k: 'khối k', towers: 'số tháp', cur: 'khối đang xét', chosen: 'đỉnh nhỏ nhất > k', low: 'đỉnh ≤ k: không đặt k lên được', placed: 'đã đặt', chain: 'chuỗi: mỗi tháp một khối', newTop: 'đỉnh mới' },
} satisfies Record<Lang, Record<string, string>>;

export const towersMessages: Messages = {
	en: {
		start: 'No towers yet. Only the tops matter for the next cubes, so the program keeps just the multiset of tops.',
		find: 'Cube {k}: the smallest top strictly larger than {k} is {t}, on tower {tw}. upper_bound finds it.',
		none: 'Cube {k}: no top is strictly larger than {k}, so no tower can take it.',
		onto: 'Put {k} on tower {tw}: its top {t} becomes {k}. The larger tops stay free for larger cubes.',
		fresh: 'Start tower {tw} with cube {k}.',
		done: 'All cubes placed: {p} towers. The chain {chain} never decreases, so no two of its cubes can share a tower: every solution needs at least {p}.',
	},
	vi: {
		start: 'Chưa có tháp nào. Với các khối sau, chỉ đỉnh của tháp là quan trọng, nên chương trình chỉ giữ multiset các đỉnh.',
		find: 'Khối {k}: đỉnh nhỏ nhất lớn hơn ngặt {k} là {t}, ở tháp {tw}. upper_bound tìm ra nó.',
		none: 'Khối {k}: không đỉnh nào lớn hơn ngặt {k}, nên không tháp nào nhận được nó.',
		onto: 'Đặt {k} lên tháp {tw}: đỉnh {t} thành {k}. Các đỉnh lớn hơn vẫn để dành cho khối lớn hơn.',
		fresh: 'Mở tháp {tw} với khối {k}.',
		done: 'Đã đặt hết: {p} tháp. Chuỗi {chain} không giảm, nên không hai khối nào của nó chung một tháp được: mọi cách xếp cần ít nhất {p} tháp.',
	},
};

export function* towersSteps(a: number[], lang: Lang, code = TOWERS_CODE): Generator<Step<ApFrame>> {
	const t = text[lang];
	const line = lineFinder(code);
	const L = {
		start: line('multiset<int> tops;'),
		find: line('tops.upper_bound(k)'),
		onto: line('tops.erase(it)'),
		fresh: line('tops.insert(k)'),
		done: line('cout << tops.size()'),
	};
	const towers: number[][] = [];
	const frame = (i: number, opts: { chosen?: number; changed?: number; chain?: number[] } = {}): ApFrame => {
		const tops = towers.map((tw) => tw[tw.length - 1]);
		const k = i < a.length ? a[i] : undefined;
		const cubeMarks: Record<number, Mark | undefined> = {};
		for (let q = 0; q < Math.min(i, a.length); q++) cubeMarks[q] = 'visited';
		if (k !== undefined) cubeMarks[i] = 'active';
		for (const q of opts.chain ?? []) cubeMarks[q] = 'done';
		const topMarks: Record<number, Mark | undefined> = {};
		if (k !== undefined && opts.changed === undefined) tops.forEach((v, q) => (topMarks[q] = v <= k ? 'muted' : undefined));
		if (opts.chosen !== undefined) topMarks[opts.chosen] = 'candidate';
		if (opts.changed !== undefined) topMarks[opts.changed] = 'done';
		const chain = opts.chain ?? [];
		return {
			rows: [
				{
					title: t.cubes,
					values: [...a],
					marks: cubeMarks,
					indexBase: 1,
					pointers: k !== undefined ? [{ at: i, label: 'k', mark: 'active' as Mark }] : [],
					arcs: chain.slice(1).map((q, c) => ({ from: chain[c], to: q, mark: 'done' as Mark })),
				},
				{
					title: t.tops,
					values: tops,
					subs: tops.map((_, q) => `T${q + 1}`),
					marks: topMarks,
					indexBase: null,
					empty: t.noTops,
					pointers: opts.chosen !== undefined ? [{ at: opts.chosen, label: 'it', mark: 'candidate' as Mark }] : [],
				},
			],
			panels: towers.map((tw, q) => ({
				title: `${t.tower} ${q + 1}`,
				items: tw.map((v, c) => ({ text: String(v), mark: c === tw.length - 1 && q === opts.changed ? ('done' as Mark) : undefined })),
				ends: [t.bottom, t.top] as [string, string],
			})),
			stats: [
				{ label: t.k, value: k ?? '—' },
				{ label: t.towers, value: towers.length },
			],
			legend: [
				{ mark: 'active', label: t.cur },
				{ mark: 'candidate', label: t.chosen },
				{ mark: 'muted', label: t.low },
				{ mark: 'done', label: opts.chain ? t.chain : t.newTop },
			],
		};
	};
	yield { state: frame(0), line: L.start, msg: 'start', vars: { n: a.length } };
	for (let i = 0; i < a.length; i++) {
		const k = a[i];
		let pick = -1;
		towers.forEach((tw, q) => {
			const top = tw[tw.length - 1];
			if (top > k && (pick < 0 || top < towers[pick][towers[pick].length - 1])) pick = q;
		});
		if (pick >= 0) {
			const top = towers[pick][towers[pick].length - 1];
			yield { state: frame(i, { chosen: pick }), line: L.find, msg: 'find', vars: { k }, args: { t: top, tw: pick + 1 } };
			towers[pick].push(k);
			yield { state: frame(i, { changed: pick }), line: L.onto, msg: 'onto', vars: { k, towers: towers.length }, args: { t: top, tw: pick + 1 } };
		} else {
			yield { state: frame(i), line: L.find, msg: 'none', vars: { k } };
			towers.push([k]);
			yield { state: frame(i, { changed: towers.length - 1 }), line: L.fresh, msg: 'fresh', vars: { k, towers: towers.length }, args: { tw: towers.length } };
		}
	}
	const chain = greedyChain(a);
	yield {
		state: frame(a.length, { chain }),
		line: L.done,
		msg: 'done',
		vars: { towers: towers.length },
		args: { p: towers.length, chain: chain.map((q) => a[q]).join(' ≤ ') },
	};
}

const errors: Messages = { en: { ...apErrors.en }, vi: { ...apErrors.vi } };

export const towersDemo: EngineDemo<number[], ApFrame> = {
	id: 'towers',
	code: TOWERS_CODE,
	messages: towersMessages,
	errors,
	fields: [{ key: 'a', label: { en: 'Cubes k', vi: 'Các khối k' }, hint: { en: '1–10 integers in 1..99', vi: '1–10 số nguyên trong 1..99' } }],
	example: SAMPLE,
	random: (rnd) => Array.from({ length: randInt(rnd, 5, 8) }, () => randInt(rnd, 1, 6)),
	format: (a) => ({ a: a.join(' ') }),
	parse: (raw) => parseIntList(raw.a ?? '', { min: 1, max: 99, minCount: 1, maxCount: 10 }),
	run: (a, lang) => towersSteps(a, lang),
};

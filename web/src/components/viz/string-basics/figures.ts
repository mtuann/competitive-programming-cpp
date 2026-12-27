/**
 * Static figures of the String Basics page (EN and VI), computed from small models, so every number in a
 * figure is computed and the vitest file can check what the text prints. Each helper returns kit props.
 */
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';
import { collect } from '../kit/types';
import { EXAMPLE, poDemo, reorder } from './palindrome-reorder';

type Marks = Record<number, Mark | undefined>;

const T = {
	en: {
		codes: 'letter, its code, and k = c − 97',
		middle: 'middle: no partner',
		mirror: 'one pair i, n − 1 − i: equal letters',
		smaller: 'smaller at the first difference',
		larger: 'larger at the first difference',
		same: 'equal so far',
		unread: 'never looked at',
		runs: 's = {s}: a new run starts where s[i] ≠ s[i − 1]',
		best: 'the longest run',
		table: 'nxt[i][c] for s = {s} (n = {n} means "none")',
		read: 'read by the walk',
		stop: 'none left: the walk stops',
		walk: 's = {s}, t = {t}',
		used: 'positions taken for t',
	},
	vi: {
		codes: 'chữ cái, mã của nó, và k = c − 97',
		middle: 'chính giữa: không có bạn cặp',
		mirror: 'một cặp i, n − 1 − i: hai chữ bằng nhau',
		smaller: 'nhỏ hơn ở chỗ khác nhau đầu tiên',
		larger: 'lớn hơn ở chỗ khác nhau đầu tiên',
		same: 'tới đây vẫn bằng nhau',
		unread: 'không cần xét tới',
		runs: 's = {s}: khối mới bắt đầu ở chỗ s[i] ≠ s[i − 1]',
		best: 'khối dài nhất',
		table: 'nxt[i][c] với s = {s} (n = {n} nghĩa là "không còn")',
		read: 'ô mà lượt đi đọc',
		stop: 'không còn: dừng lại',
		walk: 's = {s}, t = {t}',
		used: 'các vị trí được lấy cho t',
	},
} as const;

const fill = (tpl: string, args: Record<string, string | number>) => tpl.replace(/\{(\w+)\}/g, (_, k) => String(args[k]));

/** Overview: the mirror pairs of the answer for the sample. */
export function overview(lang: Lang) {
	const t = T[lang];
	const ans = reorder(EXAMPLE)!;
	const n = ans.length;
	const marks: Marks = {};
	const brackets = [];
	for (let i = 0; i < n >> 1; i++) {
		marks[i] = marks[n - 1 - i] = 'visited';
		brackets.push({ from: i, to: n - 1 - i });
	}
	marks[n >> 1] = 'active';
	return {
		ans,
		strip: { values: [...ans], marks, brackets, minScale: 0.7 },
		legend: [
			{ mark: 'visited' as Mark, label: t.mirror },
			{ mark: 'active' as Mark, label: t.middle },
		],
	};
}

/** The first letters of the alphabet with their codes; subs = index k = c - 'a'. */
export function letterCodes(lang: Lang, letters = 'abcdefz') {
	return {
		values: [...letters],
		subs: [...letters].map((c) => c.charCodeAt(0)),
		title: T[lang].codes,
		indexBase: null,
		pointers: [...letters].map((c, at) => ({ at, label: String(c.charCodeAt(0) - 97) })),
	};
}

/** Lexicographic comparison of two strings: the two strips with the first difference marked. */
export function compare(lang: Lang, a: string, b: string) {
	const t = T[lang];
	let d = 0;
	while (d < a.length && d < b.length && a[d] === b[d]) d++;
	const strip = (x: string, mark: Mark) => {
		const marks: Marks = {};
		for (let i = 0; i < x.length; i++) marks[i] = i < d ? 'visited' : i === d ? mark : 'muted';
		return { values: [...x], subs: [...x].map((c) => c.charCodeAt(0)), marks, title: `"${x}"` };
	};
	const aSmaller = a < b;
	return {
		a: strip(a, aSmaller ? 'done' : 'bad'),
		b: strip(b, aSmaller ? 'bad' : 'done'),
		first: d,
		less: aSmaller,
		legend: [
			{ mark: 'visited' as Mark, label: t.same },
			{ mark: 'done' as Mark, label: t.smaller },
			{ mark: 'bad' as Mark, label: t.larger },
			{ mark: 'muted' as Mark, label: t.unread },
		],
	};
}

/** Runs of equal letters, inclusive 0-based ends. */
export function runsOf(s: string): { from: number; to: number; len: number }[] {
	const out: { from: number; to: number; len: number }[] = [];
	for (let i = 0; i < s.length; i++) {
		const last = out[out.length - 1];
		if (last && s[last.from] === s[i]) {
			last.to = i;
			last.len++;
		} else out.push({ from: i, to: i, len: 1 });
	}
	return out;
}

export function runsFigure(lang: Lang, s = 'ATTCGGGA') {
	const t = T[lang];
	const runs = runsOf(s);
	const best = Math.max(...runs.map((r) => r.len));
	const marks: Marks = {};
	for (const r of runs) if (r.len === best) for (let i = r.from; i <= r.to; i++) marks[i] = 'done';
	return {
		runs,
		best,
		strip: { values: [...s], marks, brackets: runs.map((r) => ({ from: r.from, to: r.to, label: String(r.len) })), title: fill(t.runs, { s }) },
		legend: [{ mark: 'done' as Mark, label: t.best }],
	};
}

/** nxt[i][k] = smallest j >= i with s[j] = letter k, or n (the template's table). */
export function nextTable(s: string, sigma = 26): number[][] {
	const n = s.length;
	const nxt = Array.from({ length: n + 1 }, () => Array<number>(sigma).fill(n));
	for (let i = n - 1; i >= 0; i--) {
		nxt[i] = [...nxt[i + 1]];
		nxt[i][s.charCodeAt(i) - 97] = i;
	}
	return nxt;
}

/** Greedy walk for t: the cells (row, letter) it reads and the positions it takes. */
export function walk(s: string, t: string) {
	const nxt = nextTable(s);
	const cells: { row: number; k: number; j: number }[] = [];
	let pos = 0;
	for (const c of t) {
		const k = c.charCodeAt(0) - 97;
		const j = nxt[pos][k];
		cells.push({ row: pos, k, j });
		if (j === s.length) return { cells, ok: false };
		pos = j + 1;
	}
	return { cells, ok: true };
}

/** The table for the letters a, b, c with the cells read by the walk of t (rows = letters, columns = i). */
export function nextFigure(lang: Lang, s = 'abcab', t = 'acb', letters = 'abc') {
	const x = T[lang];
	const nxt = nextTable(s);
	const w = walk(s, t);
	const marks: Record<string, Mark | undefined> = {};
	for (const c of w.cells) marks[`${c.k},${c.row}`] = c.j === s.length ? 'bad' : 'active';
	const taken: Marks = {};
	for (const c of w.cells) if (c.j < s.length) taken[c.j] = 'done';
	return {
		walk: w,
		table: {
			rows: [...letters].map((c) => nxt.map((row) => row[c.charCodeAt(0) - 97])),
			rowHeaders: [...letters],
			colHeaders: nxt.map((_, i) => i),
			marks,
			title: fill(x.table, { s, n: s.length }),
		},
		strip: { values: [...s], marks: taken, title: fill(x.walk, { s, t }) },
		legend: [
			{ mark: 'active' as Mark, label: x.read },
			...(w.ok ? [] : [{ mark: 'bad' as Mark, label: x.stop }]),
			{ mark: 'done' as Mark, label: x.used },
		],
	};
}

/** Step indices of the worked example (EXAMPLE) in poDemo, for ArrayPointersFrame. */
export function workedSteps() {
	const steps = collect(poDemo.run(EXAMPLE, 'en'));
	const all = (msg: string) => steps.flatMap((s, i) => (s.msg === msg ? [i] : []));
	const counts = all('count');
	const pairs = all('pair');
	return {
		steps,
		firstCount: counts[0],
		counted: counts[counts.length - 1],
		odd: all('oddOne')[0],
		pair1: pairs[0],
		pairsA: pairs[2],
		middle: all('middle')[0],
		done: steps.length - 1,
	};
}

/** Character comparisons of the naive search for p in t (stop at the first mismatch of each shift). */
export function naiveComparisons(t: string, p: string): number {
	let c = 0;
	for (let i = 0; i + p.length <= t.length; i++)
		for (let j = 0; j < p.length; j++) {
			c++;
			if (t[i + j] !== p[j]) break;
		}
	return c;
}

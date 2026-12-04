/**
 * Figures of the Complement And Reverse Thinking page, computed from the model so that every number the
 * text prints is checked in complement-and-reverse.test.ts. EN and VI call the same helpers.
 */
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';
import { collect } from '../kit/types';
import { EXAMPLE, brute, daSteps, runs, type DaInput } from './destroying-array';

const T = {
	en: {
		overviewTitle: 'a = 1 2 3 4 5, destruction order 4 2 3 5 1',
		overviewCaption:
			'Row t is the array after the first t destructions (× = destroyed). Read downwards, segments split: a DSU cannot do that. Read upwards, segments only merge: a DSU does exactly that.',
		ans: 'ans',
		destroyedNow: 'destroyed at this t',
		gone: 'destroyed earlier',
		best: 'segment with the largest sum',
		counterTitle: 'a = 5 −10 1, destruction order 3 2 1',
		truth: 'true',
		runmax: 'run. max',
		counterCaption: 'With a negative value, merging can lower a segment sum: the running maximum keeps an old 5 that no longer exists.',
		mismatch: 'wrong answer',
	},
	vi: {
		overviewTitle: 'a = 1 2 3 4 5, thứ tự phá 4 2 3 5 1',
		overviewCaption:
			'Hàng t là mảng sau t lần phá đầu tiên (× = đã bị phá). Đọc từ trên xuống, các đoạn bị tách: DSU không làm được. Đọc từ dưới lên, các đoạn chỉ gộp lại: đúng việc DSU làm.',
		ans: 'ans',
		destroyedNow: 'bị phá ở bước t này',
		gone: 'đã bị phá trước đó',
		best: 'đoạn có tổng lớn nhất',
		counterTitle: 'a = 5 −10 1, thứ tự phá 3 2 1',
		truth: 'đúng',
		runmax: 'max chạy',
		counterCaption: 'Khi có giá trị âm, gộp đoạn có thể làm tổng giảm: maximum chạy giữ lại số 5 cũ, dù đoạn đó không còn tồn tại.',
		mismatch: 'đáp án sai',
	},
} as const;

/** Overview: the time table of the example, rows t = 0..n. */
export function overview(lang: Lang, input: DaInput = EXAMPLE) {
	const t = T[lang];
	const { a, p } = input;
	const n = a.length;
	const answers = [Math.max(0, ...runs(a, Array(n + 2).fill(true).map((_, k) => k >= 1 && k <= n)).map((r) => r.sum)), ...brute(input)];
	const rows: (string | number)[][] = [];
	const marks: Record<string, Mark | undefined> = {};
	const alive = Array(n + 2).fill(false).map((_, k) => k >= 1 && k <= n);
	for (let step = 0; step <= n; step++) {
		if (step > 0) alive[p[step - 1]] = false;
		const rs = runs(a, alive);
		const bestRun = rs.reduce<(typeof rs)[number] | undefined>((b, r) => (b === undefined || r.sum > b.sum ? r : b), undefined);
		rows.push([...a.map((v, k) => (alive[k + 1] ? v : '×')), answers[step]]);
		for (let k = 1; k <= n; k++) {
			if (!alive[k]) marks[`${step},${k - 1}`] = step > 0 && p[step - 1] === k ? 'bad' : 'muted';
			else if (bestRun && bestRun.from <= k && k <= bestRun.to) marks[`${step},${k - 1}`] = 'done';
		}
	}
	return {
		matrix: {
			rows,
			rowHeaders: rows.map((_, step) => `t = ${step}`),
			colHeaders: [...a.map((_, k) => k + 1), t.ans],
			marks,
			separatorBefore: n,
			title: t.overviewTitle,
			caption: t.overviewCaption,
		},
		legend: [
			{ mark: 'bad' as Mark, label: t.destroyedNow },
			{ mark: 'muted' as Mark, label: t.gone },
			{ mark: 'done' as Mark, label: t.best },
		],
		answers,
	};
}

/** Step indices of the worked example used as static figures: after each `best` update, then the print. */
export function figureSteps(input: DaInput = EXAMPLE) {
	const steps = collect(daSteps(input, 'en'));
	const bestSteps = steps.map((s, k) => (s.msg === 'bestUp' || s.msg === 'bestSame' ? k : -1)).filter((k) => k >= 0);
	return {
		count: steps.length,
		/** after restoring p[n], p[n-1], p[n-2], p[n-3] (i = 5, 4, 3, 2 in the example) */
		after: bestSteps.slice(0, 4),
		print: steps.length - 1,
		steps,
	};
}

/** Signed version of the problem (negative values allowed): forward truth vs the running maximum. */
export function counterexample(lang: Lang) {
	const t = T[lang];
	const a = [5, -10, 1];
	const p = [3, 2, 1];
	const n = a.length;
	const best = (alive: boolean[]) => {
		const rs = runs(a, alive);
		return rs.length ? Math.max(...rs.map((r) => r.sum)) : 0;
	};
	// forward truth after t destructions, t = 1..n
	const alive = Array(n + 2).fill(false).map((_, k) => k >= 1 && k <= n);
	const states: boolean[][] = [];
	const truth: number[] = [];
	for (const x of p) {
		alive[x] = false;
		states.push([...alive]);
		truth.push(best(alive));
	}
	// reverse with a running maximum
	const back = Array(n + 2).fill(false);
	const runmax = Array(n).fill(0);
	let b = 0;
	for (let i = n; i >= 1; i--) {
		runmax[i - 1] = b;
		back[p[i - 1]] = true;
		b = Math.max(b, best(back));
	}
	const rows: (string | number)[][] = [];
	const marks: Record<string, Mark | undefined> = {};
	states.forEach((s, r) => {
		rows.push([...a.map((v, k) => (s[k + 1] ? v : '×')), truth[r], runmax[r]]);
		for (let k = 1; k <= n; k++) if (!s[k]) marks[`${r},${k - 1}`] = 'muted';
		if (truth[r] !== runmax[r]) marks[`${r},${n + 1}`] = 'bad';
	});
	return {
		matrix: {
			rows,
			rowHeaders: states.map((_, r) => `t = ${r + 1}`),
			colHeaders: [...a.map((_, k) => k + 1), t.truth, t.runmax],
			marks,
			separatorBefore: n,
			title: t.counterTitle,
			caption: t.counterCaption,
		},
		legend: [
			{ mark: 'muted' as Mark, label: T[lang].gone },
			{ mark: 'bad' as Mark, label: t.mismatch },
		],
		truth,
		runmax,
	};
}

/** AtCoder ABC178 C Ubiquity: sequences of N digits that contain at least one 0 and at least one 9. */
export function ubiquity(N: number) {
	const all = 10 ** N;
	const no0 = 9 ** N;
	const no9 = 9 ** N;
	const neither = 8 ** N;
	return { all, no0, no9, neither, wrong: all - no0 - no9, right: all - no0 - no9 + neither };
}

export function ubiquityBrute(N: number): number {
	let c = 0;
	for (let v = 0; v < 10 ** N; v++) {
		const s = String(v).padStart(N, '0');
		if (s.includes('0') && s.includes('9')) c++;
	}
	return c;
}

/** Two Buttons (CF 520B) backwards from m: halve when even and larger than n, else add 1; then subtract. */
export function twoButtonsBackward(n: number, m: number): { moves: number; path: number[] } {
	const path = [m];
	let moves = 0;
	while (m > n) {
		m = m % 2 === 0 ? m / 2 : m + 1;
		moves++;
		path.push(m);
	}
	moves += n - m;
	return { moves, path };
}

/** BFS forward over states 1..limit with the moves x -> 2x and x -> x - 1 (the brute force). */
export function twoButtonsBfs(n: number, m: number, limit = 4 * Math.max(n, m) + 4): number {
	const dist = new Map<number, number>([[n, 0]]);
	const q = [n];
	for (let h = 0; h < q.length; h++) {
		const x = q[h];
		if (x === m) return dist.get(x)!;
		for (const y of [2 * x, x - 1]) if (y >= 1 && y <= limit && !dist.has(y)) dist.set(y, dist.get(x)! + 1), q.push(y);
	}
	return -1;
}

/** Multi-source BFS on a grid (rows of '.', '#', 'E' = exit): distance from every free cell to the nearest exit. */
export function nearestExit(grid: string[]): number[][] {
	const R = grid.length;
	const C = grid[0].length;
	const d = grid.map((row) => [...row].map(() => -1));
	const q: [number, number][] = [];
	grid.forEach((row, r) => [...row].forEach((ch, c) => ch === 'E' && (d[r][c] = 0, q.push([r, c]))));
	for (let h = 0; h < q.length; h++) {
		const [r, c] = q[h];
		for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
			const nr = r + dr;
			const nc = c + dc;
			if (nr >= 0 && nr < R && nc >= 0 && nc < C && grid[nr][nc] !== '#' && d[nr][nc] < 0) d[nr][nc] = d[r][c] + 1, q.push([nr, nc]);
		}
	}
	return d;
}

/** One BFS per cell (the brute force the multi-source BFS replaces). */
export function nearestExitBrute(grid: string[]): number[][] {
	return grid.map((row, r) =>
		[...row].map((ch, c) => {
			if (ch === '#') return -1;
			const d = nearestExit(grid.map((g, rr) => [...g].map((x, cc) => (rr === r && cc === c ? 'E' : x === 'E' ? '.' : x)).join('')));
			let best = -1;
			grid.forEach((g, rr) => [...g].forEach((x, cc) => x === 'E' && d[rr][cc] >= 0 && (best < 0 || d[rr][cc] < best) && (best = d[rr][cc])));
			return best;
		}),
	);
}

/** How Far It Scales: forward brute force cost and the memory of the solution at n = 1e5. */
export function limits(n = 100_000) {
	// a: long long (n + 2), p: int (n + 1), parent: int (n + 2), sum: long long (n + 2), ans: long long (n + 1), alive: bits
	const bytes = 8 * (n + 2) + 4 * (n + 1) + 4 * (n + 2) + 8 * (n + 2) + 8 * (n + 1) + Math.ceil((n + 2) / 8);
	return { bruteOps: n * n, bytes, maxSum: n * 1e9 };
}

const EXIT_GRID = ['E..#', '.#..', '...E'];

/** Reverse the edges: one BFS from all exits gives every cell its distance to the nearest exit. */
export function exitFigure(lang: Lang) {
	const d = nearestExit(EXIT_GRID);
	const marks: Record<string, Mark | undefined> = {};
	const rows = EXIT_GRID.map((row, r) =>
		[...row].map((ch, c) => {
			if (ch === '#') {
				marks[`${r},${c}`] = 'muted';
				return '#';
			}
			if (ch === 'E') marks[`${r},${c}`] = 'done';
			return d[r][c];
		}),
	);
	return {
		matrix: {
			rows,
			title: lang === 'en' ? 'distance to the nearest exit (E = 0)' : 'khoảng cách tới lối ra gần nhất (E = 0)',
			caption:
				lang === 'en'
					? 'One BFS that starts from both exits at distance 0 fills every free cell; # is a wall.'
					: 'Một lần BFS xuất phát từ cả hai lối ra với khoảng cách 0 điền xong mọi ô trống; # là tường.',
		},
		legend: [
			{ mark: 'done' as Mark, label: lang === 'en' ? 'exit (a source of the reversed search)' : 'lối ra (một nguồn của lần tìm ngược)' },
			{ mark: 'muted' as Mark, label: lang === 'en' ? 'wall' : 'tường' },
		],
		grid: EXIT_GRID,
		dist: d,
	};
}

import type { Messages, Step } from '../kit/types';

/** One movie: half-open interval [a, b). `name` is a letter given in input order. */
export interface Movie {
	name: string;
	a: number;
	b: number;
}

export type SortKey = 'end' | 'start' | 'length';
export type TieRule = '>=' | '>';

/** Default input: the six movies of the page's worked example (A..F). */
export const EXAMPLE: [number, number][] = [
	[1, 8],
	[2, 4],
	[3, 6],
	[5, 7],
	[7, 10],
	[8, 11],
];

/** Inputs named on the page: worked example, guided exercise and the three counterexamples. */
export const PRESETS = {
	example: EXAMPLE,
	exercise: [
		[1, 3],
		[2, 5],
		[3, 4],
		[4, 7],
		[6, 8],
	],
	start: [
		[0, 10],
		[1, 2],
		[3, 4],
	],
	length: [
		[1, 5],
		[4, 7],
		[6, 10],
	],
	tie: [
		[3, 5],
		[4, 9],
		[5, 8],
	],
	/** Length order rejects [0,2) although it overlaps nothing taken (guided exercise, part 6). */
	fooled: [
		[0, 2],
		[5, 6],
		[1, 3],
	],
} satisfies Record<string, [number, number][]>;
export type PresetName = keyof typeof PRESETS;

export const MAX_MOVIES = 12;
export const MAX_TIME = 99;

export type Phase = 'input' | 'sort' | 'init' | 'check' | 'take' | 'reject' | 'done';

export interface SortingState {
	/** Movies in the order currently drawn (input order before the sort, sorted order after). */
	movies: Movie[];
	key: SortKey;
	tie: TieRule;
	phase: Phase;
	/** Row index (in `movies`) being examined, or -1. */
	cur: number;
	/** Per row: undefined = not examined yet. */
	verdict: ('taken' | 'rejected' | undefined)[];
	answer: number;
	lastFinish: number;
	/** Brute-force optimum and one optimal set (row indices), filled in on the final step. */
	best: number | null;
	optimal: number[] | null;
}

/** 1-based line of the first line in `code` containing `needle` (0 when absent). */
export function lineOf(code: string, needle: string): number {
	return code.split('\n').findIndex((l) => l.includes(needle)) + 1;
}

/** Cuts the sort and the scan out of the solution's main(), dedented. */
export function extractSolution(source: string): string {
	const lines = source.split('\n');
	const start = lines.findIndex((l) => l.includes('sort(movies.begin()'));
	const end = lines.findIndex((l) => l.includes('cout << answer'));
	if (start < 0 || end < start) return source;
	const body = lines.slice(start, end + 1);
	const indent = Math.min(...body.filter((l) => l.trim()).map((l) => l.length - l.trimStart().length));
	return body.map((l) => l.slice(indent)).join('\n');
}

/**
 * The code panel for a key and tie rule. With the correct choice this is exactly the solution;
 * otherwise the changed lines are rewritten and tagged with a `// changed:` comment.
 */
export function codeFor(base: string, key: SortKey, tie: TieRule): string {
	let code = base;
	const swap = (from: string, to: string) => {
		code = code.replace(from, to);
	};
	if (key === 'start') {
		swap('if (a.second != b.second) {', 'if (a.first != b.first) {  // changed: key = start');
		swap('return a.second < b.second;', 'return a.first < b.first;');
		swap('}\n    return a.first < b.first;', '}\n    return a.second < b.second;');
	} else if (key === 'length') {
		swap('if (a.second != b.second) {', 'if (a.second - a.first != b.second - b.first) {  // changed: key = length');
		swap('return a.second < b.second;', 'return a.second - a.first < b.second - b.first;');
		swap('}\n    return a.first < b.first;', '}\n    return a.second < b.second;');
	}
	if (tie === '>') swap('if (start >= last_finish) {', 'if (start > last_finish) {  // changed: > instead of >=');
	return code;
}

/** Comparator matching the code panel (JS sort is stable, so equal pairs keep input order). */
export function compare(key: SortKey) {
	const tuple = (m: Movie): [number, number] =>
		key === 'end' ? [m.b, m.a] : key === 'start' ? [m.a, m.b] : [m.b - m.a, m.b];
	return (x: Movie, y: Movie) => {
		const [p, q] = tuple(x);
		const [r, s] = tuple(y);
		return p !== r ? p - r : q - s;
	};
}

/** Half-open intervals overlap (touching is allowed, as in the statement). */
export function overlaps(x: Movie, y: Movie): boolean {
	return x.a < y.b && y.a < x.b;
}

/** Exhaustive optimum: largest pairwise compatible subset. Prefers the set closest to `prefer`. */
export function bruteForce(movies: Movie[], prefer: number[] = []): { best: number; set: number[] } {
	const n = movies.length;
	let best = 0;
	let bestShared = -1;
	let bestMask = 0;
	for (let mask = 0; mask < 1 << n; mask++) {
		const idx: number[] = [];
		for (let i = 0; i < n; i++) if (mask & (1 << i)) idx.push(i);
		let ok = true;
		for (let i = 0; ok && i < idx.length; i++)
			for (let j = i + 1; ok && j < idx.length; j++) if (overlaps(movies[idx[i]], movies[idx[j]])) ok = false;
		if (!ok) continue;
		const shared = idx.filter((i) => prefer.includes(i)).length;
		if (idx.length > best || (idx.length === best && shared > bestShared)) {
			best = idx.length;
			bestShared = shared;
			bestMask = mask;
		}
	}
	const set: number[] = [];
	for (let i = 0; i < n; i++) if (bestMask & (1 << i)) set.push(i);
	return { best, set };
}

/** The scan's answer without the steps (used by tests). */
export function greedyCount(pairs: [number, number][], key: SortKey, tie: TieRule): number {
	const movies = toMovies(pairs).sort(compare(key));
	let answer = 0;
	let last = 0;
	for (const m of movies)
		if (tie === '>=' ? m.a >= last : m.a > last) {
			answer++;
			last = m.b;
		}
	return answer;
}

export function toMovies(pairs: [number, number][]): Movie[] {
	return pairs.map(([a, b], i) => ({ name: String.fromCharCode(65 + i), a, b }));
}

/**
 * Parses "1 8, 2 4, ..." (any separators) into pairs. Returns an error code instead of throwing.
 */
export function parseMovies(raw: string): { pairs: [number, number][] } | { error: 'count' | 'odd' | 'range' | 'order' } {
	const nums = raw
		.split(/[^0-9-]+/)
		.filter(Boolean)
		.map(Number);
	if (nums.length % 2 === 1) return { error: 'odd' };
	if (nums.length < 2 || nums.length > 2 * MAX_MOVIES) return { error: 'count' };
	if (nums.some((v) => !Number.isInteger(v) || v < 0 || v > MAX_TIME)) return { error: 'range' };
	const pairs: [number, number][] = [];
	for (let i = 0; i < nums.length; i += 2) {
		if (nums[i] >= nums[i + 1]) return { error: 'order' };
		pairs.push([nums[i], nums[i + 1]]);
	}
	return { pairs };
}

export function* movieFestival(pairs: [number, number][], key: SortKey, tie: TieRule, code: string): Generator<Step<SortingState>> {
	const lines = {
		sort: lineOf(code, 'sort(movies.begin()'),
		init: lineOf(code, 'int last_finish'),
		check: lineOf(code, 'if (start '),
		take: lineOf(code, 'last_finish = finish'),
		out: lineOf(code, 'cout << answer'),
	};
	const input = toMovies(pairs);
	const sorted = [...input].sort(compare(key));
	const n = input.length;
	const verdict: SortingState['verdict'] = Array(n).fill(undefined);
	let answer = 0;
	let lastFinish = 0;
	let lastTaken = -1;
	const snap = (movies: Movie[], phase: Phase, cur = -1, extra: Partial<SortingState> = {}): SortingState => ({
		movies: movies.map((m) => ({ ...m })),
		key,
		tie,
		phase,
		cur,
		verdict: [...verdict],
		answer,
		lastFinish,
		best: null,
		optimal: null,
		...extra,
	});

	yield { state: snap(input, 'input'), line: lines.sort, msg: 'input', args: { n } };
	yield { state: snap(sorted, 'sort'), line: lines.sort, msg: `sort.${key}`, args: { n } };
	yield { state: snap(sorted, 'init'), line: lines.init, msg: 'init', vars: { answer, last_finish: lastFinish } };

	for (let i = 0; i < n; i++) {
		const m = sorted[i];
		const pass = tie === '>=' ? m.a >= lastFinish : m.a > lastFinish;
		const vars = () => ({ start: m.a, finish: m.b, last_finish: lastFinish, answer });
		const args = { name: m.name, op: tie };
		yield { state: snap(sorted, 'check', i), line: lines.check, msg: pass ? 'check.yes' : 'check.no', vars: vars(), args };
		if (pass) {
			answer += 1;
			lastFinish = m.b;
			lastTaken = i;
			verdict[i] = 'taken';
			yield { state: snap(sorted, 'take', i), line: lines.take, msg: 'take', vars: vars(), args };
		} else {
			verdict[i] = 'rejected';
			const takenIdx = verdict.map((v, j) => (v === 'taken' ? j : -1)).filter((j) => j >= 0);
			const hit = [lastTaken, ...takenIdx].find((j) => j >= 0 && overlaps(sorted[j], m));
			let msg = 'reject.overlap';
			let other = hit !== undefined ? sorted[hit].name : '';
			if (hit === undefined) {
				const touching = lastTaken >= 0 && m.a === lastFinish;
				msg = touching ? 'reject.touch' : 'reject.fooled';
				other = lastTaken >= 0 ? sorted[lastTaken].name : '';
			}
			yield { state: snap(sorted, 'reject', i), line: lines.check, msg, vars: vars(), args: { ...args, other } };
		}
	}

	const greedySet = verdict.map((v, j) => (v === 'taken' ? j : -1)).filter((j) => j >= 0);
	const { best, set } = bruteForce(sorted, greedySet);
	const right = key === 'end' && tie === '>=';
	let msg = 'final.ok';
	if (!right) {
		const what = key !== 'end' ? key : 'tie';
		msg = `final.${answer === best ? 'lucky' : 'wrong'}.${what}`;
	}
	yield {
		state: snap(sorted, 'done', -1, { best, optimal: answer === best ? null : set }),
		line: lines.out,
		msg,
		vars: { answer, best },
		args: { subsets: 2 ** n },
	};
}

export const messages: Messages = {
	en: {
		input: 'The {n} movies in input order. Nothing is obvious yet. The scan needs one fixed order first.',
		'sort.end': 'Sort by end time (ties: by start). Going down, the bars end later and later: the order the proof uses.',
		'sort.start':
			'Sort by start time (ties: by end). This is what a plain sort(movies) does on pairs (start, end). Is it the right key?',
		'sort.length': 'Sort by length finish − start (ties: by end): shortest movie first. Is it the right key?',
		init: 'answer = 0, last_finish = 0: nothing taken yet (0 acts as −∞, every start is ≥ 0).',
		'check.yes': 'Movie {name} [{start}, {finish}): {start} {op} {last_finish} holds: it does not start before the last taken movie ends.',
		'check.no': 'Movie {name} [{start}, {finish}): {start} {op} {last_finish} is false.',
		take: 'Take {name}: answer = {answer}, last_finish = {finish}.',
		'reject.overlap': 'Reject {name}: it overlaps {other}, which is already taken. last_finish stays {last_finish}.',
		'reject.touch':
			'Reject {name}: it starts exactly when {other} ends. The statement allows touching, but the test {start} > {last_finish} rejects it.',
		'reject.fooled':
			'Reject {name}, yet it overlaps no taken movie! The test "start {op} last_finish" means "compatible with everything taken" only in end order.',
		'final.ok':
			'Scan done: answer = {answer}. Brute force over all {subsets} subsets also finds {best}: sort by end with >= is optimal.',
		'final.lucky.start':
			'answer = {answer} and brute force over {subsets} subsets also finds {best}: lucky on this input. Start order is not safe; try the "earliest start" counterexample.',
		'final.lucky.length':
			'answer = {answer} and brute force over {subsets} subsets also finds {best}: lucky on this input. Shortest first is not safe; try the "shortest first" counterexample.',
		'final.lucky.tie':
			'answer = {answer} and brute force over {subsets} subsets also finds {best}: no touching movies mattered here. The test > is still wrong; try the CSES sample.',
		'final.wrong.start':
			'Wrong key! The scan took {answer}, but brute force over {subsets} subsets finds {best}. The purple strips show an optimal choice: sort by end instead.',
		'final.wrong.length':
			'Wrong key! The scan took {answer}, but brute force over {subsets} subsets finds {best}. The purple strips show an optimal choice: sort by end instead.',
		'final.wrong.tie':
			'Right key, wrong test! The scan took {answer}, but brute force over {subsets} subsets finds {best} (purple). Touching is allowed, so the test must be >=.',
	},
	vi: {
		input: '{n} phim theo thứ tự input. Chưa thấy gì rõ ràng. Muốn quét được, trước hết cần một thứ tự cố định.',
		'sort.end':
			'Sắp theo thời điểm kết thúc (hòa thì theo thời điểm bắt đầu). Đi xuống dưới, các thanh kết thúc ngày càng muộn: đúng thứ tự mà chứng minh dùng.',
		'sort.start':
			'Sắp theo thời điểm bắt đầu (hòa thì theo kết thúc). Đây chính là sort(movies) mặc định trên cặp (start, end). Khóa này có đúng không?',
		'sort.length': 'Sắp theo độ dài finish − start (hòa thì theo kết thúc): phim ngắn nhất trước. Khóa này có đúng không?',
		init: 'answer = 0, last_finish = 0: chưa chọn phim nào (0 đóng vai −∞, mọi thời điểm bắt đầu đều ≥ 0).',
		'check.yes': 'Phim {name} [{start}, {finish}): {start} {op} {last_finish} đúng: nó không bắt đầu trước khi phim vừa chọn kết thúc.',
		'check.no': 'Phim {name} [{start}, {finish}): {start} {op} {last_finish} sai.',
		take: 'Chọn {name}: answer = {answer}, last_finish = {finish}.',
		'reject.overlap': 'Loại {name}: nó giao với {other}, phim đã được chọn. last_finish giữ nguyên {last_finish}.',
		'reject.touch':
			'Loại {name}: nó bắt đầu đúng lúc {other} kết thúc. Đề cho phép chạm nhau, nhưng phép thử {start} > {last_finish} lại loại nó.',
		'reject.fooled':
			'Loại {name}, dù nó không giao với phim nào đã chọn! Phép thử "start {op} last_finish" chỉ có nghĩa "tương thích với mọi phim đã chọn" khi sắp theo thời điểm kết thúc.',
		'final.ok':
			'Quét xong: answer = {answer}. Vét cạn {subsets} tập con cũng ra {best}: sắp theo thời điểm kết thúc với >= là tối ưu.',
		'final.lucky.start':
			'answer = {answer} và vét cạn {subsets} tập con cũng ra {best}: input này may mắn. Sắp theo thời điểm bắt đầu không an toàn; thử phản ví dụ "bắt đầu sớm nhất".',
		'final.lucky.length':
			'answer = {answer} và vét cạn {subsets} tập con cũng ra {best}: input này may mắn. Ngắn nhất trước không an toàn; thử phản ví dụ "ngắn nhất trước".',
		'final.lucky.tie':
			'answer = {answer} và vét cạn {subsets} tập con cũng ra {best}: ở đây không có phim chạm nhau nào ảnh hưởng. Phép thử > vẫn sai; thử ví dụ mẫu của CSES.',
		'final.wrong.start':
			'Sai khóa! Lượt quét chỉ lấy {answer}, nhưng vét cạn {subsets} tập con ra {best}. Các vạch tím là một cách chọn tối ưu: hãy sắp theo thời điểm kết thúc.',
		'final.wrong.length':
			'Sai khóa! Lượt quét chỉ lấy {answer}, nhưng vét cạn {subsets} tập con ra {best}. Các vạch tím là một cách chọn tối ưu: hãy sắp theo thời điểm kết thúc.',
		'final.wrong.tie':
			'Đúng khóa, sai phép thử! Lượt quét chỉ lấy {answer}, nhưng vét cạn {subsets} tập con ra {best} (tím). Đề cho phép chạm nhau, nên phải dùng >=.',
	},
};

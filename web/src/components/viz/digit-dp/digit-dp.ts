import type { Messages, Step } from '../kit/types';

/** The article's example: count numbers in [0, 325] with no two equal adjacent digits. */
export const EXAMPLE_BOUND = '325';
export const EXAMPLE_RULE: Rule = 'adj';

/** `adj`: no two equal adjacent real digits (article, Example 2). `all`: every number counts (template as is). */
export type Rule = 'adj' | 'all';

export type ChoiceStatus = 'todo' | 'over' | 'pruned' | 'hit' | 'base' | 'calc' | 'running';

export interface Choice {
	d: number;
	status: ChoiceStatus;
	/** What this digit added to ans (once known). */
	val?: number;
}

export interface DigitDpState {
	bound: number[];
	/** State of the call shown in this step. */
	pos: number;
	tight: number;
	started: number;
	prev: number;
	limit: number;
	/** Digits chosen on the call path (length = pos). */
	prefix: number[];
	/** The loop `for dig = 0..9` of the shown call. Empty for the start / final summary. */
	choices: Choice[];
	/** memo[pos][col]; null = not computed yet. Columns: 0 = tight, 1 = not started, 2 + d = prev digit d. */
	memo: (number | null)[][];
	/** Memo cells whose call is still running (on the recursion stack), as "r,c". */
	stack: string[];
	/** Cell of the shown call, "r,c". */
	current: string | null;
	/** Cells read from the memo in this step (memo hits). */
	hits: string[];
	/** Cells computed and stored in this step by a batch of last-digit calls. */
	fresh: string[];
	/** Running ans of the shown call. */
	ans: number;
	/** Final answer, once the root returned. */
	result: number | null;
}

export const MEMO_COLS = 12;

/** Memo column for a state. Tight states are unique per position (the bound has no leading zero). */
export function memoCol(tight: number, started: number, prev: number): number {
	if (tight) return 0;
	if (!started) return 1;
	return 2 + prev;
}

/** 1-based line of the first line in `code` containing `needle` (0 when absent). */
export function lineOf(code: string, needle: string): number {
	const i = code.split('\n').findIndex((l) => l.includes(needle));
	return i + 1;
}

/** 1-based line whose trimmed text is exactly `text` (0 when absent). */
export function lineExact(code: string, text: string): number {
	return code.split('\n').findIndex((l) => l.trim() === text) + 1;
}

export const RULE_LINE = 'return !(started && dig == prev);';
export const ALL_RULE_LINE = 'return true;  // panel only: every number counts';

/**
 * Code panel: the template from `string digits;` to the end of solve(), i.e. the property hook
 * allowed() and solve(). For the rule "every number counts" the hook's one line is replaced by
 * `return true;` (marked in the panel), which is the template with a different property.
 */
export function extractCode(template: string, rule: Rule): string {
	const start = template.indexOf('string digits;');
	const fn = template.indexOf('long long solve(', start);
	const end = template.indexOf('\n}', fn);
	const body = start >= 0 && fn >= 0 && end >= 0 ? template.slice(start, end + 2) : template;
	if (rule === 'adj') return body;
	return body
		.split('\n')
		.map((l) => (l.includes(RULE_LINE) ? l.slice(0, l.indexOf(RULE_LINE)) + ALL_RULE_LINE : l))
		.join('\n');
}

/** Brute force: how many x in [0, bound] satisfy the rule. */
export function bruteCount(bound: number, rule: Rule): number {
	let count = 0;
	for (let x = 0; x <= bound; x++) {
		if (rule === 'all') count++;
		else {
			const s = String(x);
			let ok = true;
			for (let i = 1; i < s.length; i++) if (s[i] === s[i - 1]) ok = false;
			if (ok) count++;
		}
	}
	return count;
}

export const stateName = (pos: number, tight: number, started: number, prev: number) =>
	`dp(${pos}, ${tight}, ${started}, ${prev})`;

export function* digitDp(boundText: string, rule: Rule, code: string): Generator<Step<DigitDpState>> {
	const bound = boundText.split('').map(Number);
	const n = bound.length;
	const L = {
		header: lineOf(code, 'long long solve('),
		limit: lineOf(code, 'int limit = tight'),
		add: lineOf(code, 'ans += solve('),
		ret: lineExact(code, 'return ans;'),
		base: lineOf(code, 'return 1;'),
		prune: lineOf(code, 'if (!allowed(started, prev, dig)) continue;'),
	};
	const memo: (number | null)[][] = Array.from({ length: n }, () => Array<number | null>(MEMO_COLS).fill(null));
	const stack: string[] = [];
	const prefix: number[] = [];
	let leafShown = false;
	let rootFrame: Frame | null = null;
	const key = (pos: number, tight: number, started: number, prev: number) => `${pos},${memoCol(tight, started, prev)}`;

	interface Frame {
		pos: number;
		tight: number;
		started: number;
		prev: number;
		limit: number;
		choices: Choice[];
		ans: number;
	}

	const snap = (f: Frame | null, extra: Partial<DigitDpState> = {}): DigitDpState => ({
		bound,
		pos: f?.pos ?? 0,
		tight: f?.tight ?? 1,
		started: f?.started ?? 0,
		prev: f?.prev ?? 10,
		limit: f?.limit ?? bound[0],
		prefix: [...prefix],
		choices: f ? f.choices.map((c) => ({ ...c })) : [],
		memo: memo.map((r) => [...r]),
		stack: [...stack],
		current: f ? key(f.pos, f.tight, f.started, f.prev) : null,
		hits: [],
		fresh: [],
		ans: f?.ans ?? 0,
		result: null,
		...extra,
	});
	const varsOf = (f: Frame) => ({ pos: f.pos, tight: f.tight, started: f.started, prev: f.prev, limit: f.limit, ans: f.ans });

	function makeFrame(pos: number, tight: number, started: number, prev: number): Frame {
		const limit = tight ? bound[pos] : 9;
		const choices: Choice[] = Array.from({ length: 10 }, (_, d) => ({ d, status: d > limit ? 'over' : 'todo' }));
		return { pos, tight, started, prev, limit, choices, ans: 0 };
	}
	const pruned = (f: Frame, d: number) => rule === 'adj' && f.started === 1 && d === f.prev;
	const childOf = (f: Frame, d: number) => {
		const ntight = f.tight && d === f.limit ? 1 : 0;
		const nstarted = f.started || d !== 0 ? 1 : 0;
		return { ntight, nstarted, nprev: nstarted ? d : 10 };
	};

	/** A call at pos = n - 1: every child is the base case, so the whole call is one step. */
	function leafValue(f: Frame): number {
		for (const c of f.choices) {
			if (c.status === 'over') continue;
			if (pruned(f, c.d)) c.status = 'pruned';
			else {
				c.status = 'base';
				c.val = 1;
				f.ans += 1;
			}
		}
		return f.ans;
	}

	function* call(
		pos: number,
		tight: number,
		started: number,
		prev: number,
		parent: Frame | null,
	): Generator<Step<DigitDpState>, number> {
		const f = makeFrame(pos, tight, started, prev);
		const [r, c] = key(pos, tight, started, prev).split(',').map(Number);
		const name = stateName(pos, tight, started, prev);

		if (pos === n - 1) {
			if (!parent) rootFrame = f;
			const v = leafValue(f);
			memo[r][c] = v;
			const kept = f.choices.filter((x) => x.status === 'base').length;
			const skipped = f.choices.filter((x) => x.status === 'pruned').map((x) => x.d);
			const parentAns = parent ? parent.ans + v : v;
			leafShown = true;
			yield {
				state: snap(f),
				line: L.ret,
				msg: parent ? (skipped.length ? 'leafSkip' : 'leaf') : skipped.length ? 'rootLeafSkip' : 'rootLeaf',
				vars: varsOf(f),
				args: { name, kept, skipped: skipped.join(', '), v, parentAns },
			};
			return v;
		}

		if (!parent) rootFrame = f;
		stack.push(`${r},${c}`);
		yield {
			state: snap(f),
			line: L.limit,
			msg: tight ? 'enterTight' : started ? 'enterFree' : 'enterLead',
			vars: varsOf(f),
			args: { name, prefixText: prefix.length ? prefix.join('') : '∅' },
		};

		let d = 0;
		while (d <= f.limit) {
			// Gather a run of digits that need no new call: pruned, base case, or memo hit.
			const run: number[] = [];
			const hitCells: string[] = [];
			while (d <= f.limit) {
				if (pruned(f, d)) {
					f.choices[d].status = 'pruned';
					run.push(d);
					d++;
					continue;
				}
				const { ntight, nstarted, nprev } = childOf(f, d);
				const k = key(pos + 1, ntight, nstarted, nprev);
				const [cr, cc] = k.split(',').map(Number);
				const seen = memo[cr][cc];
				if (seen === null) break;
				f.choices[d] = { d, status: 'hit', val: seen };
				f.ans += seen;
				hitCells.push(k);
				run.push(d);
				d++;
			}
			if (run.length) {
				const hits = run.filter((x) => f.choices[x].status === 'hit');
				const prunedHere = run.filter((x) => f.choices[x].status === 'pruned');
				const gained = hits.reduce((s, x) => s + (f.choices[x].val ?? 0), 0);
				yield {
					state: snap(f, { hits: hitCells }),
					line: hits.length ? L.add : L.prune,
					msg: hits.length ? (prunedHere.length ? 'hitsPrune' : 'hits') : 'pruneOnly',
					vars: varsOf(f),
					args: { digits: hits.join(', '), count: hits.length, gained, pruned: prunedHere.join(', '), prev },
				};
			}
			if (d > f.limit) break;

			// A run of new last-digit states (after the first one was shown in detail): one step for all.
			const isNewLeaf = (x: number) => {
				if (pos + 1 !== n - 1 || pruned(f, x)) return false;
				const { ntight, nstarted, nprev } = childOf(f, x);
				return memo[pos + 1][memoCol(ntight, nstarted, nprev)] === null;
			};
			if (leafShown && isNewLeaf(d)) {
				let e = d;
				const leaves: number[] = [];
				while (e <= f.limit && (pruned(f, e) || isNewLeaf(e))) {
					if (!pruned(f, e)) leaves.push(e);
					e++;
				}
				if (leaves.length >= 2) {
					const fresh: string[] = [];
					const prunedHere: number[] = [];
					let gained = 0;
					for (let x = d; x < e; x++) {
						if (pruned(f, x)) {
							f.choices[x].status = 'pruned';
							prunedHere.push(x);
							continue;
						}
						const { ntight, nstarted, nprev } = childOf(f, x);
						const leaf = makeFrame(pos + 1, ntight, nstarted, nprev);
						const v = leafValue(leaf);
						const col = memoCol(ntight, nstarted, nprev);
						memo[pos + 1][col] = v;
						fresh.push(`${pos + 1},${col}`);
						f.choices[x] = { d: x, status: 'calc', val: v };
						f.ans += v;
						gained += v;
					}
					yield {
						state: snap(f, { fresh }),
						line: L.add,
						msg: prunedHere.length ? 'leavesPrune' : 'leaves',
						vars: varsOf(f),
						args: { from: leaves[0], to: leaves.at(-1)!, count: leaves.length, gained, pruned: prunedHere.join(', '), next: pos + 1 },
					};
					d = e;
					continue;
				}
			}

			// Digit d leads to a state never seen before: recurse.
			const { ntight, nstarted, nprev } = childOf(f, d);
			f.choices[d].status = 'running';
			prefix.push(d);
			const v = yield* call(pos + 1, ntight, nstarted, nprev, f);
			prefix.pop();
			f.choices[d] = { d, status: 'calc', val: v };
			f.ans += v;
			d++;
		}

		memo[r][c] = f.ans;
		stack.pop();
		if (parent) {
			yield {
				state: snap(f),
				line: L.ret,
				msg: f.tight ? 'storeTight' : 'store',
				vars: varsOf(f),
				args: { name, v: f.ans, parentAns: parent.ans + f.ans },
			};
		}
		return f.ans;
	}

	yield {
		state: snap(null, { choices: [], current: null }),
		line: L.header,
		msg: rule === 'adj' ? 'startAdj' : 'startAll',
		vars: { digits: boundText },
		args: { x: boundText },
	};
	const result = yield* call(0, 1, 0, 10, null);
	const computed = memo.flat().filter((v) => v !== null).length;
	yield {
		state: { ...snap(rootFrame), result },
		line: L.ret,
		msg: rule === 'adj' ? 'doneAdj' : 'doneAll',
		vars: { ans: result },
		args: { x: boundText, result, computed },
	};
}

export const messages: Messages = {
	en: {
		startAdj:
			'Count x in [0, {x}] with no two equal adjacent digits. We fill the digits left to right; solve(pos, tight, started, prev) counts the ways to finish.',
		startAll:
			'Count every x in [0, {x}] (allowed() returns true). We fill the digits left to right; solve(pos, tight, started, prev) counts the ways to finish.',
		enterTight:
			'Prefix {prefixText} → new state {name}. tight = 1: the prefix still equals the bound, so this digit can be at most digits[{pos}] = {limit}.',
		enterFree: 'Prefix {prefixText} → new state {name}. tight = 0: we are already below the bound, so any digit 0..9 is allowed.',
		enterLead:
			'Prefix {prefixText} → new state {name}. Only leading zeros so far (started = 0, prev = 10 = no real digit yet); any digit 0..{limit} is allowed.',
		hits: 'Digits {digits}: their next states are already in the memo, so we reuse them (no new call). ans += {gained} → {ans}.',
		hitsPrune:
			'Digit {pruned} equals prev = {prev}: skipped. Digits {digits} lead to states already in the memo: ans += {gained} → {ans}.',
		pruneOnly: 'Digit {pruned} equals prev = {prev}, which would make two equal adjacent digits: skipped.',
		leaf: '{name} is the last digit: each allowed digit 0..{limit} finishes one number (pos = n returns 1). {v} in total; the caller now has ans = {parentAns}.',
		leafSkip:
			'{name} is the last digit: digit {skipped} is skipped (equals prev), the other {kept} each finish one number. {v} in total; the caller now has ans = {parentAns}.',
		rootLeaf: '{name} is the only digit: each digit 0..{limit} is one number. Total {v}.',
		rootLeafSkip: '{name} is the only digit: {kept} numbers. Total {v}.',
		leaves:
			'Digits {from}..{to} each lead to a new last-digit state at pos {next}. Each is computed like the one before (count the allowed last digits) and stored. ans += {gained} → {ans}.',
		leavesPrune:
			'Digit {pruned} is skipped (equals prev). Digits {from}..{to} each lead to a new last-digit state at pos {next}, computed like the one before and stored. ans += {gained} → {ans}.',
		store: 'All digits tried: memo[{name}] = {v}. Back in the caller, ans = {parentAns}.',
		storeTight: 'All digits tried: {name} returns {v}. It is tight, so it is not stored (no other call reaches it; column T only shows the value). Back in the caller, ans = {parentAns}.',
		doneAdj:
			'solve(0, 1, 0, 10) = {result}: there are {result} numbers in [0, {x}] with no equal adjacent digits. Only {computed} states were ever computed.',
		doneAll: 'solve(0, 1, 0, 10) = {result} = {x} + 1 numbers in [0, {x}], from just {computed} computed states.',
	},
	vi: {
		startAdj:
			'Đếm số x trong [0, {x}] không có hai chữ số kề nhau bằng nhau. Ta điền chữ số từ trái sang phải; solve(pos, tight, started, prev) đếm số cách điền nốt.',
		startAll:
			'Đếm mọi x trong [0, {x}] (allowed() luôn trả về true). Ta điền chữ số từ trái sang phải; solve(pos, tight, started, prev) đếm số cách điền nốt.',
		enterTight:
			'Tiền tố {prefixText} → trạng thái mới {name}. tight = 1: tiền tố vẫn bằng tiền tố của cận trên, nên chữ số này tối đa là digits[{pos}] = {limit}.',
		enterFree: 'Tiền tố {prefixText} → trạng thái mới {name}. tight = 0: số đã nhỏ hơn cận trên, nên được chọn mọi chữ số 0..9.',
		enterLead:
			'Tiền tố {prefixText} → trạng thái mới {name}. Mới chỉ có các số 0 đứng đầu (started = 0, prev = 10 = chưa có chữ số thật); được chọn chữ số 0..{limit}.',
		hits: 'Chữ số {digits}: trạng thái tiếp theo đã có trong bảng nhớ (memo), dùng lại luôn, không gọi đệ quy. ans += {gained} → {ans}.',
		hitsPrune:
			'Chữ số {pruned} bằng prev = {prev}: bỏ qua. Chữ số {digits} dẫn tới trạng thái đã có trong memo: ans += {gained} → {ans}.',
		pruneOnly: 'Chữ số {pruned} bằng prev = {prev}, sẽ tạo hai chữ số kề nhau bằng nhau: bỏ qua.',
		leaf: '{name} là chữ số cuối: mỗi chữ số 0..{limit} hoàn thành đúng một số (pos = n trả về 1). tổng {v}; hàm gọi nó giờ có ans = {parentAns}.',
		leafSkip:
			'{name} là chữ số cuối: bỏ chữ số {skipped} (bằng prev), {kept} chữ số còn lại mỗi cái hoàn thành một số. tổng {v}; hàm gọi nó giờ có ans = {parentAns}.',
		rootLeaf: '{name} là chữ số duy nhất: mỗi chữ số 0..{limit} là một số. Tổng {v}.',
		rootLeafSkip: '{name} là chữ số duy nhất: có {kept} số. Tổng {v}.',
		leaves:
			'Các chữ số {from}..{to} đều dẫn tới trạng thái mới ở chữ số cuối (pos {next}). Mỗi trạng thái được tính như trạng thái trước (đếm các chữ số cuối hợp lệ) rồi lưu vào memo. ans += {gained} → {ans}.',
		leavesPrune:
			'Bỏ chữ số {pruned} (bằng prev). Các chữ số {from}..{to} đều dẫn tới trạng thái mới ở chữ số cuối (pos {next}), được tính như trạng thái trước rồi lưu vào memo. ans += {gained} → {ans}.',
		store: 'Đã thử hết các chữ số: memo[{name}] = {v}. Quay về hàm gọi, ans = {parentAns}.',
		storeTight: 'Đã thử hết các chữ số: {name} trả về {v}. Đây là trạng thái tight nên không được lưu (không lời gọi nào khác tới được nó; cột T chỉ hiện giá trị). Quay về hàm gọi, ans = {parentAns}.',
		doneAdj:
			'solve(0, 1, 0, 10) = {result}: có {result} số trong [0, {x}] không có hai chữ số kề nhau bằng nhau. Chỉ cần tính {computed} trạng thái.',
		doneAll: 'solve(0, 1, 0, 10) = {result} = {x} + 1 số trong [0, {x}], chỉ từ {computed} trạng thái được tính.',
	},
};

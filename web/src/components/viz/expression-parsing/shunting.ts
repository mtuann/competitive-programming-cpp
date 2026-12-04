/**
 * Shunting-yard for the array-pointers engine: the input tokens, the operator stack, the value stack and the
 * postfix output, one step per token and one per applied operator. The code panel is the template's own
 * shunting_yard function (cut with ?raw), so the highlighted lines are the template's lines.
 */
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import template from '../../../../../templates/foundations/expression-parser.cpp?raw';
import { extractBlock, lineFinder, type EngineDemo } from '../kit/stepper/demo';
import type { ApFrame } from '../engines/array-pointers/types';
import { prec, rightAssoc, shuntingYard, tokenize, type Tok } from './model';

export const SY_CODE = extractBlock(template, 'bool shunting_yard(');
const line = lineFinder(SY_CODE);
const findAfter = (needle: string, after: string) => {
	const lines = SY_CODE.split('\n');
	const a = line(after);
	for (let i = a; i < lines.length; i++) if (lines[i].includes(needle)) return i + 1;
	throw new Error(`code panel: ${needle} after ${after}`);
};
export const SY_LINES = {
	start: line('vector<char> ops;'),
	num: line('out(k);'),
	prefix: line('ops.push_back(k.kind);  // a prefix'),
	closeReduce: line("while (!ops.empty() && ops.back() != '(') out("),
	close: findAfter('ops.pop_back();', "if (ops.empty()) return false;  // no matching '('"),
	binReduce: findAfter('out(Tok{ops.back(), 0}), ops.pop_back();', 'int q = prec(k.kind);'),
	binPush: findAfter('ops.push_back(k.kind);', 'int q = prec(k.kind);'),
	endReduce: findAfter('out(Tok{ops.back(), 0}), ops.pop_back();', "if (ops.back() == '(') return false;"),
	ret: findAfter('return true;', "if (ops.back() == '(') return false;"),
};

/** The worked example of the page. */
export const SY_EXAMPLE = '7 - 2 * (1 + 2) ^ 2 - 3';

/** How an operator is drawn in a cell: the unary minus as "u-". */
const show = (k: string) => (k === '~' ? 'u-' : k);

const text = {
	en: { input: 'input tokens', ops: 'ops: waiting operators (bottom → top)', vals: 'vals: values (bottom → top)', out: 'postfix output so far', next: 'k', read: 'already read', cur: 'token being read', waiting: 'waiting operator or (', fresh: 'value just computed', top: 'top', empty: 'empty', end: 'end', unary: 'unary' },
	vi: { input: 'các token đầu vào', ops: 'ops: toán tử đang chờ (đáy → đỉnh)', vals: 'vals: các giá trị (đáy → đỉnh)', out: 'dạng hậu tố đã in', next: 'k', read: 'đã đọc', cur: 'token đang đọc', waiting: 'toán tử hoặc ( đang chờ', fresh: 'giá trị vừa tính', top: 'đỉnh', empty: 'rỗng', end: 'hết', unary: 'một ngôi' },
} satisfies Record<Lang, Record<string, string>>;

export const syMessages: Messages = {
	en: {
		start: 'Read the {n} tokens left to right. Numbers go to vals; operators wait on ops until their right operand is complete.',
		num: 'Number {tok}: push it on vals. An operator is expected next.',
		open: "'(' : push it on ops. It is a wall: nothing below it is applied until the matching ')'.",
		prefix: 'Unary minus: push it on ops. A prefix operator never applies anything: its operand has not been read yet.',
		'push.empty': "'{op}' (priority {q}): ops is empty, so it waits.",
		'push.paren': "'{op}' (priority {q}): the top of ops is '(', so it waits.",
		'push.lower': "'{op}' (priority {q}): the top '{top}' has lower priority {tq}; it must keep waiting, because '{op}' grabs the value on its left first. Push '{op}'.",
		'push.right': "'{op}' (priority {q}) meets an equal '{top}', but '^' is right-associative: the one below keeps waiting. Push '{op}'.",
		'push.after': "Then push '{op}' (priority {q}) on ops. It applied {k} waiting operators first.",
		reduce: "'{tok}' arrived and '{op}' on top has priority {tq} ≥ {q}: its right operand is complete. Apply it: {a} {op} {b} = {r}.",
		'reduce.higher': "'{tok}' arrived and '{op}' on top has higher priority {tq} > {q}: apply it: {a} {op} {b} = {r}.",
		'reduce.unary': "'{tok}' arrived and the unary minus on top has priority 3 > {q}: apply it: -({a}) = {r}.",
		'reduce.close': "')' : apply everything above the '(': {a} {op} {b} = {r}.",
		'reduce.closeUnary': "')' : apply everything above the '(': -({a}) = {r}.",
		close: "')' : pop the matching '('. The group is now one value, {v}, on top of vals.",
		'reduce.end': 'End of input: apply the waiting {op}: {a} {op} {b} = {r}.',
		'reduce.endUnary': 'End of input: apply the waiting unary minus: -({a}) = {r}.',
		end: 'Done: vals holds one value, {v}. {red} operators were applied, ops never held more than {maxOps}. The postfix output is {post}.',
	},
	vi: {
		start: 'Đọc {n} token từ trái sang phải. Số vào vals; toán tử chờ trên ops cho đến khi toán hạng bên phải của nó đã đầy đủ.',
		num: 'Số {tok}: đẩy vào vals. Tiếp theo phải là một toán tử.',
		open: "'(' : đẩy vào ops. Nó là bức tường: không toán tử nào bên dưới được áp dụng cho đến khi gặp ')' tương ứng.",
		prefix: 'Dấu trừ một ngôi: đẩy vào ops. Toán tử tiền tố không áp dụng gì cả: toán hạng của nó còn chưa được đọc.',
		'push.empty': "'{op}' (độ ưu tiên {q}): ops rỗng, nên nó chờ.",
		'push.paren': "'{op}' (độ ưu tiên {q}): đỉnh ops là '(', nên nó chờ.",
		'push.lower': "'{op}' (độ ưu tiên {q}): đỉnh '{top}' có độ ưu tiên thấp hơn, {tq}; nó phải chờ tiếp, vì '{op}' lấy giá trị bên trái trước. Đẩy '{op}'.",
		'push.right': "'{op}' (độ ưu tiên {q}) gặp một '{top}' bằng nó, nhưng '^' kết hợp phải: toán tử bên dưới chờ tiếp. Đẩy '{op}'.",
		'push.after': "Rồi đẩy '{op}' (độ ưu tiên {q}) vào ops. Trước đó nó đã cho áp dụng {k} toán tử đang chờ.",
		reduce: "'{tok}' đến và '{op}' ở đỉnh có độ ưu tiên {tq} ≥ {q}: toán hạng phải của nó đã đầy đủ. Áp dụng: {a} {op} {b} = {r}.",
		'reduce.higher': "'{tok}' đến và '{op}' ở đỉnh có độ ưu tiên cao hơn, {tq} > {q}: áp dụng: {a} {op} {b} = {r}.",
		'reduce.unary': "'{tok}' đến và dấu trừ một ngôi ở đỉnh có độ ưu tiên 3 > {q}: áp dụng: -({a}) = {r}.",
		'reduce.close': "')' : áp dụng mọi toán tử phía trên '(': {a} {op} {b} = {r}.",
		'reduce.closeUnary': "')' : áp dụng mọi toán tử phía trên '(': -({a}) = {r}.",
		close: "')' : bỏ '(' tương ứng. Cả nhóm giờ là một giá trị, {v}, ở đỉnh vals.",
		'reduce.end': 'Hết đầu vào: áp dụng {op} đang chờ: {a} {op} {b} = {r}.',
		'reduce.endUnary': 'Hết đầu vào: áp dụng dấu trừ một ngôi đang chờ: -({a}) = {r}.',
		end: 'Xong: vals còn đúng một giá trị, {v}. Đã áp dụng {red} toán tử, ops chưa bao giờ chứa quá {maxOps} phần tử. Dạng hậu tố là {post}.',
	},
};

export const syErrors: Messages = {
	en: {
		empty: 'Enter an expression.',
		chars: 'Use only digits, spaces, + - * / ^ and parentheses.',
		count: 'Use 1 to 16 tokens.',
		syntax: 'This is not a valid expression (a missing operand or parenthesis, or two operands in a row).',
		math: 'The value is undefined here (division by zero, a negative or huge exponent).',
		big: 'Keep every intermediate value below 10^15 in absolute value.',
	},
	vi: {
		empty: 'Bạn hãy nhập một biểu thức.',
		chars: 'Bạn chỉ dùng chữ số, dấu cách, + - * / ^ và dấu ngoặc.',
		count: 'Bạn dùng từ 1 đến 16 token.',
		syntax: 'Đây không phải biểu thức hợp lệ (thiếu toán hạng hoặc dấu ngoặc, hoặc hai toán hạng liền nhau).',
		math: 'Giá trị không xác định (chia cho 0, số mũ âm hoặc quá lớn).',
		big: 'Bạn giữ mọi giá trị trung gian có trị tuyệt đối nhỏ hơn 10^15.',
	},
};

/** Steps of the shunting-yard on a valid expression (see parse for the limits). */
export function* syRun(s: string, lang: Lang): Generator<Step<ApFrame>> {
	const t = tokenize(s)!;
	const tr = shuntingYard(t);
	const L = text[lang];
	const legend = [
		{ mark: 'visited' as Mark, label: L.read },
		{ mark: 'active' as Mark, label: L.cur },
		{ mark: 'candidate' as Mark, label: L.waiting },
		{ mark: 'done' as Mark, label: L.fresh },
	];
	const frame = (e: number, readUpTo: number, cur: number, fresh: boolean): ApFrame => {
		const ops = e < 0 ? [] : tr.ops[e];
		const vals = e < 0 ? [] : tr.vals[e];
		const inMarks: Record<number, Mark | undefined> = {};
		for (let i = 0; i < t.length; i++) if (i < readUpTo) inMarks[i] = 'visited';
		if (cur >= 0) inMarks[cur] = 'active';
		const postLen = e < 0 ? 0 : countPostfix(e);
		const post = tr.postfix.slice(0, postLen).map(show);
		return {
			rows: [
				{
					title: L.input,
					values: t.map((k) => k.text),
					subs: t.map((k) => (k.kind === '~' ? L.unary : undefined)),
					marks: inMarks,
					pointers: cur >= 0 ? [{ at: cur, label: L.next, mark: 'active' }] : [],
				},
				{
					title: L.ops,
					values: ops.map(show),
					marks: Object.fromEntries(ops.map((_, i) => [i, 'candidate' as Mark])),
					pointers: ops.length ? [{ at: ops.length - 1, label: L.top }] : [],
					indexBase: null,
					empty: L.empty,
				},
				{
					title: L.vals,
					values: vals.map((v) => String(v)),
					marks: fresh && vals.length ? { [vals.length - 1]: 'done' } : {},
					pointers: vals.length ? [{ at: vals.length - 1, label: L.top }] : [],
					indexBase: null,
					empty: L.empty,
				},
				{ title: L.out, values: post, indexBase: null, empty: '—' },
			],
			stats: [
				{ label: 'ops.size()', value: ops.length },
				{ label: 'vals.size()', value: vals.length },
			],
			legend,
		};
	};
	// postfix length after event e = numbers read + reductions so far
	const countPostfix = (e: number) => tr.events.slice(0, e + 1).filter((x) => x.type === 'num' || x.type === 'reduce').length;

	yield { state: frame(-1, 0, -1, false), line: SY_LINES.start, msg: 'start', vars: { n: t.length } };
	for (let e = 0; e < tr.events.length; e++) {
		const ev = tr.events[e];
		if (ev.type === 'num') {
			yield { state: frame(e, ev.at, ev.at, false), line: SY_LINES.num, msg: 'num', vars: { k: ev.at, tok: t[ev.at].text } };
		} else if (ev.type === 'push') {
			const k = t[ev.at];
			if (k.kind === '(') yield { state: frame(e, ev.at, ev.at, false), line: SY_LINES.prefix, msg: 'open', vars: { k: ev.at } };
			else if (k.kind === '~') yield { state: frame(e, ev.at, ev.at, false), line: SY_LINES.prefix, msg: 'prefix', vars: { k: ev.at } };
			else {
				const q = prec(k.kind);
				const below = tr.ops[e].slice(0, -1);
				const top = below[below.length - 1];
				let msg: string;
				if (ev.popped > 0) msg = 'push.after';
				else if (top === undefined) msg = 'push.empty';
				else if (top === '(') msg = 'push.paren';
				else if (prec(top) === q && rightAssoc(k.kind)) msg = 'push.right';
				else msg = 'push.lower';
				yield {
					state: frame(e, ev.at, ev.at, false),
					line: SY_LINES.binPush,
					msg,
					vars: { k: ev.at, op: k.kind, q },
					args: { top: top ? show(top) : '', tq: top ? prec(top) : 0, k: ev.popped },
				};
			}
		} else if (ev.type === 'reduce') {
			const isEnd = ev.at < 0;
			const k: Tok | undefined = isEnd ? undefined : t[ev.at];
			const unary = ev.op === '~';
			let msg: string;
			let ln: number;
			if (isEnd) (msg = unary ? 'reduce.endUnary' : 'reduce.end'), (ln = SY_LINES.endReduce);
			else if (k!.kind === ')') (msg = unary ? 'reduce.closeUnary' : 'reduce.close'), (ln = SY_LINES.closeReduce);
			else {
				const q = prec(k!.kind);
				msg = unary ? 'reduce.unary' : prec(ev.op) > q ? 'reduce.higher' : 'reduce';
				ln = SY_LINES.binReduce;
			}
			const cur = isEnd ? -1 : ev.at;
			yield {
				state: frame(e, isEnd ? t.length : ev.at, cur, true),
				line: ln,
				msg,
				vars: { op: show(ev.op), r: String(ev.result) },
				args: { tok: k ? k.text : '', q: k ? prec(k.kind) : 0, tq: prec(ev.op), a: String(ev.a), b: String(ev.b) },
			};
		} else if (ev.type === 'close') {
			const vals = tr.vals[e];
			yield { state: frame(e, ev.at, ev.at, false), line: SY_LINES.close, msg: 'close', vars: { k: ev.at }, args: { v: String(vals[vals.length - 1]) } };
		} else {
			yield {
				state: frame(e, t.length, -1, true),
				line: SY_LINES.ret,
				msg: 'end',
				vars: { v: String(tr.value) },
				args: { red: tr.reductions, maxOps: tr.maxOps, post: tr.postfix.map(show).join(' ') },
			};
		}
	}
}

/** Validates an expression for the visualizer: at most 16 tokens, valid, defined, values below 1e15. */
export function parseExpression(raw: string): { ok: true; value: string } | { ok: false; error: string } {
	const s = raw.trim().replace(/\s+/g, ' ');
	if (!s) return { ok: false, error: 'empty' };
	const t = tokenize(s);
	if (!t) return { ok: false, error: 'chars' };
	if (t.length < 1 || t.length > 16) return { ok: false, error: 'count' };
	const tr = shuntingYard(t);
	if (!tr.ok) return { ok: false, error: 'syntax' };
	const all = tr.vals.flat();
	if (all.some((v) => v === null)) return { ok: false, error: 'math' };
	if (all.some((v) => v !== null && (v >= 10n ** 15n || v <= -(10n ** 15n)))) return { ok: false, error: 'big' };
	return { ok: true, value: s };
}

/** A random valid expression of 7..15 tokens with small numbers. */
export function randomExpression(rnd: () => number): string {
	const ri = (lo: number, hi: number) => lo + Math.floor(rnd() * (hi - lo + 1));
	for (;;) {
		const gen = (d: number): string => {
			if (d === 0 || rnd() < 0.25) return String(ri(1, 9));
			const r = rnd();
			if (r < 0.1) return rnd() < 0.5 ? `-${ri(1, 9)}` : `-(${gen(d - 1)})`;
			if (r < 0.25) return `(${gen(d - 1)})`;
			const op = '+-*/^'[ri(0, 4)];
			const right = op === '^' ? String(ri(0, 3)) : gen(d - 1);
			return `${gen(d - 1)} ${op} ${right}`;
		};
		const s = gen(3);
		const p = parseExpression(s);
		if (p.ok) {
			const n = tokenize(p.value)!.length;
			if (n >= 7 && n <= 15) return p.value;
		}
	}
}

export const syDemo: EngineDemo<string, ApFrame> = {
	id: 'shunting-yard',
	code: SY_CODE,
	messages: syMessages,
	errors: syErrors,
	fields: [{ key: 'e', label: { en: 'Expression', vi: 'Biểu thức' }, hint: { en: 'integers, + - * / ^ ( ), up to 16 tokens', vi: 'số nguyên, + - * / ^ ( ), tối đa 16 token' } }],
	example: SY_EXAMPLE,
	random: randomExpression,
	format: (s) => ({ e: s }),
	parse: (raw) => parseExpression(raw.e ?? ''),
	run: (s, lang) => syRun(s, lang),
};

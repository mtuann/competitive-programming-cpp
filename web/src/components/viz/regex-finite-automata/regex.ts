/**
 * Model of the Regular Expressions / Finite Automata visualizer. It runs the lines of
 * templates/strings/regex-thompson-nfa.cpp: the shunting-yard conversion to postfix (with an explicit
 * concatenation operator), Thompson's construction one postfix symbol at a time, and the state-set
 * simulation (epsilon closure at the start and after every character).
 * Convention: 0-based std::string; full-string membership; states are numbered in creation order.
 */
import type { Messages, Step } from '../kit/types';

export const EXAMPLE_REGEX = '(a|b)*abb';
export const EXAMPLE_TEXT = 'aabb';
export const MAX_REGEX = 14;
export const MAX_TEXT = 12;
/** The internal concatenation operator of the template ('\x01'); shown as '·'. */
export const CONCAT = '\u0001';

export type NType = 'CHAR' | 'ANY' | 'SPLIT' | 'MATCH';
export interface NState {
	id: number;
	type: NType;
	ch: string;
	out1: number;
	out2: number;
}
export interface Fragment {
	start: number;
	outs: number[]; // 2 * state + (0 for out1, 1 for out2)
	text: string;
}
export interface Nfa {
	states: NState[];
	start: number;
	accept: number;
}

export interface RxState {
	regex: string;
	postfix: string;
	/** Index of the postfix symbol just processed (-1 before the first, postfix.length after the build). */
	k: number;
	phase: 'build' | 'run';
	nodes: NState[];
	fragments: Fragment[];
	/** States created by this step. */
	created: number[];
	start: number;
	accept: number;
	text: string;
	/** Characters already consumed. */
	pos: number;
	/** The current closed state set (CHAR, ANY and MATCH states only). */
	active: number[];
	/** States of the previous set that can read the current character. */
	moved: number[];
	/** States of the previous set that cannot read it. */
	stuck: number[];
	verdict: 'match' | 'nomatch' | null;
}

export const isLiteral = (c: string) => !'()|*+?'.includes(c) && c !== CONCAT;
const endsOperand = (c: string) => isLiteral(c) || c === ')' || c === '*' || c === '+' || c === '?';
const startsOperand = (c: string) => isLiteral(c) || c === '(';

/** Shunting-yard exactly as in the template. */
export function toPostfix(re: string): string {
	let out = '';
	const ops: string[] = [];
	const prec = (op: string) => (op === '|' ? 1 : 2);
	const pushOp = (op: string) => {
		while (ops.length && ops[ops.length - 1] !== '(' && prec(ops[ops.length - 1]) >= prec(op)) out += ops.pop();
		ops.push(op);
	};
	for (let i = 0; i < re.length; i++) {
		const c = re[i];
		if (i > 0 && endsOperand(re[i - 1]) && startsOperand(c)) pushOp(CONCAT);
		if (isLiteral(c) || c === '*' || c === '+' || c === '?') out += c;
		else if (c === '(') ops.push(c);
		else if (c === ')') {
			while (ops.length && ops[ops.length - 1] !== '(') out += ops.pop();
			ops.pop();
		} else pushOp(c);
	}
	while (ops.length) out += ops.pop();
	return out;
}

export const showPostfix = (p: string) => [...p].map((c) => (c === CONCAT ? '·' : c)).join('');

/** Well-formedness check (recursive descent): balanced parentheses, no empty operand. */
export function wellFormed(re: string): boolean {
	let pos = 0;
	const alt = (): boolean => {
		if (!concat()) return false;
		while (re[pos] === '|') {
			pos++;
			if (!concat()) return false;
		}
		return true;
	};
	const concat = (): boolean => {
		if (!repeat()) return false;
		while (pos < re.length && re[pos] !== '|' && re[pos] !== ')') if (!repeat()) return false;
		return true;
	};
	const repeat = (): boolean => {
		if (!atom()) return false;
		while ('*+?'.includes(re[pos] ?? 'x')) pos++;
		return true;
	};
	const atom = (): boolean => {
		const c = re[pos];
		if (c === undefined) return false;
		if (c === '(') {
			pos++;
			if (!alt() || re[pos] !== ')') return false;
			pos++;
			return true;
		}
		if (!isLiteral(c)) return false;
		pos++;
		return true;
	};
	return re.length > 0 && alt() && pos === re.length;
}

export function parseInput(regex: string, text: string): { regex: string; text: string } | null {
	const r = regex.trim();
	const t = text.trim();
	if (r.length < 1 || r.length > MAX_REGEX || !/^[a-z.|*+?()]+$/.test(r) || !wellFormed(r)) return null;
	if (t.length > MAX_TEXT || !/^[a-z]*$/.test(t)) return null;
	return { regex: r, text: t };
}

const wrap = (s: string) => (s.length === 1 || (s.startsWith('(') && s.endsWith(')')) ? s : `(${s})`);

export function lineOf(code: string, needle: string): number {
	return code.split('\n').findIndex((l) => l.includes(needle)) + 1;
}

/** The code panel: build(), closure() and matches() of the template. */
export function extractCode(template: string): string {
	const a = template.indexOf('    void build(const string &postfix)');
	const b = template.indexOf('    // Subset construction');
	if (a < 0 || b < 0) return template;
	return template
		.slice(a, b)
		.replace(/\s+$/, '')
		.split('\n')
		.map((l) => l.replace(/^ {4}/, ''))
		.join('\n');
}

/** Epsilon closure, the same traversal order as the template (explicit stack, out1 first). */
export function closure(states: NState[], from: number[], into: number[] = [], seen = new Set<number>()): number[] {
	for (const s0 of from) {
		const todo = [s0];
		while (todo.length) {
			const x = todo.pop()!;
			if (x < 0 || seen.has(x)) continue;
			seen.add(x);
			if (states[x].type === 'SPLIT') {
				todo.push(states[x].out2);
				todo.push(states[x].out1);
			} else into.push(x);
		}
	}
	return into;
}

export function* run(regex: string, text: string, code: string): Generator<Step<RxState>> {
	const L = {
		lit: lineOf(code, "add_state(c == '.' ? ANY : CHAR"),
		concat: lineOf(code, 'patch(a.outs, b.start);'),
		alt: lineOf(code, 'add_state(SPLIT, 0, a.start, b.start)'),
		star: lineOf(code, 'patch(a.outs, s);  // loop back'),
		plus: lineOf(code, 'st.push_back({a.start, {2 * s + 1}});'),
		quest: lineOf(code, 'a.outs.push_back(2 * s + 1);'),
		accept: lineOf(code, 'patch(st.back().outs, accept);'),
		closure0: lineOf(code, 'closure(start, cur, mark, stamp);'),
		move: lineOf(code, 'closure(s.out1, nxt, mark, stamp)'),
		dead: lineOf(code, 'if (cur.empty()) return false;'),
		final: lineOf(code, 'return mark[accept] == stamp;'),
	};
	const postfix = toPostfix(regex);
	const nodes: NState[] = [];
	const stack: Fragment[] = [];
	const add = (type: NType, ch: string, out1: number, out2: number) => {
		nodes.push({ id: nodes.length, type, ch, out1, out2 });
		return nodes.length - 1;
	};
	const patch = (outs: number[], target: number) => {
		for (const e of outs) {
			if (e & 1) nodes[e >> 1].out2 = target;
			else nodes[e >> 1].out1 = target;
		}
	};
	let st: RxState = {
		regex,
		postfix,
		k: -1,
		phase: 'build',
		nodes: [],
		fragments: [],
		created: [],
		start: -1,
		accept: -1,
		text,
		pos: 0,
		active: [],
		moved: [],
		stuck: [],
		verdict: null,
	};
	const snap = (extra: Partial<RxState> = {}): RxState => ({
		...st,
		nodes: nodes.map((n) => ({ ...n })),
		fragments: stack.map((f) => ({ ...f, outs: [...f.outs] })),
		...extra,
	});

	yield { state: snap(), msg: 'start', args: { regex, postfix: showPostfix(postfix) } };

	for (let k = 0; k < postfix.length; k++) {
		const c = postfix[k];
		let msg: string;
		let args: Record<string, string | number> = {};
		let line: number;
		const before = nodes.length;
		if (isLiteral(c)) {
			const s = add(c === '.' ? 'ANY' : 'CHAR', c, -1, -1);
			stack.push({ start: s, outs: [2 * s], text: c });
			msg = c === '.' ? 'any' : 'lit';
			args = { c, s };
			line = L.lit;
		} else if (c === CONCAT) {
			const b = stack.pop()!;
			const a = stack.pop()!;
			patch(a.outs, b.start);
			stack.push({ start: a.start, outs: b.outs, text: a.text + b.text });
			msg = 'concat';
			args = { left: a.text, right: b.text, to: b.start };
			line = L.concat;
		} else if (c === '|') {
			const b = stack.pop()!;
			const a = stack.pop()!;
			const s = add('SPLIT', '', a.start, b.start);
			stack.push({ start: s, outs: [...a.outs, ...b.outs], text: `(${a.text}|${b.text})` });
			msg = 'alt';
			args = { left: a.text, right: b.text, s, x: a.start, y: b.start };
			line = L.alt;
		} else {
			const a = stack.pop()!;
			const s = add('SPLIT', '', a.start, -1);
			if (c === '*') {
				patch(a.outs, s);
				stack.push({ start: s, outs: [2 * s + 1], text: wrap(a.text) + '*' });
				msg = 'star';
				line = L.star;
			} else if (c === '+') {
				patch(a.outs, s);
				stack.push({ start: a.start, outs: [2 * s + 1], text: wrap(a.text) + '+' });
				msg = 'plus';
				line = L.plus;
			} else {
				stack.push({ start: s, outs: [...a.outs, 2 * s + 1], text: wrap(a.text) + '?' });
				msg = 'quest';
				line = L.quest;
			}
			args = { inner: a.text, s, x: a.start };
		}
		const created = nodes.slice(before).map((n) => n.id);
		st = { ...st, k, created };
		yield { state: snap(), line, msg, vars: { symbol: c === CONCAT ? '·' : c, fragments: stack.length }, args };
	}

	const accept = add('MATCH', '', -1, -1);
	let start = accept;
	if (stack.length) {
		patch(stack[stack.length - 1].outs, accept);
		start = stack[stack.length - 1].start;
	}
	st = { ...st, k: postfix.length, created: [accept], start, accept };
	yield { state: snap(), line: L.accept, msg: 'accept', vars: { start, accept, states: nodes.length }, args: { m: regex.length } };

	let cur = closure(nodes, [start]);
	st = { ...st, phase: 'run', created: [], active: [...cur] };
	yield {
		state: snap(),
		line: L.closure0,
		msg: 'closure0',
		vars: { active: cur.length },
		args: { set: setText(cur, nodes) },
	};

	for (let i = 0; i < text.length; i++) {
		const c = text[i];
		const moved = cur.filter((x) => nodes[x].type === 'ANY' || (nodes[x].type === 'CHAR' && nodes[x].ch === c));
		const stuck = cur.filter((x) => !moved.includes(x));
		st = { ...st, pos: i, moved, stuck };
		yield {
			state: snap(),
			line: L.move,
			msg: moved.length ? 'move' : 'moveNone',
			vars: { c, i },
			args: { c, from: moved.join(', ') },
		};
		const nxt = closure(
			nodes,
			moved.map((x) => nodes[x].out1),
		);
		cur = nxt;
		st = { ...st, pos: i + 1, active: [...cur], moved: [], stuck: [] };
		if (!cur.length) {
			st = { ...st, verdict: 'nomatch' };
			yield { state: snap(), line: L.dead, msg: 'dead', vars: { c, active: 0 }, args: { c, i: i + 1 } };
			return;
		}
		yield {
			state: snap(),
			line: L.move,
			msg: 'closure',
			vars: { c, active: cur.length },
			args: { c, set: setText(cur, nodes), prefix: text.slice(0, i + 1) },
		};
	}
	const ok = cur.includes(accept);
	st = { ...st, verdict: ok ? 'match' : 'nomatch' };
	yield {
		state: snap(),
		line: L.final,
		msg: ok ? 'match' : 'nomatch',
		vars: { accepted: ok ? 1 : 0 },
		args: { text: text === '' ? 'ε' : text, regex, accept },
	};
}

function setText(set: number[], nodes: NState[]): string {
	return (
		'{' +
		[...set]
			.sort((a, b) => a - b)
			.map((x) => (nodes[x].type === 'MATCH' ? `${x}✓` : `${x}`))
			.join(', ') +
		'}'
	);
}

/** The finished NFA (no steps): used by figures and tests. */
export function buildNfa(regex: string, code = ''): Nfa {
	let last: RxState | undefined;
	for (const s of run(regex, '', code)) {
		last = s.state;
		if (s.msg === 'accept') break;
	}
	return { states: last!.nodes, start: last!.start, accept: last!.accept };
}

/** Active sets after each prefix (index 0 = before any character); stops at an empty set. */
export function trace(nfa: Nfa, text: string): number[][] {
	let cur = closure(nfa.states, [nfa.start]);
	const out = [cur];
	for (const c of text) {
		const moved = cur.filter((x) => nfa.states[x].type === 'ANY' || (nfa.states[x].type === 'CHAR' && nfa.states[x].ch === c));
		cur = closure(
			nfa.states,
			moved.map((x) => nfa.states[x].out1),
		);
		out.push(cur);
		if (!cur.length) break;
	}
	return out;
}

export function matches(nfa: Nfa, text: string): boolean {
	const t = trace(nfa, text);
	return t.length === text.length + 1 && t[text.length].includes(nfa.accept);
}

/** Subset construction over an alphabet, as in to_dfa(): DFA states are sorted closed sets. */
export function toDfa(nfa: Nfa, alphabet: string) {
	const key = (s: number[]) => [...s].sort((a, b) => a - b).join(',');
	const sets: number[][] = [];
	const id = new Map<string, number>();
	const next: number[][] = [];
	const intern = (s: number[]) => {
		const k = key(s);
		if (!id.has(k)) {
			id.set(k, sets.length);
			sets.push([...s].sort((a, b) => a - b));
			next.push([]);
		}
		return id.get(k)!;
	};
	intern(closure(nfa.states, [nfa.start]));
	for (let v = 0; v < sets.length; v++)
		for (const c of alphabet) {
			const moved = sets[v].filter((x) => nfa.states[x].type === 'ANY' || (nfa.states[x].type === 'CHAR' && nfa.states[x].ch === c));
			next[v].push(
				intern(
					closure(
						nfa.states,
						moved.map((x) => nfa.states[x].out1),
					),
				),
			);
		}
	return { sets, next, accepting: sets.map((s) => s.includes(nfa.accept)) };
}

/** Layout: x = longest forward path from the start (back edges of a DFS removed), y = order inside a layer. */
export function layoutNfa(nfa: Nfa): Map<number, { x: number; y: number }> {
	const n = nfa.states.length;
	const succ = (v: number) => [nfa.states[v].out1, nfa.states[v].out2].filter((x) => x >= 0);
	const color = new Array(n).fill(0);
	const forward: [number, number][] = [];
	const order: number[] = [];
	const dfs = (v: number) => {
		color[v] = 1;
		for (const u of succ(v)) {
			if (color[u] === 1) continue; // back edge: a loop of * or +
			forward.push([v, u]);
			if (color[u] === 0) dfs(u);
		}
		color[v] = 2;
		order.push(v);
	};
	dfs(nfa.start);
	for (let v = 0; v < n; v++) if (color[v] === 0) dfs(v);
	const depth = new Array(n).fill(0);
	for (const v of order.reverse()) for (const [a, b] of forward) if (a === v) depth[b] = Math.max(depth[b], depth[a] + 1);
	const maxD = Math.max(1, ...depth);
	const layers = new Map<number, number[]>();
	for (let v = 0; v < n; v++) layers.set(depth[v], [...(layers.get(depth[v]) ?? []), v]);
	const maxRows = Math.max(...[...layers.values()].map((l) => l.length));
	const pos = new Map<number, { x: number; y: number }>();
	for (const [d, ids] of layers) {
		ids.forEach((v, j) => {
			const y = maxRows === 1 ? 0.5 : (j + (maxRows - ids.length) / 2) / (maxRows - 1);
			pos.set(v, { x: d / maxD, y });
		});
	}
	return pos;
}

export const messages: Messages = {
	en: {
		start: 'Regex "{regex}". First make concatenation explicit and convert to postfix: {postfix} (· = concatenation). Each postfix symbol builds or combines fragments on a stack.',
		lit: "Literal '{c}': new state {s} that reads '{c}'; its exit is still dangling. Push the fragment.",
		any: "Wildcard '.': new state {s} that reads any one character. Push the fragment.",
		concat: 'Concatenation: pop "{right}" and "{left}", patch the dangling exits of "{left}" to the start {to} of "{right}". One fragment, no new state.',
		alt: 'Alternation: pop "{right}" and "{left}"; new split state {s} with epsilon moves to {x} and {y}. The exits of both stay dangling.',
		star: 'Star on "{inner}": new split state {s}; it can enter the fragment (to {x}) or leave. The fragment\'s exits loop back to {s}.',
		plus: 'Plus on "{inner}": new split state {s} after the fragment; it loops back to {x} or leaves. The fragment still starts at {x}, so one pass is required.',
		quest: 'Question mark on "{inner}": new split state {s} that enters the fragment (to {x}) or skips it.',
		accept: 'One fragment is left: patch its exits to the new accepting state {accept}. The NFA has {states} states for a regex of length {m} (at most m + 1).',
		closure0: 'Simulation. Start set = epsilon closure of the start state: {set}. Only states that read a character (or accept) are kept; splits are passed through.',
		move: "Read '{c}': states {from} can read it. Every other state of the set dies.",
		moveNone: "Read '{c}': no state of the set can read it.",
		closure: 'Follow the exits of those states and take the epsilon closure: the set after "{prefix}" is {set}.',
		dead: "The set is empty after {i} characters: no way to continue, the text does not match. Stop early.",
		match: 'End of the text "{text}": the set contains the accepting state {accept}, so the whole text matches.',
		nomatch: 'End of the text "{text}": the accepting state {accept} is not in the set, so the text does not match (full-string membership).',
	},
	vi: {
		start: 'Biểu thức chính quy "{regex}". Trước hết thêm phép nối một cách tường minh và chuyển sang dạng hậu tố: {postfix} (· = phép nối). Mỗi ký hiệu hậu tố tạo hoặc ghép các mảnh trên một ngăn xếp.',
		lit: "Ký tự '{c}': trạng thái mới {s} đọc '{c}'; lối ra của nó còn treo. Đẩy mảnh vào ngăn xếp.",
		any: "Ký tự đại diện '.': trạng thái mới {s} đọc một ký tự bất kỳ. Đẩy mảnh vào ngăn xếp.",
		concat: 'Phép nối: lấy ra "{right}" và "{left}", nối các lối ra treo của "{left}" vào trạng thái đầu {to} của "{right}". Còn một mảnh, không thêm trạng thái.',
		alt: 'Phép hoặc: lấy ra "{right}" và "{left}"; trạng thái rẽ nhánh mới {s} với hai bước epsilon tới {x} và {y}. Lối ra của cả hai vẫn treo.',
		star: 'Sao trên "{inner}": trạng thái rẽ nhánh mới {s}; nó có thể vào mảnh (tới {x}) hoặc đi ra. Các lối ra của mảnh quay về {s}.',
		plus: 'Dấu cộng trên "{inner}": trạng thái rẽ nhánh mới {s} đặt sau mảnh; nó quay lại {x} hoặc đi ra. Mảnh vẫn bắt đầu ở {x}, nên phải đi qua ít nhất một lần.',
		quest: 'Dấu hỏi trên "{inner}": trạng thái rẽ nhánh mới {s} vào mảnh (tới {x}) hoặc bỏ qua nó.',
		accept: 'Chỉ còn một mảnh: nối các lối ra của nó vào trạng thái chấp nhận mới {accept}. NFA có {states} trạng thái cho biểu thức dài {m} (tối đa m + 1).',
		closure0: 'Mô phỏng. Tập ban đầu = bao đóng epsilon của trạng thái đầu: {set}. Chỉ giữ các trạng thái đọc ký tự (hoặc chấp nhận); các trạng thái rẽ nhánh được đi xuyên qua.',
		move: "Đọc '{c}': các trạng thái {from} đọc được nó. Mọi trạng thái khác trong tập bị loại.",
		moveNone: "Đọc '{c}': không trạng thái nào trong tập đọc được nó.",
		closure: 'Đi theo lối ra của các trạng thái đó và lấy bao đóng epsilon: tập sau "{prefix}" là {set}.',
		dead: 'Tập rỗng sau {i} ký tự: không thể đi tiếp, văn bản không khớp. Dừng sớm.',
		match: 'Hết văn bản "{text}": tập chứa trạng thái chấp nhận {accept}, nên cả văn bản khớp.',
		nomatch: 'Hết văn bản "{text}": trạng thái chấp nhận {accept} không có trong tập, nên văn bản không khớp (khớp toàn bộ xâu).',
	},
};

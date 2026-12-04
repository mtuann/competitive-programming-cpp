/**
 * Expression parsing model for the topic page: the same tokenizer, recursive descent and shunting-yard as
 * templates/foundations/expression-parser.cpp, on exact integers (BigInt), plus the expression tree.
 * Every number the page prints is computed here and asserted in expression-parsing.test.ts.
 */

/** 'n' number, a binary operator or parenthesis, or '~' (unary minus). */
export interface Tok {
	kind: string;
	num: bigint;
	/** Text as typed ('-' for a unary minus too). */
	text: string;
}

export function tokenize(s: string): Tok[] | null {
	const t: Tok[] = [];
	for (let i = 0; i < s.length; ) {
		const c = s[i];
		if (c === ' ') {
			i += 1;
		} else if (c >= '0' && c <= '9') {
			let j = i;
			while (j < s.length && s[j] >= '0' && s[j] <= '9') j += 1;
			if (j - i > 18) return null;
			t.push({ kind: 'n', num: BigInt(s.slice(i, j)), text: s.slice(i, j) });
			i = j;
		} else if ('+-*/^()'.includes(c)) {
			const prev = t[t.length - 1];
			const operandExpected = !prev || (prev.kind !== 'n' && prev.kind !== ')');
			if (operandExpected && c === '-') t.push({ kind: '~', num: 0n, text: '-' });
			else if (!(operandExpected && c === '+')) t.push({ kind: c, num: 0n, text: c });
			i += 1;
		} else {
			return null;
		}
	}
	return t;
}

/** Integer semantics: '/' truncates toward zero (C++), '^' needs a non-negative exponent. Null = undefined. */
export function applyOp(op: string, a: bigint, b: bigint): bigint | null {
	if (op === '+') return a + b;
	if (op === '-') return a - b;
	if (op === '*') return a * b;
	if (op === '/') return b === 0n ? null : a / b;
	if (op === '^') return b < 0n || b > 64n ? null : a ** b;
	return null;
}

export const prec = (op: string) => (op === '+' || op === '-' ? 1 : op === '*' || op === '/' ? 2 : op === '~' ? 3 : op === '^' ? 4 : 0);
export const rightAssoc = (op: string) => op === '^' || op === '~';

/** Expression tree node (what both parsers build implicitly). */
export interface Node {
	kind: string; // 'n', '~' or a binary operator
	num?: bigint;
	l?: Node;
	r?: Node;
}

export class ParseError extends Error {}

/** Recursive descent, building the tree. `leftRecursionFix = false` uses expr := term '-' expr (the wrong grammar). */
export function parseRD(t: Tok[], opts: { rightRecursive?: boolean } = {}): Node {
	let p = 0;
	const peek = () => (p < t.length ? t[p].kind : '$');
	const expr = (): Node => {
		let v = term();
		if (opts.rightRecursive) {
			if (peek() === '+' || peek() === '-') {
				const op = t[p++].kind;
				return { kind: op, l: v, r: expr() };
			}
			return v;
		}
		while (peek() === '+' || peek() === '-') {
			const op = t[p++].kind;
			v = { kind: op, l: v, r: term() };
		}
		return v;
	};
	const term = (): Node => {
		let v = unary();
		while (peek() === '*' || peek() === '/') {
			const op = t[p++].kind;
			v = { kind: op, l: v, r: unary() };
		}
		return v;
	};
	const unary = (): Node => {
		if (peek() === '~') {
			p += 1;
			return { kind: '~', l: unary() };
		}
		return power();
	};
	const power = (): Node => {
		const b = primary();
		if (peek() !== '^') return b;
		p += 1;
		return { kind: '^', l: b, r: unary() };
	};
	const primary = (): Node => {
		if (peek() === 'n') return { kind: 'n', num: t[p++].num };
		if (peek() === '(') {
			p += 1;
			const v = expr();
			if (peek() !== ')') throw new ParseError('missing )');
			p += 1;
			return v;
		}
		throw new ParseError('missing operand');
	};
	const v = expr();
	if (p !== t.length) throw new ParseError('extra token');
	return v;
}

export function evalTree(x: Node): bigint | null {
	if (x.kind === 'n') return x.num!;
	if (x.kind === '~') {
		const a = evalTree(x.l!);
		return a === null ? null : -a;
	}
	const a = evalTree(x.l!);
	const b = evalTree(x.r!);
	return a === null || b === null ? null : applyOp(x.kind, a, b);
}

/** Postfix form of a tree (unary minus written '~'), the order the shunting-yard emits. */
export function postfixOf(x: Node): string[] {
	if (x.kind === 'n') return [String(x.num)];
	if (x.kind === '~') return [...postfixOf(x.l!), '~'];
	return [...postfixOf(x.l!), ...postfixOf(x.r!), x.kind];
}

/** One event of the shunting-yard, in the order the template's loop produces it. */
export type SyEvent =
	| { type: 'num'; at: number }
	| { type: 'push'; at: number; popped: number } // an operator or '(' pushed after `popped` reductions
	| { type: 'reduce'; at: number; op: string; a: bigint | null; b: bigint | null; result: bigint | null } // at = token that caused it (-1 = end)
	| { type: 'close'; at: number } // ')' matched its '('
	| { type: 'end' };

export interface SyTrace {
	ok: boolean;
	value: bigint | null;
	events: SyEvent[];
	/** Snapshots after every event: operator stack (as token texts) and value stack. */
	ops: string[][];
	vals: (bigint | null)[][];
	postfix: string[];
	reductions: number;
	maxOps: number;
}

/** The shunting-yard of the template, evaluating with a value stack, recording every event. */
export function shuntingYard(t: Tok[]): SyTrace {
	const ops: string[] = [];
	const vals: (bigint | null)[] = [];
	const events: SyEvent[] = [];
	const opsSnap: string[][] = [];
	const valsSnap: (bigint | null)[][] = [];
	const postfix: string[] = [];
	let reductions = 0;
	let maxOps = 0;
	const snap = (e: SyEvent) => {
		events.push(e);
		opsSnap.push([...ops]);
		valsSnap.push([...vals]);
		maxOps = Math.max(maxOps, ops.length);
	};
	const reduce = (at: number) => {
		const op = ops.pop()!;
		reductions += 1;
		postfix.push(op);
		if (op === '~') {
			const a = vals.pop()!;
			const r = a === null ? null : -a;
			vals.push(r);
			snap({ type: 'reduce', at, op, a, b: null, result: r });
		} else {
			const b = vals.pop()!;
			const a = vals.pop()!;
			const r = a === null || b === null ? null : applyOp(op, a, b);
			vals.push(r);
			snap({ type: 'reduce', at, op, a, b, result: r });
		}
	};
	const fail = (): SyTrace => ({ ok: false, value: null, events, ops: opsSnap, vals: valsSnap, postfix, reductions, maxOps });
	let operandExpected = true;
	for (let i = 0; i < t.length; i++) {
		const k = t[i];
		if (k.kind === 'n') {
			if (!operandExpected) return fail();
			vals.push(k.num);
			postfix.push(String(k.num));
			operandExpected = false;
			snap({ type: 'num', at: i });
		} else if (k.kind === '(' || k.kind === '~') {
			if (!operandExpected) return fail();
			ops.push(k.kind);
			snap({ type: 'push', at: i, popped: 0 });
		} else if (k.kind === ')') {
			if (operandExpected) return fail();
			while (ops.length && ops[ops.length - 1] !== '(') reduce(i);
			if (!ops.length) return fail();
			ops.pop();
			snap({ type: 'close', at: i });
		} else {
			if (operandExpected) return fail();
			const q = prec(k.kind);
			let popped = 0;
			while (ops.length && ops[ops.length - 1] !== '(') {
				const top = ops[ops.length - 1];
				if (!(prec(top) > q || (prec(top) === q && !rightAssoc(k.kind)))) break;
				reduce(i);
				popped += 1;
			}
			ops.push(k.kind);
			operandExpected = true;
			snap({ type: 'push', at: i, popped });
		}
	}
	if (operandExpected) return fail();
	while (ops.length) {
		if (ops[ops.length - 1] === '(') return fail();
		reduce(-1);
	}
	snap({ type: 'end' });
	return { ok: true, value: vals[0], events, ops: opsSnap, vals: valsSnap, postfix, reductions, maxOps };
}

/** Value by recursive descent, or 'error'. */
export function evalRD(s: string, opts: { rightRecursive?: boolean } = {}): bigint | null | 'error' {
	const t = tokenize(s);
	if (!t) return 'error';
	try {
		return evalTree(parseRD(t, opts));
	} catch (e) {
		if (e instanceof ParseError) return 'error';
		throw e;
	}
}

/** Value by shunting-yard, or 'error'. */
export function evalSY(s: string): bigint | null | 'error' {
	const t = tokenize(s);
	if (!t) return 'error';
	const r = shuntingYard(t);
	return r.ok ? r.value : 'error';
}

/** Depth of the C++ recursive descent's call stack on a token list (frames of expr/term/unary/power/primary). */
export function rdMaxDepth(t: Tok[]): number {
	let p = 0;
	let depth = 0;
	let best = 0;
	const enter = <T>(f: () => T): T => {
		depth += 1;
		best = Math.max(best, depth);
		const r = f();
		depth -= 1;
		return r;
	};
	const peek = () => (p < t.length ? t[p].kind : '$');
	const expr = (): void => enter(() => {
		term();
		while (peek() === '+' || peek() === '-') (p += 1), term();
	});
	const term = (): void => enter(() => {
		unary();
		while (peek() === '*' || peek() === '/') (p += 1), unary();
	});
	const unary = (): void => enter(() => {
		if (peek() === '~') {
			p += 1;
			unary();
		} else power();
	});
	const power = (): void => enter(() => {
		primary();
		if (peek() === '^') (p += 1), unary();
	});
	const primary = (): void => enter(() => {
		if (peek() === 'n') p += 1;
		else if (peek() === '(') {
			p += 1;
			expr();
			p += 1;
		}
	});
	expr();
	return best;
}

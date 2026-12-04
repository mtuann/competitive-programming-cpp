/**
 * Static figures of the expression-parsing page (EN and VI). Trees and values come from ./model, step
 * indices from the shunting-yard demo in ./shunting; nothing is typed by hand.
 */
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';
import { stepsOf } from '../kit/stepper/demo';
import { evalTree, parseRD, tokenize, type Node } from './model';
import { SY_EXAMPLE, syDemo } from './shunting';

const T = {
	en: {
		ovTitle: 'The tree of 7 - 2 * (1 + 2) ^ 2 - 3: each operator node is built by the grammar level of its precedence',
		expr: 'expr: + and −, loop',
		term: 'term: * and /, loop',
		power: 'power: ^, right side recursive',
		unary: 'unary minus',
		num: 'number',
		lvlExpr: 'expr',
		lvlTerm: 'term',
		lvlPow: 'power',
		lvlUnary: 'unary',
		cxGood: '(5 − 3) − 2 = {v}: loop, left-associative (correct)',
		cxBad: '5 − (3 − 2) = {v}: expr := term − expr (wrong)',
		ok: 'value the statement means',
		bad: 'wrong value from the right-recursive rule',
	},
	vi: {
		ovTitle: 'Cây của 7 - 2 * (1 + 2) ^ 2 - 3: mỗi nút toán tử do tầng ngữ pháp ứng với độ ưu tiên của nó tạo ra',
		expr: 'expr: + và −, vòng lặp',
		term: 'term: * và /, vòng lặp',
		power: 'power: ^, đệ quy bên phải',
		unary: 'dấu trừ một ngôi',
		num: 'số',
		lvlExpr: 'expr',
		lvlTerm: 'term',
		lvlPow: 'power',
		lvlUnary: 'unary',
		cxGood: '(5 − 3) − 2 = {v}: vòng lặp, kết hợp trái (đúng)',
		cxBad: '5 − (3 − 2) = {v}: expr := term − expr (sai)',
		ok: 'giá trị đề bài muốn',
		bad: 'giá trị sai do luật đệ quy phải',
	},
} as const;

const fmt = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k]));

const levelOf = (k: string) => (k === '+' || k === '-' ? 'expr' : k === '*' || k === '/' ? 'term' : k === '^' ? 'power' : k === '~' ? 'unary' : 'num');
const MARK: Record<string, Mark | undefined> = { expr: 'visited', term: 'candidate', power: 'active', unary: 'range', num: undefined };

interface TreeNodeProps {
	id: string;
	parent: string | null;
	label: string;
	sub?: string;
	badge?: string;
	mark?: Mark;
}

function treeNodes(root: Node, lang: Lang, rootMark?: Mark): TreeNodeProps[] {
	const t = T[lang];
	const out: TreeNodeProps[] = [];
	let next = 0;
	const sub: Record<string, string> = { expr: t.lvlExpr, term: t.lvlTerm, power: t.lvlPow, unary: t.lvlUnary };
	const walk = (x: Node, parent: string | null) => {
		const id = `n${next++}`;
		const lv = levelOf(x.kind);
		const isOp = x.kind !== 'n';
		out.push({
			id,
			parent,
			label: x.kind === 'n' ? String(x.num) : x.kind === '~' ? '−' : x.kind === '-' ? '−' : x.kind,
			sub: isOp ? sub[lv] : undefined,
			badge: isOp ? `= ${evalTree(x)}` : undefined,
			mark: parent === null && rootMark ? rootMark : MARK[lv],
		});
		if (x.l) walk(x.l, id);
		if (x.r) walk(x.r, id);
	};
	walk(root, null);
	return out;
}

/** Overview: the tree of the worked example, each operator labeled with its grammar level and value. */
export function overview(lang: Lang) {
	const t = T[lang];
	const root = parseRD(tokenize(SY_EXAMPLE)!);
	return {
		tree: { nodes: treeNodes(root, lang), caption: t.ovTitle, directed: 'down' as const },
		legend: [
			{ mark: 'visited' as Mark, label: t.expr },
			{ mark: 'candidate' as Mark, label: t.term },
			{ mark: 'active' as Mark, label: t.power },
		],
		value: String(evalTree(root)),
	};
}

/** Counterexample: 5 - 3 - 2 read by the loop and by the right-recursive rule. */
export function counterexample(lang: Lang) {
	const t = T[lang];
	const toks = tokenize('5 - 3 - 2')!;
	const good = parseRD(toks);
	const bad = parseRD(toks, { rightRecursive: true });
	const vg = String(evalTree(good));
	const vb = String(evalTree(bad));
	return {
		good: { nodes: treeNodes(good, lang, 'done'), caption: fmt(t.cxGood, { v: vg }), directed: 'down' as const },
		bad: { nodes: treeNodes(bad, lang, 'bad'), caption: fmt(t.cxBad, { v: vb }), directed: 'down' as const },
		legend: [
			{ mark: 'done' as Mark, label: t.ok },
			{ mark: 'bad' as Mark, label: t.bad },
			{ mark: 'visited' as Mark, label: t.expr },
		],
		values: { good: vg, bad: vb },
	};
}

/** Indices of the worked-example steps shown as static figures. */
export function stepIndex() {
	const steps = stepsOf(syDemo, SY_EXAMPLE, 'en');
	const idx = (pred: (msg: string, k: number | undefined) => boolean, nth = 0) => {
		let seen = 0;
		for (let i = 0; i < steps.length; i++) {
			const v = steps[i].vars?.k;
			if (pred(steps[i].msg, typeof v === 'number' ? v : undefined) && seen++ === nth) return i;
		}
		throw new Error('step not found');
	};
	return {
		total: steps.length,
		star: idx((m, k) => m.startsWith('push.') && k === 3), // '*' waits on '-'
		close: idx((m) => m === 'close'), // ')' closed: the group is one value
		powReduce: idx((m) => m === 'reduce.higher'), // the second '-' applies '^' first
		secondMinus: idx((m) => m === 'push.after'), // after applying ^, * and the first -
		end: idx((m) => m === 'end'),
	};
}

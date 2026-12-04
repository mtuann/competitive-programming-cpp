import { describe, expect, it } from 'vitest';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { seeded, stepsOf } from '../kit/stepper/demo';
import { missingMessages } from '../kit/stepper/code';
import { counterexample, overview, stepIndex } from './figures';
import { evalRD, evalSY, evalTree, parseRD, postfixOf, rdMaxDepth, shuntingYard, tokenize } from './model';
import { SY_EXAMPLE, SY_LINES, parseExpression, randomExpression, syDemo, syMessages } from './shunting';

describe('expression-parsing model', () => {
	it('evaluates the worked example both ways', () => {
		expect(evalRD(SY_EXAMPLE)).toBe(-14n);
		expect(evalSY(SY_EXAMPLE)).toBe(-14n);
		const tr = shuntingYard(tokenize(SY_EXAMPLE)!);
		expect(tr.postfix.join(' ')).toBe('7 2 1 2 + 2 ^ * - 3 -');
		expect(tr.reductions).toBe(5);
		expect(tr.maxOps).toBe(4);
		expect(tokenize(SY_EXAMPLE)!.length).toBe(13);
	});

	it('pins precedence, associativity and unary minus (numbers on the page)', () => {
		const cases: [string, bigint | 'error'][] = [
			['5 - 3 - 2', 0n],
			['100 / 10 / 5', 2n],
			['2 ^ 3 ^ 2', 512n],
			['(2 ^ 3) ^ 2', 64n],
			['-2 ^ 2', -4n],
			['(-2) ^ 2', 4n],
			['2 * -3', -6n],
			['-4 - -2', -2n],
			['1 + 2 * 3', 7n],
			['8 / 3 * 3', 6n],
			['-7 / 2', -3n],
			['(1 + 2', 'error'],
			['1 + 2)', 'error'],
			['1 +', 'error'],
			['3 (1)', 'error'],
			['', 'error'],
		];
		for (const [s, v] of cases) {
			expect(evalRD(s), s).toBe(v);
			expect(evalSY(s), s).toBe(v);
		}
	});

	it('the right-recursive grammar gets subtraction wrong (Common Mistakes)', () => {
		expect(evalRD('5 - 3 - 2', { rightRecursive: true })).toBe(4n);
		expect(evalRD(SY_EXAMPLE, { rightRecursive: true })).toBe(-8n);
		expect(evalRD('1 - 2 + 3', { rightRecursive: true })).toBe(-4n);
		expect(evalRD('1 - 2 + 3')).toBe(2n);
	});

	it('recursive descent and shunting-yard agree on random expressions and random token soups', () => {
		const rnd = seeded(11);
		for (let it = 0; it < 400; it++) {
			const s = randomExpression(rnd);
			const t = tokenize(s)!;
			expect(evalSY(s), s).toBe(evalRD(s));
			expect(shuntingYard(t).postfix.map((x) => x).join(' '), s).toBe(postfixOf(parseRD(t)).join(' '));
		}
		const alphabet = '0123456789+-*/^() ';
		const r2 = seeded(5);
		for (let it = 0; it < 4000; it++) {
			const len = 1 + Math.floor(r2() * 8);
			let s = '';
			for (let i = 0; i < len; i++) s += alphabet[Math.floor(r2() * alphabet.length)];
			const a = evalRD(s);
			const b = evalSY(s);
			expect(a === 'error', s).toBe(b === 'error');
			if (a !== 'error' && a !== null && b !== null) expect(b, s).toBe(a);
		}
	});

	it('Check Yourself numbers', () => {
		expect(evalRD('-(2) - -3 ^ 2')).toBe(7n);
		const t = tokenize('(1 + 2) * 3 - 4 / (5 - 6)')!;
		expect(shuntingYard(t).postfix.join(' ')).toBe('1 2 + 3 * 4 5 6 - / -');
		expect(evalSY('(1 + 2) * 3 - 4 / (5 - 6)')).toBe(13n);
		expect(postfixOf(parseRD(tokenize('2 ^ -3 ^ 2')!)).join(' ')).toBe('2 3 2 ^ ~ ^');
		expect(shuntingYard(tokenize('2 ^ -3 ^ 2')!).postfix.join(' ')).toBe('2 3 2 ^ ~ ^');
		expect(evalRD('(1)-2')).toBe(-1n);
		expect(shuntingYard(tokenize('1 + 2 * 3 - 4')!).maxOps).toBe(2);
		expect(evalSY('8 / 4 / 2')).toBe(1n);
		expect(evalSY('8 / (4 / 2)')).toBe(4n);
	});

	it('recursion depth: 5 frames per parenthesis level, 1 per unary sign', () => {
		for (const k of [0, 1, 2, 10, 100]) expect(rdMaxDepth(tokenize('('.repeat(k) + '1' + ')'.repeat(k))!)).toBe(5 * (k + 1));
		expect(rdMaxDepth(tokenize('-'.repeat(10) + '1')!)).toBe(2 + 10 + 3);
	});
});

describe('shunting-yard demo', () => {
	it('passes the demo contract', () => {
		checkDemoContract(expect, syDemo, { minSteps: 8, maxSteps: 80 });
	});

	it('every message key exists in both languages', () => {
		const steps = stepsOf(syDemo, SY_EXAMPLE, 'en');
		expect(missingMessages(steps, syMessages)).toEqual([]);
		const r = seeded(3);
		for (let i = 0; i < 50; i++) expect(missingMessages(stepsOf(syDemo, randomExpression(r), 'en'), syMessages)).toEqual([]);
		for (const s of ['-2 ^ 2', '2 ^ 3 ^ 2', '-(1 + 2) * 3', '2 * -3']) expect(missingMessages(stepsOf(syDemo, s, 'en'), syMessages)).toEqual([]);
	});

	it('code lines exist', () => {
		for (const [k, v] of Object.entries(SY_LINES)) expect(v, k).toBeGreaterThan(0);
	});

	it('the worked example has 20 steps and the figures show the stated states', () => {
		const steps = stepsOf(syDemo, SY_EXAMPLE, 'en');
		expect(steps.length).toBe(20);
		const ix = stepIndex();
		const rows = (i: number) => steps[i].state.rows;
		expect(rows(ix.star)[1].values).toEqual(['-', '*']);
		expect(rows(ix.close)[1].values).toEqual(['-', '*']);
		expect(rows(ix.close)[2].values).toEqual(['7', '2', '3']);
		expect(rows(ix.powReduce)[2].values).toEqual(['7', '2', '9']);
		expect(rows(ix.secondMinus)[1].values).toEqual(['-']);
		expect(rows(ix.secondMinus)[2].values).toEqual(['-11']);
		expect(steps[ix.secondMinus].args?.k).toBe(3);
		expect(rows(ix.end)[2].values).toEqual(['-14']);
		expect(rows(ix.end)[3].values.join(' ')).toBe('7 2 1 2 + 2 ^ * - 3 -');
	});

	it('rejects bad input with the right error', () => {
		expect(parseExpression('')).toEqual({ ok: false, error: 'empty' });
		expect(parseExpression('2 x 3')).toEqual({ ok: false, error: 'chars' });
		expect(parseExpression('1 +')).toEqual({ ok: false, error: 'syntax' });
		expect(parseExpression('1 / 0')).toEqual({ ok: false, error: 'math' });
		expect(parseExpression('1+1+1+1+1+1+1+1+1')).toEqual({ ok: false, error: 'count' });
		expect(parseExpression('9 ^ 20')).toEqual({ ok: false, error: 'big' });
	});
});

describe('figures', () => {
	it('overview tree is the worked example with its values', () => {
		for (const lang of ['en', 'vi'] as const) {
			const o = overview(lang);
			expect(o.value).toBe('-14');
			expect(o.tree.nodes.length).toBe(13 - 2); // 13 tokens minus the two parentheses
			expect(o.tree.nodes[0].badge).toBe('= -14');
			expect(o.tree.nodes.filter((n) => n.badge === '= 9').length).toBe(1); // (1 + 2) ^ 2
		}
	});

	it('counterexample values', () => {
		const c = counterexample('en');
		expect(c.values).toEqual({ good: '0', bad: '4' });
		expect(evalTree(parseRD(tokenize('5 - 3 - 2')!))).toBe(0n);
	});
});

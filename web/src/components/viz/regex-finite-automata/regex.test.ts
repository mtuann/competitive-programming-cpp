import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { collect, format } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import {
	buildNfa,
	EXAMPLE_REGEX,
	EXAMPLE_TEXT,
	extractCode,
	lineOf,
	matches,
	messages,
	parseInput,
	run,
	showPostfix,
	toDfa,
	toPostfix,
	wellFormed,
} from './regex';

const template = readFileSync(
	fileURLToPath(new URL('../../../../../templates/strings/regex-thompson-nfa.cpp', import.meta.url)),
	'utf8',
);
const code = extractCode(template);

function rng(seed: number) {
	let s = seed;
	return () => {
		s = (s * 1103515245 + 12345) % 2 ** 31;
		return s / 2 ** 31;
	};
}
function randomRegex(r: () => number, budget: number, letters: string): string {
	if (budget <= 0 || r() < 0.25) return letters[Math.floor(r() * letters.length)];
	const kind = Math.floor(r() * 6);
	const half = Math.floor(budget / 2);
	if (kind <= 1) return randomRegex(r, half, letters) + randomRegex(r, budget - 1 - half, letters);
	if (kind === 2) return `(${randomRegex(r, half, letters)}|${randomRegex(r, budget - 1 - half, letters)})`;
	let inner = randomRegex(r, budget - 1, letters);
	if (inner.length > 1) inner = `(${inner})`;
	return inner + '*+?'[Math.floor(r() * 3)];
}
const randomText = (r: () => number, n: number) => Array.from({ length: n }, () => 'abc'[Math.floor(r() * 3)]).join('');

describe('regex visualizer model', () => {
	it('code panel lines come from the real template', () => {
		for (const needle of [
			"add_state(c == '.' ? ANY : CHAR",
			'patch(a.outs, b.start);',
			'add_state(SPLIT, 0, a.start, b.start)',
			'patch(a.outs, s);  // loop back',
			'st.push_back({a.start, {2 * s + 1}});',
			'a.outs.push_back(2 * s + 1);',
			'patch(st.back().outs, accept);',
			'closure(start, cur, mark, stamp);',
			'closure(s.out1, nxt, mark, stamp)',
			'if (cur.empty()) return false;',
			'return mark[accept] == stamp;',
		])
			expect(lineOf(code, needle), needle).toBeGreaterThan(0);
	});

	it('postfix of the example', () => {
		expect(showPostfix(toPostfix(EXAMPLE_REGEX))).toBe('ab|*a·b·b·');
		expect(showPostfix(toPostfix('ab|cd'))).toBe('ab·cd·|');
		expect(showPostfix(toPostfix('a(b|c)*'))).toBe('abc|*·');
	});

	it('agrees with JavaScript RegExp (full match) on random regexes', () => {
		const r = rng(7);
		for (let it = 0; it < 400; it++) {
			const re = randomRegex(r, Math.floor(r() * 9), it % 4 === 0 ? 'ab.' : 'abc');
			expect(wellFormed(re), re).toBe(true);
			const nfa = buildNfa(re, code);
			expect(nfa.states.length).toBeLessThanOrEqual(re.length + 1);
			const js = new RegExp(`^(?:${re})$`);
			for (let k = 0; k < 10; k++) {
				const t = randomText(r, Math.floor(r() * 7));
				expect(matches(nfa, t), `${re} on ${t}`).toBe(js.test(t));
				const steps = collect(run(re, t, code));
				const last = steps.at(-1)!;
				expect(last.state.verdict === 'match', `${re} on ${t}`).toBe(js.test(t));
			}
		}
	});

	it('the example: 8 states, accepts aabb, step count in bounds, messages complete', () => {
		const steps = collect(run(EXAMPLE_REGEX, EXAMPLE_TEXT, code));
		expect(steps.length).toBeGreaterThanOrEqual(8);
		expect(steps.length).toBeLessThanOrEqual(80);
		expect(steps.at(-1)!.msg).toBe('match');
		expect(steps.find((s) => s.msg === 'accept')!.state.nodes.length).toBe(8);
		expect(missingMessages(steps, messages)).toEqual([]);
		expect(Object.keys(messages.en).sort()).toEqual(Object.keys(messages.vi).sort());
		for (const s of steps) {
			const text = format(messages.en[s.msg], { ...s.vars, ...s.args });
			expect(text, s.msg).not.toMatch(/\{\w+\}/);
			const vi = format(messages.vi[s.msg], { ...s.vars, ...s.args });
			expect(vi, s.msg).not.toMatch(/\{\w+\}/);
		}
		// every message key appears for some input
		const all = new Set<string>();
		for (const [re, t] of [
			[EXAMPLE_REGEX, EXAMPLE_TEXT],
			['a.c', 'abd'],
			['colou?r', 'colour'],
			['(ab)+', 'abab'],
			['ab', 'b'],
			['ab', 'a'],
		])
			for (const s of collect(run(re, t, code))) all.add(s.msg);
		expect([...all].sort()).toEqual(Object.keys(messages.en).sort());
	});

	it('subset construction sizes printed on the page', () => {
		expect(toDfa(buildNfa('(a|b)*abb', code), 'ab').sets.length).toBe(4);
		expect(toDfa(buildNfa('(a|b)*a(a|b)(a|b)', code), 'ab').sets.length).toBe(8);
	});

	it('input validation', () => {
		expect(parseInput('(a|b)*abb', 'aabb')).not.toBeNull();
		expect(parseInput('(a|)', 'a')).toBeNull();
		expect(parseInput('a|', 'a')).toBeNull();
		expect(parseInput('()', '')).toBeNull();
		expect(parseInput('(ab', 'ab')).toBeNull();
		expect(parseInput('*a', 'a')).toBeNull();
		expect(parseInput('a', 'A')).toBeNull();
		expect(parseInput('a'.repeat(15), '')).toBeNull();
		expect(parseInput('a*', '')).toEqual({ regex: 'a*', text: '' });
	});
});
